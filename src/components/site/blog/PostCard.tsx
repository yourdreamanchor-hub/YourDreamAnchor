import Link from 'next/link'
import React from 'react'

import { SiteImage } from '@/components/site/SiteImage'
import { blogPath, postCategoryLabel, postDate } from '@/lib/blog'
import type { Post } from '@/payload-types'

type CardPost = Pick<
  Post,
  'id' | 'title' | 'slug' | 'category' | 'excerpt' | 'cover' | 'publishedAt'
>

/** A story on the blog list: the whole card is the link. */
export function PostCard({
  post,
  featured = false,
  compact = false,
}: {
  post: CardPost
  featured?: boolean
  compact?: boolean
}) {
  return (
    <article
      className={`post-card post-card--${post.category}${featured ? ' post-card--featured' : ''}${compact ? ' post-card--compact' : ''}`}
      data-reveal="card"
    >
      <div className="post-card__photo">
        <SiteImage
          media={post.cover}
          alt=""
          sizes={featured ? '(max-width: 900px) 92vw, 760px' : '(max-width: 760px) 92vw, 400px'}
        />
      </div>
      <div className="post-card__copy">
        <p className="post-card__meta">
          <span className="post-card__tag">{postCategoryLabel(post.category)}</span>
          <time dateTime={post.publishedAt}>{postDate(post.publishedAt)}</time>
        </p>
        <h3>
          <Link href={blogPath(post.slug)} className="post-card__link">
            {post.title}
          </Link>
        </h3>
        {!compact && <p className="post-card__excerpt">{post.excerpt}</p>}
        <span className="post-card__more" aria-hidden="true">
          Read the story →
        </span>
      </div>
    </article>
  )
}
