import { expect, test } from "@playwright/test";

test("search understands Filipino, and none of its own suggestions is a dead end", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "a customer" }).click();
  await expect(page).toHaveURL(/\/map/);
  await page.goto("/settings");
  await page.getByRole("button", { name: "Filipino" }).click();
  await page.goto("/map");
  const open = page.getByRole("button", { name: "Maghanap ng lugar, Kin at reward" });
  await open.click();
  const box = page.getByRole("search").getByRole("textbox");

  await box.fill("kap");
  await page.getByRole("button", { name: "Kape na malapit" }).click();
  await expect(box).toHaveValue("Kape na malapit");
  await expect(page.getByRole("link", { name: /Moonlight Café/ })).toBeVisible();

  const first = page.getByRole("list", { name: "Mga mungkahi" }).getByRole("button");
  for (let i = 0; i < 5; i++) {
    await box.fill("");
    await expect(first).toHaveCount(5);
    const label = await first.nth(i).innerText();
    await first.nth(i).click();
    await expect(page.getByText(/nahanap para sa/), label).toBeVisible();
  }

  await box.fill("kanto");
  await expect(page.getByRole("button", { name: /Kanto Kape\s*Kape, Labo Town/ })).toBeVisible();
  await box.press("Enter");
  await expect(page.getByRole("link", { name: /Kanto Kape/ })).toBeVisible();
});
