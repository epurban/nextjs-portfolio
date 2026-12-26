import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/*
 * macOS ignores filename case and Linux doesn't, so `import "ui/Button"` for `button.tsx` works on a
 * laptop and fails the build in CI. `readdirSync` returns names as stored on disk, which makes these
 * comparisons case-sensitive on both.
 */
const filesUnder = (dir: string) => readdirSync(dir, { recursive: true, encoding: "utf8" }).map((file) => file.split(path.sep).join("/"));

const sources = filesUnder("app").filter((file) => /\.tsx?$/.test(file));
const appFiles = new Set(filesUnder("app"));
const publicFiles = new Set(filesUnder("public"));

const references = (pattern: RegExp) =>
  sources.flatMap((file) => Array.from(readFileSync(path.join("app", file), "utf8").matchAll(pattern), (match) => ({ file, target: match[1] })));

const publicAssets = references(/["'`]\/([\w./-]+\.(?:png|jpe?g|webp|svg|ico|pdf|webmanifest))["'`]/g);
const localImports = references(/(?:from\s+|import\()["']((?:@\/|\.{1,2}\/|app\/)[^"']+)["']/g);

describe("filename casing", () => {
  it.each(publicAssets)("public/$target, used by app/$file, exists", ({ target }) => {
    expect(publicFiles).toContain(target);
  });

  it.each(localImports)("import $target in app/$file resolves", ({ file, target }) => {
    const resolved = target.startsWith(".") ? path.posix.join(path.posix.dirname(file), target) : target.replace(/^(@|app)\//, "");
    expect([".tsx", ".ts", "/index.tsx", "/index.ts"].some((ext) => appFiles.has(resolved + ext))).toBe(true);
  });

  it("found references to check", () => {
    expect(publicAssets.length).toBeGreaterThan(20);
    expect(localImports.length).toBeGreaterThan(20);
  });
});
