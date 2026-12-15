import { describe, expect, it } from 'vitest'

import { postCategories } from '@/collections/Posts'
import { headingId, postSections } from '@/components/site/blog/PostBody'
import { blogPosts } from '@/content/blog-posts'
import { cities } from '@/lib/locations'
import { postVideos, readingMinutes } from '@/lib/blog'
import type { Post, Reel } from '@/payload-types'

const heading = (text: string) => ({
  type: 'heading',
  tag: 'h2',
  children: [{ type: 'text', text }],
})
const paragraph = (text: string) => ({ type: 'paragraph', children: [{ type: 'text', text }] })
const prose = (...children: object[]) =>
  ({ blockType: 'prose', content: { root: { type: 'root', children } } }) as Post['body'][number]

describe('blog posts', () => {
  it('have unique slugs, real categories and search descriptions of a sensible length', () => {
    const slugs = blogPosts.map((post) => post.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const post of blogPosts) {
      expect(post.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      expect(postCategories.map((c) => c.value)).toContain(post.category)
      expect(post.metaDescription.length).toBeLessThanOrEqual(170)
      expect(post.metaTitle.length).toBeLessThanOrEqual(80)
      expect(post.body.at(-1)?.type).toBe('booking')
    }
  })

  it('cut clips of two to ten seconds from real event videos', () => {
    const clips = blogPosts.flatMap((post) =>
      post.body.flatMap((block) => (block.type === 'clips' ? block.clips : [])),
    )
    expect(clips.length).toBeGreaterThanOrEqual(6)
    for (const clip of clips) {
      expect(clip.start).toBeGreaterThanOrEqual(0)
      expect(clip.length).toBeGreaterThanOrEqual(2)
      expect(clip.length).toBeLessThanOrEqual(10)
      expect(clip.reel.length).toBeGreaterThan(3)
    }
  })

  it('only link to pages that exist', () => {
    const pages = new Set([
      '/#moments',
      '/#contact',
      ...blogPosts.map((post) => `/blog/${post.slug}`),
      ...cities.map((city) => `/${city.slug}`),
    ])
    const links = blogPosts.flatMap((post) =>
      post.body.flatMap((block) =>
        block.type === 'prose'
          ? [...block.markdown.matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1])
          : [],
      ),
    )
    expect(links.length).toBeGreaterThan(5)
    for (const link of links) expect(pages).toContain(link)
  })

  it('lists the main sections for the table of contents', () => {
    const body = [
      prose(paragraph('Intro'), heading('1. Turn the haldi into a carnival')),
      { blockType: 'tip', title: 'Tip', body: 'x' } as Post['body'][number],
      prose(heading('Let the venue do half the work')),
    ]
    expect(postSections(body)).toEqual([
      { id: '1-turn-the-haldi-into-a-carnival', text: 'Turn the haldi into a carnival' },
      { id: 'let-the-venue-do-half-the-work', text: 'Let the venue do half the work' },
    ])
    expect(headingId('Haldi & mehendi: 5 ideas!')).toBe('haldi-mehendi-5-ideas')
  })

  it('estimates reading time from the words', () => {
    const words = Array.from({ length: 600 }, () => 'haldi').join(' ')
    expect(readingMinutes([prose(paragraph(words))])).toBe(3)
    expect(readingMinutes([prose(paragraph('short'))])).toBe(1)
  })

  it('lists each video a post shows once, for search engines', () => {
    const reel = (id: number, extra: Partial<Reel> = {}) =>
      ({
        id,
        title: `Reel ${id}`,
        caption: `Caption ${id}`,
        category: 'haldi',
        mediaSource: 'upload',
        video: { id: id + 100, url: `https://cdn.example.com/reel-${id}.mp4` },
        poster: { id: id + 200, url: `https://cdn.example.com/reel-${id}.jpg` },
        createdAt: '2026-12-15T10:00:00Z',
        ...extra,
      }) as Reel
    const film = reel(3, {
      mediaSource: 'youtube',
      youtubeUrl: 'https://youtu.be/TzoFugiu4Go',
      video: null,
      poster: null,
    })
    const post = {
      coverReel: reel(1),
      body: [
        { blockType: 'reels', reels: [reel(1), reel(2), film] },
        { blockType: 'clips', clips: [{ reel: reel(2), start: 1, length: 4 }] },
      ],
    } as unknown as Post
    const videos = postVideos(post)
    expect(videos.map((video) => video.title)).toEqual(['Reel 1', 'Reel 2', 'Reel 3'])
    expect(videos[0].contentUrl).toBe('https://cdn.example.com/reel-1.mp4')
    expect(videos[2].embedUrl).toBe('https://www.youtube.com/embed/TzoFugiu4Go')
    expect(videos[2].thumbnail).toBe('https://i.ytimg.com/vi/TzoFugiu4Go/maxresdefault.jpg')
  })
})
