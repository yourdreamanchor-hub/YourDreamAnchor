import { convertLexicalToPlaintext } from '@payloadcms/richtext-lexical/plaintext'

import { postCategories } from '@/collections/Posts'
import { mediaUrl } from '@/lib/media'
import { absolutePublicURL } from '@/lib/seo'
import { youtubeVideo } from '@/lib/youtube'
import type { Post, Reel } from '@/payload-types'

export { blogPath } from '@/collections/Posts'

const labels = Object.fromEntries(postCategories.map((c) => [c.value, c.label]))
export const postCategoryLabel = (category: string) => labels[category] ?? category

/** Words of text in a post, for reading time and search engines. */
export function wordCount(body: Post['body']) {
  const text = body
    .map((block) => {
      switch (block.blockType) {
        case 'prose':
          return block.content ? convertLexicalToPlaintext({ data: block.content }) : ''
        case 'pullQuote':
          return block.text
        case 'tip':
          return `${block.title} ${block.body}`
        case 'booking':
          return `${block.heading} ${block.body ?? ''}`
        default:
          return ''
      }
    })
    .join(' ')
  return text.split(/\s+/).filter(Boolean).length
}

/** Minutes to read the text, at a relaxed 200 words a minute; videos and photos are extra. */
export function readingMinutes(body: Post['body']) {
  return Math.max(1, Math.round(wordCount(body) / 200))
}

export function postDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(value))
}

export type PostVideo = {
  title: string
  description: string
  thumbnail: string
  contentUrl?: string
  embedUrl?: string
  uploadDate: string
}

/** Every event video a post shows (cover, embedded reels and clips), once each, for search engines. */
export function postVideos(post: Post): PostVideo[] {
  const reels = [
    post.coverReel,
    ...post.body.flatMap((block) =>
      block.blockType === 'reels'
        ? block.reels || []
        : block.blockType === 'clips'
          ? (block.clips || []).map((clip) => clip.reel)
          : [],
    ),
  ].filter((reel): reel is Reel => Boolean(reel) && typeof reel === 'object')
  const unique = [...new Map(reels.map((reel) => [reel.id, reel])).values()]
  return unique.flatMap((reel) => {
    const youtube = reel.mediaSource === 'youtube' ? youtubeVideo(reel.youtubeUrl) : undefined
    const thumbnail =
      absolutePublicURL(mediaUrl(reel.poster, 'card')) || (youtube ? youtube.poster : undefined)
    const contentUrl = youtube ? undefined : absolutePublicURL(mediaUrl(reel.video))
    if (!thumbnail || (!youtube && !contentUrl)) return []
    return [
      {
        title: reel.title,
        description: reel.caption || reel.title,
        thumbnail,
        contentUrl: contentUrl || youtube?.watchUrl,
        embedUrl: youtube ? `https://www.youtube.com/embed/${youtube.id}` : undefined,
        uploadDate: reel.createdAt,
      },
    ]
  })
}
