import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  // Lets the test server build into its own folder alongside a running dev server.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  headers: async () => [
    {
      source: '/admin/:path*',
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }],
    },
    ...(process.env.VERCEL_ENV === 'preview'
      ? [
          {
            source: '/:path*',
            headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
          },
        ]
      : []),
    ...[
      // Every hero film and cover carries a version in its name (hero-sangeet-phone-v1.mp4…), and
      // a changed film gets a new version, so browsers may keep these for a year.
      '/media/:file(hero-.+-v\\d+(?:-poster)?\\.(?:mp4|jpg))',
      '/media/games-celebration-v1.webp',
      '/brand/anchor-monogram-v1.svg',
      '/brand/anchor-icon-v1.svg',
      '/brand/anchor-apple-icon-v1.png',
    ].map((source) => ({
      source,
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    })),
  ],
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
