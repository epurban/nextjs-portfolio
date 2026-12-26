// @ts-check

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    // Without this, a git worktree nested in the main checkout resolves to the main checkout's lockfile.
    root: __dirname,
    // pdf.js's modern build crashes in browsers older than about a year. The legacy build has polyfills.
    // These resolve only because pdfjs-dist is a direct dependency. Keep it at the version react-pdf depends on.
    resolveAlias: {
      "pdfjs-dist": "pdfjs-dist/legacy/build/pdf.mjs",
      "pdfjs-dist/web/pdf_viewer.mjs": "pdfjs-dist/legacy/web/pdf_viewer.mjs",
    },
  },
};

module.exports = nextConfig;
