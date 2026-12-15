import type { Reel } from '@/payload-types'
import type { ReelCard } from '@/components/site/Moments'
import { reelCategories } from '@/collections/Reels'
import { mediaUrl } from './media'
import { youtubeVideo } from './youtube'

const DAY = 24 * 60 * 60 * 1000

/**
 * The latest upload batch (reels added within a day of the newest one) carries a "New" tag for
 * 30 days, so only the freshest celebrations are marked, whatever the editor's order.
 */
function newBatch(reels: Reel[], now: number) {
  const created = reels.map((r) => Date.parse(r.createdAt)).filter(Number.isFinite)
  const newest = Math.max(...created)
  if (!created.length || now - newest > 30 * DAY) return () => false
  return (r: Reel) => newest - Date.parse(r.createdAt) < DAY
}

const categoryLabel = Object.fromEntries(reelCategories.map((c) => [c.value, c.label]))

export function reelCards(reels: Reel[], now = Date.now()): ReelCard[] {
  const isNew = newBatch(reels, now)
  return reels.map((r) => ({
    id: r.id,
    title: r.title,
    category: r.category,
    categoryLabel: categoryLabel[r.category] ?? r.category,
    location: r.location,
    caption: r.caption,
    video: mediaUrl(r.video),
    poster: mediaUrl(r.poster, r.mediaSource === 'youtube' ? 'wide' : 'card'),
    instagramUrl: r.instagramUrl,
    mediaSource: r.mediaSource ?? 'upload',
    youtubeUrl: r.mediaSource === 'youtube' ? youtubeVideo(r.youtubeUrl)?.watchUrl : undefined,
    orientation: r.orientation ?? 'portrait',
    isNew: isNew(r),
  }))
}
