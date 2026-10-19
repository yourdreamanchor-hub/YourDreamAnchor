/**
 * Adds the full-length event reels from media-import/reels to "Moments" and sets the hero order:
 * Mehendi, Sangeet, Games, Wedding, then Haldi last. Safe to run more than once: existing reels are skipped.
 *
 *   pnpm payload run scripts/add-event-reels.ts
 *
 * Build the files first with `node scripts/build-hero-films.mjs`.
 */
import path from 'path'
import { getPayload } from 'payload'

import config from '../src/payload.config'
import type { Reel } from '../src/payload-types'

const reels: (Pick<Reel, 'title' | 'category' | 'caption'> & {
  file: string
  location?: string
})[] = [
  {
    file: 'reel-beach-haldi-sangeet',
    title: 'Haldi by the sea, sangeet under the lights',
    category: 'haldi',
    caption: 'A beachside haldi under bright canopies, then a spotlit couple dance at the sangeet.',
  },
  {
    file: 'reel-mehendi-celebration',
    title: 'A mehendi in full colour',
    category: 'mehendi',
    caption: 'Akshay on the mic, the whole family on the dance floor and a flower shower to close.',
  },
  {
    file: 'reel-ishq-wala-love',
    title: 'Ishq Wala Love — Yash & Aaradhana',
    category: 'games',
    location: 'White Petals Resort, Bengaluru',
    caption: 'Carnival game stalls, a cold-pyro entry and a dance floor that never emptied.',
  },
  {
    file: 'reel-iit-madras-haldi',
    title: 'Love birds of IIT Madras — Tanya & Kaushik',
    category: 'haldi',
    location: 'Prana Resort, Pune',
    caption: 'A haldi full of college friends, songs and non-stop dancing.',
  },
]

const payload = await getPayload({ config })
const file = (name: string) => path.resolve(process.cwd(), 'media-import/reels', name)

for (const [index, reel] of reels.entries()) {
  const existing = await payload.count({
    collection: 'reels',
    where: { title: { equals: reel.title } },
  })
  if (existing.totalDocs) {
    payload.logger.info(`Already added: ${reel.title}`)
    continue
  }
  payload.logger.info(`Uploading ${reel.title}…`)
  const video = await payload.create({
    collection: 'media',
    data: { alt: reel.title },
    filePath: file(`${reel.file}.mp4`),
  })
  const poster = await payload.create({
    collection: 'media',
    data: { alt: reel.title },
    filePath: file(`${reel.file}-poster.jpg`),
  })
  await payload.create({
    collection: 'reels',
    data: {
      title: reel.title,
      category: reel.category,
      location: reel.location,
      caption: reel.caption,
      mediaSource: 'upload',
      orientation: 'portrait',
      video: video.id,
      poster: poster.id,
      featured: true,
      // Ahead of the existing films, which start at -30.
      order: -100 + index,
    },
  })
}

// Open the hero with Mehendi and Sangeet and close it with Haldi; uploads keep their place before Haldi.
const home = await payload.findGlobal({ slug: 'home', depth: 0 })
const films = [...(home.hero.films ?? [])]
if (!films.some((film) => film.source === 'mehendi'))
  films.push({ label: 'Mehendi', source: 'mehendi', enabled: true })
const sequence = ['mehendi', 'sangeet', 'games', 'wedding', 'upload', 'haldi']
films.sort((a, b) => sequence.indexOf(a.source) - sequence.indexOf(b.source))
await payload.updateGlobal({ slug: 'home', data: { hero: { ...home.hero, films } } })
payload.logger.info(`Hero films: ${films.map((film) => film.label).join(', ')}`)
process.exit(0)
