import React from 'react'
import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Moments } from '@/components/site/Moments'
import { reelCards } from '@/lib/reel-cards'
import type { Reel } from '@/payload-types'

const now = Date.parse('2026-12-15T12:00:00Z')
const reel = (id: number, createdAt: string, extra: Partial<Reel> = {}): Reel =>
  ({
    id,
    title: `Reel ${id}`,
    category: 'haldi',
    mediaSource: 'upload',
    orientation: 'portrait',
    video: { id: id + 100, url: `/media/reel-${id}.mp4` },
    createdAt,
    updatedAt: createdAt,
    ...extra,
  }) as Reel

describe('latest reels', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }))
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.open = false
      },
    })
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('marks only the newest upload batch as new', () => {
    const cards = reelCards(
      [
        reel(1, '2026-12-15T11:40:00Z'),
        reel(2, '2026-12-15T11:41:00Z'),
        reel(3, '2026-12-10T12:00:00Z'),
        reel(4, '2026-10-08T12:00:00Z'),
      ],
      now,
    )
    expect(cards.map((c) => c.isNew)).toEqual([true, true, false, false])
  })

  it('stops marking a batch after 30 days', () => {
    const cards = reelCards([reel(1, '2026-11-01T12:00:00Z')], now)
    expect(cards[0].isNew).toBe(false)
  })

  it('shows the reels before the full wedding films', () => {
    const { container } = render(
      React.createElement(Moments, {
        reels: [
          {
            id: 1,
            title: 'Wedding film',
            category: 'wedding',
            categoryLabel: 'Wedding',
            mediaSource: 'youtube',
            youtubeUrl: 'https://youtu.be/TzoFugiu4Go',
            orientation: 'landscape',
          },
          {
            id: 2,
            title: 'Haldi carnival',
            category: 'haldi',
            categoryLabel: 'Haldi',
            video: '/media/reel.mp4',
            isNew: true,
          },
        ],
      }),
    )
    const groups = [...container.querySelectorAll('.reels, .wedding-films')].map((e) => e.className)
    expect(groups).toEqual(['reels', 'wedding-films'])
    expect(container.querySelector('.reel.is-new .reel__new')?.textContent).toBe('New')
  })
})
