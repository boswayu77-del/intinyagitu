/*
Creator Sinjuganteng

Desk  : Gktw
Usage : .posterlagu artis|judul (kirim foto / reply foto), alias .dfy
Note  : Gktw
*/

import fs from 'fs'
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import { removeBg } from '../../data/scrape/removebg.js'

const fontPath = ''
const FAMILY = 'DFY, Anton, "Arial Black", Impact, "Helvetica Neue", Arial, sans-serif'

if (fontPath && fs.existsSync(fontPath)) GlobalFonts.registerFromPath(fontPath, 'DFY')

const OUT = 1080
const REF = 736
const MAX_RATIO = 1.15
const CENTER_X = 0.53
const HEAD_TOP = 61 / REF

const RED = 'rgb(230,28,66)'
const YELLOW = 'rgb(242,202,33)'

const ROW_TOP = 73
const ROW_PITCH = 85.1667
const ROW_H = 76
const ROW_COUNT = 7
const ROW_MID = 3

const DEFAULT_ARTIST = 'The Weeknd'
const DEFAULT_TITLE = 'Die For You'
const MAX_ARTIST = 30
const MAX_TITLE = 30

const SPAN_X0 = 44
const SPAN_X1 = 691
const WORD_GAP = 36
const MAX_STRETCH = 2.2
const LABEL_W = 161
const LABEL_MAX_W = 360

const DEFAULT_WORDS = [
  ['DIE', 44, 206],
  ['FOR', 237, 440],
  ['YOU', 481, 691]
]

const LABELS = [
  { top: 48.5, h: 17, x: 44, align: 'left' },
  { top: 669.5, h: 17, x: 690, align: 'right' }
]

const LUT_STOPS = [
  [0.0, [22, 9, 16]],
  [0.3, [40, 12, 22]],
  [0.62, [140, 30, 44]],
  [0.8, [214, 44, 60]],
  [1.0, [240, 70, 76]]
]

function clamp(v, a = 0, b = 1) {
  return v < a ? a : v > b ? b : v
}

function smooth(t) {
  return t * t * (3 - 2 * t)
}

function buildLut() {
  const lut = new Uint8ClampedArray(256 * 3)
  for (let i = 0; i < 256; i++) {
    const t = i / 255
    let a = 0
    while (a < LUT_STOPS.length - 2 && t > LUT_STOPS[a + 1][0]) a++
    const [t0, c0] = LUT_STOPS[a]
    const [t1, c1] = LUT_STOPS[a + 1]
    const k = clamp((t - t0) / (t1 - t0))
    for (let c = 0; c < 3; c++) lut[i * 3 + c] = c0[c] + (c1[c] - c0[c]) * k
  }
  return lut
}

const LUT = buildLut()

function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(w * h)
  const out = new Float32Array(w * h)
  const d = r * 2 + 1
  for (let y = 0; y < h; y++) {
    const row = y * w
    let acc = 0
    for (let x = -r; x <= r; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))]
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc / d
      acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)]
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x]
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / d
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]
    }
  }
  return out
}

function blur(src, w, h, r, passes) {
  let cur = src
  for (let i = 0; i < passes; i++) cur = boxBlur(cur, w, h, r)
  return cur
}

function findBounds(data, cw, ch) {
  const cols = new Uint32Array(cw)
  const rows = new Uint32Array(ch)
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      if (data[(y * cw + x) * 4 + 3] > 40) {
        cols[x]++
        rows[y]++
      }
    }
  }
  const tx = Math.max(2, ch * 0.004)
  const ty = Math.max(2, cw * 0.004)
  let minX = 0
  let maxX = cw - 1
  let minY = 0
  let maxY = ch - 1
  while (minX < cw && cols[minX] <= tx) minX++
  while (maxX > minX && cols[maxX] <= tx) maxX--
  while (minY < ch && rows[minY] <= ty) minY++
  while (maxY > minY && rows[maxY] <= ty) maxY--
  if (minX >= maxX || minY >= maxY) throw new Error('Orang di foto tidak terdeteksi')
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
}

