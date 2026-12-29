/*
 * Name = Quote
 * Creator = Sinjuganteng
 * Bot = NAHIDA AI
 * Usage = ketik aj .quote 
*/

import fs from 'fs'
import path from 'path'
import { createCanvas, GlobalFonts } from '@napi-rs/canvas'

const URL_FONT = 'https://cdn.jsdelivr.net/fontsource/fonts/josefin-sans@latest/'
const FONTS = {
  QuoteReg: ['JosefinSans-Italic.ttf', 'latin-400-italic.ttf'],
  QuoteBold: ['JosefinSans-BoldItalic.ttf', 'latin-700-italic.ttf']
}
const FALLBACK = '"Josefin Sans", "Jost", "TeX Gyre Adventor", "Century Gothic", "Poppins", sans-serif'
const DIR = path.join(process.cwd(), 'data', 'quote')
const DEFAULT = { warna1: 'biru', warna2: 'krem' }

const W = 1080
const H = 1348
const HALF = 676
const LEFT = 90
const RIGHT = 994
const MAX_LINE = 790

const COLORS = {
  biru: '#7283a3', navy: '#35456b', langit: '#5b93c0', tosca: '#3f8f8c',
  hijau: '#6f8a6a', sage: '#8a9a80', kuning: '#c99a2e', oren: '#c4723f',
  merah: '#a4494f', maroon: '#7a3040', pink: '#c27489', ungu: '#80699e',
  coklat: '#8a6a55', abu: '#7b7d82', hitam: '#2c2c30',
  putih: '#f7f5f0', krem: '#fbf5ea'
}

const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return {} } }

let handler = async (m, { sock, conn, usedPrefix, command, text, args }) => {
  const bot = sock || conn
  const chat = m.chat || m.key?.remoteJid
  const sender = m.sender || m.key?.participant || chat
  const prefix = usedPrefix || '.'
  const data = path.join(DIR, sender.split('@')[0])
  const setFile = path.join(data, 'set.json')
  const raw = String(m.text || m.body || '')
  const input = /^\s*\S*quote/i.test(raw) ? raw.replace(/^\s*\S+[ \t]*/, '') : String(text || args?.join(' ') || '')
  const help = `*QUOTE*

${prefix}quote [warna1] [warna2] | nama
teks paragraf 1

teks paragraf 2
---
teks panel bawah

• tebal: apit kata dengan tanda *
• garis bawah: apit kata dengan tanda _
• warna1 = warna "biru", warna2 = warna "putih"
• bisa juga balas pesan: ${prefix}quote pink
• ${prefix}setquote warna pink krem
• ${prefix}setquote nama Skykys
• ${prefix}setquote reset

Warna: ${Object.keys(COLORS).join(', ')}, atau #hex`

  if (String(command).toLowerCase() === 'setquote') {
    const [key = '', ...rest] = input.trim().split(/\s+/)
    const save = v => {
      fs.mkdirSync(data, { recursive: true })
      fs.writeFileSync(setFile, JSON.stringify({ ...readJson(setFile), ...v }, null, 2))
    }
    if (key.toLowerCase() === 'reset') {
      fs.rmSync(data, { recursive: true, force: true })
      return m.reply('Setelan quote sudah direset')
    }
    if (key.toLowerCase() === 'nama' && rest.length) {
      save({ nama: rest.join(' ').slice(0, 30) })
      return m.reply('Nama diganti')
    }
    if (key.toLowerCase() === 'warna' && rest.length && rest.length <= 2 && rest.every(v => parseColor(v))) {
      save({ warna1: rest[0], warna2: rest[1] || DEFAULT.warna2 })
      return m.reply('Warna diganti')
    }
    return m.reply(help)
  }

  const [first, ...lines] = input.split('\n')
  const [head, ...namePart] = first.split('|')
  const words = head.trim().split(/\s+/).filter(Boolean)
  const colors = words.length <= 2 && words.every(w => parseColor(w)) ? words : []
  let body = lines.join('\n')
  if (words.length && !colors.length) body = head.trim() + '\n' + body

  const q = m.quoted
  const fromReply = !body.trim()
  if (fromReply) body = q?.text || q?.body || q?.caption || q?.message?.conversation || q?.message?.extendedTextMessage?.text || ''
  if (!body.trim()) return m.reply(help)
  if (body.length > 700) return m.reply('Teksnya kepanjangan, maksimal 700 karakter ya')

  const saved = readJson(setFile)
  const owner = fromReply ? [q.pushName, q.name] : [saved.nama, m.pushName, m.name]
  const name = namePart.join('|').trim() || owner.find(v => typeof v === 'string' && v) || ''

  try {
    await loadFonts()
    const canvas = renderQuote(body, {
      color1: colors[0] || saved.warna1 || DEFAULT.warna1,
      color2: colors[1] || saved.warna2 || DEFAULT.warna2,
      name: name.slice(0, 30)
    })
    await bot.sendMessage(chat, { image: canvas.toBuffer('image/png'), caption: 'Nih quote-nya' }, { quoted: m })
  } catch (e) {
    console.error(e)
    await m.reply('Gagal bikin quote: ' + e.message)
  }
}

