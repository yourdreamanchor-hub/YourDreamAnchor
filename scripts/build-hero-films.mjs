/**
 * Rebuild the curated hero films and full-length event reels from the locally held originals.
 *
 * Originals live in media-import/originals (git-ignored). iPhone HDR (HLG) footage is tone-mapped
 * to SDR with VideoToolbox, so this script needs macOS. Hero films are 30 fps loops with
 * loudness-normalised audio (they start muted on the site); the reels keep their original audio and are written to media-import/reels for upload through the CMS.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const original = (name) => path.join(root, `media-import/originals/${name}.MP4`)

// Crops are [width, height, x, y] in source pixels. They keep clear of the burned-in titles at
// the top and the #YourDreamAnchor watermark at the bottom of each reel.
const clips = [
  {
    name: 'haldi',
    source: 'IMG_3836',
    hdr: true,
    start: 17,
    duration: 12,
    desktopCrop: [1080, 608, 0, 400],
    mobileCrop: [1080, 1720, 0, 40],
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
    name: 'sangeet',
    source: 'IMG_3836',
    hdr: true,
    start: 54,
    duration: 10,
    desktopCrop: [1080, 608, 0, 480],
    mobileCrop: [1080, 1720, 0, 40],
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
]

const version = 'v2'
const heroOutput = path.join(root, 'public/media')
const reelOutput = path.join(root, 'media-import/reels')
const onlyHero = process.argv.includes('--hero')
const onlyReels = process.argv.includes('--reels')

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

if (!onlyReels) {
  fs.mkdirSync(heroOutput, { recursive: true })
  for (const clip of clips) {
    const input = original(clip.source)
    if (!fs.existsSync(input)) throw new Error(`Original footage is missing: ${input}`)
    const measured = measure(input, clip.start, clip.duration)
    for (const device of ['desktop', 'mobile']) {
      const crop = device === 'desktop' ? clip.desktopCrop : clip.mobileCrop
      const dimensions =
        (device === 'desktop' ? clip.desktopSize : clip.mobileSize) ?? crop.slice(0, 2)
      const filename = `hero-${clip.name}-${device}-${version}`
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

  fs.mkdirSync(path.join(root, 'design'), { recursive: true })
  fs.writeFileSync(
    path.join(root, 'design/hero-films.json'),
    JSON.stringify(
      {
        encoding:
          'H.264 High, CRF 20 desktop / 22 phone, capped at 5 / 4.5 Mbps, 30 fps, AAC 128 kbps audio at -16 LUFS with fades, fast start',
        note: 'HDR (HLG) iPhone originals are tone-mapped to BT.709 SDR. Crops avoid burned-in titles and the watermark; nothing is upscaled except the 4K games film, which is downscaled.',
        exports,
      },
      null,
      2,
    ) + '\n',
  )
}

if (!onlyHero) {
  fs.mkdirSync(reelOutput, { recursive: true })
  for (const reel of reels) {
    const video = path.join(reelOutput, `${reel.name}.mp4`)
    run([
      ...decode(reel.hdr),
      '-i',
      original(reel.source),
      '-vf',
      `${toneMap(reel.hdr)}format=yuv420p,scale=1080:1920:flags=lanczos,fps=30,setsar=1`,
      ...h264(23, '5M'),
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-y',
      video,
    ])
    poster(video, reel.posterAt, path.join(reelOutput, `${reel.name}-poster.jpg`))
    console.log(`${reel.name}: 1080 × 1920, ${megabytes(video)} MB`)
  }
}
