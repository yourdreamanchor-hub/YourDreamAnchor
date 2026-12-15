import React from 'react'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { HeroFilms } from '@/components/site/HeroFilms'
import { heroFilms } from '@/lib/hero-media'

class VisibilityObserver {
  static current: VisibilityObserver
  targets = new Set<Element>()
  constructor(private callback: IntersectionObserverCallback) {
    VisibilityObserver.current = this
  }
  observe = (element: Element) => this.targets.add(element)
  disconnect = () => this.targets.clear()
  enter(visible: boolean) {
    this.callback(
      [{ isIntersecting: visible } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    )
  }
}

const motion = Object.assign(new EventTarget(), { matches: false })
const phone = Object.assign(new EventTarget(), { matches: false })
const films = heroFilms('https://example.com/hero-loop.mp4')
let play: ReturnType<typeof vi.spyOn>
let pause: ReturnType<typeof vi.spyOn>

const mount = () => render(React.createElement(HeroFilms, { films }))
const video = (container: HTMLElement, index: number) =>
  container.querySelector<HTMLVideoElement>(`video[data-film-index="${index}"]`)!
/** The file a film offers desktops (its last <source>) or phones (the <source> with a media query). */
const file = (element: HTMLVideoElement, device: 'desktop' | 'phone' = 'desktop') =>
  element
    .querySelector(device === 'phone' ? 'source[media]' : 'source:not([media])')
    ?.getAttribute('src')
const active = (container: HTMLElement) =>
  container.querySelector('[data-active-film]')?.getAttribute('data-active-film')
const decode = async (element: HTMLVideoElement) => {
  await act(async () => {
    fireEvent.loadedData(element)
  })
}

beforeEach(() => {
  motion.matches = false
  phone.matches = false
  vi.stubGlobal('IntersectionObserver', VisibilityObserver)
  vi.stubGlobal('matchMedia', (query: string) =>
    query.includes('prefers-reduced-motion') ? motion : phone,
  )
  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
  play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('the curated hero films', () => {
  it('lets the CMS start with a poster and allows a visitor to press Play', () => {
    const view = render(React.createElement(HeroFilms, { films, autoPlay: false }))
    act(() => VisibilityObserver.current.enter(true))
    expect(play).not.toHaveBeenCalled()
    expect(view.getByRole('button', { name: 'Play hero films' })).toBeTruthy()
    fireEvent.click(view.getByRole('button', { name: 'Play hero films' }))
    expect(play).toHaveBeenCalled()
  })

  it('opens with Mehendi and Sangeet and closes with Haldi', () => {
    expect(films.map((film) => film.id)).toEqual([
      'mehendi',
      'sangeet',
      'games',
      'wedding',
      'haldi',
    ])
  })

  it('loads only the opening film before another is requested', () => {
    const view = mount()
    expect(view.container.querySelectorAll('video')).toHaveLength(1)
    expect(file(video(view.container, 0))).toBe('/media/hero-mehendi-desktop-v2.mp4')
    expect(play).not.toHaveBeenCalled()
    act(() => VisibilityObserver.current.enter(true))
    expect(play).toHaveBeenCalled()
  })

  it('buffers the opening film and quietly fetches the next one once it is playing', () => {
    const view = mount()
    const opening = video(view.container, 0)
    expect(opening.getAttribute('preload')).toBe('auto')
    Object.defineProperty(opening, 'currentTime', { configurable: true, value: 1 })
    fireEvent.timeUpdate(opening)
    expect(view.container.querySelectorAll('video')).toHaveLength(1)
    Object.defineProperty(opening, 'currentTime', { configurable: true, value: 3 })
    fireEvent.timeUpdate(opening)
    expect(video(view.container, 1).getAttribute('preload')).toBe('auto')
    // Fetched ahead, not shown: the opening film stays on screen.
    expect(active(view.container)).toBe('mehendi')
  })

  it('lets the browser pick the phone or desktop film and cover from the server HTML', () => {
    const html = renderToString(React.createElement(HeroFilms, { films }))
    // No fixed src or poster: those would make phones download the desktop files first.
    expect(html).not.toMatch(/<video[^>]*\s(src|poster)=/)
    expect(html).toMatch(/<video[^>]*preload="auto"/)
    expect(html).toContain(
      '<source media="(max-width: 800px)" src="/media/hero-mehendi-phone-v1.mp4" type="video/mp4"/>',
    )
    expect(html).toContain('<source src="/media/hero-mehendi-desktop-v2.mp4" type="video/mp4"/>')
    expect(html).toContain('srcSet="/media/hero-mehendi-phone-v1-poster.jpg"')
  })

  it('does not fetch ahead for visitors saving data', () => {
    vi.stubGlobal('navigator', { ...navigator, connection: { saveData: true } })
    const view = mount()
    const opening = video(view.container, 0)
    Object.defineProperty(opening, 'currentTime', { configurable: true, value: 3 })
    fireEvent.timeUpdate(opening)
    expect(view.container.querySelectorAll('video')).toHaveLength(1)
  })

  it('holds the visible film until the selection decodes, then releases the old decoder', async () => {
    vi.useFakeTimers()
    const view = mount()
    act(() => VisibilityObserver.current.enter(true))
    fireEvent.click(view.getByRole('button', { name: 'Show sangeet film' }))
    expect(active(view.container)).toBe('mehendi')
    expect(view.container.querySelectorAll('video')).toHaveLength(2)
    await decode(video(view.container, 1))
    expect(active(view.container)).toBe('sangeet')
    expect(
      view.getByRole('button', { name: 'Show sangeet film' }).getAttribute('aria-pressed'),
    ).toBe('true')
    act(() => vi.advanceTimersByTime(700))
    expect(view.container.querySelectorAll('video')).toHaveLength(1)
    expect(video(view.container, 1)).toBeTruthy()
  })

  it('ignores a late frame from a superseded selection', async () => {
    let finish: () => void
    const waiting = new Promise<void>((resolve) => {
      finish = resolve
    })
    play.mockImplementation(function (this: HTMLMediaElement) {
      return file(this as HTMLVideoElement)?.includes('sangeet') ? waiting : Promise.resolve()
    })
    const view = mount()
    act(() => VisibilityObserver.current.enter(true))
    fireEvent.click(view.getByRole('button', { name: 'Show sangeet film' }))
    const superseded = video(view.container, 1)
    fireEvent.loadedData(superseded)
    fireEvent.click(view.getByRole('button', { name: 'Show games film' }))
    await act(async () => finish!())
    expect(active(view.container)).toBe('mehendi')
    await decode(video(view.container, 2))
    expect(active(view.container)).toBe('games')
  })

  it('resumes after visibility interrupts an incoming film', async () => {
    let interrupt: (reason: unknown) => void
    const waiting = new Promise<void>((_, reject) => {
      interrupt = reject
    })
    play.mockImplementation(function (this: HTMLMediaElement) {
      return file(this as HTMLVideoElement)?.includes('sangeet') ? waiting : Promise.resolve()
    })
    const view = mount()
    act(() => VisibilityObserver.current.enter(true))
    fireEvent.click(view.getByRole('button', { name: 'Show sangeet film' }))
    fireEvent.loadedData(video(view.container, 1))
    act(() => VisibilityObserver.current.enter(false))
    await act(async () => interrupt!(new DOMException('Playback paused', 'AbortError')))
    expect(view.getByRole('button', { name: 'Pause hero films' })).toBeTruthy()
    play.mockClear()
    act(() => VisibilityObserver.current.enter(true))
    expect(play).toHaveBeenCalled()
  })

  it('advances automatically while visible and pauses when scrolled away or hidden', async () => {
    const view = mount()
    act(() => VisibilityObserver.current.enter(true))
    fireEvent.ended(video(view.container, 0))
    await decode(video(view.container, 1))
    expect(active(view.container)).toBe('sangeet')
    pause.mockClear()
    act(() => VisibilityObserver.current.enter(false))
    expect(pause).toHaveBeenCalled()
    play.mockClear()
    fireEvent.ended(video(view.container, 1))
    expect(view.container.querySelector('video[data-film-index="2"]')).toBeNull()
    expect(play).not.toHaveBeenCalled()
    act(() => VisibilityObserver.current.enter(true))
    expect(play).toHaveBeenCalled()
    pause.mockClear()
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    act(() => document.dispatchEvent(new Event('visibilitychange')))
    expect(pause).toHaveBeenCalled()
  })

  it('keeps a paused film and a focused selector from rotating', () => {
    const view = mount()
    act(() => VisibilityObserver.current.enter(true))
    fireEvent.click(view.getByRole('button', { name: 'Pause hero films' }))
    fireEvent.ended(video(view.container, 0))
    expect(view.container.querySelectorAll('video')).toHaveLength(1)
    expect(view.getByRole('button', { name: 'Play hero films' })).toBeTruthy()
    fireEvent.click(view.getByRole('button', { name: 'Play hero films' }))
    fireEvent.focus(view.getByRole('button', { name: 'Show sangeet film' }))
    fireEvent.ended(video(view.container, 0))
    expect(view.container.querySelectorAll('video')).toHaveLength(1)
  })

  it('respects reduced motion at arrival and when the preference changes', () => {
    motion.matches = true
    const view = mount()
    act(() => VisibilityObserver.current.enter(true))
    expect(play).not.toHaveBeenCalled()
    expect(view.getByRole('button', { name: 'Play hero films' })).toBeTruthy()
    fireEvent.click(view.getByRole('button', { name: 'Play hero films' }))
    expect(play).toHaveBeenCalled()
    pause.mockClear()
    act(() => motion.dispatchEvent(new Event('change')))
    expect(pause).toHaveBeenCalled()
    expect(view.getByRole('button', { name: 'Play hero films' })).toBeTruthy()
  })

  it('uses the portrait export and matching poster on a phone', async () => {
    phone.matches = true
    const view = mount()
    fireEvent.click(view.getByRole('button', { name: 'Show games film' }))
    expect(file(video(view.container, 2), 'phone')).toBe('/media/hero-games-phone-v1.mp4')
    expect(video(view.container, 2).querySelector('source[media]')?.getAttribute('media')).toBe(
      '(max-width: 800px)',
    )
    expect(video(view.container, 2).getAttribute('poster')).toBe(
      '/media/hero-games-phone-v1-poster.jpg',
    )
    await decode(video(view.container, 2))
    expect(active(view.container)).toBe('games')
  })

  it('holds the current film on a loading error and allows another selection', async () => {
    const view = mount()
    fireEvent.click(view.getByRole('button', { name: 'Show games film' }))
    // When every source fails, browsers report the error on the last <source>.
    fireEvent.error(video(view.container, 2).querySelector('source:last-of-type')!)
    expect(active(view.container)).toBe('mehendi')
    expect(view.getByRole('status').textContent).toContain('Film unavailable')
    fireEvent.click(view.getByRole('button', { name: 'Show haldi film' }))
    await decode(video(view.container, 4))
    expect(active(view.container)).toBe('haldi')
    expect(view.queryByRole('status')).toBeNull()
  })

  it('bounds a stalled load and cleans up deadlines and observers on exit', () => {
    vi.useFakeTimers()
    const view = mount()
    fireEvent.click(view.getByRole('button', { name: 'Show sangeet film' }))
    act(() => vi.advanceTimersByTime(8000))
    expect(active(view.container)).toBe('mehendi')
    expect(view.getByRole('status')).toBeTruthy()
    fireEvent.click(view.getByRole('button', { name: 'Show games film' }))
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    view.unmount()
    expect(vi.getTimerCount()).toBe(0)
    expect(VisibilityObserver.current.targets.size).toBe(0)
  })

  it('starts muted and lets a visitor turn the sound on and off', () => {
    const view = mount()
    act(() => VisibilityObserver.current.enter(true))
    const opening = video(view.container, 0)
    expect(opening.muted).toBe(true)
    fireEvent.click(view.getByRole('button', { name: 'Turn on hero film sound' }))
    expect(opening.muted).toBe(false)
    const mute = view.getByRole('button', { name: 'Mute hero films' })
    expect(mute.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(mute)
    expect(opening.muted).toBe(true)
  })

  it('keeps the sound on as the films rotate', async () => {
    const view = mount()
    act(() => VisibilityObserver.current.enter(true))
    fireEvent.click(view.getByRole('button', { name: 'Turn on hero film sound' }))
    fireEvent.ended(video(view.container, 0))
    await decode(video(view.container, 1))
    expect(active(view.container)).toBe('sangeet')
    expect(video(view.container, 1).muted).toBe(false)
  })

  it('starts paused films when a visitor asks for sound', () => {
    const view = render(React.createElement(HeroFilms, { films, autoPlay: false }))
    act(() => VisibilityObserver.current.enter(true))
    expect(play).not.toHaveBeenCalled()
    fireEvent.click(view.getByRole('button', { name: 'Turn on hero film sound' }))
    expect(play).toHaveBeenCalled()
    expect(view.getByRole('button', { name: 'Pause hero films' })).toBeTruthy()
  })

  it('falls back to muted playback when the browser refuses sound', async () => {
    play.mockImplementation(function (this: HTMLMediaElement) {
      return this.muted
        ? Promise.resolve()
        : Promise.reject(new DOMException('Sound needs a gesture', 'NotAllowedError'))
    })
    const view = mount()
    act(() => VisibilityObserver.current.enter(true))
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: 'Turn on hero film sound' }))
    })
    expect(video(view.container, 0).muted).toBe(true)
    expect(view.getByRole('button', { name: 'Turn on hero film sound' })).toBeTruthy()
    expect(view.getByRole('button', { name: 'Pause hero films' })).toBeTruthy()
  })

