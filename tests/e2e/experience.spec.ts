import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const opener = (page: Page, project: string) => page.locator(`[role="button"][aria-label^="Open ${project} image"]`);
const modal = (page: Page) => page.locator("div.fixed.inset-0");
const shownImage = (scope: Locator) => scope.locator("img").last();
const opacity = (locator: Locator) => locator.evaluate((el) => Number(getComputedStyle(el).opacity));
const isLoaded = (img: Locator) => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0);

/** Longer than a carousel slide, during which the carousel ignores input. */
const SLIDE_MS = 400;

const swipe = async (page: Page, target: Locator, dx: number) => {
  const box = (await target.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y, { steps: 8 });
  await page.mouse.up();
};

test("lists every project with its logo and links", async ({ page }) => {
  await page.goto("/experience");
  const cards = page.locator('[data-slot="card"]');
  await expect(cards).toHaveCount(9);
  for (const logo of await cards.locator('[data-slot="card-header"] img').all()) {
    await logo.scrollIntoViewIfNeeded();
    await expect.poll(() => isLoaded(logo)).toBe(true);
  }
  const links = cards.getByRole("link");
  expect(await links.evaluateAll((all) => all.map((a) => [a.textContent, a.getAttribute("href"), a.getAttribute("target")]))).toEqual([
    ["Visit Site", "https://pick6.draftkings.com", "_blank"],
    ["View Source", "https://github.com/epurban/EdParty", "_blank"],
    ["Visit Site", "https://ninonline.com", "_blank"],
    ["Visit Site", "https://lumoradeals.com", "_blank"],
    ["View Source", "https://github.com/epurban/nextjs-portfolio", "_blank"],
    ["Watch Video", "https://youtu.be/ElzyGrCVjwc?list=PLCJVf8kosMyJwU24CDArrdwTDPxbgIyyh&t=66", "_blank"],
  ]);
  await expect(page.getByRole("button", { name: /in fullscreen$/ })).toHaveCount(4);
});

test("Lumora is beside Pick6 on wide screens, and right below it on phones", async ({ page, isMobile }) => {
  await page.goto("/experience");
  const cards = page.locator('[data-slot="card"]');
  const boxes = await cards.evaluateAll((all) =>
    all.map((el) => ({ title: el.querySelector('[data-slot="card-title"]')!.textContent, x: el.getBoundingClientRect().x, y: el.getBoundingClientRect().y })),
  );
  const [first, second] = boxes.sort((a, b) => a.y - b.y || a.x - b.x);
  expect([first.title, second.title]).toEqual(["DraftKings Pick6", "Lumora"]);
  expect(second.y === first.y).toBe(!isMobile);
});

test.describe("Lumora video", () => {
  const card = (page: Page) => page.locator('[data-slot="card"]').filter({ hasText: "Lumora is my company" });
  const inCard = (page: Page) => card(page).locator("video");
  const isPlaying = (video: Locator) => video.evaluate((el: HTMLVideoElement) => !el.paused && el.currentTime > 0);
  const scrollTo = (page: Page, target: Locator) => target.evaluate((el) => el.scrollIntoView({ block: "center" }));

  test("downloads and plays once it is in view, and pauses out of it", async ({ page }) => {
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 500 });
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));
    await page.goto("/experience");
    await page.waitForTimeout(1000);
    expect(requests.filter((url) => url.endsWith(".mp4"))).toEqual([]);
    await scrollTo(page, inCard(page));
    await expect.poll(() => isPlaying(inCard(page))).toBe(true);
    await scrollTo(page, page.getByText("DraftKings Pick6"));
    await expect.poll(() => isPlaying(inCard(page))).toBe(false);
  });

  test("stays paused once paused", async ({ page }) => {
    await page.goto("/experience");
    await scrollTo(page, inCard(page));
    await card(page).getByRole("button", { name: "Pause video" }).click();
    await page.waitForTimeout(500);
    expect(await isPlaying(inCard(page))).toBe(false);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("waits for Play with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/experience");
    await scrollTo(page, inCard(page));
    await page.waitForTimeout(500);
    expect(await isPlaying(inCard(page))).toBe(false);
    await card(page).getByRole("button", { name: "Play video" }).click();
    await expect.poll(() => isPlaying(inCard(page))).toBe(true);
  });

  test("opens in fullscreen where it was, and Escape returns to the card", async ({ page }) => {
    await page.goto("/experience");
    await scrollTo(page, inCard(page));
    await expect.poll(() => inCard(page).evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(1);
    const opener = page.getByRole("button", { name: "Open Lumora video in fullscreen" });
    await opener.click();
    const large = page.getByRole("dialog", { name: "Lumora video" }).locator("video");
    await expect.poll(() => isPlaying(large)).toBe(true);
    expect(await large.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(1);
    expect(await isPlaying(inCard(page))).toBe(false);
    expect((await large.boundingBox())!.width).toBeGreaterThan(page.viewportSize()!.width * 0.85);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(opener).toBeFocused();
    await expect.poll(() => isPlaying(inCard(page))).toBe(true);
  });
});

