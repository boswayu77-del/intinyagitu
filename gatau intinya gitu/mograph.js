/**
 * Name    : Mograph
 * Creator : Sinjuganteng
 * Bot     : NAHIDA AI
 * Usage   : ketik .mograph aja nanti di bot
 */
import { execFile, spawn } from 'child_process'
import { promisify } from 'util'
import { once } from 'events'
import { fileURLToPath } from 'url'
import fs from 'fs'
import path from 'path'

const URL_ASET = 'https://raw.githubusercontent.com/boswayu77-del/intinyagitu/main/gatau%20intinya%20gitu/assets/'

const URL_GAMBAR = {
  game: URL_ASET + 'valorant.jpg',

  foto: '',
  avatar: '',
  teman: '',
  wallpaper: 'https://cloud.yardansh.com/ywlrjb.jpeg',

  cover1: '',
  cover2: '',
  cover3: '',
  cover4: '',

  icon1: URL_ASET + 'whatsapp.jpg',
  icon2: URL_ASET + 'youtube.jpg',
  icon3: URL_ASET + 'valorant.jpg',
  icon4: URL_ASET + 'facebook.jpg',
  icon5: URL_ASET + 'discord.jpg',
  icon6: URL_ASET + 'instagram.jpg',
  icon7: URL_ASET + 'pinterest.jpg',
  icon8: URL_ASET + 'spotify.jpg',
  icon9: URL_ASET + 'netflix.jpg'
}

const GLOW = 1

const TEKS = {
  nama: 'Nama Kamu',
  nama2: 'Teman',
  intro: ['@namakamu', 'a beginner', 'present', 'NOW!!!'],
  tanggal: '28 Desember 2026',
  chat: 'All I ever wanna be',
  balasan: 'yeah',
  judulHome: 'Is Somebody',
  lirik: ['is somebody to you', 'Yeah,Yeah', 'All I ever wanna be', 'All i wanna be ,Yeah'],
  kata: 'Yeah',
  video: "Everybody's tryna be a bilionaire",
  komentar: ['But everytime i look at you', "and just don't care :|"],
  dmKiri: ['cause', 'all I wanna be', 'all I ever wanna be'],
  dmKanan: ['yeah, yeah', 'is somebody to you >//<'],
  game: 'VALORANT',
  label: 'somebody',
  apps: ['Whatsapp', 'YouTube', 'VALORANT', 'Fesnuk', 'to you', 'Instagram', 'Pinterest', 'Spotify', 'Netflix'],
  playlist: ['All', 'I wanna', 'be']
}

const run = promisify(execFile)
const SELF = fileURLToPath(import.meta.url)
const DIR = path.join(process.cwd(), 'data', 'mograph')
const SLOTS = Object.keys(URL_GAMBAR)
const TEXT = { chat: 'chat', balasan: 'balasan', judul: 'judulHome', label: 'label', kata: 'kata', video: 'video', game: 'game' }
const LISTS = { intro: 'intro', lirik: 'lirik', komentar: 'komentar', dmkiri: 'dmKiri', dmkanan: 'dmKanan', apps: 'apps', playlist: 'playlist' }
const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return {} } }
const patchJson = (f, v) => fs.writeFileSync(f, JSON.stringify({ ...readJson(f), ...v }, null, 2))
const MODES = { cepat: ['30', '540', '1'], biasa: ['60', '720', '12'], hd: ['60', '1080', '12'] }
let busy = false
const URUTAN = ['foto', 'avatar', 'teman', 'wallpaper', 'cover1', 'cover2', 'cover3', 'cover4']
const isUrl = v => /^https?:\/\/\S+$/i.test(v)
const rawUrl = u => u.replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:blob|raw)\//, 'https://raw.githubusercontent.com/$1/')
const intro = nama => [`@${nama}`, 'a beginner', 'present', 'NOW!!!']

let handler = async (m, { sock, conn, usedPrefix, command, text, args }) => {
  const bot = sock || conn
  const chat = m.chat || m.key?.remoteJid
  const sender = m.sender || m.key?.participant || chat
  const prefix = usedPrefix || '.'
  if (!args?.length) args = String(text ?? String(m.text || '').replace(/^\S+\s*/, '')).trim().split(/\s+/).filter(Boolean)
  const data = path.join(DIR, sender.split('@')[0])
  fs.mkdirSync(data, { recursive: true })
  const q = m.quoted || m
  const mime = q.mimetype || q.msg?.mimetype || q.message?.imageMessage?.mimetype || (q.mtype === 'imageMessage' ? 'image/jpeg' : '')
  const isImage = /^image\/(jpe?g|png|webp)/.test(mime)
  const help = `*MOGRAPH*

${prefix}mograph nama1|nama2|foto|avatar|teman|wallpaper|cover1|cover2|cover3|cover4

Contoh:
${prefix}mograph Budi|Sari|https://a.jpg|https://b.jpg|https://c.jpg

• boleh diisi sebagian, lewati pakai -
• foto bisa juga reply gambar
• ${prefix}mograph cepat ... (buat tes) atau hd ...
• ${prefix}setmograph <slot> <url>
  slot: ${SLOTS.join(', ')}
• ${prefix}setmograph teks <${[...Object.keys(TEXT), ...Object.keys(LISTS)].join('/')}> isi|isi
• ${prefix}setmograph reset`
  const clear = slot => { for (const e of ['jpg', 'jpeg', 'png', 'webp']) fs.rmSync(path.join(data, `${slot}.${e}`), { force: true }) }
  const setUrl = (slot, url) => { clear(slot); patchJson(path.join(data, 'url.json'), { [slot]: url }) }
  const save = async slot => {
    const buffer = typeof q.download === 'function' ? await q.download() : await bot.downloadMediaMessage(q)
    clear(slot)
    const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg'
    fs.writeFileSync(path.join(data, `${slot}.${ext}`), buffer)
    patchJson(path.join(data, 'url.json'), { [slot]: '' })
  }

  if (String(command).toLowerCase() === 'setmograph') {
    const key = (args[0] || '').toLowerCase()
    if (key === 'reset') {
      fs.rmSync(data, { recursive: true, force: true })
      return m.reply('Foto dan nama sudah direset')
    }
    if (key === 'nama') {
      const [nama, nama2] = args.slice(1).join(' ').split('|').map(s => s.trim())
      if (!nama) return m.reply(help)
      const teks = { nama, nama2: nama2 || 'Teman', intro: intro(nama) }
      patchJson(path.join(data, 'teks.json'), teks)
      return m.reply('Nama diganti')
    }
    if (key === 'teks') {
      const name = (args[1] || '').toLowerCase()
      const value = args.slice(2).join(' ').trim()
      if (!value || !(TEXT[name] || LISTS[name])) return m.reply(help)
      patchJson(path.join(data, 'teks.json'), TEXT[name] ? { [TEXT[name]]: value } : { [LISTS[name]]: value.split('|').map(s => s.trim()) })
      return m.reply(`Teks ${name} diganti`)
    }
    if (!SLOTS.includes(key)) return m.reply(help)
    if (isUrl(args[1] || '')) setUrl(key, rawUrl(args[1]))
    else if (isImage) await save(key)
    else return m.reply(help)
    return m.reply(`Foto ${key} diganti`)
  }

  let input = args.join(' ').trim()
  const modeWord = input.match(/^(cepat|hd|biasa)(?=\s|$)/i)
  const mode = modeWord ? modeWord[1].toLowerCase() : 'biasa'
  if (modeWord) input = input.slice(modeWord[0].length).trim()
  let parts = input ? input.split('|').map(s => s.trim()).map(s => s === '-' ? '' : s) : []
  if (parts.length === 1 && isUrl(parts[0])) parts = ['', '', parts[0]]
  const [nama = '', nama2 = '', ...fotos] = parts
  const salah = /https?:\/\//i.test(nama + nama2) || fotos.length > URUTAN.length || fotos.some(v => v && !isUrl(v))
  if (salah || (!modeWord && !parts.length && !isImage)) return m.reply(help)
  if (busy) return m.reply('Masih ada render lain, tunggu sebentar ya')
  busy = true
  const out = path.join(data, `hasil-${Date.now()}.mp4`)
  try {
    const teks = {}
    if (nama) Object.assign(teks, { nama, intro: intro(nama) })
    if (nama2) teks.nama2 = nama2
    if (nama || nama2) patchJson(path.join(data, 'teks.json'), teks)
    if (isImage && !fotos[0]) await save('foto')
    fotos.forEach((url, i) => { if (url) setUrl(URUTAN[i], rawUrl(url)) })
    await m.reply('Lagi dirender, tunggu beberapa menit...')
    const [fps, lebar, blur] = MODES[mode]
    await run(process.execPath, [SELF, '--data', data, '--out', out, '--fps', fps, '--lebar', lebar, '--blur', blur], { timeout: 20 * 60 * 1000, maxBuffer: 1024 * 1024 * 10 })
    const file = fs.readFileSync(out)
    const msg = mode === 'hd'
      ? { document: file, mimetype: 'video/mp4', fileName: 'mograph-hd.mp4' }
      : { video: file, mimetype: 'video/mp4', caption: 'Nih mograph-nya' }
    await bot.sendMessage(chat, msg, { quoted: m })
  } catch (e) {
    console.error(e)
    const pesan = String(e.stderr || e.message)
    const rusak = pesan.match(/URL "(\w+)" gagal/)?.[1]
    if (rusak) patchJson(path.join(data, 'url.json'), { [rusak]: undefined })
    await m.reply('Gagal render: ' + pesan.slice(-600))
  } finally {
    busy = false
    fs.rmSync(out, { force: true })
  }
}

