/*
 * Name = Typography 3
 * Creator = Sinjuganteng
 * Bot = NAHIDA AI
 * Note = Jgn hps wm mmk
*/

import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import { downloadContentFromMessage } from '@whiskeysockets/baileys'
import { spawn } from 'child_process'
import { once } from 'events'
import fs from 'fs'
import os from 'os'
import path from 'path'

const ASSET_BASE = 'https://raw.githubusercontent.com/boswayu77-del/intinyagitu/main/gatau%20intinya%20gitu/assets/typography3'
const CACHE_DIR = path.join(process.cwd(), 'tmp', 'typography3_assets')

const OUT_W = 960
const FPS = 30
const FOKUS = 1663
const UKURAN_TEKS = 3
const REDUP = { foto1: 0.45, foto3: 0.25 }

const W = 1920
const H = 1080
const S = OUT_W / W
const OUT_H = Math.round(H * S)
const ASET = { b28e: 'kertas', '26cf': 'gelap', '33fe': 'beton', '075c': 'spotify', 1000: 'foto1', 9805: 'foto2', '0f43': 'foto3' }

const FONT = {
  'Autography.ttf': 'sub-sambung.ttf',
  'Overthink.ttf': 'sub-tulis.ttf',
  'Shakies-Web-PS.ttf': 'sub-tulis.ttf',
  'Copeland.ttf': 'sub-sambung.ttf',
  'NutgameDEMO-Bold.ttf': 'sub-tebal.ttf',
  Roboto: 'sub-roboto.ttf'
}

const ASSET_FILES = [
  'lagu.m4a',
  'preset.xml',
  'aset/beton.jpg',
  'aset/foto1.jpg',
  'aset/foto2.jpg',
  'aset/foto3.jpg',
  'aset/gelap.jpg',
  'aset/kertas.jpg',
  'aset/spotify.jpg',
  'aset/vignet.png',
  'aset/teks/importednameAutography_20_she.png',
  'aset/teks/importednameAutography_24_she.png',
  'aset/teks/importednameCopeland_20_she.png',
  'aset/teks/importednameNutgameDEMOBold_20_she.png',
  'aset/teks/importednameOverthink_18_hes.png',
  'aset/teks/importednameOverthink_20_she.png',
  'aset/teks/importednameShakiesWebPS_24_she.png',
  'aset/teks/teks.json',
  'fonts/sub-roboto.ttf',
  'fonts/sub-sambung.ttf',
  'fonts/sub-tebal.ttf',
  'fonts/sub-tulis.ttf'
]

let fontsLoaded = false
const famili = {}

function boldTitle(text) {
  const map = {
    A: '𝗔', B: '𝗕', C: '𝗖', D: '𝗗', E: '𝗘', F: '𝗙', G: '𝗚', H: '𝗛', I: '𝗜', J: '𝗝', K: '𝗞', L: '𝗟', M: '𝗠',
    N: '𝗡', O: '𝗢', P: '𝗣', Q: '𝗤', R: '𝗥', S: '𝗦', T: '𝗧', U: '𝗨', V: '𝗩', W: '𝗪', X: '𝗫', Y: '𝗬', Z: '𝗭',
    a: '𝗮', b: '𝗯', c: '𝗰', d: '𝗱', e: '𝗲', f: '𝗳', g: '𝗴', h: '𝗵', i: '𝗶', j: '𝗷', k: '𝗸', l: '𝗹', m: '𝗺',
    n: '𝗻', o: '𝗼', p: '𝗽', q: '𝗾', r: '𝗿', s: '𝘀', t: '𝘁', u: '𝘂', v: '𝘃', w: '𝘄', x: '𝘅', y: '𝘆', z: '𝘇',
    0: '𝟬', 1: '𝟭', 2: '𝟮', 3: '𝟯', 4: '𝟰', 5: '𝟱', 6: '𝟲', 7: '𝟳', 8: '𝟴', 9: '𝟵'
  }
  return String(text || '').split('').map(c => map[c] || c).join('')
}