test("preloads the first screenshot of each carousel", async ({ request }) => {
  const response = await request.get("/experience");
  // Next sends preloads as <link> tags or in the Link header, depending on the version.
  const html = `${await response.text()} ${response.headers()["link"] ?? ""}`;
  const preloads = (html.match(/<link[^>]+rel="preload"[^>]*>|<[^>]+>;\s*rel="?preload[^,]*/g) ?? []).join(" ");
  for (const image of ["pick-six-1.jpg", "marketplace-1.jpg", "nin-online.png"]) expect(preloads).toContain(image);
});

test("fades each screenshot in once it has loaded", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/_next\/image.*pick-six-1\.jpg/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/experience", { waitUntil: "domcontentloaded" });
  const image = shownImage(opener(page, "DraftKings Pick6"));
  await expect(page.getByAltText("Pick6 Logo")).toBeVisible();
  expect(await opacity(image)).toBe(0);

  // Record every opacity the browser paints: a fade passes through values between 0 and 1.
  await image.evaluate((el) => {
    const seen: number[] = [];
    (window as unknown as { seen: number[] }).seen = seen;
    const sample = () => {
      seen.push(Number(getComputedStyle(el).opacity));
      requestAnimationFrame(sample);
    };
    sample();
  });
  release();
  await expect.poll(() => opacity(image)).toBe(1);
  expect(await isLoaded(image)).toBe(true);
  const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
  expect(seen.some((value) => value > 0 && value < 1)).toBe(true);
});

test.describe("card carousel", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/experience");
    await opener(page, "DraftKings Marketplace").scrollIntoViewIfNeeded();
  });

  test("steps with the hover arrows and wraps around", async ({ page, isMobile }) => {
    test.skip(isMobile, "touch devices have no hover");
    const carousel = opener(page, "DraftKings Marketplace");
    const frame = carousel.locator("..");
    await expect(frame.locator("button:has(svg)")).toHaveCount(0);
    await carousel.hover();
    const arrows = frame.locator("button:has(svg)");
    await expect(arrows).toHaveCount(2);

    await arrows.first().click();
    await expect(carousel).toHaveAccessibleName(/image 4 of 4/);
    await page.waitForTimeout(SLIDE_MS);
    await arrows.last().click();
    await expect(carousel).toHaveAccessibleName(/image 1 of 4/);
    await expect(modal(page)).toHaveCount(0);

    await page.mouse.move(0, 0);
    await expect(arrows).toHaveCount(0);
  });

  test("jumps with the indicators, and the new screenshot is visible", async ({ page }) => {
    const carousel = opener(page, "DraftKings Marketplace");
    await carousel.locator("..").locator("button:not(:has(svg))").nth(2).click();
    await expect(carousel).toHaveAccessibleName(/image 3 of 4/);
    await expect(carousel.locator("img")).toHaveCount(1);
    await expect.poll(() => isLoaded(shownImage(carousel))).toBe(true);
    await expect.poll(() => opacity(shownImage(carousel))).toBe(1);
  });

  test("swipes, and a swipe leaves fullscreen closed", async ({ page }) => {
    const carousel = opener(page, "DraftKings Marketplace");
    await swipe(page, carousel, -120);
    await expect(carousel).toHaveAccessibleName(/image 2 of 4/);
    await page.waitForTimeout(SLIDE_MS);
    await expect(modal(page)).toHaveCount(0);
    await swipe(page, carousel, 120);
    await expect(carousel).toHaveAccessibleName(/image 1 of 4/);
    await page.waitForTimeout(SLIDE_MS);
    await expect(modal(page)).toHaveCount(0);

    // The swipe must not swallow the next real click.
    await carousel.click();
    await expect(modal(page)).toBeVisible();
  });
});

