import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'www.eldorado.com.uy' },
      { protocol: 'https', hostname: 'd2pq9zj64xr6bk.cloudfront.net' },
    ],
  },
}

export default nextConfig