  it('hands the sound over when another video on the page starts playing', () => {
    const view = mount()
    act(() => VisibilityObserver.current.enter(true))
    fireEvent.click(view.getByRole('button', { name: 'Turn on hero film sound' }))
    const reel = document.createElement('video')
    document.body.append(reel)
    act(() => {
      reel.dispatchEvent(new Event('play'))
    })
    expect(video(view.container, 0).muted).toBe(true)
    expect(view.getByRole('button', { name: 'Turn on hero film sound' })).toBeTruthy()
    reel.remove()
  })

  it('says when the current film has no soundtrack', () => {
    const lineup = heroFilms(undefined, undefined, [
      { id: 'w', label: 'Wedding', source: 'wedding' },
      { id: 'h', label: 'Haldi', source: 'haldi' },
    ])
    const view = render(React.createElement(HeroFilms, { films: lineup }))
    const button = view.getByRole('button', { name: 'The wedding film has no sound' })
    expect(button.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(button)
    expect(video(view.container, 0).muted).toBe(true)
  })

  it('plays the Sufi night and the December sangeet films with sound', () => {
    const lineup = heroFilms(undefined, undefined, [
      { id: 's', label: 'Sangeet', source: 'sangeet' },
      { id: 'q', label: 'Sufi night', source: 'sufi' },
    ])
    expect(lineup).toEqual([
      expect.objectContaining({
        label: 'Sangeet',
        src: '/media/hero-sangeet-desktop-v3.mp4',
        mobileSrc: '/media/hero-sangeet-phone-v1.mp4',
        audio: true,
      }),
      expect.objectContaining({
        label: 'Sufi night',
        src: '/media/hero-sufi-desktop-v1.mp4',
        poster: '/media/hero-sufi-desktop-v1-poster.jpg',
        mobileSrc: '/media/hero-sufi-phone-v1.mp4',
        mobilePoster: '/media/hero-sufi-phone-v1-poster.jpg',
        audio: true,
      }),
    ])
  })

  it('plays the 4K December haldis: Goa as Haldi, plus the Hampi carnival and Sohna sunflower haldi', () => {
    const lineup = heroFilms(undefined, undefined, [
      { id: 'c', label: 'Haldi carnival', source: 'carnival' },
      { id: 'f', label: 'Sunflower haldi', source: 'sunflower' },
      { id: 'h', label: 'Haldi', source: 'haldi' },
    ])
    expect(lineup).toEqual([
      expect.objectContaining({
        src: '/media/hero-carnival-desktop-v1.mp4',
        mobileSrc: '/media/hero-carnival-phone-v1.mp4',
        mobilePoster: '/media/hero-carnival-phone-v1-poster.jpg',
        audio: true,
      }),
      expect.objectContaining({
        src: '/media/hero-sunflower-desktop-v1.mp4',
        mobileSrc: '/media/hero-sunflower-phone-v1.mp4',
        audio: true,
      }),
      expect.objectContaining({
        src: '/media/hero-haldi-desktop-v3.mp4',
        poster: '/media/hero-haldi-desktop-v3-poster.jpg',
        mobileSrc: '/media/hero-haldi-phone-v2.mp4',
        mobilePoster: '/media/hero-haldi-phone-v2-poster.jpg',
        audio: true,
      }),
    ])
  })

  it('keeps a custom CMS video and a poster-only hero independent of the curated lineup', () => {
    expect(heroFilms('https://example.com/new-film.mp4', '/custom.jpg')).toEqual([
      {
        id: 'custom',
        label: 'Highlights',
        src: 'https://example.com/new-film.mp4',
        poster: '/custom.jpg',
      },
    ])
    const view = render(
      React.createElement(HeroFilms, { films: heroFilms(undefined, '/still.jpg') }, 'Site content'),
    )
    expect(view.container.querySelector('img')?.getAttribute('src')).toBe('/still.jpg')
    expect(view.container.textContent).toBe('Site content')
    expect(view.queryByRole('group')).toBeNull()
  })
})

