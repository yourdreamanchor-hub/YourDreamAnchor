/**
 * Rebuild the curated hero films and full-length event reels from the locally held originals.
 *
 * Originals live in media-import/originals (git-ignored). iPhone HDR (HLG) footage is tone-mapped
 * to SDR with VideoToolbox, so this script needs macOS. Hero films are 30 fps loops with
 * loudness-normalised audio (they start muted on the site); the reels keep their original audio and are written to media-import/reels for upload through the CMS.
 *
 *   node scripts/build-hero-films.mjs --hero --only=sangeet,sufi       # named hero films only
 *   node scripts/build-hero-films.mjs --phone                          # light phone copies of them
 *   node scripts/build-hero-films.mjs --reels                          # every reel whose original is here
 *   node scripts/build-hero-films.mjs --reels --only=reel-goan-haldi   # named reels only
 */
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const original = (name, ext = 'MP4') => path.join(root, `media-import/originals/${name}.${ext}`)

// Crops are [width, height, x, y] in source pixels. They keep clear of the burned-in titles at
// the top and the #YourDreamAnchor watermark at the bottom of each reel.
const clips = [
  {
    // v3 (December 2026): Yash & Sakshi's sunset haldi by the sea at Holiday Inn Resort, Goa,
    // shot in 4K; replaces the 1080 × 608 beach-reel cut. The haldi under the pastel arches.
    name: 'haldi',
    version: 'v3',
    source: 'IMG_5961',
    hdr: true,
    start: 41,
    duration: 10,
    desktopCrop: [2160, 1215, 0, 1050],
    desktopSize: [1920, 1080],
    mobileCrop: [2160, 2640, 0, 860],
    mobileSize: [1080, 1320],
  },
  {
    name: 'mehendi',
    source: 'IMG_3811',
    hdr: true,
    start: 11,
    duration: 12,
    desktopCrop: [1080, 608, 0, 360],
    mobileCrop: [1080, 1660, 0, 20],
  },
  {
    // v3 (December 2026): Sanket & Krisha's sangeet at MG Magnus, replacing the beach-reel cut.
    name: 'sangeet',
    version: 'v3',
    source: 'IMG_5779',
    hdr: true,
    start: 33,
    duration: 10,
    desktopCrop: [2160, 1215, 0, 1050],
    desktopSize: [1920, 1080],
    mobileCrop: [2160, 2640, 0, 800],
    mobileSize: [1080, 1320],
  },
  {
    // Anuj & Anukriti's Sufi night. The "Ishq Sufiyana" title stays on screen for the whole reel,
    // so both crops start below it.
    name: 'sufi',
    version: 'v1',
    source: 'IMG_5773',
    hdr: true,
    start: 25,
    duration: 10,
    desktopCrop: [2160, 1215, 0, 1060],
    desktopSize: [1920, 1080],
    mobileCrop: [2100, 2567, 30, 990],
    mobileSize: [1080, 1320],
  },
  {
    // Prasheel & Vinit's haldi carnival at Malligi Resort, Hampi (4K, 60 fps): the confetti dance
    // floor under the striped drapes.
    name: 'carnival',
    version: 'v1',
    source: 'IMG_5970',
    hdr: true,
    // Shorter than the others: the reel cuts to a split-screen grid at 28 s.
    start: 20.6,
    duration: 7.2,
    desktopCrop: [2160, 1215, 0, 1650],
    desktopSize: [1920, 1080],
    mobileCrop: [2160, 2640, 0, 860],
    mobileSize: [1080, 1320],
  },
  {
    // Vasudha & Ojas's sunflower haldi at Botanix Nature Resort, Sohna (4K). The title stays on
    // screen for the whole reel, so both crops start below it.
    name: 'sunflower',
    version: 'v1',
    source: 'IMG_5923',
    hdr: true,
    start: 20,
    duration: 10,
    desktopCrop: [2160, 1215, 0, 1050],
    desktopSize: [1920, 1080],
    mobileCrop: [2160, 2640, 0, 860],
    mobileSize: [1080, 1320],
  },
  {
    name: 'games',
    source: 'IMG_3649',
    hdr: false,
    start: 7,
    duration: 12,
    desktopCrop: [2160, 1215, 0, 1040],
    desktopSize: [1920, 1080],
    mobileCrop: [2160, 2640, 0, 800],
    mobileSize: [1080, 1320],
  },
]