function sc(text) {
  const map = {
    a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ',
    n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ'
  }
  return String(text || '').toLowerCase().split('').map(c => map[c] || c).join('')
}

function resolveQuoted(m) {
  return (m && m.raw) ? m.raw : m
}

async function safeReact(sock, m, emoji) {
  try {
    const key = (m && m.raw && m.raw.key) ? m.raw.key : (m && m.key ? m.key : null)
    if (sock && m && m.chat && key) {
      await sock.sendMessage(m.chat, { react: { text: emoji, key } })
    }
  } catch {}
}

function unwrapMessage(msg) {
  let cur = msg
  while (cur) {
    if (cur.ephemeralMessage && cur.ephemeralMessage.message) { cur = cur.ephemeralMessage.message; continue }
    if (cur.viewOnceMessage && cur.viewOnceMessage.message) { cur = cur.viewOnceMessage.message; continue }
    if (cur.viewOnceMessageV2 && cur.viewOnceMessageV2.message) { cur = cur.viewOnceMessageV2.message; continue }
    if (cur.documentWithCaptionMessage && cur.documentWithCaptionMessage.message) { cur = cur.documentWithCaptionMessage.message; continue }
    break
  }
  return cur || null
}

async function downloadBaileysMedia(mediaObj, type) {
  const stream = await downloadContentFromMessage(mediaObj, type)
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  return Buffer.concat(chunks)
}

