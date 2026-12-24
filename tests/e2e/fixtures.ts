import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { test as base, expect } from "@playwright/test";

const requireFromReactPdf = createRequire(createRequire(path.resolve("package.json")).resolve("react-pdf"));
const pdfjsVersion: string = requireFromReactPdf("pdfjs-dist/package.json").version;

/**
 * Every test fails on an uncaught error, a console error or a broken same-origin request.
 * Third parties never leave the machine: the pdf.js worker the page loads from unpkg is served from
 * node_modules, and only for the version react-pdf depends on.
 */
export const test = base.extend<{ allowedErrors: RegExp[]; guard: void }>({
  allowedErrors: [[], { option: true }],
  guard: [
    async ({ page, context, baseURL, allowedErrors }, use) => {
      const problems: string[] = [];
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
      await context.route(`**/pdfjs-dist@${pdfjsVersion}/build/pdf.worker.min.mjs`, (route) =>
        route.fulfill({
          contentType: "text/javascript",
          headers: { "access-control-allow-origin": "*" },
          body: readFileSync(requireFromReactPdf.resolve("pdfjs-dist/build/pdf.worker.min.mjs"), "utf8"),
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