const reels = [
  { name: 'reel-beach-haldi-sangeet', source: 'IMG_3836', hdr: true, posterAt: 19 },
  { name: 'reel-mehendi-celebration', source: 'IMG_3811', hdr: true, posterAt: 13 },
  { name: 'reel-ishq-wala-love', source: 'IMG_3649', hdr: false, posterAt: 17 },
  { name: 'reel-iit-madras-haldi', source: 'IMG_3828', hdr: true, posterAt: 12 },
  // December 2026. The 720p files are Instagram exports: they keep their size rather than being
  // upscaled, and the ones already in web-ready H.264 are copied as they are (`copy`), since
  // re-encoding them only made them larger and softer.
  { name: 'reel-sanket-krisha-sangeet', source: 'IMG_5779', hdr: true, posterAt: 7 },
  { name: 'reel-ishq-sufiyana', source: 'IMG_5773', hdr: true, posterAt: 23 },
  {
    name: 'reel-sagai-chunni',
    source: 'IMG_5742',
    ext: 'MOV',
    hdr: true,
    size: [720, 1280],
    posterAt: 28,
  },
  { name: 'reel-number-rush', source: 'IMG_5734', hdr: false, posterAt: 7 },
  {
    name: 'reel-goa-sangeet',
    source: 'IMG_5776',
    hdr: false,
    size: [720, 1280],
    copy: true,
    posterAt: 12,
  },
  {
    name: 'reel-carnival-haldi',
    source: 'IMG_5777',
    hdr: false,
    size: [720, 1280],
    copy: true,
    posterAt: 10,
  },
  {
    name: 'reel-goan-haldi',
    source: 'IMG_5778',
    hdr: false,
    size: [720, 1280],
    copy: true,
    posterAt: 13,
  },
  // December 2026, second batch: three 4K haldis.
  { name: 'reel-goa-sunset-haldi', source: 'IMG_5961', hdr: true, posterAt: 44 },
  { name: 'reel-hampi-haldi-carnival', source: 'IMG_5970', hdr: true, posterAt: 13 },
  { name: 'reel-sohna-sunflower-haldi', source: 'IMG_5923', hdr: true, posterAt: 27 },
  // The two game reels, downloaded again from Instagram at 1080p with their sound (the earlier
  // copies were 540p). Originals: media-import/originals/<shortcode>.mkv
  {
    name: 'reel-guess-the-bollywood-movie',
    source: 'DCy1D-3o_Kf',
    ext: 'mkv',
    hdr: false,
    // Long reels stream better a little lighter; 3 Mbps still looks clean at 1080p.
    maxrate: '3M',
    posterAt: 20,
  },
  {
    name: 'reel-fastest-finger-first',
    source: 'C7ZxSazKZmH',
    ext: 'mkv',
    hdr: false,
    maxrate: '3M',
    posterAt: 12,
  },
]

const version = 'v2'
const heroOutput = path.join(root, 'public/media')
const reelOutput = path.join(root, 'media-import/reels')
const onlyHero = process.argv.includes('--hero')
const onlyReels = process.argv.includes('--reels')
const only = process.argv
  .find((arg) => arg.startsWith('--only='))
  ?.slice(7)
  .split(',')

const run = (args) =>
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], { stdio: 'pipe' })

/** Decode on the GPU and tone-map HLG to BT.709 SDR; software filters follow. */
const decode = (hdr) =>
  hdr ? ['-hwaccel', 'videotoolbox', '-hwaccel_output_format', 'videotoolbox_vld'] : []
