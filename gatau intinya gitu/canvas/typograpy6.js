/*
 * Name = Typography 6
 * Creator = Sinjuganteng
 * Bot = NAVIDA AI
 * Note = jgn hps wm
*/

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import https from 'node:https';
import dns from 'node:dns';
import { isIP } from 'node:net';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createCanvas, loadImage, ImageData, GlobalFonts } from '@napi-rs/canvas';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';

const DURASI = 47.5;
const FPS = 30;
const JUMLAH_FOTO = 5;
const SKALA_DEFAULT = 1.0;

const ASSET_BASE = 'https://raw.githubusercontent.com/boswayu77-del/intinyagitu/main/gatau%20intinya%20gitu/assets/typography6';
const CACHE_DIR = path.join(os.tmpdir(), 'typograpy6_cache');
const FONT_FILES = [
  ['T5-Judul.ttf', 'T5Judul'],
  ['T5-Artis.ttf', 'T5Artis'],
  ['T5-Sub.ttf', 'T5Sub'],
  ['T5-Tulisan.ttf', 'T5Tulisan'],
  ['PinyonScript-Regular.ttf', 'T5Kursif']
];

const TEKS_BAWAAN = {
  judul: 'PENJAGA HATI',
  artis: 'Nadhif Basalamah',
  editBy: 'Edit By {nama}',
  judulPolaroid: 'BERSAMAMU',
  tulisanMeja: 'Indah',
  ketik: "T'LAH HANCUR SIRNA~",
  tulisanAtas: 'Tak kan ku lepas',
  tulisanBawah: 'Kau bidadari ku',
  tulisanKayu: 'DARI SURGA',
  penutup: "TUK S'LAMANYA",
  pesan: 'Kamu tahu? aku membuatnya karena aku benar benar ingin mengungkapkan ini, tetapi aku tidak tau cara apa yang harus aku lakukan.',
  subtitle: [
    [4.4, 6.9, 'Karna bersamamu semua'],
    [6.9, 9.6, 'Terasa indah'],
    [9.6, 10.7, 'Gulah Gulanda'],
    [10.7, 15.8, "Hatiku T'lah hancur sirna"],
    [16.8, 19.3, 'Janjiku tak kan ku lepas'],
    [19.3, 21.8, 'Kau bidadari ku'],
    [21.8, 24.0, 'Dari Surga'],
    [24.0, 29.8, "Tuk S'lamanya"]
  ]
};

const BOLD_MAP = {
  A: '𝗔', B: '𝗕', C: '𝗖', D: '𝗗', E: '𝗘', F: '𝗙', G: '𝗚', H: '𝗛', I: '𝗜', J: '𝗝', K: '𝗞', L: '𝗟', M: '𝗠',
  N: '𝗡', O: '𝗢', P: '𝗣', Q: '𝗤', R: '𝗥', S: '𝗦', T: '𝗧', U: '𝗨', V: '𝗩', W: '𝗪', X: '𝗫', Y: '𝗬', Z: '𝗭',
  a: '𝗮', b: '𝗯', c: '𝗰', d: '𝗱', e: '𝗲', f: '𝗳', g: '𝗴', h: '𝗵', i: '𝗶', j: '𝗷', k: '𝗸', l: '𝗹', m: '𝗺',
  n: '𝗻', o: '𝗼', p: '𝗽', q: '𝗾', r: '𝗿', s: '𝘀', t: '𝘁', u: '𝘂', v: '𝘃', w: '𝘄', x: '𝘅', y: '𝘆', z: '𝘇',
  '0': '𝟬', '1': '𝟭', '2': '𝟮', '3': '𝟯', '4': '𝟰', '5': '𝟱', '6': '𝟲', '7': '𝟳', '8': '𝟴', '9': '𝟵'
};
const SC_MAP = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ',
  n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ'
};

function boldTitle(text) {
  return String(text || '').split('').map((c) => BOLD_MAP[c] || c).join('');
}
function sc(text) {
  return String(text || '').toLowerCase().split('').map((c) => SC_MAP[c] || c).join('');
}
function nahidaText(message, details, title) {
  const head = boldTitle(title || 'TYPOGRAPY 6');
  const lines = [head, '', String(message || '')];
  if (details && details.length) {
    lines.push('');
    for (const pair of details) {
      lines.push(sc(pair[0]) + ': ' + pair[1]);
    }
  }
  return lines.join('\n');
}
function resolveMsgKey(m) {
  if (m && m.raw && m.raw.key) return m.raw.key;
  if (m && m.key) return m.key;
  return null;
}
function resolveQuoted(m) {
  if (!m) return undefined;
  return m.raw || m;
}
async function react(sock, m, emoji) {
  const key = resolveMsgKey(m);
  if (!sock || !m || !m.chat || !key) return;
  try {
    await sock.sendMessage(m.chat, { react: { text: emoji, key: key } });
  } catch (_err) {}
}
async function reply(sock, m, text) {
  if (sock && m && m.chat) {
    return sock.sendMessage(m.chat, { text: text }, { quoted: resolveQuoted(m) });
  }
  if (m && typeof m.reply === 'function') return m.reply(text);
}

function isPrivateIp(ip) {
  return /^(0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|::1$|::$|f[cd]|fe80|::ffff:)/i.test(String(ip || ''));
}
function safeLookup(hostname, options, cb) {
  dns.lookup(hostname, options, (err, address, family) => {
    if (err) return cb(err);
    const list = Array.isArray(address) ? address.map((a) => a.address) : [address];
    for (const ip of list) {
      if (isPrivateIp(ip)) return cb(new Error('Alamat lokal/privat tidak diizinkan'));
    }
    cb(null, address, family);
  });
}
function downloadUrl(url, maxBytes, redirects) {
  const limit = maxBytes || 20 * 1024 * 1024;
  const hop = typeof redirects === 'number' ? redirects : 0;
  return new Promise((resolve, reject) => {
    let parsed;
    try {
      parsed = new URL(url);
    } catch (_err) {
      return reject(new Error('URL tidak valid: ' + url));
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return reject(new Error('Hanya link http/https yang diizinkan'));
    }
    const host = parsed.hostname.replace(/^\[|\]$/g, '');
    if (isIP(host) && isPrivateIp(host)) {
      return reject(new Error('Alamat lokal/privat tidak diizinkan'));
    }
    const mod = parsed.protocol === 'https:' ? https : http;
    const req = mod.get({
      hostname: parsed.hostname,
      port: parsed.port || undefined,
      path: parsed.pathname + parsed.search,
      lookup: safeLookup,
      timeout: 30000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (typograpy6)',
        Accept: '*/*'
      }
    }, (res) => {
      const code = res.statusCode || 0;
      if (code >= 300 && code < 400 && res.headers.location && hop < 5) {
        res.resume();
        const next = new URL(res.headers.location, parsed).toString();
        return downloadUrl(next, limit, hop + 1).then(resolve, reject);
      }
      if (code < 200 || code >= 300) {
        res.resume();
        return reject(new Error('HTTP ' + code + ' saat mengunduh ' + parsed.hostname));
      }
      const chunks = [];
      let total = 0;
      res.on('data', (chunk) => {
        total += chunk.length;
        if (total > limit) {
          req.destroy();
          return reject(new Error('Ukuran file terlalu besar'));
        }
        chunks.push(chunk);
      });
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    });
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Timeout saat mengunduh file'));
    });
    req.on('error', reject);
  });
}

let fontSiap = false;
async function ensureAssets() {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  if (!fontSiap) {
    for (let i = 0; i < FONT_FILES.length; i++) {
      const file = FONT_FILES[i][0];
      const alias = FONT_FILES[i][1];
      const target = path.join(CACHE_DIR, file);
      if (!fs.existsSync(target) || fs.statSync(target).size < 4096) {
        const buf = await downloadUrl(ASSET_BASE + '/' + encodeURIComponent(file), 10 * 1024 * 1024, 0);
        if (!buf || buf.length < 4096) throw new Error('Font ' + file + ' tidak valid');
        fs.writeFileSync(target, buf);
      }
      if (!GlobalFonts.has(alias)) {
        GlobalFonts.registerFromPath(target, alias);
      }
    }
    fontSiap = true;
  }
  const audioTarget = path.join(CACHE_DIR, 'audio.mp3');
  if (!fs.existsSync(audioTarget) || fs.statSync(audioTarget).size < 16384) {
    try {
      const buf = await downloadUrl(ASSET_BASE + '/audio.mp3', 20 * 1024 * 1024, 0);
      if (buf && buf.length >= 16384) {
        fs.writeFileSync(audioTarget, buf);
      }
    } catch (_err) {
      return null;
    }
  }
  return fs.existsSync(audioTarget) ? audioTarget : null;
}

function unwrapMessage(msg) {
  let cur = msg;
  for (let i = 0; i < 6 && cur; i++) {
    if (cur.ephemeralMessage && cur.ephemeralMessage.message) cur = cur.ephemeralMessage.message;
    else if (cur.viewOnceMessage && cur.viewOnceMessage.message) cur = cur.viewOnceMessage.message;
    else if (cur.viewOnceMessageV2 && cur.viewOnceMessageV2.message) cur = cur.viewOnceMessageV2.message;
    else break;
  }
  return cur;
}

