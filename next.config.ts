import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  serverExternalPackages: ["jose", "bcryptjs", "z-ai-web-dev-sdk", "adm-zip"],
};

export default nextConfig;
