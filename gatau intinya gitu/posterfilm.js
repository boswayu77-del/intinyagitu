/*
Creator Sinjuganteng
Usage : .posterfilm judul|tahun|genre|sutradara|produser|pemeran (kirim foto / reply foto)
*/

import fs from 'fs'
import path from 'path'
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'

const FONT_DIR = path.join(process.cwd(), 'assets', 'fonts')
const GH = 'https://raw.githubusercontent.com/google/fonts/main/ofl'
const CDN = 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl'
const FONTS = [
  {
    family: 'FilmTitle',
    file: 'BebasNeue-Regular.ttf',
    urls: [`${GH}/bebasneue/BebasNeue-Regular.ttf`, `${CDN}/bebasneue/BebasNeue-Regular.ttf`]
  },
  {
    family: 'FilmText',
    file: 'Oswald-Regular.ttf',
    urls: [
      `${GH}/oswald/static/Oswald-Regular.ttf`,
      `${GH}/oswald/Oswald%5Bwght%5D.ttf`,
      `${CDN}/oswald/static/Oswald-Regular.ttf`,
      `${CDN}/oswald/Oswald%5Bwght%5D.ttf`
    ]
  }
]

async function downloadFont(urls, target) {
  let lastError
  for (const url of urls) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = Buffer.from(await res.arrayBuffer())
      const magic = data.length >= 4 ? data.readUInt32BE(0) : 0
      if (data.length < 10000 || (magic !== 0x00010000 && magic !== 0x4f54544f)) throw new Error('bukan file font')
      await fs.promises.writeFile(`${target}.tmp`, data)
      await fs.promises.rename(`${target}.tmp`, target)
      return
    } catch (err) {
      lastError = err
    }
  }
  throw new Error(`Gagal download font (${lastError?.message || 'tidak diketahui'})`)
}

let fontsReady = null

function ensureFonts() {
  fontsReady ||= (async () => {
    await fs.promises.mkdir(FONT_DIR, { recursive: true })
    for (const { family, file, urls } of FONTS) {
      const target = path.join(FONT_DIR, file)
      if (!fs.existsSync(target)) await downloadFont(urls, target)
      GlobalFonts.registerFromPath(target, family)
    }
  })().catch((err) => {
    fontsReady = null
    throw err
  })
  return fontsReady
}

const TITLE_FAMILY = 'FilmTitle, "Bebas Neue", Impact, "Arial Narrow", sans-serif'
const TEXT_FAMILY = 'FilmText, Oswald, "Arial Narrow", Arial, sans-serif'

const DEFAULT_DATA = {
  title: 'Hollow Coast',
  year: '2021',
  genre: ['Mystery', 'Drama', 'Thriller'],
  director: ['Isabel Marchant', 'Theo Lindqvist'],
  producer: ['Priya Desai', 'Lucas Hartmann', 'Eli Fontaine'],
  cast: ['Kiran Bellamy', 'Odette Frost', 'Emil Strand']
}
const MAX_TITLE = 24
const MAX_ITEM = 28
const MAX_ITEMS = 5

const REF_W = 736
const REF_H = 1036
const OUT_W = 1080
const K = OUT_W / REF_W
const OUT_H = Math.round(REF_H * K)

const BG = 'rgb(224,217,209)'
const INK = 'rgb(17,17,17)'

const PHOTO = { x: 72, y: 65, size: 588, focusY: 0.3 }
const TITLE = { x: 70, baseline: 738, cap: 78, maxW: 598, gap: 5, minScale: 0.4 }
const YEAR = { cap: 34, weight: 0.7 }
const INFO = {
  x: 67,
  castX: 71,
  first: 777,
  step: 37,
  cap: 20,
  gap: 10,
  groupGap: 31,
  right: 668,
  bottom: 1000,
  minScale: 0.7
}