test.describe("fullscreen", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/experience");
  });

  test("opens on the current screenshot, filling the viewport at 16:9", async ({ page }) => {
    const carousel = opener(page, "DraftKings Marketplace");
    await carousel.scrollIntoViewIfNeeded();
    await carousel.locator("..").locator("button:not(:has(svg))").nth(1).click();
    await expect(carousel).toHaveAccessibleName(/image 2 of 4/);
    await page.waitForTimeout(SLIDE_MS);
    await carousel.click();

    const image = shownImage(modal(page));
    await expect(image).toHaveAttribute("alt", "Marketplace Screenshot 2");
    await expect.poll(() => isLoaded(image)).toBe(true);
    await expect.poll(() => opacity(image)).toBe(1);

    const { width, height } = page.viewportSize()!;
    const backdrop = (await modal(page).boundingBox())!;
    expect(backdrop).toMatchObject({ x: 0, y: 0, width, height });
    const box = (await image.boundingBox())!;
    // Its padding squeezes the frame slightly on phones, so this is 16:9 only to within a few percent.
    expect(Math.abs(box.width / box.height / (16 / 9) - 1)).toBeLessThan(0.05);
    expect(Math.max(box.width / width, box.height / height)).toBeGreaterThan(0.85);
  });

  test("steps and swipes through screenshots without moving the card behind it", async ({ page }) => {
    const carousel = opener(page, "DraftKings Marketplace");
    await carousel.click();
    const shown = modal(page).locator("img");
    const showsOnly = async (alt: string) => {
      // While a slide runs, the outgoing screenshot is still there.
      await expect.poll(() => shown.evaluateAll((all) => all.map((img) => (img as HTMLImageElement).alt))).toEqual([alt]);
      await page.waitForTimeout(SLIDE_MS);
    };
    await showsOnly("Marketplace Screenshot 1");
    await modal(page).locator("button:not(:has(svg))").nth(1).click();
    await showsOnly("Marketplace Screenshot 2");
    await swipe(page, shown, -120);
    await showsOnly("Marketplace Screenshot 3");
    await expect(modal(page)).toBeVisible();
    await expect(carousel).toHaveAccessibleName(/image 1 of 4/);
  });

  test("closes from the button and from the backdrop, and opens again", async ({ page }) => {
    const carousel = opener(page, "DraftKings Pick6");
    await carousel.click();
    await modal(page).locator("button:has(svg.lucide-x):visible").click();
    await expect(modal(page)).toHaveCount(0);

    await carousel.click();
    await expect(modal(page)).toBeVisible();
    await modal(page).click({ position: { x: 5, y: 5 } });
    await expect(modal(page)).toHaveCount(0);
  });

  test("opens and closes from the keyboard, and returns focus to the card", async ({ page }) => {
    await opener(page, "Nin Online").focus();
    await page.keyboard.press("Enter");
    await expect(shownImage(modal(page))).toHaveAttribute("alt", "Nin Online Screenshot");
    await expect(modal(page)).toBeFocused();
    // Escape has to work wherever focus is.
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await page.keyboard.press("Escape");
    await expect(modal(page)).toHaveCount(0);
    await expect(opener(page, "Nin Online")).toBeFocused();
  });

  test("stays open when a drag is released over the backdrop", async ({ page }) => {
    await opener(page, "DraftKings Pick6").click();
    await page.waitForTimeout(SLIDE_MS);
    const frame = (await shownImage(modal(page)).boundingBox())!;
    await page.mouse.move(frame.x + frame.width / 2, frame.y + 10);
    await page.mouse.down();
    await page.mouse.move(frame.x + frame.width / 2 - 80, 3, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(SLIDE_MS);
    await expect(modal(page)).toBeVisible();
  });
});
