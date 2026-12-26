import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // room for a 2 MB profile photo
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
};

export default nextConfig;
