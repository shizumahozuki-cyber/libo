import { afterAll, describe, expect, it } from "vitest";
import { searchBusinesses, searchSuggestions } from "@/server/services/discovery.service";
import { db, makeWorld, SHOP } from "./world";

afterAll(() => db.$disconnect());

describe("search on the server", () => {
  it("finds places by kind, by a word in a tag, by a wish and always by name, in both languages", async () => {
    const { business, species } = await makeWorld();
    const id = business.name.split(" ")[1]!;
    // A café with a name that sounds like something else.
    await db.business.update({ where: { id: business.id }, data: { name: `Museo ${id}`, tags: ["live music", id] } });
    const finds = async (q: string) => (await searchBusinesses(q, null, null)).results.some((b) => b.id === business.id);

    expect(await finds(`coffee ${id}`)).toBe(true);
    expect(await finds(`kape ${id} sa Manila`)).toBe(true);
    expect(await finds(`kape ${id} sa Daet`)).toBe(false);
    expect(await finds(`kainan ${id}`)).toBe(false);
    expect(await finds(`Museo ${id}`)).toBe(true);
    expect(await finds("live music")).toBe(true);
    expect(await finds("tugtugan")).toBe(true);

    // From the other end of the country, "near me" still leads somewhere.
    const from = async (at: { lat: number; lng: number }) => (await searchBusinesses(`coffee ${id} near me`, at, null)).results.map((b) => b.id);
    expect(await from(SHOP)).toEqual([business.id]);
    expect(await from({ lat: 10.3157, lng: 123.8854 })).toEqual([business.id]);

    expect(await finds("rare kins")).toBe(false);
    await db.kinSpecies.update({ where: { id: species.id }, data: { rarity: "RARE" } });
    expect(await finds("rare kins")).toBe(true);
    expect(await finds("mga bihirang Kin")).toBe(true);

    expect((await searchSuggestions("kap")).suggestions[0]).toEqual({ kind: "query", label: "Coffee near me" });
    expect((await searchSuggestions(`museo ${id}`)).suggestions).toEqual([{ kind: "place", label: `Museo ${id}`, href: `/place/${business.slug}`, about: ["Coffee", "Manila"] }]);
    expect((await searchSuggestions("")).suggestions).toHaveLength(5);

    // This database is kept between runs: take the café off the map so it never crowds out the next one.
    await db.business.update({ where: { id: business.id }, data: { publishedAt: null, status: "PENDING" } });
    expect(await finds(`Museo ${id}`)).toBe(false);
  });
});
