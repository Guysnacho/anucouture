import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // Admin photo uploads go through a Server Action (the browser shrinks them first).
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Exposes local D1/R2 bindings to `next dev` (state in .wrangler/state).
initOpenNextCloudflareForDev();

export default nextConfig;
