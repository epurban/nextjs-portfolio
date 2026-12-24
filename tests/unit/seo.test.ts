import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import robots from "app/robots";
import sitemap, { baseUrl } from "app/sitemap";

describe("sitemap", () => {
  it("lists every page at its production URL, and each one has a page file", async () => {
    const entries = await sitemap();
    expect(entries.map((entry) => entry.url)).toEqual([baseUrl, `${baseUrl}/experience`, `${baseUrl}/education`, `${baseUrl}/resume`]);
    for (const { url, lastModified } of entries) {
      expect(existsSync(path.join("app", new URL(url).pathname, "page.tsx"))).toBe(true);
      expect(lastModified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe("robots", () => {
  it("allows crawling and points at the sitemap", () => {
    expect(robots()).toEqual({
      rules: [{ userAgent: "*", allow: "/" }],
      sitemap: `${baseUrl}/sitemap.xml`,
    });
  });
});
