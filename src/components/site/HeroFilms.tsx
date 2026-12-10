'use client'

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { preload } from 'react-dom'

import type { HeroFilm } from '@/lib/hero-media'
import { useSwipe } from '@/lib/use-swipe'

type Selection = { active: number; pending: number | null; previous: number | null }

type MediaConnection = {
  saveData?: boolean
  effectiveType?: string
  addEventListener?: EventTarget['addEventListener']
  removeEventListener?: EventTarget['removeEventListener']
}
const connection = () => (navigator as Navigator & { connection?: MediaConnection }).connection
/** Fetch the next film ahead of time, except for visitors saving data or on a very slow line. */
const canPrefetch = () => {
  const line = connection()
  return !line?.saveData && !['slow-2g', '2g'].includes(line?.effectiveType ?? '')
}
/** Once a film has played this long, the next one starts downloading quietly. */
const PREFETCH_AFTER = 2.5
const prefersPause = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(connection()?.saveData)
const isPhone = () => window.matchMedia('(max-width: 800px)').matches
const serverPreference = () => false
const noSubscription = () => () => {}
const inBrowser = () => true
const blocked = (reason: unknown) =>
  reason instanceof DOMException && reason.name === 'NotAllowedError'

/** Ease a departing film's sound out over the dissolve; volume is read-only on iOS, so mute there. */
const fadeOut = (video: HTMLVideoElement, fades: WeakMap<HTMLVideoElement, () => void>) => {
  if (video.muted || fades.has(video)) return
  const from = video.volume
  const started = performance.now()
  let frame = 0
  const finish = () => {
    cancelAnimationFrame(frame)
    fades.delete(video)
    video.muted = true
    video.volume = from
  }
  const step = (now: number) => {
    const progress = Math.min(1, Math.max(0, (now - started) / 600))
    video.volume = from * (1 - progress)
    if (progress < 1) frame = requestAnimationFrame(step)
    else finish()
  }
  fades.set(video, finish)
  frame = requestAnimationFrame(step)
}
/** Phones get a swipe hint on their first few visits, until the visitor has swiped once. */
const HINT_KEY = 'yda:hero-swipe-hint'
const HINT_VISITS = 3
const readHint = () => {
  try {
    return localStorage.getItem(HINT_KEY)
  } catch {
    return 'done'
  }
}
const writeHint = (value: string) => {
  try {
    localStorage.setItem(HINT_KEY, value)
  } catch {}
}
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
/** How far a finger must travel sideways to change film. */
const SWIPE_DISTANCE = 48

const subscribePhone = (changed: () => void) => {
  const query = window.matchMedia('(max-width: 800px)')
  query.addEventListener('change', changed)
  return () => query.removeEventListener('change', changed)
}

