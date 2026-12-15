'use client'

import React, { useEffect, useRef } from 'react'

/** A thin gold line under the header that fills as the story is read. */
export function ReadingProgress({ target }: { target: string }) {
  const bar = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const article = document.querySelector<HTMLElement>(target)
    if (!article || !bar.current) return
    let frame = 0
    const update = () => {
      frame = 0
      const { top, height } = article.getBoundingClientRect()
      const progress = Math.min(1, Math.max(0, -top / Math.max(height - window.innerHeight, 1)))
      bar.current?.style.setProperty('--progress', progress.toFixed(4))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [target])

  return <div ref={bar} className="reading-progress" aria-hidden="true" />
}
