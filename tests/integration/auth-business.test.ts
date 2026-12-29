import { afterAll, describe, expect, it } from "vitest";
import { login, requestPasswordReset, resetPassword, signup, verifyEmail } from "@/server/services/auth.service";
import { registerBusiness, registerBusinessSchema, setBusinessKin, setBusinessStatus, updateBusiness, createReward } from "@/server/services/business-admin.service";
import { asSession, db, makeUser } from "./world";

afterAll(() => db.$disconnect());

const tokenFrom = async (to: string, path: string) => {
  const mail = await db.devMail.findFirstOrThrow({ where: { to, text: { contains: path } }, orderBy: { createdAt: "desc" } });
  return mail.text.match(/token=([A-Za-z0-9_-]+)/)![1]!;
};

describe("authentication", () => {
  it("signs up with a hashed password, verifies email once, logs in", async () => {
    const email = `new${Date.now()}@test.libo`;
    const u = await signup({ email, password: "kape1234", accountType: "explorer" });
    expect(u.passwordHash).not.toContain("kape1234");
    expect(u.passwordHash).toMatch(/^\$2[aby]\$/);
    await expect(signup({ email, password: "kape1234", accountType: "explorer" })).rejects.toThrow(/already exists/);
    const token = await tokenFrom(email, "verify-email");
    await verifyEmail(token);
    await expect(verifyEmail(token)).rejects.toThrow(/expired|used/);
    expect((await login({ email, password: "kape1234" })).id).toBe(u.id);
    await expect(login({ email, password: "wrong1234" })).rejects.toThrow(/don't match/);
    await expect(login({ email: "nobody@test.libo", password: "x" })).rejects.toThrow(/don't match/);
  });

  it("resets a password and revokes sessions", async () => {
    const email = `reset${Date.now()}@test.libo`;
    const u = await signup({ email, password: "kape1234", accountType: "explorer" });
    await db.session.create({ data: { userId: u.id, tokenHash: `h${Date.now()}`, expiresAt: new Date(Date.now() + 1e8) } });
    await requestPasswordReset(email);
    await resetPassword(await tokenFrom(email, "reset-password"), "newpass99");
    expect(await db.session.count({ where: { userId: u.id } })).toBe(0);
    await expect(login({ email, password: "newpass99" })).resolves.toBeTruthy();
  });
});

describe("business onboarding", () => {
  it("Business → register → verify → Kin → reward", async () => {
    await db.category.upsert({ where: { slug: "coffee" }, create: { slug: "coffee", name: "Coffee", icon: "coffee", color: "#000" }, update: {} });
    await db.city.upsert({ where: { slug: "manila" }, create: { slug: "manila", name: "Manila", lat: 14.59, lng: 120.98 }, update: {} });
    const owner = await makeUser();
    const s = asSession({ ...owner, role: "USER" });
    const b = await registerBusiness(s, { name: "Kape Test", legalName: "Kape Test OPC", ownerName: "Ana", email: "ana@test.libo", phone: "+639170000000", categorySlug: "coffee", citySlug: "manila", address: "1 Test St, Manila", lat: 14.6, lng: 120.98, website: null, description: "A lovely little test café in Manila." });
    expect(b.status).toBe("PENDING");
    expect((await db.user.findUniqueOrThrow({ where: { id: owner.id } })).role).toBe("BUSINESS_OWNER");
    await expect(updateBusiness(s, b.id, { publish: true })).rejects.toMatchObject({ code: "NOT_VERIFIED" });

    const admin = await makeUser("ADMIN");
    await setBusinessStatus(asSession(admin), b.id, { status: "VERIFIED" });
    await updateBusiness(s, b.id, { publish: true });
    expect((await db.business.findUniqueOrThrow({ where: { id: b.id } })).publishedAt).not.toBeNull();

    await expect(createReward(s, b.id, { title: "Free cup", description: "Max out", terms: "One each.", requirement: { type: "kin_level", level: 10 }, inventory: 50, validityDays: 30, expiresAt: null })).rejects.toThrow(/Kin/);
    const kin = await setBusinessKin(s, b.id, { templateKey: "brew", name: "Kapitan", personality: "Brave and caffeinated.", lore: "Guards the espresso machine." });
    expect(kin.rarity).toBe("COMMON");
    const r = await createReward(s, b.id, { title: "Free cup", description: "Max out", terms: "One each.", requirement: { type: "kin_level", level: 10 }, inventory: 50, validityDays: 30, expiresAt: null });
    expect((await db.reward.findUniqueOrThrow({ where: { id: r.id } })).resetsKin).toBe(true);

    const outsider = await makeUser("BUSINESS_OWNER");
    await expect(updateBusiness(asSession(outsider), b.id, { name: "Hacked" })).rejects.toThrow(/access/);
  });

  it("sets a place up in one go: the place, its Kin and its first reward", async () => {
    await db.category.upsert({ where: { slug: "coffee" }, create: { slug: "coffee", name: "Coffee", icon: "coffee", color: "#000" }, update: {} });
    await db.city.upsert({ where: { slug: "manila" }, create: { slug: "manila", name: "Manila", lat: 14.59, lng: 120.98 }, update: {} });
    const s = asSession({ ...(await makeUser()), role: "USER" });
    const input = { name: "Kape ni Ana", legalName: "Kape ni Ana", ownerName: "Ana", email: "ana@test.libo", phone: "+639170000000", categorySlug: "coffee", citySlug: "manila", address: "Test St, Manila", lat: 14.6, lng: 120.98, website: null, avgSpendCents: 15_000 };
    const b = await registerBusiness(s, { ...input, kin: { templateKey: "brew", name: "Tasa" }, reward: { title: "Free coffee", after: "kin", inventory: 50, costCents: 4_000 } });
    const saved = await db.business.findUniqueOrThrow({ where: { id: b.id }, include: { kinSpecies: { include: { evolutions: true } }, rewards: true } });
    expect(saved.status).toBe("PENDING"); // nothing goes on the map before LIBO has checked it
    expect(saved.kinSpecies[0]).toMatchObject({ name: "Tasa", rarity: "COMMON" });
    expect(saved.kinSpecies[0]!.evolutions).toHaveLength(3);
    expect(saved.rewards[0]).toMatchObject({ title: "Free coffee", resetsKin: true, costCents: 4_000, inventory: 50, requirement: { type: "kin_level", level: 10 } });
    expect(saved.rewards[0]!.description).toContain("11 visits");

    const simple = await registerBusiness(s, { ...input, name: "Second Shop", reward: { title: "10% off", after: 3, inventory: null, costCents: null } });
    expect((await db.reward.findFirstOrThrow({ where: { businessId: simple.id } })).requirement).toEqual({ type: "visits", count: 3 });
    expect(registerBusinessSchema.safeParse({ ...input, website: "", reward: { title: "Free coffee", after: "kin", inventory: null, costCents: null } }).success).toBe(false);
  });
});
