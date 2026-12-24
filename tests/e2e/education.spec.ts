import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

/** The tooltip trigger replaces the card's own `data-slot`. */
const educationCards = (page: Page) => page.locator('[data-slot="tooltip-trigger"]:has([data-slot="card-content"])');

test("lists each program with its logo, courses and links", async ({ page }) => {
  await page.goto("/education");
  const cards = educationCards(page);
  await expect(cards).toHaveCount(4);
  await expect(cards.first()).toContainText("Georgia Institute of Technology");
  await expect(cards.nth(2).getByRole("listitem")).toHaveCount(17);
  for (const logo of await cards.locator("img").all()) {
    await logo.scrollIntoViewIfNeeded();
    await expect.poll(() => logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }
  await expect(page.getByRole("link", { name: "Read more about the program here." })).toHaveAttribute("target", "_blank");
  await expect(page.getByRole("link", { name: "William J. Branstrom Prize" })).toHaveAttribute("rel", "noopener noreferrer");
});

test("shows a card's dates on hover", async ({ page, isMobile }) => {
  test.skip(isMobile, "touch devices have no hover");
  await page.goto("/education");
  await educationCards(page).first().hover();
  await expect(page.getByRole("tooltip")).toHaveText("May 2020 - April 2021");
});

test("shows a card's dates on keyboard focus", async ({ page }) => {
  await page.goto("/education");
  await educationCards(page).nth(1).focus();
  await expect(page.getByRole("tooltip")).toHaveText("July 2019 - July 2021");
});
