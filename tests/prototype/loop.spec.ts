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
  await page.getByRole("button", { name: "a customer" }).click();
  await expect(page).toHaveURL(/\/map/);
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await page.getByRole("button", { name: /^Moonlight Café, Coffee, Bigbrew lives here/ }).click();
  await page.getByRole("button", { name: "View place" }).click();
  await expect(page).toHaveURL(/\/place\/moonlight-cafe/);

  await page.getByRole("button", { name: "Check in", exact: true }).click();
  await page.getByRole("button", { name: /simulate being here/ }).click();
  await page.getByRole("button", { name: "Check in here" }).click();
  await expect(page.getByRole("heading", { name: "Checked in!" })).toBeVisible();
  await expect(page.getByText("A snack for your Kins: pandesal")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Fully grown!", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("heading", { name: "Your Kin evolved!" })).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Free Moonlight Signature")).toBeVisible();
  await page.getByRole("button", { name: "Keep exploring" }).click();

  await page.goto("/rewards");
  await page.getByRole("button", { name: "Use it" }).first().click();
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
  await expect(page.getByText("Level 1 of 10, journey 2")).toBeVisible();
  expect(errors).toEqual([]);
});

const EXPLORER = [
  ["/explore", "Explore", "Libot"], ["/quests", "Quests", "Quests"], ["/rewards", "Rewards", "Rewards"], ["/profile", "Jade", "Jade"], ["/kins", "My Kins", "Mga Kin ko"], ["/passport", "LIBO Passport", "LIBO Passport"], ["/leaderboard", "Ranking", "Ranggo"],
  ["/notifications", "Notifications", "Mga balita"], ["/settings", "Settings", "Settings"], ["/friends", "Friends", "Mga kaibigan"], ["/season", "Amihan", "Amihan"], ["/scan", "Scan to check in", "Mag-scan para mag-check in"],
] as const;
const OWNER = [
  ["/business", "Moonlight Café", "Moonlight Café"], ["/business/report", "Your week", "Linggo mo"], ["/business/rewards", "Rewards", "Rewards"], ["/business/more", "More", "Iba pa"], ["/business/checkin-code", "Check-in code", "Check-in code"], ["/business/profile", "Photos and details", "Mga litrato at detalye"], ["/business/kin", "Your Kin", "Ang Kin mo"],
  ["/business/poster", "Counter poster", "Poster sa counter"], ["/business/quests", "Quests", "Quests"], ["/business/events", "Events", "Mga event"], ["/business/analytics", "All numbers", "Lahat ng numero"], ["/business/help", "Questions and answers", "Mga tanong at sagot"],
] as const;

for (const lang of ["English", "Filipino"] as const)
  test(`every screen opens without an error, in ${lang}`, async ({ page }) => {
    const errors = collectErrors(page);
    const name = (en: string, fil: string) => (lang === "English" ? en : fil);
    await page.goto("/");
    await page.getByRole("button", { name: lang }).click();
    await page.getByRole("button", { name: name("a customer", "customer"), exact: true }).click();
    await expect(page).toHaveURL(/\/map/);
    for (const [path, en, fil] of EXPLORER) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: name(en, fil) }), path).toBeVisible();
    }
    await page.getByRole("button", { name: "Prototype menu" }).click();
    await page.getByRole("button", { name: /Business view/ }).click();
    await expect(page).toHaveURL(/\/business\/redeem/);
    for (const [path, en, fil] of OWNER) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: name(en, fil) }), path).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