async function extractQuotedAudio(m) {
  const raw = m && m.raw && m.raw.message ? unwrapMessage(m.raw.message) : null;
  let quoted = null;
  if (raw && raw.extendedTextMessage && raw.extendedTextMessage.contextInfo) {
    quoted = unwrapMessage(raw.extendedTextMessage.contextInfo.quotedMessage);
  }
  if (!quoted) return null;
  const media = quoted.audioMessage || quoted.videoMessage;
  if (!media) return null;
  const type = quoted.audioMessage ? 'audio' : 'video';
  const stream = await downloadContentFromMessage(media, type);
  const chunks = [];
  let total = 0;
  for await (const chunk of stream) {
    total += chunk.length;
    if (total > 20 * 1024 * 1024) throw new Error('Audio/video terlalu besar (>20MB)');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function extractImageBuffer(m) {
  const raw = m && m.raw && m.raw.message ? unwrapMessage(m.raw.message) : null;
  let imgMsg = raw ? raw.imageMessage : null;
  if (!imgMsg && raw && raw.extendedTextMessage && raw.extendedTextMessage.contextInfo) {
    const q = unwrapMessage(raw.extendedTextMessage.contextInfo.quotedMessage);
    if (q && q.imageMessage) imgMsg = q.imageMessage;
  }
  if (!imgMsg) return null;
  const stream = await downloadContentFromMessage(imgMsg, 'image');
  const chunks = [];
  let total = 0;
  for await (const chunk of stream) {
    total += chunk.length;
    if (total > 20 * 1024 * 1024) throw new Error('Gambar terlalu besar (>20MB)');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function muatFoto(src, nomor) {
  try {
    let buf;
    if (Buffer.isBuffer(src)) buf = src;
    else if (/^https?:\/\//i.test(src)) buf = await downloadUrl(src, 20 * 1024 * 1024, 0);
    else throw new Error('bukan link http/https');
    return await loadImage(buf);
  } catch (e) {
    throw new Error('Foto ' + nomor + ' gagal dimuat: ' + e.message);
  }
}

// Kamera 3D (pinhole) + warp per-piksel dengan lapisan, cahaya, dan grain.
// Semua koordinat "desain" mengikuti kanvas 1016x576; area gambar ada di dalam letterbox.

const DW = 1016
const DH = 576
const AREA = { x: 4, y: 50, w: 1008, h: 472 }
const PUSAT = { x: 508, y: 286 }
const FOKUS = 1200

// Keyframe: [detik, zoom, roll°, geserX, geserY, pitch°, yaw°]
// zoom/roll/geser diukur dari video referensi; pitch/yaw tipis untuk rasa 3D.
const KAMERA = {
  s1: [
    [4.38, 1.87, -33.5, 13, 5, 6, -4],
    [4.47, 1.789, -31.2, 13, 6, 5.5, -3.6],
    [4.6, 1.633, -27.7, 13, 7, 4.8, -3],
    [4.8, 1.452, -23.1, 14, 9, 4, -2.5],
    [5.0, 1.342, -19.3, 12, 9, 3.6, -2.2],
    [5.2, 1.268, -16.4, 10, 6, 3.2, -1.9],
    [5.5, 1.189, -12.7, 4, 2, 4.5, -2.4],
    [5.8, 1.134, -10.1, 1, -1, 3.6, -1.8],
    [6.1, 1.094, -8.0, 1, 0, 2.9, -1.3],
    [6.4, 1.065, -6.4, 5, 4, 2.3, -0.9],
    [6.7, 1.043, -5.1, 8, 7, 1.8, -0.6],
    [7.0, 1.027, -3.95, 8, 8, 1.3, -0.4],
    [7.3, 1.015, -2.8, 6, 5, 0.9, -0.2],
    [7.6, 1.006, -1.6, 2, 1, 0.5, -0.1],
    [8.0, 1.0, 0.0, 0, 0, 0, 0],
    [8.2, 0.998, 0.8, 1, 1, 0, 0],
    [8.38, 0.998, 1.6, 4, 3, 0, 0],
    [8.56, 1.17, 1.9, -28, -81, 3.2, 0.8],
    [8.8, 1.169, 3.0, -24, -78, 2.4, 1.1],
    [9.1, 1.17, 3.76, -24, -79, 1.8, 1.0],
    [9.4, 1.169, 4.3, -28, -83, 1.3, 0.6],
    [9.7, 1.17, 4.5, -32, -87, 1.0, 0.1],
    [10.0, 1.17, 4.4, -33, -87, 0.8, -0.4],
    [10.3, 1.171, 4.0, -38, -82, 0.8, -0.8],
    [10.8, 1.19, 3.2, -46, -80, 1.2, -1.4],
  ],
  s2: [
    [10.75, 1.337, 1.4, 118, 3, 0, -3],
    [10.95, 1.337, 1.4, 62, 6, 0, -2.2],
    [11.1, 1.337, 1.41, 31, 8, 0, -1.6],
    [11.4, 1.337, 1.77, 9, 8, 0, -0.8],
    [11.7, 1.338, 1.93, 4, 5, 0, -0.2],
    [12.0, 1.338, 1.82, 0, 1, 0, 0.3],
    [12.5, 1.337, 1.3, 0, 1, 0, 0.9],
    [12.7, 1.307, 1.0, 3, 3, 0.4, 1.0],
    [12.9, 1.247, 0.7, 5, 6, 0.9, 0.9],
    [13.1, 1.165, 0.4, 6, 7, 1.2, 0.7],
    [13.3, 1.09, 0.2, 6, 7, 0.9, 0.5],
    [13.5, 1.035, 0.0, 5, 5, 0.5, 0.2],
    [13.8, 1.001, -0.09, 2, 2, 0, 0],
    [14.4, 1.0, 0.41, 0, -1, 0, -0.5],
    [15.0, 1.0, 1.33, 5, 5, 0, -0.9],
    [15.6, 1.0, 1.89, 4, 4, 0, -0.6],
    [16.0, 1.0, 1.82, 0, 0, 0, 0],
    [16.2, 1.0, 1.68, -1, -6, 0, 0],
    [16.3, 1.0, 1.6, -1, -18, 0, 0],
    [16.4, 1.0, 1.45, -1, -42, 0, 0],
    [16.5, 1.0, 1.3, 0, -80, 0.8, 0],
    [16.6, 1.004, 1.15, 1, -137, 2, 0],
    [16.7, 1.015, 1.0, 2, -224, 4, 0],
    [16.8, 1.04, 0.9, 2, -345, 6.5, 0],
    [16.9, 1.08, 0.8, 2, -470, 9, 0],
  ],
  s3: [
    [16.88, 0.78, -0.4, 5, 170, 22, 0],
    [17.03, 0.787, -0.5, 4, 72, 14, -0.5],
    [17.2, 0.791, -0.5, 5, 41, 9, -0.8],
    [17.4, 0.791, -0.2, 6, 25, 5.5, -1],
    [17.9, 0.791, 0.0, 1, 16, 1.4, -0.6],
    [18.5, 0.79, -0.42, -3, 12, 0, 0.6],
    [19.1, 0.79, -1.3, 4, 18, 0, 1.4],
    [19.6, 0.793, -1.9, 5, 19, 0, 1.6],
    [19.8, 0.81, -2.0, 3, 17, 0.6, 1.5],
    [20.0, 0.841, -2.0, 0, 15, 1.7, 1.3],
    [20.2, 0.895, -1.85, -2, 14, 2.8, 1.0],
    [20.4, 0.95, -1.65, -3, 15, 2.4, 0.7],
    [20.6, 0.99, -1.43, -2, 16, 1.4, 0.4],
    [20.9, 1.0, -1.0, 2, 21, 0.4, 0],
    [21.5, 1.001, -0.17, 7, 26, 0, -0.8],
    [21.9, 1.0, 0.0, 2, 12, 0, -1.0],
    [22.1, 1.0, -0.05, -1, -14, 1.2, -1.0],
    [22.3, 1.0, -0.2, -3, -43, 2.0, -0.8],
    [22.5, 1.0, -0.4, -3, -60, 1.2, -0.6],
    [22.8, 1.0, -0.85, 0, -60, 0.2, -0.2],
    [23.3, 1.0, -1.62, 7, -53, 0, 0.6],
    [23.9, 1.0, -1.96, 1, -59, 0, 1.0],
    [24.5, 1.0, -1.57, -4, -64, 0, 0.8],
    [25.7, 1.005, -0.1, 3, -58, 0, -0.6],
    [26.7, 1.01, -0.9, -4, -62, 0, -0.2],
    [27.65, 1.015, -2.0, 3, -57, 0, 0.8],
    [28.6, 1.02, -1.05, -3, -61, 0, 0.3],
    [29.6, 1.025, 0.0, 3, -58, 0, -0.6],
    [30.6, 1.03, -1.0, -2, -60, 0, 0],
  ],
}

// Tinggi bidang acuan tiap adegan (objek utama), supaya parallax tidak mengubah ukuran aslinya.
const ACUAN = { s1: 11, s2: 0, s3: 14 }
// Koreksi halus hasil pencocokan dengan video referensi.
const KOREKSI = { s1: 0.99, s2: 1, s3: 0.975 }

// Interpolasi kubik monoton (Fritsch-Carlson): mulus tanpa overshoot.
const cache = new WeakMap()
function tangen(keys) {
  let m = cache.get(keys)
  if (m) return m
  const n = keys.length, ch = keys[0].length
  m = keys.map(() => new Array(ch).fill(0))
  for (let c = 1; c < ch; c++) {
    const d = []
    for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][c] - keys[i][c]) / (keys[i + 1][0] - keys[i][0]))
    m[0][c] = d[0]
    m[n - 1][c] = d[n - 2]
    for (let i = 1; i < n - 1; i++) m[i][c] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i][c] = m[i + 1][c] = 0; continue }
      const a = m[i][c] / d[i], b = m[i + 1][c] / d[i], s = a * a + b * b
      if (s > 9) { const k = 3 / Math.sqrt(s); m[i][c] = k * a * d[i]; m[i + 1][c] = k * b * d[i] }
    }
  }
  cache.set(keys, m)
  return m
}

function kamera(adegan, t) {
  const keys = KAMERA[adegan]
  const m = tangen(keys)
  const n = keys.length
  let v
  if (t <= keys[0][0]) v = keys[0]
  else if (t >= keys[n - 1][0]) v = keys[n - 1]
  else {
    let i = 0
    while (t > keys[i + 1][0]) i++
    const h = keys[i + 1][0] - keys[i][0], u = (t - keys[i][0]) / h, u2 = u * u, u3 = u2 * u
    v = keys[i].map((p, c) => c === 0 ? t :
      (2 * u3 - 3 * u2 + 1) * p + (u3 - 2 * u2 + u) * h * m[i][c] +
      (-2 * u3 + 3 * u2) * keys[i + 1][c] + (u3 - u2) * h * m[i + 1][c])
  }
  const [gx, gy] = adegan === 's3' ? [-3.6, -2] : [0, 0]
  return { zoom: v[1] * KOREKSI[adegan], roll: v[2], x: v[3] + gx, y: v[4] + gy, pitch: v[5], yaw: v[6], acuan: ACUAN[adegan] }
}

