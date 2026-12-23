import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/dunes",
        destination: "/stats",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
