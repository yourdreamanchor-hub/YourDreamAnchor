/**
 * Creates (or updates, matched by slug) the blog posts in src/content/blog-posts.ts.
 *
 *   pnpm payload run scripts/add-blog-posts.ts             # write to the database in .env
 *   BLOG_EMIT=out.json pnpm payload run scripts/add-blog-posts.ts
 *       # only convert the text to rich text and write the posts, with unresolved references, to a
 *       # file, for creating them on another site through its REST API.
 *
 * Posts are published unless BLOG_DRAFT=1 is set.
 */
import fs from 'fs'
import { getPayload } from 'payload'
import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'

import config from '../src/payload.config'
import { blogPosts, type BlogBlock } from '../src/content/blog-posts'

// `payload run` does not pass extra arguments to the script, so options come from the environment.
const emit = process.env.BLOG_EMIT
const published = process.env.BLOG_DRAFT !== '1'

const payload = await getPayload({ config })
const editorConfig = await editorConfigFactory.default({ config: payload.config })
const richText = (markdown: string) => convertMarkdownToLexical({ editorConfig, markdown })

// Rich text first: this part needs no database.
const converted = blogPosts.map((post) => ({
  ...post,
  body: post.body.map((block) =>
    block.type === 'prose' ? { ...block, content: richText(block.markdown) } : block,
  ),
}))

if (emit) {
  fs.writeFileSync(emit, JSON.stringify(converted, null, 2))
  payload.logger.info(`Wrote ${converted.length} posts to ${emit}`)
  process.exit(0)
}

const [reels, media, reviews] = await Promise.all([
  payload.find({ collection: 'reels', limit: 0, pagination: false, depth: 0 }),
  payload.find({ collection: 'media', limit: 0, pagination: false, depth: 0 }),
  payload.find({ collection: 'testimonials', limit: 0, pagination: false, depth: 0 }),
])
const missing: string[] = []
const reel = (title: string) => {
  const found = reels.docs.find((doc) => doc.title === title)
  if (!found) missing.push(`reel "${title}"`)
  return found?.id
}
// Production storage adds a numeric suffix to file names (DRZoPOqGP-P_13-1.jpg).
const photo = (stem: string) => {
  const pattern = new RegExp(`^${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:-\\d+)?\\.[a-z]+$`)
  const found = media.docs.find((doc) => pattern.test(doc.filename || ''))
  if (!found) missing.push(`photo "${stem}"`)
  return found?.id
}
const review = (start: string) => {
  const found = reviews.docs.find((doc) => doc.quote.startsWith(start))
  if (!found) missing.push(`review "${start}"`)
  return found?.id
}
const present = <T>(values: (T | undefined)[]) => values.filter((v): v is T => v !== undefined)

type Converted = BlogBlock & { content?: unknown }
const toBlock = (block: Converted) => {
  switch (block.type) {
    case 'prose':
      return { blockType: 'prose', content: block.content }
    case 'reels': {
      const ids = present(block.reels.map(reel))
      return ids.length ? { blockType: 'reels', reels: ids, caption: block.caption } : null
    }
    case 'clips': {
      const clips = block.clips.flatMap((clip) => {
        const id = reel(clip.reel)
        return id ? [{ reel: id, start: clip.start, length: clip.length }] : []
      })
      return clips.length ? { blockType: 'clips', clips, caption: block.caption } : null
    }
    case 'photos': {
      const ids = present(block.images.map(photo))
      return ids.length ? { blockType: 'photos', images: ids, caption: block.caption } : null
    }
    case 'review': {
      const id = review(block.quoteStartsWith)
      return id ? { blockType: 'review', testimonial: id } : null
    }
    case 'pullQuote':
      return { blockType: 'pullQuote', text: block.text, note: block.note }
    case 'tip':
      return { blockType: 'tip', title: block.title ?? 'Akshay’s tip', body: block.body }
    case 'booking':
      return { blockType: 'booking', heading: block.heading, body: block.body }
  }
}

for (const [index, post] of converted.entries()) {
  const cover = photo(post.cover)
  if (!cover) throw new Error(`Missing cover photo ${post.cover} for ${post.slug}`)
  const data = {
    title: post.title,
    slug: post.slug,
    category: post.category,
    excerpt: post.excerpt,
    metaTitle: post.metaTitle,
    metaDescription: post.metaDescription,
    cover,
    coverReel: post.coverReel ? (reel(post.coverReel) ?? null) : null,
    body: post.body.map((block) => toBlock(block as Converted)).filter(Boolean),
    published,
    // Newest first in the list, in the order the posts are written.
    publishedAt: new Date(Date.now() - index * 60_000).toISOString(),
  }
  const existing = await payload.find({
    collection: 'posts',
    where: { slug: { equals: post.slug } },
    limit: 1,
    depth: 0,
  })
  if (existing.docs[0]) {
    // Keep the original publish date when a post is refreshed.
    const { publishedAt: _keep, ...update } = data
    // @ts-expect-error blocks are built dynamically above
    await payload.update({ collection: 'posts', id: existing.docs[0].id, data: update })
    payload.logger.info(`Updated ${post.slug}`)
  } else {
    // @ts-expect-error blocks are built dynamically above
    await payload.create({ collection: 'posts', data })
    payload.logger.info(`Created ${post.slug}`)
  }
}

if (missing.length) payload.logger.warn(`Skipped missing references: ${missing.join(', ')}`)
process.exit(0)
