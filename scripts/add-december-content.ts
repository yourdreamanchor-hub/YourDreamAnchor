/**
 * December 2026 content: adds the event reels to "Moments", newest first, adds Goa to
 * Destinations, puts the Sufi night film in the hero in place of the silent wedding film, sets the
 * new About portrait from the Sufi night, changes the line under Akshay's name, and adds the
 * newest Instagram comments (src/content/social-feedback-2026-12.json) to Reviews & comments.
 * It also swaps the 540p copies of the two game reels for 1080p downloads with sound, and fills the
 * Games phone with the game reels (Guess the Bollywood movie, Fastest Finger First, The Number Rush).
 * Safe to run more than once: reels already present (matched by title), an existing Goa card, an
 * existing Sufi night row, the Sufi night portrait already set, an edited line, comments already
 * imported (matched by their original comment id), game reels already at 1080p and a Games reel
 * list an editor has already chosen are all kept.
 *
 *   node scripts/build-hero-films.mjs --reels        # writes media-import/reels/reel-*.mp4 and posters
 *   pnpm payload run scripts/add-december-content.ts
 *
 * The portrait is media-import/portraits/akshay-portrait-sufi-night.jpg (waist-up, 1500 × 2000).
 *
 * The Goa card photo, media-import/reels/dest-goa.jpg, is a 3:4 still from the Taj Cidade de Goa haldi:
 *   ffmpeg -ss 13 -i media-import/originals/IMG_5778.MP4 -frames:v 1 -vf crop=640:853:40:340 -q:v 2 media-import/reels/dest-goa.jpg
 */
import fs from 'fs'
import path from 'path'
import { getPayload } from 'payload'

import feedback from '../src/content/social-feedback-2026-12.json'
import config from '../src/payload.config'
import type { Reel, Testimonial } from '../src/payload-types'

const instagram = (code: string) => `https://www.instagram.com/reel/${code}/`

// Newest Instagram post first.
const reels: (Pick<Reel, 'title' | 'category' | 'caption' | 'location' | 'instagramUrl'> & {
  file: string
})[] = [
  {
    file: 'reel-ishq-sufiyana',
    title: 'Ishq Sufiyana — Anuj & Anukriti',
    category: 'sufi',
    location: 'Alila Fort Bishangarh, Jaipur',
    caption:
      'Aravalli breezes and soulful qawwali by the Nizami Brothers at Anuj & Anukriti’s Sufi night.',
    instagramUrl: instagram('DgwkUR-Rapz'),
  },
  {
    file: 'reel-sanket-krisha-sangeet',
    title: 'A sangeet the whole family owned — Sanket & Krisha',
    category: 'sangeet',
    location: 'MG Magnus, Bengaluru',
    caption:
      'Electric family performances and a dance floor that stayed packed from start to finish.',
    instagramUrl: instagram('DgwsHxYxfI-'),
  },
  {
    file: 'reel-sagai-chunni',
    title: 'Sagai & Chunni — Anuj & Anukriti',
    category: 'engagement',
    location: 'Alila Fort Bishangarh, Jaipur',
    caption: 'A live acoustic entry, the ring ceremony and every candid laugh and tear in between.',
    instagramUrl: instagram('DgvBFTRNAGh'),
  },
  {
    file: 'reel-number-rush',
    title: 'The Number Rush',
    category: 'games',
    location: 'Alila Fort Bishangarh, Jaipur',
    caption: 'One giant sheet of numbers and a mad race to circle them first. Every guest was in.',
    instagramUrl: instagram('DgqITpvxr2X'),
  },
  {
    file: 'reel-goa-sangeet',
    title: 'A Goa sangeet under the stars',
    category: 'sangeet',
    location: 'Holiday Inn Resort, Goa',
    caption: 'Live from the beach: sparkler entries, a groomsmen act and dancing under the palms.',
    instagramUrl: instagram('Dgc6VkgNcNR'),
  },
  {
    file: 'reel-carnival-haldi',
    title: 'Carnival haldi — Eshan & Shrushti',
    category: 'haldi',
    location: 'Shoonya Farm Retreat, Bengaluru',
    caption: 'Game stalls, a riot of colour at the haldi and a party that ran late into the night.',
    instagramUrl: instagram('DgQCKyyRPNT'),
  },
  {
    file: 'reel-goan-haldi',
    title: 'International love, Goan madness — Khushboo & Mahesh',
    category: 'haldi',
    location: 'Taj Cidade de Goa',
    caption: 'Love travelled continents, and a Goan haldi by the sea brought everyone together.',
    instagramUrl: instagram('DftkUt5xmZ1'),
  },
]

const payload = await getPayload({ config })
const file = (name: string, folder = 'reels') => {
  const filePath = path.resolve(process.cwd(), 'media-import', folder, name)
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
      // Ahead of the October reels, which start at -100.
      order: -110 + index,
    },
  })
}

