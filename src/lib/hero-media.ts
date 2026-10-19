import type { Home } from '@/payload-types'
import { mediaUrl } from './media'

const approvedHero = {
  src: '/media/hero-quality-v1.mp4',
  poster: '/media/hero-quality-v1-poster.jpg',
  audio: false,
}

export type HeroFilm = {
  id: string
  label: string
  src?: string
  poster?: string
  mobileSrc?: string
  mobilePoster?: string
  /** False when the film is known to have no soundtrack; unknown for CMS uploads. */
  audio?: boolean
}

// Rebuilt by scripts/build-hero-films.mjs from the original iPhone footage.
const additionalFilms: HeroFilm[] = ['mehendi', 'sangeet', 'games', 'haldi'].map((id) => ({
  id,
  label: id.charAt(0).toUpperCase() + id.slice(1),
  src: `/media/hero-${id}-desktop-v2.mp4`,
  poster: `/media/hero-${id}-desktop-v2-poster.jpg`,
  mobileSrc: `/media/hero-${id}-mobile-v2.mp4`,
  mobilePoster: `/media/hero-${id}-mobile-v2-poster.jpg`,
  audio: true,
}))

/** Use the approved export for the original film; new CMS uploads keep their own video and poster. */
export function heroMedia(
  src?: string,
  poster?: string,
): Pick<HeroFilm, 'src' | 'poster' | 'audio'> {
  const filename = src?.split(/[?#]/)[0].split('/').pop()
  if (filename === 'hero-loop.mp4' || filename === 'hero-loop-1.mp4') return approvedHero
  return { src, poster }
}

/** Curated films surround the approved wedding film. A different CMS selection remains its own film. */
export function heroFilms(
  src?: string,
  poster?: string,
  configured?: Home['hero']['films'],
): HeroFilm[] {
  if (configured !== undefined && configured !== null) {
    const presets = [{ ...approvedHero, id: 'wedding', label: 'Wedding' }, ...additionalFilms]
    const films = configured
      .filter((row) => row.enabled !== false)
      .flatMap((row, index) => {
        const preset = presets.find((film) => film.id === row.source)
        const film = {
          src: preset?.src || mediaUrl(row.video),
          poster: mediaUrl(row.poster, 'wide') || preset?.poster,
          mobileSrc: mediaUrl(row.mobileVideo) || preset?.mobileSrc,
          mobilePoster: mediaUrl(row.mobilePoster, 'wide') || preset?.mobilePoster,
          audio: preset?.audio,
        }
        return film.src ? [{ ...film, id: row.id || `film-${index}`, label: row.label }] : []
      })
    return films.length ? films : [{ id: 'still', label: 'Highlights', poster }]
  }
  const opening = heroMedia(src, poster)
  if (opening.src === approvedHero.src) {
    // Mehendi and Sangeet open the hero; Haldi always closes it.
    const [haldi] = additionalFilms.slice(-1)
    return [...additionalFilms.slice(0, -1), { ...opening, id: 'wedding', label: 'Wedding' }, haldi]
  }
  return [{ ...opening, id: 'custom', label: 'Highlights' }]
}
