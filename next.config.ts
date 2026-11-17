import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Os testes de ponta a ponta usam outra pasta de build para não brigar com o `next dev`.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
