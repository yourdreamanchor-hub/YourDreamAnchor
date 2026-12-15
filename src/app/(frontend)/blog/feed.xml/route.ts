import { blogPath, postCategoryLabel } from '@/lib/blog'
import { getPosts, getSiteSettings } from '@/lib/data'
import { absolutePublicURL, canonicalURL } from '@/lib/seo'
import { mediaUrl } from '@/lib/media'

export const revalidate = 300

const escape = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** An RSS feed of the blog, so readers and search engines pick up new stories quickly. */
export async function GET() {
  const [settings, posts] = await Promise.all([getSiteSettings(), getPosts()])
  const items = posts
    .map((post) => {
      const url = canonicalURL(blogPath(post.slug))
      const image = absolutePublicURL(mediaUrl(post.cover, 'wide'))
      return `    <item>
      <title>${escape(post.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${escape(post.excerpt)}</description>
      <category>${escape(postCategoryLabel(post.category))}</category>
      <pubDate>${new Date(post.publishedAt).toUTCString()}</pubDate>${
        image ? `\n      <enclosure url="${escape(image)}" type="image/jpeg" length="0" />` : ''
      }
    </item>`
    })
    .join('\n')
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escape(`${settings.brandName} blog`)}</title>
    <link>${canonicalURL('/blog')}</link>
    <atom:link href="${canonicalURL('/blog/feed.xml')}" rel="self" type="application/rss+xml" />
    <description>Wedding ideas, games and hosting tips from ${escape(settings.anchorName)}.</description>
    <language>en-IN</language>${
      posts[0]
        ? `\n    <lastBuildDate>${new Date(posts[0].updatedAt).toUTCString()}</lastBuildDate>`
        : ''
    }
${items}
  </channel>
</rss>
`
  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  })
}
