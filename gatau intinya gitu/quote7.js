/*
* Creator : Sinjuganteng
* Ygtu aja
*/

import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'

const BG = 'https://u.pone.rs/jlkbhicr.jpg'

const CDN = 'https://cdn.jsdelivr.net/fontsource/fonts'
const FONTS = {
  Q7Regular: `${CDN}/tinos@latest/latin-400-normal.woff`,
  Q7Bold: `${CDN}/tinos@latest/latin-700-normal.woff`,
  Q7Sans: `${CDN}/open-sans@latest/latin-700-normal.woff`
}
const SERIF = '"Tinos", "Liberation Serif", "Times New Roman", serif'

const W = 736
const H = 1308
const NAVY = '#1f2b52'
const INK = '#27201a'
const TITLE_TEXT = 'Bersabarlah,'
const NUMBER = '38'

const TITLE = { size: 60.69, m: [0.9656, 0.3369, -0.3481, 0.8292, 175.45, 504.95], max: 500 }
const LINES = [
  { size: 44.84, m: [0.9486, 0.3703, -0.3427, 0.8899, 137.78, 572.63], max: 545 },
  { size: 45.76, m: [0.9398, 0.3766, -0.3201, 0.902, 99.62, 651.57], max: 622 },
  { size: 44.96, m: [0.9667, 0.3214, -0.4067, 0.8827, 58.41, 745.7], max: 600 },
  { size: 44.96, m: [0.9667, 0.3214, -0.4067, 0.8827, 34, 832], max: 610 },
  { size: 44.96, m: [0.9667, 0.3214, -0.4067, 0.8827, 24, 920], max: 610 }
]

let bgBuffer = null
let fontTask = null

