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
const curatedFilm = (
  id: string,
  label: string,
  version: string,
  phoneVersion = 'v1',
): HeroFilm => ({
  id,
  label,
  src: `/media/hero-${id}-desktop-${version}.mp4`,
  poster: `/media/hero-${id}-desktop-${version}-poster.jpg`,
  // Phones get light 720 px copies (build-hero-films.mjs --phone): same look, a third of the data.
  mobileSrc: `/media/hero-${id}-phone-${phoneVersion}.mp4`,
  mobilePoster: `/media/hero-${id}-phone-${phoneVersion}-poster.jpg`,
  audio: true,
})
const additionalFilms: HeroFilm[] = [
  curatedFilm('mehendi', 'Mehendi', 'v2'),
  curatedFilm('sangeet', 'Sangeet', 'v3'),
  curatedFilm('games', 'Games', 'v2'),
  // v3: the 4K sunset haldi by the sea in Goa (December 2026).
  curatedFilm('haldi', 'Haldi', 'v3', 'v2'),
]
/** Selectable in the CMS film list; not part of the fallback line-up for older content. */
const cmsOnlyFilms: HeroFilm[] = [
  curatedFilm('sufi', 'Sufi night', 'v1'),
  // December 2026: the Hampi haldi carnival and the Sohna sunflower haldi, both shot in 4K.
  curatedFilm('carnival', 'Haldi carnival', 'v1'),
  curatedFilm('sunflower', 'Sunflower haldi', 'v1'),
]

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
    const presets = [
      { ...approvedHero, id: 'wedding', label: 'Wedding' },
      ...additionalFilms,
      ...cmsOnlyFilms,
    ]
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