function drawPhoto(ctx, img) {
  const side = Math.min(img.width, img.height)
  const sx = (img.width - side) / 2
  const sy = (img.height - side) * PHOTO.focusY
  ctx.save()
  ctx.beginPath()
  ctx.rect(PHOTO.x, PHOTO.y, PHOTO.size, PHOTO.size)
  ctx.clip()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, sx, sy, side, side, PHOTO.x, PHOTO.y, PHOTO.size, PHOTO.size)
  ctx.restore()
}

function capRatio(ctx, family) {
  ctx.font = `100px ${family}`
  const ratio = ctx.measureText('H').actualBoundingBoxAscent / 100
  if (!ratio) throw new Error('Font tidak terbaca, hapus folder assets/fonts lalu coba lagi')
  return ratio
}

function ink(ctx, text) {
  const m = ctx.measureText(text)
  return { left: m.actualBoundingBoxLeft, width: m.actualBoundingBoxLeft + m.actualBoundingBoxRight }
}

function drawTitle(ctx, title, year, titleRatio, textRatio) {
  const titleSize = TITLE.cap / titleRatio
  const yearSize = YEAR.cap / textRatio

  ctx.font = `${titleSize}px ${TITLE_FAMILY}`
  const t = ink(ctx, title)
  let y = { left: 0, width: 0 }
  if (year) {
    ctx.font = `${yearSize}px ${TEXT_FAMILY}`
    y = ink(ctx, year)
  }

  const room = TITLE.maxW - (year ? TITLE.gap : 0)
  const scale = Math.max(TITLE.minScale, Math.min(1, room / (t.width + y.width)))

  ctx.fillStyle = INK
  ctx.textBaseline = 'alphabetic'
  ctx.font = `${titleSize * scale}px ${TITLE_FAMILY}`
  ctx.fillText(title, TITLE.x + t.left * scale, TITLE.baseline)

  if (year) {
    const x = TITLE.x + t.width * scale + TITLE.gap + y.left * scale
    ctx.font = `${yearSize * scale}px ${TEXT_FAMILY}`
    ctx.strokeStyle = INK
    ctx.lineWidth = YEAR.weight * scale
    ctx.lineJoin = 'round'
    ctx.strokeText(year, x, TITLE.baseline)
    ctx.fillText(year, x, TITLE.baseline)
  }
}

function fitText(ctx, text, max) {
  if (ctx.measureText(text).width <= max) return text
  let cut = text
  while (cut.length > 1 && ctx.measureText(`${cut}...`).width > max) cut = cut.slice(0, -1)
  return `${cut.trimEnd()}...`
}

function layoutInfo(ctx, groups, size, scale) {
  ctx.font = `${size}px ${TEXT_FAMILY}`
  const step = INFO.step * scale
  const gap = INFO.gap * scale
  const items = []
  let y = INFO.first
  let lastY = INFO.first

  for (const group of groups) {
    for (const row of group.rows) {
      let cursor = group.x
      for (const part of [row.label, ...row.values]) {
        const text = fitText(ctx, part, INFO.right - group.x)
        const w = ctx.measureText(text).width
        if (cursor > group.x && cursor + gap + w > INFO.right) {
          y += step
          cursor = group.x
        }
        if (cursor > group.x) cursor += gap
        items.push({ text, x: cursor, y })
        cursor += w
        lastY = y
      }
      y += step
    }
    y += INFO.groupGap * scale
  }
  return { items, lastY }
}

function drawInfo(ctx, data, textRatio) {
  const rows = (label, values) => (values.length ? [{ label, values: values.map((v) => v.toUpperCase()) }] : [])
  const groups = [
    { x: INFO.x, rows: [...rows('genre', data.genre), ...rows('directed by', data.director), ...rows('produced by', data.producer)] },
    { x: INFO.castX, rows: rows('starring', data.cast) }
  ].filter((g) => g.rows.length)
  if (!groups.length) return

  for (let scale = 1; scale >= INFO.minScale - 0.001; scale -= 0.02) {
    const layout = layoutInfo(ctx, groups, (INFO.cap / textRatio) * scale, scale)
    if (layout.lastY <= INFO.bottom) {
      ctx.fillStyle = INK
      ctx.textBaseline = 'alphabetic'
      for (const { text, x, y } of layout.items) ctx.fillText(text, x, y)
      return
    }
  }
  throw new Error('Teks terlalu banyak, kurangi jumlah nama')
}