function measure(ctx, text) {
  const size = 200
  const lw = size * 0.03
  ctx.font = `900 ${size}px ${FAMILY}`
  const cap = ctx.measureText('E').actualBoundingBoxAscent
  const m = ctx.measureText(text)
  const tw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
  if (!cap || !tw) throw new Error('Font tidak terbaca, isi fontPath di plugin')
  return { lw, cap, m, tw }
}

function naturalWidth(ctx, text, h) {
  const { lw, cap, tw } = measure(ctx, text)
  return ((tw + lw) * h) / (cap + lw)
}

function layoutTitle(ctx, title) {
  if (title === DEFAULT_TITLE.toUpperCase()) return DEFAULT_WORDS

  const span = SPAN_X1 - SPAN_X0 + 1
  const base = title.split(' ')
  const fit = (words) => {
    const gap = Math.min(WORD_GAP, (span * 0.2) / Math.max(1, words.length - 1))
    const widths = words.map((w) => naturalWidth(ctx, w, ROW_H))
    const stretch = (span - gap * (words.length - 1)) / widths.reduce((a, b) => a + b, 0)
    return { words, gap, widths, stretch }
  }

  // judul pendek diulang supaya hurufnya tidak terlalu melar
  let f = fit(base)
  while (f.stretch > MAX_STRETCH) f = fit(f.words.concat(base))

  let x = SPAN_X0
  return f.words.map((word, i) => {
    const width = f.widths[i] * f.stretch
    const box = [word, x, x + width - 1]
    x += width + f.gap
    return box
  })
}

function layoutLabels(ctx, artist) {
  return LABELS.map(({ top, h, x, align }) => {
    const ratio = naturalWidth(ctx, artist, h) / naturalWidth(ctx, DEFAULT_ARTIST.toUpperCase(), h)
    const width = Math.min(LABEL_MAX_W, LABEL_W * ratio)
    const x0 = align === 'right' ? x - width + 1 : x
    return [artist, x0, x0 + width - 1, top, h]
  })
}

function drawWord(ctx, text, x0, x1, top, h, k) {
  const { lw, cap, m, tw } = measure(ctx, text)
  const sy = (h * k) / (cap + lw)
  const sx = ((x1 - x0 + 1) * k) / (tw + lw)
  ctx.save()
  ctx.translate(x0 * k + (m.actualBoundingBoxLeft + lw / 2) * sx, (top + h) * k - (lw / 2) * sy)
  ctx.scale(sx, sy)
  ctx.lineWidth = lw
  ctx.lineJoin = 'miter'
  ctx.miterLimit = 2
  ctx.fillStyle = YELLOW
  ctx.strokeStyle = YELLOW
  ctx.fillText(text, 0, 0)
  ctx.strokeText(text, 0, 0)
  ctx.restore()
}

function distress(canvas, W, H) {
  const ctx = canvas.getContext('2d')
  const img = ctx.getImageData(0, 0, W, H)
  const px = img.data
  for (let i = 0; i < W * H; i++) {
    const o = i * 4
    if (px[o + 3] === 0) continue
    if (Math.random() < 0.016) {
      px[o + 3] = 0
      continue
    }
    px[o + 1] += (Math.random() - 0.5) * 16
    px[o + 2] += (Math.random() - 0.5) * 12
  }
  ctx.putImageData(img, 0, 0)
}