// Proyeksikan titik dunia (x,y) pada ketinggian `tinggi` (mendekati kamera) ke layar.
function proyeksi(cam, x, y, tinggi = 0) {
  const r = cam.roll * Math.PI / 180, p = cam.pitch * Math.PI / 180, w = cam.yaw * Math.PI / 180
  const dx = x - PUSAT.x, dy = y - PUSAT.y
  const px = (dx * Math.cos(r) - dy * Math.sin(r)) * cam.zoom
  const py = (dx * Math.sin(r) + dy * Math.cos(r)) * cam.zoom
  const pz = -(tinggi - cam.acuan) * cam.zoom
  const x1 = px * Math.cos(w) + pz * Math.sin(w)
  const z1 = -px * Math.sin(w) + pz * Math.cos(w)
  const y2 = py * Math.cos(p) - z1 * Math.sin(p)
  const z2 = py * Math.sin(p) + z1 * Math.cos(p)
  const k = FOKUS / (FOKUS + z2)
  return [PUSAT.x + cam.x + x1 * k, PUSAT.y + cam.y + y2 * k]
}

// Homografi 3x3 dari 4 pasang titik (asal -> tujuan).
function homografi(asal, tujuan) {
  const A = []
  for (let i = 0; i < 4; i++) {
    const [x, y] = asal[i], [u, v] = tujuan[i]
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u])
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v])
  }
  for (let c = 0; c < 8; c++) {
    let p = c
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r
    ;[A[c], A[p]] = [A[p], A[c]]
    for (let r = 0; r < 8; r++) {
      if (r === c) continue
      const f = A[r][c] / A[c][c]
      for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k]
    }
  }
  return [...A.map((row, i) => row[8] / row[i]), 1]
}

// Matriks: piksel keluaran (i,j) -> piksel tekstur lapisan.
function matriksLapisan(cam, lapisan, K, tinggi) {
  const dunia = [[100, 80], [900, 80], [900, 500], [100, 500]]
  const layar = dunia.map(([x, y]) => proyeksi(cam, x, y, tinggi))
  const piksel = layar.map(([x, y]) => [(x - AREA.x) * K - 0.5, (y - AREA.y) * K - 0.5])
  const tekstur = dunia.map(([x, y]) => [(x - lapisan.x) * lapisan.k - 0.5, (y - lapisan.y) * lapisan.k - 0.5])
  return homografi(piksel, tekstur)
}

// lapisan[0] = dasar (penuh, tepinya di-clamp); sisanya alpha-premultiplied.
function warp(out, W, H, daftar, cahaya, opsi = {}) {
  const { geserX = 0, geserY = 0, terang = 1, grain = 0, benih = 0 } = opsi
  const n = daftar.length
  const rx = new Float64Array(n), ry = new Float64Array(n), rw = new Float64Array(n)
  const L = cahaya.data, lw = cahaya.w
  const base = daftar[0]
  const bd = base.data, bw = base.w, bh = base.h, M0 = base.M
  for (let j = 0; j < H; j++) {
    for (let l = 0; l < n; l++) {
      const M = daftar[l].M
      rx[l] = M[1] * j + M[2]; ry[l] = M[4] * j + M[5]; rw[l] = M[7] * j + M[8]
    }
    let o = j * W * 4
    let li = ((j + cahaya.m + geserY) * lw + cahaya.m + geserX) * 6
    for (let i = 0; i < W; i++, o += 4, li += 6) {
      let iw = 1 / (M0[6] * i + rw[0])
      let tx = (M0[0] * i + rx[0]) * iw, ty = (M0[3] * i + ry[0]) * iw
      if (tx < 0) tx = 0; else if (tx > bw - 1.001) tx = bw - 1.001
      if (ty < 0) ty = 0; else if (ty > bh - 1.001) ty = bh - 1.001
      let ix = tx | 0, iy = ty | 0, fx = tx - ix, fy = ty - iy
      let p = (iy * bw + ix) * 4, q = p + bw * 4
      let a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy
      let r = bd[p] * a + bd[p + 4] * b + bd[q] * c + bd[q + 4] * d
      let g = bd[p + 1] * a + bd[p + 5] * b + bd[q + 1] * c + bd[q + 5] * d
      let bl = bd[p + 2] * a + bd[p + 6] * b + bd[q + 2] * c + bd[q + 6] * d
      for (let l = 1; l < n; l++) {
        const s = daftar[l], M = s.M
        iw = 1 / (M[6] * i + rw[l])
        tx = (M[0] * i + rx[l]) * iw
        if (tx < 0 || tx >= s.w - 1) continue
        ty = (M[3] * i + ry[l]) * iw
        if (ty < 0 || ty >= s.h - 1) continue
        ix = tx | 0; iy = ty | 0
        const sd = s.data
        p = (iy * s.w + ix) * 4; q = p + s.w * 4
        if ((sd[p + 3] | sd[p + 7] | sd[q + 3] | sd[q + 7]) === 0) continue
        fx = tx - ix; fy = ty - iy
        a = (1 - fx) * (1 - fy); b = fx * (1 - fy); c = (1 - fx) * fy; d = fx * fy
        const sisa = 1 - (sd[p + 3] * a + sd[p + 7] * b + sd[q + 3] * c + sd[q + 7] * d) / 255
        r = sd[p] * a + sd[p + 4] * b + sd[q] * c + sd[q + 4] * d + r * sisa
        g = sd[p + 1] * a + sd[p + 5] * b + sd[q + 1] * c + sd[q + 5] * d + g * sisa
        bl = sd[p + 2] * a + sd[p + 6] * b + sd[q + 2] * c + sd[q + 6] * d + bl * sisa
      }
      // cahaya: kali (bayangan/gradasi) lalu tambah hangat (mirip blend "screen")
      r = r * L[li] * terang; g = g * L[li + 1] * terang; bl = bl * L[li + 2] * terang
      r += L[li + 3] * (1 - r / 255); g += L[li + 4] * (1 - g / 255); bl += L[li + 5] * (1 - bl / 255)
      if (grain) {
        let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(benih, 362437)) | 0
        h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
        h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
        const e = ((h >>> 24) / 255 - 0.5) * grain
        r += e; g += e; bl += e
      }
      out[o] = r; out[o + 1] = g; out[o + 2] = bl; out[o + 3] = 255
    }
  }
}
// Tekstur & aset prosedural: kayu, polaroid, kartu foto, color grading, cahaya.

const jepit = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v
const halus = v => { v = jepit(v); return v * v * (3 - 2 * v) }
const campur = (a, b, t) => a + (b - a) * t


// ---------- noise ----------
function hash(x, y) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967295
}
function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y)
  const fx = x - ix, fy = y - iy
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15

// ---------- lapisan (tekstur dunia) ----------
class Lapisan {
  constructor(x, y, w, h, k) {
    Object.assign(this, { x, y, k, dw: w, dh: h, w: Math.ceil(w * k), h: Math.ceil(h * k), kunci: null })
    this.canvas = createCanvas(this.w, this.h)
    this.ctx = this.canvas.getContext('2d')
    this.ctx.setTransform(k, 0, 0, k, -x * k, -y * k)
  }
  // Salin kanvas ke buffer premultiplied (dipakai warp).
  panggang() {
    const d = this.ctx.getImageData(0, 0, this.w, this.h).data
    premultiply(d)
    this.data = d
    return this
  }
  // Gambar ulang hanya area beranimasi di atas dasar statis.
  animasi(rect, kunci, gambar) {
    if (kunci === this.kunci) return
    this.kunci = kunci
    const k = this.k
    const px = Math.max(0, Math.floor((rect.x - this.x) * k)), py = Math.max(0, Math.floor((rect.y - this.y) * k))
    const pw = Math.min(this.w - px, Math.ceil(rect.w * k)), ph = Math.min(this.h - py, Math.ceil(rect.h * k))
    if (!this.tmp) {
      this.tmp = createCanvas(pw, ph)
      this.tctx = this.tmp.getContext('2d')
    }
    const t = this.tctx
    t.setTransform(1, 0, 0, 1, 0, 0)
    t.clearRect(0, 0, pw, ph)
    t.drawImage(this.canvas, px, py, pw, ph, 0, 0, pw, ph)
    t.setTransform(k, 0, 0, k, -this.x * k - px, -this.y * k - py)
    gambar(t)
    const d = t.getImageData(0, 0, pw, ph).data
    premultiply(d)
    for (let r = 0; r < ph; r++) this.data.set(d.subarray(r * pw * 4, (r + 1) * pw * 4), ((py + r) * this.w + px) * 4)
  }
}
function premultiply(d) {
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]
    if (a === 255) continue
    d[i] = d[i] * a / 255; d[i + 1] = d[i + 1] * a / 255; d[i + 2] = d[i + 2] * a / 255
  }
}

// ---------- kayu ----------
function isiKayu(lap, warna) {
  const img = lap.ctx.createImageData(lap.w, lap.h)
  const d = img.data
  for (let j = 0; j < lap.h; j++) {
    const y = lap.y + j / lap.k
    for (let i = 0; i < lap.w; i++) {
      const x = lap.x + i / lap.k
      const c = warna(x, y)
      const o = (j * lap.w + i) * 4
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255
    }
  }
  lap.ctx.putImageData(img, 0, 0)
}

// Papan mahoni gelap dengan sambungan & mata kayu (adegan polaroid).
function kayuMahoni(x, y) {
  const miring = y - (x - 508) * 0.012
  const papan = Math.floor((miring - 112) / 148)
  const dalam = miring - 112 - papan * 148
  const acak = hash(papan + 40, 7)
  let yy = miring + papan * 57
  let mata = 0
  for (const [mx, my, rx, ry] of [[38, 482, 34, 17], [905, 196, 26, 11], [610, 92, 18, 8]]) {
    const dx = (x - mx) / rx, dy = (miring - my) / ry, r2 = dx * dx + dy * dy
    if (r2 < 9) {
      yy += (miring > my ? -1 : 1) * ry * 0.9 * Math.exp(-r2 * 0.6)
      mata = Math.max(mata, Math.exp(-r2 * 1.4) * (0.75 + 0.25 * Math.sin(Math.sqrt(r2) * 11)))
    }
  }
  const belok = fbm(x / 210 + acak * 9, yy / 70) * 34
  const serat = noise((x + acak * 500) / 120, (yy + belok) / 3.1)
  const halusSerat = noise(x / 14, (yy + belok) / 1.4)
  const cincin = Math.pow(0.5 + 0.5 * Math.sin((yy + belok * 1.5) * 0.3 + fbm(x / 150, yy / 46) * 9), 7) * noise(x / 160, yy / 20)
  let t = 0.82 + (serat - 0.5) * 0.52 + (halusSerat - 0.5) * 0.26 - cincin * 0.34 + (acak - 0.5) * 0.18 + (fbm(x / 90, yy / 55) - 0.5) * 0.22
  t *= 1 - mata * 0.62
  if (dalam < 3) t *= 0.34
  else if (dalam < 5.5) t *= 1.22
  else if (dalam > 144) t *= 0.8
  return [120 * t, 50 * t * (0.92 + 0.08 * t), 24 * t]
}

