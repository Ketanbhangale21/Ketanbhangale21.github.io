import type { NextConfig } from "next";

// Static export for GitHub Pages. cacheComponents/partialPrefetching are unsupported with output: "export".
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
};

export default nextConfig;
