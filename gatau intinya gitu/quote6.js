/*
* Creator : Sinjuganteng
* Note : gktw ah
* Desk : gktw jg
*/

import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'

const BG_URL = 'https://cdn.alyaurl.cloud/165801fab2ba.jpg'
const FONT_URL = 'https://cdn.jsdelivr.net/fontsource/fonts/alegreya@latest/latin-400-normal.woff'
const REF_W = 375
const FONT = 'QuoteSerif'
const STACK =
  `${FONT}, Alegreya, "Crimson Text", "Crimson Pro", Cardo, Gelasio, Georgia, ` +
  `"Times New Roman", serif`

const ROI = [[88, 282], [308, 282], [308, 502], [46, 502], [46, 470]]
const THRESHOLD = 128
const ORIGIN = [103, 306]
const SLANT = { a: 0.986, b: 0.167, c: -0.271, d: 1 }
const LINE_H = 39.7
const SAMPLE = 'pemeran utama'
const SAMPLE_W = 217
const MAX_W = 222
const MAX_DROP = 176
const MAX_LINES = 9
const INK = '#e8e4da'

let bgBuffer = null
let fontTask = null

async function download(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`)
  return Buffer.from(await res.arrayBuffer())
}

async function getBackground() {
  if (!bgBuffer) bgBuffer = await download(BG_URL)
  return loadImage(bgBuffer)
}

function ensureFont() {
  if (!fontTask) {
    fontTask = (async () => {
      try {
        GlobalFonts.register(await download(FONT_URL), FONT)
      } catch (e) {
        fontTask = null
        console.error('[quote6] font gagal dimuat, pakai font sistem:', e.message)
      }
    })()
  }
  return fontTask
}

function inside(poly, x, y) {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

function removeText(ctx, k) {
  const W = ctx.canvas.width
  const H = ctx.canvas.height
  const img = ctx.getImageData(0, 0, W, H)
  const d = img.data
  const poly = ROI.map(([x, y]) => [x * k, y * k])
  const xs = poly.map((p) => p[0])
  const ys = poly.map((p) => p[1])
  const x0 = Math.max(0, Math.floor(Math.min(...xs)))
  const x1 = Math.min(W - 1, Math.ceil(Math.max(...xs)))
  const y0 = Math.max(0, Math.floor(Math.min(...ys)))
  const y1 = Math.min(H - 1, Math.ceil(Math.max(...ys)))

  const hit = []
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const o = (y * W + x) * 4
      const lum = 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2]
      if (lum > THRESHOLD && inside(poly, x + 0.5, y + 0.5)) hit.push(y * W + x)
    }
  }

  const r = Math.max(2, Math.round(2 * k))
  const todo = new Uint8Array(W * H)
  const list = []
  for (const i of hit) {
    const x = i % W
    const y = (i / W) | 0
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue
        const j = ny * W + nx
        if (!todo[j]) { todo[j] = 1; list.push(j) }
      }
    }
  }

  let pending = list
  while (pending.length) {
    const next = []
    const batch = []
    for (const i of pending) {
      const x = i % W
      const y = (i / W) | 0
      let sr = 0, sg = 0, sb = 0, n = 0
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue
          const j = ny * W + nx
          if (todo[j]) continue
          const o = j * 4
          sr += d[o]; sg += d[o + 1]; sb += d[o + 2]; n++
        }
      }
      if (n) batch.push([i, sr / n, sg / n, sb / n])
      else next.push(i)
    }
    if (!batch.length) break
    for (const [i, rr, gg, bb] of batch) {
      const o = i * 4
      d[o] = rr; d[o + 1] = gg; d[o + 2] = bb
      todo[i] = 0
    }
    pending = next
  }

  for (let pass = 0; pass < 2; pass++) {
    const out = []
    for (const i of list) {
      const x = i % W
      const y = (i / W) | 0
      let sr = 0, sg = 0, sb = 0, n = 0
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue
          const o = (ny * W + nx) * 4
          sr += d[o]; sg += d[o + 1]; sb += d[o + 2]; n++
        }
      }
      out.push([i, sr / n, sg / n, sb / n])
    }
    for (const [i, rr, gg, bb] of out) {
      const o = i * 4
      d[o] = rr; d[o + 1] = gg; d[o + 2] = bb
    }
  }

  for (const i of list) {
    const o = i * 4
    const grain = (Math.random() - 0.5) * 5
    d[o] = Math.max(0, Math.min(255, d[o] + grain))
    d[o + 1] = Math.max(0, Math.min(255, d[o + 1] + grain))
    d[o + 2] = Math.max(0, Math.min(255, d[o + 2] + grain))
  }
  ctx.putImageData(img, 0, 0)
}

function wrap(ctx, text, maxW) {
  const lines = []
  for (const para of text.split('\n')) {
    let cur = ''
    for (const word of para.split(' ')) {
      const test = cur ? `${cur} ${word}` : word
      if (ctx.measureText(test).width <= maxW) { cur = test; continue }
      if (cur) { lines.push(cur); cur = '' }
      let chunk = ''
      for (const ch of word) {
        if (chunk && ctx.measureText(chunk + ch).width > maxW) { lines.push(chunk); chunk = ch }
        else chunk += ch
      }
      cur = chunk
    }
    lines.push(cur)
  }
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop()
  return lines
}

async function renderQuote(text) {
  await ensureFont()
  const bg = await getBackground()

  const k = bg.width / REF_W
  const canvas = createCanvas(bg.width, bg.height)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(bg, 0, 0)

  removeText(ctx, k)

  ctx.font = `100px ${STACK}`
  const sampleW = ctx.measureText(SAMPLE).width
  const base = sampleW > 0 ? (100 * SAMPLE_W) / sampleW : 32

  let size = base
  let lh = LINE_H
  let lines = []
  for (let s = 1; s >= 0.55; s -= 0.05) {
    size = base * s
    lh = LINE_H * s
    ctx.font = `${size}px ${STACK}`
    lines = wrap(ctx, text, MAX_W)
    if ((lines.length - 1) * lh <= MAX_DROP) break
  }
  if (lines.length > MAX_LINES) {
    lines = lines.slice(0, MAX_LINES)
    let last = lines[MAX_LINES - 1]
    while (last.length > 1 && ctx.measureText(last + '…').width > MAX_W) last = last.slice(0, -1)
    lines[MAX_LINES - 1] = last + '…'
  }

  ctx.save()
  ctx.setTransform(
    k * SLANT.a, k * SLANT.b, k * SLANT.c, k * SLANT.d,
    k * ORIGIN[0], k * ORIGIN[1]
  )
  ctx.font = `${size}px ${STACK}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = INK
  ctx.strokeStyle = INK
  ctx.lineWidth = 0.5
  ctx.lineJoin = 'round'
  ctx.shadowColor = 'rgba(232,228,218,0.5)'
  ctx.shadowBlur = 1.4 * k
  lines.forEach((ln, i) => {
    ctx.fillText(ln, 0, i * lh)
    ctx.strokeText(ln, 0, i * lh)
  })
  ctx.restore()

  return canvas
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const input = (text || m.quoted?.text || '')
    .replace(/\\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim()

  if (!input) {
    return m.reply(
      `Format:\n${usedPrefix + command} teks\n\n` +
      `Contoh:\n${usedPrefix + command} kamu nggak harus jadi pemeran utama di kehidupan siapa pun`
    )
  }
  if (input.length > 160) return m.reply('Teks maksimal 160 karakter.')

  try {
    await m.reply('Tunggu sebentar, quote-nya lagi dibuat...')
    const canvas = await renderQuote(input)
    await conn.sendMessage(
      m.chat,
      { image: canvas.toBuffer('image/jpeg', 92), caption: 'Quote berhasil dibuat.' },
      { quoted: m }
    )
  } catch (e) {
    console.error('[quote6]', e)
    await m.reply(`Gagal membuat quote: ${e.message}`)
  }
}

handler.help = ['quote6 <teks>']
handler.tags = ['canvas']
handler.command = ['quote6']

export default handler
