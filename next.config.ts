import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['pg'],
  experimental: {
    serverActions: {
      allowedOrigins: ['localhost:3002'],
    },
  },
};

export default nextConfig;
