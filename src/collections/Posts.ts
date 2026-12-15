import type { Block, CollectionConfig, TextFieldValidation } from 'payload'

import { loggedIn } from '../access'
import { imageField } from '../fields/media'
import { revalidateSite } from '../hooks/revalidateSite'
import { previewURL } from '../lib/site-origin'

export const postCategories = [
  { label: 'Haldi & Mehendi', value: 'haldi' },
  { label: 'Sangeet', value: 'sangeet' },
  { label: 'Wedding games', value: 'games' },
  { label: 'Destination weddings', value: 'destination' },
  { label: 'Planning tips', value: 'planning' },
]

export const blogPath = (slug?: string | null) => (slug ? `/blog/${slug}` : '/blog')

const validateSlug: TextFieldValidation = (value) =>
  !value || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
    ? true
    : 'Use lowercase words joined by hyphens, for example haldi-ideas-guests-remember.'

/* The story is built from blocks, so text, reels, photos and real reviews can be mixed freely. */
const blocks: Block[] = [
  {
    slug: 'prose',
    labels: { singular: 'Text', plural: 'Text' },
    fields: [{ name: 'content', type: 'richText', required: true }],
  },
  {
    slug: 'reels',
    labels: { singular: 'Event videos', plural: 'Event videos' },
    admin: { disableBlockName: true },
    fields: [
      {
        name: 'reels',
        type: 'relationship',
        relationTo: 'reels',
        hasMany: true,
        required: true,
        maxRows: 3,
        admin: {
          description:
            'One to three videos from the library. Uploaded reels play in the post; YouTube films open the player.',
        },
      },
      { name: 'caption', type: 'text' },
    ],
  },
  {
    slug: 'clips',
    labels: { singular: 'Video clips', plural: 'Video clips' },
    admin: { disableBlockName: true },
    fields: [
      {
        name: 'clips',
        type: 'array',
        required: true,
        minRows: 1,
        maxRows: 3,
        admin: {
          description:
            'A few seconds from an uploaded event video, playing silently on a loop like a living photo.',
        },
        fields: [
          {
            name: 'reel',
            label: 'Event video',
            type: 'relationship',
            relationTo: 'reels',
            required: true,
            filterOptions: { mediaSource: { equals: 'upload' } },
          },
          {
            type: 'row',
            fields: [
              {
                name: 'start',
                label: 'Start (seconds)',
                type: 'number',
                required: true,
                min: 0,
                defaultValue: 0,
              },
              {
                name: 'length',
                label: 'Length (seconds)',
                type: 'number',
                required: true,
                min: 2,
                max: 10,
                defaultValue: 4,
              },
            ],
          },
        ],
      },
      { name: 'caption', type: 'text' },
    ],
  },
  {
    slug: 'photos',
    labels: { singular: 'Photos', plural: 'Photos' },
    admin: { disableBlockName: true },
    fields: [
      {
        name: 'images',
        type: 'upload',
        relationTo: 'media',
        hasMany: true,
        required: true,
        maxRows: 4,
        filterOptions: { mimeType: { contains: 'image' } },
      },
      { name: 'caption', type: 'text' },
    ],
  },
  {
    slug: 'review',
    labels: { singular: 'Review', plural: 'Reviews' },
    admin: { disableBlockName: true },
    fields: [
      {
        name: 'testimonial',
        type: 'relationship',
        relationTo: 'testimonials',
        required: true,
        admin: { description: 'A real review or comment from the library, shown word for word.' },
      },
    ],
  },
  {
    slug: 'pullQuote',
    labels: { singular: 'Pull quote', plural: 'Pull quotes' },
    admin: { disableBlockName: true },
    fields: [
      {
        name: 'text',
        type: 'textarea',
        required: true,
        admin: { description: 'A short line in large type. Hinglish is welcome.' },
      },
      {
        name: 'note',
        type: 'text',
        admin: { description: 'Optional small line underneath, such as a translation.' },
      },
    ],
  },
  {
    slug: 'tip',
    labels: { singular: 'Akshay’s tip', plural: 'Akshay’s tips' },
    admin: { disableBlockName: true },
    fields: [
      { name: 'title', type: 'text', required: true, defaultValue: 'Akshay’s tip' },
      { name: 'body', type: 'textarea', required: true },
    ],
  },
  {
    slug: 'booking',
    labels: { singular: 'Booking prompt', plural: 'Booking prompts' },
    admin: { disableBlockName: true },
    fields: [
      { name: 'heading', type: 'text', required: true },
      { name: 'body', type: 'textarea' },
    ],
  },
]

export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: { singular: 'Blog post', plural: 'Blog posts' },
  admin: {
    group: 'Website',
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'published', 'publishedAt'],
    listSearchableFields: ['title', 'excerpt'],
    description:
      'Stories for the blog. Build each post from text, event videos, photos, real reviews and tips. Turn on Show on website to publish.',
    livePreview: {
      url: ({ data, req }) => new URL(blogPath(data.slug), previewURL(req.url)).href,
    },
  },
  defaultSort: '-publishedAt',
  access: {
    read: ({ req }) => (req.user ? true : { published: { equals: true } }),
    create: loggedIn,
    update: loggedIn,
    delete: loggedIn,
  },
  hooks: { afterChange: [revalidateSite], afterDelete: [revalidateSite] },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      validate: validateSlug,
      admin: {
        position: 'sidebar',
        description: 'The web address: yourdreamanchor.com/blog/your-slug',
      },
    },
    {
      name: 'published',
      label: 'Show on website',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar' },
    },
    {
      name: 'publishedAt',
      label: 'Publish date',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayOnly' } },
    },
    {
      name: 'category',
      type: 'select',
      options: postCategories,
      required: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'excerpt',
      type: 'textarea',
      required: true,
      admin: {
        description: 'One or two sentences for the blog list, search results and shared links.',
      },
    },
    imageField({
      name: 'cover',
      label: 'Cover photo',
      required: true,
      admin: { description: 'Shown on the blog list and when the post is shared.' },
    }),
    {
      name: 'coverReel',
      label: 'Cover video',
      type: 'relationship',
      relationTo: 'reels',
      filterOptions: { mediaSource: { equals: 'upload' } },
      admin: {
        description: 'Optional. An uploaded reel that plays silently behind the post’s title.',
      },
    },
    { name: 'body', type: 'blocks', blocks, required: true, minRows: 1 },
    {
      type: 'collapsible',
      label: 'Search engines',
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'metaTitle',
          type: 'text',
          admin: { description: 'Leave empty to use the post title.' },
        },
        {
          name: 'metaDescription',
          type: 'textarea',
          admin: { description: 'Leave empty to use the excerpt.' },
        },
      ],
    },
  ],
}
