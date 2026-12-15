/**
 * December 2026, second batch: three haldis shot in 4K.
 *
 * - Adds the full reels to "Moments", newest Instagram post first, ahead of the earlier December
 *   reels, with their captions taken from the Instagram posts.
 * - Adds the Hampi haldi carnival and the Sohna sunflower haldi to the hero films. The Haldi film
 *   itself is now the Goa sunset haldi (hero-haldi-desktop-v3), so the existing Haldi row simply
 *   plays the new footage.
 *
 * Safe to run more than once: reels already present (matched by title) and hero rows already
 * present (matched by source) are kept.
 *
 *   node scripts/build-hero-films.mjs --reels --only=reel-goa-sunset-haldi,reel-hampi-haldi-carnival,reel-sohna-sunflower-haldi
 *   pnpm payload run scripts/add-december-haldis.ts
 */
import fs from 'fs'
import path from 'path'
import { getPayload } from 'payload'

import config from '../src/payload.config'
import type { Home, Reel } from '../src/payload-types'

const instagram = (code: string) => `https://www.instagram.com/reel/${code}/`

// Newest Instagram post first.
const reels: (Pick<Reel, 'title' | 'category' | 'caption' | 'location' | 'instagramUrl'> & {
  file: string
})[] = [
  {
    file: 'reel-hampi-haldi-carnival',
    title: 'Haldi carnival — Prasheel & Vinit',
    category: 'haldi',
    location: 'Malligi Resort, Hampi',
    caption:
      'A grand haldi carnival with confetti in the air and an energy in the room that was unmatched.',
    instagramUrl: instagram('Dg71YdORmir'),
  },
  {
    file: 'reel-goa-sunset-haldi',
    title: 'A sunset haldi by the sea — Yash & Sakshi',
    category: 'haldi',
    location: 'Holiday Inn Resort, Goa',
    caption:
      'Pastel arches, a haldi splash for the groom and the sun going down over the sea to close it.',
    instagramUrl: instagram('Dg4_DoDRAcr'),
  },
  {
    file: 'reel-sohna-sunflower-haldi',
    title: 'Marathi Mulga, Dilli di Kudi — Vasudha & Ojas',
    category: 'haldi',
    location: 'Botanix Nature Resort, Sohna',
    caption:
      'Dilli swag met Maharashtra tadka under the sunshine, with “Tune O Rangeele” setting the vibe.',
    instagramUrl: instagram('Dgz5NT0RSVz'),
  },
]

const payload = await getPayload({ config })
const file = (name: string) => {
  const filePath = path.resolve(process.cwd(), 'media-import/reels', name)
  if (!fs.existsSync(filePath)) throw new Error(`Missing ${filePath}. Build the reels first.`)
  return filePath
}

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
      instagramUrl: reel.instagramUrl,
      mediaSource: 'upload',
      orientation: 'portrait',
      video: video.id,
      poster: poster.id,
      featured: true,
      // Ahead of the first December batch, which starts at -110.
      order: -120 + index,
    },
  })
}

// The carnival follows Sangeet; the sunflower haldi plays just before Haldi, which closes the hero.
type FilmRow = NonNullable<Home['hero']['films']>[number]
const home = await payload.findGlobal({ slug: 'home', depth: 0 })
const films: FilmRow[] = [...(home.hero.films ?? [])]
const insert = (row: FilmRow, after: FilmRow['source'] | null, before: FilmRow['source']) => {
  if (films.some((film) => film.source === row.source)) return
  const afterIndex = after ? films.findIndex((film) => film.source === after) : -1
  if (afterIndex !== -1) return void films.splice(afterIndex + 1, 0, row)
  const beforeIndex = films.findIndex((film) => film.source === before)
  films.splice(beforeIndex === -1 ? films.length : beforeIndex, 0, row)
}
insert({ label: 'Haldi carnival', source: 'carnival', enabled: true }, 'sangeet', 'haldi')
insert({ label: 'Sunflower haldi', source: 'sunflower', enabled: true }, null, 'haldi')

await payload.updateGlobal({ slug: 'home', data: { hero: { ...home.hero, films } } })
payload.logger.info(`Hero films: ${films.map((film) => film.label).join(', ')}`)
process.exit(0)