async function makePoster(media, data) {
  await ensureFonts()
  const img = await loadImage(media)

  const canvas = createCanvas(OUT_W, OUT_H)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = BG
  ctx.fillRect(0, 0, OUT_W, OUT_H)

  const titleRatio = capRatio(ctx, TITLE_FAMILY)
  const textRatio = capRatio(ctx, TEXT_FAMILY)

  ctx.save()
  ctx.scale(K, K)
  drawPhoto(ctx, img)
  drawTitle(ctx, data.title.toUpperCase(), data.year, titleRatio, textRatio)
  drawInfo(ctx, data, textRatio)
  ctx.restore()

  return canvas.toBuffer('image/jpeg', 95)
}

function cleanText(value = '') {
  return value
    .replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u200d\ufe0f\u20e3]/gu, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim()
}

function getInput(m, text, usedPrefix, command) {
  if (typeof text === 'string') return text.trim()
  const raw = String(m.text || m.body || '').trim()
  const head = `${usedPrefix}${command}`.toLowerCase()
  return raw.toLowerCase().startsWith(head) ? raw.slice(head.length).trim() : raw
}

function splitList(value = '', bySpace = false) {
  const clean = cleanText(value)
  const parts = bySpace && !clean.includes(',') ? clean.split(' ') : clean.split(/[,;]+/)
  return parts.map((s) => s.trim()).filter((s) => s && s !== '-')
}

function parseInput(input) {
  if (!input) return { ...DEFAULT_DATA }
  const [title, year, genre, director, producer, cast] = input.split('|')
  const clean = cleanText(year)
  return {
    title: cleanText(title),
    year: clean === '-' ? '' : clean,
    genre: splitList(genre, true),
    director: splitList(director),
    producer: splitList(producer),
    cast: splitList(cast)
  }
}

function validate(data) {
  if (!data.title) return 'Judul film wajib diisi'
  if (data.title.length > MAX_TITLE) return `Judul kepanjangan, maksimal ${MAX_TITLE} huruf`
  if (data.year && !/^\d{4}$/.test(data.year)) return 'Tahun harus 4 angka, contoh 2008'
  for (const key of ['genre', 'director', 'producer', 'cast']) {
    if (data[key].length > MAX_ITEMS) return `Maksimal ${MAX_ITEMS} nama per bagian`
    if (data[key].some((v) => v.length > MAX_ITEM)) return `Satu nama maksimal ${MAX_ITEM} huruf`
  }
  return null
}

const handler = async (m, { sock, reply, usedPrefix, command, text }) => {
  const q = m.quoted ? m.quoted : m
  const mime = (q.msg || q).mimetype || ''

  if (!/image\/(jpe?g|png|webp)/i.test(mime)) {
    return reply(
      `❌ Reply gambar atau kirim gambar dengan caption *${usedPrefix}${command} judul|tahun|genre|sutradara|produser|pemeran*\n` +
        `Contoh: *${usedPrefix}${command} Hollow Coast|2021|mystery, drama|Isabel Marchant|Priya Desai, Eli Fontaine|Kiran Bellamy, Odette Frost*\n` +
        `Pisahkan nama dengan koma, isi - untuk melewati bagian.`
    )
  }

  const data = parseInput(getInput(m, text, usedPrefix, command))
  const problem = validate(data)
  if (problem) return reply(`❌ ${problem}`)

  sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})

  try {
    const media = await q.download()
    if (!media) throw new Error('Gagal download gambar')

    const result = await makePoster(media, data)

    await sock.sendMessage(
      m.chat,
      { image: result, caption: data.year ? `${data.title} (${data.year})` : data.title },
      { quoted: m }
    )

    sock.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {})
  } catch (err) {
    console.error('[POSTERFILM]', err.message)
    reply(`❌ Gagal: ${err.message}`)
    sock.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
  }
}

handler.command = ['posterfilm']
handler.limit = true
export default handler