handler.help = ['quote warna1 warna2 | nama', 'setquote']
handler.tags = ['canvas']
handler.command = ['quote', 'setquote']

export default handler

const loaded = {}
async function loadFonts () {
  const dir = path.join(DIR, 'aset')
  fs.mkdirSync(dir, { recursive: true })
  for (const [alias, [name, remote]] of Object.entries(FONTS)) {
    if (loaded[alias]) continue
    const file = path.join(dir, name)
    try {
      if (!fs.existsSync(file)) {
        const res = await fetch(URL_FONT + remote, { signal: AbortSignal.timeout(30000) })
        if (!res.ok || /text\/html/.test(res.headers.get('content-type') || '')) throw new Error('status ' + res.status)
        fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()))
      }
      GlobalFonts.registerFromPath(file, alias)
      loaded[alias] = true
    } catch (e) {
      console.error(`[quote] ${name} gagal diambil, pakai font cadangan: ${e.message}`)
    }
  }
}

function font (bold, size) {
  const alias = bold ? 'QuoteBold' : 'QuoteReg'
  return loaded[alias] ? `${size}px ${alias}` : `italic ${bold ? 700 : 400} ${size}px ${FALLBACK}`
}

function parseColor (s) {
  if (!s) return null
  const key = s.toLowerCase()
  let hex = Object.prototype.hasOwnProperty.call(COLORS, key) ? COLORS[key] : key
  if (/^#[0-9a-f]{3}$/.test(hex)) hex = '#' + [...hex.slice(1)].map(c => c + c).join('')
  if (!/^#[0-9a-f]{6}$/.test(hex)) return null
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
}
const rgb = c => `rgb(${c.map(Math.round).join(',')})`
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
function luminance (c) {
  const [r, g, b] = c.map(v => {
    v /= 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast (a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}
function readable (main, other) {
  const target = luminance(other) > 0.3 ? [0, 0, 0] : [255, 255, 255]
  let c = main
  for (let i = 0; i < 30 && contrast(c, other) < 3.4; i++) c = mix(c, target, 0.08)
  return c
}

function rand (x, y, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
function noise (x, y, scale, seed) {
  const fx = x / scale, fy = y / scale
  const x0 = Math.floor(fx), y0 = Math.floor(fy)
  let tx = fx - x0, ty = fy - y0
  tx = tx * tx * (3 - 2 * tx)
  ty = ty * ty * (3 - 2 * ty)
  const a = rand(x0, y0, seed), b = rand(x0 + 1, y0, seed)
  const c = rand(x0, y0 + 1, seed), d = rand(x0 + 1, y0 + 1, seed)
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty
}
function paint (ctx, y0, h, base, shade) {
  const img = ctx.createImageData(W, h)
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < W; x++, i += 4) {
      const d = shade(x, y)
      img.data[i] = base[0] + d
      img.data[i + 1] = base[1] + d
      img.data[i + 2] = base[2] + d
      img.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, y0)
}
const paperShade = (x, y) => {
  const bump = noise(x, y, 4, 11) - noise(x + 2, y + 2, 4, 11)
  return bump * 15 + (rand(x, y, 3) - 0.5) * 9 + (noise(x, y, 90, 5) - 0.5) * 5
}
const stoneShade = (x, y) => {
  const wx = x + noise(x, y, 45, 21) * 50
  const wy = y + noise(x, y, 45, 22) * 50
  const cloud = (noise(wx, wy, 230, 1) - 0.5) * 28 +
    (noise(wx, wy, 70, 2) - 0.5) * 20 +
    (noise(wx, wy, 18, 3) - 0.5) * 16 +
    (noise(x, y, 4, 4) - 0.5) * 16
  const grain = (rand(x, y, 9) - 0.5) * 26
  const edge = x > W - 110 ? -((x - (W - 110)) / 110) * 18 : 0
  return cloud + grain + edge
}

function parseLine (line, nextId) {
  const out = []
  let bold = false
  let under = 0
  const isWord = c => c !== undefined && /[\p{L}\p{N}]/u.test(c)
  const closes = (ch, from) => {
    for (let j = from + 1; j < line.length; j++) {
      if (line[j] === ch && line[j - 1] !== ' ' && !isWord(line[j + 1])) return true
    }
    return false
  }
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '*' || ch === '_') {
      const open = ch === '*' ? bold : under
      if (open && line[i - 1] !== ' ' && !isWord(line[i + 1])) {
        if (ch === '*') bold = false; else under = 0
        continue
      }
      if (!open && !isWord(line[i - 1]) && line[i + 1] && line[i + 1] !== ' ' && closes(ch, i)) {
        if (ch === '*') bold = true; else under = nextId()
        continue
      }
    }
    const last = out[out.length - 1]
    if (last && last.bold === bold && last.under === under && last.text !== ' ' && ch !== ' ') {
      last.text += ch
    } else {
      out.push({ text: ch, bold, under })
    }
  }
  return out
}

function measure (ctx, pieces, size) {
  return pieces.reduce((sum, p) => {
    ctx.font = font(p.bold, size)
    return sum + ctx.measureText(p.text).width
  }, 0)
}

function wrap (ctx, pieces, size) {
  const words = []
  let word = [], space = null
  for (const p of pieces) {
    if (p.text === ' ') {
      if (word.length) { words.push({ space, pieces: word }); word = [] }
      space = p
    } else if (measure(ctx, [p], size) > MAX_LINE) {
      for (const ch of p.text) {
        if (measure(ctx, [...word, { ...p, text: ch }], size) > MAX_LINE) {
          words.push({ space, pieces: word }); word = []; space = null
        }
        word.push({ ...p, text: ch })
      }
    } else word.push(p)
  }
  if (word.length) words.push({ space, pieces: word })

  const lines = []
  let line = []
  for (const w of words) {
    const add = line.length && w.space ? [w.space, ...w.pieces] : w.pieces
    if (line.length && measure(ctx, [...line, ...add], size) > MAX_LINE) {
      lines.push(line)
      line = [...w.pieces]
    } else line.push(...add)
  }
  if (line.length) lines.push(line)
  return lines
}

function layout (ctx, blocks, size, base, startRight = false) {
  const lineH = 57 * size / base
  const gap = 53 * size / base
  const rows = []
  let y = 0
  blocks.forEach((block, b) => {
    if (b) y += gap
    for (const pieces of block) {
      for (const line of wrap(ctx, pieces, size)) {
        if (rows.length) y += lineH
        rows.push({ pieces: line, right: (b % 2 === 1) !== startRight, y })
      }
    }
  })
  return { rows, height: y }
}

function drawPanel (ctx, rows, top, size, color) {
  const placed = []
  for (const row of rows) {
    let x = row.right ? RIGHT - measure(ctx, row.pieces, size) : LEFT
    for (const p of row.pieces) {
      ctx.font = font(p.bold, size)
      const w = ctx.measureText(p.text).width
      placed.push({ ...p, x, y: top + row.y, w })
      x += w
    }
  }

  const layer = createCanvas(W, H)
  const l = layer.getContext('2d')
  const spans = new Map()
  for (const p of placed) {
    if (!p.under) continue
    const key = p.under + ':' + p.y
    const s = spans.get(key) || { x1: p.x, x2: p.x + p.w, y: p.y }
    s.x2 = p.x + p.w
    spans.set(key, s)
  }
  l.fillStyle = rgb(color)
  for (const s of spans.values()) l.fillRect(s.x1, s.y + size * 0.13, s.x2 - s.x1, size * 0.07)
  l.globalCompositeOperation = 'destination-out'
  l.lineWidth = size * 0.15
  l.lineJoin = 'round'
  l.fillStyle = l.strokeStyle = '#000'
  for (const p of placed) {
    l.font = font(p.bold, size)
    l.strokeText(p.text, p.x, p.y)
  }
  ctx.drawImage(layer, 0, 0)

  ctx.fillStyle = rgb(color)
  for (const p of placed) {
    ctx.font = font(p.bold, size)
    ctx.fillText(p.text, p.x, p.y)
  }
}

function drawName (ctx, name, color) {
  const size = 34
  ctx.font = font(false, size)
  ctx.fillStyle = rgb(color)
  const label = '—' + name
  const x = W - 12 - ctx.measureText(label + '.').width
  ctx.fillText(label + '.', x, H - 16)
  ctx.fillRect(x, H - 16 - size * 0.27, ctx.measureText(label).width, 2.5)
}

function splitText (text) {
  let id = 0
  const nextId = () => ++id
  const panels = [[]]
  let block = []
  const flush = () => { if (block.length) panels[panels.length - 1].push(block); block = [] }
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trim()
    if (/^([-—–]{2,}|—|={3,})$/.test(line) && panels.length === 1) { flush(); panels.push([]) }
    else if (!line) flush()
    else block.push(parseLine(line, nextId))
  }
  flush()
  if (panels.length === 2) return panels
  let blocks = panels[0]
  if (blocks.length === 1) blocks = blocks[0].map(line => [line])
  const cut = Math.ceil(blocks.length / 2)
  return [blocks.slice(0, cut), blocks.slice(cut)]
}

function renderQuote (text, { color1, color2, name } = {}) {
  const light = parseColor(color2) || parseColor('krem')
  const main = readable(parseColor(color1) || parseColor('biru'), light)

  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')
  paint(ctx, 0, HALF, light, paperShade)
  paint(ctx, HALF, H - HALF, main, stoneShade)

  const [topBlocks, bottomBlocks] = splitText(text)

  const ref = [{ text: 'Di sini ada yang ', bold: false }, { text: 'merindukanmu', bold: true }, { text: '.', bold: false }]
  let size = Math.min(48, Math.max(34, Math.round(42 * 598 / measure(ctx, ref, 42))))
  const base = size
  let top, bottom
  for (; ; size -= 1) {
    if (size < 22) throw new Error('Teksnya kepanjangan, pendekin dikit ya.')
    top = layout(ctx, topBlocks, size, base)
    const pair = topBlocks.length === 1 && bottomBlocks.length === 1
    bottom = layout(ctx, bottomBlocks, size, base, pair)
    if (top.height <= 530 && bottom.height <= 510) break
  }

  const textTop = mix(main, [0, 0, 0], luminance(light) > 0.3 ? 0.04 : 0)
  drawPanel(ctx, top.rows, 368 - top.height / 2, size, textTop)
  drawPanel(ctx, bottom.rows, 982 - bottom.height / 2, size, light)
  if (name) drawName(ctx, name, light)
  return canvas
}