// Kayu oak keemasan (adegan kartu).
function kayuOak(x, y) {
  const belok = fbm(x / 340, y / 130) * 18
  const v = y + belok + noise(x / 38, y / 11) * 3.5
  const lebar = noise(x / 300, v / 19)
  const pita = noise(x / 720, v / 46)
  const serat = noise(x / 44, v / 2.3)
  const pendek = noise(x / 11 + noise(y / 3, 7) * 4, v / 2.1) // serat pendek berbintik
  const kilap = noise(x / 8, y / 2.6)
  const garis = Math.pow(0.5 + 0.5 * Math.sin((y + belok * 1.3) * 0.23 + fbm(x / 160, y / 34) * 7), 10) * noise(x / 60, y / 10)
  const t = 1 + (lebar - 0.5) * 0.26 + (pita - 0.5) * 0.2 + (serat - 0.5) * 0.11 + (pendek - 0.5) * 0.27 -
    garis * 0.2 + (kilap > 0.72 ? (kilap - 0.72) * 0.55 : 0)
  return [206 * t, 130 * t * (0.9 + 0.1 * t), 62 * t * (0.82 + 0.18 * t)]
}

// ---------- foto ----------
function cover(ctx, img, x, y, w, h, fokusY = 0.38) {
  const s = Math.max(w / img.width, h / img.height)
  const sw = w / s, sh = h / s
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) * fokusY, sw, sh, x, y, w, h)
}

// Foto portrait di bidang landscape: latar versi buram, foto (dipotong wajar) di tengah.
function isiBidang(ctx, img, w, h, fokusY) {
  if (img.width / img.height >= (w / h) * 0.55) return cover(ctx, img, 0, 0, w, h, fokusY)
  const kecil = createCanvas(Math.ceil(w / 8), Math.ceil(h / 8))
  cover(kecil.getContext('2d'), img, 0, 0, kecil.width, kecil.height, fokusY)
  ctx.save()
  ctx.filter = `blur(${(w / 90).toFixed(1)}px)`
  ctx.drawImage(kecil, -w * 0.03, -h * 0.03, w * 1.06, h * 1.06)
  ctx.restore()
  // tinggi sedikit dipotong supaya subjek cukup besar
  const rasio = Math.max(img.width / img.height, 0.8)
  const lebar = Math.round(Math.min(w, h * rasio))
  const depan = createCanvas(lebar, Math.round(h))
  const d = depan.getContext('2d')
  cover(d, img, 0, 0, lebar, depan.height, fokusY * 0.6)
  const g = d.createLinearGradient(0, 0, lebar, 0)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(0.16, '#000')
  g.addColorStop(0.84, '#000')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  d.globalCompositeOperation = 'destination-in'
  d.fillStyle = g
  d.fillRect(0, 0, lebar, depan.height)
  ctx.drawImage(depan, (w - lebar) / 2, 0)
}

const DUOTONE = [[0, 7, 2, 0], [0.3, 70, 18, 3], [0.55, 165, 62, 12], [0.78, 240, 128, 40], [1, 255, 226, 165]]
function duotone(l) {
  let i = 0
  while (i < DUOTONE.length - 2 && l > DUOTONE[i + 1][0]) i++
  const a = DUOTONE[i], b = DUOTONE[i + 1], t = jepit((l - a[0]) / (b[0] - a[0]))
  return [campur(a[1], b[1], t), campur(a[2], b[2], t), campur(a[3], b[3], t)]
}

function olahFoto(img, w, h, o) {
  const c = createCanvas(Math.round(w), Math.round(h))
  const x = c.getContext('2d')
  if (o.landscape) isiBidang(x, img, c.width, c.height, o.fokusY)
  else cover(x, img, 0, 0, c.width, c.height, o.fokusY)
  const data = x.getImageData(0, 0, c.width, c.height)
  const d = data.data
  let total = 0
  for (let i = 0; i < d.length; i += 16) total += d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114
  const rata = jepit(total / (d.length / 16) / 255, 0.06, 0.94)
  // auto-exposure supaya foto terang/gelap tetap punya mood yang sama
  const gamma = jepit(Math.log(o.target) / Math.log(rata), 0.6, 2.1)
  const lut = new Float32Array(256)
  for (let v = 0; v < 256; v++) lut[v] = Math.pow(v / 255, gamma)
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3] / 255
    let r = lut[d[i]] * a, g = lut[d[i + 1]] * a, b = lut[d[i + 2]] * a
    const l = r * 0.299 + g * 0.587 + b * 0.114
    r = l + (r - l) * o.sat; g = l + (g - l) * o.sat; b = l + (b - l) * o.sat
    r = r * 255 * o.gain[0]; g = g * 255 * o.gain[1]; b = b * 255 * o.gain[2]
    if (o.duo) {
      const t = duotone(l)
      const merah = jepit((r - Math.max(g, b) * 1.5) / 90) * 0.7 // pertahankan kain merah
      const m = o.duo * (1 - merah)
      r = campur(r, t[0], m); g = campur(g, t[1], m); b = campur(b, t[2], m)
    }
    d[i] = o.angkat[0] + r * (1 - o.angkat[0] / 255)
    d[i + 1] = o.angkat[1] + g * (1 - o.angkat[1] / 255)
    d[i + 2] = o.angkat[2] + b * (1 - o.angkat[2] / 255)
    d[i + 3] = 255
  }
  x.putImageData(data, 0, 0)
  if (o.glow) {
    // bloom: hanya highlight yang diburamkan lalu di-screen
    const kecil = createCanvas(Math.ceil(c.width / 4), Math.ceil(c.height / 4))
    const k = kecil.getContext('2d')
    k.drawImage(c, 0, 0, kecil.width, kecil.height)
    const id = k.getImageData(0, 0, kecil.width, kecil.height)
    for (let i = 0; i < id.data.length; i += 4) {
      const l = (id.data[i] * 0.4 + id.data[i + 1] * 0.45 + id.data[i + 2] * 0.15) / 255
      const s = halus((l - 0.28) / 0.55)
      id.data[i] *= s; id.data[i + 1] *= s * 0.92; id.data[i + 2] *= s * 0.8
    }
    k.putImageData(id, 0, 0)
    x.save()
    x.globalCompositeOperation = 'screen'
    for (const [radius, alpha] of [[c.width * 0.012, o.glow], [c.width * 0.045, o.glow * 0.7]]) {
      x.filter = `blur(${Math.max(2, radius).toFixed(1)}px)`
      x.globalAlpha = alpha
      x.drawImage(kecil, 0, 0, c.width, c.height)
    }
    x.restore()
  }
  return c
}

const POLAROID = [
  { x: 376, y: 277, a: 20, tinggi: 7, o: { target: 0.31, sat: 0.95, gain: [1.14, 0.88, 0.56], angkat: [26, 10, 3], glow: 0.45 } },
  { x: 503, y: 283, a: -4, tinggi: 11, o: { target: 0.35, sat: 1.0, gain: [1.05, 0.95, 0.76], angkat: [18, 10, 5], glow: 0.25 } },
  { x: 630, y: 356, a: -26, tinggi: 17, o: { target: 0.24, sat: 0.85, gain: [0.95, 0.96, 0.72], angkat: [13, 11, 6], glow: 0.3 } },
]

function persegiPutar(ctx, p, fn) {
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(p.a * Math.PI / 180)
  fn()
  ctx.restore()
}

function fitFont(ctx, teks, font, ukuran, lebarMaks) {
  ctx.font = `${ukuran}px ${font}`
  const w = ctx.measureText(teks).width
  if (w > lebarMaks) ukuran *= lebarMaks / w
  ctx.font = `${ukuran}px ${font}`
  return ukuran
}

// ---------- adegan 1: meja mahoni + 3 polaroid ----------
function buatAdegan1(foto, teks, K) {
  const k = K * 1.15
  const meja = new Lapisan(-170, -130, 1356, 832, k)
  isiKayu(meja, kayuMahoni)
  const m = meja.ctx
  for (const p of POLAROID) {
    persegiPutar(m, p, () => {
      m.shadowColor = 'rgba(8,2,0,0.72)'
      m.shadowBlur = (10 + p.tinggi) * k
      m.shadowOffsetX = (3 + p.tinggi * 0.5) * k
      m.shadowOffsetY = (4 + p.tinggi * 0.7) * k
      m.fillStyle = '#2a160c'
      m.fillRect(-66, -95, 132, 190)
    })
  }
  meja.panggang()

  const polaroid = POLAROID.map((p, n) => {
    const lap = new Lapisan(p.x - 135, p.y - 135, 270, 270, k)
    const c = lap.ctx
    const gambar = olahFoto(foto[n], 115 * k * 1.3, 134 * k * 1.3, p.o)
    persegiPutar(c, p, () => {
      const kertas = c.createLinearGradient(-67, -96, 67, 96)
      kertas.addColorStop(0, '#e9dcc0')
      kertas.addColorStop(1, '#f4ead4')
      c.fillStyle = kertas
      c.fillRect(-67.5, -96.5, 135, 193)
      for (let i = 0; i < 900; i++) {
        c.fillStyle = hash(i, n) > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(90,60,30,0.09)'
        c.fillRect(-67 + hash(i, 11 + n) * 133, -96 + hash(i, 23 + n) * 191, 1.1, 1.1)
      }
      c.fillStyle = 'rgba(255,250,235,0.85)'
      c.fillRect(-67.5, -96.5, 135, 1.2)
      c.fillRect(-67.5, -96.5, 1.2, 193)
      c.fillStyle = 'rgba(120,85,50,0.55)'
      c.fillRect(-67.5, 95.3, 135, 1.2)
      c.fillRect(66.3, -96.5, 1.2, 193)
      c.drawImage(gambar, -57.5, -88.5, 115, 134)
      c.strokeStyle = 'rgba(30,12,0,0.45)'
      c.lineWidth = 1.2
      c.strokeRect(-57.5, -88.5, 115, 134)
    })
    if (n === 1) {
      c.textAlign = 'center'
      c.fillStyle = '#eee3cf'
      c.shadowColor = 'rgba(0,0,0,0.6)'
      c.shadowBlur = 3 * k
      fitFont(c, teks.judulPolaroid, 'T5Judul', 19.5, 132)
      c.fillText(teks.judulPolaroid, 496, 181)
    }
    lap.panggang()
    lap.tinggi = p.tinggi
    return lap
  })
  return { meja, polaroid, cahaya: buatCahaya(K, cahaya1, 40) }
}

