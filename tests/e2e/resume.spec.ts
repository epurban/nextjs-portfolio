import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const PDF = readFileSync("public/ed-urban-resume.pdf");

test("opens directly in the browser as a PDF", async ({ request }) => {
  const response = await request.get("/ed-urban-resume.pdf");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("application/pdf");
  // `attachment` would make the browser download it instead of showing it.
  expect(response.headers()["content-disposition"] ?? "inline").toMatch(/^inline/);
  expect((await response.body()).equals(PDF)).toBe(true);
});

const expectResumeDrawn = async (page: Page) => {
  await page.goto("/resume");
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible();
  // Share of dark pixels: a failed render leaves the canvas blank, text covers a few percent of it.
  const ink = () =>
    canvas.evaluate((el: HTMLCanvasElement) => {
      const { data } = el.getContext("2d")!.getImageData(0, 0, el.width, el.height);
      let dark = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 0 && data[i] + data[i + 1] + data[i + 2] < 384) dark++;
      return dark / (data.length / 4);
    });
  await expect.poll(ink).toBeGreaterThan(0.01);
  expect(await ink()).toBeLessThan(0.5);

  const { width, height } = (await canvas.boundingBox())!;
  expect(height / width).toBeCloseTo(11 / 8.5, 1);
  expect(width).toBeLessThanOrEqual(page.viewportSize()!.width);
};

test("draws the resume on the page", async ({ page }) => {
  await expectResumeDrawn(page);
});

test.describe("in a browser from 2024", () => {
  test.use({ olderBrowser: true });

  test("draws the resume on the page", async ({ page }) => {
    await expectResumeDrawn(page);
  });
});

test("downloads the PDF", async ({ page, isMobile }) => {
  await page.goto("/resume");
  await expect(page.locator("canvas")).toBeVisible();
  const download = page.waitForEvent("download");
  if (isMobile) await page.getByText("💾 Download").click();
  else await page.locator("canvas").click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("ed-urban-resume.pdf");
  expect(readFileSync(await file.path()).equals(PDF)).toBe(true);
});

test("downloads from the keyboard", async ({ page, isMobile }) => {
  test.skip(isMobile, "no keyboard");
  await page.goto("/resume");
  await expect(page.locator("canvas")).toBeVisible();
  await page.locator("section:has(canvas)").focus();
  const download = page.waitForEvent("download");
  await page.keyboard.press("Enter");
  expect((await download).suggestedFilename()).toBe("ed-urban-resume.pdf");
});

test("shows the save cursor over the resume", async ({ page, isMobile }) => {
  test.skip(isMobile, "touch devices have no hover");
  await page.goto("/resume");
  await expect(page.getByText("💾")).toHaveCount(0);
  await page.locator("canvas").hover();
  await expect(page.getByText("💾")).toBeVisible();
});