handler.help = ['mograph nama1|nama2|foto|avatar|teman', 'setmograph']
handler.tags = ['canvas']
handler.command = ['mograph', 'setmograph']

export default handler

async function renderVideo() {
  const { createCanvas, loadImage, GlobalFonts } = await import('@napi-rs/canvas')
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
  const DATA = arg('data', path.join(DIR, 'foto'))
  const OUT = arg('out', path.join(process.cwd(), 'hasil-mograph.mp4'))
  const FPS = +arg('fps', 60)
  const OW = +arg('lebar', 1080)
  const BLUR = +arg('blur', 12)
  const FROM = +arg('dari', 0)
  const DUR = +arg('sampai', 30.4)
  const SHOT = arg('frame', null)
  const W = 1080, H = 816, S = OW / W, OH = Math.round(H * S / 2) * 2

  const ASET = path.join(DIR, 'aset')
  fs.mkdirSync(ASET, { recursive: true })
  const base = URL_ASET.trim()
    .replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:blob|tree)\//, 'https://raw.githubusercontent.com/$1/')
    .replace(/\/?$/, '/')
  async function aset(name) {
    const file = path.join(ASET, name)
    if (fs.existsSync(file)) return file
    if (!URL_ASET) throw new Error('URL_ASET di mograph.js belum diisi')
    const res = await fetch(base + name, { signal: AbortSignal.timeout(30000) })
    if (!res.ok || /text\/html/.test(res.headers.get('content-type'))) throw new Error(`Gagal ambil ${base + name} (status ${res.status}), cek URL_ASET`)
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()))
    return file
  }
  for (const f of ['Regular', 'Medium', 'Bold', 'BoldItalic']) GlobalFonts.registerFromPath(await aset(`Poppins-${f}.ttf`), 'P' + f)
  const AUDIO = await aset('lagu.m4a')

  const json = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return {} } }
  const T = { ...TEKS, ...json(path.join(DATA, 'teks.json')) }
  const URLS = { ...URL_GAMBAR, ...json(path.join(DATA, 'url.json')) }
  const find = n => ['jpg', 'jpeg', 'png', 'webp'].map(e => path.join(DATA, `${n}.${e}`)).find(fs.existsSync)
  function placeholder(label, a, b) {
    const c = createCanvas(600, 600), x = c.getContext('2d')
    const g = x.createLinearGradient(0, 0, 600, 600); g.addColorStop(0, a); g.addColorStop(1, b)
    x.fillStyle = g; x.fillRect(0, 0, 600, 600)
    x.fillStyle = 'rgba(255,255,255,.88)'
    x.beginPath(); x.arc(300, 235, 105, 0, 7); x.fill()
    x.beginPath(); x.ellipse(300, 560, 210, 190, 0, 0, 7); x.fill()
    x.fillStyle = '#222'; x.font = '44px PBold'; x.textAlign = 'center'; x.fillText(label, 300, 530)
    return c
  }
  async function slot(n, fb) {
    const f = find(n)
    if (f) return loadImage(f)
    if (!URLS[n]) return fb()
    try {
      const res = await fetch(URLS[n], { signal: AbortSignal.timeout(20000) })
      if (!res.ok) throw new Error('status ' + res.status)
      return await loadImage(Buffer.from(await res.arrayBuffer()))
    } catch (e) {
      console.error(`URL "${n}" gagal dipakai: ${e.message}`)
      process.exit(1)
    }
  }
  const IMG = {}
  IMG.foto = await slot('foto', () => placeholder('FOTO', '#f4b183', '#7a4e8c'))
  IMG.avatar = await slot('avatar', () => IMG.foto)
  IMG.teman = await slot('teman', () => placeholder('TEMAN', '#84d9b5', '#2b5876'))
  IMG.wall = await slot('wallpaper', () => null)
  IMG.game = await slot('game', () => null)
  IMG.cover = []
  for (let i = 1; i <= 4; i++) IMG.cover.push(await slot('cover' + i, () => i % 2 ? IMG.foto : IMG.avatar))
  IMG.icon = []
  for (let i = 1; i <= 9; i++) IMG.icon.push(await slot('icon' + i, () => null))

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
  const prog = (t, a, b) => clamp((t - a) / (b - a))
  const out3 = p => 1 - (1 - p) ** 3
  const in3 = p => p ** 3
  const spring = p => p >= 1 ? 1 : 1 - Math.exp(-7 * p) * Math.cos(7.5 * p)
  const lerp = (a, b, p) => a + (b - a) * p
  const smooth = p => p * p * p * (p * (p * 6 - 15) + 10)

  function track(keys, t) {
    const n = keys.length
    if (t <= keys[0][0]) return keys[0].slice(1)
    if (t >= keys[n - 1][0]) return keys[n - 1].slice(1)
    let i = 0; while (t > keys[i + 1][0]) i++
    const a = keys[i], b = keys[i + 1], h = b[0] - a[0], s = (t - a[0]) / h
    return a.slice(1).map((v, j) => {
      const c = j + 1
      const slope = k => {
        if (k === 0) return .6 * (keys[1][c] - keys[0][c]) / (keys[1][0] - keys[0][0])
        if (k === n - 1) return .6 * (keys[k][c] - keys[k - 1][c]) / (keys[k][0] - keys[k - 1][0])
        const l = (keys[k][c] - keys[k - 1][c]) / (keys[k][0] - keys[k - 1][0])
        const r = (keys[k + 1][c] - keys[k][c]) / (keys[k + 1][0] - keys[k][0])
        return l * r <= 0 ? 0 : 2 * l * r / (l + r)
      }
      const s2 = s * s, s3 = s2 * s
      return (2 * s3 - 3 * s2 + 1) * a[c] + (s3 - 2 * s2 + s) * h * slope(i) + (-2 * s3 + 3 * s2) * b[c] + (s3 - s2) * h * slope(i + 1)
    })
  }

  const rr = (c, x, y, w, h, r, fill, stroke, lw = 3) => {
    c.beginPath(); c.roundRect(x, y, w, h, r)
    if (fill) { c.fillStyle = fill; c.fill() }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke() }
  }
  const circle = (c, x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill() }
  const text = (c, s, x, y, size, color = '#fff', o = {}) => {
    if (o.alpha !== undefined && o.alpha < .01) return
    c.save()
    c.font = `${size}px P${o.f || 'Medium'}`
    if (o.max) { const w = c.measureText(s).width; if (w > o.max) c.font = `${size * o.max / w}px P${o.f || 'Medium'}` }
    c.fillStyle = color; c.textAlign = o.a || 'left'; c.textBaseline = 'middle'
    if (o.glow) { c.shadowColor = o.gc || color; c.shadowBlur = o.glow * S }
    if (o.alpha !== undefined) c.globalAlpha *= o.alpha
    c.fillText(s, x, y)
    c.restore()
  }
  const typed = (s, t, a, b) => s.slice(0, Math.ceil(s.length * prog(t, a, b)))
  const photo = (c, img, x, y, w, h, r) => {
    const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k
    c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip()
    c.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h)
    c.restore()
  }
  const face = (c, img, x, y, r) => photo(c, img, x - r, y - r, r * 2, r * 2, r)
  const pop = (c, x, y, p, fn, spin = 0) => {
    if (p <= 0) return
    c.save(); c.translate(x, y); const k = Math.max(.001, spring(clamp(p))); c.scale(k, k); c.rotate((1 - out3(clamp(p))) * spin); c.globalAlpha *= smooth(clamp(p * 2.2)); fn(); c.restore()
  }

  function icon(c, kind, x, y, s, color = '#fff') {
    c.save(); c.translate(x, y); c.scale(s / 100, s / 100)
    c.fillStyle = color; c.strokeStyle = color; c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round'
    const line = (...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke() }
    const box = (a, b, w, h, r, f) => { c.beginPath(); c.roundRect(a, b, w, h, r); f ? c.fill() : c.stroke() }
    const dot = (a, b, r, f = true) => { c.beginPath(); c.arc(a, b, r, 0, 7); f ? c.fill() : c.stroke() }
    if (kind === 'chat') { box(-42, -34, 84, 58, 22, true); c.beginPath(); c.moveTo(-24, 18); c.lineTo(-30, 42); c.lineTo(0, 22); c.fill() }
    if (kind === 'play') { c.beginPath(); c.moveTo(-22, -34); c.lineTo(36, 0); c.lineTo(-22, 34); c.closePath(); c.fill(); c.stroke() }
    if (kind === 'game') { box(-46, -24, 92, 50, 24); line(-28, 1, -10, 1); line(-19, -8, -19, 10); dot(16, -4, 5); dot(28, 8, 5) }
    if (kind === 'image') { box(-40, -34, 80, 68, 12); dot(-16, -12, 8); line(-32, 24, -6, -2, 10, 14, 22, 4, 34, 18) }
    if (kind === 'camera') { box(-42, -24, 84, 58, 14); line(-18, -26, -10, -36, 10, -36, 18, -26); dot(0, 5, 15, false) }
    if (kind === 'music') { dot(-20, 24, 13); dot(24, 16, 13); line(-9, 22, -9, -28, 35, -36, 35, 14) }
    if (kind === 'heart') { c.beginPath(); c.moveTo(0, 34); c.bezierCurveTo(-58, -6, -28, -52, 0, -18); c.bezierCurveTo(28, -52, 58, -6, 0, 34); c.fill() }
    if (kind === 'note') { box(-30, -38, 60, 76, 10); line(-14, -16, 14, -16); line(-14, 2, 14, 2); line(-14, 20, 2, 20) }
    if (kind === 'film') { box(-42, -30, 84, 60, 8); line(-18, -30, -18, 30); line(18, -30, 18, 30) }
    if (kind === 'phone') { c.beginPath(); c.moveTo(-28, -34); c.quadraticCurveTo(-34, 24, 30, 32); c.lineTo(36, 14); c.lineTo(14, 6); c.lineTo(6, 14); c.quadraticCurveTo(-10, 6, -14, -10); c.lineTo(-6, -18); c.lineTo(-12, -38); c.closePath(); c.stroke() }
    if (kind === 'video') { box(-44, -28, 62, 56, 12); line(22, -6, 44, -22, 44, 22, 22, 6) }
    if (kind === 'mic') { box(-14, -40, 28, 52, 14); c.beginPath(); c.arc(0, -2, 28, 0, Math.PI); c.stroke(); line(0, 28, 0, 40) }
    if (kind === 'smile') { dot(0, 0, 38, false); dot(-13, -10, 5); dot(13, -10, 5); c.beginPath(); c.arc(0, 6, 18, .2, 2.9); c.stroke() }
    if (kind === 'plus') { line(-30, 0, 30, 0); line(0, -30, 0, 30) }
    if (kind === 'x') { line(-24, -24, 24, 24); line(24, -24, -24, 24) }
    if (kind === 'search') { dot(-6, -6, 24, false); line(12, 12, 30, 30) }
    if (kind === 'left') line(14, -30, -16, 0, 14, 30)
    if (kind === 'thumb') { box(-38, -4, 16, 40, 4, true); line(-10, 30, -10, 0, 8, -34, 18, -26, 12, -4, 38, -4, 28, 30, -10, 30) }
    c.restore()
  }

  const fill = (c, color) => { c.fillStyle = color; c.fillRect(-1500, -1500, 5000, 3800) }

  function chatList(c, t) {
    rr(c, 175, 40, 850, 730, 60, '#1d1e24')
    ;['chat', 'game', 'heart', 'music'].forEach((k, i) => pop(c, 95, 130 + i * 130, prog(t, 3.8 + i * .08, 4.4 + i * .08), () => {
      c.shadowColor = '#7b88ff'; c.shadowBlur = 28 * S; rr(c, -52, -52, 104, 104, 34, '#6673f2'); c.shadowBlur = 0; icon(c, k, 0, 0, 68)
    }, -1.9))
    pop(c, 95, 660, prog(t, 4.08, 4.7), () => { rr(c, -50, -50, 100, 100, 34, '#26272e'); icon(c, 'plus', 0, 0, 55, '#5fd38a') }, 2.4)
    text(c, 'Pesan', 230, 95, 38, '#fff', { f: 'Bold', glow: 10 })
    circle(c, 260, 165, 32, '#2b2c34'); icon(c, 'search', 260, 165, 38)
    rr(c, 310, 135, 660, 60, 30, '#2b2c34'); text(c, typed('+ Tambah Teman', t, 3.95, 4.75), 640, 166, 28, '#ddd', { a: 'center' })
    pop(c, 340, 320, prog(t, 3.68, 4.3), () => { rr(c, -110, -100, 220, 200, 30, '#2a1c1f', '#ff5d5d', 5); c.shadowColor = '#ff5d5d'; c.shadowBlur = 25 * S; if (IMG.game) { c.shadowBlur = 0; photo(c, IMG.game, -100, -90, 200, 180, 24) } else icon(c, 'game', 0, 0, 130, '#ff6b6b') })
    pop(c, 590, 320, prog(t, 3.84, 4.45), () => { rr(c, -120, -100, 240, 200, 30, '#292a31'); face(c, IMG.avatar, -55, -40, 40); text(c, T.nama, -95, 30, 28, '#fff', { f: 'Bold' }); text(c, T.game, -95, 66, 22, '#999', { max: 200 }) })
    pop(c, 850, 320, prog(t, 3.98, 4.6), () => { rr(c, -115, -100, 230, 200, 30, '#292a31'); face(c, IMG.avatar, 0, -5, 72) })
    pop(c, 600, 525, prog(t, 3.8, 4.4), () => {
      face(c, IMG.teman, -300, 0, 58); circle(c, -255, 45, 18, '#35d07f')
      text(c, T.nama2, -215, -20, 36, '#fff', { f: 'Bold' }); text(c, `${T.nama2}: mabar yuk`, -215, 28, 28, '#aaa')
    })
    c.save(); c.shadowColor = '#7b88ff'; c.shadowBlur = 40 * S; circle(c, 945, 690, 52, '#6673f2'); c.restore(); icon(c, 'chat', 945, 690, 55)
  }

  function chatRoom(c, t) {
    const sc = smooth(prog(t, 5.5, 6.4)) * 450
    const y = 620 - sc
    c.save(); c.beginPath(); c.rect(-1500, -1500, 4000, 2190); c.clip()
    c.fillStyle = '#44464f'; c.fillRect(20, y - 70, 380, 2); c.fillRect(680, y - 70, 380, 2)
    text(c, T.tanggal, 540, y - 70, 26, '#aaa', { a: 'center' })
    face(c, IMG.avatar, 90, y + 20, 45)
    text(c, T.nama, 160, y, 38, '#fff', { f: 'Bold', glow: 16 })
    text(c, typed(T.chat, t, 4.95, 5.75), 160, y + 48, 30, '#ddd', { max: 700, glow: 8 })
    const p = out3(prog(t, 5.5, 6.15))
    if (p > 0) {
      c.save(); c.translate(360, y + 285); c.scale(.8 + .2 * p, .8 + .2 * p); c.globalAlpha *= p
      c.shadowColor = 'rgba(255,214,165,.75)'; c.shadowBlur = 60 * S; rr(c, -186, -186, 372, 372, 50, '#8a7562'); c.shadowBlur = 0
      photo(c, IMG.foto, -190, -190, 380, 380, 50); c.restore()
    }
    const q = out3(prog(t, 6.64, 6.95))
    if (q > 0) text(c, T.balasan, 170, y + 500 + (1 - q) * 40, 34, '#ddd', { glow: 12, max: 700, alpha: q })
    c.restore()
    const bar = (i, x, fn) => pop(c, x, 750, prog(t, 4.85 + i * .07, 5.45 + i * .07), fn, -2.2)
    bar(0, 75, () => { circle(c, 0, 0, 38, '#2b2c34'); icon(c, 'plus', 0, 0, 45) })
    bar(1, 175, () => { icon(c, 'game', 0, 0, 62); c.shadowColor = '#7b88ff'; c.shadowBlur = 20 * S; circle(c, 33, -28, 12, '#6673f2') })
    bar(2, 270, () => icon(c, 'note', 0, 0, 52))
    rr(c, 325, 712, 720, 76, 38, '#2b2c34'); text(c, 'Pesan', 365, 752, 32, '#999'); icon(c, 'smile', 995, 750, 52)
  }

  const APPS = [['Teman', 'chat', '#25d366'], ['Tonton', 'play', '#ff2d2d'], ['Game', 'game', '#ff4655'], ['Galeri', 'image', '#1877f2'], ['Pesan', 'chat', '#6673f2'], ['Kamera', 'camera', '#e05cc4'], ['Suka', 'heart', '#e60023'], ['Musik', 'music', '#1db954'], ['Film', 'film', '#e50914']]
  const ORDER = [7.17, 7.72, 7.88, 8.0, 8.1, 8.25, 8.35, 8.45, 8.55]
  const IDX = [4, 0, 1, 2, 3, 5, 6, 7, 8]
  const WALL = createCanvas(1480, 1116)
  {
    const c = WALL.getContext('2d')
    if (IMG.wall) photo(c, IMG.wall, 0, 0, 1480, 1116, 0)
    else {
      const g = c.createLinearGradient(0, 0, 0, 1116); g.addColorStop(0, '#08140f'); g.addColorStop(1, '#10342a'); c.fillStyle = g; c.fillRect(0, 0, 1480, 1116)
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(${40 + rnd() * 70},${110 + rnd() * 90},${60 + rnd() * 30},${.25 + rnd() * .6})`; const r = 20 + rnd() * 80; c.beginPath(); c.ellipse(rnd() * 1480, 450 + rnd() * 660, r, r * .45, 0, .35, 6.1); c.fill() }
      for (const [x, y, r] of [[800, 480, 240], [760, 960, 200], [1200, 800, 130], [260, 300, 90]]) { const l = c.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, 'rgba(255,205,90,.95)'); l.addColorStop(.35, 'rgba(255,150,40,.45)'); l.addColorStop(1, 'rgba(255,140,30,0)'); c.fillStyle = l; c.fillRect(x - r, y - r, r * 2, r * 2) }
      for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,230,150,${rnd() * .8})`; c.beginPath(); c.arc(rnd() * 1480, rnd() * 1116, 1 + rnd() * 4, 0, 7); c.fill() }
    }
  }

  function home(c, t) {
    c.drawImage(WALL, -200, -150)
    text(c, typed(T.judulHome, t, 7.4, 8.0), 540, 92, 40, '#fff', { a: 'center', glow: 22, max: 700, alpha: 1 - prog(t, 9.02, 9.14) })
    IDX.forEach((pos, i) => {
      const [name, k, col] = APPS[pos], x = 320 + (pos % 3) * 220, y = 225 + Math.floor(pos / 3) * 200
      const first = i === 0, p = first ? prog(t, 7.0, 7.3) : prog(t, ORDER[i], ORDER[i] + .42)
      const big = first ? 1 + 4 * (1 - out3(prog(t, 7.17, 7.65))) + .7 * (1 - smooth(prog(t, 7.6, 8.15))) : 1
      const row = Math.floor(pos / 3), from = [9.1, 9.03, 8.99][row] + (pos % 3) * .015, ex = smooth(prog(t, from, from + .14))
      if (ex >= 1) return
      pop(c, x, y + ex * 40, p, () => {
        c.scale(big * (1 - .35 * ex), big * (1 - .35 * ex)); c.globalAlpha *= 1 - ex
        if (first) c.rotate(.5 * (1 - smooth(prog(t, 7.17, 8.2))))
        c.shadowColor = col; c.shadowBlur = 55 * S; rr(c, -68, -68, 136, 136, 34, col); c.shadowBlur = 0
        if (IMG.icon[pos]) photo(c, IMG.icon[pos], -68, -68, 136, 136, 34); else icon(c, k, 0, 0, 90)
        text(c, T.apps[pos] || name, 0, 96, 26, '#fff', { a: 'center', max: 190, f: 'Regular', glow: 8, alpha: first ? prog(t, 8.0, 8.3) : 1 })
      }, first ? .8 : -1.6)
    })
  }

  function library(c, t) {
    fill(c, '#0e0e10')
    const open = out3(prog(t, 9.12, 9.7)), h = lerp(230, 760, open)
    c.save(); c.globalAlpha *= 1 - smooth(prog(t, 11.6, 11.95))
    rr(c, 300, 410 - h / 2, 480, h, 40, '#17171a')
    c.beginPath(); c.roundRect(300, 410 - h / 2, 480, h, 40); c.clip()
    const head = out3(prog(t, 9.3, 9.75))
    c.globalAlpha *= head; c.translate(0, (1 - head) * 60)
    face(c, IMG.avatar, 360, 90, 36); text(c, 'Koleksi Kamu', 412, 90, 34, '#fff', { f: 'Bold', glow: 16 })
    ;['Playlist', 'Artis'].forEach((s, i) => { rr(c, 330 + i * 140, 150, 125, 46, 23, '#2a2a30'); text(c, s, 392 + i * 140, 174, 22, '#fff', { a: 'center' }) })
    const rows = ['Lagu yang Disukai', `${T.nama} x ${T.nama2}`, ...T.playlist.slice(0, 3)]
    rows.forEach((s, i) => {
      const p = out3(prog(t, 9.3 + i * .11, 9.85 + i * .11)), y = 225 + i * 115 + (1 - p) * 90
      c.save(); c.globalAlpha *= p
      if (i === 0) { c.shadowColor = '#8b78ff'; c.shadowBlur = 40 * S; rr(c, 330, y, 95, 95, 12, '#5b4bd6'); c.shadowBlur = 0; icon(c, 'heart', 377, y + 47, 50) } else photo(c, IMG.cover[i - 1], 330, y, 95, 95, 12)
      text(c, s, 445, y + 32, 27, '#fff', { f: 'Bold' }); text(c, `Playlist • ${T.nama}`, 445, y + 68, 20, '#999'); c.restore()
    })
    c.restore()

    c.save()
    const card = c.createLinearGradient(900, 80, 1660, 730); card.addColorStop(0, '#0c0c0e'); card.addColorStop(1, '#3b3b40')
    rr(c, 900, 80, 760, 650, 36, card)
    const ui = 1 - smooth(prog(t, 11.55, 11.85))
    c.globalAlpha *= ui
    c.shadowColor = '#f7a531'; c.shadowBlur = 20 * S; circle(c, 945, 125, 20, '#f7a531'); c.shadowBlur = 0
    icon(c, 'music', 945, 125, 26); text(c, 'Lyrics', 980, 126, 26, '#fff', { max: 600 })
    c.fillStyle = '#555'; c.fillRect(1090, 640, 380, 6); c.fillStyle = '#fff'; c.fillRect(1090, 640, 380 * prog(t, 10, 12), 6)
    circle(c, 1280, 690, 25, '#fff'); c.fillStyle = '#111'; c.fillRect(1270, 678, 7, 24); c.fillRect(1283, 678, 7, 24)
    c.restore()

    c.save(); c.letterSpacing = '-2px'
    T.lirik.slice(0, 4).forEach((s, i) => {
      const at = 10.08 + i * .1, p = out3(prog(t, at, at + .6)); if (!p) return
      const e = prog(t, 11.48 + (3 - i) * .04, 12.18 + (3 - i) * .04), dx = 330 * e * e, dy = 620 * e * e * (1.6 - .6 * e)
      if (e >= 1) return
      const side = (i % 2 ? -1 : 1) * (1 - p)
      for (let g = 2; g >= 0; g--) text(c, s, 1280 + side * (260 + g * 70) + dx, 280 + i * 85 + dy, 60, '#fff', { a: 'center', f: 'Bold', alpha: g ? .16 * (1 - p) : smooth(clamp(p * 1.5)), glow: g ? 0 : 20, max: 700 })
    })
    c.restore()
  }

  function videoPage(c, t) {
    rr(c, 0, 0, 1080, 816, 24, '#0f0f0f')
    rr(c, 30, 22, 44, 30, 9, '#14b8a6'); icon(c, 'play', 53, 37, 22); text(c, 'Tonton', 86, 38, 28, '#fff', { f: 'Bold' })
    icon(c, 'video', 900, 38, 40); icon(c, 'heart', 965, 38, 34); icon(c, 'search', 1030, 38, 40)
    c.save(); c.beginPath(); c.rect(90, 75, 900, 465); c.clip()
    const content = n => {
      c.save()
      if (n === 3) { c.translate(540 - 1280 * 1.18, 307 - 405 * 1.18); c.scale(1.18, 1.18); library(c, t - 5.9) }
      else if (n === 2) { c.translate(90, 0); c.scale(.834, .834); library(c, t - 6.45) }
      else if (n === 1) { c.translate(90, 0); c.scale(.834, .834); home(c, Math.min(8.9, t - 7.45)) }
      else {
        c.fillStyle = '#1a1a1a'; c.fillRect(90, 75, 900, 465)
        const z = 1 + .12 * prog(t, 14.34, 15.2); c.translate(540, 310); c.scale(z, z)
        c.shadowColor = 'rgba(255,255,255,.35)'; c.shadowBlur = 34 * S; rr(c, -196, -196, 392, 392, 60, '#666'); c.shadowBlur = 0
        c.filter = 'grayscale(1)'; photo(c, IMG.foto, -200, -200, 400, 400, 60); c.filter = 'none'
      }
      c.restore()
    }
    const cuts = [14.72, 15.82, 16.76]
    const n = cuts.filter(v => t >= v).length, near = cuts.find(v => Math.abs(t - v) < .11)
    if (near !== undefined) c.globalAlpha *= Math.max(.001, smooth(Math.abs(t - near) / .11))
    content(n)
    c.restore()
    text(c, typed(T.video, t, 14.3, 16.5) + '_', 50, 590, 40, '#fff', { glow: 10, max: 980 })
    face(c, IMG.avatar, 90, 690, 45); text(c, T.nama, 155, 675, 34, '#fff', { f: 'Bold' }); text(c, '1,2 rb pengikut', 155, 712, 20, '#999')
    c.save(); c.shadowColor = '#fff'; c.shadowBlur = 30 * S; rr(c, 390, 662, 170, 58, 29, '#fff'); c.restore(); text(c, 'Ikuti', 475, 692, 28, '#111', { a: 'center', f: 'Bold' })
    rr(c, 610, 662, 220, 58, 29, '#262626'); icon(c, 'thumb', 650, 691, 38); text(c, '149 rb', 685, 692, 26)
    rr(c, 860, 662, 190, 58, 29, '#262626'); text(c, 'Bagikan', 955, 692, 26, '#fff', { a: 'center' })
  }

  function player(c, t) {
    c.drawImage(WALL, -200, -150)
    c.save(); c.translate(2760, -150); c.scale(-1, 1); c.drawImage(WALL, 0, 0); c.restore()
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-1500, -1500, 5000, 3800)
    rr(c, 170, 120, 740, 580, 30, 'rgba(22,22,24,.96)')
    circle(c, 215, 75, 24, '#f7a531'); icon(c, 'music', 215, 75, 30); text(c, T.label, 255, 76, 30, '#fff', { max: 600 })
    text(c, T.kata, 540, 410, 66, '#fff', { a: 'center', f: 'Bold', glow: 20, max: 640 })
    c.save(); c.translate(1180, 0); videoPage(c, t); c.restore()
  }

  function comments(c, t) {
    fill(c, '#0d0d0f'); rr(c, 130, 215, 850, 390, 34, '#19191c')
    let x = 180
    c.font = '50px PBold'
    ;[...'Komentar'].forEach((ch, i) => { const p = out3(prog(t, 17.22 + i * .045, 17.62 + i * .045)); text(c, ch, x, 280 + (1 - p) * 75, 50, '#fff', { f: 'Bold', alpha: p, glow: 22 }); c.font = '50px PBold'; x += c.measureText(ch).width })
    pop(c, 925, 275, prog(t, 17.2, 17.8), () => icon(c, 'x', 0, 0, 45), -2.5)
    c.save(); c.shadowColor = '#fff'; c.shadowBlur = 24 * S; rr(c, 180, 340, 170, 68, 14, '#fff'); c.restore()
    text(c, 'Teratas', 265, 375, 28, '#111', { a: 'center', f: 'Bold' }); rr(c, 370, 340, 170, 68, 14, '#29292d'); text(c, 'Terbaru', 455, 375, 28, '#fff', { a: 'center' })
    c.save(); c.shadowColor = '#cfe0ff'; c.shadowBlur = 30 * S; circle(c, 225, 500, 48, '#fff'); c.restore(); face(c, IMG.avatar, 225, 500, 45)
    const second = t >= 18.85
    text(c, second ? typed(T.komentar[1], t, 18.85, 19.75) : typed(T.komentar[0], t, 17.82, 18.55), 300, 500, 40, '#fff', { glow: 8, alpha: 1 - .6 * prog(t, 19.9, 20.3), max: 620 })
    c.fillStyle = '#ccc'; c.fillRect(295, 540, 640, 3)
  }

  function dm(c, t) {
    fill(c, '#fbfbfd')
    c.save(); c.globalAlpha *= smooth(prog(t, 20.45, 20.75)) * Math.max(1 - smooth(prog(t, 21.5, 22.0)), smooth(prog(t, 24.8, 25.25)))
    icon(c, 'left', 225, 60, 48, '#111'); face(c, IMG.avatar, 296, 60, 35)
    text(c, T.nama, 345, 47, 29, '#111', { f: 'Medium', max: 340 }); text(c, 'aktif 15 menit lalu', 345, 80, 20, '#888')
    icon(c, 'phone', 745, 60, 46, '#111'); icon(c, 'video', 840, 60, 52, '#111')
    c.restore()
    const AT = [20.55, 20.96, 21.8, 22.7, 24.1]
    const all = [...T.dmKiri.slice(0, 3).map(v => [v, false]), ...T.dmKanan.slice(0, 2).map(v => [v, true])]
    all.forEach(([v, right], i) => {
      const p = prog(t, AT[i], AT[i] + .5); if (!p) return
      let y = 600
      for (let j = i + 1; j < all.length; j++) y -= 90 * spring(prog(t, AT[j], AT[j] + .5))
      y += 145 * (1 - spring(p))
      c.save(); c.translate(right ? 870 : 218, y); c.letterSpacing = '-1.5px'
      c.font = '30px PRegular'; const w = Math.min(640, c.measureText(v).width) + 58
      rr(c, right ? -w : 0, -34, w, 68, 34, right ? '#323236' : '#8ba8e0'); text(c, v, right ? -w + 29 : 29, 2, 30, '#fff', { max: 640, f: 'Regular' })
      c.restore()
    })
    rr(c, 180, 700, 710, 80, 40, '#f0f0f3'); circle(c, 218, 740, 32, '#5b8def'); icon(c, 'camera', 218, 740, 38)
    ;['mic', 'image', 'smile'].forEach((k, i) => icon(c, k, 700 + i * 70, 740, 48, '#111'))
  }

  const hash = n => { const v = Math.sin(n * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v) }
  function stroke(c, pts, p, width, color) {
    if (p <= 0) return
    const [x0, y0, cx, cy, x1, y1] = pts, N = 40
    const at = u => [(1 - u) ** 2 * x0 + 2 * (1 - u) * u * cx + u * u * x1, (1 - u) ** 2 * y0 + 2 * (1 - u) * u * cy + u * u * y1]
    c.save(); c.strokeStyle = color; c.lineCap = 'round'; c.shadowColor = color; c.shadowBlur = 8 * S
    for (let i = 0; i < Math.ceil(N * p); i++) {
      const a = at(i / N), b = at(Math.min(p, (i + 1) / N))
      c.lineWidth = width * (.25 + .75 * Math.sin(Math.PI * (i + .5) / N))
      c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke()
    }
    c.restore()
  }

  function ending(c, t) {
    fill(c, '#000')
    const beat = Math.exp(-(((t - 26.19) % .349 + .349) % .349) / .09)
    const ab = 11 * prog(t, 28.7, 29.3) * (1 - .5 * prog(t, 29.7, 30.3))
    ;[[T.nama, 305, 26.15], [T.nama2, 775, 26.32]].forEach(([s, x, start], n) => {
      if (t < start) return
      const chars = [...s]
      c.save(); c.translate(x, 408); c.rotate(n ? .04 : -.1)
      c.font = '92px PBoldItalic'
      const wide = chars.map(v => c.measureText(v).width * (v === ' ' ? 1.1 : .9)), total = wide.reduce((a, b) => a + b, 0)
      const fit = Math.min(1, 320 / total); c.scale(fit, fit)
      const step = Math.min(.17, .95 / chars.length)
      const letters = (color, ox = 0, glow = 0, alpha = 1) => {
        let px = -total / 2
        chars.forEach((ch, i) => {
          const w = wide[i], p = out3(prog(t, start + i * step, start + i * step + .34)), h = i + n * 40
          if (p > 0) {
            c.save(); c.translate(px + w / 2 + ox, (hash(h) - .5) * 34 - (1 - p) * 26)
            c.rotate((hash(h + 9) - .5) * .46 + (1 - p) * .5); c.scale(1.25 - .25 * p, (1.25 - .25 * p) * (i ? 1.12 + .42 * hash(h + 3) : 1.65))
            c.globalAlpha *= p * alpha; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'
            if (glow) { c.shadowColor = color; c.shadowBlur = glow * S }
            c.fillText(ch, 0, 0); c.restore()
          }
          px += w
        })
      }
      const rays = n ? Math.sin(Math.PI * prog(t, 27.6, 28.75)) : 0
      if (rays > 0) for (let i = 1; i <= 11; i++) { c.save(); c.scale(1 + i * .08 * rays, 1 + i * .11 * rays); letters('#fff', 0, 0, .15 * rays * (1 - i / 13)); c.restore() }
      const smear = n ? smooth(prog(t, 29.0, 29.9)) : 0
      if (smear > 0) for (let i = -5; i <= 5; i++) if (i) letters(i < 0 ? '#ff8a20' : '#2070ff', i * 13 * smear, 0, .16 * smear)
      if (ab) { c.save(); c.globalCompositeOperation = 'lighter'; letters('#ff2050', -ab, 0, .8); letters('#10d0ff', ab, 0, .8); c.restore() }
      letters('#fff', 0, 24 + 18 * beat, .6); letters('#fff', 0, 5)
      const half = total / 2
      if (n) stroke(c, [-half - 34, 26, 0, 2, half + 40, -20], out3(prog(t, 26.98, 27.3)), 11, '#c93a2b')
      else {
        stroke(c, [half - 40, -52, half + 46, -10, half - 6, 66], out3(prog(t, 27.75, 28.2)), 6, '#ffffff')
        stroke(c, [-half + 4, -50, -half - 26, -24, -half - 34, 2], out3(prog(t, 28.1, 28.35)), 12, '#c93a2b')
        stroke(c, [-half - 34, 2, -half - 14, 50, -half + 22, 72], out3(prog(t, 28.3, 28.55)), 12, '#c93a2b')
        stroke(c, [-half + 8, 76, 0, 66, half + 30, 52], out3(prog(t, 28.5, 29.0)), 10, '#c93a2b')
      }
      c.restore()
    })
  }

  function intro(c, t) {
    fill(c, '#000')
    const at = [.33, 1.47, 2.2, 2.93, 3.67]
    if (t < at[0]) return
    let i = 0; while (i < 3 && t >= at[i + 1]) i++
    const p = out3(prog(t, at[i], at[i] + .3))
    const z = 1 + .09 * prog(t, at[i], at[i + 1]) + (1 - p) * .14
    c.save(); c.translate(540, 408); c.scale(z, z)
    c.save(); c.scale(1.7, .85)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 135)
    g.addColorStop(0, `rgba(255,255,255,${.15 * p})`); g.addColorStop(.45, `rgba(255,255,255,${.055 * p})`); g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g; c.fillRect(-135, -135, 270, 270); c.restore()
    c.transform(1, 0, -.18, 1, 0, 0)
    for (const glow of [44, 16]) text(c, T.intro[i], 0, 0, 33, '#fff', { a: 'center', glow, alpha: p })
    c.restore()
  }

  const SCENES = [
    { a: 0, draw: intro, cam: [[0, 540, 408, 1, 0, 0]] },
    { a: 3.67, draw: chatList, bg: '#141519', cam: [[3.67, 390, 300, 1.75, -.04, .24], [4.21, 535, 395, 1.1, 0, .15], [4.91, 540, 420, .98, .015, .08], [5.2, 540, 430, .96, .02, .06]] },
    { a: 4.91, draw: chatRoom, bg: '#141519', cam: [[4.7, 540, 480, 1.14, .02, .05], [5.6, 510, 470, 1.1, .005, -.03], [6.3, 480, 445, 1.1, -.015, -.07], [6.65, 462, 455, 1.15, -.018, -.06], [7.17, 430, 474, 1.3, .012, 0]] },
    { a: 7.17, draw: home, cam: [[7.17, 540, 420, 1.28, .09, 0], [7.75, 540, 408, 1.02, .01, 0], [8.45, 545, 404, .98, -.015, .05], [9.09, 540, 408, 1.08, .008, -.03], [9.35, 540, 408, 1.14, .012, -.04]] },
    { a: 9.18, draw: library, cam: [[8.85, 540, 380, 1.4, -.03, .09], [9.8, 560, 408, .92, 0, .03], [10.2, 650, 408, .76, 0, -.08], [10.65, 970, 418, .86, .01, -.09], [11.1, 1220, 420, 1.08, 0, -.02], [11.55, 1275, 400, 1.72, -.035, 0], [12.1, 1235, 425, 1.16, .03, .09], [12.75, 1280, 408, 1.02, 0, 0]] },
    { a: 12.75, draw: player, cam: [[12.75, 540, 408, 1.14, 0, 0], [13.45, 720, 408, .94, 0, .07], [14.05, 1560, 402, .83, -.015, .14], [14.65, 1720, 400, .98, 0, .06], [15.7, 1670, 485, 1.2, .012, -.01], [16.4, 1590, 600, 1.52, -.018, -.07], [17.11, 1585, 615, 1.66, 0, -.09], [17.33, 1585, 620, 1.72, 0, -.1]] },
    { a: 17.18, draw: comments, bg: '#0d0d0f', cam: [[16.89, 540, 420, .56, -.03, -.16], [17.45, 540, 410, .68, -.022, -.14], [18.2, 530, 410, .99, .008, -.1], [19.2, 500, 428, 1.18, -.012, -.07], [20.45, 445, 440, 1.42, .025, -.03]] },
    { a: 20.43, draw: dm, bg: '#fbfbfd', light: true, cam: [[20.43, 540, 385, .95, 0, 0], [21.0, 540, 392, 1, 0, 0], [21.6, 530, 358, 1.03, 0, 0], [22.15, 586, 319, 1.2, 0, 0], [22.55, 584, 322, 1.19, 0, .02], [22.95, 579, 553, 1.463, 0.075, 0.02], [23.35, 583, 553, 1.463, 0.075, 0.02], [23.7, 607, 506, 1.34, -0.075, -0.02], [24.6, 607, 506, 1.34, -0.075, -0.02], [25.3, 540, 390, 1, 0, 0], [26.0, 540, 400, .9, 0, 0]] },
    { a: 26.0, draw: ending, cam: [[26.0, 540, 408, .9, 0, 0], [30.4, 540, 408, 1.14, 0, 0]] }
  ]
  const FLASH = [[7.2, .1, .05, .26], [12.667, .034, .15, .05], [20.45, .15, .02, .18]]
  const TRANS = [{ at: 3.67, d: .26 }, { at: 4.91, up: true, d: .56 }, { at: 9.18, d: .26 }, { at: 17.18, d: .36 }]
  const GERAK = [[3.7, 4.55, 22], [4.85, 5.45, 12], [5.5, 6.4, 14], [7.17, 7.65, 70], [7.65, 8.4, 14], [9.0, 9.7, 16], [10.14, 10.95, 45], [11.5, 12.2, 26], [12.2, 12.65, 6], [17.22, 17.8, 16], [20.55, 20.9, 14], [21.8, 22.15, 14], [22.7, 23.0, 14], [24.1, 24.4, 14]]
  const SINAR = new Map([[intro, .9], [chatList, 1], [chatRoom, .65], [home, .82], [library, .85], [player, .65], [comments, 1], [ending, .35]])

  const sceneAt = t => { let s = SCENES[0]; for (const v of SCENES) if (t >= v.a) s = v; return s }

  function camera(s, t) {
    const sum = [0, 0, 0, 0, 0]
    let total = 0
    for (let i = -4; i <= 4; i++) {
      const w = Math.exp(-i * i / 8)
      track(s.cam, t + i * .03).forEach((v, j) => sum[j] += (j === 2 ? Math.log(v) : v) * w)
      total += w
    }
    const [x, y, z, r, tilt] = sum.map(v => v / total)
    const f = s.draw === intro || s.draw === ending ? 0 : 1
    return { x: x + f * 3.5 * Math.sin(t * 1.9), y: y + f * 2.8 * Math.sin(t * 2.5 + 1), z: Math.exp(z), r: r + f * .0035 * Math.sin(t * 1.4 + 2), tilt }
  }

  const M = 1.3
  const big = () => createCanvas(Math.round(OW * M), Math.round(OH * M))
  const layer = createCanvas(OW, OH), wide = big(), stage = createCanvas(OW, OH), mix = createCanvas(OW, OH), accum = createCanvas(OW, OH)
  const small = createCanvas(Math.round(OW / 6), Math.round(OH / 6))
  const A = accum.getContext('2d'), G = stage.getContext('2d'), B = small.getContext('2d'), X = mix.getContext('2d')

  function render(s, t, zoom = 1) {
    const k = camera(s, t), flat = Math.abs(k.tilt) < .004
    const cv = flat ? layer : wide, c = cv.getContext('2d')
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1
    c.fillStyle = s.bg || '#000'; c.fillRect(0, 0, cv.width, cv.height)
    c.save(); c.translate(cv.width / 2, cv.height / 2); c.scale(S, S); c.rotate(k.r); c.scale(k.z * zoom, k.z * zoom); c.translate(-k.x, -k.y)
    s.draw(c, t)
    c.restore()
    if (s.draw === library && t >= 11.66) {
      c.save(); c.translate((cv.width - OW) / 2, (cv.height - OH) / 2); c.scale(S, S)
      const yeah = (keys, a) => { const [x, y, size] = track(keys, t); text(c, T.kata, x, y, size, '#fff', { a: 'center', f: 'Bold', glow: 28, alpha: a, max: 600 }) }
      if (t < 12.34) yeah([[11.66, 90, 120, 60], [11.8, 206, 293, 60], [11.93, 308, 437, 58], [12.07, 355, 505, 58], [12.19, 345, 625, 58], [12.34, 215, 900, 58]], prog(t, 11.66, 11.78))
      if (t >= 12.18) yeah([[12.18, 1070, 120, 12], [12.28, 1003, 307, 24], [12.4, 874, 514, 52], [12.54, 758, 555, 78], [12.68, 735, 590, 84]], prog(t, 12.18, 12.24))
      c.restore()
    }

    if (flat) return layer
    const th = k.tilt * 1.5, sin = Math.sin(th), cos = Math.cos(th), f = 1.8 * OW
    const depth = x => f / (f - x * sin), px = x => OW / 2 + x * cos * depth(x)
    G.fillStyle = s.bg || '#000'; G.fillRect(0, 0, OW, OH)
    const n = 160, sw = wide.width / n
    for (let i = 0; i < n; i++) {
      const x0 = i * sw - wide.width / 2, x1 = x0 + sw, d0 = px(x0), d1 = px(x1), h = wide.height * depth((x0 + x1) / 2)
      if (d1 > 0 && d0 < OW) G.drawImage(wide, i * sw, 0, sw, wide.height, d0, (OH - h) / 2, d1 - d0 + .7, h)
    }
    return stage
  }

  const isGray = (s, t) => s.draw === player && t >= 14.72
  const put = (ctx, img, s, t, y = 0) => { ctx.filter = isGray(s, t) ? 'grayscale(1)' : 'none'; ctx.drawImage(img, 0, y); ctx.filter = 'none' }
  const transAt = t => TRANS.find(v => Math.abs(t - v.at) < v.d / 2)

  function sample(t) {
    const tr = transAt(t)
    X.globalAlpha = 1
    if (!tr) { const s = sceneAt(t); put(X, render(s, t), s, t); return mix }
    const a = sceneAt(tr.at - .01), b = sceneAt(tr.at + .01), p = smooth(prog(t, tr.at - tr.d / 2, tr.at + tr.d / 2))
    X.fillStyle = a.bg || '#000'; X.fillRect(0, 0, OW, OH)
    if (tr.up) {
      put(X, render(a, t), a, t, -OH * .6 * p)
      const img = render(b, t)
      X.globalAlpha = p; put(X, img, b, t, OH * .4 * (1 - p)); X.globalAlpha = 1
    } else {
      if (p < .5) { X.globalAlpha = 1 - smooth(p * 2) * .92; put(X, render(a, t, 1 + .22 * p), a, t) }
      else { X.globalAlpha = .08 + .92 * smooth(p * 2 - 1); put(X, render(b, t, .84 + .16 * p), b, t) }
      X.globalAlpha = 1
    }
    return mix
  }

  function speed(t) {
    const next = t + 1 / FPS, tr = transAt(t), s = sceneAt(t)
    let v = 0
    if (tr) v = (smooth(prog(next, tr.at - tr.d / 2, tr.at + tr.d / 2)) - smooth(prog(t, tr.at - tr.d / 2, tr.at + tr.d / 2))) * H * (tr.up ? 1 : .3)
    if (sceneAt(next) === s) {
      const a = camera(s, t), b = camera(s, next)
      v += Math.hypot((b.x - a.x) * a.z, (b.y - a.y) * a.z) + (Math.abs(b.z / a.z - 1) + Math.abs(b.r - a.r) + Math.abs(b.tilt - a.tilt)) * 500
    }
    for (const [a, b, px] of GERAK) if (t >= a && t < b) v += px * 60 / FPS
    return v
  }

  const vignette = createCanvas(OW, OH)
  {
    const c = vignette.getContext('2d'), g = c.createRadialGradient(OW / 2, OH / 2, OH * .4, OW / 2, OH / 2, OW * .72)
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)'); c.fillStyle = g; c.fillRect(0, 0, OW, OH)
  }

  const lapis = (w, h) => { const cv = createCanvas(w, h); return { cv, c: cv.getContext('2d'), w, h } }
  const terang = lapis(360, 272), dekat = lapis(360, 272), sedang = lapis(180, 136), jauh = lapis(90, 68), lembut = lapis(360, 272), tepi = lapis(360, 272)
  const masker = tepi.c.createRadialGradient(180, 136, 105, 180, 136, 225)
  masker.addColorStop(0, 'rgba(0,0,0,0)'); masker.addColorStop(1, 'rgba(0,0,0,1)')
  const salin = (to, img, filter = 'none') => { to.c.clearRect(0, 0, to.w, to.h); to.c.filter = filter; to.c.drawImage(img, 0, 0, to.w, to.h); to.c.filter = 'none' }

  function softGlow(kuat, gelap) {
    salin(lembut, accum, 'blur(2px)')
    salin(tepi, lembut.cv)
    tepi.c.globalCompositeOperation = 'destination-in'; tepi.c.fillStyle = masker; tepi.c.fillRect(0, 0, 360, 272); tepi.c.globalCompositeOperation = 'source-over'
    A.drawImage(tepi.cv, 0, 0, OW, OH)
    A.globalAlpha = (gelap ? .2 : .1) * Math.min(1, GLOW); A.drawImage(lembut.cv, 0, 0, OW, OH); A.globalAlpha = 1
    if (!gelap || !(kuat > 0)) return
    salin(terang, accum, 'brightness(0.79) contrast(2.15)')
    salin(sedang, terang.cv, 'blur(4px)')
    salin(jauh, sedang.cv, 'blur(5px)')
    salin(dekat, terang.cv, 'blur(4px)')
    dekat.c.globalCompositeOperation = 'screen'
    dekat.c.globalAlpha = .85; dekat.c.drawImage(sedang.cv, 0, 0, 360, 272)
    dekat.c.globalAlpha = .9; dekat.c.drawImage(jauh.cv, 0, 0, 360, 272)
    dekat.c.globalAlpha = 1; dekat.c.globalCompositeOperation = 'source-over'
    A.globalCompositeOperation = 'screen'
    for (let sisa = .5 * kuat; sisa > 0; sisa -= 1) { A.globalAlpha = Math.min(1, sisa); A.drawImage(dekat.cv, 0, 0, OW, OH) }
    A.globalCompositeOperation = 'source-over'; A.globalAlpha = 1
  }

  function frame(t) {
    const s = sceneAt(t), n = Math.max(1, Math.min(BLUR > 1 ? BLUR : 1, Math.ceil(speed(t) / 3.5)))
    for (let i = 0; i < n; i++) {
      A.globalAlpha = 1 / (i + 1); A.drawImage(sample(t + i / n * .75 / FPS), 0, 0)
    }
    A.globalAlpha = 1
    const ledak = s.draw === comments ? 1 + 2.2 * in3(prog(t, 20.15, 20.43)) : 1
    if (GLOW > 0) softGlow((SINAR.get(s.draw) || 0) * GLOW * ledak, !s.light)
    if (!s.light) A.drawImage(vignette, 0, 0)
    let flash = 0
    for (const [at, naik, tahan, turun] of FLASH) {
      const v = t < at ? smooth(prog(t, at - naik, at)) : 1 - smooth(prog(t, at + tahan, at + tahan + turun))
      flash = Math.max(flash, v)
    }
    if (flash > .01) { A.fillStyle = `rgba(255,255,255,${flash})`; A.fillRect(0, 0, OW, OH) }
    const dark = t >= 29.9 ? prog(t, 29.9, 30.4) : t > 25.9 && t < 26 ? smooth(prog(t, 25.9, 25.99)) : 0
    if (dark) { A.fillStyle = `rgba(0,0,0,${dark})`; A.fillRect(0, 0, OW, OH) }
    return accum
  }

  if (SHOT) {
    for (const t of SHOT.split(',')) fs.writeFileSync(OUT.replace(/\.\w+$/, '') + `_${t}.png`, frame(+t).toBuffer('image/png'))
    process.exit(0)
  }

  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${OW}x${OH}`, '-r', String(FPS), '-i', 'pipe:0',
    '-ss', String(FROM), '-i', AUDIO, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20',
    '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-af', `afade=t=out:st=${Math.max(0, DUR - FROM - .6)}:d=0.6`, '-t', String(DUR - FROM), '-movflags', '+faststart', OUT],
    { stdio: ['pipe', 'inherit', 'inherit'] })
  const total = Math.round((DUR - FROM) * FPS)
  for (let i = 0; i < total; i++) {
    if (!ff.stdin.write(frame(FROM + i / FPS).data())) await once(ff.stdin, 'drain')
    if (i % (FPS * 5) === 0) console.log(`render ${Math.round(i / total * 100)}%`)
  }
  ff.stdin.end()
  const [code] = await once(ff, 'close')
  if (code) process.exit(code)
  console.log('selesai: ' + OUT)
}

if (process.argv[1] && path.resolve(process.argv[1]) === SELF) {
  renderVideo().catch(e => { console.error(e.message || e); process.exit(1) })
}
