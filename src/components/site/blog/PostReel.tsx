'use client'

import React, { useEffect, useRef, useState } from 'react'

import { youtubeVideo } from '@/lib/youtube'

export type PostReelProps = {
  title: string
  category: string
  location?: string | null
  video?: string
  poster?: string
  youtubeUrl?: string | null
  landscape?: boolean
}

function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
      {on ? (
        <path
          d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      ) : (
        <path d="m17 9 5 6m0-6-5 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      )}
    </svg>
  )
}

/**
 * An event video inside a story. Uploaded reels play silently while they are on screen and can
 * be unmuted with a tap; YouTube films load the player only when asked.
 */
export function PostReel({
  title,
  category,
  location,
  video,
  poster,
  youtubeUrl,
  landscape,
}: PostReelProps) {
  const youtube = youtubeVideo(youtubeUrl)
  const ref = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(true)
  const [film, setFilm] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element || youtube) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !reduce.matches) element.play().catch(() => {})
        else element.pause()
      },
      { threshold: 0.35 },
    )
    observer.observe(element)
    return () => {
      observer.disconnect()
      element.pause()
    }
  }, [youtube])

  if (youtube) {
    return (
      <figure className={`post-reel post-reel--film${landscape ? ' post-reel--wide' : ''}`}>
        {film ? (
          <iframe
            src={youtube.embedUrl}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button
            className="post-reel__start"
            onClick={() => setFilm(true)}
            aria-label={`Play: ${title}`}
          >
            <img src={poster || youtube.poster} alt="" loading="lazy" decoding="async" />
            <span className="post-reel__play" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                <path d="m9 5 11 7-11 7V5Z" />
              </svg>
            </span>
          </button>
        )}
        <figcaption className="post-reel__meta">
          <span className="post-reel__tag">{category}</span>
          <strong>{title}</strong>
          {location && <small>{location}</small>}
        </figcaption>
      </figure>
    )
  }

  if (!video) return null
  return (
    <figure className="post-reel">
      <video
        ref={ref}
        src={video}
        poster={poster}
        muted={muted}
        loop
        playsInline
        preload="metadata"
      />
      <button
        className="post-reel__sound"
        onClick={() => {
          const element = ref.current
          if (!element) return
          const next = !muted
          element.muted = next
          setMuted(next)
          if (!next) element.play().catch(() => {})
        }}
        aria-pressed={!muted}
        aria-label={muted ? `Play ${title} with sound` : `Mute ${title}`}
      >
        <SoundIcon on={!muted} />
        <span>{muted ? 'Tap for sound' : 'Sound on'}</span>
      </button>
      <figcaption className="post-reel__meta">
        <span className="post-reel__tag">{category}</span>
        <strong>{title}</strong>
        {location && <small>{location}</small>}
      </figcaption>
    </figure>
  )
}
