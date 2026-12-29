import { expect, test, type Page } from "@playwright/test";

/** Friends, looking after a Kin, and the season: the reasons to come back. */
async function asJade(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "a customer" }).click();
  await expect(page).toHaveURL(/\/map/);
}
async function checkIn(page: Page, slug: string) {
  await page.goto(`/place/${slug}`);
  await page.getByRole("button", { name: "Check in", exact: true }).click();
  await page.getByRole("button", { name: /simulate being here/ }).click();
  await page.getByRole("button", { name: "Check in here" }).click();
  await expect(page.getByRole("heading", { name: "Checked in!" })).toBeVisible();
}

test("a favourite snack makes Bigbrew happy, and two teach it to dance", async ({ page }) => {
  await asJade(page);
  await page.getByRole("link", { name: /Bigbrew is with you, 3 of 5 hearts/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Bigbrew" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Budots" })).toHaveCount(0);
  const bag = page.getByRole("button", { name: /^Give pandesal/ });
  await expect(bag).toHaveAccessibleName("Give pandesal, 13 left");
  await bag.click();
  await expect(page.getByRole("img", { name: "5 of 5 hearts" })).toBeVisible();
  await expect(bag).toHaveAccessibleName("Give pandesal, 12 left");
  await bag.click();
  await expect(page.getByText("Bigbrew learned something: Budots!")).toBeVisible();
  await page.getByRole("button", { name: "Budots" }).click();
  // Nothing in the bag: it says where that snack comes from instead of doing nothing.
  await page.getByRole("button", { name: /^Give buko/ }).click();
  await expect(page.getByText("No buko in your bag. You get one from beaches, nature and sports.")).toBeVisible();
  // Looking after it never makes it grow.
  await expect(page.getByRole("heading", { name: "Level 9 of 10" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("img", { name: "5 of 5 hearts" })).toBeVisible();
});

test("friends: say yes to one, send a snack, and get a bonus for going together", async ({ page }) => {
  await asJade(page);
  await page.goto("/friends");
  await page.getByRole("button", { name: "Yes, add" }).click();
  await expect(page.getByRole("button", { name: /^Ria/ })).toBeVisible();
  await page.getByRole("button", { name: /^Bea/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^Send pandesal, \d+ left$/ }).click();
  await expect(page.getByText("Pandesal sent to Bea!")).toBeVisible();
  await page.getByRole("button", { name: /^Bea/ }).click();
  await expect(page.getByText("You can send another one tomorrow.")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Add a friend" }).click();
  await expect(page.getByRole("img", { name: "Your friend code" })).toBeVisible();
  await page.getByRole("tab", { name: "Username" }).click();
  await page.getByLabel("Their username").fill("nobody_here");
  await page.getByRole("button", { name: "Ask to be friends" }).click();
  await expect(page.getByText("We couldn't find anyone with that username. Check the spelling.")).toBeVisible();
  await page.getByLabel("Their username").fill("paolo");
  await page.getByRole("button", { name: "Ask to be friends" }).click();
  await expect(page.getByText("Asked! Paolo can answer in LIBO.")).toBeVisible();

  await page.getByRole("button", { name: "Prototype menu" }).click();
  await page.getByRole("button", { name: "A friend walks into the café" }).click();
  await checkIn(page, "moonlight-cafe");
  await expect(page.getByText("Together with Bea")).toBeVisible();
});

test("the tenth place of the season brings Simoy", async ({ page }) => {
  await asJade(page);
  await page.goto("/season");
  await expect(page.getByText("Visit 1 more new place and Simoy joins you.")).toBeVisible();
  await checkIn(page, "lakbay-bookshop");
  await page.goto("/season");
  await expect(page.getByText("Simoy is ready to join you!")).toBeVisible();
  await page.getByRole("button", { name: "Meet Simoy" }).click();
  await expect(page.getByText(/Simoy joined you!/)).toBeVisible();
  await expect(page.getByText("Simoy is flying with you.")).toBeVisible();
  await page.goto("/kins");
  await page.getByRole("link", { name: /Simoy/ }).click();
  await page.getByRole("button", { name: "Take it along" }).click();
  await expect(page.getByRole("heading", { name: "Simoy is with you" })).toBeVisible();
  // It has no home, so it grows on a visit to any place.
  await checkIn(page, "sikat-roastery");
  await page.goto("/kins");
  await expect(page.getByRole("link", { name: /Simoy.*Lv 2/ })).toBeVisible();
});

test("the language stays the way it was set", async ({ page }) => {
  await asJade(page);
  await page.goto("/settings");
  await page.getByRole("button", { name: "Filipino" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Wika" })).toBeVisible();
  await page.goto("/explore");
  await expect(page.getByRole("heading", { level: 2, name: "Malapit sa iyo" })).toBeVisible();
  await page.goto("/settings");
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Language" })).toBeVisible();
});

test("a language chosen on a slow phone sticks, whatever is tapped next", async ({ page }) => {
  await asJade(page);
  await page.goto("/settings");
  await page.route(/\/assets\/fil-/, async (r) => {
    await new Promise((ok) => setTimeout(ok, 1500));
    await r.continue().catch(() => {}); // the page may be gone by then
  });
  // Changed their mind before the words had arrived.
  await page.getByRole("button", { name: "Filipino" }).click();
  await page.getByRole("button", { name: "English" }).click();
  await page.waitForTimeout(2500);
  await expect(page.getByRole("heading", { level: 2, name: "Language" })).toBeVisible();
  // Left the page before the words had arrived.
  await page.reload();
  await page.getByRole("button", { name: "Filipino" }).click();
  await page.goto("/explore");
  await expect(page.getByRole("heading", { level: 2, name: "Malapit sa iyo" })).toBeVisible();
});
