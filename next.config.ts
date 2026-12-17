import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // OSM 타일 정책상 Referer를 지우지 않는다. Next.js 기본값(strict-origin-when-cross-origin)을 유지한다.
  experimental: {
    optimizePackageImports: ["leaflet", "react-leaflet"],
  },
};

export default nextConfig;