const toneMap = (hdr) =>
  hdr
    ? 'scale_vt=color_matrix=bt709:color_primaries=bt709:color_transfer=bt709,hwdownload,format=p010le,'
    : ''
const sdrTags = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709']
const h264 = (crf, maxrate) => [
  '-c:v',
  'libx264',
  '-preset',
  'slow',
  '-profile:v',
  'high',
  '-crf',
  String(crf),
  '-maxrate',
  maxrate,
  '-bufsize',
  `${parseFloat(maxrate) * 2}M`,
  '-g',
  '60',
  '-pix_fmt',
  'yuv420p',
  ...sdrTags,
  '-movflags',
  '+faststart',
]
const loudness = 'I=-16:TP=-1.5:LRA=11'
/** First loudnorm pass: measure the clip so the second pass can normalise it exactly. */
const measure = (input, start, duration) => {
  const { stderr } = spawnSync('ffmpeg', [
    '-hide_banner',
    '-ss',
    String(start),
    '-t',
    String(duration),
    '-i',
    input,
    '-vn',
    '-af',
    `loudnorm=${loudness}:print_format=json`,
    '-f',
    'null',
    '-',
  ])
  const m = JSON.parse(stderr.toString().match(/\{[^{}]*"input_i"[^{}]*\}/)[0])
  return `measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`
}
const poster = (video, at, file) =>
  run(['-ss', String(at), '-i', video, '-frames:v', '1', '-q:v', '3', '-y', file])
const megabytes = (file) => (fs.statSync(file).size / 1e6).toFixed(1)
const exports = []

// --phone: lighter phone copies of the hero films, made from the current phone exports. Phones
// show the hero behind a dark veil and text, where 720 px wide at 1.5 Mbps looks the same as
// 1080 px at 5 Mbps but loads in a third of the time on mobile data.
if (process.argv.includes('--phone')) {
  const phoneFilms = [
    ['mehendi', 'v2'],
    ['sangeet', 'v3'],
    ['games', 'v2'],
    ['haldi', 'v3', 'v2'],
    ['sufi', 'v1'],
    ['carnival', 'v1'],
    ['sunflower', 'v1'],
  ]
  for (const [name, from, to = 'v1'] of phoneFilms) {
    if (only && !only.includes(name)) continue
    const input = path.join(heroOutput, `hero-${name}-mobile-${from}.mp4`)
    const video = path.join(heroOutput, `hero-${name}-phone-${to}.mp4`)
    run([
      '-i',
      input,
      '-vf',
      'scale=720:-2:flags=lanczos,setsar=1',
      ...h264(26, '1.5M'),
      '-c:a',
      'aac',
      '-b:a',
      '96k',
      '-y',
      video,
    ])
    run([
      '-ss',
      '0.1',
      '-i',
      video,
      '-frames:v',
      '1',
      '-q:v',
      '4',
      '-y',
      video.replace(/\.mp4$/, '-poster.jpg'),
    ])
    console.log(`hero-${name}-phone-${to}: 720 wide, ${megabytes(video)} MB`)
  }
  process.exit(0)
}

