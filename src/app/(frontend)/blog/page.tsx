import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'

import { Nav } from '@/components/site/Nav'
import { Reveal } from '@/components/site/Reveal'
import { SiteFooter } from '@/components/site/SiteFooter'
import { WhatsAppFloat } from '@/components/site/WhatsAppButton'
import { PostCard } from '@/components/site/blog/PostCard'
import { blogPath } from '@/lib/blog'
import { getCityPages, getPosts, getSiteData } from '@/lib/data'
import { mediaUrl } from '@/lib/media'
import { blogGraph, pageMetadata, serializeJsonLd } from '@/lib/seo'
import { selectedLogo } from '@/lib/site-content'
import { whatsappUrl } from '@/lib/whatsapp'

export const revalidate = 60
export const dynamic = 'force-static'

const title = 'Wedding Ideas, Games & Hosting Tips | Your Dream Anchor Blog'
const description =
  'Haldi ideas, sangeet tips, wedding games and destination wedding notes from real celebrations hosted by wedding anchor Akshay R Takalkar.'

export async function generateMetadata(): Promise<Metadata> {
  const [{ settings }, posts] = await Promise.all([getSiteData(), getPosts()])
  return pageMetadata(settings, { path: '/blog', title, description, image: posts[0]?.cover })
}

export default async function BlogPage() {
  const [{ settings }, pages, posts] = await Promise.all([
    getSiteData(),
    getCityPages(),
    getPosts(),
  ])
  const whatsapp = whatsappUrl(settings.whatsapp, settings.whatsappMessage)
  const [featured, ...rest] = posts
  const graph = blogGraph(
    settings,
    posts.map((post) => ({
      title: post.title,
      path: blogPath(post.slug),
      published: post.publishedAt,
    })),
  )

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
          { href: '/#moments', label: 'Moments' },
          { href: '/#games', label: 'Games' },
          { href: '/#contact', label: 'Bookings' },
        ]}
        bookingLabel={settings.bookingLabel || 'Book a date'}
        transitionLogo={settings.headerLogoTransition !== false}
        homeHref="/"
        bookingHref="/#contact"
      />
      <main id="top" className="blog-page">
        <section className="container blog-opening">
          <nav className="city-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">{settings.brandName}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Blog</span>
          </nav>
          <p className="eyebrow">The blog</p>
          <h1 className="h2 blog-opening__title">
            Stories from <em>behind the mic.</em>
          </h1>
          <p className="lead">
            Real haldis, sangeets, games and destination weddings, with the ideas you can borrow for
            your own celebration. Thoda gyaan, thodi masti.
          </p>
        </section>

        <section className="container blog-list" aria-label="Stories">
          {featured ? (
            <>
              <PostCard post={featured} featured />
              {rest.length > 0 && (
                <div className="post-cards" data-reveal-group>
                  {rest.map((post) => (
                    <PostCard key={post.id} post={post} />
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="lead">New stories are on the way. Check back soon.</p>
          )}
        </section>

        <section className="container blog-cta" data-reveal="card">
          <h2 className="h2">
            Planning a <em>celebration?</em>
          </h2>
          <p className="lead">
            Tell {settings.anchorName.split(' ')[0]} your date, venue and functions, and get a reply
            within a day.
          </p>
          <Link href="/#contact" className="btn btn--gold">
            {settings.bookingLabel || 'Book a date'}
          </Link>
        </section>
      </main>
      <Reveal enabled={settings.scrollAnimations !== false} />
      {whatsapp && settings.showWhatsAppButton !== false && (
        <WhatsAppFloat href={whatsapp} name={settings.anchorName.split(' ')[0]} />
      )}
      <SiteFooter settings={settings} cityPages={pages} bookingHref="/#contact" />
    </>
  )
}
