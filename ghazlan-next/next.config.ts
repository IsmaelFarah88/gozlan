import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: ['192.168.1.104', '192.168.1.112', '192.168.1.111', '192.168.56.1', 'localhost', '127.0.0.1']
};

export default nextConfig;