if (!onlyReels) {
  fs.mkdirSync(heroOutput, { recursive: true })
  for (const clip of clips) {
    if (only && !only.includes(clip.name)) continue
    const input = original(clip.source)
    if (!fs.existsSync(input)) throw new Error(`Original footage is missing: ${input}`)
    const measured = measure(input, clip.start, clip.duration)
    for (const device of ['desktop', 'mobile']) {
      const crop = device === 'desktop' ? clip.desktopCrop : clip.mobileCrop
      const dimensions =
        (device === 'desktop' ? clip.desktopSize : clip.mobileSize) ?? crop.slice(0, 2)
      const filename = `hero-${clip.name}-${device}-${clip.version ?? version}`
      const filter = `${toneMap(clip.hdr)}format=yuv420p,crop=${crop.join(':')},scale=${dimensions.join(':')}:flags=lanczos,fps=30,setsar=1`
      const video = path.join(heroOutput, `${filename}.mp4`)
      run([
        ...decode(clip.hdr),
        '-ss',
        String(clip.start),
        '-t',
        String(clip.duration),
        '-i',
        input,
        '-vf',
        filter,
        // Even loudness across films, with fades so rotations never click or jump in volume.
        '-af',
        `loudnorm=${loudness}:${measured},aresample=48000,afade=t=in:d=0.4,afade=t=out:st=${clip.duration - 1.5}:d=1.5`,
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-ac',
        '2',
        ...h264(device === 'desktop' ? 20 : 22, device === 'desktop' ? '5M' : '4.5M'),
        '-y',
        video,
      ])
      poster(video, 0.1, path.join(heroOutput, `${filename}-poster.jpg`))
      exports.push({
        name: clip.name,
        source: `media-import/originals/${clip.source}.MP4`,
        start: clip.start,
        duration: clip.duration,
        device,
        crop,
        dimensions,
        video: `public/media/${filename}.mp4`,
        poster: `public/media/${filename}-poster.jpg`,
        bytes: fs.statSync(video).size,
      })
      console.log(`${filename}: ${dimensions.join(' × ')}, ${megabytes(video)} MB`)
    }
  }

  // With --only, keep the record of the films that were not rebuilt.
  const record = path.join(root, 'design/hero-films.json')
  const rebuilt = new Set(exports.map((entry) => entry.name))
  const kept =
    only && fs.existsSync(record)
      ? JSON.parse(fs.readFileSync(record, 'utf8')).exports.filter(
          (entry) => !rebuilt.has(entry.name) && clips.some((clip) => clip.name === entry.name),
        )
      : []
  fs.mkdirSync(path.join(root, 'design'), { recursive: true })
  fs.writeFileSync(
    record,
    JSON.stringify(
      {
        encoding:
          'H.264 High, CRF 20 desktop / 22 phone, capped at 5 / 4.5 Mbps, 30 fps, AAC 128 kbps audio at -16 LUFS with fades, fast start',
        note: 'HDR (HLG) iPhone originals are tone-mapped to BT.709 SDR. Crops avoid burned-in titles and the watermark; nothing is upscaled, and the 4K films are downscaled.',
        exports: [...kept, ...exports].sort(
          (a, b) =>
            clips.findIndex((clip) => clip.name === a.name) -
            clips.findIndex((clip) => clip.name === b.name),
        ),
      },
      null,
      2,
    ) + '\n',
  )
}

if (!onlyHero) {
  fs.mkdirSync(reelOutput, { recursive: true })
  for (const reel of reels) {
    if (only && !only.includes(reel.name)) continue
    const input = original(reel.source, reel.ext)
    if (!fs.existsSync(input)) {
      console.log(`${reel.name}: skipped, original not on this machine (${input})`)
      continue
    }
    const video = path.join(reelOutput, `${reel.name}.mp4`)
    const [width, height] = reel.size ?? [1080, 1920]
    run(
      reel.copy
        ? ['-i', input, '-c', 'copy', '-movflags', '+faststart', '-y', video]
        : [
            ...decode(reel.hdr),
            '-i',
            input,
            '-vf',
            `${toneMap(reel.hdr)}format=yuv420p,scale=${width}:${height}:flags=lanczos,fps=30,setsar=1`,
            // 720p needs about half the bitrate of 1080p for the same look.
            ...h264(23, reel.maxrate ?? (height > 1280 ? '5M' : '2.5M')),
            '-c:a',
            'aac',
            '-b:a',
            '128k',
            '-y',
            video,
          ],
    )
    poster(video, reel.posterAt, path.join(reelOutput, `${reel.name}-poster.jpg`))
    console.log(`${reel.name}: ${width} × ${height}, ${megabytes(video)} MB`)
  }
}
