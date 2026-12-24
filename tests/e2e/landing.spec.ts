import { expect, test } from "./fixtures";

const SKILLS = [
  "Remix",
  "Next.js",
  "React",
  "TypeScript",
  "Tailwind",
  "Vite",
  "Firebase",
  "CSS",
  "HTML",
  "Redis",
  "Datadog",
  "Go",
  "React Native",
  "Node.js",
  "AWS",
  "Git",
  "JavaScript",
  "Vitest",
  "Playwright",
];

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("introduces Edward with a loaded avatar", async ({ page }) => {
  await expect(page).toHaveTitle("Edward Urban");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Edward Urban,");
  const avatar = page.getByAltText("Edward Urban Avatar");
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

test.describe("skill dots", () => {
  test("shows one dot with an icon for every skill", async ({ page }) => {
    const dots = page.getByRole("list", { name: "Skills" }).getByRole("listitem");
    await expect(dots).toHaveCount(SKILLS.length);
    for (const dot of await dots.all()) {
      await expect(dot).toBeVisible();
      const icon = await dot.locator("svg").boundingBox();
      expect(icon?.width).toBeGreaterThan(10);
      expect(await dot.locator("svg").evaluate((svg) => svg.querySelectorAll("path, circle, rect, polygon").length)).toBeGreaterThan(0);
    }
  });

  test("cycles through skill names on its own", async ({ page }) => {
    const label = page.getByRole("list", { name: "Skills" }).locator("p").last();
    await expect(label).not.toHaveText("Skills", { timeout: 6000 });
    const first = await label.textContent();
    expect(SKILLS).toContain(first);
    await expect(label).not.toHaveText(first!, { timeout: 6000 });
  });

  test("hovering a dot names it, grows it and pushes its neighbours away", async ({ page, isMobile }) => {
    test.skip(isMobile, "touch devices have no hover");
    const pool = page.getByRole("list", { name: "Skills" });
    const dots = pool.getByRole("listitem");
    const offset = (i: number) =>
      dots.nth(i).evaluate((el) => {
        const { e, f, a } = new DOMMatrix(getComputedStyle(el).transform);
        return { x: e, y: f, scale: a };
      });

    for (const i of [9, 4]) {
      await page.mouse.move(0, 0);
      await expect.poll(async () => (await offset(i)).scale).toBeCloseTo(1, 1);
      const neighbour = await offset(i + 1);
      const box = (await dots.nth(i).boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 });
      await expect(pool.locator("p").last()).toHaveText(SKILLS[i]);
      await expect.poll(async () => (await offset(i)).scale).toBeCloseTo(1.5, 1);
      const pushed = await offset(i + 1);
      expect(Math.hypot(pushed.x - neighbour.x, pushed.y - neighbour.y)).toBeGreaterThan(2);
    }
  });

  test("tabbing through the dots names each one", async ({ page, isMobile }) => {
    test.skip(isMobile, "no keyboard");
    const pool = page.getByRole("list", { name: "Skills" });
    await pool.getByRole("listitem").first().focus();
    for (const i of [1, 2, 3]) {
      await page.keyboard.press("Tab");
      await expect(pool.getByRole("listitem").nth(i)).toBeFocused();
      await expect(pool.locator("p").last()).toHaveText(SKILLS[i]);
    }
  });

  test("tapping a dot names it", async ({ page, isMobile }) => {
    test.skip(!isMobile, "touch only");
    const pool = page.getByRole("list", { name: "Skills" });
    await pool.getByRole("listitem").nth(9).tap();
    await expect(pool.locator("p").last()).toHaveText(SKILLS[9]);
  });
});
