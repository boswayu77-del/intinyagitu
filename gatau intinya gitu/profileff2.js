/*
* Creator : Sinju
* Ini wm ygy
*/

import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'

const BG_URL = 'https://cdn.alyaurl.cloud/b3940a58a32e.jpg'
const REF_W = 735
const FONT = 'FFCond'
const WEIGHTS = [400, 500, 600]
const STACK =
  `"Roboto Condensed", "Arial Narrow", Roboto, "DejaVu Sans Condensed", ` +
  `"Noto Sans CJK KR", "Noto Sans KR", Arial, sans-serif`

const ERASE = [
  [261, 221, 380, 43],
  [261, 270, 380, 34],
  [76, 371, 76, 33],
  [614, 326, 102, 42],
  [440, 381, 243, 31],
  [14, 790, 706, 84]
]

const HEARTS = { '♡': true, '♥': false, '❤': false, '❥': false }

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
        for (const weight of WEIGHTS) {
          const url = `https://cdn.jsdelivr.net/fontsource/fonts/roboto-condensed@latest/latin-${weight}-normal.woff`
          GlobalFonts.register(await download(url), `${FONT}${weight}`)
        }
      } catch (e) {
        fontTask = null
        console.error('[profileff2] font gagal dimuat, pakai font sistem:', e.message)
      }
    })()
  }
  return fontTask
}

