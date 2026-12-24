// @ts-check

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    // Without this, a git worktree nested in the main checkout resolves to the main checkout's lockfile.
    root: __dirname,
    resolveAlias: {
      canvas: "",
    },
  },
  webpack: (config) => {
    config.resolve.alias.canvas = false;
    return config;
  },
};

module.exports = nextConfig;
