import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'

import { eventTypes } from '@/collections/Inquiries'
import { BgVideo } from '@/components/site/BgVideo'
import { InquiryForm } from '@/components/site/InquiryForm'
import { Nav } from '@/components/site/Nav'
import { Reveal } from '@/components/site/Reveal'
import { SiteFooter } from '@/components/site/SiteFooter'
import { SiteImage } from '@/components/site/SiteImage'
import { WhatsAppFloat, WhatsAppIcon } from '@/components/site/WhatsAppButton'
import { PostBody, postSections } from '@/components/site/blog/PostBody'
import { PostCard } from '@/components/site/blog/PostCard'
import { ReadingProgress } from '@/components/site/blog/ReadingProgress'
import {
  blogPath,
  postCategoryLabel,
  postDate,
  postVideos,
  readingMinutes,
  wordCount,
} from '@/lib/blog'
import { getCityPages, getPost, getPosts, getSiteData } from '@/lib/data'
import { mediaUrl } from '@/lib/media'
import { articleGraph, latestModified, pageMetadata, serializeJsonLd } from '@/lib/seo'
import { selectedLogo } from '@/lib/site-content'
import { whatsappDigits, whatsappUrl } from '@/lib/whatsapp'
import type { Reel } from '@/payload-types'

type Props = { params: Promise<{ slug: string }> }
export const revalidate = 60
export const dynamic = 'force-static'

export async function generateStaticParams() {
  return (await getPosts()).map((post) => ({ slug: post.slug }))
}

async function postData(params: Props['params']) {
  const post = await getPost((await params).slug)
  if (!post) notFound()
  return post
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await postData(params)
  const { settings } = await getSiteData()
  return pageMetadata(settings, {
    path: blogPath(post.slug),
    title: post.metaTitle || `${post.title} | ${settings.brandName}`,
    description: post.metaDescription || post.excerpt,
    image: post.cover,
    article: {
      published: post.publishedAt,
      modified: post.updatedAt,
      section: postCategoryLabel(post.category),
    },
  })
}

