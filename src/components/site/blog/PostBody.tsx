import React from 'react'
import { RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'

import { reelCategories } from '@/collections/Reels'
import { SiteImage } from '@/components/site/SiteImage'
import { WhatsAppIcon } from '@/components/site/WhatsAppButton'
import { asMedia, mediaUrl } from '@/lib/media'
import type { Post, Reel, Testimonial } from '@/payload-types'
import { PostClip } from './PostClip'
import { PostReel } from './PostReel'

type Block = Post['body'][number]

const categoryLabel = Object.fromEntries(reelCategories.map((c) => [c.value, c.label]))

/** Heading text as an anchor, so the table of contents can link to each section. */
export function headingId(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

type TextNode = { text?: string; children?: TextNode[] }
const nodeText = (node: TextNode): string =>
  node.text ?? (node.children || []).map(nodeText).join('')

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  heading: ({ node, nodesToJSX }) => {
    const children = nodesToJSX({ nodes: node.children })
    const Tag = node.tag === 'h3' || node.tag === 'h4' ? node.tag : 'h2'
    return <Tag id={headingId(nodeText(node as TextNode))}>{children}</Tag>
  },
})

/** The sections of a post, for the table of contents. */
export function postSections(body: Post['body']) {
  return body.flatMap((block) => {
    if (block.blockType !== 'prose') return []
    const root = block.content?.root as TextNode | undefined
    return (root?.children || [])
      .filter((node) => (node as { type?: string; tag?: string }).tag === 'h2')
      .map((node) => {
        const text = nodeText(node).replace(/^\d+\.\s*/, '')
        return { id: headingId(nodeText(node)), text }
      })
  })
}

const reelOf = (value: number | Reel) => (typeof value === 'object' ? value : null)
const reviewOf = (value: number | Testimonial) => (typeof value === 'object' ? value : null)

function PostBlock({
  block,
  whatsapp,
  bookingLabel,
}: {
  block: Block
  whatsapp?: string
  bookingLabel: string
}) {
  switch (block.blockType) {
    case 'prose':
      return (
        <div className="post-prose" data-reveal="copy">
          <RichText data={block.content} converters={converters} disableContainer />
        </div>
      )
    case 'reels': {
      const reels = (block.reels || []).map(reelOf).filter((reel): reel is Reel => Boolean(reel))
      if (!reels.length) return null
      const wide = reels.length === 1 && reels[0].orientation === 'landscape'
      return (
        <figure
          className={`post-reels post-reels--${reels.length}${wide ? ' post-reels--wide' : ''}`}
          data-reveal="card"
        >
          <div className="post-reels__row">
            {reels.map((reel) => (
              <PostReel
                key={reel.id}
                title={reel.title}
                category={categoryLabel[reel.category] ?? reel.category}
                location={reel.location}
                video={reel.mediaSource === 'youtube' ? undefined : mediaUrl(reel.video)}
                poster={mediaUrl(reel.poster, 'card')}
                youtubeUrl={reel.mediaSource === 'youtube' ? reel.youtubeUrl : undefined}
                landscape={reel.orientation === 'landscape'}
              />
            ))}
          </div>
          {block.caption && <figcaption className="post-caption">{block.caption}</figcaption>}
        </figure>
      )
    }
    case 'clips': {
      const clips = (block.clips || []).flatMap((clip) => {
        const reel = reelOf(clip.reel)
        const video = reel?.mediaSource === 'upload' ? mediaUrl(reel.video) : undefined
        return reel && video ? [{ ...clip, reel, video }] : []
      })
      if (!clips.length) return null
      return (
        <figure className={`post-clips post-clips--${clips.length}`} data-reveal="photo">
          <div className="post-clips__grid">
            {clips.map((clip, index) => (
              <PostClip
                key={clip.id || index}
                video={clip.video}
                start={clip.start}
                length={clip.length}
                label={clip.reel.location || clip.reel.title}
              />
            ))}
          </div>
          {block.caption && <figcaption className="post-caption">{block.caption}</figcaption>}
        </figure>
      )
    }
    case 'photos': {
      const images = (block.images || []).filter((image) => asMedia(image))
      if (!images.length) return null
      return (
        <figure className={`post-photos post-photos--${images.length}`} data-reveal="photo">
          <div className="post-photos__grid">
            {images.map((image, index) => (
              <SiteImage
                key={asMedia(image)?.id ?? index}
                media={image}
                alt=""
                sizes="(max-width: 760px) 92vw, 460px"
              />
            ))}
          </div>
          {block.caption && <figcaption className="post-caption">{block.caption}</figcaption>}
        </figure>
      )
    }
    case 'review': {
      const review = reviewOf(block.testimonial)
      if (!review) return null
      return (
        <blockquote className="post-review" data-reveal="quote">
          <span className="post-review__mark" aria-hidden="true">
            “
          </span>
          <p>{review.quote}</p>
          <footer>
            <strong>{review.name}</strong>
            {review.event && <span>{review.event}</span>}
          </footer>
        </blockquote>
      )
    }
    case 'pullQuote':
      return (
        <aside className="post-pull" data-reveal="quote">
          <p lang="hi-Latn">{block.text}</p>
          {block.note && <small>{block.note}</small>}
        </aside>
      )
    case 'tip':
      return (
        <aside className="post-tip" data-reveal="copy">
          <span className="post-tip__icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.9V17h5v-1.2c0-.8.4-1.5 1-1.9A6 6 0 0 0 12 3ZM10 20h4"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <div>
            <h3>{block.title}</h3>
            <p>{block.body}</p>
          </div>
        </aside>
      )
    case 'booking':
      return (
        <aside className="post-booking" data-reveal="card">
          <h2>{block.heading}</h2>
          {block.body && <p>{block.body}</p>}
          <div className="post-booking__actions">
            <a href="#contact" className="btn btn--gold">
              {bookingLabel}
            </a>
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noreferrer" className="btn btn--whatsapp">
                <WhatsAppIcon size={18} />
                Chat on WhatsApp
              </a>
            )}
          </div>
        </aside>
      )
    default:
      return null
  }
}

export function PostBody({
  body,
  whatsapp,
  bookingLabel,
}: {
  body: Post['body']
  whatsapp?: string
  bookingLabel: string
}) {
  return (
    <div className="post-body">
      {body.map((block, index) => (
        <PostBlock
          key={block.id || index}
          block={block}
          whatsapp={whatsapp}
          bookingLabel={bookingLabel}
        />
      ))}
    </div>
  )
}