function textRows(W, H, k, front, artist, title) {
  const layer = createCanvas(W, H)
  const ctx = layer.getContext('2d')
  const words = layoutTitle(ctx, title)
  if (front) {
    for (const [text, x0, x1] of words) {
      drawWord(ctx, text, x0, x1, ROW_TOP + ROW_PITCH * ROW_MID, ROW_H, k)
    }
    for (const [text, x0, x1, top, h] of layoutLabels(ctx, artist)) drawWord(ctx, text, x0, x1, top, h, k)
  } else {
    for (let i = 0; i < ROW_COUNT; i++) {
      if (i === ROW_MID) continue
      for (const [text, x0, x1] of words) drawWord(ctx, text, x0, x1, ROW_TOP + ROW_PITCH * i, ROW_H, k)
    }
  }
  distress(layer, W, H)
  return layer
}

function grunge(ctx, W, H, k) {
  const colors = ['rgba(242,202,33,', 'rgba(215,111,48,', 'rgba(210,148,27,']
  const patches = [[0, 150], [255, 335], [405, 475], [540, 600], [650, 736]]
  for (let i = 0; i < 1400; i++) {
    const y = Math.random() * REF
    const inPatch = patches.some(([a, b]) => y >= a && y <= b)
    if (!inPatch && Math.random() > 0.22) continue
    const x = Math.abs((Math.random() + Math.random() + Math.random() - 1.5)) * 30
    if (x > 41) continue
    const s = (0.8 + Math.random() * 2.2) * k
    ctx.fillStyle = colors[(Math.random() * colors.length) | 0] + (0.45 + Math.random() * 0.5).toFixed(2) + ')'
    ctx.fillRect(x * k, y * k, s, s * (0.6 + Math.random() * 0.8))
  }
}

function shadePerson(layer, W, H) {
  const ctx = layer.getContext('2d')
  const img = ctx.getImageData(0, 0, W, H)
  const px = img.data
  const total = W * H

  const a = new Float32Array(total)
  for (let i = 0; i < total; i++) a[i] = px[i * 4 + 3] / 255
  const soft = blur(a, W, H, 1, 2)
  for (let i = 0; i < total; i++) a[i] = clamp((soft[i] - 0.12) / 0.76)

  const hist = new Uint32Array(256)
  let count = 0
  for (let i = 0; i < total; i++) {
    if (a[i] > 0.9) {
      const o = i * 4
      hist[Math.round(0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2])]++
      count++
    }
  }
  let lo = 0
  let hi = 255
  let sum = 0
  for (let i = 0; i < 256; i++) {
    sum += hist[i]
    if (sum >= count * 0.02) {
      lo = i
      break
    }
  }
  sum = 0
  for (let i = 255; i >= 0; i--) {
    sum += hist[i]
    if (sum >= count * 0.02) {
      hi = i
      break
    }
  }
  if (hi - lo < 40) {
    lo = 0
    hi = 255
  }
  const range = hi - lo

  const period = W * 0.0058
  const c = Math.SQRT1_2
  const tau = Math.PI * 2

  for (let i = 0; i < total; i++) {
    const o = i * 4
    const al = a[i]
    if (al <= 0.003) {
      px[o + 3] = 0
      continue
    }
    const x = i % W
    const y = (i / W) | 0
    let l = clamp((0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2] - lo) / range)
    l = Math.pow(l, 2)
    const u = ((x + y) * c) / period
    const v = ((y - x) * c) / period
    const t = 0.5 + 0.25 * (Math.cos(tau * u) + Math.cos(tau * v))
    const ht = clamp((l * 1.15 - t) * 7 + 0.5)
    const m = clamp(ht * 0.72 + l * 0.28)
    const li = Math.round(m * 255) * 3
    px[o] = LUT[li]
    px[o + 1] = LUT[li + 1]
    px[o + 2] = LUT[li + 2]
    px[o + 3] = al * 255
  }
  ctx.putImageData(img, 0, 0)
}

function grain(canvas, W, H) {
  const ctx = canvas.getContext('2d')
  const img = ctx.getImageData(0, 0, W, H)
  const px = img.data
  for (let i = 0; i < W * H; i++) {
    const n = (Math.random() - 0.5) * 7
    const o = i * 4
    px[o] += n
    px[o + 1] += n
    px[o + 2] += n
  }
  ctx.putImageData(img, 0, 0)
}

