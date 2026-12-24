import { createRequire } from "node:module";
import path from "node:path";
import { expect, it } from "vitest";

it("pdfjs-dist is the exact version react-pdf depends on, so page and worker match", () => {
  const require = createRequire(path.resolve("package.json"));
  const { dependencies } = require("./package.json");
  const reactPdf = createRequire(require.resolve("react-pdf"));
  expect(dependencies["pdfjs-dist"]).toBe(reactPdf("pdfjs-dist/package.json").version);
});