// Benang emas (koordinat diukur dari video).
const BENANG = [[262, 432], [215, 418], [170, 400], [110, 365], [75, 330], [75, 300], [90, 280], [150, 230], [205, 213], [225, 245], [215, 300], [200, 340], [175, 370], [150, 400], [125, 450], [100, 520], [92, 560], [85, 620], [72, 690], [72, 745], [110, 765], [160, 780], [230, 765], [270, 720], [300, 690], [350, 675], [400, 680], [428, 715], [418, 765], [415, 800], [470, 808], [560, 818], [650, 800], [760, 760], [850, 720], [940, 665]]
  .map(([x, y]) => [x / 2.5 + 190, y / 2.5 + 130])

const JALUR_BENANG = (() => {
  const out = []
  for (let i = 0; i < BENANG.length - 1; i++) {
    const p0 = BENANG[Math.max(0, i - 1)], p1 = BENANG[i], p2 = BENANG[i + 1], p3 = BENANG[Math.min(BENANG.length - 1, i + 2)]
    for (let s = 0; s < 10; s++) {
      const t = s / 10, t2 = t * t, t3 = t2 * t
      out.push([0, 1].map(c => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t3)))
    }
  }
  return out
})()

function gambarBenang(ctx, p) {
  const n = Math.floor(JALUR_BENANG.length * jepit(p))
  if (n < 2) return
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  for (const [lebar, warna, dy] of [[2.2, 'rgba(25,8,0,0.4)', 2.4], [3.8, 'rgba(255,170,40,0.10)', 0], [1.35, 'rgba(231,172,54,0.9)', 0]]) {
    ctx.strokeStyle = warna
    ctx.lineWidth = lebar
    ctx.beginPath()
    let angkat = true
    for (let i = 0; i < n; i++) {
      const [x, y] = JALUR_BENANG[i]
      const putus = i > 140 && i < 195 && (i % 13) > 8 // bagian jahitan putus-putus
      if (putus) { angkat = true; continue }
      if (angkat) ctx.moveTo(x, y + dy); else ctx.lineTo(x, y + dy)
      angkat = false
    }
    ctx.stroke()
  }
  ctx.restore()
}

// ---------- adegan 2: foto penuh bernuansa senja ----------
function buatAdegan2(foto, K) {
  const k = K * 1.1
  const lap = new Lapisan(-44, 16, 1104, 621, k)
  const g = olahFoto(foto, lap.w, lap.h, {
    target: 0.245, sat: 1.05, gain: [1.1, 0.77, 0.5], angkat: [8, 3, 0], glow: 0.58, duo: 0.6, fokusY: 0.3, landscape: true,
  })
  lap.ctx.setTransform(1, 0, 0, 1, 0, 0)
  lap.ctx.drawImage(g, 0, 0)
  lap.panggang()
  return { foto: lap, cahaya: buatCahaya(K, cahaya2, 0) }
}

// ---------- adegan 3: kayu oak + kartu + foto dengan sudut melengkung ----------
const KARTU = { x: 506, y: 262, a: 0.9, w: 622, h: 325, tinggi: 14 }
const FOTO3 = { x: 506, y: 264, a: 14, w: 467, h: 246 }

function bentukFoto(c, lipat) {
  // koordinat lokal foto (0..467 x 0..246), sudut kanan-bawah terangkat
  const s = lipat
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(467, 0)
  c.lineTo(467 + 11 * s, 246 - 96 * s)
  c.bezierCurveTo(467 + 11 * s, 246 - 66 * s, 467 - 27 * s, 246 - 48 * s, 467 - 67 * s, 246 - 24 * s)
  c.bezierCurveTo(467 - 95 * s, 246 - 6 * s, 467 - 122 * s, 247, 467 - 147 * s, 246)
  c.lineTo(0, 246)
  c.closePath()
}
function tepiLipatan(c, s, dalam) {
  c.moveTo(467 + 11 * s, 246 - 96 * s)
  c.bezierCurveTo(467 + 11 * s, 246 - 66 * s, 467 - 27 * s, 246 - 48 * s, 467 - 67 * s, 246 - 24 * s)
  c.bezierCurveTo(467 - 95 * s, 246 - 6 * s, 467 - 122 * s, 247, 467 - 147 * s, 246)
  c.bezierCurveTo(467 - 100 * s, 246 - dalam * 0.55, 467 - 40 * s, 246 - dalam - 26 * s, 467 + 11 * s, 246 - 96 * s)
}

function gambarFotoKartu(c, gambar, lipat) {
  persegiPutar(c, FOTO3, () => {
    c.translate(-FOTO3.w / 2, -FOTO3.h / 2)
    const k = c.getTransform()
    const skala = Math.hypot(k.a, k.b)
    // bayangan: menjauh di bawah sudut yang terangkat
    for (const [geser, blur, alpha] of [[3, 6, 0.46], [8 + 13 * lipat, 13, 0.5]]) {
      c.save()
      c.shadowColor = `rgba(40,18,0,${alpha})`
      c.shadowBlur = blur * skala
      c.shadowOffsetX = geser * skala
      c.shadowOffsetY = (geser + 2) * skala
      bentukFoto(c, lipat)
      c.fillStyle = '#20180c'
      c.fill()
      c.restore()
    }
    c.save()
    bentukFoto(c, lipat)
    c.clip()
    c.drawImage(gambar, 0, 0, 480, 248)
    // gelap sebelum lipatan -> kilau di punggung lengkung (kesan silinder 3D)
    const g = c.createLinearGradient(467 - 120, 246 - 80, 467 - 30, 246 - 8)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(0.55, `rgba(20,10,0,${0.4 * lipat})`)
    g.addColorStop(0.8, `rgba(255,236,190,${0.34 * lipat})`)
    g.addColorStop(1, `rgba(60,35,10,${0.5 * lipat})`)
    c.fillStyle = g
    c.fillRect(280, 90, 210, 170)
    c.restore()
    // sisi belakang kertas yang tampak di tepi lipatan
    const b = c.createLinearGradient(380, 190, 450, 250)
    b.addColorStop(0, '#2c2414')
    b.addColorStop(0.48, '#8f8366')
    b.addColorStop(0.62, '#efe5c8')
    b.addColorStop(1, '#4d432e')
    c.beginPath()
    tepiLipatan(c, lipat, 19 * lipat)
    c.fillStyle = b
    c.fill()
    c.strokeStyle = 'rgba(255,244,214,0.28)'
    c.lineWidth = 1
    bentukFoto(c, lipat)
    c.stroke()
  })
}

function buatAdegan3(foto, teks, K) {
  const k = K * 1.1
  const meja = new Lapisan(-190, -150, 1396, 900, k)
  isiKayu(meja, kayuOak)
  const m = meja.ctx
  persegiPutar(m, KARTU, () => {
    m.shadowColor = 'rgba(45,18,0,0.78)'
    m.shadowBlur = 17 * k
    m.shadowOffsetX = 14 * k
    m.shadowOffsetY = 17 * k
    m.fillStyle = '#5a3414'
    m.fillRect(-KARTU.w / 2 + 3, -KARTU.h / 2 + 3, KARTU.w - 6, KARTU.h - 6)
  })
  meja.panggang()

  const kartu = new Lapisan(150, 40, 720, 460, k)
  const c = kartu.ctx
  persegiPutar(c, KARTU, () => {
    const g = c.createLinearGradient(-311, -162, 311, 162)
    g.addColorStop(0, '#f6efd9')
    g.addColorStop(1, '#ebe4d0')
    c.fillStyle = g
    c.fillRect(-KARTU.w / 2, -KARTU.h / 2, KARTU.w, KARTU.h)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = hash(i, 91) > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(120,90,50,0.07)'
      c.fillRect(-310 + hash(i, 5) * 620, -161 + hash(i, 6) * 322, 1.2, 1.2)
    }
    c.fillStyle = 'rgba(255,255,245,0.9)'
    c.fillRect(-KARTU.w / 2, -KARTU.h / 2, KARTU.w, 1.3)
    c.fillStyle = 'rgba(140,110,70,0.5)'
    c.fillRect(-KARTU.w / 2, KARTU.h / 2 - 1.3, KARTU.w, 1.3)
  })
  const gambar = olahFoto(foto, 480 * k, 248 * k, {
    target: 0.33, sat: 1.0, gain: [1.08, 0.97, 0.68], angkat: [10, 9, 2], glow: 0.55, fokusY: 0.28, landscape: true,
  })
  // bidang kartu disimpan sebagai dasar; foto digambar ulang karena lipatannya beranimasi
  kartu.panggang()

  return { meja, kartu, gambar, cahaya: buatCahaya(K, cahaya3, 0) }
}

// ---------- peta cahaya (ruang layar) ----------
function buatCahaya(K, fn, margin) {
  const W = Math.round(AREA.w * K), H = Math.round(AREA.h * K)
  const m = Math.round(margin * K)
  const w = W + m * 2, h = H + m * 2
  const data = new Float32Array(w * h * 6)
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      data.set(fn(AREA.x + (i - m) / K, AREA.y + (j - m) / K), (j * w + i) * 6)
    }
  }
  return { data, w, m }
}

const vinyet = (x, y, kuat) => 1 - kuat * halus((Math.hypot((x - 508) / 560, (y - 286) / 330) - 0.55) / 0.75)
const titikCahaya = (x, y, cx, cy, r) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * r * r))