describe('swiping between hero films on a phone', () => {
  // Touch events, as iPhone Safari delivers them; the move decides the direction.
  const swipe = (target: Element, dx: number, dy = 0) => {
    fireEvent.touchStart(target, { touches: [{ clientX: 200, clientY: 400 }] })
    const scrolled = fireEvent.touchMove(target, {
      touches: [{ clientX: 200 + dx / 2, clientY: 400 + dy / 2 }],
    })
    fireEvent.touchEnd(target, {
      touches: [],
      changedTouches: [{ clientX: 200 + dx, clientY: 400 + dy }],
    })
    return scrolled
  }
  const pending = (container: HTMLElement) =>
    container.querySelector('[aria-busy="true"]')?.getAttribute('aria-label')

  beforeEach(() => {
    phone.matches = true
    localStorage.clear()
  })

  it('shows the next film on a leftward swipe and the previous one on a rightward swipe', async () => {
    const view = mount()
    swipe(view.container, -120)
    expect(pending(view.container)).toBe('Show sangeet film')
    await decode(video(view.container, 1))
    expect(active(view.container)).toBe('sangeet')

    swipe(view.container, 120)
    expect(pending(view.container)).toBe('Show mehendi film')
    // From the first film, a rightward swipe wraps round to the last.
    await decode(video(view.container, 0))
    swipe(view.container, 120)
    expect(pending(view.container)).toBe('Show haldi film')
  })

  it('leaves scrolling, short drags, mouse drags and the film-name row alone', () => {
    const view = mount()
    swipe(view.container, -30)
    swipe(view.container, -70, 140)
    swipe(view.container.querySelector('.hero__film-list')!, -160)
    const mouse = { pointerType: 'mouse', isPrimary: true, pointerId: 2 }
    fireEvent.pointerDown(view.container, { ...mouse, clientX: 300, clientY: 400 })
    fireEvent.pointerUp(view.container, { ...mouse, clientX: 100, clientY: 400 })
    expect(pending(view.container)).toBeUndefined()
    expect(active(view.container)).toBe('mehendi')
  })

  it('does not press a button the swipe ends on', () => {
    const pressed = vi.fn()
    const view = render(
      React.createElement(
        HeroFilms,
        { films },
        React.createElement('button', { type: 'button', onClick: pressed }, 'Check your date'),
      ),
    )
    const button = view.getByRole('button', { name: 'Check your date' })
    swipe(button, -120)
    fireEvent.click(button)
    expect(pressed).not.toHaveBeenCalled()
    expect(pending(view.container)).toBe('Show sangeet film')
    fireEvent.click(button)
    expect(pressed).toHaveBeenCalledTimes(1)
  })

  it('stops the page scrolling during a sideways swipe, but not during a vertical scroll', () => {
    const view = mount()
    // fireEvent returns false when the handler prevented the browser's default (scrolling).
    expect(swipe(view.container, -120)).toBe(false)
    expect(swipe(view.container, -20, 160)).toBe(true)
  })

  it('swipes only on phones', () => {
    phone.matches = false
    const view = mount()
    swipe(view.container, -120)
    expect(pending(view.container)).toBeUndefined()
    expect(view.container.querySelector('.hero__swipe-hint')).toBeNull()
  })

  it('hints at the gesture on early visits until the visitor has swiped', () => {
    vi.useFakeTimers()
    const view = mount()
    act(() => VisibilityObserver.current.enter(true))
    const hint = () => view.container.querySelector('.hero__swipe-hint.is-visible')
    expect(hint()).toBeNull()
    act(() => vi.advanceTimersByTime(2500))
    expect(hint()).not.toBeNull()
    expect(view.container.querySelector('.hero__video.is-hinting')).not.toBeNull()
    expect(localStorage.getItem('yda:hero-swipe-hint')).toBe('1')

    act(() => swipe(view.container, -120))
    expect(hint()).toBeNull()
    expect(localStorage.getItem('yda:hero-swipe-hint')).toBe('done')
    cleanup()

    const again = mount()
    act(() => VisibilityObserver.current.enter(true))
    act(() => vi.advanceTimersByTime(8000))
    expect(again.container.querySelector('.hero__swipe-hint.is-visible')).toBeNull()
  })

  it('stops hinting after three visits and lets the hint go on its own', () => {
    vi.useFakeTimers()
    localStorage.setItem('yda:hero-swipe-hint', '2')
    const view = mount()
    act(() => VisibilityObserver.current.enter(true))
    act(() => vi.advanceTimersByTime(2500))
    expect(view.container.querySelector('.hero__swipe-hint.is-visible')).not.toBeNull()
    act(() => vi.advanceTimersByTime(5000))
    expect(view.container.querySelector('.hero__swipe-hint.is-visible')).toBeNull()
    cleanup()

    const fourth = mount()
    act(() => VisibilityObserver.current.enter(true))
    act(() => vi.advanceTimersByTime(8000))
    expect(fourth.container.querySelector('.hero__swipe-hint.is-visible')).toBeNull()
  })
})
