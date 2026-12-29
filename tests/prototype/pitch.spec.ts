import { expect, test } from "@playwright/test";
import jsQR from "jsqr";
import sharp from "sharp";
import { CAMERA_FILE } from "./scan-fixture";

/** The part of the demo a café owner decides on. If one of these breaks, no app file is published. */
const GL = ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
test.use({
  permissions: ["camera"],
  launchOptions: { args: [...GL, "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${CAMERA_FILE}`], ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}) },
});

test("an owner puts their own café on the map, and the first customer checks in", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Own a café or shop/ }).click();
  await expect(page.getByRole("heading", { name: "Will I give away too much?" })).toBeVisible();
  await page.getByRole("link", { name: "Put your place on the map" }).click();

  const next = page.getByRole("button", { name: "Next" });
  await page.getByLabel("Name of your place").fill("Kape't Pandesal");
  await next.click();
  await expect(page.getByLabel("Street")).not.toHaveValue(""); // found on the map by itself
  await next.click();
  await page.getByLabel("Give it a name").fill("Tasa");
  await next.click();
  await page.getByLabel("It costs you").fill("55");
  await page.getByLabel("A customer spends").fill("150");
  await expect(page.getByText("You give ₱55 after ₱1,650 in sales")).toBeVisible();
  await next.click();
  await page.getByRole("button", { name: "Put Kape't Pandesal on LIBO" }).click(); // the demo doesn't insist on contact details
  await expect(page.getByRole("heading", { name: "Kape't Pandesal is home to Tasa" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Kape't Pandesal, Coffee, Tasa lives here/ })).toBeVisible();

  // Its poster, saved as a picture, really leads back to this café.
  await page.getByRole("link", { name: "See your counter poster" }).click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save as a picture" }).click()]);
  expect(download.suggestedFilename()).toBe("LIBO-poster-kape-t-pandesal.png");
  const { data, info } = await sharp(await download.path()).resize(1100).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  expect(jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data).toMatch(/#\/c\/kape-t-pandesal$/);

  // A customer walks in.
  await page.goto("/place/kape-t-pandesal");
  await page.getByRole("button", { name: "Check in", exact: true }).click();
  await page.getByRole("button", { name: /simulate being here/ }).click();
  await page.getByRole("button", { name: "Check in here" }).click();
  await expect(page.getByRole("heading", { name: "Checked in!" })).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("heading", { name: "Tasa" })).toBeVisible();

  // And the owner sees it.
  await page.goto("/map");
  await page.getByRole("button", { name: "Prototype menu" }).click();
  await page.getByRole("button", { name: /Business view/ }).click();
  await page.goto("/business");
  await expect(page.getByRole("heading", { level: 1, name: "Kape't Pandesal" })).toBeVisible();
  await expect(page.getByText("1 person is raising Tasa")).toBeVisible();
});

test("staff scan a code from another phone, and it only works once", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "a café owner" }).click();
  await expect(page).toHaveURL(/\/business$/);
  await page.goto("/business/redeem");
  // The camera was allowed before, so it opens by itself and reads the code in front of it.
  await expect(page.getByText("Valid. Hand it over!")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Free Moonlight Signature")).toBeVisible();
  await expect(page.getByText("for Ana")).toBeVisible();
  await page.getByRole("button", { name: "Next customer" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /already redeemed/i })).toBeVisible({ timeout: 20_000 });
});

test("the weekly report has last week's story to tell", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "a café owner" }).click();
  await page.getByRole("link", { name: "Your week" }).first().click();
  await page.getByRole("button", { name: "Earlier week" }).click();
  await expect(page.getByText("Last week", { exact: true })).toBeVisible();
  await expect(page.getByText(/Your busiest day was/)).toBeVisible();
  await expect(page.getByText(/than the week before/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "One idea for next week" })).toBeVisible();
});