async function extractImageBuffer(m) {
  try {
    const qmsg = unwrapMessage(m && m.quoted && m.quoted.message)
    if (qmsg && qmsg.imageMessage) return await downloadBaileysMedia(qmsg.imageMessage, 'image')
    const mmsg = unwrapMessage(m && m.raw && m.raw.message)
    if (mmsg && mmsg.imageMessage) return await downloadBaileysMedia(mmsg.imageMessage, 'image')
    const q = m && m.quoted ? m.quoted : null
    const qMime = (q && (q.mimetype || (q.msg && q.msg.mimetype))) ? (q.mimetype || q.msg.mimetype) : ''
    if (q && /^image\//.test(qMime) && typeof q.download === 'function') return await q.download()
    const mMime = (m && (m.mimetype || (m.msg && m.msg.mimetype))) ? (m.mimetype || m.msg.mimetype) : ''
    if (m && /^image\//.test(mMime) && typeof m.download === 'function') return await m.download()
  } catch {}
  return null
}

async function ensureAsset(relPath) {
  const target = path.join(CACHE_DIR, relPath)
  if (fs.existsSync(target) && fs.statSync(target).size > 0) return target
  const localAlt = path.join(process.cwd(), 'mograph', relPath)
  if (fs.existsSync(localAlt) && fs.statSync(localAlt).size > 0) return localAlt
  fs.mkdirSync(path.dirname(target), { recursive: true })
  const base = ASSET_BASE.replace(/\/+$/, '')
  const url = `${base}/${relPath.split('/').map(encodeURIComponent).join('/')}`
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw new Error(`Aset gagal diunduh (${res.status}): ${relPath}`)
  const ct = String(res.headers.get('content-type') || '').toLowerCase()
  if (ct.includes('text/html')) throw new Error(`URL aset mengembalikan HTML, pastikan link raw GitHub benar: ${relPath}`)
  const buf = Buffer.from(await res.arrayBuffer())
  if (!buf.length) throw new Error(`Aset kosong: ${relPath}`)
  fs.writeFileSync(target, buf)
  return target
}

async function ensureAllAssets() {
  const map = {}
  const batchSize = 6
  for (let i = 0; i < ASSET_FILES.length; i += batchSize) {
    const batch = ASSET_FILES.slice(i, i + batchSize)
    const results = await Promise.all(batch.map(async rel => [rel, await ensureAsset(rel)]))
    for (const [rel, full] of results) map[rel] = full
  }
  if (!fontsLoaded) {
    for (const [asli, ganti] of Object.entries(FONT)) {
      const fileAsli = path.join(CACHE_DIR, 'fonts', asli)
      const nama = 'mg_' + asli.replace(/\W/g, '')
      const adaAsli = fs.existsSync(fileAsli)
      const fontFile = adaAsli ? fileAsli : map[`fonts/${ganti}`]
      GlobalFonts.registerFromPath(fontFile, nama)
      famili[asli] = {
        nama,
        berat: asli === 'Roboto' ? '700 ' : '',
        geser: asli.startsWith('Nutgame') && !adaAsli ? 0.12 : 0,
        rapat: asli.startsWith('Nutgame') && !adaAsli ? 0.78 : 1
      }
    }
    fontsLoaded = true
  }
  return map
}

const unesc = s => s.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

function parseXML(src) {
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<\/[\w:-]+\s*>|<([\w:-]+)((?:\s+[\w:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g
  const root = { tag: '#', a: {}, c: [], text: '' }
  const stack = [root]
  let m
  while ((m = re.exec(src))) {
    if (m[1]) {
      const node = { tag: m[1], a: {}, c: [], text: '' }
      for (const x of m[2].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
        node.a[x[1]] = unesc(x[2] !== undefined ? x[2] : x[3])
      }
      stack[stack.length - 1].c.push(node)
      if (!m[3]) stack.push(node)
    } else if (m[4]) {
      stack[stack.length - 1].text += unesc(m[4])
    } else if (m[0].startsWith('</')) {
      stack.pop()
    }
  }
  return root.c.find(n => n.tag === 'scene')
}

const kid = (n, tag) => (n && n.c ? n.c.find(x => x.tag === tag) : undefined)
const nums = s => s.split(',').map(Number)

function ease(e, p) {
  if (!e) return p
  if (e.startsWith('step')) return p < 1 ? 0 : 1
  const [x1, y1, x2, y2] = e.split(' ').slice(1).map(Number)
  const bez = (t, a, b) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3
  let lo = 0
  let hi = 1
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2
    bez(mid, x1, x2) < p ? (lo = mid) : (hi = mid)
  }
  return bez(lo, y1, y2)
}

function val(el, u, def) {
  if (!el) return def
  if (el.a.value !== undefined) return nums(el.a.value)
  const k = el.c.filter(x => x.tag === 'kf').map(x => ({ t: +x.a.t, v: nums(x.a.v), e: x.a.e })).sort((a, b) => a.t - b.t)
  if (!k.length) return def
  if (u <= k[0].t) return k[0].v
  const i = k.findIndex(x => x.t > u)
  if (i < 0) return k[k.length - 1].v
  const a = k[i - 1]
  const b = k[i]
  const p = ease(b.e, (u - a.t) / (b.t - a.t))
  return a.v.map((v, j) => v + (b.v[j] - v) * p)
}

const progres = (n, t) => (t - +n.a.startTime) / (+n.a.endTime - +n.a.startTime)

function transform(n, t) {
  const tr = kid(n, 'transform')
  const u = progres(n, t)
  return {
    loc: val(kid(tr, 'location'), u, null),
    piv: val(kid(tr, 'pivot'), u, [0, 0]),
    sc: val(kid(tr, 'scale'), u, [1, 1]),
    rot: val(kid(tr, 'rotation'), u, [0])[0],
    op: val(kid(tr, 'opacity'), u, [1])[0]
  }
}

const efek = (n, nama) => n.c.find(x => x.tag === 'effect' && x.a.id.endsWith('.' + nama))
const prop = (fx, nama, u, def) => val(fx && fx.c ? fx.c.find(p => p.a.name === nama) : null, u, def)
const warna = s => {
  const h = s.slice(1)
  return `rgba(${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${parseInt(h.slice(6, 8), 16)},${parseInt(h.slice(0, 2), 16) / 255})`
}

function dunia(n, t, byId, z0 = 0) {
  const me = transform(n, t)
  const loc = me.loc !== null && me.loc !== undefined ? me.loc : (n.a.parent ? [0, 0, 0] : [W / 2, H / 2, 0])
  const lx = loc[0]
  const ly = loc[1]
  const lz = loc[2] !== undefined ? loc[2] : 0
  let x = lx + me.piv[0]
  let y = ly + me.piv[1]
  let z = lz + z0
  let rot = me.rot
  for (let p = byId.get(n.a.parent); p; p = byId.get(p.a.parent)) {
    const q = transform(p, t)
    const qloc = q.loc !== null && q.loc !== undefined ? q.loc : [0, 0, 0]
    const px = qloc[0]
    const py = qloc[1]
    const pz = qloc[2] !== undefined ? qloc[2] : 0
    const r = q.rot * Math.PI / 180
    const nx = px + x * Math.cos(r) - y * Math.sin(r)
    const ny = py + x * Math.sin(r) + y * Math.cos(r)
    x = nx
    y = ny
    z += pz
    rot += q.rot
  }
  return { loc: me.loc, piv: me.piv, sc: me.sc, op: me.op, x, y, z, rot }
}

function gambarShape(ctx, n, img, skala) {
  const [w, h] = nums(n.c.find(p => p.tag === 'property' && p.a.name === 'size').a.value).map(v => v * 2)
  const radius = n.c.find(p => p.a.name === 'cornerRadius')
  ctx.beginPath()
  if (radius) ctx.roundRect(-w / 2, -h / 2, w, h, +radius.a.value * 2)
  else ctx.rect(-w / 2, -h / 2, w, h)
  const blur = efek(n, 'gaussianblur')
  if (blur) ctx.filter = `blur(${(prop(blur, 'strength', 0, [0])[0] * 150 * skala).toFixed(1)}px)`
  if (n.a.fillType === 'media' && img) {
    ctx.clip()
    const k = Math.max(w / img.width, h / img.height)
    ctx.drawImage(img, -img.width * k / 2, -img.height * k / 2, img.width * k, img.height * k)
    const redup = REDUP[ASET[n.a.fillImage.slice(7, 11)]]
    if (redup) {
      ctx.fillStyle = `rgba(0,0,0,${redup})`
      ctx.fillRect(-w / 2, -h / 2, w, h)
    }
  } else {
    const fillNode = kid(n, 'fillColor')
    const isi = fillNode && fillNode.a ? fillNode.a.value : null
    if (isi) {
      ctx.fillStyle = warna(isi)
    } else {
      const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2)
      g.addColorStop(0, '#ffffff')
      g.addColorStop(1, '#c9d3e8')
      ctx.fillStyle = g
    }
    ctx.fill()
  }
}

function gambarTeks(ctx, n, t, skala, aset) {
  const kunci = `${n.a.font.split(/[\/:]/).pop().split('.')[0]}_${n.a.size.slice(0, 2)}_${kid(n, 'content').text.trim().slice(0, 4)}`.replace(/[^\w]/g, '')
  const cetak = aset.teks[kunci]
  if (cetak && !aset.asli(n.a.font)) {
    const u = progres(n, t)
    const fx = efek(n, 'progress')
    const a = prop(fx, 'start', u, [0])[0] / 100
    const z = prop(fx, 'end', u, [100])[0] / 100
    if (z <= a) return
    ctx.save()
    ctx.beginPath()
    ctx.rect(cetak.x + cetak.w * a, cetak.y, cetak.w * (z - a), cetak.h)
    ctx.clip()
    ctx.drawImage(cetak.img, cetak.x, cetak.y, cetak.w, cetak.h)
    ctx.restore()
    return
  }
  const fKey = Object.keys(famili).find(k => n.a.font.includes(k))
  const f = fKey ? famili[fKey] : famili.Roboto
  const isi = kid(n, 'content').text
  const ukuran = +n.a.size * UKURAN_TEKS
  const rapat = f.rapat !== undefined ? f.rapat : 1
  const lebar = +n.a.wrapWidth / rapat
  ctx.font = `${f.berat}${ukuran}px ${f.nama}`
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  const fillNode = kid(n, 'fillColor')
  const isiWarna = fillNode && fillNode.a && fillNode.a.value ? fillNode.a.value : '#ffffffff'
  ctx.fillStyle = warna(/^#fff[0-9a-f]0[0-4]0[0-4]$/i.test(isiWarna) ? '#fff5313a' : isiWarna === '#ff000000' ? '#ff262222' : isiWarna)
  const bayang = kid(n, 'shadow')
  const besar = kid(bayang, 'size')
  if (besar) {
    const offNode = kid(bayang, 'offset')
    const [ox, oy] = nums(offNode && offNode.a && offNode.a.value ? offNode.a.value : '0,0')
    ctx.shadowColor = 'rgba(0,0,0,0.45)'
    ctx.shadowBlur = +besar.a.value * skala
    ctx.shadowOffsetX = ox * skala
    ctx.shadowOffsetY = oy * skala
  }
  ctx.scale(rapat, 1)
  const baris = []
  for (const para of isi.split('\n')) {
    let b = ''
    for (const kata of para.trim().split(/\s+/)) {
      const coba = b ? b + ' ' + kata : kata
      if (b && ctx.measureText(coba).width > lebar) {
        baris.push(b)
        b = kata
      } else {
        b = coba
      }
    }
    baris.push(b)
  }
  const fx = efek(n, 'progress')
  const u = progres(n, t)
  const total = baris.join('').length
  const awal = Math.round(total * prop(fx, 'start', u, [0])[0] / 100)
  const akhir = Math.round(total * prop(fx, 'end', u, [100])[0] / 100)
  let pos = 0
  const geser = f.geser !== undefined ? f.geser : 0
  baris.forEach((b, i) => {
    const x = n.a.align === 'center' ? -ctx.measureText(b).width / 2 : -lebar / 2
    const a = Math.max(0, awal - pos)
    const z = Math.max(0, akhir - pos)
    const y = (i - (baris.length - 1) / 2) * ukuran * 1.18 + geser * ukuran
    if (z > a) ctx.fillText(b.slice(a, z), x + ctx.measureText(b.slice(0, a)).width, y)
    pos += b.length
  })
}

function curl(ctx, lapis, cx, cy, setengah, p) {
  const a = 38 * Math.PI / 180
  const dx = Math.cos(a)
  const dy = Math.sin(a)
  const R = setengah * (dx + dy)
  const batas = R - p * 2 * R
  const k = cx * dx + cy * dy + batas
  const sisi = arah => {
    const qx = cx + dx * batas
    const qy = cy + dy * batas
    const L = 3000
    ctx.beginPath()
    const t = setengah * 0.9
    const lengkung = setengah * 0.35 * Math.min(1, p * 5)
    ctx.moveTo(qx - dy * L, qy + dx * L)
    ctx.lineTo(qx - dy * t, qy + dx * t)
    ctx.quadraticCurveTo(qx + dx * lengkung, qy + dy * lengkung, qx + dy * t, qy - dx * t)
    ctx.lineTo(qx + dy * L, qy - dx * L)
    ctx.lineTo(qx + dy * L + arah * dx * L, qy - dx * L + arah * dy * L)
    ctx.lineTo(qx - dy * L + arah * dx * L, qy + dx * L + arah * dy * L)
    ctx.clip()
  }
  ctx.save()
  sisi(-1)
  ctx.drawImage(lapis, 0, 0)
  ctx.restore()
  const balik = createCanvas(lapis.width, lapis.height)
  const b = balik.getContext('2d')
  b.drawImage(lapis, 0, 0)
  b.globalCompositeOperation = 'source-in'
  const g = b.createLinearGradient(cx + dx * batas, cy + dy * batas, cx + dx * R, cy + dy * R)
  g.addColorStop(0, '#2b2b30')
  g.addColorStop(0.18, '#ffffff')
  g.addColorStop(0.5, '#8d93a3')
  g.addColorStop(1, '#3a3c44')
  b.fillStyle = g
  b.fillRect(0, 0, balik.width, balik.height)
  ctx.save()
  ctx.setTransform(1 - 2 * dx * dx, -2 * dx * dy, -2 * dx * dy, 1 - 2 * dy * dy, 2 * k * dx, 2 * k * dy)
  sisi(1)
  ctx.shadowColor = 'rgba(0,0,0,0.6)'
  ctx.shadowBlur = 14
  ctx.drawImage(balik, 0, 0)
  ctx.restore()
}

function gambarLayer(ctx, n, t, aset, byId) {
  if (!['shape', 'text', 'embedScene'].includes(n.tag) || t < +n.a.startTime || t >= +n.a.endTime) return
  const media = n.a.fillType === 'media' ? ASET[n.a.fillImage.slice(7, 11)] : null
  if (media === 'kertas' || media === 'gelap') return ctx.drawImage(aset.img[media], 0, 0, OUT_W, OUT_H)
  const w = dunia(n, t, byId)
  if (w.op <= 0.001 || FOKUS + w.z < 60) return
  if (efek(n, 'lift')) {
    ctx.save()
    ctx.globalAlpha = w.op
    ctx.filter = `blur(${prop(efek(n, 'gaussianblur'), 'strength', 0, [0])[0] * 160 * S}px)`
    ctx.drawImage(ctx.canvas, 0, 0)
    ctx.restore()
    return
  }
  const fillNode = kid(n, 'fillColor')
  const fillVal = fillNode && fillNode.a ? fillNode.a.value : null
  if (fillVal === '#ff6085a2') return
  if (fillVal === '#ffffd07e') w.op *= 0.7
  const f = FOKUS / (FOKUS + w.z)
  const line = efek(n, 'line')
  const jumlah = line ? prop(line, 'count', 0, [1])[0] : 1
  const geser = line ? prop(line, 'position', 0, [0, 0]) : [0, 0]

  for (let i = 0; i < jumlah; i++) {
    const g = jumlah > 1 ? i / (jumlah - 1) : 0
    const sx = (W / 2 + (w.x + geser[0] * g - W / 2) * f) * S
    const sy = (H / 2 + (w.y + geser[1] * g - H / 2) * f) * S
    const atur = c => {
      c.translate(sx, sy)
      c.rotate(w.rot * Math.PI / 180)
      c.scale(w.sc[0] * f * S, w.sc[1] * f * S)
      c.translate(-w.piv[0], -w.piv[1])
      c.globalAlpha *= w.op
    }
    const skala = f * S
    if (n.tag === 'embedScene') {
      const fx = efek(n, 'pagecurl')
      const p = fx ? prop(fx, 'progress', progres(n, t), [0])[0] : 0
      const target = p > 0.002 ? createCanvas(OUT_W, OUT_H) : null
      const c = target ? target.getContext('2d') : ctx
      c.save()
      atur(c)
      c.translate(-W / 2, -H / 2)
      const lokal = t - +n.a.startTime
      let fi = 1
      for (const anak of kid(n, 'scene').c) {
        if (lokal < +anak.a.startTime || lokal >= +anak.a.endTime) continue
        const q = transform(anak, lokal)
        const qloc = q.loc !== null && q.loc !== undefined ? q.loc : [W / 2, H / 2, 0]
        const ax = qloc[0]
        const ay = qloc[1]
        const az = qloc[2] !== undefined ? qloc[2] : 0
        fi = FOKUS / (FOKUS + az)
        c.save()
        c.translate(W / 2 + (ax - W / 2) * fi, H / 2 + (ay - H / 2) * fi)
        c.rotate(q.rot * Math.PI / 180)
        c.scale(q.sc[0] * fi, q.sc[1] * fi)
        c.globalAlpha *= q.op
        if (anak.tag === 'text') {
          gambarTeks(c, anak, lokal, skala * fi, aset)
        } else {
          const anakKey = anak.a && anak.a.fillImage ? ASET[anak.a.fillImage.slice(7, 11)] : null
          gambarShape(c, anak, anakKey ? aset.img[anakKey] : null, skala * fi)
        }
        c.restore()
      }
      c.restore()
      if (target) curl(ctx, target, sx, sy, 243 * w.sc[0] * fi * f * S, p * 0.55)
    } else {
      ctx.save()
      atur(ctx)
      if (n.tag === 'text') gambarTeks(ctx, n, t, skala, aset)
      else gambarShape(ctx, n, aset.img[media], skala)
      ctx.restore()
    }
  }
}

async function siapkan(foto, assetMap) {
  const scene = parseXML(fs.readFileSync(assetMap['preset.xml'], 'utf8'))
  const muat = async rel => {
    const p = assetMap[rel]
    return p && fs.existsSync(p) ? loadImage(p) : null
  }
  const img = {}
  for (const nama of Object.values(ASET)) img[nama] = await muat(`aset/${nama}.jpg`)
  if (foto.length) {
    const user = await Promise.all(foto.slice(0, 3).map(f => loadImage(f)))
    for (let i = 0; i < 3; i++) img['foto' + (i + 1)] = user[i % user.length]
  }
  const teks = {}
  const fileTeks = assetMap['aset/teks/teks.json']
  if (fileTeks && fs.existsSync(fileTeks)) {
    const parsedTeks = JSON.parse(fs.readFileSync(fileTeks, 'utf8'))
    for (const [k, v] of Object.entries(parsedTeks)) {
      teks[k] = { x: v.x, y: v.y, w: v.w, h: v.h, img: await muat(`aset/teks/${k}.png`) }
    }
  }
  const asli = font => Object.keys(FONT).some(k => font.includes(k) && fs.existsSync(path.join(CACHE_DIR, 'fonts', k)))
  const aset = { img, teks, asli }
  const vignet = await muat('aset/vignet.png')
  const byId = new Map(scene.c.filter(n => n.a.id).map(n => [n.a.id, n]))

  const canvas = createCanvas(OUT_W, OUT_H)
  const ctx = canvas.getContext('2d')
  const tepi = createCanvas(OUT_W, OUT_H)
  const tx = tepi.getContext('2d')
  const masker = tx.createRadialGradient(OUT_W / 2, OUT_H / 2, OUT_H * 0.55, OUT_W / 2, OUT_H / 2, OUT_W * 0.56)
  masker.addColorStop(0, 'rgba(0,0,0,0)')
  masker.addColorStop(1, '#000')
  const blurTepi = () => {
    tx.globalCompositeOperation = 'copy'
    tx.filter = `blur(${5 * S}px)`
    tx.drawImage(canvas, 0, 0)
    tx.filter = 'none'
    tx.globalCompositeOperation = 'destination-in'
    tx.fillStyle = masker
    tx.fillRect(0, 0, OUT_W, OUT_H)
    ctx.drawImage(tepi, 0, 0)
  }
  const frame = t => {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, OUT_W, OUT_H)
    const urut = scene.c
      .filter(n => ['shape', 'text', 'embedScene'].includes(n.tag) && t >= +n.a.startTime && t < +n.a.endTime)
      .map(n => ({ n, z: dunia(n, t, byId).z }))
      .sort((a, b) => b.z - a.z)
    for (const { n } of urut) gambarLayer(ctx, n, t, aset, byId)
    blurTepi()
    if (vignet && t >= 8900) ctx.drawImage(vignet, 0, 0, OUT_W, OUT_H)
    const pudar = Math.min(1, Math.max(0, (t - 24150) / 700))
    if (pudar) {
      ctx.save()
      ctx.globalAlpha = pudar
      ctx.drawImage(img.gelap, 0, 0, OUT_W, OUT_H)
      ctx.restore()
    }
    return canvas
  }
  return { frame, durasi: +scene.a.totalTime }
}

async function renderTypography3(foto, output) {
  const assetMap = await ensureAllAssets()
  const { frame, durasi } = await siapkan(foto, assetMap)
  const ff = spawn('ffmpeg', [
    '-v', 'error', '-y',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${OUT_W}x${OUT_H}`, '-r', String(FPS), '-i', 'pipe:0',
    '-i', assetMap['lagu.m4a'],
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p',
    '-c:a', 'copy', '-shortest', '-movflags', '+faststart', output
  ])
  let err = ''
  ff.stderr.on('data', d => (err += d))
  ff.stdin.on('error', () => {})
  const selesai = new Promise((ok, gagal) => {
    ff.on('error', gagal)
    ff.on('close', kode => (kode === 0 ? ok(output) : gagal(new Error(err || 'ffmpeg gagal'))))
  })
  selesai.catch(() => {})
  const total = Math.floor(durasi * FPS / 1000)
  for (let i = 0; i < total; i++) {
    if (ff.exitCode !== null) break
    if (!ff.stdin.write(Buffer.from(frame(i * 1000 / FPS).data()))) {
      await Promise.race([once(ff.stdin, 'drain'), selesai])
    }
    if (i % 5 === 0) await new Promise(setImmediate)
  }
  ff.stdin.end()
  return selesai
}

let sibuk = false

const handler = async (m, ctx = {}) => {
  const sock = ctx.sock || ctx.conn || global.mainSock || null
  const prefix = ctx.prefix || ctx.usedPrefix || m.prefix || '.'
  const command = ctx.command || m.command || 'typography3'
  const rawInput = ctx.text !== undefined ? ctx.text : String(m.text || '').replace(/^\S+\s*/, '')
  const input = String(rawInput || '').trim()
  const quotedObj = resolveQuoted(m)
  const say = text => sock.sendMessage(m.chat, { text }, { quoted: quotedObj })

  if (input.toLowerCase() === 'clear') {
    fs.rmSync(CACHE_DIR, { recursive: true, force: true })
    fontsLoaded = false
    await safeReact(sock, m, '✅')
    return say(`${boldTitle('Typography 3')}\n${sc('cache aset berhasil dibersihkan')}`)
  }

  const urls = input.split(/[\s|]+/).map(v => v.trim()).filter(v => /^https?:\/\//i.test(v))
  const imgBuf = await extractImageBuffer(m)

  if (!urls.length && !imgBuf) {
    await safeReact(sock, m, '🌿')
    return say(
      `${boldTitle('Typography 3')}\n` +
      `${sc('line without a hook preset')}\n\n` +
      `Kirim atau reply foto dengan ${prefix}${command}, atau masukkan 1 sampai 3 URL foto:\n` +
      `${prefix}${command} url1|url2|url3\n\n` +
      `${sc('opsi tambahan:')}\n` +
      `${prefix}${command} clear untuk bersihkan cache aset`
    )
  }

  if (sibuk) {
    await safeReact(sock, m, '⏳')
    return say('Masih ada render lain yang jalan, tunggu sebentar ya.')
  }

  sibuk = true
  const out = path.join(os.tmpdir(), `typography3_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.mp4`)
  try {
    await safeReact(sock, m, '⏳')
    await say(`${boldTitle('Typography 3')}\n${sc('sedang merender video, tunggu beberapa menit...')}`)

    const foto = []
    if (imgBuf) foto.push(imgBuf)
    for (const url of urls.slice(0, Math.max(0, 3 - foto.length))) {
      const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(25000) })
      if (!res.ok) throw new Error(`Foto gagal diunduh (${res.status}): ${url}`)
      foto.push(Buffer.from(await res.arrayBuffer()))
    }
    if (!foto.length) throw new Error('Foto tidak ditemukan.')

    await renderTypography3(foto, out)
    await sock.sendMessage(
      m.chat,
      {
        video: fs.readFileSync(out),
        mimetype: 'video/mp4',
        caption: `${boldTitle('Typography 3')}\n${sc('selesai dirender')}`
      },
      { quoted: quotedObj }
    )
    await safeReact(sock, m, '✅')
  } catch (e) {
    console.error(e)
    await safeReact(sock, m, '❌')
    await say(`${boldTitle('Typography 3')}\nGagal render: ${e.message}`)
  } finally {
    sibuk = false
    fs.rmSync(out, { force: true })
  }
}

handler.help = ['typography3 url1|url2|url3']
handler.tags = ['maker']
handler.command = ['typography3']

export default handler