export default async function PostPage({ params }: Props) {
  const post = await postData(params)
  const [{ home, settings }, pages, posts] = await Promise.all([
    getSiteData(),
    getCityPages(),
    getPosts(),
  ])
  const whatsapp = whatsappUrl(settings.whatsapp, settings.whatsappMessage)
  const bookingLabel = settings.bookingLabel || 'Book a date'
  const sections = postSections(post.body)
  const minutes = readingMinutes(post.body)
  const coverReel = typeof post.coverReel === 'object' ? (post.coverReel as Reel | null) : null
  const coverVideo = coverReel?.mediaSource === 'upload' ? mediaUrl(coverReel.video) : undefined
  const related = [
    ...posts.filter((p) => p.slug !== post.slug && p.category === post.category),
    ...posts.filter((p) => p.slug !== post.slug && p.category !== post.category),
  ].slice(0, 3)
  const portrait = home.about?.portrait
  const firstName = settings.anchorName.split(' ')[0]
  const graph = articleGraph(settings, {
    path: blogPath(post.slug),
    title: post.title,
    description: post.metaDescription || post.excerpt,
    image: post.cover,
    published: post.publishedAt,
    modified: latestModified(post.updatedAt, post.publishedAt) || post.updatedAt,
    section: postCategoryLabel(post.category),
    words: wordCount(post.body),
    videos: postVideos(post),
  })

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(graph) }}
      />
      <Nav
        brand={settings.brandName}
        instagram={settings.instagram}
        logo={selectedLogo(settings, mediaUrl(settings.logo))}
        links={[
          { href: '/', label: 'Home' },
          { href: '/blog', label: 'Blog' },
          { href: '/#moments', label: 'Moments' },
          { href: '#contact', label: 'Bookings' },
        ]}
        bookingLabel={bookingLabel}
        transitionLogo={settings.headerLogoTransition !== false}
        homeHref="/"
      />
      <ReadingProgress target=".post-article" />
      <main id="top" className="post-page">
        <header className={`post-hero${coverVideo ? ' post-hero--reel' : ''}`}>
          <div className="post-hero__backdrop" aria-hidden="true">
            <SiteImage media={post.cover} alt="" sizes="100vw" priority />
          </div>
          <div className="container post-hero__inner">
            <div className="post-hero__copy">
              <nav className="city-breadcrumb post-hero__crumbs" aria-label="Breadcrumb">
                <Link href="/">{settings.brandName}</Link>
                <span aria-hidden="true">/</span>
                <Link href="/blog">Blog</Link>
              </nav>
              <p className="post-hero__category">{postCategoryLabel(post.category)}</p>
              <h1 className="post-hero__title">{post.title}</h1>
              <p className="post-hero__excerpt">{post.excerpt}</p>
              <p className="post-hero__byline">
                <span>By {settings.anchorName}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={post.publishedAt}>{postDate(post.publishedAt)}</time>
                <span aria-hidden="true">·</span>
                <span>{minutes} min read</span>
              </p>
            </div>
            {coverVideo && (
              <div className="post-hero__reel" aria-hidden="true">
                <BgVideo
                  src={coverVideo}
                  poster={mediaUrl(coverReel?.poster, 'card')}
                  className="post-hero__video"
                />
              </div>
            )}
          </div>
        </header>

        <div className="container post-layout">
          {sections.length > 2 && (
            <nav className="post-toc" aria-label="In this story">
              <p>In this story</p>
              <ol>
                {sections.map((section) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`}>{section.text}</a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <article className="post-article">
            <PostBody
              body={post.body}
              whatsapp={whatsapp ?? undefined}
              bookingLabel={bookingLabel}
            />
            <aside className="post-author" data-reveal="card">
              {portrait && (
                <SiteImage
                  media={portrait}
                  alt={settings.anchorName}
                  sizes="96px"
                  className="post-author__photo"
                />
              )}
              <div>
                <p className="eyebrow">Written by</p>
                <h2>{settings.anchorName}</h2>
                <p>
                  {settings.role ? `${settings.role}. ` : ''}Over ten years behind the mic, hosting
                  haldis, sangeets, weddings and receptions across India.
                </p>
                <p className="post-author__links">
                  <Link href="/#about" className="link">
                    More about {firstName}
                  </Link>
                  {settings.instagram && (
                    <a href={settings.instagram} target="_blank" rel="noreferrer" className="link">
                      Instagram
                    </a>
                  )}
                </p>
              </div>
            </aside>
          </article>
        </div>

        {related.length > 0 && (
          <section className="section post-related" aria-labelledby="related-title">
            <div className="container">
              <div className="post-related__head">
                <h2 id="related-title" className="h2">
                  More <em>stories</em>
                </h2>
                <Link href="/blog" className="link">
                  All stories
                </Link>
              </div>
              <div className="post-cards" data-reveal-group>
                {related.map((item) => (
                  <PostCard key={item.id} post={item} />
                ))}
              </div>
            </div>
          </section>
        )}

        <section id="contact" className="section contact">
          <div className="container contact__grid">
            <div className="contact__copy">
              <h2 className="h2">
                Is your date still <em>open?</em>
              </h2>
              <p className="lead">
                {home.contact?.body ||
                  'Tell us about your celebration. We usually reply within a day with availability and a plan.'}
              </p>
              <ul className="contact__direct">
                {whatsapp && (
                  <li>
                    <a
                      href={whatsapp}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn--whatsapp"
                    >
                      <WhatsAppIcon size={20} />
                      Chat on WhatsApp
                    </a>
                  </li>
                )}
                {settings.phone && (
                  <li>
                    <a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="link">
                      {settings.phone}
                    </a>
                  </li>
                )}
              </ul>
            </div>
            <div className="contact__card">
              <InquiryForm
                eventTypes={eventTypes}
                successMessage={
                  home.contact?.successMessage || 'Thank you! We’ll be in touch soon.'
                }
                whatsappNumber={whatsappDigits(settings.whatsapp)}
                anchorFirstName={firstName}
              />
            </div>
          </div>
        </section>
      </main>
      <Reveal enabled={settings.scrollAnimations !== false} />
      {whatsapp && settings.showWhatsAppButton !== false && (
        <WhatsAppFloat href={whatsapp} name={firstName} />
      )}
      <SiteFooter settings={settings} cityPages={pages} />
    </>
  )
}