function eraseRects(ctx, k, rects) {
  const W = ctx.canvas.width
  const H = ctx.canvas.height
  const img = ctx.getImageData(0, 0, W, H)
  const d = img.data

  const px = (x, y) => {
    x = Math.min(W - 1, Math.max(0, x))
    y = Math.min(H - 1, Math.max(0, y))
    const i = (y * W + x) * 4
    return [d[i], d[i + 1], d[i + 2]]
  }
  const avg = (list) => {
    const n = list.length
    return [0, 1, 2].map((c) => list.reduce((s, p) => s + p[c], 0) / n)
  }

  for (const [rx, ry, rw, rh] of rects) {
    const X = Math.round(rx * k)
    const Y = Math.round(ry * k)
    const w = Math.round(rw * k)
    const h = Math.round(rh * k)
    const m = Math.max(2, Math.round(2 * k))

    const L = [], R = [], T = [], B = []
    for (let j = 0; j < h; j++) {
      const l = [], r = []
      for (let t = 1; t <= m; t++) {
        l.push(px(X - t, Y + j))
        r.push(px(X + w - 1 + t, Y + j))
      }
      L.push(avg(l)); R.push(avg(r))
    }
    for (let i = 0; i < w; i++) {
      const tp = [], bt = []
      for (let t = 1; t <= m; t++) {
        tp.push(px(X + i, Y - t))
        bt.push(px(X + i, Y + h - 1 + t))
      }
      T.push(avg(tp)); B.push(avg(bt))
    }
    const c00 = avg([L[0], T[0]])
    const c10 = avg([R[0], T[w - 1]])
    const c01 = avg([L[h - 1], B[0]])
    const c11 = avg([R[h - 1], B[w - 1]])

    for (let j = 0; j < h; j++) {
      const v = (j + 0.5) / h
      for (let i = 0; i < w; i++) {
        if (X + i < 0 || X + i >= W || Y + j < 0 || Y + j >= H) continue
        const u = (i + 0.5) / w
        const o = ((Y + j) * W + (X + i)) * 4
        const grain = (Math.random() - 0.5) * 3
        for (let c = 0; c < 3; c++) {
          const val =
            (1 - u) * L[j][c] + u * R[j][c] +
            (1 - v) * T[i][c] + v * B[i][c] -
            ((1 - u) * (1 - v) * c00[c] + u * (1 - v) * c10[c] +
              (1 - u) * v * c01[c] + u * v * c11[c])
          d[o + c] = Math.max(0, Math.min(255, val + grain))
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0)
}

function setFont(ctx, weight, size) {
  ctx.font = `${weight} ${size}px ${FONT}${weight}, ${STACK}`
  ctx._fs = size
}

function segments(text) {
  const out = []
  let buf = ''
  for (const ch of text.replace(/\uFE0F/g, '')) {
    if (ch in HEARTS) {
      if (buf) out.push({ t: buf })
      buf = ''
      out.push({ outline: HEARTS[ch] })
    } else buf += ch
  }
  if (buf) out.push({ t: buf })
  return out
}

function measure(ctx, text) {
  let w = 0
  for (const sg of segments(text)) {
    w += sg.t !== undefined ? ctx.measureText(sg.t).width : ctx._fs * 0.9
  }
  return w
}

function heart(ctx, cx, cy, s, outline) {
  ctx.beginPath()
  ctx.moveTo(cx, cy + s * 0.35)
  ctx.bezierCurveTo(cx - s * 0.55, cy - s * 0.05, cx - s * 0.5, cy - s * 0.45, cx - s * 0.25, cy - s * 0.45)
  ctx.bezierCurveTo(cx - s * 0.1, cy - s * 0.45, cx, cy - s * 0.35, cx, cy - s * 0.25)
  ctx.bezierCurveTo(cx, cy - s * 0.35, cx + s * 0.1, cy - s * 0.45, cx + s * 0.25, cy - s * 0.45)
  ctx.bezierCurveTo(cx + s * 0.5, cy - s * 0.45, cx + s * 0.55, cy - s * 0.05, cx, cy + s * 0.35)
  ctx.closePath()
  if (outline) {
    ctx.lineWidth = Math.max(1.4, s * 0.1)
    ctx.lineJoin = 'round'
    ctx.stroke()
  } else ctx.fill()
}

function fitText(ctx, text, weight, size, maxW, minSize) {
  let s = size
  setFont(ctx, weight, s)
  while (measure(ctx, text) > maxW && s > minSize) {
    s -= 1
    setFont(ctx, weight, s)
  }
  if (measure(ctx, text) > maxW) {
    const chars = [...text]
    while (chars.length > 1 && measure(ctx, chars.join('') + '…') > maxW) chars.pop()
    text = chars.join('') + '…'
  }
  return text
}

function drawText(ctx, text, x, y, { align = 'left', color = '#000', shadow = null } = {}) {
  const size = ctx._fs
  const total = measure(ctx, text)
  let cx = align === 'right' ? x - total : align === 'center' ? x - total / 2 : x
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = color
  ctx.strokeStyle = color
  if (shadow) {
    ctx.shadowColor = shadow.color
    ctx.shadowBlur = shadow.blur
    ctx.shadowOffsetX = shadow.x || 0
    ctx.shadowOffsetY = shadow.y || 0
  }
  for (const sg of segments(text)) {
    if (sg.t !== undefined) {
      ctx.fillText(sg.t, cx, y)
      cx += ctx.measureText(sg.t).width
    } else {
      heart(ctx, cx + size * 0.45, y - size * 0.33, size * 0.8, sg.outline)
      cx += size * 0.9
    }
  }
  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
}

function wrapLines(ctx, text, maxW) {
  const lines = []
  for (const para of text.split('\n')) {
    let cur = ''
    for (const word of para.split(' ')) {
      const test = cur ? `${cur} ${word}` : word
      if (measure(ctx, test) <= maxW) { cur = test; continue }
      if (cur) { lines.push(cur); cur = '' }
      let chunk = ''
      for (const ch of word) {
        if (chunk && measure(ctx, chunk + ch) > maxW) { lines.push(chunk); chunk = ch }
        else chunk += ch
      }
      cur = chunk
    }
    lines.push(cur)
  }
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop()
  return lines
}

function drawBio(ctx, bio) {
  if (!bio) return
  const maxW = 690
  let size = 30, lh = 34
  setFont(ctx, 400, size)
  let lines = wrapLines(ctx, bio, maxW)
  if (lines.length > 2) {
    size = 25; lh = 29
    setFont(ctx, 400, size)
    lines = wrapLines(ctx, bio, maxW)
  }
  if (lines.length > 3) {
    lines = lines.slice(0, 3)
    lines[2] = fitText(ctx, lines[2] + '…', 400, size, maxW, size)
  }
  const total = lines.length * lh
  let y = 830 - total / 2 + lh / 2 + size * 0.36
  lines.forEach((ln) => {
    drawText(ctx, ln, 30, y, {
      color: '#ffffff',
      shadow: { color: 'rgba(0,0,0,.35)', blur: 2, y: 1 }
    })
    y += lh
  })
}

async function renderProfile({ nama, region, lv, like, id, bio }) {
  await ensureFont()
  const bg = await getBackground()

  const k = bg.width / REF_W
  const canvas = createCanvas(bg.width, bg.height)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(bg, 0, 0)

  eraseRects(ctx, k, ERASE)

  ctx.setTransform(k, 0, 0, k, 0, 0)

  const nm = fitText(ctx, nama, 500, 35, 360, 22)
  drawText(ctx, nm, 262, 256, { color: '#1b1b1d' })

  const rg = fitText(ctx, region, 500, 28, 360, 18)
  drawText(ctx, rg, 261, 297, { color: '#2b2b2e' })

  const lvText = fitText(ctx, `Lv. ${lv}`, 500, 31, 74, 20)
  drawText(ctx, lvText, 115, 398, { align: 'center', color: '#1f1a10' })

  const lk = fitText(ctx, like, 600, 37, 98, 12)
  drawText(ctx, lk, 617, 360, { color: '#25282d' })

  const uid = fitText(ctx, `UID:${id}`, 400, 30, 235, 18)
  drawText(ctx, uid, 680, 407, {
    align: 'right',
    color: '#ffffff',
    shadow: { color: 'rgba(0,0,0,.5)', blur: 3, y: 1 }
  })

  drawBio(ctx, bio)

  return canvas
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const usage =
    `Format:\n${usedPrefix + command} nama|region|lv|like|id|bio\n\n` +
    `Contoh:\n${usedPrefix + command} wicaa|Indonesia|94|98345|10245938|MeoOwh meOowh !!\\nAhmad ♡\n\n` +
    `Bio boleh dua baris: pakai \\n atau enter.`

  const parts = (text || '').split('|').map((v) => v.trim())
  if (parts.length < 5 || parts.slice(0, 5).some((v) => !v)) return m.reply(usage)

  const [nama, region, lv, like, id, ...rest] = parts
  const bio = rest.join('|').replace(/\\n/g, '\n').trim()

  if (!/^\d{1,4}$/.test(lv)) return m.reply('Level harus angka (maksimal 4 digit).')
  if (!/^\d{1,9}$/.test(like)) return m.reply('Like harus angka (maksimal 9 digit).')
  if (!/^\d{4,12}$/.test(id)) return m.reply('ID harus angka (4–12 digit).')
  if (nama.length > 30) return m.reply('Nama maksimal 30 karakter.')
  if (region.length > 30) return m.reply('Region maksimal 30 karakter.')
  if (bio.length > 150) return m.reply('Bio maksimal 150 karakter.')

  try {
    await m.reply('Tunggu sebentar, profilnya lagi dibuat...')
    const canvas = await renderProfile({ nama, region, lv, like, id, bio })
    await conn.sendMessage(
      m.chat,
      { image: canvas.toBuffer('image/png'), caption: 'Profil Free Fire MAX berhasil dibuat.' },
      { quoted: m }
    )
  } catch (e) {
    console.error('[profileff2]', e)
    await m.reply(`Gagal membuat profil: ${e.message}`)
  }
}

handler.help = ['profileff2 <nama|region|lv|like|id|bio>']
handler.tags = ['canvas']
handler.command = ['profileff2']

export default handler
