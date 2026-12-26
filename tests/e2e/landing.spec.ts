import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("introduces Edward with a loaded avatar", async ({ page }) => {
  await expect(page).toHaveTitle("Edward Urban");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Edward Urban, 30x engineer.");
  const avatar = page.locator("h1 img");
  await expect(avatar).toBeVisible();
  await expect.poll(() => avatar.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

for (const [name, href, newTab] of [
  ["Check out my public projects", "https://github.com/epurban", true],
  ["Connect with me on LinkedIn", "https://www.linkedin.com/in/epurban", true],
  ["Shoot me an email", "mailto:edurbancodes@gmail.com", false],
] as const) {
  test(`contact link: ${name}`, async ({ page }) => {
    const link = page.getByRole("link", { name });
    await expect(link).toHaveAttribute("href", href);
    // An icon-only link: with the icon missing it is an empty box.
    await expect(link.locator("svg")).toBeVisible();
    if (newTab) {
      const popup = page.waitForEvent("popup");
      await link.click();
      await popup;
      await expect(page).toHaveURL("/");
    } else {
      await expect(link).not.toHaveAttribute("target", "_blank");
    }
  });
}

test("See my impact scrolls to the section, clear of the nav", async ({ page }) => {
  await page.getByRole("link", { name: "See my impact" }).click();
  const section = page.locator("#my-work");
  await expect(section.getByRole("heading", { level: 2 })).toBeInViewport();
  // It stops under the 50px nav, or sooner if the page ends first.
  const { height } = (await section.boundingBox())!;
  const top = Math.max(50, page.viewportSize()!.height - height);
  await expect.poll(async () => Math.abs((await section.boundingBox())!.y - top)).toBeLessThanOrEqual(1);
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`See my impact ${reducedMotion === "reduce" ? "jumps with reduced motion" : "scrolls smoothly"}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    /** Where the page is scrolled to in each frame after the click, until it has stayed put for a while. */
    const positions = await page.evaluate(async () => {
      const scroller = document.querySelector("main")!.parentElement!;
      document.querySelector<HTMLElement>('a[href="#my-work"]')!.click();
      const seen = [scroller.scrollTop];
      for (let still = 0; still < 20; ) {
        await new Promise(requestAnimationFrame);
        still = scroller.scrollTop === seen.at(-1) ? still + 1 : 0;
        seen.push(scroller.scrollTop);
      }
      return [...new Set(seen)];
    });
    expect(positions.at(-1)).toBeGreaterThan(100);
    if (reducedMotion === "reduce") expect(positions).toHaveLength(1);
    else expect(positions.length).toBeGreaterThan(5);
  });
}

test("scrolling by hand stops the smooth scroll", async ({ page, isMobile }) => {
  test.skip(isMobile, "touch devices have no wheel");
  const link = page.getByRole("link", { name: "See my impact" });
  await link.click();
  await page.mouse.wheel(0, -2000);
  await page.waitForTimeout(1200);
  await expect(link).toBeInViewport();
});

test("only the page content scrolls, so the nav stays put on a tall window", async ({ page }) => {
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 1080 });
  await page.getByRole("link", { name: "See my impact" }).click();
  await expect(page.locator("#my-work").getByRole("heading", { level: 2 })).toBeInViewport();
  await expect(page.locator("#nav")).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBe(0);
});

test("See my impact can be used twice, and Back still works after it", async ({ page }) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  const link = page.getByRole("link", { name: "See my impact" });
  const heading = page.locator("#my-work").getByRole("heading", { level: 2 });
  await link.click();
  await expect(heading).toBeInViewport();
  await link.scrollIntoViewIfNeeded();
  await link.click();
  await expect(heading).toBeInViewport();

  await page.locator("#nav").getByRole("link", { name: "experience" }).click();
  await expect(page).toHaveURL("/experience");
  await expect(link).toHaveCount(0);
  await page.goBack();
  await expect(link).toBeAttached();
  await expect(page).toHaveURL("/");
  // A stuck transition takes four seconds to give up.
  await page.waitForTimeout(4500);
  expect(errors).toEqual([]);
});

test("another page opens at its top, even while the homepage is still scrolling", async ({ page }) => {
  await page.getByRole("link", { name: "See my impact" }).click();
  await page.locator("#nav").getByRole("link", { name: "experience" }).click();
  await expect(page).toHaveURL("/experience");
  await expect.poll(() => page.locator("main").evaluate((main) => main.parentElement!.scrollTop)).toBe(0);
});

test("nothing is wider than the screen", async ({ page }) => {
  for (const width of [page.viewportSize()!.width, 360]) {
    await page.setViewportSize({ width, height: 800 });
    const scroller = page.locator("main").locator("..");
    expect(await scroller.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  }
});

test.describe("widget story", () => {
  const story = (page: Page) => page.locator("#my-work");

  test("tapping a player in the phone opens the Pick’Em tab with that pick, and Sports returns", async ({ page }) => {
    const pick = story(page).getByRole("button", { name: "Less than 268.5 Passing Yards for D. Mercer" });
    await pick.click();
    await expect(story(page).getByText("Less than 268.5 Passing Yards", { exact: true })).toBeInViewport();
    await expect(story(page).getByRole("button", { name: /It talks to the native app/ })).toHaveAttribute("aria-pressed", "true");
    await expect(pick).toBeHidden();
    await story(page).getByRole("button", { name: "Sports", exact: true }).click();
    await expect(pick).toBeVisible();
  });

  test("each step changes the phone", async ({ page, isMobile }) => {
    const step = (name: RegExp) => story(page).getByRole("button", { name });
    const players = story(page).getByRole("button", { name: /for D. Mercer/ });
    await step(/It talks to the native app/).click();
    await expect(story(page).getByText("More than 268.5 Passing Yards", { exact: true })).toBeVisible();
    await step(/I led testing/).click();
    await expect(players).toHaveCount(0);
    await expect(players.first()).toBeVisible();
    await expect(story(page).getByTestId("step-detail")).toBeVisible({ visible: !isMobile });
    await step(/We made it fast/).click();
    await expect(step(/We made it fast/)).toBeInViewport({ ratio: 0.9 });
    if (!isMobile) await expect(story(page).getByText("After: scaled up for the expected traffic")).toBeInViewport();
  });

  test("swiping the steps starts the one it ends on, and a dot goes to its step", async ({ page, isMobile }) => {
    test.skip(!isMobile, "the steps are a list on wide screens");
    const step = (name: RegExp) => story(page).getByRole("button", { name });
    await story(page).getByRole("list").first().evaluate((list) => list.scrollBy({ left: list.clientWidth * 0.8, behavior: "smooth" }));
    await expect(step(/It talks to the native app/)).toHaveAttribute("aria-pressed", "true");
    await expect(step(/Pick’Em/)).toHaveAttribute("aria-pressed", "true");
    await step(/Part 4 of 4/).click();
    await expect(step(/We made it fast/)).toHaveAttribute("aria-pressed", "true");
    await expect(step(/We made it fast/)).toBeInViewport({ ratio: 0.9 });
    // The row passes other steps on its way, and must not stop on one.
    await page.waitForTimeout(800);
    await expect(step(/We made it fast/)).toHaveAttribute("aria-pressed", "true");
  });

  test("links to the live widget", async ({ page }) => {
    await expect(story(page).getByRole("link", { name: "See the live widget route" })).toHaveAttribute("href", "https://pick6.draftkings.com/static-app/osb/merch-widget");
  });

  test("shows the app's icon beside the heading", async ({ page }) => {
    const icon = story(page).locator("img").first();
    await icon.scrollIntoViewIfNeeded();
    await expect.poll(() => icon.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  });

  test("links to the app on the App Store", async ({ page }) => {
    await expect(story(page).getByRole("heading", { level: 2 }).getByRole("link", { name: "DraftKings Sports app" })).toHaveAttribute("href", /apps\.apple\.com\/.*id1375031369$/);
  });

  test("never makes the page scroll sideways", async ({ page }) => {
    const main = page.locator("main");
    expect(await main.evaluate((el) => el.parentElement!.scrollWidth - el.parentElement!.clientWidth)).toBe(0);
  });
});

test.describe("skill honeycomb", () => {
  const field = (page: Page) => page.getByRole("group", { name: /honeycomb/ });
  const label = (page: Page) => page.getByTestId("active-skill");
  /** Each drawn skill's name, centre on screen and scale. */
  const dots = (page: Page) =>
    field(page).evaluate((el) =>
      Array.from(el.querySelectorAll<HTMLElement>("[data-skill]"), (dot) => {
        const box = dot.getBoundingClientRect();
        return { name: dot.dataset.skill!, x: box.x + box.width / 2, y: box.y + box.height / 2, scale: new DOMMatrix(getComputedStyle(dot).transform).a };
      }).filter((dot) => dot.scale > 0),
    );
  /** A full-size dot near the centre that isn't highlighted. */
  const pick = async (page: Page) => {
    const box = (await field(page).boundingBox())!;
    const name = await label(page).textContent();
    return (await dots(page)).find(
      (dot) => dot.name !== name && Math.abs(dot.scale - 1) < 0.01 && Math.hypot(dot.x - box.x - box.width / 2, dot.y - box.y - box.height / 2) < 90,
    )!;
  };

  test("lists 46 skills and draws an icon for each", async ({ page }) => {
    await expect(page.getByRole("list", { name: "Skills" }).getByRole("listitem")).toHaveCount(46);
    const icons = field(page).locator("[data-skill]");
    await expect(icons).toHaveCount(46);
    // T3 Code's is text.
    await expect(icons.locator("svg")).toHaveCount(45);
    expect((await dots(page)).length).toBeGreaterThan(20);
  });

  test("drifts, brings in new skills and moves the highlight by itself", async ({ page }) => {
    const first = await label(page).textContent();
    const before = await dots(page);
    await expect(label(page)).not.toHaveText(first!, { timeout: 6000 });
    await expect
      .poll(async () => (await dots(page)).filter(({ name }) => !before.some((dot) => dot.name === name)).length, { timeout: 15_000 })
      .toBeGreaterThan(0);
  });

  test("hovering a dot stops the drift, names it and grows it", async ({ page, isMobile }) => {
    test.skip(isMobile, "touch devices have no hover");
    const target = await pick(page);
    await page.mouse.move(target.x, target.y);
    await expect(label(page)).toHaveText(target.name);
    const find = async () => (await dots(page)).find(({ name }) => name === target.name)!;
    await expect.poll(async () => (await find()).scale).toBeCloseTo(1.5, 1);
    const { x } = await find();
    await page.waitForTimeout(3000);
    await expect(label(page)).toHaveText(target.name);
    expect((await find()).x).toBeCloseTo(x, 0);

    await page.mouse.move(5, 5);
    await expect(label(page)).not.toHaveText(target.name, { timeout: 6000 });
  });

  test("tapping a dot names it and holds it", async ({ page, isMobile }) => {
    test.skip(!isMobile, "touch only");
    await field(page).scrollIntoViewIfNeeded();
    const target = await pick(page);
    await page.touchscreen.tap(target.x, target.y);
    await expect(label(page)).toHaveText(target.name);
    await page.waitForTimeout(4000);
    await expect(label(page)).toHaveText(target.name);
  });

  test("arrow keys browse the skills", async ({ page, isMobile }) => {
    test.skip(isMobile, "no keyboard");
    await field(page).focus();
    const names = new Set([await label(page).textContent()]);
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press("ArrowRight");
      await expect.poll(async () => names.has(await label(page).textContent())).toBe(false);
      names.add(await label(page).textContent());
    }
  });

  test("Pause stops it", async ({ page }) => {
    await page.getByRole("button", { name: "Pause skill animation" }).click();
    await page.mouse.move(5, 5);
    await page.waitForTimeout(600);
    const [name, before] = [await label(page).textContent(), await dots(page)];
    await page.waitForTimeout(3500);
    expect(await dots(page)).toEqual(before);
    await expect(label(page)).toHaveText(name!);
  });

  test("doesn't drift for people who prefer reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    const skills = async () => (await dots(page)).map(({ name }) => name);
    const before = await skills();
    const first = await label(page).textContent();
    await expect(label(page)).not.toHaveText(first!, { timeout: 6000 });
    await page.waitForTimeout(2000);
    expect(await skills()).toEqual(before);
  });
});
