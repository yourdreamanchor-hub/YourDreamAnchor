import { getPayload } from 'payload'
import { cache } from 'react'

import config from '@/payload.config'
export { asMedia, mediaUrl } from './media'

export const getSiteSettings = cache(async () => {
  const payload = await getPayload({ config: await config })
  return payload.findGlobal({ slug: 'site-settings', depth: 1 })
})

export const getCityPages = cache(async () => {
  const payload = await getPayload({ config: await config })
  const pages = await payload.find({
    collection: 'city-pages',
    where: { published: { equals: true } },
    sort: 'city',
    depth: 1,
    pagination: false,
  })
  return pages.docs
})

export const getSiteData = cache(async () => {
  const payload = await getPayload({ config: await config })

  const [home, settings, reels, testimonials] = await Promise.all([
    payload.findGlobal({ slug: 'home', depth: 1 }),
    getSiteSettings(),
    payload.find({
      collection: 'reels',
      where: { featured: { equals: true } },
      sort: 'order',
      limit: 48,
      depth: 1,
    }),
    payload.find({
      collection: 'testimonials',
      where: { featured: { equals: true } },
      sort: 'order',
      pagination: false,
      limit: 0,
      depth: 1,
    }),
  ])

  // The Games phone plays the chosen game reels in the editor's order, with their videos loaded.
  const chosen = (home.games?.reels ?? []).map((reel) =>
    typeof reel === 'number' ? reel : reel.id,
  )
  const gameReels = chosen.length
    ? (
        await payload.find({
          collection: 'reels',
          where: { id: { in: chosen } },
          limit: chosen.length,
          depth: 1,
        })
      ).docs.sort((a, b) => chosen.indexOf(a.id) - chosen.indexOf(b.id))
    : []

  return { home, settings, reels: reels.docs, testimonials: testimonials.docs, gameReels }
})

export type SiteData = Awaited<ReturnType<typeof getSiteData>>

/** Published blog posts, newest first, with covers for the list. */
export const getPosts = cache(async () => {
  const payload = await getPayload({ config: await config })
  const posts = await payload.find({
    collection: 'posts',
    where: { published: { equals: true } },
    sort: '-publishedAt',
    depth: 1,
    pagination: false,
    limit: 0,
    select: {
      title: true,
      slug: true,
      category: true,
      excerpt: true,
      cover: true,
      publishedAt: true,
      updatedAt: true,
    },
  })
  return posts.docs
})

/** One published post with its videos, photos and reviews loaded. */
export const getPost = cache(async (slug: string) => {
  const payload = await getPayload({ config: await config })
  const posts = await payload.find({
    collection: 'posts',
    where: { and: [{ slug: { equals: slug } }, { published: { equals: true } }] },
    depth: 2,
    limit: 1,
  })
  return posts.docs[0] ?? null
})