// bayangan jendela diagonal +/-53°
function cahaya1(x, y) {
  const u = 0.8 * x - 0.6 * y + (fbm(x / 70, y / 70) - 0.5) * 34
  let bayang = 1
  for (const [pos, lebar, gelap] of [[-55, 50, 0.46], [126, 40, 0.42], [287, 20, 0.22], [437, 66, 0.6], [622, 38, 0.36]]) {
    bayang *= 1 - gelap * Math.exp(-(((u - pos) / lebar) ** 4))
  }
  const sisi = campur(1.32, 0.8, halus((x - 120) / 760))
  const daun = 0.9 + 0.22 * fbm(x / 110 + 3, y / 85)
  const g = sisi * bayang * daun * vinyet(x, y, 0.42)
  const hangat = titikCahaya(x, y, 80, 90, 250) * 62 * (0.4 + 0.6 * bayang) + Math.max(0, bayang - 0.9) * 90 * titikCahaya(x, y, 420, 250, 260)
  return [g * 1.07, g * 0.97, g * 0.87, hangat, hangat * 0.52, hangat * 0.12]
}
function cahaya2(x, y) {
  const d = Math.hypot(x - 700, (y - 250) * 1.35)
  const g = campur(1.08, 0.42, halus((d - 170) / 480)) * campur(0.6, 1, halus((x - 4) / 330)) * campur(0.55, 1, halus((y - 50) / 190))
  const a = titikCahaya(x, y, 870, 150, 190) * 34 + titikCahaya(x, y, 790, 330, 120) * 16
  return [g, g * 0.97, g * 0.94, a, a * 0.5, a * 0.1]
}
function cahaya3(x, y) {
  const u = 0.62 * x - 0.78 * y
  const pita = 1 + 0.06 * Math.sin(u / 75) + (fbm(x / 160, y / 130) - 0.5) * 0.14
  const g = campur(1.1, 0.74, halus(((x - 4) * 0.75 + (y - 50) * 0.8) / 1120)) * pita * vinyet(x, y, 0.3)
  const a = titikCahaya(x, y, 110, 80, 250) * 36
  return [g * 1.04, g * 0.99, g * 0.9, a, a * 0.66, a * 0.18]
}
// Transisi (kilat, light leak) dan animasi teks. Semua dalam koordinat desain.

// Nilai dari daftar [[t, v], ...] dengan interpolasi halus.
function kurva(t, titik) {
  if (t <= titik[0][0]) return titik[0][1]
  for (let i = 1; i < titik.length; i++) {
    const [b, vb] = titik[i]
    if (t <= b) {
      const [a, va] = titik[i - 1]
      return campur(va, vb, halus((t - a) / (b - a)))
    }
  }
  return titik[titik.length - 1][1]
}
const muncul = (t, masuk, keluar, fin = 0.3, fout = 0.3) =>
  halus((t - masuk) / fin) * (1 - halus((t - (keluar - fout)) / fout))

function klipArea(ctx, fn) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(AREA.x, AREA.y, AREA.w, AREA.h)
  ctx.clip()
  fn()
  ctx.restore()
}

function lapisWarna(ctx, rgb, alpha, mode = 'source-over') {
  if (alpha <= 0.003) return
  klipArea(ctx, () => {
    ctx.globalCompositeOperation = mode
    ctx.globalAlpha = jepit(alpha)
    ctx.fillStyle = `rgb(${rgb})`
    ctx.fillRect(AREA.x, AREA.y, AREA.w, AREA.h)
  })
}

function bola(ctx, x, y, r, rgb, alpha, gepeng = 1) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, gepeng)
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
  g.addColorStop(0, `rgba(${rgb},${alpha})`)
  g.addColorStop(0.45, `rgba(${rgb},${alpha * 0.72})`)
  g.addColorStop(1, `rgba(${rgb},0)`)
  ctx.fillStyle = g
  ctx.fillRect(-r, -r, r * 2, r * 2)
  ctx.restore()
}

// Film burn oranye: kuning di atas, pita cahaya putih-merah muda di bawah.
function lightLeak(ctx, alpha, fase) {
  if (alpha <= 0.003) return
  klipArea(ctx, () => {
    const g = ctx.createLinearGradient(AREA.x, 0, AREA.x + AREA.w, 0)
    g.addColorStop(0, 'rgb(190,78,0)')
    g.addColorStop(0.5, 'rgb(255,80,4)')
    g.addColorStop(1, 'rgb(190,24,0)')
    // warna pekat dulu (biar oranyenya jenuh), baru cahaya "screen"
    ctx.fillStyle = g
    ctx.globalAlpha = jepit(alpha * 0.36)
    ctx.fillRect(AREA.x, AREA.y, AREA.w, AREA.h)
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = jepit(alpha * 0.45)
    ctx.fillRect(AREA.x, AREA.y, AREA.w, AREA.h)
    ctx.globalAlpha = jepit(alpha)
    bola(ctx, 420 + fase * 230, 55, 290, '255,225,55', 0.95)
    bola(ctx, 190 + fase * 180, 210, 300, '255,90,0', 0.6)
    bola(ctx, 640 + fase * 90, 190, 340, '255,128,18', 0.72)
    ctx.globalAlpha = jepit(alpha * alpha * alpha * 1.15)
    const mekar = 0.55 + alpha * alpha * 0.55 // cahaya bawah membesar saat puncak
    bola(ctx, 90 + fase * 110, 530 - fase * 20, 240 * mekar, '190,205,255', 0.9, 0.6)
    bola(ctx, 390 + fase * 170, 545 - fase * 15, 320 * mekar, '255,240,250', 1, 0.55)
    bola(ctx, 560 + fase * 120, 550, 230 * mekar, '255,200,245', 0.9, 0.5)
    ctx.globalAlpha = jepit(alpha)
    bola(ctx, 690 + fase * 60, 115 + fase * 40, 185, '255,110,180', 0.7)
  })
}

function kilatBiru(ctx, biru, putih, fase) {
  if (biru > 0.003) {
    klipArea(ctx, () => {
      ctx.globalCompositeOperation = 'screen'
      ctx.globalAlpha = jepit(biru)
      ctx.fillStyle = 'rgb(58,92,170)'
      ctx.fillRect(AREA.x, AREA.y, AREA.w, AREA.h)
      bola(ctx, 260 + fase * 420, 230, 420, '190,225,255', 0.9)
      bola(ctx, 80 + fase * 300, 440, 300, '130,160,255', 0.7)
    })
  }
  lapisWarna(ctx, '248,251,255', putih)
}

// ---------- teks ----------
function teksTengah(ctx, teks, x, y, font, ukuran, warna, alpha = 1, lebarMaks = DW - 60) {
  if (alpha <= 0.003) return
  ctx.save()
  ctx.globalAlpha = jepit(alpha)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = warna
  fitFont(ctx, teks, font, ukuran, lebarMaks)
  ctx.fillText(teks, x, y)
  ctx.restore()
}

// Tulisan tangan: tersingkap dari kiri ke kanan dengan tepi lembut.
function tulis(ctx, o) {
  const p = jepit(o.p)
  if (p <= 0) return
  ctx.save()
  ctx.translate(o.x, o.y)
  ctx.rotate((o.sudut || 0) * Math.PI / 180)
  const uk = fitFont(ctx, o.teks, o.font, o.ukuran, o.lebarMaks || 900)
  const w = ctx.measureText(o.teks).width
  const x0 = -w / 2 - uk * 0.4, total = w + uk * 0.8
  if (p < 1) {
    ctx.beginPath()
    const tepi = x0 + total * p
    ctx.moveTo(x0, -uk)
    ctx.lineTo(tepi + uk * 0.18, -uk)
    ctx.lineTo(tepi - uk * 0.18, uk * 0.7)
    ctx.lineTo(x0, uk * 0.7)
    ctx.clip()
  }
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  if (o.bayang) {
    ctx.shadowColor = o.bayang
    ctx.shadowBlur = 4
    ctx.shadowOffsetY = 1.5
  }
  ctx.globalAlpha = (typeof o.alpha === "number" ? o.alpha : 1)
  ctx.fillStyle = o.warna
  ctx.fillText(o.teks, -w / 2, 0)
  if (o.tebal) {
    ctx.shadowColor = 'transparent'
    ctx.strokeStyle = o.warna
    ctx.lineWidth = uk * o.tebal
    ctx.lineJoin = 'round'
    ctx.strokeText(o.teks, -w / 2, 0)
  }
  ctx.restore()
}

// Mesin ketik: tiap huruf muncul dengan sapuan.
function ketik(ctx, teks, x, y, ukuran, p, lebarMaks) {
  if (p <= 0) return
  ctx.save()
  const uk = fitFont(ctx, teks, 'T5Judul', ukuran, lebarMaks)
  const w = ctx.measureText(teks).width
  const kiri = x - w / 2
  const jumlah = jepit(p) * teks.length
  const utuh = Math.floor(jumlah)
  const lebarUtuh = ctx.measureText(teks.slice(0, utuh)).width
  const lebarNext = ctx.measureText(teks.slice(0, utuh + 1)).width
  ctx.beginPath()
  ctx.rect(kiri - 6, y - uk * 1.3, 6 + campur(lebarUtuh, lebarNext, jumlah - utuh) + (p >= 1 ? 12 : 0), uk * 2)
  ctx.clip()
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(40,8,0,0.65)'
  ctx.shadowBlur = 7
  ctx.fillStyle = '#fffaf2'
  ctx.fillText(teks, kiri, y)
  ctx.restore()
}

function bungkusBaris(ctx, teks, lebar) {
  const baris = []
  let b = ''
  for (const kata of teks.split(/\s+/)) {
    const coba = b ? `${b} ${kata}` : kata
    if (ctx.measureText(coba).width > lebar && b) { baris.push(b); b = kata } else b = coba
  }
  if (b) baris.push(b)
  return baris
}

