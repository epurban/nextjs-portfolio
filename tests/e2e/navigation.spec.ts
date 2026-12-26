import { expect, test } from "./fixtures";

const PAGES = [
  { link: "experience", path: "/experience", title: "Experience | Edward Urban", content: "DraftKings Pick6" },
  { link: "education", path: "/education", title: "Education | Edward Urban", content: "Digital Technology Leadership Program" },
  { link: "resume", path: "/resume", title: "Resume | Edward Urban", content: null },
  { link: "home", path: "/", title: "Edward Urban", content: "SSR web development is my expertise" },
];

test.describe("client navigation", () => {
  // Emulated phones resize the viewport mid-transition. The browser then skips the animation, not the navigation.
  test.use({ allowedErrors: [/Transition was aborted because of invalid state. Viewport size changed/] });

  test("the nav reaches every page and marks the current one", async ({ page }) => {
    await page.goto("/");
    const nav = page.locator("#nav");
    for (const { link, path, title, content } of PAGES) {
      await nav.getByRole("link", { name: link }).click();
      await expect(page).toHaveURL(path);
      await expect(page).toHaveTitle(title);
      await expect(nav.locator("a.font-medium")).toHaveText([link]);
      if (content) await expect(page.getByText(content).first()).toBeVisible();
    }
    await page.goBack();
    await expect(page).toHaveURL("/resume");
  });
});

for (const scheme of ["light", "dark"] as const) {
  test(`follows the system's ${scheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${scheme}\\b`));
    const lightness = await page.locator("body").evaluate((body) => {
      const canvas = document.createElement("canvas").getContext("2d")!;
      canvas.fillStyle = getComputedStyle(body.parentElement!).backgroundColor;
      canvas.fillRect(0, 0, 1, 1);
      return canvas.getImageData(0, 0, 1, 1).data[0];
    });
    if (scheme === "light") expect(lightness).toBeGreaterThan(200);
    else expect(lightness).toBeLessThan(60);
  });
}

test.describe("unknown URL", () => {
  test.use({ allowedErrors: [/404/] });

  test("returns a 404 page with a working nav", async ({ page }) => {
    const response = await page.goto("/nope");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "404 - Page Not Found" })).toBeVisible();
    await page.locator("#nav").getByRole("link", { name: "home" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Edward Urban, 30x engineer.");
  });
});

test("serves SEO metadata, sitemap, robots, icons and the OG image", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "Edward Urban");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", "https://edwardurban.com/avatar.jpeg");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap.match(/<loc>/g)).toHaveLength(4);
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap: https://edwardurban.com/sitemap.xml");

  const { icons } = await (await request.get("/site.webmanifest")).json();
  for (const url of ["/favicon.ico", "/apple-touch-icon.png", "/avatar.jpeg", ...icons.map((icon: { src: string }) => icon.src)]) {
    expect((await request.get(url)).status(), url).toBe(200);
  }

  const og = await request.get("/og?title=Hello");
  expect(og.headers()["content-type"]).toBe("image/png");
  const png = await og.body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
});
