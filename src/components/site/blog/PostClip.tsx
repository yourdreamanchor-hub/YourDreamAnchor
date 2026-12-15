'use client'

import React, { useEffect, useRef } from 'react'

/**
 * A few seconds from an event video, looping silently like a living photo. Only the chosen
 * stretch plays, and only while it is on screen; with reduced motion it rests on its first frame.
 */
export function PostClip({
  video,
  start,
  length,
  label,
}: {
  video: string
  start: number
  length: number
  label: string
}) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const end = start + length
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    const rewind = () => {
      if (element.currentTime < start - 0.25 || element.currentTime >= end)
        element.currentTime = start
    }
    const update = () => {
      if (visible && !reduce.matches && !document.hidden) {
        rewind()
        element.play().catch(() => {})
      } else element.pause()
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        update()
      },
      { threshold: 0.25 },
    )
    observer.observe(element)
    element.addEventListener('timeupdate', rewind)
    element.addEventListener('loadedmetadata', rewind)
    reduce.addEventListener('change', update)
    document.addEventListener('visibilitychange', update)
    return () => {
      observer.disconnect()
      element.removeEventListener('timeupdate', rewind)
      element.removeEventListener('loadedmetadata', rewind)
      reduce.removeEventListener('change', update)
      document.removeEventListener('visibilitychange', update)
      element.pause()
    }
  }, [start, length])

  return (
    <figure className="post-clip">
      <video
        ref={ref}
        // Only the start goes in the URL: an end time makes the browser pause instead of looping.
        src={`${video}#t=${start}`}
        muted
        playsInline
        preload="metadata"
        aria-hidden="true"
      />
      <figcaption className="post-clip__label">{label}</figcaption>
    </figure>
  )
}