async function makeDieForYou(media, artist = DEFAULT_ARTIST, title = DEFAULT_TITLE) {
  const W = OUT
  const H = OUT
  const k = W / REF

  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.fillStyle = RED
  ctx.fillRect(0, 0, W, H)
  grunge(ctx, W, H, k)

  const back = textRows(W, H, k, false, artist.toUpperCase(), title.toUpperCase())
  const front = textRows(W, H, k, true, artist.toUpperCase(), title.toUpperCase())

  const cut = await loadImage(await removeBg(media))
  const cw = cut.width
  const ch = cut.height
  const probe = createCanvas(cw, ch)
  const pctx = probe.getContext('2d')
  pctx.drawImage(cut, 0, 0)
  const box = findBounds(pctx.getImageData(0, 0, cw, ch).data, cw, ch)

  const sx = box.x
  const sy = box.y
  const sw = box.w
  const sh = Math.min(box.h, Math.round(sw * MAX_RATIO))

  const top = Math.round(H * HEAD_TOP)
  let scale = (H - top) / sh
  if (sw * scale > W * 1.1) scale = (W * 1.1) / sw
  const dw = sw * scale
  const dh = sh * scale
  const dx = W * CENTER_X - dw / 2
  const dy = H - dh

  const layer = createCanvas(W, H)
  const lctx = layer.getContext('2d')
  lctx.imageSmoothingEnabled = true
  lctx.imageSmoothingQuality = 'high'
  lctx.drawImage(cut, sx, sy, sw, sh, dx, dy, dw, dh)
  shadePerson(layer, W, H)

  ctx.drawImage(back, 0, 0)
  ctx.drawImage(layer, 0, 0)
  ctx.drawImage(front, 0, 0)

  grain(canvas, W, H)

  return canvas.toBuffer('image/jpeg', 95)
}

function cleanText(value) {
  return value
    .replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u200d\ufe0f\u20e3]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function getInput(m, text, usedPrefix, command) {
  if (typeof text === 'string') return text.trim()
  const raw = String(m.text || m.body || '').trim()
  const head = `${usedPrefix}${command}`.toLowerCase()
  return raw.toLowerCase().startsWith(head) ? raw.slice(head.length).trim() : raw
}

function parseInput(input) {
  const [artist, ...rest] = input.split('|')
  return {
    artist: cleanText(artist) || DEFAULT_ARTIST,
    title: cleanText(rest.join(' ')) || DEFAULT_TITLE
  }
}

const handler = async (m, { sock, reply, usedPrefix, command, text }) => {
  const q = m.quoted ? m.quoted : m
  const mime = (q.msg || q).mimetype || ''

  if (!/image\/(jpe?g|png|webp)/i.test(mime)) {
    return reply(
      `❌ Reply gambar atau kirim gambar dengan caption *${usedPrefix}${command} artis|judul*\n` +
        `Contoh: *${usedPrefix}${command} Tulus|Monokrom*`
    )
  }

  const { artist, title } = parseInput(getInput(m, text, usedPrefix, command))
  if (artist.length > MAX_ARTIST || title.length > MAX_TITLE) {
    return reply(`❌ Kepanjangan. Nama artis maksimal ${MAX_ARTIST} huruf, judul maksimal ${MAX_TITLE} huruf`)
  }

  sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})

  try {
    const media = await q.download()
    if (!media) throw new Error('Gagal download gambar')

    const result = await makeDieForYou(media, artist, title)

    await sock.sendMessage(m.chat, { image: result, caption: title }, { quoted: m })

    sock.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {})
  } catch (err) {
    console.error('[DIEFORYOU]', err.message)
    reply(`❌ Gagal: ${err.message}`)
    sock.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
  }
}

handler.command = ['posterlagu', 'dfy']
handler.limit = true
export default handler
