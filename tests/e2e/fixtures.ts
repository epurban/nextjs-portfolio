import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { test as base, expect } from "@playwright/test";

const requireFromReactPdf = createRequire(createRequire(path.resolve("package.json")).resolve("react-pdf"));
const pdfjsVersion: string = requireFromReactPdf("pdfjs-dist/package.json").version;

/** Built-ins that pdf.js's modern build uses and browsers from 2024 and 2025 lack. The legacy build brings its own. */
const removeRecentBuiltIns = () => {
  for (const type of [Map, WeakMap]) {
    delete (type.prototype as unknown as Record<string, unknown>).getOrInsert;
    delete (type.prototype as unknown as Record<string, unknown>).getOrInsertComputed;
  }
  delete (Math as unknown as Record<string, unknown>).sumPrecise;
};

/**
 * Every test fails on an uncaught error, a console error or a broken same-origin request.
 * Third parties never leave the machine: the pdf.js worker the page loads from unpkg is served from
 * node_modules, and only for the version react-pdf depends on.
 */
export const test = base.extend<{ allowedErrors: RegExp[]; olderBrowser: boolean; guard: void }>({
  allowedErrors: [[], { option: true }],
  olderBrowser: [false, { option: true }],
  guard: [
    async ({ page, context, baseURL, allowedErrors, olderBrowser }, use) => {
      const problems: string[] = [];
      if (olderBrowser) await context.addInitScript(removeRecentBuiltIns);
      page.on("pageerror", (error) => problems.push(`uncaught: ${error.message}`));
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(`console: ${message.text()} (${message.location().url})`);
      });
      page.on("response", (response) => {
        if (response.url().startsWith(new URL(baseURL!).origin) && response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
      });
      await context.route(
        (url) => url.origin !== new URL(baseURL!).origin && url.protocol.startsWith("http"),
        (route) => route.abort(),
      );
      await context.route(`**/pdfjs-dist@${pdfjsVersion}/{build,legacy/build}/pdf.worker.min.mjs`, (route) =>
        route.fulfill({
          contentType: "text/javascript",
          headers: { "access-control-allow-origin": "*" },
          // Init scripts don't run in workers, so an older browser is simulated in the worker's own source.
          body:
            (olderBrowser ? `(${removeRecentBuiltIns})();\n` : "") +
            readFileSync(requireFromReactPdf.resolve(new URL(route.request().url()).pathname.replace(/^\/pdfjs-dist@[^/]+/, "pdfjs-dist")), "utf8"),
        }),
      );
      // Injected by Vercel's edge, so they only exist on a deployment.
      await context.route(/\/_vercel\/(insights|speed-insights)\/script\.js$/, (route) => route.fulfill({ contentType: "text/javascript", body: "" }));

      await use();

      expect(problems.filter((problem) => !allowedErrors.some((allowed) => allowed.test(problem)))).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
