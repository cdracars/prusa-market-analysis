import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { snapshot } from "./fixture";

test.beforeEach(async ({ page }) => {
  await page.route("**/data/current/listings.json", (route) =>
    route.fulfill({ json: snapshot }),
  );
});

test("family, model and component taxonomy combine with card and table views", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /03 MINI/ }).click();
  await expect(page.getByText("1–10 of 11 observations")).toBeVisible();
  await expect(
    page.getByLabel("Model", { exact: true }).locator("option"),
  ).toHaveText(["All models", "MINI+"]);
  await page.getByRole("button", { name: "Table view", exact: true }).click();
  await expect(page.getByRole("table")).toBeVisible();
  await page.getByRole("button", { name: "Card view", exact: true }).click();
  await expect(page.locator(".listing-card")).toHaveCount(10);
  await page
    .getByRole("button", { name: "Parts & upgrades", exact: true })
    .click();
  await page
    .getByLabel("Component group", { exact: true })
    .selectOption("Toolhead & extrusion");
  await expect(page.getByText("1–1 of 1 observations")).toBeVisible();
  await page
    .getByLabel("Component group", { exact: true })
    .selectOption("Motion & frame");
  await expect(
    page.getByRole("heading", { name: "No listings match this view" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "All observations", exact: true })
    .click();
  await expect(
    page.getByLabel("Component group", { exact: true }),
  ).not.toBeVisible();
  await page.getByText("Know your categories", { exact: true }).click();
  await expect(
    page.getByText("Working condition is recorded separately.", {
      exact: false,
    }),
  ).toBeVisible();
});
test("explore, compare, inspect and export a bounded sample", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Find your next build." }),
  ).toBeVisible();
  await expect(
    page.getByText("Historical or undated data", { exact: false }),
  ).toBeVisible();
  await expect(page.getByText("1–10 of 25 observations")).toBeVisible();
  await page.getByRole("button", { name: "Next page", exact: true }).click();
  await expect(page.getByText("11–20 of 25 observations")).toBeVisible();
  await page
    .getByLabel("Search listings", { exact: true })
    .fill("complete printer kit");
  await expect(page.getByText("1–1 of 1 observations")).toBeVisible();
  await page
    .getByRole("button", {
      name: "Original Prusa XL complete printer kit",
      exact: true,
    })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Not recorded", { exact: true })).toBeVisible();
  await expect(
    dialog.getByRole("link", { name: "View on eBay" }),
  ).toHaveAttribute("href", "https://www.ebay.com/itm/123000000001");
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Original Prusa XL complete printer kit",
      exact: true,
    }),
  ).toBeFocused();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const exported = await download;
  expect(exported.suggestedFilename()).toBe("prusa-observations.csv");
  const downloadedPath = await exported.path();
  if (!downloadedPath) throw new Error("CSV download has no local file");
  const csv = await readFile(downloadedPath, "utf8");
  expect(csv).toContain('"family","component_group"');
  expect(csv.trim().split("\r\n")).toHaveLength(2);
  await page
    .getByRole("button", { name: "Reset filters", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Parts & upgrades", exact: true })
    .click();
  await expect(page.getByText("1–1 of 1 observations")).toBeVisible();
  expect(errors).toEqual([]);
});
test("failed refresh and invalid import retain the last good snapshot", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByText("1–10 of 25 observations")).toBeVisible();
  await page.route("**/data/current/listings.json", (route) =>
    route.fulfill({ status: 500, body: "Unavailable" }),
  );
  await page.getByRole("button", { name: "Reload feed", exact: true }).click();
  await expect(page.locator(".error-banner")).toContainText(
    "current snapshot is still shown",
  );
  await expect(page.getByText("1–10 of 25 observations")).toBeVisible();
  await page.getByLabel("Open JSON snapshot").setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.locator(".error-banner")).toContainText(
    "Choose current/listings.json",
  );
  await page.getByLabel("Open JSON snapshot").setInputFiles({
    name: "local-capture.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(snapshot)),
  });
  await expect(page.locator(".error-banner")).not.toBeVisible();
  await expect(
    page.getByText("local-capture.json", { exact: true }),
  ).toBeVisible();
});
test("mobile controls, empty views and keyboard access", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByText("1–10 of 25 observations")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page
    .getByLabel("Search listings", { exact: true })
    .fill("no such printer");
  await expect(
    page.getByRole("heading", { name: "No listings match this view" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Reset filters", exact: true })
    .last()
    .click();
  await expect(page.getByText("1–10 of 25 observations")).toBeVisible();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.screenshot({
    path: "test-results/prusa-index-mobile.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.screenshot({
    path: "test-results/prusa-index-desktop.png",
    fullPage: true,
  });
});

test("the bundled recovered feed loads without a mocked data route", async ({
  page,
}) => {
  await page.unroute("**/data/current/listings.json");
  await page.goto("/");
  await expect(page.getByLabel("Snapshot status")).toContainText("capture");
  await expect(page.locator(".error-banner")).not.toBeVisible();
  await expect(page.locator(".capture-source")).toHaveText("Published feed");
  await page.screenshot({
    path: "test-results/prusa-index-recovered-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/prusa-index-recovered-mobile.png",
    fullPage: true,
  });
});
