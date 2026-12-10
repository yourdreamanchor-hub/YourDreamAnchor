import React from 'react'
import type { Media } from '@/payload-types'
import { asMedia, responsiveImage } from '@/lib/media'

export function SiteImage({
  media,
  alt,
  sizes,
  priority = false,
  className,
  decorative = false,
}: {
  media: Media | number | null | undefined
  alt: string
  sizes: string
  priority?: boolean
  className?: string
  /** A duplicate view of a picture already described nearby: hidden from screen readers. */
  decorative?: boolean
}) {
  const image = responsiveImage(media)
  if (!image) return null
  return (
    <img
      {...image}
      alt={decorative ? '' : asMedia(media)?.alt || alt}
      sizes={sizes}
      className={className}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
    />
  )
}
