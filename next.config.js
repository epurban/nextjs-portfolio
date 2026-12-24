// @ts-check

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    // Without this, a git worktree nested in the main checkout resolves to the main checkout's lockfile.
    root: __dirname,
  },
};

module.exports = nextConfig;