// Nama penutup: huruf demi huruf (sapuan diagonal) + pantulan.
let kanvasNama, kunciNama
function namaPantul(ctx, nama, progres, alpha, K) {
  if (alpha <= 0.003 || progres <= 0) return
  const W = Math.round(DW * K), H = Math.round(150 * K)
  const kunci = `${nama}|${K}`
  if (kunciNama !== kunci) { kanvasNama = [createCanvas(W, H), createCanvas(W, H)]; kunciNama = kunci }
  const [atas, bawah] = kanvasNama
  const a = atas.getContext('2d')
  a.setTransform(1, 0, 0, 1, 0, 0)
  a.clearRect(0, 0, W, H)
  a.setTransform(K, 0, 0, K, 0, 0)
  const uk = fitFont(a, nama, 'T5Judul', 66, 900)
  const total = a.measureText(nama).width
  const huruf = [...nama]
  const dasar = 90
  let x = 508 - total / 2
  let terpakai = ''
  huruf.forEach((h, i) => {
    terpakai += h
    const w = a.measureText(terpakai).width - a.measureText(terpakai.slice(0, -h.length)).width
    const p = jepit(progres * huruf.length - i)
    if (p > 0) {
      a.save()
      if (p < 1) {
        const r = (w + uk) * p
        a.beginPath()
        a.moveTo(x - 2, dasar - uk)
        a.lineTo(x - 2 + r, dasar - uk)
        a.lineTo(x - 2 + r - uk * 0.6, dasar + uk * 0.3)
        a.lineTo(x - 2, dasar + uk * 0.3)
        a.clip()
      }
      a.fillStyle = '#fff'
      a.textAlign = 'left'
      a.fillText(h, x, dasar)
      a.restore()
    }
    x += w
  })
  const b = bawah.getContext('2d')
  b.setTransform(1, 0, 0, 1, 0, 0)
  b.globalCompositeOperation = 'source-over'
  b.clearRect(0, 0, W, H)
  b.translate(0, (dasar * 2 + 6) * K)
  b.scale(1, -1)
  b.drawImage(atas, 0, 0)
  b.setTransform(K, 0, 0, K, 0, 0)
  b.globalCompositeOperation = 'destination-in'
  const g = b.createLinearGradient(0, dasar + 4, 0, dasar + 6 + uk * 0.78)
  g.addColorStop(0, 'rgba(0,0,0,0.34)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  b.fillStyle = g
  b.fillRect(0, 0, DW, 150)
  ctx.save()
  ctx.globalAlpha = jepit(alpha)
  const geser = 308 - dasar
  ctx.drawImage(atas, 0, geser, DW, 150)
  ctx.drawImage(bawah, 0, geser, DW, 150)
  ctx.restore()
}

async function buatStudio(opts) {
  const namaRaw = String(opts.nama || '').trim().replace(/\s+/g, ' ');
  if (!namaRaw) throw new Error('Nama kosong');
  let nama = namaRaw;
  if (nama.length > 36) nama = nama.slice(0, 37).replace(/\s+\S*$/, '').slice(0, 36);
  const foto = opts.foto || [];
  if (!Array.isArray(foto) || foto.length !== JUMLAH_FOTO) throw new Error('Butuh tepat ' + JUMLAH_FOTO + ' foto');
  const teks = Object.assign({}, TEKS_BAWAAN, opts.teks || {});
  const gambarFoto = [];
  for (let i = 0; i < foto.length; i++) gambarFoto.push(await muatFoto(foto[i], i + 1));

  const K = opts.skala || SKALA_DEFAULT;
  const W = Math.round(DW * K / 2) * 2;
  const H = Math.round(DH * K / 2) * 2;
  const layar = createCanvas(W, H);
  const ctx = layar.getContext('2d');
  const aw = Math.round(AREA.w * K);
  const ah = Math.round(AREA.h * K);
  const area = createCanvas(aw, ah);
  const actx = area.getContext('2d');
  const citra = new ImageData(aw, ah);
  const piksel = citra.data;
  let akum = null;
  let sementara = null;

  const s1 = buatAdegan1(gambarFoto, teks, K);
  const s2 = buatAdegan2(gambarFoto[3], K);
  const s3 = buatAdegan3(gambarFoto[4], teks, K);

  function render3D(adegan, t, susun, cahaya, opsi) {
    const beda = (dt) => proyeksi(kamera(adegan, t + dt), 120, 90);
    const beda2 = (dt) => proyeksi(kamera(adegan, t + dt), 900, 480);
    const jarak = (f) => {
      const a = f(-0.5 / FPS);
      const b = f(0.5 / FPS);
      return Math.hypot(a[0] - b[0], a[1] - b[1]);
    };
    const jarakMaks = Math.max(jarak(beda), jarak(beda2));
    const n = Math.round(jepit(jarakMaks / 2.6, 1, 12));
    const sekali = (out, waktu) => {
      const cam = kamera(adegan, waktu);
      const daftar = susun.map((pair) => ({
        data: pair[0].data,
        w: pair[0].w,
        h: pair[0].h,
        M: matriksLapisan(cam, pair[0], K, pair[1])
      }));
      warp(out, aw, ah, daftar, cahaya, opsi);
    };
    if (n === 1) {
      sekali(piksel, t);
    } else {
      if (!akum) akum = new Uint16Array(piksel.length);
      if (!sementara) sementara = new Uint8ClampedArray(piksel.length);
      akum.fill(0);
      for (let s = 0; s < n; s++) {
        sekali(sementara, t + ((s + 0.5) / n - 0.5) * 0.8 / FPS);
        for (let i = 0; i < akum.length; i++) akum[i] += sementara[i];
      }
      for (let i = 0; i < akum.length; i++) piksel[i] = akum[i] / n;
    }
    actx.putImageData(citra, 0, 0);
    const lembut = jepit((jarakMaks - 9) / 14, 0, 3);
    ctx.save();
    ctx.beginPath();
    ctx.rect(AREA.x, AREA.y, AREA.w, AREA.h);
    ctx.clip();
    ctx.drawImage(area, AREA.x, AREA.y, AREA.w, AREA.h);
    if (lembut > 0.4) {
      ctx.filter = 'blur(' + (lembut * K).toFixed(2) + 'px)';
      ctx.drawImage(area, AREA.x, AREA.y, AREA.w, AREA.h);
    }
    ctx.restore();
  }

  function adegan1(t) {
    const benang = jepit((t - 6.05) / 1.25);
    const kata = jepit((t - 7.15) / 1.5);
    s1.meja.animasi({ x: 205, y: 195, w: 400, h: 290 }, benang.toFixed(3) + '|' + kata.toFixed(3), (c) => {
      gambarBenang(c, halus(benang));
      tulis(c, {
        teks: teks.tulisanMeja, x: 468, y: 424, sudut: -14, font: 'T5Tulisan', ukuran: 34, lebarMaks: 110, tebal: 0.018,
        warna: '#e6dccb', alpha: 0.9, p: kata, bayang: 'rgba(0,0,0,0.55)'
      });
    });
    const susun = [[s1.meja, 0]].concat(s1.polaroid.map((p, i) => {
      const jatuh = 1 - halus((t - 4.4 - i * 0.14) / 1.3);
      return [p, p.tinggi + jatuh * (5 + i * 4)];
    }));
    render3D('s1', t, susun, s1.cahaya, {
      geserX: Math.round(Math.sin(t * 0.9) * 14 * K),
      geserY: Math.round(Math.sin(t * 0.57 + 1) * 7 * K),
      terang: 1 + Math.sin(t * 2.3) * 0.015,
      grain: 7,
      benih: Math.floor(t * FPS)
    });
  }

  function adegan2(t) {
    render3D('s2', t, [[s2.foto, 0]], s2.cahaya, {
      terang: 1 + Math.sin(t * 7.1) * 0.012 + Math.sin(t * 3.3) * 0.022,
      grain: 13,
      benih: Math.floor(t * FPS)
    });
    const p = (t - 12.72) / 1.55;
    if (p > 0) {
      const cam = kamera('s2', t);
      const pos = proyeksi(cam, 505, 281);
      ctx.save();
      ctx.beginPath();
      ctx.rect(AREA.x, AREA.y, AREA.w, AREA.h);
      ctx.clip();
      ctx.translate(pos[0], pos[1]);
      ctx.rotate(cam.roll * Math.PI / 180);
      ctx.scale(cam.zoom, cam.zoom);
      ketik(ctx, teks.ketik, 0, 0, 20, p, 320);
      ctx.restore();
    }
  }

  function adegan3(t) {
    const atas = jepit((t - 17.2) / 1.1);
    const bawah = jepit((t - 19.9) / 1.35);
    const lipat = halus((t - 16.9) / 1.3) * (1 + 0.05 * Math.sin((t - 18) * 1.8));
    s3.kartu.animasi({ x: 180, y: 60, w: 660, h: 420 }, atas.toFixed(3) + '|' + bawah.toFixed(3) + '|' + lipat.toFixed(3), (c) => {
      gambarFotoKartu(c, s3.gambar, 0.15 + 0.85 * lipat);
      tulis(c, {
        teks: teks.tulisanAtas, x: 602, y: 142, sudut: 16, font: 'T5Tulisan', ukuran: 32, lebarMaks: 196, tebal: 0.024,
        warna: '#1d1208', p: atas, bayang: 'rgba(255,240,200,0.5)'
      });
      tulis(c, {
        teks: teks.tulisanBawah, x: 356, y: 377, sudut: 15, font: 'T5Tulisan', ukuran: 32, lebarMaks: 184, tebal: 0.024,
        warna: '#d8412f', p: bawah, bayang: 'rgba(255,240,200,0.4)'
      });
    });
    const kayu = jepit((t - 21.95) / 1.3);
    s3.meja.animasi({ x: 280, y: 420, w: 450, h: 55 }, kayu.toFixed(3), (c) => {
      tulis(c, {
        teks: teks.tulisanKayu, x: 505, y: 446, font: 'T5Judul', ukuran: 31, lebarMaks: 360,
        warna: '#fbeacb', alpha: 0.85, p: kayu, bayang: 'rgba(60,25,0,0.45)'
      });
    });
    render3D('s3', t, [[s3.meja, 0], [s3.kartu, 14]], s3.cahaya, {
      terang: 1 + Math.sin(t * 2.1) * 0.018,
      grain: 6,
      benih: Math.floor(t * FPS)
    });
    const buram = halus((t - 24.25) / 0.9) * 6.5;
    if (buram > 0.2) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(AREA.x, AREA.y, AREA.w, AREA.h);
      ctx.clip();
      ctx.filter = 'blur(' + (buram * K).toFixed(2) + 'px)';
      ctx.drawImage(area, AREA.x, AREA.y, AREA.w, AREA.h);
      ctx.restore();
    }
    const a = halus((t - 24.2) / 0.55);
    if (a > 0) {
      const zoom = 1 + (t - 24.2) * 0.006;
      ctx.save();
      ctx.translate(508, 217 + (1 - a) * 8);
      ctx.scale(zoom, zoom);
      teksTengah(ctx, teks.penutup, 0, 0, 'T5Judul', 40, '#f3e9d2', a * 0.96, 540);
      ctx.restore();
    }
  }

  function penutup(t) {
    const a = 1 - halus((t - 39.55) / 0.75);
    if (t < 40.35) {
      const m = halus((t - 36.2) / 0.6);
      const warna = 'rgb(' + Math.round(campur(255, 233, m)) + ',' + Math.round(campur(255, 72, m)) + ',' + Math.round(campur(255, 76, m)) + ')';
      teksTengah(ctx, teks.penutup, 508, 300, 'T5Judul', 43, warna, a, 700);
    }
    const sa = muncul(t, 40.25, 43.08, 0.65, 0.7);
    if (sa > 0) {
      ctx.save();
      let uk = 45;
      let baris;
      do {
        ctx.font = uk + 'px T5Kursif';
        baris = bungkusBaris(ctx, teks.pesan, 480);
        uk -= 2;
      } while (baris.length > 6 && uk > 20);
      const jarak = Math.min(64, (uk + 2) * 1.45);
      const y0 = 286 - (baris.length - 1) * jarak / 2 + 10;
      ctx.globalAlpha = sa;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fafafa';
      for (let i = 0; i < baris.length; i++) {
        ctx.fillText(baris[i], 508, y0 + i * jarak);
      }
      ctx.restore();
    }
    namaPantul(ctx, nama.toUpperCase(), (t - 43.15) / 1.3, 1 - halus((t - 46.95) / 0.5), K);
  }

  function gambar(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.setTransform(W / DW, 0, 0, H / DH, 0, 0);

    if (t < 2.2) {
      const a = muncul(t, 0.06, 2.02, 0.45, 0.45);
      teksTengah(ctx, teks.judul, 508, 241, 'T5Judul', 45.5, '#fcfcfc', a, 800);
      teksTengah(ctx, '-' + teks.artis + '-', 508, 266, 'T5Artis', 19.5, '#e9484f', a, 800);
    } else if (t < 4.38) {
      teksTengah(ctx, teks.editBy.replace('{nama}', nama), 508, 295, 'T5Sub', 25.5, '#fafafa', muncul(t, 2.33, 4.28, 0.45, 0.4), 800);
    } else if (t < 10.74) adegan1(t);
    else if (t < 16.87) adegan2(t);
    else if (t < 30.5) adegan3(t);

    if (t >= 4.38 && t < 5.2) {
      lapisWarna(ctx, '251,249,246', kurva(t, [[4.38, 1], [4.47, 0.93], [4.62, 0.58], [4.8, 0.34], [5.0, 0.13], [5.18, 0]]));
    }
    if (t > 10.45 && t < 11.3) {
      kilatBiru(ctx, kurva(t, [[10.45, 0], [10.65, 0.95], [10.76, 0.45], [10.84, 0]]),
        kurva(t, [[10.52, 0], [10.72, 0.96], [10.79, 0.5], [10.85, 0]]), (t - 10.45) / 0.45);
      lightLeak(ctx, kurva(t, [[10.72, 0], [10.82, 1], [10.95, 0.72], [11.07, 0.38], [11.24, 0]]), (t - 10.75) / 0.5);
    }
    if (t > 16.6 && t < 17.6) {
      kilatBiru(ctx, kurva(t, [[16.6, 0], [16.78, 0.9], [16.92, 0.5], [17.0, 0]]),
        kurva(t, [[16.7, 0], [16.87, 0.97], [16.94, 0.55], [17.02, 0]]), (t - 16.6) / 0.4);
      lightLeak(ctx, kurva(t, [[16.86, 0], [16.95, 1], [17.12, 0.85], [17.3, 0.35], [17.55, 0]]), (t - 16.9) / 0.55);
    }
    if (t > 30.2 && t < 31.15) {
      kilatBiru(ctx, kurva(t, [[30.2, 0], [30.38, 0.9], [30.48, 0.6], [30.58, 0]]),
        kurva(t, [[30.24, 0], [30.42, 0.97], [30.5, 0.96], [30.62, 0]]), (t - 30.2) / 0.35);
      lightLeak(ctx, kurva(t, [[30.46, 0], [30.54, 1], [30.72, 0.85], [30.9, 0.22], [31.15, 0]]), (t - 30.5) / 0.6);
    }

    if (t >= 4.38 && t < 30.5) {
      teksTengah(ctx, nama.toUpperCase(), 505, 504, 'T5Judul', 24, '#ec9457', t < 10.74 ? 0.2 : t < 16.87 ? 0.16 : 0.55, 380);
    }
    if (t >= 30.5) penutup(t);

    for (let i = 0; i < teks.subtitle.length; i++) {
      const sub = teks.subtitle[i];
      if (t < sub[0] || t > sub[1] || !sub[2]) continue;
      teksTengah(ctx, sub[2], 516, 556, 'T5Sub', 22.5, '#fff', muncul(t, sub[0], sub[1], 0.35, 0.3), 780);
    }
    return layar;
  }

  return { gambar, layar, lebar: W, tinggi: H };
}

