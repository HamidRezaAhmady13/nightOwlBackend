import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // reactStrictMode: false,
  // eslint: { ignoreDuringBuilds: true },
  outputFileTracingRoot: __dirname,
  allowedDevOrigins: ["127.0.0.1", "hamidreza-ahmadi.sbs"],

  experimental: {
    serverActions: {
      bodySizeLimit: "1mb",
      allowedOrigins: ["https://hamidreza-ahmadi.sbs", "127.0.0.1"],
      // allowedDevOrigins: ["127.0.0.1"],
    },
  },
  images: {
    qualities: [20, 40, 75, 100],
    unoptimized: true,
  },
};

export default nextConfig;
