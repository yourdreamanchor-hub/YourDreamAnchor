import React from 'react'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { GameReels, type GameReel } from '@/components/site/GameReels'

class VisibilityObserver {
  static current: VisibilityObserver
  constructor(private callback: IntersectionObserverCallback) {
    VisibilityObserver.current = this
  }
  observe = () => {}
  disconnect = () => {}
  enter(visible: boolean) {
    this.callback(
      [{ isIntersecting: visible } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    )
  }
}

const motion = Object.assign(new EventTarget(), { matches: false })
const reels: GameReel[] = [
  {
    id: 1,
    title: 'Guess the Bollywood movie',
    video: '/bollywood.mp4',
    instagramUrl: 'https://www.instagram.com/reel/a/',
  },
  { id: 2, title: 'Fastest Finger First', video: '/fastest.mp4' },
  { id: 3, title: 'The Number Rush', video: '/number.mp4' },
]
let play: ReturnType<typeof vi.spyOn>

const mount = (list = reels) => render(React.createElement(GameReels, { reels: list }))
const video = (container: HTMLElement) => container.querySelector('video')!
const pressed = (container: HTMLElement) =>
  container.querySelector('.games__choice[aria-pressed="true"]')?.textContent

beforeEach(() => {
  motion.matches = false
  vi.stubGlobal('IntersectionObserver', VisibilityObserver)
  vi.stubGlobal('matchMedia', () => motion)
  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
  play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('the Games phone', () => {
  it('starts on the first reel, muted, and plays once it is on screen', () => {
    const view = mount()
    expect(video(view.container).getAttribute('src')).toBe('/bollywood.mp4')
    expect(video(view.container).muted).toBe(true)
    expect(pressed(view.container)).toBe('Guess the Bollywood movie')
    expect(play).not.toHaveBeenCalled()
    act(() => VisibilityObserver.current.enter(true))
    expect(play).toHaveBeenCalled()
    expect(view.getByRole('link', { name: /Full reel on Instagram/ }).getAttribute('href')).toBe(
      'https://www.instagram.com/reel/a/',
    )
  })

  it('switches reels by name, by either side of the screen, and when a reel ends', () => {
    const view = mount()
    fireEvent.click(view.getByRole('button', { name: 'Fastest Finger First' }))
    expect(video(view.container).getAttribute('src')).toBe('/fastest.mp4')
    fireEvent.click(view.getByRole('button', { name: 'Next game reel' }))
    expect(pressed(view.container)).toBe('The Number Rush')
    fireEvent.ended(video(view.container))
    expect(pressed(view.container)).toBe('Guess the Bollywood movie')
    fireEvent.click(view.getByRole('button', { name: 'Previous game reel' }))
    expect(pressed(view.container)).toBe('The Number Rush')
    expect(view.queryByRole('link', { name: /Full reel on Instagram/ })).toBeNull()
  })

  it('changes reel on a sideways touch swipe, but not on a mouse drag or a scroll', () => {
    const view = mount()
    const screen = view.container.querySelector('.games__screen')!
    const drag = (pointerType: string, dx: number, dy = 0) => {
      if (pointerType === 'mouse') {
        const base = { pointerType, isPrimary: true, pointerId: 4 }
        fireEvent.pointerDown(screen, { ...base, clientX: 200, clientY: 300 })
        fireEvent.pointerUp(screen, { ...base, clientX: 200 + dx, clientY: 300 + dy })
        return
      }
      fireEvent.touchStart(screen, { touches: [{ clientX: 200, clientY: 300 }] })
      fireEvent.touchMove(screen, { touches: [{ clientX: 200 + dx / 2, clientY: 300 + dy / 2 }] })
      fireEvent.touchEnd(screen, {
        touches: [],
        changedTouches: [{ clientX: 200 + dx, clientY: 300 + dy }],
      })
    }
    drag('mouse', -120)
    drag('touch', -60, 160)
    expect(pressed(view.container)).toBe('Guess the Bollywood movie')
    drag('touch', -120)
    expect(pressed(view.container)).toBe('Fastest Finger First')
    drag('touch', 120)
    expect(pressed(view.container)).toBe('Guess the Bollywood movie')
  })

  it('turns sound on from a tap, keeps it across reels, and gives way to other soundtracks', () => {
    const view = mount()
    act(() => VisibilityObserver.current.enter(true))
    fireEvent.click(view.getByRole('button', { name: 'Turn on game reel sound' }))
    expect(video(view.container).muted).toBe(false)
    expect(view.getByRole('button', { name: 'Mute game reel' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    fireEvent.click(view.getByRole('button', { name: 'Next game reel' }))
    fireEvent.loadedData(video(view.container))
    expect(video(view.container).muted).toBe(false)

    const other = document.createElement('video')
    other.muted = false
    document.body.append(other)
    act(() => {
      other.dispatchEvent(new Event('play'))
    })
    expect(video(view.container).muted).toBe(true)
    expect(view.getByRole('button', { name: 'Turn on game reel sound' })).toBeTruthy()
    other.remove()
  })

  it('waits for a visitor who prefers reduced motion to press Play', () => {
    motion.matches = true
    const view = mount()
    act(() => VisibilityObserver.current.enter(true))
    expect(play).not.toHaveBeenCalled()
    fireEvent.click(view.getByRole('button', { name: 'Play game reel' }))
    expect(play).toHaveBeenCalled()
  })

  it('shows a single reel on its own, looping, without switching controls', () => {
    const view = mount([reels[0]])
    expect(video(view.container).loop).toBe(true)
    expect(view.container.querySelector('.games__choices')).toBeNull()
    expect(view.queryByRole('button', { name: 'Next game reel' })).toBeNull()
  })
})
