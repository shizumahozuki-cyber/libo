import { expect, test, type Locator, type Page } from "@playwright/test";

/** What gets shown to café owners has to work every time, so an app file is only published if these pass. */
function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  // Everything ships inside the app: a phone with no signal must be able to run the whole demo.
  page.on("request", (r) => /^https?:/.test(r.url()) && new URL(r.url()).hostname !== "localhost" && errors.push(`outside request: ${r.url()}`));
  return errors;
}

/** Panels slide in. On a slow machine a tap can land while one is still moving and miss, so tap until it counts. */
async function tapFor(button: Locator, result: Locator) {
  await expect(async () => {
    if (!(await result.isVisible())) await button.click({ timeout: 3_000 });
    await expect(result).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 20_000 });
}

test("check in → Kin evolves → reward → staff confirm it → Kin starts again", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");
  await page.getByRole("button", { name: "explorer" }).click();
  await expect(page).toHaveURL(/\/map/);
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await page.getByRole("button", { name: /^Moonlight Café, Coffee, Bigbrew lives here/ }).click();
  await page.getByRole("button", { name: "View place" }).click();
  await expect(page).toHaveURL(/\/place\/moonlight-cafe/);

  await page.getByRole("button", { name: "Check in", exact: true }).click();
  await page.getByRole("button", { name: /simulate being here/ }).click();
  await page.getByRole("button", { name: "Check in here" }).click();
  await expect(page.getByRole("heading", { name: "Checked in!" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Max level!")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Your Kin evolved!" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Free Moonlight Signature")).toBeVisible();
  await page.getByRole("button", { name: "Keep exploring" }).click();

  await page.goto("/rewards");
  await page.getByRole("button", { name: "Redeem" }).first().click();
  const codeText = page.locator("p.font-display.text-4xl");
  await tapFor(page.getByRole("button", { name: /show code/ }), codeText);
  await expect(codeText).toHaveText(/^[A-Z0-9]{6}$/);
  const code = (await codeText.innerText()).trim();

  // Same phone, other side of the counter.
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Prototype menu" }).click();
  await page.getByRole("button", { name: /Business view/ }).click();
  await page.getByLabel("Redemption code").fill(code);
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.getByText("Valid. Hand it over!")).toBeVisible();
  await page.getByRole("button", { name: "Next customer" }).click();
  await page.getByLabel("Redemption code").fill(code);
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: /already redeemed/i })).toBeVisible();

  await page.getByRole("button", { name: "Prototype menu" }).click();
  await page.getByRole("button", { name: /Explorer view/ }).click();
  await page.goto("/place/moonlight-cafe");
  await expect(page.getByText(/Level 1 \/ 10/)).toBeVisible();
  await expect(page.getByText(/Journey #2/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("every screen opens without an error", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");
  await page.getByRole("button", { name: "explorer" }).click();
  await expect(page).toHaveURL(/\/map/);
  for (const [path, heading] of [["/explore", "Explore"], ["/quests", "Quests"], ["/rewards", "Rewards"], ["/profile", "Jade"], ["/kins", "Kin Collection"], ["/passport", "LIBO Passport"], ["/leaderboard", "Leaderboard"], ["/notifications", "Notifications"], ["/settings", "Settings"]] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: heading }), path).toBeVisible();
  }
  await page.getByRole("button", { name: "Prototype menu" }).click();
  await page.getByRole("button", { name: /Business view/ }).click();
  await expect(page).toHaveURL(/\/business\/redeem/);
  for (const [path, heading] of [["/business", "Moonlight Café"], ["/business/checkin-code", /Check in at/], ["/business/profile", "Profile"], ["/business/kin", "Your Kin"], ["/business/rewards", "Rewards"], ["/business/quests", "Quests"], ["/business/events", "Events"], ["/business/analytics", "Analytics"]] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: heading }), path).toBeVisible();
  }
  expect(errors).toEqual([]);
});