// Goa joins Destinations after Bengaluru; Jaipur names both forts Akshay has hosted at.
const home = await payload.findGlobal({ slug: 'home', depth: 0 })
const destinations = [...(home.destinations ?? [])].map((destination) =>
  destination.city === 'Jaipur' && destination.venue === 'Anantara'
    ? { ...destination, venue: 'Anantara · Alila Fort Bishangarh' }
    : destination,
)
if (!destinations.some((destination) => destination.city === 'Goa')) {
  const image = await payload.create({
    collection: 'media',
    data: { alt: 'Dhol players leading a haldi at Taj Cidade de Goa' },
    filePath: file('dest-goa.jpg'),
  })
  const after = destinations.findIndex((destination) => destination.city === 'Bengaluru')
  destinations.splice(after === -1 ? destinations.length : after + 1, 0, {
    city: 'Goa',
    venue: 'Taj Cidade de Goa · Holiday Inn',
    image: image.id,
  })
}
// The approved wedding film has no soundtrack; the Sufi night takes its place in the line-up.
const films = [...(home.hero.films ?? [])]
if (!films.some((film) => film.source === 'sufi')) {
  const wedding = films.findIndex((film) => film.source === 'wedding')
  const sufi = { label: 'Sufi night', source: 'sufi' as const, enabled: true }
  if (wedding === -1) {
    const haldi = films.findIndex((film) => film.source === 'haldi')
    films.splice(haldi === -1 ? films.length : haldi, 0, sufi)
  } else films.splice(wedding, 1, sufi)
}

// The About portrait: the Sufi night close-up, zoomed gently with scroll on phones.
let about = home.about
const currentPortrait = about?.portrait
  ? await payload.findByID({
      collection: 'media',
      id: typeof about.portrait === 'number' ? about.portrait : about.portrait.id,
      depth: 0,
    })
  : null
if (!currentPortrait?.filename?.startsWith('akshay-portrait-sufi-night')) {
  const portrait = await payload.create({
    collection: 'media',
    data: { alt: 'Akshay R Takalkar in a navy embroidered sherwani at a Sufi night' },
    filePath: file('akshay-portrait-sufi-night.jpg', 'portraits'),
  })
  about = { ...about, portrait: portrait.id }
}

// The two pinned game reels were 540p; replace their files with the 1080p downloads.
const sharper = [
  { title: 'Guess the Bollywood movie', file: 'reel-guess-the-bollywood-movie' },
  { title: 'Fastest Finger First', file: 'reel-fastest-finger-first' },
]
const gameReelIds: number[] = []
for (const { title, file: name } of sharper) {
  const { docs } = await payload.find({
    collection: 'reels',
    where: { title: { equals: title } },
    limit: 1,
    depth: 1,
  })
  const reel = docs[0]
  if (!reel) continue
  gameReelIds.push(reel.id)
  // Videos carry no recorded width, so the new file's name marks a reel already replaced.
  const current = typeof reel.video === 'object' ? reel.video : null
  if (current?.filename?.startsWith(name)) continue
  payload.logger.info(`Replacing ${title} with the 1080p download…`)
  const video = await payload.create({
    collection: 'media',
    data: { alt: title },
    filePath: file(`${name}.mp4`),
  })
  const poster = await payload.create({
    collection: 'media',
    data: { alt: title },
    filePath: file(`${name}-poster.jpg`),
  })
  await payload.update({
    collection: 'reels',
    id: reel.id,
    data: { video: video.id, poster: poster.id },
  })
}
const numberRush = await payload.find({
  collection: 'reels',
  where: { title: { equals: 'The Number Rush' } },
  limit: 1,
  depth: 0,
})
if (numberRush.docs[0]) gameReelIds.push(numberRush.docs[0].id)
// The Games phone switches between the game reels, unless an editor has chosen its own.
const games = home.games?.reels?.length ? home.games : { ...home.games, reels: gameReelIds }

await payload.updateGlobal({
  slug: 'home',
  data: { destinations, hero: { ...home.hero, films }, about, games },
})

// New kind words, word for word, each linked to its original comment.
for (const comment of feedback as (Omit<Testimonial, 'id' | 'createdAt' | 'updatedAt'> & {
  sourceId: string
})[]) {
  const existing = await payload.count({
    collection: 'testimonials',
    where: { sourceId: { equals: comment.sourceId } },
  })
  if (existing.totalDocs) continue
  await payload.create({ collection: 'testimonials', data: { ...comment, featured: true } })
  payload.logger.info(`Added comment from ${comment.sourceHandle}`)
}

// The line under the name becomes a tagline, unless an editor has already changed it.
const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
if (!settings.baseCity || settings.baseCity === 'Mumbai · Bengaluru · Destination')
  await payload.updateGlobal({
    slug: 'site-settings',
    data: { baseCity: 'Your destination, my vibe' },
  })
payload.logger.info(`Destinations: ${destinations.map((d) => d.city).join(', ')}`)
payload.logger.info(`Hero films: ${films.map((film) => film.label).join(', ')}`)
process.exit(0)