async function renderTypograpy6(opts) {
  const output = opts.output;
  const audioFile = opts.audioFile;
  const crf = opts.crf || 21;
  const studio = await buatStudio(opts);

  const args = ['-y', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', studio.lebar + 'x' + studio.tinggi, '-r', String(FPS), '-i', 'pipe:0'];
  if (audioFile && fs.existsSync(audioFile)) args.push('-i', audioFile);
  else args.push('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo');
  args.push('-map', '0:v', '-map', '1:a:0?',
    '-af', 'apad,afade=t=out:st=' + (DURASI - 1.3) + ':d=1.3',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(crf), '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '128k', '-t', String(DURASI), '-movflags', '+faststart', output);

  const ff = spawn(process.env.FFMPEG_PATH || 'ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] });
  let galat = '';
  ff.stderr.on('data', (d) => { galat = (galat + d).slice(-2000); });
  ff.stdin.on('error', () => {});
  const selesai = new Promise((ok, gagal) => {
    ff.on('error', (e) => gagal(new Error('ffmpeg tidak bisa dijalankan: ' + e.message)));
    ff.on('close', (kode) => kode === 0 ? ok() : gagal(new Error('ffmpeg gagal (' + kode + '): ' + galat)));
  });
  selesai.catch(() => {});

  const total = Math.round(DURASI * FPS);
  for (let f = 0; f < total; f++) {
    if (ff.exitCode !== null || ff.stdin.destroyed) break;
    const kanvas = studio.gambar(f / FPS);
    if (!ff.stdin.write(Buffer.from(kanvas.data()))) {
      await Promise.race([once(ff.stdin, 'drain'), selesai]);
    }
    if (f % 3 === 0) await new Promise((r) => setImmediate(r));
  }
  ff.stdin.end();
  await selesai;
  return output;
}

let sedangRender = false;

async function handler(m, ctx) {
  const safeCtx = ctx || {};
  const sock = safeCtx.sock || safeCtx.conn || global.mainSock;
  const rawText = typeof safeCtx.text === 'string' ? safeCtx.text : String((m && m.text) || '').replace(/^\S+\s*/, '');
  const trimmed = rawText.trim();

  if (/^clear$/i.test(trimmed)) {
    fs.rmSync(CACHE_DIR, { recursive: true, force: true });
    fontSiap = false;
    await react(sock, m, '✅');
    return reply(sock, m, nahidaText('Cache font dan audio typograpy6 sudah dibersihkan.', null, 'TYPOGRAPY 6'));
  }

  const parts = trimmed.split('|').map((s) => s.trim()).filter(Boolean);
  let nama = parts[0] || '';
  let foto = parts.slice(1).filter((u) => /^https?:\/\//i.test(u));
  let repliedImg = null;
  try {
    repliedImg = await extractImageBuffer(m);
  } catch (_err) {}

  if (!foto.length && repliedImg) {
    foto = [repliedImg, repliedImg, repliedImg, repliedImg, repliedImg];
  } else if (foto.length > 0 && foto.length < JUMLAH_FOTO) {
    while (foto.length < JUMLAH_FOTO) {
      foto.push(foto[foto.length - 1]);
    }
  } else if (foto.length > JUMLAH_FOTO) {
    foto = foto.slice(0, JUMLAH_FOTO);
  }

  if (!nama || foto.length !== JUMLAH_FOTO) {
    return reply(sock, m, nahidaText(
      'kirim nama dan 1 sampai 5 url foto dipisah |, atau reply/kirim foto langsung dengan caption .typograpy6 nama.',
      [
        ['format', '.typograpy6 nama|url1|url2|url3|url4|url5'],
        ['url1', 'polaroid kiri'],
        ['url2', 'polaroid tengah'],
        ['url3', 'polaroid kanan'],
        ['url4', 'foto layar penuh (landscape)'],
        ['url5', 'foto di kartu (landscape)'],
        ['audio', 'otomatis dari github, atau reply audio/video untuk lagu custom'],
        ['reset', '.typograpy6 clear']
      ],
      'TYPOGRAPY 6'
    ));
  }

  if (sedangRender) {
    return reply(sock, m, nahidaText('Masih ada render typograpy6 yang berjalan, tunggu sebentar ya.', null, 'TYPOGRAPY 6'));
  }

  sedangRender = true;
  await react(sock, m, '⏳');
  let folder = null;
  try {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), 'typo6-'));
    const defaultAudio = await ensureAssets();
    let audioFile = defaultAudio;
    try {
      const customAudio = await extractQuotedAudio(m);
      if (customAudio && customAudio.length > 0) {
        audioFile = path.join(folder, 'custom_audio.bin');
        fs.writeFileSync(audioFile, customAudio);
      }
    } catch (_err) {}

    const output = path.join(folder, 'typograpy6.mp4');
    await renderTypograpy6({ nama, foto, audioFile, output, skala: SKALA_DEFAULT });

    await sock.sendMessage(m.chat, {
      video: fs.readFileSync(output),
      mimetype: 'video/mp4',
      caption: nahidaText('Video Penjaga Hati sudah selesai dibuat.', [['nama', nama]], 'TYPOGRAPY 6')
    }, { quoted: resolveQuoted(m) });
    await react(sock, m, '✅');
  } catch (e) {
    await react(sock, m, '❌');
    await reply(sock, m, nahidaText('Render gagal: ' + (e && e.message ? e.message : String(e)), null, 'TYPOGRAPY 6'));
  } finally {
    sedangRender = false;
    if (folder) fs.rmSync(folder, { recursive: true, force: true });
  }
}

handler.help = ['typograpy6 nama|url1|url2|url3|url4|url5'];
handler.tags = ['maker'];
handler.command = ['typograpy6', 'typography6', 'typo6'];
handler.description = 'Video typography Penjaga Hati (polaroid 3D + kartu lipat + surat)';
handler.cooldown = 15;
handler.limit = true;

export default handler;
