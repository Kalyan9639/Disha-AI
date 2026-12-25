import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Keep builds predictable and avoid pulling local data files into traces
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ['sarvamai'],
};

export default nextConfig;