async function download(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`)
  return Buffer.from(await res.arrayBuffer())
}

async function getBackground() {
  if (!BG.startsWith('http')) return loadImage(BG)
  if (!bgBuffer) bgBuffer = await download(BG)
  return loadImage(bgBuffer)
}

function ensureFonts() {
  if (!fontTask) {
    fontTask = Promise.all(
      Object.entries(FONTS).map(async ([name, url]) => {
        GlobalFonts.register(await download(url), name)
      })
    ).catch((e) => {
      fontTask = null
      console.error('[quote7] font gagal dimuat, pakai font sistem:', e.message)
    })
  }
  return fontTask
}

const setFont = (ctx, bold, size) => {
  ctx.font = `${bold ? 700 : 400} ${size}px ${bold ? 'Q7Bold' : 'Q7Regular'}, ${SERIF}`
}

const TAGS = /(\[\/?(?:b|blue)\]|\*)/gi

const plain = (text) => text.replace(TAGS, '').replace(/\s+/g, ' ').trim()

const tidy = (text) => text
  .replace(/\[(b|blue)\]\s+/gi, ' [$1]')
  .replace(/\s+\[\/(b|blue)\]/gi, '[/$1] ')
  .replace(/(\[\/(?:b|blue)\])\s+(?=[.,!?;:])/gi, '$1')

function parseWords(text) {
  let bold = false
  let blue = false
  const words = [[]]
  for (const token of tidy(text).split(/(\[\/?(?:b|blue)\]|\*|\s+)/i)) {
    if (!token) continue
    const tag = token.toLowerCase()
    if (tag === '[b]') bold = true
    else if (tag === '[/b]') bold = false
    else if (tag === '[blue]') blue = true
    else if (tag === '[/blue]') blue = false
    else if (tag === '*') bold = !bold
    else if (!token.trim()) words.push([])
    else words[words.length - 1].push({ t: token, bold: bold || blue, blue })
  }
  return words.filter((w) => w.length)
}

function toRuns(words) {
  const runs = []
  const add = (p) => {
    const last = runs[runs.length - 1]
    if (last && last.bold === p.bold && last.blue === p.blue) last.t += p.t
    else runs.push({ ...p })
  }
  words.forEach((word, i) => {
    if (i) {
      const a = words[i - 1][words[i - 1].length - 1]
      const b = word[0]
      add({ t: ' ', bold: a.bold && b.bold, blue: a.blue && b.blue })
    }
    word.forEach(add)
  })
  return runs
}

function widthOf(ctx, words, size) {
  return toRuns(words).reduce((sum, r) => {
    setFont(ctx, r.bold, size)
    return sum + ctx.measureText(r.t).width
  }, 0)
}

function wrap(ctx, text) {
  const words = parseWords(text)
  for (let scale = 1; scale > 0.45; scale -= 0.04) {
    const rows = [[]]
    let fits = true
    for (const w of words) {
      let i = rows.length - 1
      if (widthOf(ctx, [...rows[i], w], LINES[i].size * scale) <= LINES[i].max) {
        rows[i].push(w)
        continue
      }
      if (rows[i].length) { rows.push([]); i++ }
      if (i >= LINES.length || widthOf(ctx, [w], LINES[i].size * scale) > LINES[i].max) {
        fits = false
        break
      }
      rows[i].push(w)
    }
    if (fits) return { rows, scale }
  }
  throw new Error('Teksnya kepanjangan, persingkat ya.')
}

function drawRuns(ctx, slot, runs, size) {
  ctx.save()
  ctx.setTransform(...slot.m)
  let x = 0
  for (const r of runs) {
    setFont(ctx, r.bold, size)
    ctx.fillStyle = r.blue ? NAVY : INK
    ctx.fillText(r.t, x, 0)
    x += ctx.measureText(r.t).width
  }
  ctx.restore()
}

function drawNumber(ctx, nomor) {
  ctx.save()
  ctx.translate(297, 368)
  ctx.transform(0.97, 0.22, -0.2, 0.93, 0, 0)
  ctx.font = '700 47px Q7Sans, "Open Sans", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#10182f'
  ctx.strokeStyle = '#10182f'
  ctx.lineWidth = 1
  ctx.fillText(nomor, 0, 0)
  ctx.strokeText(nomor, 0, 0)
  ctx.restore()
}

async function renderQuote({ judul, isi, nomor }) {
  await ensureFonts()
  const bg = await getBackground()

  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(bg, 0, 0, W, H)
  ctx.filter = 'blur(0.7px)'

  drawNumber(ctx, nomor)

  const title = plain(judul)
  setFont(ctx, true, TITLE.size)
  const titleSize = TITLE.size * Math.min(1, TITLE.max / ctx.measureText(title).width)
  drawRuns(ctx, TITLE, [{ t: title, bold: true, blue: true }], titleSize)

  const { rows, scale } = wrap(ctx, isi)
  rows.forEach((words, i) => drawRuns(ctx, LINES[i], toRuns(words), LINES[i].size * scale))

  return canvas
}

function parseInput(input) {
  const parts = input.split('|').map((s) => s.trim())
  if (parts.length === 1) return { judul: TITLE_TEXT, isi: parts[0], nomor: NUMBER }
  const [judul, isi, nomor] = parts
  return { judul: plain(judul) ? judul : TITLE_TEXT, isi, nomor: (nomor || NUMBER).slice(0, 2) }
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const input = (text || m.quoted?.text || '').replace(/\s+/g, ' ').trim()
  const data = parseInput(input)

  if (!plain(data.isi)) {
    return m.reply(
      `Format:\n${usedPrefix + command} judul|isi|nomor\n\n` +
      `[blue]teks[/blue] = biru tebal\n[b]teks[/b] = tebal\ntanpa tag = biasa\n\n` +
      `Contoh:\n${usedPrefix + command} [b]Bersabarlah,[/b]|kadang kita perlu melewati [b]hal terburuk[/b] untuk mendapatkan [blue]hal terbaik.[/blue]|38`
    )
  }
  if (plain(data.isi).length > 160 || plain(data.judul).length > 30) {
    return m.reply('Judul maksimal 30 karakter, isi maksimal 160 karakter.')
  }

  try {
    await m.reply('Tunggu sebentar, quote-nya lagi dibuat...')
    const canvas = await renderQuote(data)
    await conn.sendMessage(
      m.chat,
      { image: canvas.toBuffer('image/jpeg', 92), caption: 'Quote berhasil dibuat.' },
      { quoted: m }
    )
  } catch (e) {
    console.error('[quote7]', e)
    await m.reply(`Gagal membuat quote: ${e.message}`)
  }
}

handler.help = ['quote7 <teks>']
handler.tags = ['canvas']
handler.command = ['quote7']

export default handler
