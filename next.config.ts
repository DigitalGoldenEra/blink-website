import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/stats",
        destination: "/dunes",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
