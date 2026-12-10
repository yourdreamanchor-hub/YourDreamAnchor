'use client'

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'

import { useSwipe } from '@/lib/use-swipe'

export type GameReel = {
  id: number | string
  title: string
  video: string
  poster?: string
  instagramUrl?: string | null
}

type MediaConnection = {
  saveData?: boolean
  addEventListener?: EventTarget['addEventListener']
  removeEventListener?: EventTarget['removeEventListener']
}
const connection = () => (navigator as Navigator & { connection?: MediaConnection }).connection
const prefersStill = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(connection()?.saveData)
const subscribeStill = (changed: () => void) => {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)')
  query.addEventListener('change', changed)
  return () => query.removeEventListener('change', changed)
}
const serverStill = () => true
const blocked = (reason: unknown) =>
  reason instanceof DOMException && reason.name === 'NotAllowedError'

/**
 * The Games phone: plays the chosen game reels one after another, muted until the visitor asks
 * for sound. Visitors switch reels with the names under the phone, by tapping either side of the
 * screen, or with a sideways swipe. It only plays while on screen, and never on its own for
 * visitors who prefer reduced motion or save data.
 */
export function GameReels({ reels }: { reels: GameReel[] }) {
  const screen = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const visible = useRef(false)
  const still = useSyncExternalStore(subscribeStill, prefersStill, serverStill)
  const [active, setActive] = useState(0)
  const [playOverride, setPlaying] = useState<boolean | null>(null)
  const [sound, setSound] = useState(false)
  const soundOn = useRef(false)
  const [progress, setProgress] = useState(0)
  const playing = playOverride ?? !still
  const reel = reels[active]

  const choose = useCallback(
    (index: number) => {
      setProgress(0)
      setActive(((index % reels.length) + reels.length) % reels.length)
    },
    [reels.length],
  )

  /** Play with sound when it is on; if the browser refuses sound, carry on muted. */
  const start = (element: HTMLVideoElement) =>
    element.play().catch((reason: unknown) => {
      if (!blocked(reason) || element.muted) return
      soundOn.current = false
      setSound(false)
      element.muted = true
      return element.play().catch(() => {})
    })

  const sync = useRef<() => void>(() => {})
  useEffect(() => {
    sync.current = () => {
      const element = video.current
      if (!element) return
      element.muted = !soundOn.current
      if (playing && visible.current && !document.hidden) start(element)
      else element.pause()
    }
    sync.current()
  }, [playing, active])

  useEffect(() => {
    const element = screen.current
    if (!element) return
    const observer =
      'IntersectionObserver' in window
        ? new IntersectionObserver(([entry]) => {
            visible.current = entry.isIntersecting
            sync.current()
          })
        : null
    if (observer) observer.observe(element)
    else visible.current = true
    const onVisibility = () => sync.current()
    // Another soundtrack on the page (the hero, a Moments reel) takes over from this one.
    const onOtherMedia = (event: Event) => {
      const media = event.target
      if (media instanceof HTMLMediaElement && !media.muted && !element.contains(media)) {
        soundOn.current = false
        setSound(false)
        if (video.current) video.current.muted = true
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    document.addEventListener('play', onOtherMedia, true)
    document.addEventListener('volumechange', onOtherMedia, true)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      document.removeEventListener('play', onOtherMedia, true)
      document.removeEventListener('volumechange', onOtherMedia, true)
      element.querySelectorAll('video').forEach((item) => item.pause())
    }
  }, [])

  // A sideways swipe on the screen changes reel; vertical scrolling stays with the browser.
  useSwipe(() => screen.current, {
    enabled: reels.length > 1,
    distance: 40,
    onSwipe: (direction) => {
      setActive((current) => (current + direction + reels.length) % reels.length)
      setProgress(0)
    },
  })

  const toggleSound = () => {
    const next = !sound
    soundOn.current = next
    setSound(next)
    const element = video.current
    if (!element) return
    // Unmute inside the click itself: Safari only grants sound to a direct visitor gesture.
    element.muted = !next
    if (next && !playing) setPlaying(true)
    if (next) start(element)
  }

  if (!reel) return null

  return (
    <div className="games__player">
      <div className="games__phone">
        <div className="games__screen" ref={screen}>
          <video
            ref={video}
            key={reel.id}
            className="games__video"
            src={reel.video}
            poster={reel.poster}
            muted
            playsInline
            // Nothing loads until the phone is on screen and starts playing: the hero comes first.
            preload="none"
            aria-label={reel.title}
            loop={reels.length === 1}
            onLoadedData={() => sync.current()}
            onTimeUpdate={(event) => {
              const element = event.currentTarget
              if (Number.isFinite(element.duration) && element.duration > 0)
                setProgress(element.currentTime / element.duration)
            }}
            onEnded={() => choose(active + 1)}
          />
          {reels.length > 1 && (
            <>
              <div className="games__progress" aria-hidden="true">
                {reels.map((item, index) => (
                  <span key={item.id}>
                    <span
                      style={{
                        transform: `scaleX(${index < active ? 1 : index === active ? progress : 0})`,
                      }}
                    />
                  </span>
                ))}
              </div>
              <button
                type="button"
                className="games__tap games__tap--prev"
                aria-label="Previous game reel"
                onClick={() => choose(active - 1)}
              />
              <button
                type="button"
                className="games__tap games__tap--next"
                aria-label="Next game reel"
                onClick={() => choose(active + 1)}
              />
            </>
          )}
          <div className="games__bar">
            <p className="games__now">{reel.title}</p>
            <button
              type="button"
              className="games__control"
              aria-label={playing ? 'Pause game reel' : 'Play game reel'}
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
            <button
              type="button"
              className="games__control games__control--sound"
              aria-label={sound ? 'Mute game reel' : 'Turn on game reel sound'}
              aria-pressed={sound}
              onClick={toggleSound}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M2.5 6h2.25L8 3.25v9.5L4.75 10H2.5V6Z" fill="currentColor" />
                {sound ? (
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
              {!sound && <span className="games__sound-label">Tap for sound</span>}
            </button>
          </div>
        </div>
      </div>
      {reels.length > 1 && (
        <div className="games__choices" role="group" aria-label="Game reels">
          {reels.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className="games__choice"
              aria-pressed={index === active}
              onClick={() => choose(index)}
            >
              {item.title}
            </button>
          ))}
        </div>
      )}
      {reel.instagramUrl && (
        <a className="games__source" href={reel.instagramUrl} target="_blank" rel="noreferrer">
          Full reel on Instagram <span aria-hidden="true">↗</span>
        </a>
      )}
    </div>
  )
}
