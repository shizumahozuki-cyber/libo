import { expect, test, type Page } from "@playwright/test";

const MOONLIGHT = { latitude: 14.11442, longitude: 122.95508 };

async function continueThroughCelebration(page: Page) {
  for (let i = 0; i < 5; i++) {
    const btn = page.getByRole("button", { name: /^(Next|Keep exploring)$/ });
    const label = await btn.innerText();
    await btn.click();
    if (/Keep exploring/.test(label)) return;
    await page.waitForTimeout(400);
  }
}

test("user registration → onboarding → map", async ({ page }) => {
  const email = `e2e${Date.now()}@test.libo`;
  await page.goto("/signup");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("explore2026");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding/, { timeout: 20_000 });
  await page.getByLabel("Display name").fill("E2E Explorer");
  await page.getByLabel("Username").fill(`e2e${Date.now().toString().slice(-8)}`);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Daet", exact: false }).first().click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: /Coffee/ }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(page).toHaveURL(/\/map/, { timeout: 20_000 });
  await expect(page.getByRole("navigation", { name: "Main menu" })).toBeVisible();
});

test("sign-up still reaches onboarding on a slow connection", async ({ page }) => {
  // Regression: a refresh used to race the navigation and strand people on the form with an account already made.
  await page.route(/\/onboarding/, async (route) => {
    await new Promise((r) => setTimeout(r, 4000));
    await route.continue().catch(() => {});
  });
  await page.goto("/signup");
  await page.getByLabel("Email").fill(`slow${Date.now()}@test.libo`);
  await page.getByLabel("Password").fill("explore2026");
  const submit = page.getByRole("button", { name: "Create account" });
  await submit.click();
  await expect(submit).toBeDisabled(); // still busy, so it can't be tapped twice
  await expect(page).toHaveURL(/\/onboarding/, { timeout: 20_000 });
});

test.describe("core loop", () => {
  test.use({ geolocation: MOONLIGHT, permissions: ["geolocation"] });

  test("Discover → Visit → Check-in → XP → Kin progression (new explorer)", async ({ page }) => {
    await page.goto("/signup");
    await page.getByLabel("Email").fill(`loop${Date.now()}@test.libo`);
    await page.getByLabel("Password").fill("explore2026");
    await page.getByRole("button", { name: "Create account" }).click();
    await page.getByLabel("Username").fill(`loop${Date.now().toString().slice(-8)}`);
    for (const step of ["Next", "Skip for now"]) await page.getByRole("button", { name: step, exact: true }).click();
    await page.getByRole("button", { name: /Food/ }).click();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByRole("button", { name: /Allow location/ }).click();
    await expect(page).toHaveURL(/\/map/, { timeout: 20_000 });

    await page.goto("/place/moonlight-cafe");
    await expect(page.getByRole("heading", { name: "Moonlight Café" })).toBeVisible();
    await page.getByRole("button", { name: "Check in", exact: true }).click();
    await page.getByRole("button", { name: "Check in here" }).click();
    await expect(page.getByRole("heading", { name: "Checked in!" })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("First visit · Moonlight Café")).toBeVisible();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("New Kin found!")).toBeVisible();
    await continueThroughCelebration(page);

    await page.goto("/kins");
    await expect(page.getByRole("link", { name: /Bigbrew/ })).toBeVisible();
    await expect(page.getByText("1 of 10 found")).toBeVisible();
  });

  test("Max Kin → Reward → Redemption verified by business → Kin resets", async ({ page, browser }) => {
    await page.request.post("/api/auth/demo", { data: { account: "explorer" } });
    await page.goto("/place/moonlight-cafe");
    await page.getByRole("button", { name: "Check in", exact: true }).click();
    await page.getByRole("button", { name: "Check in here" }).click();
    await expect(page.getByRole("heading", { name: "Checked in!" })).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("Fully grown!", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Your Kin evolved!" })).toBeVisible({ timeout: 5000 });
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("Free Moonlight Signature")).toBeVisible();
    await page.getByRole("button", { name: "Keep exploring" }).click();

    await page.goto("/rewards");
    await page.getByRole("button", { name: "Use it" }).first().click();
    await page.getByRole("button", { name: /show code/ }).click();
    const code = (await page.locator("p.font-display.text-4xl").innerText()).trim();
    expect(code).toMatch(/^[A-Z0-9]{6}$/);

    const staffCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const staff = await staffCtx.newPage();
    await staff.request.post("/api/auth/demo", { data: { account: "business" } });
    await staff.goto("/business/redeem");
    await staff.getByLabel("Redemption code").fill(code);
    await staff.getByRole("button", { name: "Check", exact: true }).click();
    await expect(staff.getByText("Valid. Hand it over!")).toBeVisible();
    await expect(staff.getByText(/finished journey 1/)).toBeVisible();

    // Reuse is rejected.
    await staff.getByRole("button", { name: "Next customer" }).click();
    await staff.getByLabel("Redemption code").fill(code);
    await staff.getByRole("button", { name: "Check", exact: true }).click();
    await expect(staff.getByRole("alert").filter({ hasText: /already redeemed/i })).toBeVisible();
    await staffCtx.close();

    await expect(page.getByText("Enjoy!", { exact: true })).toBeVisible({ timeout: 10_000 });
    await page.goto("/place/moonlight-cafe");
    await expect(page.getByText("Level 1 of 10, journey 2")).toBeVisible();
  });
});
