/*
Creator Sinjuganteng

Desk  : gatw
Usage : .music/starboy (kirim foto / reply foto)
Note  : gatw
*/

import { createCanvas, loadImage } from '@napi-rs/canvas'
import { removeBg } from '../../data/scrape/removebg.js'

const background = 'https://cdn.alyaurl.cloud/46adaf089ade.jpg'

const OUT_W = 1080
const HEAD_TOP = 0.135
const MAX_RATIO = 1.12
const GLOW = 0.22

let bgCache = null

async function getBackground() {
  if (!bgCache) {
    const res = await fetch(background)
    if (!res.ok) throw new Error('Gagal mengambil background')
    bgCache = Buffer.from(await res.arrayBuffer())
  }
  return bgCache
}

function clamp(v, a = 0, b = 1) {
  return v < a ? a : v > b ? b : v
}

function smooth(t) {
  return t * t * (3 - 2 * t)
}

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

const STOPS = [
  [0.0, [4, 3, 16]],
  [0.28, [10, 14, 72]],
  [0.55, [22, 52, 208]],
  [0.8, [58, 126, 255]],
  [1.0, [172, 216, 255]]
]

function buildLut() {
  const lut = new Uint8ClampedArray(256 * 3)
  for (let i = 0; i < 256; i++) {
    const t = i / 255
    let a = 0
    while (a < STOPS.length - 2 && t > STOPS[a + 1][0]) a++
    const [t0, c0] = STOPS[a]
    const [t1, c1] = STOPS[a + 1]
    const k = clamp((t - t0) / (t1 - t0))
    for (let c = 0; c < 3; c++) lut[i * 3 + c] = c0[c] + (c1[c] - c0[c]) * k
  }
  return lut
}

const LUT = buildLut()
const RIM = [86, 166, 255]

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

function shadePerson(layer, W, H) {
  const ctx = layer.getContext('2d')
  const img = ctx.getImageData(0, 0, W, H)
  const px = img.data
  const total = W * H

  let a = new Float32Array(total)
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

  const rimBlur = blur(a, W, H, Math.max(3, Math.round(W * 0.006)), 3)

  for (let i = 0; i < total; i++) {
    const o = i * 4
    const al = a[i]
    if (al <= 0.003) {
      px[o + 3] = 0
      continue
    }
    const fy = ((i / W) | 0) / H
    let l = clamp((0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2] - lo) / range)
    l = l * 0.4 + smooth(l) * 0.6
    const fall = 1 - 0.5 * smooth(clamp((fy - 0.5) / 0.5))
    l = clamp(l * fall + (Math.random() - 0.5) * 0.05)
    const li = Math.round(l * 255) * 3
    let r = LUT[li]
    let g = LUT[li + 1]
    let b = LUT[li + 2]
    const rim = Math.pow(clamp(1 - rimBlur[i]), 1.5) * (1 - 0.45 * fy) * 0.75
    r += (RIM[0] - r) * rim
    g += (RIM[1] - g) * rim
    b += (RIM[2] - b) * rim
    px[o] = r
    px[o + 1] = g
    px[o + 2] = b
    px[o + 3] = al * 255
  }
  ctx.putImageData(img, 0, 0)
  return a
}

function buildGlow(a, W, H) {
  const glow = createCanvas(W, H)
  const ctx = glow.getContext('2d')
  const img = ctx.getImageData(0, 0, W, H)
  const px = img.data
  const gb = blur(a, W, H, Math.max(6, Math.round(W * 0.03)), 3)
  for (let i = 0; i < W * H; i++) {
    const o = i * 4
    px[o] = 40
    px[o + 1] = 92
    px[o + 2] = 255
    px[o + 3] = clamp(gb[i] * GLOW) * 255
  }
  ctx.putImageData(img, 0, 0)
  return glow
}

async function makeStarboy(media) {
  const bg = await loadImage(await getBackground())
  const W = OUT_W
  const H = Math.round(bg.height * (OUT_W / bg.width))

  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bg, 0, 0, W, H)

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
  let sh = box.h
  if (sh > sw * MAX_RATIO) sh = Math.round(sw * MAX_RATIO)

  const top = Math.round(H * HEAD_TOP)
  let scale = (W * 1.06) / sw
  if (top + sh * scale < H) scale = (H - top) / sh
  const dw = sw * scale
  const dh = sh * scale
  const dx = (W - dw) / 2

  const layer = createCanvas(W, H)
  const lctx = layer.getContext('2d')
  lctx.imageSmoothingEnabled = true
  lctx.imageSmoothingQuality = 'high'
  lctx.drawImage(cut, sx, sy, sw, sh, dx, top, dw, dh)

  const alpha = shadePerson(layer, W, H)
  ctx.drawImage(buildGlow(alpha, W, H), 0, 0)
  ctx.drawImage(layer, 0, 0)

  return canvas.toBuffer('image/jpeg', 95)
}

const handler = async (m, { sock, reply, usedPrefix, command }) => {
  const q = m.quoted ? m.quoted : m
  const mime = (q.msg || q).mimetype || ''

  if (!/image\/(jpe?g|png|webp)/i.test(mime)) {
    return reply(`❌ Reply gambar atau kirim gambar dengan caption *${usedPrefix}${command}*`)
  }

  sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})

  try {
    const media = await q.download()
    if (!media) throw new Error('Gagal download gambar')

    const result = await makeStarboy(media)

    await sock.sendMessage(m.chat, { image: result, caption: '⭐ Starboy' }, { quoted: m })

    sock.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {})
  } catch (err) {
    console.error('[STARBOY]', err.message)
    reply(`❌ Gagal: ${err.message}`)
    sock.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
  }
}

handler.command = ['music', 'starboy']
handler.limit = true
export default handler
