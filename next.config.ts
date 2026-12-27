import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/e/:id", destination: "/brand/:id", permanent: true },
      { source: "/town/:category", destination: "/", permanent: false },
      { source: "/town/:category/:week", destination: "/", permanent: false },
      { source: "/course/:category", destination: "/", permanent: false },
      { source: "/course/:category/:week", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
