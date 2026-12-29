import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Every screen is checked for the things that shut people out: text too pale to read, buttons without
 * a name, wrong roles, targets too small for a thumb. Animations are off so nothing is measured half faded in.
 */
test.use({ contextOptions: { reducedMotion: "reduce" } });
test.describe.configure({ timeout: 180_000 }); // many screens each, and GitHub's machines are slower

async function check(page: Page, paths: string[]) {
  const found: string[] = [];
  for (const path of paths) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first(), path).toBeVisible();
    await page.waitForTimeout(path === "/welcome" ? 1_600 : 350); // the logo screen fades away first
    found.push(...(await problems(page, path)));
  }
  expect(found).toEqual([]);
}
async function problems(page: Page, name: string): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).disableRules(["region"]).exclude('[aria-label="Prototype menu"]').exclude(".maplibregl-map").analyze();
  return violations.flatMap((v) => v.nodes.map((n) => `${name} ${v.id}: ${n.target.join(" ")} ${(n.any[0]?.message ?? n.failureSummary ?? "").slice(0, 160)}`));
}

test("customer screens are readable and usable by everyone", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "a customer" })).toBeVisible();
  await check(page, ["/welcome", "/login", "/signup", "/for-business"]);
  await page.goto("/");
  await page.getByRole("button", { name: "a customer" }).click();
  await expect(page).toHaveURL(/\/map/);
  await check(page, ["/explore", "/quests", "/rewards", "/profile", "/kins", "/passport", "/leaderboard", "/notifications", "/settings", "/friends", "/season", "/place/moonlight-cafe"]);
  await page.goto("/kins");
  await page.getByRole("link", { name: /Bigbrew/ }).click();
  await check(page, [new URL(page.url()).pathname]);
});

test("panels, the map and the celebration too", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "a customer" }).click();
  await expect(page).toHaveURL(/\/map/);
  const found: string[] = [];
  const look = async (name: string) => { await page.waitForTimeout(400); found.push(...(await problems(page, name))); };
  await look("map");
  await page.getByRole("button", { name: "Search places, Kins and rewards" }).click();
  await look("search");
  await page.goto("/friends");
  await page.getByRole("button", { name: "Add a friend" }).click();
  await expect(page.getByRole("img", { name: "Your friend code" })).toBeVisible();
  await look("add a friend");
  await page.goto("/profile");
  await page.getByRole("button", { name: /Kin Master/ }).click();
  await look("badge");
  await page.goto("/rewards");
  await page.getByRole("button", { name: "Use it" }).first().click();
  await page.getByRole("button", { name: /show code/ }).click();
  await expect(page.getByText(/Works once, for/)).toBeVisible();
  await look("reward code");
  await page.goto("/place/moonlight-cafe");
  await page.getByRole("button", { name: "Check in", exact: true }).click();
  await page.getByRole("button", { name: /simulate being here/ }).click();
  await look("check-in");
  await page.getByRole("button", { name: "Check in here" }).click();
  await expect(page.getByRole("heading", { name: "Checked in!" })).toBeVisible();
  await look("celebration");
  expect(found).toEqual([]);
});

test("owner screens are readable and usable by everyone", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "a café owner" }).click();
  await expect(page).toHaveURL(/\/business/);
  await check(page, ["/business", "/business/report", "/business/rewards", "/business/more", "/business/profile", "/business/kin", "/business/poster", "/business/quests", "/business/events", "/business/analytics", "/business/help", "/business/checkin-code", "/business/redeem", "/business/register"]);
});
