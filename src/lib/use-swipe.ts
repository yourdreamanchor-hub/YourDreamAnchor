'use client'

import { useEffect, useRef } from 'react'

type SwipeOptions = {
  /** Listen only while true, e.g. on phones. */
  enabled: boolean
  /** 1 for a leftward swipe (show the next item), -1 for a rightward one. */
  onSwipe: (direction: 1 | -1) => void
  /** While a sideways gesture is under way, how far the finger has moved; 0 when it ends. */
  onDrag?: (dx: number) => void
  /** Called when a finger lands, before the direction is known. */
  onStart?: () => void
  /** Touches that begin inside elements matching this selector are left alone. */
  ignore?: string
  /** Minimum sideways travel, in pixels, to count as a swipe. */
  distance?: number
}

const LOCK_AFTER = 8
const SIDEWAYS_RATIO = 1.2
const MAX_TIME = 900

/**
 * Sideways swipes on touch screens, built on touch events because iPhone Safari can take a gesture
 * over for scrolling and cancel pointer events part-way. The first few pixels decide the
 * direction: a vertical gesture is left entirely to the browser, so the page scrolls as usual;
 * a sideways one stops the browser from scrolling and becomes a swipe. A swipe never presses the
 * button or link it ends on.
 */
export function useSwipe(target: () => HTMLElement | null | undefined, options: SwipeOptions) {
  const latest = useRef(options)
  useEffect(() => {
    latest.current = options
  })
  const { enabled } = options

  useEffect(() => {
    const element = target()
    if (!element || !enabled) return
    let start: { x: number; y: number; time: number } | null = null
    let axis: 'x' | 'y' | null = null
    let dx = 0
    let swallowClick = 0

    const end = () => {
      if (axis === 'x') latest.current.onDrag?.(0)
      start = null
      axis = null
      dx = 0
    }
    const begin = (event: TouchEvent) => {
      if (event.touches.length !== 1) return end()
      const { ignore } = latest.current
      if (ignore && (event.target as Element | null)?.closest(ignore)) return
      const touch = event.touches[0]
      start = { x: touch.clientX, y: touch.clientY, time: event.timeStamp }
      axis = null
      dx = 0
      latest.current.onStart?.()
    }
    const move = (event: TouchEvent) => {
      if (!start) return
      const touch = event.touches[0]
      dx = touch.clientX - start.x
      const dy = touch.clientY - start.y
      if (!axis && Math.max(Math.abs(dx), Math.abs(dy)) > LOCK_AFTER)
        axis = Math.abs(dx) > Math.abs(dy) * SIDEWAYS_RATIO ? 'x' : 'y'
      if (axis === 'y') {
        start = null
        return
      }
      if (axis === 'x') {
        // Keep Safari from scrolling or starting its own gesture while the finger moves sideways.
        if (event.cancelable) event.preventDefault()
        latest.current.onDrag?.(dx)
      }
    }
    const finish = (event: TouchEvent) => {
      if (!start) return
      const touch = event.changedTouches[0]
      if (touch) dx = touch.clientX - start.x
      const swiped =
        axis === 'x' &&
        Math.abs(dx) >= (latest.current.distance ?? 48) &&
        event.timeStamp - start.time < MAX_TIME
      const direction = dx < 0 ? 1 : -1
      end()
      if (!swiped) return
      swallowClick = event.timeStamp
      latest.current.onSwipe(direction)
    }
    const click = (event: MouseEvent) => {
      if (swallowClick && event.timeStamp - swallowClick < 600) {
        event.preventDefault()
        event.stopPropagation()
      }
      swallowClick = 0
    }

    element.addEventListener('touchstart', begin, { passive: true })
    // Not passive: a sideways swipe must be able to stop the page from scrolling.
    element.addEventListener('touchmove', move, { passive: false })
    element.addEventListener('touchend', finish)
    element.addEventListener('touchcancel', end)
    element.addEventListener('click', click, true)
    return () => {
      element.removeEventListener('touchstart', begin)
      element.removeEventListener('touchmove', move)
      element.removeEventListener('touchend', finish)
      element.removeEventListener('touchcancel', end)
      element.removeEventListener('click', click, true)
      end()
    }
    // The target is read once per enable; handlers are read from `latest`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled])
}
