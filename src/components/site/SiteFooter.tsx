import React from 'react'
import Link from 'next/link'
import type { SiteSetting } from '@/payload-types'
import { mediaUrl } from '@/lib/media'
import { selectedLogo } from '@/lib/site-content'
import { whatsappUrl } from '@/lib/whatsapp'
import { BrandMark } from './BrandMark'

export function SiteFooter({
  settings,
  bookingHref = '#contact',
}: {
  settings: SiteSetting
  bookingHref?: string
}) {
  const whatsapp = whatsappUrl(settings.whatsapp, settings.whatsappMessage)
  const floatingAction = Boolean(whatsapp && settings.showWhatsAppButton !== false)
  return (
    <footer className={`footer${floatingAction ? ' footer--with-whatsapp' : ''}`}>
      <div className="container footer__inner">
        <div>
          <p className="footer__brand">
            <BrandMark
              src={selectedLogo(settings, mediaUrl(settings.logo))}
              className="footer__logo"
            />
            {settings.brandName}
          </p>
          <p className="muted">
            {settings.anchorName} · {settings.role}
          </p>
        </div>
        <div className="footer__links">
          {settings.instagram && (
            <a href={settings.instagram} target="_blank" rel="noreferrer">
              Instagram {settings.instagramHandle}
            </a>
          )}
          {settings.youtube && (
            <a href={settings.youtube} target="_blank" rel="noreferrer">
              YouTube
            </a>
          )}
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          )}
          <a href={bookingHref}>{settings.bookingLabel || 'Book a date'}</a>
          <Link href="/blog">Blog</Link>
          <Link href="/privacy">Privacy</Link>
        </div>
        <p className="footer__tagline">
          Your destination. <em>My vibe.</em>
        </p>
        <p className="footer__copy muted">
          © {new Date().getFullYear()} {settings.brandName}.{' '}
          {settings.footerNote ?? 'All celebrations reserved.'}
        </p>
      </div>
    </footer>
  )
}
