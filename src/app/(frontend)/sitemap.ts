import type { MetadataRoute } from 'next'
import { blogPath, postVideos } from '@/lib/blog'
import { getCityPages, getPost, getPosts, getSiteData } from '@/lib/data'
import { cityPath, isInCity } from '@/lib/locations'
import { asMedia, mediaUrl } from '@/lib/media'
import { absolutePublicURL, canonicalURL, latestModified } from '@/lib/seo'

// Built on every request: a cached copy refreshed by an admin save can capture the database before
// the save is committed, and then stays out of date. Search engines fetch it rarely; it is cheap.
export const dynamic = 'force-dynamic'

// Next.js writes sitemap video fields as they are, so text with "&" must be escaped here.
const xmlText = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ home, settings, reels, testimonials }, pages, posts] = await Promise.all([
    getSiteData(),
    getCityPages(),
    getPosts(),
  ])
  // Full posts, for the videos each story shows.
  const stories = (await Promise.all(posts.map((post) => getPost(post.slug)))).filter(
    (post) => post !== null,
  )
  const photos = [
    home.about?.portrait,
    settings.shareImage,
    ...(home.gallery || []).map((item) => item.image),
    ...(home.destinations || []).map((item) => item.image),
    ...(home.services || []).map((item) => item.image),
  ]
  const images = [
    ...new Set(
      photos
        .map((photo) => absolutePublicURL(mediaUrl(photo, 'wide')))
        .filter((url): url is string => Boolean(url)),
    ),
  ]
  return [
    {
      url: canonicalURL(),
      images,
      lastModified: latestModified(
        home.updatedAt,
        settings.updatedAt,
        ...reels.map((r) => r.updatedAt),
        ...testimonials.map((t) => t.updatedAt),
        ...photos.map((photo) => asMedia(photo)?.updatedAt),
        ...pages.map((p) => p.updatedAt),
      ),
    },
    { url: canonicalURL('/privacy') },
    ...(posts.length
      ? [
          {
            url: canonicalURL('/blog'),
            lastModified: latestModified(...posts.map((post) => post.updatedAt)),
          },
        ]
      : []),
    ...stories.map((post) => {
      const imageURL = absolutePublicURL(mediaUrl(post.cover, 'wide'))
      const videos = postVideos(post).map((video) => ({
        title: xmlText(video.title),
        description: xmlText(video.description),
        thumbnail_loc: video.thumbnail,
        content_loc: video.embedUrl ? undefined : video.contentUrl,
        player_loc: video.embedUrl,
        publication_date: video.uploadDate,
        family_friendly: 'yes' as const,
      }))
      return {
        url: canonicalURL(blogPath(post.slug)),
        lastModified: latestModified(post.updatedAt, post.publishedAt),
        images: imageURL ? [imageURL] : undefined,
        videos: videos.length ? videos : undefined,
      }
    }),
    ...pages.map((page) => {
      const image = page.image || home.destinations?.find((d) => isInCity(d.city, page.city))?.image
      const imageURL = absolutePublicURL(mediaUrl(image, 'wide'))
      return {
        url: canonicalURL(cityPath(page.city)),
        lastModified: latestModified(
          page.updatedAt,
          home.updatedAt,
          settings.updatedAt,
          asMedia(image)?.updatedAt,
          ...reels.filter((r) => isInCity(r.location, page.city)).map((r) => r.updatedAt),
        ),
        images: imageURL ? [imageURL] : undefined,
      }
    }),
  ]
}