/** Keep the current frame visible until the next film has decoded, then dissolve over it. */
export function HeroFilms({
  films,
  children,
  autoPlay = true,
}: {
  films: HeroFilm[]
  children?: ReactNode
  autoPlay?: boolean
}) {
  const stage = useRef<HTMLDivElement>(null)
  const pending = useRef<number | null>(null)
  const preparing = useRef<HTMLVideoElement | null>(null)
  const visible = useRef(false)
  const alive = useRef(false)
  const failed = useRef(new Set<number>())
  const updatePlayback = useRef<() => void>(() => {})
  const [selection, setSelection] = useState<Selection>({
    active: 0,
    pending: null,
    previous: null,
  })
  const [playOverride, setPlaying] = useState<boolean | null>(null)
  // Browsers only allow sound after a visitor asks for it, so every visit starts muted.
  const [sound, setSound] = useState(false)
  const soundOn = useRef(false)
  const fades = useRef(new WeakMap<HTMLVideoElement, () => void>())
  const subscribePreference = useCallback(
    (changed: () => void) => {
      const query = window.matchMedia('(prefers-reduced-motion: reduce)')
      const network = connection()
      const onChange = () => {
        if (prefersPause()) setPlaying(null)
        changed()
      }
      query.addEventListener('change', onChange)
      network?.addEventListener?.('change', onChange)
      return () => {
        query.removeEventListener('change', onChange)
        network?.removeEventListener?.('change', onChange)
      }
    },
    [setPlaying],
  )
  const pausePreference = useSyncExternalStore(subscribePreference, prefersPause, serverPreference)
  const mobile = useSyncExternalStore(subscribePhone, isPhone, serverPreference)
  // The server cannot know the screen size, so the film covers are set only in the browser, where
  // the phone or desktop cover is known; until then the <picture> below shows the right one.
  const hydrated = useSyncExternalStore(noSubscription, inBrowser, serverPreference)
  const playing = playOverride ?? (autoPlay && !pausePreference)
  const [focused, setFocused] = useState(false)
  const [error, setError] = useState('')
  const [hint, setHint] = useState(false)
  const [upcoming, setUpcoming] = useState<number | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const step = useRef<(direction: 1 | -1) => void>(() => {})
  const choices = films.filter((film) => film.src).length

  const requestFilm = (index: number) => {
    if (!films[index]?.src) return
    failed.current.delete(index)
    const requested = index === selection.active ? null : index
    pending.current = requested
    preparing.current = null
    setError('')
    setSelection((current) => ({ ...current, pending: requested }))
  }

  const failFilm = (index: number) => {
    if (!alive.current) return
    failed.current.add(index)
    if (pending.current === index) {
      pending.current = null
      preparing.current = null
      setSelection((current) => ({ ...current, pending: null }))
    } else if (index === selection.active) {
      setPlaying(false)
    } else return
    setError('Film unavailable. Choose another.')
  }

  const hear = (video: HTMLVideoElement, audible: boolean) => {
    fades.current.get(video)?.()
    video.muted = !audible
  }

  /** Play with sound when it is on; if the browser refuses, carry on muted rather than stopping. */
  const start = (video: HTMLVideoElement) =>
    video.play().catch((reason: unknown) => {
      if (!blocked(reason) || video.muted) throw reason
      soundOn.current = false
      setSound(false)
      video.muted = true
      return video.play()
    })

  const prepareFilm = (index: number, video: HTMLVideoElement) => {
    if (pending.current !== index) {
      updatePlayback.current()
      return
    }
    if (preparing.current === video) return
    preparing.current = video
    const source = video.currentSrc
    const reveal = () => {
      if (
        !alive.current ||
        pending.current !== index ||
        !stage.current?.contains(video) ||
        source !== video.currentSrc
      )
        return
      pending.current = null
      preparing.current = null
      setSelection((current) => ({ active: index, previous: current.active, pending: null }))
    }
    if (playing && visible.current && !document.hidden) {
      hear(video, soundOn.current && films[index].audio !== false)
      start(video)
        .then(reveal)
        .catch((reason: unknown) => {
          if (pending.current === index && source === video.currentSrc) {
            if (!(reason instanceof DOMException && reason.name === 'AbortError')) setPlaying(false)
            reveal()
          }
        })
    } else reveal()
  }

  /** The film that follows `index` in the rotation, skipping any that failed. */
  const following = (index: number) => {
    for (let offset = 1; offset < films.length; offset++) {
      const next = (index + offset) % films.length
      if (films[next].src && !failed.current.has(next)) return next
    }
    return null
  }

  const advance = (index: number) => {
    if (
      index !== selection.active ||
      !playing ||
      focused ||
      !visible.current ||
      document.hidden ||
      pending.current !== null ||
      selection.previous !== null
    )
      return
    for (let offset = 1; offset < films.length; offset++) {
      const next = (index + offset) % films.length
      if (films[next].src && !failed.current.has(next)) {
        requestFilm(next)
        return
      }
    }
    const current = stage.current?.querySelector<HTMLVideoElement>(
      `video[data-film-index="${index}"]`,
    )
    if (current) {
      current.loop = true
      start(current).catch(() => {})
    }
  }

  useEffect(() => {
    const element = stage.current
    if (!element) return
    alive.current = true
    const onVisibility = () => updatePlayback.current()
    const observer =
      'IntersectionObserver' in window
        ? new IntersectionObserver(([entry]) => {
            visible.current = entry.isIntersecting
            updatePlayback.current()
          })
        : null
    if (observer) observer.observe(element)
    else visible.current = true
    document.addEventListener('visibilitychange', onVisibility)
    // Another soundtrack on the page (a Moments reel, for instance) takes over from the hero.
    const onOtherMedia = (event: Event) => {
      const media = event.target
      if (media instanceof HTMLMediaElement && !media.muted && !element.contains(media)) {
        soundOn.current = false
        setSound(false)
        element.querySelectorAll('video').forEach((video) => hear(video, false))
      }
    }
    document.addEventListener('play', onOtherMedia, true)
    document.addEventListener('volumechange', onOtherMedia, true)
    return () => {
      alive.current = false
      pending.current = null
      observer?.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      document.removeEventListener('play', onOtherMedia, true)
      document.removeEventListener('volumechange', onOtherMedia, true)
      element.querySelectorAll('video').forEach((video) => video.pause())
    }
  }, [])

  useEffect(() => {
    updatePlayback.current = () => {
      stage.current?.querySelectorAll<HTMLVideoElement>('video').forEach((video) => {
        const index = Number(video.dataset.filmIndex)
        const canPlay = playing && visible.current && !document.hidden
        if (index === selection.active && canPlay) {
          video.loop = focused || films.length === 1
          hear(video, sound && films[index].audio !== false)
          start(video).catch(() => {})
        } else if (index === selection.previous && canPlay) fadeOut(video, fades.current)
        else {
          hear(video, false)
          video.pause()
        }
      })
    }
    updatePlayback.current()
  }, [selection, playing, focused, mobile, hydrated, films, sound])

  // A swipe moves on from the film already on its way, so quick swipes keep going.
  useEffect(() => {
    step.current = (direction) => {
      const from = selection.pending ?? selection.active
      for (let offset = 1; offset < films.length; offset++) {
        const next = (((from + direction * offset) % films.length) + films.length) % films.length
        if (films[next].src && !failed.current.has(next)) {
          requestFilm(next)
          return
        }
      }
    }
  })

  // Phones: swipe sideways anywhere on the hero to change film. Vertical scrolling stays with the
  // browser, and the sideways-scrolling film names keep their own gesture.
  const follow = (offset: number) => stage.current?.style.setProperty('--hero-swipe', `${offset}px`)
  useSwipe(() => stage.current?.parentElement, {
    enabled: mobile && choices > 1,
    ignore: '.hero__film-list',
    distance: SWIPE_DISTANCE,
    onStart: () => setHint(false),
    // The film leans a little way after the finger, so the gesture feels connected.
    onDrag: (dx) => follow(reducedMotion() ? 0 : Math.max(-18, Math.min(18, dx * 0.2))),
    onSwipe: (direction) => {
      writeHint('done')
      step.current(direction)
    },
  })

  // Show the swipe hint once the opening has settled, then let it go.
  useEffect(() => {
    if (!mobile || choices < 2) return
    const seen = readHint()
    if (seen === 'done' || Number(seen) >= HINT_VISITS) return
    const show = setTimeout(() => {
      // Not if they have already found the gesture or scrolled past the hero.
      if (readHint() === 'done' || !visible.current) return
      writeHint(String(Number(seen ?? 0) + 1))
      setHint(true)
    }, 2400)
    const hide = setTimeout(() => setHint(false), 2400 + 4800)
    return () => {
      clearTimeout(show)
      clearTimeout(hide)
      setHint(false)
    }
  }, [mobile, choices])

  // Keep the current film's name in view in the sideways-scrolling list on phones.
  useEffect(() => {
    const row = list.current
    const chip = row?.children[selection.active] as HTMLElement | undefined
    if (!mobile || !row || !chip || row.scrollWidth <= row.clientWidth) return
    row.scrollTo({
      left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2,
      behavior: reducedMotion() ? 'auto' : 'smooth',
    })
  }, [selection.active, mobile])

  useEffect(() => {
    if (selection.previous === null) return
    const timer = setTimeout(() => setSelection((current) => ({ ...current, previous: null })), 700)
    return () => clearTimeout(timer)
  }, [selection.previous])

  useEffect(() => {
    const index = selection.pending
    if (index === null) return
    preparing.current = null
    const video = stage.current?.querySelector<HTMLVideoElement>(
      `video[data-film-index="${index}"]`,
    )
    if (video && video.readyState >= 2) prepareFilm(index, video)
    const timer = setTimeout(() => {
      if (pending.current === index) failFilm(index)
    }, 8000)
    return () => clearTimeout(timer)
    // The requested film owns this deadline; changes in playback mode must not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection.pending, mobile])

  const silent = films[selection.active]?.audio === false
  const anySound = films.some((film) => film.src && film.audio !== false)
  const toggleSound = () => {
    if (silent) return
    const next = !sound
    soundOn.current = next
    setSound(next)
    const video = stage.current?.querySelector<HTMLVideoElement>(
      `video[data-film-index="${selection.active}"]`,
    )
    if (!video) return
    // Unmute inside the click itself: Safari only grants sound to a direct visitor gesture.
    hear(video, next)
    if (next && !playing) {
      setPlaying(true)
      start(video).catch(() => {})
    }
  }

  const opening = films[0]
  // Fetch the first visible cover early, without downloading both phone and desktop covers.
  if (opening?.poster) {
    const phoneCover = opening.mobilePoster || opening.poster
    preload(opening.poster, {
      as: 'image',
      fetchPriority: 'high',
      media: phoneCover !== opening.poster ? '(min-width: 801px)' : undefined,
    })
    if (phoneCover !== opening.poster)
      preload(phoneCover, { as: 'image', fetchPriority: 'high', media: '(max-width: 800px)' })
  }
  if (!opening?.src)
    return (
      <>
        {opening?.poster && (
          <img
            src={opening.poster}
            alt=""
            className="hero__video"
            fetchPriority="high"
            decoding="async"
          />
        )}
        {children}
      </>
    )

  return (
    <>
      <div
        ref={stage}
        className={`hero__video${hint ? ' is-hinting' : ''}`}
        aria-hidden="true"
        data-active-film={films[selection.active]?.id}
      >
        {/* The opening cover, picked by screen size in the HTML itself, shows until a film plays. */}
        <picture className="hero__cover">
          {opening.mobilePoster && opening.mobilePoster !== opening.poster && (
            <source media="(max-width: 800px)" srcSet={opening.mobilePoster} />
          )}
          <img src={opening.poster} alt="" fetchPriority="high" decoding="async" />
        </picture>
        {films.map((film, index) => {
          if (
            index !== selection.active &&
            index !== selection.pending &&
            index !== selection.previous &&
            index !== upcoming
          )
            return null
          return (
            <video
              key={film.id}
              data-film-index={index}
              className={`hero__film${index === selection.active ? ' is-active' : index === selection.previous ? ' is-previous' : ''}`}
              poster={
                hydrated ? (mobile ? film.mobilePoster || film.poster : film.poster) : undefined
              }
              muted
              playsInline
              // The film on screen, the one requested and the one up next all buffer ahead.
              preload={
                index === selection.active || index === selection.pending || index === upcoming
                  ? 'auto'
                  : 'metadata'
              }
              onLoadedData={(event) => prepareFilm(index, event.currentTarget)}
              onEnded={() => advance(index)}
              onTimeUpdate={(event) => {
                const video = event.currentTarget
                if (
                  index === selection.active &&
                  video.currentTime > PREFETCH_AFTER &&
                  canPrefetch()
                ) {
                  const next = following(index)
                  if (next !== null && next !== upcoming) setUpcoming(next)
                }
                if (Number.isFinite(video.duration) && video.duration - video.currentTime <= 1.2)
                  advance(index)
              }}
            >
              {/* The browser picks the phone or desktop file from the HTML itself, so the right
                  film starts downloading before any script runs and phones never fetch the
                  desktop one. If the phone file fails, the desktop file is tried next. */}
              {film.mobileSrc && film.mobileSrc !== film.src && (
                <source media="(max-width: 800px)" src={film.mobileSrc} type="video/mp4" />
              )}
              <source src={film.src} type="video/mp4" onError={() => failFilm(index)} />
            </video>
          )
        })}
      </div>
      {children}
      {mobile && choices > 1 && (
        // Visual only: the film buttons below offer the same choice to every visitor.
        <div className={`hero__swipe-hint${hint ? ' is-visible' : ''}`} aria-hidden="true">
          <span className="hero__swipe-track">
            <span className="hero__swipe-finger" />
          </span>
          Swipe for more films
        </div>
      )}
      <div
        className="hero__films"
        role="group"
        aria-label="Hero films"
        onFocusCapture={() => setFocused(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false)
        }}
      >
        {films.length > 1 && (
          <div className="hero__film-list" ref={list}>
            {films.map((film, index) => (
              <button
                key={film.id}
                className="hero__film-choice"
                type="button"
                aria-label={`Show ${film.label.toLowerCase()} film`}
                aria-pressed={selection.active === index}
                aria-busy={selection.pending === index || undefined}
                onClick={() => requestFilm(index)}
              >
                {film.label}
              </button>
            ))}
          </div>
        )}
        <div className="hero__controls">
          <button
            className="hero__playback"
            type="button"
            aria-label={playing ? 'Pause hero films' : 'Play hero films'}
            onClick={() => setPlaying(!playing)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              {playing ? (
                <path d="M5 3v10M11 3v10" stroke="currentColor" strokeWidth="1.75" />
              ) : (
                <path d="m5 3 8 5-8 5V3Z" fill="currentColor" />
              )}
            </svg>
          </button>
          {anySound && (
            <button
              className="hero__sound"
              type="button"
              aria-label={
                silent
                  ? `The ${films[selection.active].label.toLowerCase()} film has no sound`
                  : sound
                    ? 'Mute hero films'
                    : 'Turn on hero film sound'
              }
              aria-pressed={silent ? undefined : sound}
              aria-disabled={silent || undefined}
              title={silent ? 'This film has no sound' : undefined}
              onClick={toggleSound}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M2.5 6h2.25L8 3.25v9.5L4.75 10H2.5V6Z" fill="currentColor" />
                {sound && !silent ? (
                  <path
                    d="M10.5 5.5a3.5 3.5 0 0 1 0 5M12.25 3.75a6 6 0 0 1 0 8.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="m10.5 6 3.5 4m0-4-3.5 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </button>
          )}
        </div>
        {error && (
          <p className="hero__film-status" role="status">
            {error}
          </p>
        )}
      </div>
    </>
  )
}
