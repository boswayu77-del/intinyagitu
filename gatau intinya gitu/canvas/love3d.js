/*
 * Name = Love 3d
 * CREATOR = SINJUganteng
 * Bot = NAHIDA AI
 * NOTE = JGN HPS WM ASU
*/

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import https from 'node:https';
import dns from 'node:dns';
import { isIP } from 'node:net';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';

const ASSET_BASE = 'https://raw.githubusercontent.com/boswayu77-del/intinyagitu/main/gatau%20intinya%20gitu/assets/love3d';
const CACHE_DIR = path.join(os.tmpdir(), 'love3d_cache');

const DEFAULT_TEXTS = [
  'Karna', 'bersamamu',
  'semua', 'terasa',
  'indah',
  'Gundah',
  'gulana',
  'hatiku',
  "t'lah",
  'hancur',
  'sirna',
  'Janji', 'ku', 'tak', 'kan', 'ku', 'lepas',
  'wahai', 'kau',
  'bidadariku',
  'dari', 'surga',
  'tuk', 'selamanya'
];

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
  const lines = [];
  if (title) lines.push(boldTitle(title));
  if (message) lines.push(message);
  if (Array.isArray(details) && details.length > 0) {
    lines.push('');
    for (let i = 0; i < details.length; i++) {
      lines.push(sc(details[i][0]) + ' : ' + details[i][1]);
    }
  }
  return lines.join('\n');
}
function resolveQuoted(m) {
  if (m && m.raw) return m.raw;
  return m || undefined;
}
async function react(sock, m, emoji) {
  try {
    const key = m && m.raw && m.raw.key ? m.raw.key : (m && m.key ? m.key : null);
    if (sock && key && m && m.chat) {
      await sock.sendMessage(m.chat, { react: { text: emoji, key } });
    }
  } catch (_e) {}
}
async function reply(sock, m, text) {
  if (!sock || !m || !m.chat) return;
  return sock.sendMessage(m.chat, { text }, { quoted: resolveQuoted(m) });
}

function isPrivateIp(ip) {
  if (!ip) return true;
  if (ip === '::1' || ip === '::') return true;
  if (ip.indexOf('::ffff:') === 0) return isPrivateIp(ip.slice(7));
  if (ip.indexOf(':') !== -1) {
    const lower = ip.toLowerCase();
    return lower.indexOf('fc') === 0 || lower.indexOf('fd') === 0 || lower.indexOf('fe80') === 0;
  }
  const p = ip.split('.').map(Number);
  if (p.length !== 4) return true;
  if (p[0] === 10 || p[0] === 127 || p[0] === 0) return true;
  if (p[0] === 169 && p[1] === 254) return true;
  if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
  if (p[0] === 192 && p[1] === 168) return true;
  if (p[0] === 100 && p[1] >= 64 && p[1] <= 127) return true;
  return false;
}

async function assertPublicHost(hostname) {
  if (!hostname) throw new Error('Host URL tidak valid');
  if (hostname === 'localhost' || hostname.endsWith('.local')) throw new Error('Host lokal tidak diizinkan');
  if (isIP(hostname)) {
    if (isPrivateIp(hostname)) throw new Error('IP privat tidak diizinkan');
    return;
  }
  const addrs = await dns.promises.lookup(hostname, { all: true });
  if (!addrs || !addrs.length) throw new Error('Host tidak ditemukan');
  for (let i = 0; i < addrs.length; i++) {
    if (isPrivateIp(addrs[i].address)) throw new Error('Host mengarah ke IP privat');
  }
}

function fetchBuffer(urlStr, opts) {
  const options = opts || {};
  const maxBytes = options.maxBytes || 20 * 1024 * 1024;
  const maxRedir = options.maxRedir !== undefined ? options.maxRedir : 5;
  const checkSsrf = options.checkSsrf !== false;

  return new Promise((resolve, reject) => {
    let parsed;
    try {
      parsed = new URL(urlStr);
    } catch (_e) {
      return reject(new Error('URL tidak valid: ' + urlStr));
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return reject(new Error('Hanya URL http/https yang didukung'));
    }

    const startReq = () => {
      const lib = parsed.protocol === 'https:' ? https : http;
      const req = lib.get(parsed.href, {
        headers: { 'User-Agent': 'Mozilla/5.0 NahidaAI-Love3D/1.0' },
        timeout: 25000
      }, (res) => {
        const code = res.statusCode || 0;
        if (code >= 300 && code < 400 && res.headers.location) {
          res.resume();
          if (maxRedir <= 0) return reject(new Error('Terlalu banyak redirect'));
          let nextUrl;
          try {
            nextUrl = new URL(res.headers.location, parsed.href).href;
          } catch (_e) {
            return reject(new Error('Redirect URL tidak valid'));
          }
          return fetchBuffer(nextUrl, { maxBytes, maxRedir: maxRedir - 1, checkSsrf }).then(resolve, reject);
        }
        if (code < 200 || code >= 300) {
          res.resume();
          return reject(new Error('HTTP ' + code + ' saat mengambil ' + path.basename(parsed.pathname || 'file')));
        }
        const chunks = [];
        let total = 0;
        res.on('data', (chunk) => {
          total += chunk.length;
          if (total > maxBytes) {
            req.destroy();
            return reject(new Error('Ukuran file melebihi batas ' + Math.round(maxBytes / 1024 / 1024) + 'MB'));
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
    };

    if (checkSsrf) {
      assertPublicHost(parsed.hostname).then(startReq, reject);
    } else {
      startReq();
    }
  });
}

async function streamToBuffer(stream) {
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function getQuotedMessage(m) {
  if (m && m.quoted && m.quoted.message) return m.quoted.message;
  const rawMsg = m && m.raw && m.raw.message ? m.raw.message : (m && m.message ? m.message : null);
  if (!rawMsg) return null;
  const ext = rawMsg.extendedTextMessage;
  if (ext && ext.contextInfo && ext.contextInfo.quotedMessage) return ext.contextInfo.quotedMessage;
  const img = rawMsg.imageMessage;
  if (img && img.contextInfo && img.contextInfo.quotedMessage) return img.contextInfo.quotedMessage;
  const vid = rawMsg.videoMessage;
  if (vid && vid.contextInfo && vid.contextInfo.quotedMessage) return vid.contextInfo.quotedMessage;
  return null;
}

function unwrapMsg(msg) {
  if (!msg) return null;
  if (msg.ephemeralMessage && msg.ephemeralMessage.message) return unwrapMsg(msg.ephemeralMessage.message);
  if (msg.viewOnceMessage && msg.viewOnceMessage.message) return unwrapMsg(msg.viewOnceMessage.message);
  if (msg.viewOnceMessageV2 && msg.viewOnceMessageV2.message) return unwrapMsg(msg.viewOnceMessageV2.message);
  return msg;
}

async function extractImageBuffer(m) {
  const direct = unwrapMsg(m && m.raw && m.raw.message ? m.raw.message : (m && m.message ? m.message : null));
  if (direct && direct.imageMessage) {
    const s = await downloadContentFromMessage(direct.imageMessage, 'image');
    return streamToBuffer(s);
  }
  const quoted = unwrapMsg(getQuotedMessage(m));
  if (quoted && quoted.imageMessage) {
    const s = await downloadContentFromMessage(quoted.imageMessage, 'image');
    return streamToBuffer(s);
  }
  if (quoted && quoted.documentMessage && quoted.documentMessage.mimetype && quoted.documentMessage.mimetype.indexOf('image/') === 0) {
    const s = await downloadContentFromMessage(quoted.documentMessage, 'document');
    return streamToBuffer(s);
  }
  return null;
}

async function extractQuotedAudio(m) {
  const quoted = unwrapMsg(getQuotedMessage(m));
  if (!quoted) return null;
  if (quoted.audioMessage) {
    const s = await downloadContentFromMessage(quoted.audioMessage, 'audio');
    return streamToBuffer(s);
  }
  if (quoted.videoMessage) {
    const s = await downloadContentFromMessage(quoted.videoMessage, 'video');
    return streamToBuffer(s);
  }
  if (quoted.documentMessage && quoted.documentMessage.mimetype &&
      (quoted.documentMessage.mimetype.indexOf('audio/') === 0 || quoted.documentMessage.mimetype.indexOf('video/') === 0)) {
    const s = await downloadContentFromMessage(quoted.documentMessage, 'document');
    return streamToBuffer(s);
  }
  return null;
}

// =========================================================================
//  BUNDLED ENGINE & SCENE MODULES (Pure JS Software 3D, Zero NPM Deps)
// =========================================================================
const fontData = {};

const modMath = (() => {
// Math kecil: easing, random, matriks 3x4, vektor.

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const smoother = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const outCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inCubic = (t) => Math.pow(clamp(t), 3);
const outBack = (t, c = 1.9) => { t = clamp(t) - 1; return 1 + t * t * ((c + 1) * t + c); };

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Matriks affine 3x4 (row-major)
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
function mul(a, b) {
  return [
    a[0] * b[0] + a[1] * b[4] + a[2] * b[8], a[0] * b[1] + a[1] * b[5] + a[2] * b[9], a[0] * b[2] + a[1] * b[6] + a[2] * b[10], a[0] * b[3] + a[1] * b[7] + a[2] * b[11] + a[3],
    a[4] * b[0] + a[5] * b[4] + a[6] * b[8], a[4] * b[1] + a[5] * b[5] + a[6] * b[9], a[4] * b[2] + a[5] * b[6] + a[6] * b[10], a[4] * b[3] + a[5] * b[7] + a[6] * b[11] + a[7],
    a[8] * b[0] + a[9] * b[4] + a[10] * b[8], a[8] * b[1] + a[9] * b[5] + a[10] * b[9], a[8] * b[2] + a[9] * b[6] + a[10] * b[10], a[8] * b[3] + a[9] * b[7] + a[10] * b[11] + a[11],
  ];
}
const T = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
const S = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];
const RX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
const RY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
const RZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
/** gabungan: translate * rotY * rotX * rotZ * scale */
function TRS(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) {
  let m = T(x, y, z);
  if (ry) m = mul(m, RY(ry));
  if (rx) m = mul(m, RX(rx));
  if (rz) m = mul(m, RZ(rz));
  if (s !== 1) m = mul(m, S(s));
  return m;
}

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** Catmull-Rom melewati titik kontrol, hasilnya polyline halus */
function spline(pts, perSeg = 12, closed = false) {
  const out = [];
  const n = pts.length;
  const get = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    for (let k = 0; k < perSeg; k++) {
      const t = k / perSeg, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
    }
  }
  out.push(closed ? out[0].slice() : pts[n - 1].slice());
  return out;
}

/** titik + arah pada polyline, u = 0..1 sepanjang lintasan */
function along(path, u) {
  const n = path.length - 1;
  const f = clamp(u, 0, 0.99999) * n;
  const i = Math.floor(f), t = f - i;
  const a = path[i], b = path[i + 1];
  const p = mix3(a, b, t);
  const d = norm(sub(b, a));
  return { p, d, yaw: Math.atan2(d[0], d[2]), pitch: Math.asin(clamp(d[1], -1, 1)) };
}

return { clamp, lerp, prog, smooth, smoother, outCubic, inCubic, outBack, rng, I, mul, T, S, RX, RY, RZ, TRS, add, sub, scale, dot, cross, norm, mix3, spline, along };
})();

const modMaterial = (() => {
// Tekstur (mipmap) dan material toon.

const SHADE_MUL = [
  [0.60, 0.62, 0.83],
  [0.81, 0.83, 0.95],
  [1.00, 1.00, 1.00],
  [1.08, 1.08, 1.07],
];
const bandOf = (s) => (s < 0.40 ? 0 : s < 0.62 ? 1 : s < 0.91 ? 2 : 3);

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const pack = (r, g, b, a = 255) => ((a << 24) | (Math.min(255, b | 0) << 16) | (Math.min(255, g | 0) << 8) | Math.min(255, r | 0)) >>> 0;

class Texture {
  /** w,h harus pangkat dua. data = Uint32Array RGBA */
  constructor(w, h, data, clampUV = false) {
    this.w = w; this.h = h; this.clamp = clampUV;
    this.lw = Math.log2(w) | 0;
    this.levels = [{ w, h, data }];
    let cw = w, ch = h, src = data;
    while (cw > 4 && ch > 4) {
      const nw = cw >> 1, nh = ch >> 1, dst = new Uint32Array(nw * nh);
      for (let y = 0; y < nh; y++) {
        for (let x = 0; x < nw; x++) {
          let r = 0, g = 0, b = 0, a = 0;
          for (let k = 0; k < 4; k++) {
            const c = src[(y * 2 + (k >> 1)) * cw + x * 2 + (k & 1)];
            const al = c >>> 24;
            r += (c & 255) * al; g += ((c >>> 8) & 255) * al; b += ((c >>> 16) & 255) * al; a += al;
          }
          dst[y * nw + x] = a ? pack(r / a, g / a, b / a, a / 4) : 0;
        }
      }
      this.levels.push({ w: nw, h: nh, data: dst });
      cw = nw; ch = nh; src = dst;
    }
  }

  static fromFn(w, h, fn, clampUV = false) {
    const d = new Uint32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const c = fn((x + 0.5) / w, (y + 0.5) / h);
        d[y * w + x] = pack(c[0], c[1], c[2], c.length > 3 ? c[3] : 255);
      }
    }
    return new Texture(w, h, d, clampUV);
  }

  shaded(mulRGB) {
    const src = this.levels[0].data;
    const d = new Uint32Array(src.length);
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      d[i] = pack((c & 255) * mulRGB[0], ((c >>> 8) & 255) * mulRGB[1], ((c >>> 16) & 255) * mulRGB[2], c >>> 24);
    }
    return new Texture(this.w, this.h, d, this.clamp);
  }
}

const materials = [];
const cache = new Map();

/**
 * color: '#rrggbb' | tex: Texture | unlit | alpha (<1 = transparan) | alphaTest
 * double: dua sisi | cls: 0 lingkungan, 1 jalan, 2 menyala (tidak kena malam/kabut)
 */
function material(o) {
  const key = o.tex ? null : JSON.stringify(o);
  if (key && cache.has(key)) return cache.get(key);
  const rgb = o.color ? hex(o.color) : [255, 255, 255];
  const m = {
    index: materials.length,
    tex: o.tex || null,
    unlit: !!o.unlit,
    alpha: o.alpha === undefined ? 1 : o.alpha,
    alphaTest: !!o.alphaTest,
    double: !!o.double,
    cls: o.cls || 0,
    noInk: !!o.noInk,
    bilinear: !!o.bilinear,
    rgb,
    bands: SHADE_MUL.map((k) => (o.unlit ? pack(rgb[0], rgb[1], rgb[2]) : pack(rgb[0] * k[0], rgb[1] * k[1], rgb[2] * k[2]))),
    _tb: [null, null, null, null],
    texBand(b) {
      if (this.unlit || b === 2) return this.tex;
      return this._tb[b] || (this._tb[b] = this.tex.shaded(SHADE_MUL[b]));
    },
  };
  materials.push(m);
  if (key) cache.set(key, m);
  return m;
}

const C = (color, extra) => material({ color, ...extra });

return { Texture, material, materials, C, hex, pack, bandOf, SHADE_MUL };
})();

const modPost = (() => {
// Efek setelah render: garis tinta, malam, kabut, downsample, motion blur, overlay.

const INK = 0xff5a2a22; // ABGR -> rgb(34,42,90)

/** garis tinta + grading malam + kabut, langsung di buffer supersample */
function finishScene(R, { night = 0, fogColor = [226, 238, 249], fogStart = 60, fogEnd = 340, fogMax = 0.52, thick = 2, skyRow }) {
  const { w, h, color, depth, ids } = R;
  // LUT malam: gelap kebiruan
  const lr = new Uint8Array(512), lg = new Uint8Array(512), lb = new Uint8Array(512);
  for (let cls = 0; cls < 2; cls++) {
    const n = night * (cls === 0 ? 1 : 0.3);
    for (let v = 0; v < 256; v++) {
      lr[cls * 256 + v] = v * (1 - n) + (8 + v * 0.20) * n;
      lg[cls * 256 + v] = v * (1 - n) + (14 + v * 0.27) * n;
      lb[cls * 256 + v] = v * (1 - n) + (38 + v * 0.50) * n;
    }
  }
  const fr = fogColor[0], fg = fogColor[1], fb = fogColor[2];
  const izStart = 1 / fogStart;
  const fogK = 1 / (fogEnd - fogStart);
  const t = thick, tw = thick * w;
  const ink = new Uint8Array(w * h);

  // 1) deteksi tepi
  for (let y = 0; y < h; y++) {
    let p = y * w;
    for (let x = 0; x < w; x++, p++) {
      const id = ids[p], z = depth[p];
      if (x + t < w) {
        const q = p + t, id2 = ids[q];
        if (id !== id2) {
          if (depth[q] > z) { if (!(id2 & 0x2000)) ink[p] = 1; } else if (!(id & 0x2000)) ink[q] = 1;
        } else if (x >= t && id && !(id & 0x2000)) {
          const lap = depth[p - t] + depth[q] - 2 * z;
          if (lap > 0.045 * z || lap < -0.045 * z) ink[p] = 1;
        }
      }
      if (y + t < h) {
        const q = p + tw, id2 = ids[q];
        if (id !== id2) {
          if (depth[q] > z) { if (!(id2 & 0x2000)) ink[p] = 1; } else if (!(id & 0x2000)) ink[q] = 1;
        } else if (y >= t && id && !(id & 0x2000)) {
          const lap = depth[p - tw] + depth[q] - 2 * z;
          if (lap > 0.045 * z || lap < -0.045 * z) ink[p] = 1;
        }
      }
    }
  }

  // 2) warnai
  for (let y = 0; y < h; y++) {
    let p = y * w;
    for (let x = 0; x < w; x++, p++) {
      const id = ids[p];
      let c = color[p];
      let z = depth[p];
      if (ink[p]) {
        c = INK;
        if (!z) z = depth[p + 1] || depth[p - 1] || depth[p + w] || depth[p - w] || 1 / 100;
      } else if (!id && !z) continue;
      const cls = id >>> 14;
      if (cls === 2 && !ink[p]) continue;
      let r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255;
      if (night > 0 && cls < 2) {
        const o = cls * 256;
        r = lr[o + r]; g = lg[o + g]; b = lb[o + b];
      }
      if (z && z < izStart && cls === 0) {
        let f = (1 / z - fogStart) * fogK;
        if (f > 1) f = 1;
        const a = (f * fogMax * 256) | 0;
        r += ((fr - r) * a) >> 8; g += ((fg - g) * a) >> 8; b += ((fb - b) * a) >> 8;
      }
      color[p] = 0xff000000 | (b << 16) | (g << 8) | r;
    }
  }
}

/** downsample area-average (faktor boleh pecahan, mis. 1.5) */
class Downsampler {
  constructor(sw, sh, w, h) {
    this.sw = sw; this.sh = sh; this.w = w; this.h = h;
    this.xt = Downsampler.taps(sw, w);
    this.yt = Downsampler.taps(sh, h);
    this.tmp = new Uint32Array(w * sh);
  }
  static taps(src, dst) {
    const f = src / dst, n = Math.ceil(f) + 1;
    const idx = new Int32Array(dst * n), wt = new Int32Array(dst * n);
    for (let i = 0; i < dst; i++) {
      const a = i * f, b = (i + 1) * f;
      let sum = 0, k = 0;
      for (let s = Math.floor(a); s < Math.ceil(b - 1e-9) && k < n; s++, k++) {
        const cov = Math.min(b, s + 1) - Math.max(a, s);
        idx[i * n + k] = Math.min(s, src - 1);
        wt[i * n + k] = Math.round((cov / f) * 256);
        sum += wt[i * n + k];
      }
      wt[i * n] += 256 - sum;
    }
    return { idx, wt, n };
  }
  run(src, out) {
    const { sw, sh, w, h, tmp } = this;
    if (sw === w && sh === h) { out.set(src); return; }
    const { idx: xi, wt: xw, n: xn } = this.xt;
    for (let y = 0; y < sh; y++) {
      const row = y * sw;
      for (let x = 0, k = 0; x < w; x++, k += xn) {
        let rb = 0, g = 0;
        for (let j = 0; j < xn; j++) {
          const we = xw[k + j];
          if (!we) continue;
          const c = src[row + xi[k + j]];
          rb += (c & 0xff00ff) * we; g += (c & 0xff00) * we;
        }
        tmp[y * w + x] = ((rb >>> 8) & 0xff00ff) | ((g >>> 8) & 0xff00);
      }
    }
    const { idx: yi, wt: yw, n: yn } = this.yt;
    for (let y = 0; y < h; y++) {
      const k = y * yn;
      for (let x = 0; x < w; x++) {
        let rb = 0, g = 0;
        for (let j = 0; j < yn; j++) {
          const we = yw[k + j];
          if (!we) continue;
          const c = tmp[yi[k + j] * w + x];
          rb += (c & 0xff00ff) * we; g += (c & 0xff00) * we;
        }
        out[y * w + x] = 0xff000000 | ((rb >>> 8) & 0xff00ff) | ((g >>> 8) & 0xff00);
      }
    }
  }
}

/** motion blur dari gerak kamera (reproyeksi depth ke kamera frame sebelumnya) */
function motionBlur(src, out, w, h, depth, sw, sh, cam, prev, strength = 0.6) {
  const G = 16;
  const gw = Math.ceil(w / G) + 1, gh = Math.ceil(h / G) + 1;
  const vx = new Float32Array(gw * gh), vy = new Float32Array(gw * gh);
  const focal = cam.focal * (w / sw);
  const pf = prev.focal * (w / prev.w);
  let maxV = 0;
  for (let j = 0; j < gh; j++) {
    for (let i = 0; i < gw; i++) {
      const x = Math.min(i * G, w - 1), y = Math.min(j * G, h - 1);
      const dx = Math.min(sw - 1, Math.floor(((x + 0.5) * sw) / w)), dy = Math.min(sh - 1, Math.floor(((y + 0.5) * sh) / h));
      const iz = depth[dy * sw + dx];
      const z = iz ? 1 / iz : 400;
      const X = ((x - w / 2) * z) / focal, Y = (-(y - h / 2) * z) / focal;
      const p = [0, 1, 2].map((k) => cam.eye[k] + cam.r[k] * X + cam.u[k] * Y + cam.f[k] * z);
      const d = [p[0] - prev.eye[0], p[1] - prev.eye[1], p[2] - prev.eye[2]];
      const Z = d[0] * prev.f[0] + d[1] * prev.f[1] + d[2] * prev.f[2];
      let ux = 0, uy = 0;
      if (Z > 0.5) {
        const px = w / 2 + (pf * (d[0] * prev.r[0] + d[1] * prev.r[1] + d[2] * prev.r[2])) / Z;
        const py = h / 2 - (pf * (d[0] * prev.u[0] + d[1] * prev.u[1] + d[2] * prev.u[2])) / Z;
        ux = (x - px) * strength; uy = (y - py) * strength;
      }
      const len = Math.hypot(ux, uy), lim = w * 0.036;
      if (len > lim) { ux *= lim / len; uy *= lim / len; }
      vx[j * gw + i] = ux; vy[j * gw + i] = uy;
      maxV = Math.max(maxV, Math.min(len, lim));
    }
  }
  if (maxV < 2.5) { out.set(src); return; }
  for (let y = 0; y < h; y++) {
    const gy = y / G, j = gy | 0, fy = gy - j;
    for (let x = 0; x < w; x++) {
      const gx = x / G, i = gx | 0, fx = gx - i;
      const a = j * gw + i, b = a + 1, c = a + gw, d = c + 1;
      const ux = (vx[a] * (1 - fx) + vx[b] * fx) * (1 - fy) + (vx[c] * (1 - fx) + vx[d] * fx) * fy;
      const uy = (vy[a] * (1 - fx) + vy[b] * fx) * (1 - fy) + (vy[c] * (1 - fx) + vy[d] * fx) * fy;
      const len = Math.abs(ux) + Math.abs(uy);
      const p = y * w + x;
      if (len < 2) { out[p] = src[p]; continue; }
      let n = 3 + ((len / 4) | 0);
      if (n > 14) n = 14;
      let rb = 0, g = 0;
      for (let s = 0; s < n; s++) {
        const t = s / (n - 1) - 0.5;
        let sx = (x + ux * t + 0.5) | 0, sy = (y + uy * t + 0.5) | 0;
        if (sx < 0) sx = 0; else if (sx >= w) sx = w - 1;
        if (sy < 0) sy = 0; else if (sy >= h) sy = h - 1;
        const q = src[sy * w + sx];
        rb += q & 0xff00ff; g += q & 0xff00;
      }
      const r = (rb & 0xffff) / n, bl = (rb >>> 16) / n, gg = g / n;
      out[p] = 0xff000000 | (bl << 16) | (gg & 0xff00) | r;
    }
  }
}

/** kilatan warna layar penuh dengan garis-garis miring */
function flash(out, w, h, rgb, a, t, facets) {
  if (a <= 0.01) return;
  const [r, g, b] = rgb;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x, c = out[p];
      let lift = 0, k = Math.min(256, (a * 256) | 0);
      if (facets) {
        const s = 640 / w, u = x * s, v = y * s;
        const i = Math.floor((u * 0.9 + v * 0.44 + t * 500) / 150), j = Math.floor((-u * 0.55 + v * 0.84) / 185), l = Math.floor((u * 0.12 - v + t * 180) / 210);
        const hsh = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(l, 83492791)) >>> 0;
        lift = [-22, 0, 0, 20, 62, -10, 8, 0][(hsh >>> 4) & 7];
        k = Math.min(256, (k * (lift > 40 ? 1 : 0.92)) | 0);
      } else if (Math.sin((x + y * 0.55 + t * 2200) * 0.018) + Math.sin((x * 1.7 + y - t * 900) * 0.007) > 1.1) lift = 60;
      const cr = c & 255, cg = (c >>> 8) & 255, cb = (c >>> 16) & 255;
      out[p] = 0xff000000 |
        ((cb + (((Math.min(255, b + lift) - cb) * k) >> 8)) << 16) |
        ((cg + (((Math.min(255, g + lift) - cg) * k) >> 8)) << 8) |
        (cr + (((Math.min(255, r + lift) - cr) * k) >> 8));
    }
  }
}

return { finishScene, Downsampler, motionBlur, flash };
})();

const modMesh = ((M) => {
// Pembuat geometri 3D.

const LIGHT = M.norm([0.45, 0.78, 0.55]);
let GLOBAL_ID = 1;
const nextId = () => { GLOBAL_ID = (GLOBAL_ID % 8100) + 1; return GLOBAL_ID; };

/** Triangulasi polygon (boleh berlubang) dengan dekomposisi trapesium, aturan even-odd */
function triangulate(contours) {
  const edges = [];
  const ys = [];
  for (const c of contours) {
    for (let i = 0; i < c.length; i++) {
      const p = c[i], q = c[(i + 1) % c.length];
      ys.push(p[1]);
      if (Math.abs(p[1] - q[1]) < 1e-9) continue;
      const lo = p[1] < q[1] ? p : q, hi = p[1] < q[1] ? q : p;
      edges.push({ y0: lo[1], y1: hi[1], x0: lo[0], k: (hi[0] - lo[0]) / (hi[1] - lo[1]) });
    }
  }
  ys.sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < ys.length - 1; i++) {
    const a = ys[i], b = ys[i + 1];
    if (b - a < 1e-7) continue;
    const mid = (a + b) / 2;
    const act = edges.filter((e) => e.y0 <= mid && e.y1 > mid).sort((p, q) => (p.x0 + p.k * (mid - p.y0)) - (q.x0 + q.k * (mid - q.y0)));
    for (let j = 0; j + 1 < act.length; j += 2) {
      const l = act[j], r = act[j + 1];
      const p0 = [l.x0 + l.k * (a - l.y0), a], p1 = [r.x0 + r.k * (a - r.y0), a];
      const p2 = [r.x0 + r.k * (b - r.y0), b], p3 = [l.x0 + l.k * (b - l.y0), b];
      if (Math.abs(p1[0] - p0[0]) > 1e-6) out.push([p0, p1, p2]);
      if (Math.abs(p2[0] - p3[0]) > 1e-6) out.push([p0, p2, p3]);
    }
  }
  return out;
}

class Mesh {
  constructor(pos, attr, tris, mats, ids) {
    this.pos = pos; this.attr = attr; this.tris = tris; this.mats = mats; this.ids = ids;
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i < pos.length; i += 3) {
      x0 = Math.min(x0, pos[i]); x1 = Math.max(x1, pos[i]);
      y0 = Math.min(y0, pos[i + 1]); y1 = Math.max(y1, pos[i + 1]);
      z0 = Math.min(z0, pos[i + 2]); z1 = Math.max(z1, pos[i + 2]);
    }
    this.center = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    this.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2;
  }
}

class Builder {
  constructor() {
    this.p = []; this.a = []; this.t = []; this.m = []; this.id = [];
    this.stack = [M.I];
    this.forced = 0;
  }
  get mat() { return this.stack[this.stack.length - 1]; }
  with(m, fn) { this.stack.push(M.mul(this.mat, m)); fn(); this.stack.pop(); return this; }
  at(x, y, z, fn, ry = 0, rx = 0, rz = 0, s = 1) { return this.with(M.TRS(x, y, z, ry, rx, rz, s), fn); }
  /** semua bentuk di dalam group berbagi satu id (tanpa garis tinta di antaranya) */
  group(fn) { const prev = this.forced; this.forced = prev || nextId(); fn(); this.forced = prev; return this; }
  pid() { return this.forced || nextId(); }

  vert(x, y, z, u, v, nx, ny, nz) {
    const m = this.mat;
    this.p.push(m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]);
    let ax = m[0] * nx + m[1] * ny + m[2] * nz, ay = m[4] * nx + m[5] * ny + m[6] * nz, az = m[8] * nx + m[9] * ny + m[10] * nz;
    const l = Math.hypot(ax, ay, az) || 1;
    const sh = 0.5 + 0.5 * (ax * LIGHT[0] + ay * LIGHT[1] + az * LIGHT[2]) / l;
    this.a.push(u, v, sh);
    return this.p.length / 3 - 1;
  }
  tri(i, j, k, mat, id) { this.t.push(i, j, k); this.m.push(mat.index); this.id.push(id); }
  quadI(i, j, k, l, mat, id) { this.tri(i, j, k, mat, id); this.tri(i, k, l, mat, id); }

  /** quad 4 titik berlawanan jarum jam dilihat dari depan */
  quad(p0, p1, p2, p3, mat, uv = [[0, 1], [1, 1], [1, 0], [0, 0]], id = this.pid()) {
    const n = M.norm(M.cross(M.sub(p1, p0), M.sub(p3, p0)));
    const v = [p0, p1, p2, p3].map((p, i) => this.vert(p[0], p[1], p[2], uv[i][0], uv[i][1], n[0], n[1], n[2]));
    this.quadI(v[0], v[1], v[2], v[3], mat, id);
    return this;
  }
  /** persegi menghadap +z */
  rect(cx, cy, cz, w, h, mat, uv) {
    const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
    return this.quad([x0, y0, cz], [x1, y0, cz], [x1, y1, cz], [x0, y1, cz], mat, uv);
  }
  /** persegi mendatar menghadap +y */
  floor(cx, y, cz, w, d, mat, uvScale = 0, id) {
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    const uv = uvScale
      ? [[x0 / uvScale, z1 / uvScale], [x1 / uvScale, z1 / uvScale], [x1 / uvScale, z0 / uvScale], [x0 / uvScale, z0 / uvScale]]
      : undefined;
    return this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], mat, uv, id);
  }
  box(cx, cy, cz, w, h, d, mat) {
    const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    const id = this.pid();
    const q = (a, b, c, e) => this.quad(a, b, c, e, mat, undefined, id);
    q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    return this;
  }

  /** elipsoid; keep(nx,ny,nz) bisa melubangi permukaan */
  sphere(cx, cy, cz, rx, ry, rz, mat, o = {}) {
    const su = o.su || 14, sv = o.sv || 9;
    const p0 = o.p0 || 0, p1 = o.p1 === undefined ? Math.PI : o.p1;
    const id = this.pid();
    const grid = [];
    for (let j = 0; j <= sv; j++) {
      const phi = p0 + ((p1 - p0) * j) / sv;
      for (let i = 0; i <= su; i++) {
        const th = (i / su) * Math.PI * 2;
        const n = [Math.sin(phi) * Math.sin(th), Math.cos(phi), Math.sin(phi) * Math.cos(th)];
        const s = o.inside ? -1 : 1;
        grid.push({ v: this.vert(cx + n[0] * rx, cy + n[1] * ry, cz + n[2] * rz, (i / su) * (o.uS || 1), (j / sv) * (o.vS || 1), (s * n[0]) / rx, (s * n[1]) / ry, (s * n[2]) / rz), n });
      }
    }
    const W = su + 1;
    for (let j = 0; j < sv; j++) {
      for (let i = 0; i < su; i++) {
        const a = grid[j * W + i], b = grid[(j + 1) * W + i], c = grid[(j + 1) * W + i + 1], d = grid[j * W + i + 1];
        if (o.keep) {
          const n = M.norm([a.n[0] + c.n[0], a.n[1] + c.n[1], a.n[2] + c.n[2]]);
          if (!o.keep(n[0], n[1], n[2])) continue;
        }
        if (o.inside) this.quadI(a.v, d.v, c.v, b.v, mat, id);
        else this.quadI(a.v, b.v, c.v, d.v, mat, id);
      }
    }
    return this;
  }

  /** silinder/kerucut tegak, alas di (x,y,z) */
  cyl(x, y, z, r0, r1, h, mat, o = {}) {
    const n = o.seg || 10, id = this.pid();
    const ring = (r, yy, ny) => {
      const a = [];
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t);
        a.push(this.vert(x + s * r, yy, z + c * r, i / n, (yy - y) / (h || 1), s * h, ny, c * h));
      }
      return a;
    };
    const lo = ring(r0, y, r0 - r1), hi = ring(r1, y + h, r0 - r1);
    for (let i = 0; i < n; i++) this.quadI(lo[i], lo[i + 1], hi[i + 1], hi[i], mat, id);
    const cap = (r, yy, up) => {
      if (r <= 0.001) return;
      const c = this.vert(x, yy, z, 0.5, 0.5, 0, up, 0), cid = this.pid();
      const rr = [];
      for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 2; rr.push(this.vert(x + Math.sin(t) * r, yy, z + Math.cos(t) * r, 0, 0, 0, up, 0)); }
      for (let i = 0; i < n; i++) up > 0 ? this.tri(c, rr[i], rr[i + 1], mat, cid) : this.tri(c, rr[i + 1], rr[i], mat, cid);
    };
    if (o.cap !== false) { cap(r1, y + h, 1); if (o.bottom) cap(r0, y, -1); }
    return this;
  }

  /** torus di bidang XY (menghadap +z), arc a0..a1 */
  torus(cx, cy, cz, R, r, mat, o = {}) {
    const su = o.su || 32, sv = o.sv || 8, a0 = o.a0 || 0, a1 = o.a1 === undefined ? Math.PI * 2 : o.a1;
    const id = this.pid(), grid = [];
    for (let i = 0; i <= su; i++) {
      const u = a0 + ((a1 - a0) * i) / su, cu = Math.cos(u), su_ = Math.sin(u);
      for (let j = 0; j <= sv; j++) {
        const v = (j / sv) * Math.PI * 2, cv = Math.cos(v), sv_ = Math.sin(v);
        grid.push(this.vert(cx + (R + r * cv) * cu, cy + (R + r * cv) * su_, cz + r * sv_, i / su, j / sv, cv * cu, cv * su_, sv_));
      }
    }
    const W = sv + 1;
    for (let i = 0; i < su; i++) for (let j = 0; j < sv; j++) this.quadI(grid[i * W + j], grid[(i + 1) * W + j], grid[(i + 1) * W + j + 1], grid[i * W + j + 1], mat, id);
    return this;
  }

  /** pipa mengikuti polyline */
  tube(path, r, mat, o = {}) {
    const n = o.seg || 6, id = this.pid(), rings = [];
    let side = null;
    for (let i = 0; i < path.length; i++) {
      const d = M.norm(M.sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]));
      if (!side) side = M.norm(M.cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      side = M.norm(M.sub(side, M.scale(d, M.dot(side, d))));
      const up = M.cross(side, d);
      const ring = [];
      for (let k = 0; k <= n; k++) {
        const t = (k / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
        const nn = [side[0] * c + up[0] * s, side[1] * c + up[1] * s, side[2] * c + up[2] * s];
        ring.push(this.vert(path[i][0] + nn[0] * r, path[i][1] + nn[1] * r, path[i][2] + nn[2] * r, k / n, i / (path.length - 1), nn[0], nn[1], nn[2]));
      }
      rings.push(ring);
    }
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) this.quadI(rings[i][k], rings[i + 1][k], rings[i + 1][k + 1], rings[i][k + 1], mat, id);
    return this;
  }
  rod(a, b, r, mat, seg = 6) { return this.tube([a, b], r, mat, { seg }); }

  /** pita tebal (jalan) mengikuti polyline */
  ribbon(path, width, thick, top, side, o = {}) {
    const idT = this.pid(), idS = this.pid(), hw = width / 2;
    let len = 0;
    const pts = path.map((p, i) => {
      if (i) len += Math.hypot(...M.sub(p, path[i - 1]));
      const d = M.norm(M.sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]));
      const s = M.norm(M.cross(d, [0, 1, 0]));
      const up = M.cross(s, d);
      return { l: M.sub(p, M.scale(s, hw)), r: M.add(p, M.scale(s, hw)), s, up, v: len / (o.vLen || 4) };
    });
    const down = (p) => [p[0], p[1] - thick, p[2]];
    const strip = (A, B, mat, id, nrm, uA, uB) => {
      let prev = null;
      for (const q of pts) {
        const n = nrm(q), a = A(q), b = B(q);
        const i = this.vert(a[0], a[1], a[2], uA, q.v, n[0], n[1], n[2]);
        const j = this.vert(b[0], b[1], b[2], uB, q.v, n[0], n[1], n[2]);
        if (prev) this.quadI(prev[0], prev[1], j, i, mat, id);
        prev = [i, j];
      }
    };
    strip((q) => q.l, (q) => q.r, top, idT, (q) => q.up, 0, 1);
    if (thick > 0) {
      strip((q) => down(q.l), (q) => q.l, side, idS, (q) => M.scale(q.s, -1), 0, 1);
      strip((q) => q.r, (q) => down(q.r), side, idS, (q) => q.s, 0, 1);
      strip((q) => down(q.r), (q) => down(q.l), side, idS, () => [0, -1, 0], 0, 1);
    }
    return this;
  }

  /** bentuk 2D [[x,y]] di bidang XY diekstrusi ke -z */
  extrude(contours, depth, face, sideMat, o = {}) {
    if (typeof contours[0][0] === 'number') contours = [contours];
    const id = this.pid(), sid = this.pid();
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const c of contours) for (const [x, y] of c) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
    const uv = (p) => [(p[0] - bx0) / (bx1 - bx0), 1 - (p[1] - by0) / (by1 - by0)];
    for (const t of triangulate(contours)) {
      const v = t.map((p) => { const q = uv(p); return this.vert(p[0], p[1], 0, q[0], q[1], 0, 0, 1); });
      this.tri(v[0], v[1], v[2], face, id);
      if (o.back) { const w = t.map((p) => this.vert(p[0], p[1], -depth, 0, 0, 0, 0, -1)); this.tri(w[0], w[2], w[1], face, id); }
    }
    if (depth > 0 && sideMat) {
      for (let c of contours) {
        let area = 0;
        for (let i = 0; i < c.length; i++) { const p = c[i], q = c[(i + 1) % c.length]; area += p[0] * q[1] - q[0] * p[1]; }
        if (contours.length === 1 && area < 0) c = c.slice().reverse();
        for (let i = 0; i < c.length; i++) {
          const p = c[i], q = c[(i + 1) % c.length];
          let nx = q[1] - p[1], ny = -(q[0] - p[0]);
          const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
          const a = this.vert(p[0], p[1], 0, 0, 0, nx, ny, 0), b = this.vert(q[0], q[1], 0, 1, 0, nx, ny, 0);
          const d = this.vert(p[0], p[1], -depth, 0, 1, nx, ny, 0), e = this.vert(q[0], q[1], -depth, 1, 1, nx, ny, 0);
          this.quadI(a, d, e, b, sideMat, sid);
        }
      }
    }
    return this;
  }
  /** cakram menghadap +z */
  disc(cx, cy, cz, r, mat, seg = 14) {
    const id = this.pid(), c = this.vert(cx, cy, cz, 0.5, 0.5, 0, 0, 1), ring = [];
    for (let i = 0; i <= seg; i++) { const t = (i / seg) * Math.PI * 2; ring.push(this.vert(cx + Math.cos(t) * r, cy + Math.sin(t) * r, cz, 0, 0, 0, 0, 1)); }
    for (let i = 0; i < seg; i++) this.tri(c, ring[i], ring[i + 1], mat, id);
    return this;
  }

  build() {
    return new Mesh(new Float32Array(this.p), new Float32Array(this.a), new Int32Array(this.t), new Uint16Array(this.m), new Uint16Array(this.id));
  }
  get empty() { return this.t.length === 0; }
}

// ---- bentuk 2D bantu ----
const shapes = {
  circle(r, n = 20, cx = 0, cy = 0) { return Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * Math.PI * 2), cy + r * Math.sin((i / n) * Math.PI * 2)]); },
  star(r0, r1, k, rot = Math.PI / 2) { return Array.from({ length: k * 2 }, (_, i) => { const r = i % 2 ? r1 : r0, a = rot + (i / (k * 2)) * Math.PI * 2; return [r * Math.cos(a), r * Math.sin(a)]; }); },
  roundRect(w, h, r, n = 5) {
    const out = [];
    const corners = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]];
    for (const [x, y, q] of corners) for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2; out.push([x + r * Math.cos(a), y + r * Math.sin(a)]); }
    return out;
  },
  heart(s, n = 40) {
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      return [(-x * s) / 16, ((y + 2.5) * s) / 16];
    });
  },
};

return { Builder, Mesh, triangulate, shapes, nextId, LIGHT };
})(modMath);

const modRaster = ((materialMod, M) => {
const { materials, bandOf } = materialMod;
// Rasterizer z-buffer di CPU. Depth disimpan sebagai 1/z (besar = dekat).

const NEAR = 0.35;
const FAR = 900;

class Camera {
  constructor(c, w, h) {
    this.eye = c.eye;
    const f = M.norm(M.sub(c.target, c.eye));
    let r = M.norm(M.cross(f, [0, 1, 0]));
    let u = M.cross(r, f);
    if (c.roll) {
      const cs = Math.cos(c.roll), sn = Math.sin(c.roll);
      const r2 = M.add(M.scale(r, cs), M.scale(u, sn));
      u = M.sub(M.scale(u, cs), M.scale(r, sn));
      r = r2;
    }
    this.r = r; this.u = u; this.f = f;
    this.w = w; this.h = h;
    this.focal = h / 2 / Math.tan((c.fov * Math.PI) / 360);
    this.V = [r[0], r[1], r[2], -M.dot(r, c.eye), u[0], u[1], u[2], -M.dot(u, c.eye), f[0], f[1], f[2], -M.dot(f, c.eye)];
  }
  project(p) {
    const V = this.V;
    const X = V[0] * p[0] + V[1] * p[1] + V[2] * p[2] + V[3];
    const Y = V[4] * p[0] + V[5] * p[1] + V[6] * p[2] + V[7];
    const Z = V[8] * p[0] + V[9] * p[1] + V[10] * p[2] + V[11];
    return [this.w / 2 + (this.focal * X) / Z, this.h / 2 - (this.focal * Y) / Z, Z];
  }
}

// tiga vertex layar: x, y, 1/z, u, v, shade
const Q = new Float64Array(18);
const clipIn = new Float64Array(6 * 4);
const clipOut = new Float64Array(6 * 6);

class Renderer {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.color = new Uint32Array(w * h);
    this.depth = new Float32Array(w * h);
    this.ids = new Uint16Array(w * h);
    this.tv = new Float64Array(3 * 4096);
    this.later = [];
  }

  begin(cam, skyRow) {
    this.cam = new Camera(cam, this.w, this.h);
    const { w, h, color } = this;
    for (let y = 0; y < h; y++) color.fill(skyRow(y / h, y), y * w, (y + 1) * w);
    this.depth.fill(0);
    this.ids.fill(0);
    this.later.length = 0;
  }

  /** gambar mesh; model = matriks 3x4; alpha = pengali transparansi */
  draw(mesh, model = null, idOff = 0, alpha = 1) {
    if (!mesh || !mesh.tris.length || alpha <= 0.004) return;
    const cam = this.cam;
    const m = model ? M.mul(cam.V, model) : cam.V;
    const c = mesh.center;
    const cX = m[0] * c[0] + m[1] * c[1] + m[2] * c[2] + m[3];
    const cY = m[4] * c[0] + m[5] * c[1] + m[6] * c[2] + m[7];
    const cZ = m[8] * c[0] + m[9] * c[1] + m[10] * c[2] + m[11];
    const sc = model ? Math.max(Math.hypot(model[0], model[4], model[8]), Math.hypot(model[1], model[5], model[9]), Math.hypot(model[2], model[6], model[10])) : 1;
    const R = mesh.radius * sc;
    if (cZ + R < NEAR || cZ - R > FAR) return;
    const tx = this.w / 2 / cam.focal, ty = this.h / 2 / cam.focal;
    if (Math.abs(cX) - R * Math.hypot(1, tx) > cZ * tx) return;
    if (Math.abs(cY) - R * Math.hypot(1, ty) > cZ * ty) return;

    const pos = mesh.pos, n = pos.length / 3;
    if (this.tv.length < n * 3) this.tv = new Float64Array(n * 3);
    const tv = this.tv;
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      const x = pos[j], y = pos[j + 1], z = pos[j + 2];
      tv[j] = m[0] * x + m[1] * y + m[2] * z + m[3];
      tv[j + 1] = m[4] * x + m[5] * y + m[6] * z + m[7];
      tv[j + 2] = m[8] * x + m[9] * y + m[10] * z + m[11];
    }
    this.emit(mesh, tv, idOff, alpha, false);
    // transparan digambar belakangan
    if (alpha < 1 || mesh.hasBlend === undefined) mesh.hasBlend = mesh.mats.some((k) => materials[k].alpha < 1);
    if (mesh.hasBlend || alpha < 1) this.later.push({ mesh, tv: tv.slice(0, n * 3), idOff, alpha, z: cZ });
  }

  flush() {
    this.later.sort((a, b) => b.z - a.z);
    for (const d of this.later) this.emit(d.mesh, d.tv, d.idOff, d.alpha, true);
    this.later.length = 0;
  }

  emit(mesh, tv, idOff, alpha, blendPass) {
    const { tris, mats, ids, attr } = mesh;
    const f = this.cam.focal, hw = this.w / 2, hh = this.h / 2;
    for (let t = 0, k = 0; t < mats.length; t++, k += 3) {
      const mat = materials[mats[t]];
      const a = mat.alpha * alpha;
      const isBlend = a < 1;
      if (isBlend !== blendPass) continue;
      const i0 = tris[k], i1 = tris[k + 1], i2 = tris[k + 2];
      const z0 = tv[i0 * 3 + 2], z1 = tv[i1 * 3 + 2], z2 = tv[i2 * 3 + 2];
      if (z0 < NEAR && z1 < NEAR && z2 < NEAR) continue;
      const ident = ((mat.cls << 14) | (mat.noInk ? 0x2000 : 0) | ((ids[t] + idOff) & 0x1fff)) || 1;
      if (z0 >= NEAR && z1 >= NEAR && z2 >= NEAR) {
        let w = 0;
        for (let v = 0; v < 3; v++) {
          const i = v === 0 ? i0 : v === 1 ? i1 : i2;
          const iz = 1 / tv[i * 3 + 2];
          Q[w++] = hw + f * tv[i * 3] * iz;
          Q[w++] = hh - f * tv[i * 3 + 1] * iz;
          Q[w++] = iz;
          Q[w++] = attr[i * 3];
          Q[w++] = attr[i * 3 + 1];
          Q[w++] = attr[i * 3 + 2];
        }
        this.tri(mat, ident, a);
      } else {
        // potong terhadap bidang dekat
        let c = 0;
        for (const i of [i0, i1, i2]) {
          clipIn[c++] = tv[i * 3]; clipIn[c++] = tv[i * 3 + 1]; clipIn[c++] = tv[i * 3 + 2];
          clipIn[c++] = attr[i * 3]; clipIn[c++] = attr[i * 3 + 1]; clipIn[c++] = attr[i * 3 + 2];
        }
        let no = 0;
        for (let v = 0; v < 3; v++) {
          const p = v * 6, q = ((v + 1) % 3) * 6;
          const pin = clipIn[p + 2] >= NEAR, qin = clipIn[q + 2] >= NEAR;
          if (pin) { for (let j = 0; j < 6; j++) clipOut[no * 6 + j] = clipIn[p + j]; no++; }
          if (pin !== qin) {
            const s = (NEAR - clipIn[p + 2]) / (clipIn[q + 2] - clipIn[p + 2]);
            for (let j = 0; j < 6; j++) clipOut[no * 6 + j] = clipIn[p + j] + (clipIn[q + j] - clipIn[p + j]) * s;
            no++;
          }
        }
        for (let e = 1; e + 1 < no; e++) {
          let w = 0;
          for (const vi of [0, e, e + 1]) {
            const p = vi * 6, iz = 1 / clipOut[p + 2];
            Q[w++] = hw + f * clipOut[p] * iz;
            Q[w++] = hh - f * clipOut[p + 1] * iz;
            Q[w++] = iz;
            Q[w++] = clipOut[p + 3]; Q[w++] = clipOut[p + 4]; Q[w++] = clipOut[p + 5];
          }
          this.tri(mat, ident, a);
        }
      }
    }
  }

  tri(mat, ident, alpha) {
    const x0 = Q[0], y0 = Q[1], x1 = Q[6], y1 = Q[7], x2 = Q[12], y2 = Q[13];
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (!(Math.abs(area) > 1e-7)) return;
    if (!mat.double && area > 0) return;
    const W = this.w, H = this.h;
    if ((x0 < 0 && x1 < 0 && x2 < 0) || (x0 > W && x1 > W && x2 > W)) return;

    // urutkan berdasarkan y
    let ax = x0, ay = y0, bx = x1, by = y1, cx = x2, cy = y2, tx, ty;
    if (by < ay) { tx = ax; ty = ay; ax = bx; ay = by; bx = tx; by = ty; }
    if (cy < ay) { tx = ax; ty = ay; ax = cx; ay = cy; cx = tx; cy = ty; }
    if (cy < by) { tx = bx; ty = by; bx = cx; by = cy; cx = tx; cy = ty; }
    let yS = Math.ceil(ay - 0.5), yE = Math.ceil(cy - 0.5);
    if (yS < 0) yS = 0;
    if (yE > H) yE = H;
    if (yS >= yE) return;

    const inv = 1 / area;
    const e1x = x1 - x0, e1y = y1 - y0, e2x = x2 - x0, e2y = y2 - y0;
    const iz0 = Q[2], diz1 = Q[8] - iz0, diz2 = Q[14] - iz0;
    const zx = (diz1 * e2y - diz2 * e1y) * inv, zy = (diz2 * e1x - diz1 * e2x) * inv;
    const kAC = (cx - ax) / (cy - ay || 1e-9), kAB = (bx - ax) / (by - ay || 1e-9), kBC = (cx - bx) / (cy - by || 1e-9);
    const color = this.color, depth = this.depth, ids = this.ids;

    const s0 = Q[5], s1 = Q[11], s2 = Q[17];
    const b0 = bandOf(s0), flatBand = b0 === bandOf(s1) && b0 === bandOf(s2);
    const blend = alpha < 1;

    if (!mat.tex) {
      const col = mat.bands[flatBand ? b0 : 2];
      if (blend) {
        const a = (alpha * 256) | 0, ia = 256 - a;
        const srb = (col & 0xff00ff) * a, sg = (col & 0x00ff00) * a;
        for (let y = yS; y < yE; y++) {
          const yc = y + 0.5;
          let xa = ax + kAC * (yc - ay), xb = yc < by ? ax + kAB * (yc - ay) : bx + kBC * (yc - by);
          if (xa > xb) { tx = xa; xa = xb; xb = tx; }
          let xs = Math.ceil(xa - 0.5), xe = Math.ceil(xb - 0.5);
          if (xs < 0) xs = 0;
          if (xe > W) xe = W;
          let iz = iz0 + zx * (xs + 0.5 - x0) + zy * (yc - y0);
          for (let p = y * W + xs, end = y * W + xe; p < end; p++, iz += zx) {
            if (iz > depth[p]) {
              const d = color[p];
              color[p] = 0xff000000 | ((((d & 0xff00ff) * ia + srb) >>> 8) & 0xff00ff) | ((((d & 0x00ff00) * ia + sg) >>> 8) & 0x00ff00);
            }
          }
        }
        return;
      }
      if (flatBand || mat.unlit) {
        for (let y = yS; y < yE; y++) {
          const yc = y + 0.5;
          let xa = ax + kAC * (yc - ay), xb = yc < by ? ax + kAB * (yc - ay) : bx + kBC * (yc - by);
          if (xa > xb) { tx = xa; xa = xb; xb = tx; }
          let xs = Math.ceil(xa - 0.5), xe = Math.ceil(xb - 0.5);
          if (xs < 0) xs = 0;
          if (xe > W) xe = W;
          let iz = iz0 + zx * (xs + 0.5 - x0) + zy * (yc - y0);
          for (let p = y * W + xs, end = y * W + xe; p < end; p++, iz += zx) {
            if (iz > depth[p]) { depth[p] = iz; color[p] = col; ids[p] = ident; }
          }
        }
        return;
      }
      // toon halus: shade diinterpolasi lalu dikuantisasi
      const sa = s0 * iz0, ds1 = s1 * Q[8] - sa, ds2 = s2 * Q[14] - sa;
      const sx = (ds1 * e2y - ds2 * e1y) * inv, sy = (ds2 * e1x - ds1 * e2x) * inv;
      const bands = mat.bands;
      for (let y = yS; y < yE; y++) {
        const yc = y + 0.5;
        let xa = ax + kAC * (yc - ay), xb = yc < by ? ax + kAB * (yc - ay) : bx + kBC * (yc - by);
        if (xa > xb) { tx = xa; xa = xb; xb = tx; }
        let xs = Math.ceil(xa - 0.5), xe = Math.ceil(xb - 0.5);
        if (xs < 0) xs = 0;
        if (xe > W) xe = W;
        let iz = iz0 + zx * (xs + 0.5 - x0) + zy * (yc - y0);
        let sv = sa + sx * (xs + 0.5 - x0) + sy * (yc - y0);
        for (let p = y * W + xs, end = y * W + xe; p < end; p++, iz += zx, sv += sx) {
          if (iz > depth[p]) {
            depth[p] = iz; ids[p] = ident;
            const s = sv / iz;
            color[p] = bands[s < 0.4 ? 0 : s < 0.62 ? 1 : s < 0.91 ? 2 : 3];
          }
        }
      }
      return;
    }

    // ---- bertekstur ----
    const tex = mat.texBand(bandOf((s0 + s1 + s2) / 3));
    const TW = tex.w, TH = tex.h;
    const u0 = Q[3] * TW * iz0, v0 = Q[4] * TH * iz0;
    const du1 = Q[9] * TW * Q[8] - u0, du2 = Q[15] * TW * Q[14] - u0;
    const dv1 = Q[10] * TH * Q[8] - v0, dv2 = Q[16] * TH * Q[14] - v0;
    const ux = (du1 * e2y - du2 * e1y) * inv, uy = (du2 * e1x - du1 * e2x) * inv;
    const vx = (dv1 * e2y - dv2 * e1y) * inv, vy = (dv2 * e1x - dv1 * e2x) * inv;
    const nl = tex.levels.length - 1;
    const test = mat.alphaTest, bil = mat.bilinear, clampUV = tex.clamp;

    for (let y = yS; y < yE; y++) {
      const yc = y + 0.5;
      let xa = ax + kAC * (yc - ay), xb = yc < by ? ax + kAB * (yc - ay) : bx + kBC * (yc - by);
      if (xa > xb) { tx = xa; xa = xb; xb = tx; }
      let xs = Math.ceil(xa - 0.5), xe = Math.ceil(xb - 0.5);
      if (xs < 0) xs = 0;
      if (xe > W) xe = W;
      if (xs >= xe) continue;
      const dx = xs + 0.5 - x0, dy = yc - y0;
      let iz = iz0 + zx * dx + zy * dy, uz = u0 + ux * dx + uy * dy, vz = v0 + vx * dx + vy * dy;

      // level mipmap per baris
      const half = (xe - xs) / 2;
      const mz = iz + zx * half;
      const z = 1 / mz, mu = (uz + ux * half) * z, mv = (vz + vx * half) * z;
      const a1 = (ux - mu * zx) * z, a2 = (vx - mv * zx) * z, a3 = (uy - mu * zy) * z, a4 = (vy - mv * zy) * z;
      const rho = Math.max(a1 * a1 + a2 * a2, (a3 * a3 + a4 * a4) * 0.3);
      let lv = rho > 1.6 ? (Math.log2(rho) * 0.5) | 0 : 0;
      if (lv > nl) lv = nl;
      const L = tex.levels[lv], data = L.data, lw = L.w, lh = L.h, mw = lw - 1, mh = lh - 1;

      if (bil && !blend) {
        const su = lw / TW, sv = lh / TH;
        for (let p = y * W + xs, end = y * W + xe; p < end; p++, iz += zx, uz += ux, vz += vx) {
          if (iz > depth[p]) {
            const zz = 1 / iz;
            let fu = uz * zz * su - 0.5, fv = vz * zz * sv - 0.5;
            if (fu < 0) fu = 0; else if (fu > mw) fu = mw;
            if (fv < 0) fv = 0; else if (fv > mh) fv = mh;
            const iu = fu | 0, iv = fv | 0;
            const iu1 = iu < mw ? iu + 1 : iu, iv1 = iv < mh ? iv + 1 : iv;
            const wu = ((fu - iu) * 256) | 0, wv = ((fv - iv) * 256) | 0;
            const c00 = data[iv * lw + iu], c10 = data[iv * lw + iu1], c01 = data[iv1 * lw + iu], c11 = data[iv1 * lw + iu1];
            const rbT = ((((c00 & 0xff00ff) * (256 - wu) + (c10 & 0xff00ff) * wu) >>> 8) & 0xff00ff);
            const rbB = ((((c01 & 0xff00ff) * (256 - wu) + (c11 & 0xff00ff) * wu) >>> 8) & 0xff00ff);
            const gT = ((((c00 & 0xff00) * (256 - wu) + (c10 & 0xff00) * wu) >>> 8) & 0xff00);
            const gB = ((((c01 & 0xff00) * (256 - wu) + (c11 & 0xff00) * wu) >>> 8) & 0xff00);
            if (test && (c00 >>> 24) < 128) continue;
            depth[p] = iz; ids[p] = ident;
            color[p] = 0xff000000 | (((rbT * (256 - wv) + rbB * wv) >>> 8) & 0xff00ff) | (((gT * (256 - wv) + gB * wv) >>> 8) & 0xff00);
          }
        }
        continue;
      }

      for (let p = y * W + xs, end = y * W + xe; p < end; p++, iz += zx, uz += ux, vz += vx) {
        if (iz > depth[p]) {
          const zz = 1 / iz;
          let tu = (uz * zz) >> lv, tv = (vz * zz) >> lv;
          if (clampUV) {
            if (tu < 0) tu = 0; else if (tu > mw) tu = mw;
            if (tv < 0) tv = 0; else if (tv > mh) tv = mh;
          } else { tu &= mw; tv &= mh; }
          const c = data[tv * lw + tu];
          if (blend) {
            const a = ((c >>> 24) * alpha * 256) / 255 | 0;
            if (a > 0) {
              const d = color[p], ia = 256 - a;
              color[p] = 0xff000000 | ((((d & 0xff00ff) * ia + (c & 0xff00ff) * a) >>> 8) & 0xff00ff) | ((((d & 0xff00) * ia + (c & 0xff00) * a) >>> 8) & 0xff00);
            }
          } else {
            if (test && (c >>> 24) < 128) continue;
            depth[p] = iz; color[p] = c | 0xff000000; ids[p] = ident;
          }
        }
      }
    }
  }
}

return { Renderer, Camera, NEAR };
})(modMaterial, modMath);

const modText3d = ((font, meshMod, materialMod) => {
const { Builder, triangulate } = meshMod;
const { C } = materialMod;
// Teks 3D: muka huruf + dinding samping + rim tebal (stiker) + ekstrusi.

const STYLES = {
  white: { face: '#ffffff', side: '#3b2b78', inner: '#232a66', innerR: 0.022, rim: '#f42a72', rimR: 0.07, deep: '#8f1650' },
  navy: { face: '#181c4e', side: '#3a2a70', inner: '#ffffff', innerR: 0.030, rim: '#f42a72', rimR: 0.078, deep: '#96164f' },
};
const cache = new Map();

function contoursOf(g) {
  return g.c.map((a) => { const out = []; for (let i = 0; i < a.length; i += 2) out.push([a[i], a[i + 1]]); return out; });
}

/** titik-titik garis luar yang digeser r, dengan sambungan bulat */
function offsetLoop(c, r) {
  const out = [];
  const n = c.length;
  const normal = (i) => { const p = c[i], q = c[(i + 1) % n]; const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };
  for (let i = 0; i < n; i++) {
    const a = normal((i - 1 + n) % n), b = normal(i), p = c[i];
    let a0 = Math.atan2(a[1], a[0]), d = Math.atan2(b[1], b[0]) - a0;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    const steps = d > 0.5 ? Math.ceil(d / 0.5) : 1;
    for (let s = 0; s <= steps; s++) { const t = a0 + (d * s) / steps; out.push({ p, o: [p[0] + Math.cos(t) * r, p[1] + Math.sin(t) * r], convex: d > 0 }); }
  }
  return out;
}

function addFlat(b, tris, z, ox, oy, mat, id) {
  for (const t of tris) {
    const v = t.map((p) => b.vert(p[0] - ox, p[1] - oy, z, 0, 0, 0, 0, 1));
    b.tri(v[0], v[1], v[2], mat, id);
  }
}
function addStroke(b, contours, r, z, ox, oy, mat, id) {
  for (const c of contours) {
    const loop = offsetLoop(c, r);
    for (let i = 0; i < loop.length; i++) {
      const A = loop[i], B = loop[(i + 1) % loop.length];
      const v = (q) => b.vert(q[0] - ox, q[1] - oy, z, 0, 0, 0, 0, 1);
      if (A.p === B.p) { b.tri(v(A.p), v(A.o), v(B.o), mat, id); continue; }
      const a = v(A.p), d = v(A.o), e = v(B.o), f = v(B.p);
      b.quadI(a, d, e, f, mat, id);
    }
  }
}
function addWalls(b, loop, z0, z1, ox, oy, mat, id) {
  for (let i = 0; i < loop.length; i++) {
    const p = loop[i], q = loop[(i + 1) % loop.length];
    let nx = q[1] - p[1], ny = -(q[0] - p[0]);
    const l = Math.hypot(nx, ny);
    if (l < 1e-6) continue;
    nx /= l; ny /= l;
    const v = (pt, z) => b.vert(pt[0] - ox, pt[1] - oy, z, 0, 0, nx, ny, 0);
    b.quadI(v(p, z0), v(p, z1), v(q, z1), v(q, z0), mat, id);
  }
}

function glyph(ch, style) {
  const key = style + ch;
  if (cache.has(key)) return cache.get(key);
  const g = font[ch];
  let res = null;
  if (g) {
    const s = STYLES[style];
    const b = new Builder();
    const contours = contoursOf(g);
    const ox = g.a / 2, oy = 0.36;
    if (contours.length) {
      const flat = { unlit: true, cls: 2, double: true };
      const tris = triangulate(contours);
      addFlat(b, tris, 0, ox, oy, C(s.face, flat), 8101);
      for (const c of contours) addWalls(b, c, 0, -0.07, ox, oy, C(s.side, { cls: 2, double: true }), 8102);
      addFlat(b, tris, -0.030, ox, oy, C(s.inner, flat), 8103);
      addStroke(b, contours, s.innerR, -0.030, ox, oy, C(s.inner, flat), 8103);
      addFlat(b, tris, -0.075, ox, oy, C(s.rim, flat), 8104);
      addStroke(b, contours, s.rimR, -0.075, ox, oy, C(s.rim, flat), 8104);
      const deep = C(s.deep, { cls: 2, double: true });
      for (const c of contours) addWalls(b, offsetLoop(c, s.rimR).map((q) => q.o), -0.076, -0.25, ox, oy, deep, 8105);
    }
    res = { mesh: contours.length ? b.build() : null, adv: g.a };
  }
  cache.set(key, res);
  return res;
}

/** bersihkan teks: buang karakter yang tidak ada di font (mis. emoji) */
function sanitize(s, max = 18) {
  return Array.from(String(s || '').normalize('NFC')).filter((c) => font[c]).join('').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** tata letak kata, terpusat di x = 0. size = tinggi em dalam satuan dunia */
function word(str, style = 'white') {
  const letters = [];
  let x = 0;
  for (const ch of str) {
    const g = glyph(ch, style);
    if (!g) continue;
    const adv = g.adv + 0.012;
    letters.push({ mesh: g.mesh, x: x + adv / 2 });
    x += adv;
  }
  for (const l of letters) l.x -= x / 2;
  return { letters, width: x };
}

return { word, sanitize, contoursOf, font, clearCache: () => cache.clear() };
})(fontData, modMesh, modMaterial);

const modAssets = ((materialMod, mathMod) => {
const { Texture, material, C } = materialMod;
const { rng } = mathMod;
// Palet warna, tekstur prosedural, dan material bersama.

const P = {
  pink: '#f42a72', crimson: '#c4195a', rose: '#ff6fa2', blush: '#ffc4d8',
  red: '#e8365f', white: '#fbfcff', cream: '#eef3fd',
  navy: '#1f2660', ink: '#161b45', royal: '#3e57c6', blue: '#6685dc', sky: '#a7c1ef', pale: '#d3e2f8',
  silver: '#c6d0ea', skin: '#f2c3a2',
};

const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** voronoi berulang untuk ubin batu */
function cobbleTex(size, cells, seed, fills, grout, groutW) {
  const r = rng(seed);
  const pts = [];
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) pts.push([(i + 0.15 + r() * 0.7) / cells, (j + 0.15 + r() * 0.7) / cells, (r() * fills.length) | 0, r()]);
  return Texture.fromFn(size, size, (u, v) => {
    const ci = Math.floor(u * cells), cj = Math.floor(v * cells);
    let d1 = 9, d2 = 9, best = null;
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        const i = (ci + di + cells) % cells, j = (cj + dj + cells) % cells;
        const p = pts[j * cells + i];
        let dx = u - p[0], dy = v - p[1];
        dx -= Math.round(dx); dy -= Math.round(dy);
        const d = Math.hypot(dx, dy);
        if (d < d1) { d2 = d1; d1 = d; best = p; } else if (d < d2) d2 = d;
      }
    }
    if (d2 - d1 < groutW) return rgb(grout);
    const c = rgb(fills[best[2]]);
    const hatch = best[3] > 0.55 && Math.floor((u + (best[3] > 0.8 ? v : -v)) * size / 9) % 3 === 0;
    const dots = best[3] < 0.2 && (Math.floor(u * size) % 10 < 3 && Math.floor(v * size) % 10 < 3);
    return hatch || dots ? [c[0] - 34, c[1] - 28, c[2] - 10] : c;
  });
}

let cached = null;
function mats() {
  if (cached) return cached;
  const ground = cobbleTex(512, 7, 11, ['#dbe8fb', '#c6daf6', '#eaf2fd', '#b4ccf2', '#d0e0f9'], '#5670c2', 0.0085);
  const hill = cobbleTex(256, 6, 5, ['#9db6ec', '#b3c9f3', '#8aa5e4'], '#e8f0fd', 0.012);
  const stripes = Texture.fromFn(256, 256, (u, v) => {
    const k = Math.floor(u * 16);
    if (u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98) return rgb('#4a63b8');
    return rgb(k % 2 ? '#e6effd' : '#a9c3ef');
  });
  const dots = Texture.fromFn(256, 256, (u, v) => {
    if (u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98) return rgb('#4a63b8');
    const a = (u * 14) % 1 - 0.5, b = (v * 14 + (Math.floor(u * 14) % 2) * 0.5) % 1 - 0.5;
    return rgb(a * a + b * b < 0.06 ? '#6f8bd6' : '#c9dbf7');
  });
  const road = Texture.fromFn(256, 256, (u, v) => {
    const e = Math.min(u, 1 - u);
    if (e < 0.035) return rgb('#8d1148');
    if (e < 0.075) return rgb('#ff8fb6');
    if (e > 0.105 && e < 0.13) return rgb('#ffe3ee');
    if (Math.abs(u - 0.5) < 0.022 && (v % 1) < 0.55) return rgb('#fff4f8');
    if (Math.floor(v * 34) % 9 === 0 && e > 0.14) return rgb('#e0226a');
    return rgb(P.pink);
  });
  const cloud = Texture.fromFn(256, 128, (u, v) => {
    const a = (u * 9) % 1 - 0.5, b = (v * 6) % 1 - 0.5;
    const arc = Math.abs(Math.hypot(a, b * 1.4) - 0.36) < 0.045 && b > 0.05 && ((Math.floor(u * 9) + Math.floor(v * 6)) % 3 === 0);
    if (arc) return rgb('#8fabe2');
    if (v > 0.62 && Math.floor(u * 80) % 3 === 0 && Math.floor(v * 40) % 3 === 0) return rgb('#b7cbf0');
    return rgb('#fbfdff');
  });
  const quilt = Texture.fromFn(256, 256, (u, v) => {
    const a = ((u * 14 + v * 7) % 1), b = ((u * 14 - v * 7 + 20) % 1);
    if (a < 0.09 || b < 0.09) return rgb('#4d63c4');
    return rgb('#1b2158');
  });
  const barrier = Texture.fromFn(128, 32, (u, v) => rgb((u * 14 + v * 1.2) % 1 < 0.5 ? P.pink : P.white));
  const bezel = Texture.fromFn(128, 128, (u, v) => rgb(((u + v) * 32) % 1 < 0.5 ? '#c3cfee' : '#9aabd9'));
  const mount = Texture.fromFn(128, 128, (u, v) => {
    if ((u * 6 + v * 14) % 1 < 0.14 && v > 0.3) return rgb('#33499c');
    return rgb(v > 0.72 ? '#4a66bb' : '#5774c6');
  });
  const mount2 = Texture.fromFn(128, 128, (u, v) => rgb((u * 9 - v * 11 + 20) % 1 < 0.13 ? '#6b87d0' : '#8fabe6'));

  const T = (tex, o = {}) => material({ tex, ...o });
  cached = {
    P,
    ground: T(ground, { noInk: false }), hill: T(hill), stripes: T(stripes), dots: T(dots),
    road: T(road, { cls: 1 }), cloud: T(cloud), quilt: T(quilt, { double: false }), barrier: T(barrier, { cls: 1 }),
    bezel: T(bezel), mount: T(mount, { double: true }), mount2: T(mount2, { double: true }),
    roadSide: C(P.crimson, { cls: 1 }),
    pink: C(P.pink, { cls: 1 }), pinkD: C(P.pink, { double: true, cls: 1 }),
    crimson: C(P.crimson), rose: C(P.rose), roseD: C(P.rose, { double: true }), blush: C(P.blush),
    red: C(P.red), redD: C(P.red, { double: true }),
    white: C(P.white), whiteD: C(P.white, { double: true }), cream: C(P.cream),
    navy: C(P.navy), navyD: C(P.navy, { double: true }), ink: C(P.ink), royal: C(P.royal), royalD: C(P.royal, { double: true }),
    blue: C(P.blue), blueD: C(P.blue, { double: true }), sky: C(P.sky), skyD: C(P.sky, { double: true }), pale: C(P.pale),
    silver: C(P.silver), skin: C(P.skin),
    glow: C('#fff3c4', { unlit: true, cls: 2 }),
    spark: C('#ffffff', { unlit: true, cls: 2, double: true, noInk: true }),
    sparkPink: C('#ff5c96', { unlit: true, cls: 2, double: true, noInk: true }),
    glass: C('#dff0ff', { alpha: 0.24, double: true, unlit: true, noInk: true }),
    glint: C('#ffffff', { alpha: 0.55, double: true, unlit: true, noInk: true }),
    rain: C('#b9d4ff', { alpha: 0.75, double: true, unlit: true, noInk: true, cls: 2 }),
    scan: C('#ffffff', { alpha: 0.16, double: true, unlit: true, noInk: true, cls: 2 }),
    stormA: C('#3a4ec4', { cls: 2 }), stormB: C('#273599', { cls: 2 }), stormRim: C('#8fa2f0', { cls: 2, unlit: true, noInk: true, double: true }),
    crack: C('#12102e', { unlit: true, cls: 2, double: true, noInk: true }),
    heartFacets: ['#ff6aa0', '#f42a72', '#d91c63', '#ff93ba', '#e82470', '#ff4a88'].map((c) => C(c, { unlit: true, cls: 2, double: true })),
    hud: C('#ffffff', { unlit: true, cls: 2, double: true, noInk: true }),
    hudPink: C('#ff3b7c', { unlit: true, cls: 2, double: true, noInk: true }),
    hudBlue: C('#4a6be0', { unlit: true, cls: 2, double: true, noInk: true }),
  };
  return cached;
}

return { mats, P, rgb };
})(modMaterial, modMath);

const modProps = ((meshMod, M, assetsMod) => {
const { Builder, shapes, nextId } = meshMod;
const { mats } = assetsMod;
// Kumpulan objek 3D (set piece) untuk tiap adegan.

const make = (fn) => { const b = new Builder(); fn(b, mats()); return b.build(); };
const TAU = Math.PI * 2;
const tr = (pts, dx, dy) => pts.map((p) => [p[0] + dx, p[1] + dy]);
const rot2 = (pts, a) => pts.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);

// ---------- elemen kecil ----------
function house(b, x, z, s, ry, roof) {
  const m = mats();
  b.at(x, 0, z, () => {
    b.box(0, 0.55, 0, 1.6, 1.1, 1.1, m.white);
    b.at(0, 1.1, 0.68, () => b.extrude([[-0.98, 0], [0.98, 0], [0, 0.72]], 1.36, roof || m.red, roof || m.redD, { back: true }));
    b.rect(-0.35, 0.42, 0.56, 0.3, 0.55, m.royal);
    b.rect(0.35, 0.65, 0.56, 0.34, 0.3, m.blue);
  }, ry, 0, 0, s);
}
function coneTree(b, x, y, z, s, mat) {
  const m = mats();
  b.at(x, y, z, () => {
    b.cyl(0, 0, 0, 0.09, 0.09, 0.45, m.navy, { seg: 5, cap: false });
    b.cyl(0, 0.4, 0, 0.62, 0.02, 1.7, mat || m.blue, { seg: 8, cap: false });
  }, 0, 0, 0, s);
}
function roundTree(b, x, y, z, s, mat) {
  const m = mats();
  b.at(x, y, z, () => {
    b.cyl(0, 0, 0, 0.08, 0.07, 0.8, m.navy, { seg: 5, cap: false });
    b.sphere(0, 1.25, 0, 0.62, 0.72, 0.62, mat || m.sky, { su: 8, sv: 6 });
  }, 0, 0, 0, s);
}
/** awan kartun: kumpulan bola dengan satu garis luar */
function cloud(b, r, s, mat) {
  const m = mats();
  b.group(() => {
    const n = 5 + ((r() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1) - 0.5;
      const rr = (1.15 - Math.abs(t) * 1.1 + r() * 0.3) * s;
      b.sphere(t * 4.6 * s, rr * 0.45 + (r() - 0.5) * 0.2 * s, (r() - 0.5) * s, rr, rr * 0.82, rr * 0.8, mat || m.cloud, { su: 10, sv: 7 });
    }
  });
}
function mountain(b, x, z, r, h, seed) {
  const m = mats(), R = M.rng(seed);
  const n = 6, rot = R() * TAU;
  const base = Array.from({ length: n }, (_, i) => { const a = rot + (i / n) * TAU; const rr = r * (0.8 + R() * 0.4); return [x + Math.cos(a) * rr, 0, z + Math.sin(a) * rr]; });
  const top = [x + (R() - 0.5) * r * 0.3, h, z + (R() - 0.5) * r * 0.3];
  const cols = [m.mount, m.mount2];
  for (let i = 0; i < n; i++) {
    const p = base[i], q = base[(i + 1) % n];
    const id = nextId();
    const tri = (a, c, d, mat, uvs) => {
      const nrm = M.norm(M.cross(M.sub(c, a), M.sub(d, a)));
      const out = nrm[0] * ((p[0] + q[0]) / 2 - x) + nrm[2] * ((p[2] + q[2]) / 2 - z) < 0;
      const vs = [a, c, d].map((v, k) => b.vert(v[0], v[1], v[2], uvs[k][0], uvs[k][1], out ? -nrm[0] : nrm[0], out ? -nrm[1] : nrm[1], out ? -nrm[2] : nrm[2]));
      if (out) b.tri(vs[0], vs[2], vs[1], mat, id); else b.tri(vs[0], vs[1], vs[2], mat, id);
    };
    tri(p, q, top, cols[i % 2], [[0, 1], [1, 1], [0.5, 0]]);
    if (h > 14) {
      const k = 0.74;
      const a = M.mix3(p, top, k), c = M.mix3(q, top, k + 0.04 * ((i % 2) - 0.5));
      const push = (v) => [x + (v[0] - x) * 1.04, v[1] + 0.15, z + (v[2] - z) * 1.04];
      tri(push(a), push(c), [top[0], top[1] + 0.25, top[2]], m.cream, [[0, 0], [0, 0], [0, 0]]);
    }
  }
}
function balloonMesh(variant) {
  return make((b, m) => {
    const cols = variant ? [m.pinkD, m.whiteD] : [m.royalD, m.whiteD];
    b.group(() => {
      const su = 16, sv = 10, id = b.pid();
      for (let j = 0; j < sv; j++) {
        for (let i = 0; i < su; i++) {
          const P = (ii, jj) => {
            const th = (ii / su) * TAU, ph = (jj / sv) * Math.PI;
            const k = ph > 2 ? 1 - (ph - 2) * 0.4 : 1;
            const n = [Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)];
            return b.vert(n[0] * 1.6 * k, n[1] * 1.8 + 2.6, n[2] * 1.6 * k, 0, 0, n[0], n[1], n[2]);
          };
          b.quadI(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), cols[(i >> 1) % 2], id);
        }
      }
    });
    b.torus(0, 2.6, 0, 1.63, 0.1, m.navy, { su: 4, sv: 4 });
    b.at(0, 2.45, 0, () => b.torus(0, 0, 0, 1.6, 0.09, m.navy, { su: 20, sv: 4 }), 0, Math.PI / 2);
    for (const s of [-1, 1]) b.rod([s * 0.5, 0.5, 0], [s * 0.8, 1.35, 0], 0.035, m.navy, 4);
    b.box(0, 0.2, 0, 1.1, 0.65, 0.8, m.white);
    b.box(0, 0.2, 0, 1.14, 0.18, 0.84, m.pink);
  });
}
function flower(b, x, y, z, r, petal, center) {
  b.group(() => {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; b.sphere(x + Math.cos(a) * r, y + Math.sin(a) * r, z, r * 0.7, r * 0.7, r * 0.4, petal, { su: 8, sv: 5 }); }
  });
  b.sphere(x, y, z + r * 0.35, r * 0.55, r * 0.55, r * 0.45, center, { su: 8, sv: 5 });
}
const leafShape = (L, W) => [[0, 0], [W * 0.8, L * 0.3], [W, L * 0.62], [0, L], [-W, L * 0.62], [-W * 0.8, L * 0.3]];
function leaf(b, x, y, z, ang, L, W, mat) {
  b.at(x, y, z, () => b.extrude(leafShape(L, W), 0.1, mat, mat, {}), 0, 0, ang);
}
function bunting(b, p0, p1, n, sag, size = 0.55) {
  const m = mats();
  const cols = [m.pinkD, m.whiteD, m.royalD, m.roseD, m.blueD];
  const at = (t) => [M.lerp(p0[0], p1[0], t), M.lerp(p0[1], p1[1], t) - Math.sin(t * Math.PI) * sag, M.lerp(p0[2], p1[2], t)];
  b.tube(Array.from({ length: 13 }, (_, i) => at(i / 12)), 0.035, m.navy, { seg: 4 });
  for (let i = 0; i < n; i++) {
    const a = at((i + 0.08) / n), c = at((i + 0.92) / n), mid = at((i + 0.5) / n);
    const tip = [mid[0], mid[1] - size, mid[2]];
    const mat = cols[i % cols.length], id = nextId();
    const vs = [a, tip, c].map((p) => b.vert(p[0], p[1], p[2], 0, 0, 0, 0, 1));
    b.tri(vs[0], vs[1], vs[2], mat, id);
  }
}
function beads(b, pts, r, cols) {
  pts.forEach((p, i) => b.sphere(p[0], p[1], p[2], r, r, r, cols[i % cols.length], { su: 8, sv: 6 }));
}

// ---------- pembuka: frame TV ----------
function tvFrame(photo) {
  return make((b, m) => {
    const ring = (w, h, r, iw, ih, ir, depth, z, mat, side) => b.at(0, 0, z, () => b.extrude([shapes.roundRect(w, h, r), shapes.roundRect(iw, ih, ir).reverse()], depth, mat, side || mat));
    ring(9.3, 7.2, 0.7, 8.7, 6.6, 0.5, 0.5, -0.05, m.pink);
    ring(8.85, 6.75, 0.6, 8.1, 6.05, 0.45, 0.65, 0.12, m.white, m.silver);
    ring(8.45, 6.35, 0.5, 8.0, 5.95, 0.4, 0.2, 0.22, m.royal);
    ring(8.1, 6.05, 0.45, 7.3, 5.45, 0.3, 0.45, 0.06, m.ink);
    b.rect(0, 0, -0.34, 7.4, 5.55, photo);
    b.rect(0, 0, -0.5, 8.8, 6.7, m.navy);
    // paku keling di sekeliling
    for (let i = 0; i <= 16; i++) { const x = -3.9 + (i * 7.8) / 16; b.sphere(x, 3.2, 0.14, 0.07, 0.07, 0.07, m.pink, { su: 6, sv: 4 }); b.sphere(x, -3.2, 0.14, 0.07, 0.07, 0.07, m.pink, { su: 6, sv: 4 }); }
    for (let i = 1; i < 12; i++) { const y = -3.2 + (i * 6.4) / 12; b.sphere(-4.27, y, 0.14, 0.07, 0.07, 0.07, m.royal, { su: 6, sv: 4 }); b.sphere(4.27, y, 0.14, 0.07, 0.07, 0.07, m.royal, { su: 6, sv: 4 }); }
    // untaian bola di atas
    const wire = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24; wire.push([-4.4 + 8.8 * t, 4.02 - Math.abs(Math.sin(t * Math.PI * 4)) * 0.22, 0.25]); }
    b.tube(wire, 0.035, m.ink, { seg: 4 });
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, x = -4.3 + 8.6 * t;
      b.sphere(x, 3.7 + (i % 2) * 0.08, 0.3, 0.2, 0.23, 0.2, [m.red, m.white, m.blue][i % 3], { su: 10, sv: 7 });
    }
    // roset di pojok
    for (const s of [-1, 1]) {
      b.at(s * 4.45, 3.55, 0.35, () => {
        b.extrude(shapes.star(0.86, 0.62, 12), 0.15, m.royal, m.royal);
        b.at(0, 0, 0.1, () => b.extrude(shapes.star(0.62, 0.45, 10), 0.1, m.white, m.silver));
        b.sphere(0, 0, 0.14, 0.27, 0.27, 0.18, m.red, { su: 10, sv: 7 });
      });
      // bunga & daun di bawah
      for (let k = 0; k < 4; k++) leaf(b, s * (3.3 + k * 0.28), -3.55, 0.25 + k * 0.03, -s * (0.25 + k * 0.42), 1.5 - k * 0.12, 0.28, k % 2 ? m.blue : m.royal);
      flower(b, s * 3.25, -3.5, 0.6, 0.27, m.red, m.royal);
      flower(b, s * 2.45, -3.72, 0.55, 0.22, m.white, m.royal);
      flower(b, s * 4.15, -3.35, 0.5, 0.22, m.rose, m.white);
    }
    // cincin samping
    b.torus(-5.4, 0.9, 0, 0.72, 0.12, m.pink, { su: 28 });
    b.rod([-5.35, 0.2, 0], [-4.5, -0.5, -0.1], 0.08, m.navy);
    // tiang
    for (const s of [-1, 1]) { b.cyl(s * 3.2, -5.3, -0.4, 0.22, 0.22, 2, m.white); b.cyl(s * 3.2, -4.6, -0.4, 0.26, 0.26, 0.3, m.pink); }
  });
}

// ---------- helm ----------
function helmetMesh() {
  return make((b, m) => {
    const R = 2;
    const win = (x, y, z) => { if (z <= 0) return false; const th = Math.atan2(x, z), el = Math.asin(M.clamp(y, -1, 1)); return Math.pow(th / 1.02, 4) + Math.pow((el + 0.14) / 0.6, 4) < 1; };
    const keep = (x, y, z) => y > -0.74 && !win(x, y, z);
    b.group(() => b.sphere(0, 0, 0, R, R * 0.98, R, m.royal, { su: 40, sv: 28, keep }));
    b.sphere(0, 0, 0, R * 0.94, R * 0.93, R * 0.94, m.quilt, { su: 28, sv: 20, inside: true, keep: (x, y) => y > -0.76, uS: 2, vS: 2 });
    // pinggiran jendela
    const rim = [];
    for (let i = 0; i <= 56; i++) {
      const a = (i / 56) * TAU, c = Math.cos(a), s = Math.sin(a);
      const th = Math.sign(c) * Math.pow(Math.abs(c), 0.5) * 1.03, el = -0.14 + Math.sign(s) * Math.pow(Math.abs(s), 0.5) * 0.605;
      rim.push([Math.sin(th) * Math.cos(el) * R * 1.01, Math.sin(el) * R, Math.cos(th) * Math.cos(el) * R * 1.01]);
    }
    b.tube(rim, 0.11, m.pink, { seg: 8 });
    b.tube(rim.map((p) => [p[0] * 0.965, p[1] * 0.965 - 0.02, p[2] * 0.985]), 0.055, m.white, { seg: 6 });
    // strip di atas
    const arc = (ox, r, a0, a1) => Array.from({ length: 25 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 24; return [ox, Math.sin(a) * r, Math.cos(a) * r]; });
    const k = (x) => Math.sqrt(R * R - x * x) * 1.015;
    b.tube(arc(0, k(0), 0.55, 2.95), 0.1, m.white);
    b.tube(arc(0.27, k(0.27), 0.57, 2.95), 0.08, m.pink);
    b.tube(arc(-0.27, k(0.27), 0.57, 2.95), 0.08, m.pink);
    // lingkar bawah
    const low = Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * TAU; return [Math.sin(a) * R * 0.69, -R * 0.72, Math.cos(a) * R * 0.69]; });
    b.tube(low, 0.12, m.white);
    // sisi telinga
    for (const s of [-1, 1]) {
      b.at(s * 1.92, -0.15, 0.1, () => {
        b.torus(0, 0, 0, 0.36, 0.1, m.pink, { su: 20 });
        b.disc(0, 0, 0.02, 0.34, m.white);
        b.sphere(0, 0, 0.06, 0.16, 0.16, 0.1, m.royal);
      }, (s * Math.PI) / 2);
    }
    // kaca
    b.sphere(0, 0.02, 0, R * 1.07, R * 1.05, R * 1.15, m.glass, { su: 36, sv: 24, keep: (x, y, z) => win(x * 0.93, y * 0.9, z) });
    const glint = (a0, a1, el, r) => Array.from({ length: 12 }, (_, i) => { const th = a0 + ((a1 - a0) * i) / 11; return [Math.sin(th) * Math.cos(el) * r, Math.sin(el) * r, Math.cos(th) * Math.cos(el) * r]; });
    b.tube(glint(-0.75, -0.1, 0.22, R * 1.15), 0.055, m.glint, { seg: 4 });
    b.tube(glint(-0.82, -0.52, 0.04, R * 1.15), 0.04, m.glint, { seg: 4 });
    b.tube(glint(0.35, 0.8, -0.42, R * 1.15), 0.035, m.glint, { seg: 4 });
    // bingkai visor di atas kaca
    const brow = glint(-1.02, 1.02, 0.4, R * 1.12).map((p, i) => [p[0], p[1] - Math.pow((i - 5.5) / 5.5, 2) * 0.25, p[2]]);
    b.tube(brow, 0.085, m.pink, { seg: 6 });
    b.tube(brow.map((p) => [p[0], p[1] + 0.12, p[2] - 0.02]), 0.045, m.white, { seg: 5 });
    // tali dagu + pengait
    const strap = (s) => [[s * 1.15, -1.35, 0.85], [s * 0.95, -2.1, 0.95], [s * 0.45, -2.6, 1.0], [0, -2.72, 1.0]];
    for (const s of [-1, 1]) b.tube(M.spline(strap(s), 6), 0.085, m.ink);
    for (const s of [-1, 1]) b.tube(M.spline(strap(s).map((p) => [p[0], p[1] + 0.1, p[2] + 0.02]), 6), 0.025, m.white, { seg: 4 });
    b.box(0, -2.72, 1.06, 0.55, 0.38, 0.2, m.pink);
    b.box(0, -2.72, 1.18, 0.24, 0.16, 0.06, m.white);
    b.rod([0, -2.9, 1.05], [0.05, -3.45, 1.1], 0.09, m.ink);
  });
}

// ---------- motor + 2 penumpang ----------
function bikeMesh() {
  return make((b, m) => {
    for (const z of [-0.95, 0.95]) {
      b.at(0, 0.48, z, () => { b.torus(0, 0, 0, 0.36, 0.16, m.ink, { su: 16 }); b.disc(0, 0, 0.12, 0.24, m.white); b.at(0, 0, -0.12, () => b.disc(0, 0, 0, 0.24, m.white), Math.PI); }, Math.PI / 2);
    }
    b.sphere(0, 0.82, -0.3, 0.42, 0.4, 0.9, m.royal);
    b.sphere(0, 0.95, -0.95, 0.36, 0.28, 0.42, m.white);
    b.box(0, 1.14, -0.3, 0.46, 0.18, 1.05, m.ink);
    b.sphere(0, 0.92, 0.72, 0.36, 0.55, 0.3, m.royal);
    b.sphere(0, 0.82, 1.0, 0.24, 0.16, 0.34, m.pink);
    b.sphere(0, 1.3, 0.92, 0.2, 0.2, 0.18, m.white);
    b.box(0, 0.55, 0.15, 0.5, 0.14, 0.7, m.white);
    b.box(0, 0.62, -1.38, 0.34, 0.2, 0.1, m.red);
    b.rod([-0.5, 1.45, 0.62], [0.5, 1.45, 0.62], 0.05, m.ink);
    for (const s of [-1, 1]) { b.rod([s * 0.45, 1.45, 0.62], [s * 0.62, 1.85, 0.58], 0.03, m.ink, 4); b.sphere(s * 0.62, 1.88, 0.58, 0.12, 0.09, 0.04, m.silver); b.rod([s * 0.15, 0.55, 0.95], [s * 0.15, 1.45, 0.66], 0.05, m.white); }
    const rider = (z, shirt, stripe) => {
      b.sphere(0, 1.66, z, 0.34, 0.52, 0.26, shirt);
      b.sphere(0, 2.34, z + 0.04, 0.27, 0.27, 0.27, m.skin);
      b.sphere(0, 2.4, z, 0.36, 0.34, 0.36, m.white, { p1: 2.1 });
      b.at(0, 2.42, z, () => b.torus(0, 0, 0, 0.34, 0.05, stripe, { su: 20, a0: -0.2, a1: Math.PI + 0.2 }), Math.PI / 2);
      for (const s of [-1, 1]) {
        b.rod([s * 0.3, 1.82, z], [s * 0.38, 1.45, z + 0.55], 0.1, shirt);
        b.rod([s * 0.22, 1.25, z - 0.05], [s * 0.38, 1.1, z + 0.45], 0.14, m.navy);
        b.rod([s * 0.38, 1.1, z + 0.45], [s * 0.36, 0.55, z + 0.5], 0.11, m.navy);
      }
    };
    rider(0.05, m.blue, m.pink);
    rider(-0.55, m.white, m.royal);
  });
}

// ---------- gerbang ----------
function gate(b, z, road = 0.8) {
  const m = mats();
  for (const s of [-1, 1]) {
    const x = s * 5.4;
    for (let i = 0; i < 12; i++) b.cyl(x, i * 0.82, z, 0.36, 0.36, 0.82, i % 3 === 2 ? m.pink : m.white, { seg: 12 });
    b.cyl(x, 0, z, 0.62, 0.5, 0.5, m.royal);
    for (const y of [3.3, 6.6]) b.cyl(x, y, z, 0.48, 0.48, 0.24, m.pink);
    b.at(x, 10.25, z, () => { b.extrude(shapes.star(0.78, 0.58, 10), 0.3, m.pink, m.crimson); b.sphere(0, 0, 0.1, 0.3, 0.3, 0.25, m.white); });
    for (let i = 0; i < 9; i++) b.sphere(x, 0.7 + i, z + 0.38, 0.07, 0.07, 0.07, m.ink, { su: 6, sv: 4 });
    // lencana bintang + lengan penyangga
    b.tube(M.spline([[x, 1.3, z], [x - s * 0.9, 2.3, z + 0.1], [x - s * 1.7, 3.0, z + 0.1]], 8), 0.16, m.navy);
    b.at(x - s * 0.95, 1.75, z + 0.4, () => { b.extrude(shapes.circle(0.7, 20), 0.2, m.royal, m.navy); b.at(0, 0, 0.05, () => b.extrude(shapes.star(0.46, 0.2, 5), 0.05, m.white, null)); });
    // pot gantung
    b.rod([s * 2.6, 3.15, z + 0.3], [s * 2.6, 2.75, z + 0.3], 0.04, m.ink, 4);
    b.cyl(s * 2.6, 2.2, z + 0.3, 0.26, 0.55, 0.55, m.royal);
    b.cyl(s * 2.6, 2.73, z + 0.3, 0.6, 0.6, 0.1, m.ink);
  }
  const arch = (dy) => Array.from({ length: 25 }, (_, i) => { const t = i / 24; return [-5.4 + 10.8 * t, 9.45 + dy + Math.sin(t * Math.PI) * 0.95, z]; });
  b.tube(arch(0), 0.24, m.pink);
  b.tube(arch(-0.55), 0.1, m.white);
  beads(b, arch(0.28).filter((_, i) => i % 3 === 1).map((p) => [p[0], p[1], p[2] + 0.1]), 0.17, [m.white, m.royal, m.pink]);
  // balok
  b.box(0, 4.3, z, 10.8, 0.5, 0.9, m.pink);
  b.box(0, 4.62, z, 10.8, 0.14, 1.02, m.white);
  for (let i = 0; i < 26; i++) b.box(-5 + i * 0.4, 4.32, z + 0.48, 0.17, 0.17, 0.08, m.white);
  b.box(0, 3.18, z, 10.8, 0.18, 0.5, m.navy);
  for (let i = 0; i < 14; i++) {
    const x = -5.2 + (i * 10.4) / 13;
    b.rod([x, 3.2, z + 0.2], [x, 4.1, z + 0.2], 0.06, m.silver, 4);
    if (i < 13) b.rod([x, i % 2 ? 4.1 : 3.2, z + 0.2], [x + 0.8, i % 2 ? 3.2 : 4.1, z + 0.2], 0.05, m.silver, 4);
  }
  bunting(b, [-5.1, 8.7, z + 0.2], [5.1, 8.7, z + 0.2], 13, 0.35, 0.8);
}
function pinwheelMesh() {
  return make((b, m) => {
    for (let i = 0; i < 4; i++) {
      const pts = rot2([[0, 0], [1.35, 0.1], [1.2, 0.85]], (i * Math.PI) / 2);
      b.extrude(pts, 0.06, i % 2 ? m.whiteD : m.pinkD, null);
    }
    b.sphere(0, 0, 0.1, 0.2, 0.2, 0.16, m.ink);
  });
}

function lamp(b, x, y, z, side = 1) {
  const m = mats();
  b.tube(M.spline([[x, y, z], [x, y + 3.6, z], [x - side * 0.3, y + 4.4, z], [x - side * 1.1, y + 4.3, z]], 7), 0.12, m.navy);
  b.cyl(x - side * 1.15, y + 3.75, z, 0.45, 0.14, 0.5, m.pink);
  b.sphere(x - side * 1.15, y + 3.7, z, 0.24, 0.24, 0.24, m.glow, { su: 8, sv: 6 });
  b.cyl(x, y, z, 0.25, 0.18, 0.5, m.royal);
}

/** papan foto dengan bendera kecil; pusat bawah di (0,0,0) */
function photoBoard(b, photo, w, h, post = 1.6) {
  const m = mats();
  const cy = post + h / 2;
  for (const s of [-1, 1]) b.cyl(s * w * 0.36, 0, -0.15, 0.13, 0.13, post, m.white, { seg: 8 });
  b.box(0, cy, -0.16, w + 0.56, h + 0.56, 0.24, m.white);
  b.box(0, cy, -0.2, w + 0.78, h + 0.78, 0.2, m.pink);
  b.rect(0, cy, 0.0, w, h, photo);
  bunting(b, [-w / 2 - 0.4, cy + h / 2 + 0.55, 0.05], [w / 2 + 0.4, cy + h / 2 + 0.55, 0.05], Math.round(w * 2), 0.12, 0.34);
  for (const s of [-1, 1]) b.sphere(s * (w / 2 + 0.34), cy - h / 2 - 0.34, 0, 0.15, 0.15, 0.15, m.royal, { su: 8, sv: 6 });
}

function ringPlatform(b, R, r = 0.22) {
  const m = mats();
  b.at(0, 0, 0, () => {
    b.torus(0, 0, 0, R, r, m.pink, { su: 48, sv: 8 });
    b.torus(0, 0, r * 0.9, R, r * 0.35, m.white, { su: 48, sv: 5 });
    b.torus(0, 0, 0, R + r * 1.6, r * 0.3, m.navy, { su: 48, sv: 5 });
  }, 0, -Math.PI / 2);
}

// ---------- bingkai tinggi di bukit ----------
function tallFrame(b, photo) {
  const m = mats();
  const w = 5.0, h = 6.67;
  b.rect(0, h / 2, 0, w, h, photo);
  b.rect(0, h / 2, -0.25, w + 0.3, h + 0.3, m.navy);
  for (const s of [-1, 1]) {
    b.box(s * (w / 2 + 0.28), h / 2, 0, 0.52, h + 0.7, 0.45, m.white);
    b.box(s * (w / 2 + 0.03), h / 2, 0.14, 0.13, h + 0.3, 0.3, m.pink);
    b.box(s * (w / 2 + 0.56), h / 2, 0, 0.1, h + 0.7, 0.55, m.pink);
    for (let i = 0; i < 12; i++) b.sphere(s * (w / 2 + 0.3), 0.3 + i * 0.57, 0.25, 0.085, 0.085, 0.085, m.royal, { su: 6, sv: 4 });
  }
  b.box(0, h + 0.2, 0, w + 1.1, 0.4, 0.45, m.white);
  b.box(0, h + 0.44, 0, w + 1.2, 0.12, 0.55, m.pink);
  b.box(0, -0.1, 0.05, w + 1.1, 0.3, 0.55, m.pink);
}

// ---------- awan badai ----------
function stormMesh() {
  return make((b, m) => {
    const R = M.rng(31);
    // gumpalan bertumpuk; tiap bola punya garis tinta sendiri
    const puff = (x, y, z, r, mat) => {
      b.sphere(x, y, z, r, r * 0.86, r, mat, { su: 18, sv: 12 });
      b.torus(x, y, z + r * 0.93, r * 0.62, 0.035, m.stormRim, { a0: 1.35, a1: 2.65, su: 10, sv: 4 });
    };
    for (let i = 0; i < 6; i++) { const x = -4.8 + i * 1.92; puff(x, 1.15 + Math.sin(i * 1.9) * 0.4 + (i > 1 && i < 4 ? 0.5 : 0), -0.8, 1.35 + R() * 0.35, m.stormB); }
    for (let i = 0; i < 7; i++) { const x = -6 + i * 2; puff(x, R() * 0.35, R() * 0.5, 1.5 - Math.abs(i - 3) * 0.14 + R() * 0.25, i % 2 ? m.stormA : m.stormB); }
    for (let i = 0; i < 5; i++) { const x = -4.6 + i * 2.3; puff(x, -0.75 + R() * 0.2, 1.3, 0.85 + R() * 0.2, m.stormA); }
    for (const [x, y] of [[-7.6, 0.2], [7.6, 0.4], [-6.6, 1.3]]) b.torus(x, y, 0, 0.55, 0.14, m.stormA, { a0: -1.2, a1: 3.6, su: 24 });
    for (let i = 0; i < 4; i++) {
      const x = -4.2 + i * 2.8, len = 1.7 + (i % 2) * 0.7;
      b.rod([x, -0.8, 0.9], [x - 0.25, -0.8 - len, 0.9], 0.055, m.silver, 5);
      b.sphere(x - 0.25, -0.9 - len, 0.9, 0.2, 0.2, 0.2, m.pink, { su: 8, sv: 6 });
    }
  });
}
function rainMesh(seed, n, W, H, D) {
  return make((b, m) => {
    const R = M.rng(seed);
    for (let i = 0; i < n; i++) {
      const x = (R() - 0.5) * W, y = R() * H, z = (R() - 0.5) * D, L = 0.35 + R() * 0.45;
      b.quad([x, y, z], [x + 0.045, y, z], [x + 0.17, y + L, z], [x + 0.125, y + L, z], m.rain);
    }
  });
}

// ---------- hati kristal ----------
function heartMesh() {
  return make((b, m) => {
    const R = M.rng(8);
    const n = 24;
    const outer = shapes.heart(2.7, n);
    const mid = outer.map(([x, y]) => [x * 0.66, y * 0.66 + 0.08]);
    const c = [0, 0.15];
    const tri = (p, q, r, id) => {
      const mat = m.heartFacets[(R() * m.heartFacets.length) | 0];
      let vs = [p, q, r].map((v) => b.vert(v[0], v[1], v[2], 0, 0, 0, 0, 1));
      b.tri(vs[0], vs[1], vs[2], mat, id);
    };
    const id = nextId();
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const o0 = [outer[i][0], outer[i][1], 0], o1 = [outer[j][0], outer[j][1], 0];
      const m0 = [mid[i][0], mid[i][1], 0.65], m1 = [mid[j][0], mid[j][1], 0.65];
      tri(o0, o1, m1, id); tri(o0, m1, m0, id);
      tri(m0, m1, [c[0], c[1], 1.0], id);
    }
    b.at(0, 0, -0.06, () => b.extrude(outer, 0.4, m.crimson, m.crimson));
    const loop = outer.map(([x, y]) => [x * 1.06, y * 1.06, 0.05]);
    loop.push(loop[0]);
    b.tube(loop, 0.2, m.silver, { seg: 8 });
    b.tube(loop.map((p) => [p[0] * 1.09, p[1] * 1.09, -0.1]), 0.09, m.royal);
    for (let i = 0; i < 7; i++) b.at(0, 2.35 + i * 0.62, 0, () => b.torus(0, 0, 0, 0.3, 0.085, m.silver, { su: 14, sv: 6 }), (i % 2) * 1.35);
  });
}
function orbitMesh(R) {
  return make((b, m) => {
    b.torus(0, 0, 0, R, 0.07, m.blue, { su: 56, sv: 5 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.sphere(Math.cos(a) * R, Math.sin(a) * R, 0, 0.16, 0.16, 0.16, i % 2 ? m.silver : m.pink, { su: 8, sv: 6 }); }
  });
}
function crackMesh() {
  return make((b, m) => {
    const line = (pts, w) => {
      for (let i = 0; i + 1 < pts.length; i++) {
        const [a, c] = [pts[i], pts[i + 1]];
        const d = M.norm([c[0] - a[0], c[1] - a[1], 0]), k0 = w * (1 - i / pts.length), k1 = w * (1 - (i + 1) / pts.length) * 0.9;
        b.quad([a[0] + d[1] * k0, a[1] - d[0] * k0, 0], [c[0] + d[1] * k1, c[1] - d[0] * k1, 0], [c[0] - d[1] * k1, c[1] + d[0] * k1, 0], [a[0] - d[1] * k0, a[1] + d[0] * k0, 0], m.crack);
      }
    };
    line([[0.1, 0.5], [-0.35, 1.0], [-0.2, 1.45], [-0.75, 1.9]], 0.11);
    line([[0.1, 0.5], [0.75, 0.9], [0.95, 1.6], [1.5, 1.8]], 0.11);
    line([[0.1, 0.5], [0.4, -0.2], [0.0, -0.8], [0.45, -1.5], [0.15, -2.1]], 0.12);
    line([[0.1, 0.5], [-0.8, 0.15], [-1.25, 0.45], [-2.0, 0.1]], 0.1);
    line([[0.4, -0.2], [1.2, -0.35], [1.6, -0.9]], 0.07);
  });
}

// ---------- bingkai kembar ----------
function twinFrame(photo, accent) {
  return make((b, m) => {
    const w = 4.2, h = 5.6;
    b.rect(0, 0, 0.02, w, h, photo);
    b.box(0, 0, -0.14, w + 0.36, h + 0.36, 0.22, m.white);
    b.box(0, 0, -0.24, w + 0.8, h + 0.8, 0.2, accent ? m.pink : m.royal);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const x = sx * (w / 2 + 0.2), y = sy * (h / 2 + 0.2);
      b.at(x, y, 0.08, () => b.extrude([[0, 0], [-sx * 0.8, 0], [0, -sy * 0.8]], 0.1, accent ? m.royal : m.pink, m.ink, { back: true }));
    }
  });
}
function tagMesh(mat) {
  return make((b, m) => {
    b.rod([0, 0, 0], [0, -0.7, 0], 0.025, m.ink, 4);
    b.at(0, -1.2, 0, () => b.extrude([[-0.42, -0.6], [0.42, -0.6], [0.42, 0.3], [0, 0.62], [-0.42, 0.3]], 0.12, mat, m.navy, { back: true }));
    b.at(0, -1.28, 0.03, () => b.extrude(shapes.heart(0.25, 20), 0.03, m.white, null));
  });
}
function bowMesh() {
  return make((b, m) => {
    for (const s of [-1, 1]) {
      const loop = Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * TAU; const r = Math.sin(t / 2); return [s * r * 2.1, Math.sin(t) * 0.75 * r + r * 0.25, Math.sin(t / 2) * 0.2]; });
      b.tube(loop, 0.2, m.pink, { seg: 7 });
      b.tube(M.spline([[0, 0, 0], [s * 0.7, -0.75, 0.2], [s * 0.95, -1.7, 0.1], [s * 1.6, -2.15, 0]], 8), 0.18, m.pink, { seg: 7 });
    }
    b.sphere(0, 0, 0.15, 0.45, 0.4, 0.35, m.crimson);
  });
}

// ---------- layar kamera ----------
function deviceFrame(photo) {
  return make((b, m) => {
    const ring = (w, h, r, iw, ih, ir, depth, z, mat, side) => b.at(0, 0, z, () => b.extrude([shapes.roundRect(w, h, r), shapes.roundRect(iw, ih, ir).reverse()], depth, mat, side || mat));
    b.at(0.35, 0, -0.2, () => b.extrude(shapes.roundRect(12.2, 8.7, 0.8), 0.8, m.royal, m.navy, { back: true }));
    ring(10.0, 7.55, 0.4, 9.2, 6.75, 0.15, 0.2, 0.0, m.bezel, m.silver);
    ring(9.25, 6.8, 0.18, 8.55, 6.42, 0.08, 0.25, 0.06, m.navy);
    b.rect(0, 0, -0.14, 8.64, 6.48, photo);
    // tombol kanan
    for (const [y, r, c] of [[2.3, 0.55, m.navy], [0.0, 0.52, m.pink], [-2.3, 0.55, m.silver]]) {
      b.at(5.55, y, 0, () => {
        b.torus(0, 0, 0, r + 0.1, 0.1, m.silver, { su: 24 });
        b.extrude(shapes.circle(r, 22), 0.2, c, m.navy);
        if (y > 1) { b.sphere(0, 0, 0.02, 0.3, 0.3, 0.2, m.royal); b.sphere(-0.1, 0.1, 0.22, 0.08, 0.08, 0.05, m.white, { su: 6, sv: 4 }); }
        if (y < -1) b.at(0, 0, 0.06, () => b.extrude([[-0.12, -0.25], [0.28, 0], [-0.12, 0.25]], 0.05, m.pink, null));
      });
    }
    b.at(-5.2, 2.6, 0, () => { b.torus(0, 0, 0, 0.36, 0.09, m.silver); b.extrude(shapes.circle(0.3, 18), 0.15, m.pink, m.navy); });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) b.disc(-5.45 + i * 0.22, 0.6 - j * 0.24, 0.02, 0.065, m.ink, 8);
    for (let i = 0; i < 7; i++) b.box(-5.55 + i * 0.16, -2.5, 0.04, 0.09, 1.1, 0.05, m.pink);
    b.box(-3.5, 4.0, 0.04, 1.25, 0.34, 0.08, m.white);
    for (let i = 0; i < 4; i++) b.box(-3.95 + i * 0.3, 4.0, 0.1, 0.22, 0.22, 0.04, m.pink);
    for (let i = 0; i < 44; i++) b.box(-2.4 + i * 0.17, 3.95, 0.04, 0.035, i % 5 ? 0.2 : 0.36, 0.04, m.white);
    for (const [x, y] of [[-5.3, 3.9], [6.0, 3.9], [-5.3, -3.9], [6.0, -3.9]]) b.at(x, y, 0.02, () => { b.extrude(shapes.circle(0.19, 12), 0.1, m.silver, m.navy); b.box(0, 0, 0.03, 0.28, 0.06, 0.04, m.navy); });
    b.box(-1.6, 4.45, -0.4, 1.2, 0.3, 0.4, m.royal); b.box(0.0, 4.45, -0.4, 0.9, 0.3, 0.4, m.royal); b.box(3.3, 4.48, -0.4, 2.0, 0.34, 0.4, m.pink);
  });
}
function bracketMesh(size, mat) {
  return make((b) => {
    const s = size / 2, L = size * 0.32, w = 0.055;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      b.rect(sx * (s - L / 2), sy * s, 0, L, w, mat);
      b.rect(sx * s, sy * (s - L / 2), 0, w, L, mat);
    }
  });
}
function reticleMesh() {
  return make((b, m) => {
    b.torus(0, 0, 0, 0.62, 0.03, m.hudBlue, { su: 32, sv: 4 });
    for (let i = 0; i < 4; i++) b.torus(0, 0, 0, 0.45, 0.028, m.hud, { su: 10, sv: 4, a0: i * 1.571 + 0.25, a1: i * 1.571 + 1.3 });
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; b.rod([Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0], [Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0], 0.022, m.hud, 4); }
    b.disc(0, 0, 0, 0.13, m.hudPink);
  });
}

// ---------- sayap & halo ----------
const featherShape = (L, W) => [[0, 0], [W * 0.65, L * 0.18], [W, L * 0.55], [W * 0.96, L * 0.84], [W * 0.6, L * 0.96], [0, L], [-W * 0.6, L * 0.96], [-W * 0.96, L * 0.84], [-W, L * 0.55], [-W * 0.65, L * 0.18]];
function wingMesh(side) {
  return make((b, m) => {
    const rows = [
      { n: 17, L: 4.2, W: 0.22, a0: -0.85, a1: 1.32, z: -0.34, mat: m.whiteD, tip: [m.roseD, m.blueD], vein: m.blueD },
      { n: 15, L: 3.1, W: 0.21, a0: -0.88, a1: 1.24, z: -0.16, mat: m.skyD, tip: [m.whiteD, m.roseD], vein: m.royalD },
      { n: 12, L: 2.05, W: 0.2, a0: -0.8, a1: 1.1, z: 0.02, mat: m.whiteD, tip: [m.blueD, m.whiteD], vein: m.skyD },
    ];
    for (const r of rows) {
      for (let i = 0; i < r.n; i++) {
        const el = M.lerp(r.a0, r.a1, i / (r.n - 1));
        const len = r.L * (0.55 + 0.45 * Math.sin(((i + 2) / (r.n + 2)) * Math.PI * 0.88));
        const root = [side * (0.55 + Math.cos(el) * 0.55), Math.sin(el) * 1.0];
        const ang = side * (el - Math.PI / 2);
        b.at(root[0], root[1], r.z + i * 0.006, () => {
          b.extrude(featherShape(len, r.W), 0.05, r.mat, null);
          b.at(0, len * 0.68, 0.015, () => b.extrude(featherShape(len * 0.31, r.W * 0.82), 0.04, r.tip[i % 2], null));
          b.rect(0, len * 0.36, 0.035, 0.035, len * 0.6, r.vein);
        }, 0, 0, ang);
      }
    }
    const arm = M.spline([[side * 0.5, -0.2, 0.15], [side * 1.4, 1.1, 0.2], [side * 2.5, 1.9, 0.18]], 8);
    b.tube(arm, 0.17, m.white);
    for (let i = 2; i < arm.length; i += 3) b.sphere(arm[i][0], arm[i][1], arm[i][2] + 0.17, 0.08, 0.08, 0.08, m.pink, { su: 6, sv: 4 });
  });
}
function haloMesh() {
  return make((b, m) => {
    b.torus(0, 0, 0, 1.15, 0.16, m.pink, { su: 40 });
    b.torus(0, 0, 0.1, 1.15, 0.05, m.white, { su: 40, sv: 5 });
    b.torus(0, 0, 0, 0.82, 0.07, m.crimson, { su: 40, sv: 5 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.sphere(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0.17, 0.07, 0.07, 0.07, m.white, { su: 6, sv: 4 }); }
  });
}

// ---------- bingkai awan ----------
function cloudFrame(photo) {
  return make((b, m) => {
    const w = 5.6, h = 7.0, R = M.rng(5);
    b.rect(0, 0, 0.02, w, h, photo);
    b.box(0, 0, -0.14, w + 0.34, h + 0.34, 0.22, m.white);
    b.box(0, 0, -0.22, w + 0.66, h + 0.66, 0.2, m.pink);
    b.group(() => {
      const puff = (x, y) => { const r = 0.85 + R() * 0.45; b.sphere(x, y, -0.7 - R() * 0.3, r, r, r * 0.6, m.cloud, { su: 10, sv: 7 }); };
      for (let i = 0; i <= 6; i++) { const x = -w / 2 - 0.3 + (i * (w + 0.6)) / 6; puff(x, h / 2 + 0.5); puff(x, -h / 2 - 0.5); }
      for (let i = 1; i < 8; i++) { const y = -h / 2 + (i * h) / 8; puff(-w / 2 - 0.65, y); puff(w / 2 + 0.65, y); }
    });
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) b.sphere(sx * (w / 2 + 0.1), sy * (h / 2 + 0.1), 0.08, 0.14, 0.14, 0.1, m.royal, { su: 8, sv: 6 });
  });
}

function medallion(b, x, y, z) {
  const m = mats();
  b.at(x, y, z, () => {
    b.extrude(shapes.circle(6.2, 40), 0.3, m.sky, m.royal);
    b.at(0, 0, 0.12, () => b.extrude(shapes.star(5.6, 3.0, 16), 0.1, m.white, m.silver));
    b.at(0, 0, 0.26, () => b.extrude(shapes.star(3.8, 1.9, 12, 0), 0.1, m.pink, m.crimson));
    b.at(0, 0, 0.4, () => b.extrude(shapes.star(2.3, 1.3, 10), 0.1, m.white, m.silver));
    b.sphere(0, 0, 0.4, 0.95, 0.95, 0.7, m.royal);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; b.sphere(Math.cos(a) * 6.7, Math.sin(a) * 6.7, 0.3, 0.33, 0.33, 0.33, i % 2 ? m.pink : m.white, { su: 8, sv: 6 }); }
    b.torus(0, 0, 0.2, 7.6, 0.14, m.royal, { su: 64 });
  }, 0, -Math.PI / 2);
}

function sparkMesh(mat) {
  return make((b) => { b.extrude(shapes.star(0.5, 0.1, 4), 0, mat, null); });
}

function shardMesh(seed, mat) {
  return make((b, m) => {
    const R = M.rng(seed), n = 4 + ((R() * 3) | 0);
    const pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + R() * 0.5, r = 0.45 + R() * 0.55; return [Math.cos(a) * r, Math.sin(a) * r]; });
    b.extrude(pts, 0.14, mat, m.silver, { back: true });
  });
}

return {
  make, house, coneTree, roundTree, cloud, mountain, balloonMesh, flower, leaf, bunting, beads,
  tvFrame, helmetMesh, bikeMesh, gate, pinwheelMesh, lamp, photoBoard, ringPlatform, tallFrame,
  stormMesh, rainMesh, heartMesh, orbitMesh, crackMesh, twinFrame, tagMesh, bowMesh, deviceFrame,
  bracketMesh, reticleMesh, wingMesh, haloMesh, cloudFrame, medallion, sparkMesh, shardMesh, leafShape, tr,
};
})(modMesh, modMath, modAssets);

const modWorld = ((meshMod, M, assetsMod, P) => {
const { Builder, shapes } = meshMod;
const { mats } = assetsMod;
// Dunia statis: tanah, ladang, jalan, desa, dan set piece yang tidak bergerak.

// titik pusat tiap adegan
const ST = {
  A: [0, 0, 0], B: [0, 0, -110], C: [55, 0, -190], D: [-20, 0, -265], E: [-20, 0, -325],
  F: [-20, 0, -398], G: [40, 0, -500], H: [90, 0, -560], I: [40, 0, -630], J: [-20, 0, -712],
  K: [45, 0, -770], L: [0, 0, -884],
};

const ring = (cx, y, cz, R, n = 9, wob = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [cx + Math.cos(a) * R, y + Math.sin(a * 2) * wob, cz + Math.sin(a) * R]; });
const lemni = (cx, y, cz, a, b, rot, wob) => Array.from({ length: 16 }, (_, i) => {
  const t = (i / 16) * Math.PI * 2, x = a * Math.sin(t), z = b * Math.sin(t) * Math.cos(t) * 2;
  return [cx + x * Math.cos(rot) - z * Math.sin(rot), y + Math.cos(t) * wob, cz + x * Math.sin(rot) + z * Math.cos(rot)];
});

// jalan: [titik kontrol, lebar, pagar?, tertutup?]
const ROADS = {
  intro: { w: 3.2, pts: [[13, 0.3, 14], [8.5, 0.3, 3], [9, 0.3, -9], [4, 0.3, -16], [6, 0.3, -30], [-3, 0.3, -46], [2, 0.5, -62]], rail: false },
  gates: { w: 6, pts: [[2, 0.8, -62], [0.4, 0.8, -80], [0, 0.8, -97], [0, 0.8, -112], [0, 0.8, -126], [0, 0.8, -141], [-0.5, 0.9, -156], [3, 1.1, -172], [14, 1.0, -184], [32, 0.7, -186], [46, 0.5, -205], [34, 0.5, -225], [6, 0.6, -232], [-12, 0.6, -250]], rail: true },
  night: { w: 6, pts: [[-12, 0.6, -250], [-13, 0.6, -270], [-17, 0.6, -288], [-16.5, 0.6, -305], [-16.8, 0.6, -322], [-18.5, 0.6, -335], [-23, 0.6, -350], [-22, 0.6, -368], [-18, 0.6, -383], [-18.5, 0.6, -398], [-22, 0.6, -414], [-24, 0.6, -430], [-20, 0.8, -446], [-10, 1, -463], [4, 1.2, -478], [20, 1.3, -487], [31, 1.3, -493]], rail: false },
  sky: { w: 4.6, pts: [[-12, 0.6, -662], [-16, 0.6, -682], [-25, 1.5, -698], [-27, 4, -712], [-16, 6.5, -724], [-12, 9.5, -740], [-24, 12.5, -752], [-21, 13, -776], [-6, 12, -794], [10, 6, -808], [24, 2, -822], [20, 1.2, -850], [15, 1.2, -872]], rail: false },
  wings: { w: 4.6, pts: [[20, 0.6, -580], [27, 0.6, -600], [31, 0.6, -618], [30.5, 0.6, -632], [25, 0.6, -648], [14, 0.6, -662], [-12, 0.6, -662]], rail: false },
  link1: { w: 4.6, pts: [[49, 1.3, -495], [62, 1.5, -510], [70, 1, -532], [86, 0.6, -548], [94, 0.5, -574], [78, 0.5, -592], [50, 0.5, -582], [30, 0.6, -578], [20, 0.6, -580]], rail: true },
  loopA: { w: 3.8, pts: ring(40, 1.1, -499, 9.6, 10, 0.25), closed: true, rail: true },
  loopB: { w: 3.0, pts: ring(48.5, 2.0, -505, 7, 9, 0.7), closed: true, rail: true },
  loopC: { w: 2.8, pts: ring(31, 2.6, -508, 6.4, 8, 0.8), closed: true, rail: false },
  cloudA: { w: 4, pts: ring(45, 0.8, -782, 12, 10, 0.5), closed: true, rail: false },
  finA: { w: 3.4, pts: lemni(0, 1.7, -884, 19, 11, 0, 0.55), closed: true, rail: true },
  finB: { w: 3.0, pts: lemni(0, 2.9, -884, 15, 7.5, 1.02, 0.5), closed: true, rail: false },
  finC: { w: 2.6, pts: lemni(0, 3.8, -884, 13, 6, -1.02, 0.6), closed: true, rail: false },
  finOut: { w: 2.6, pts: [[0, 0.4, -892], [2, 0.5, -910], [-6, 0.5, -935], [4, 0.5, -965]], rail: false },
  finIn: { w: 2.6, pts: [[0, 0.4, -876], [-1, 0.5, -860], [6, 0.5, -840], [-2, 0.5, -815]], rail: false },
};
const PATHS = {};
for (const [k, r] of Object.entries(ROADS)) PATHS[k] = M.spline(r.pts, 10, !!r.closed);

/** posisi di jalan pada koordinat z tertentu (untuk jalan yang menurun searah -z) */
function roadAtZ(name, z) {
  const p = PATHS[name];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i], b = p[i + 1];
    if ((a[2] - z) * (b[2] - z) <= 0 && a[2] !== b[2]) {
      const q = M.mix3(a, b, (z - a[2]) / (b[2] - a[2]));
      const d = M.norm(M.sub(b, a));
      return { p: q, yaw: Math.atan2(d[0], d[2]) };
    }
  }
  return { p: p[0], yaw: Math.PI };
}

function buildWorld(photos) {
  const m = mats();
  const chunks = new Map();
  const at = (x, z) => {
    const k = Math.floor(x / 40) + ':' + Math.floor(z / 40);
    let b = chunks.get(k);
    if (!b) chunks.set(k, (b = new Builder()));
    return b;
  };
  const R = M.rng(2026);

  // tanah
  for (let x = -176; x < 240; x += 16) {
    for (let z = -1104; z < 112; z += 16) at(x + 8, z + 8).floor(x + 8, -0.05, z + 8, 16, 16, m.ground, 19, 3);
  }

  // jarak ke jalan / area kosong
  const roadPts = [];
  for (const [k, r] of Object.entries(ROADS)) for (let i = 0; i < PATHS[k].length; i += 2) roadPts.push([PATHS[k][i][0], PATHS[k][i][2], r.w / 2]);
  const keep = [
    [0, -6, 9], [0, 4, 9], [55, -190, 15], [55, -174, 9], [-20, -255, 13], [-19, -368, 9], [-19, -385, 9], [40, -485, 14], [90, -556, 14],
    [40, -622, 13], [-20, -700, 9], [45, -770, 10], [0, -884, 27], [0, -852, 8], [-21.5, -325, 7],
  ];
  const free = (x, z, pad) => {
    for (const [kx, kz, kr] of keep) if ((x - kx) ** 2 + (z - kz) ** 2 < (kr + pad) ** 2) return false;
    for (const [px, pz, hw] of roadPts) if ((x - px) ** 2 + (z - pz) ** 2 < (hw + pad) ** 2) return false;
    return true;
  };

  // petak ladang
  for (let i = 0; i < 900; i++) {
    const x = -90 + R() * 240, z = 60 - R() * 1060;
    const w = 4 + R() * 9, d = 3 + R() * 7, rot = (R() - 0.5) * 1.2;
    const y = 0.01 + (i % 17) * 0.004;
    const mat = [m.stripes, m.stripes, m.dots, m.pale, m.stripes][i % 5];
    if (!free(x, z, 1)) continue;
    const b = at(x, z);
    b.at(x, y, z, () => b.floor(0, 0, 0, w, d, mat), rot);
  }

  // desa: rumah, pohon
  const centers = Object.values(ST);
  for (const c of centers) {
    for (let i = 0; i < 170; i++) {
      const x = c[0] + (R() - 0.5) * 84, z = c[2] + 24 - R() * 72;
      const kind = R(), s = 0.75 + R() * 0.6;
      const clusterK = Math.sin(x * 0.21) + Math.cos(z * 0.17);
      if (!free(x, z, 1.6)) continue;
      const b = at(x, z);
      if (clusterK > 0.75 && kind < 0.55) P.house(b, x, z, s, (R() - 0.5) * 0.7, R() < 0.8 ? m.red : m.rose);
      else if (kind < 0.72) P.coneTree(b, x, 0, z, s, [m.blue, m.royal, m.sky][i % 3]);
      else P.roundTree(b, x, 0, z, s, [m.sky, m.blue, m.sky, m.blush][i % 4]);
    }
    // gumpalan semak putih
    for (let i = 0; i < 14; i++) {
      const x = c[0] + (R() - 0.5) * 70, z = c[2] + 14 - R() * 60;
      if (!free(x, z, 3)) continue;
      const b = at(x, z);
      b.at(x, 0.1, z, () => P.cloud(b, R, 1), R() - 0.5, 0, 0, 0.45 + R() * 0.4);
    }
  }
  // barisan rumah dekat frame pembuka
  for (let i = 0; i < 34; i++) {
    const x = -34 + i * 1.5 + R(), z = -19 - (i % 4) * 2.6 - R() * 2;
    if (Math.abs(x) < 3 || !free(x, z, 1)) continue;
    P.house(at(x, z), x, z, 0.9 + R() * 0.3, (R() - 0.5) * 0.5, m.red);
  }

  // jalan
  const roadMeshes = [];
  for (const [name, r] of Object.entries(ROADS)) {
    const b = new Builder();
    const path = PATHS[name];
    b.ribbon(path, r.w, 0.34, m.road, m.roadSide, { vLen: 5 });
    // garis tepi putih (pembatas bawah)
    const sideOf = (s, off) => path.map((p, i) => {
      const d = M.norm(M.sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]));
      const n = M.norm(M.cross(d, [0, 1, 0]));
      return [p[0] + n[0] * s * (r.w / 2 + off), p[1], p[2] + n[2] * s * (r.w / 2 + off)];
    });
    for (const s of [-1, 1]) {
      const edge = sideOf(s, 0.04);
      b.tube(edge.map((p) => [p[0], p[1] - 0.34, p[2]]), 0.07, m.white, { seg: 4 });
      if (r.rail) {
        const posts = sideOf(s, 0.16);
        for (let i = 0; i < posts.length; i += 3) {
          const p = posts[i];
          b.cyl(p[0], p[1] - 0.2, p[2], 0.08, 0.08, 0.85, m.white, { seg: 6, cap: false });
          b.sphere(p[0], p[1] + 0.72, p[2], 0.15, 0.15, 0.15, i % 2 ? m.pink : m.royal, { su: 6, sv: 4 });
        }
        b.tube(posts.map((p) => [p[0], p[1] + 0.5, p[2]]), 0.055, m.silver, { seg: 4 });
      }
    }
    // tiang penyangga
    for (let i = 6; i < path.length; i += 14) {
      const p = path[i];
      if (p[1] > 1.0) { b.cyl(p[0], 0, p[2], 0.34, 0.34, p[1] - 0.3, m.royal, { seg: 8 }); b.cyl(p[0], (p[1] - 0.3) * 0.55, p[2], 0.42, 0.42, 0.22, m.white, { seg: 8 }); }
    }
    roadMeshes.push(b.build());
  }

  // ---- A: desa pembuka ----
  {
    const b = at(0, -6);
    for (const [x, z, s] of [[-9, -2, 1.1], [-11, -8, 1.4], [9.5, -13, 1.3], [-7.5, 4, 0.8], [12.5, -4, 1.0], [-13, 3, 1.2], [15, -20, 1.5]]) {
      P.coneTree(b, x, 0, z, s, m.royal);
      P.roundTree(b, x + 1.3, 0, z + 0.8, s * 0.8, m.sky);
    }
    for (const [x, z] of [[-6, -3], [6.5, -2.5], [-4, 1.5], [5, 3]]) { P.flower(b, x, 0.5, z, 0.22, m.red, m.white); b.rod([x, 0, z], [x, 0.5, z], 0.05, m.royal, 4); }
    for (let i = 0; i < 5; i++) { const x = 6.4 + (i % 2) * 0.8, z = -1 + i * 1.7; b.cyl(x, 0, z, 0.06, 0.06, 1, m.white, { seg: 5 }); b.at(x, 1.25, z, () => { b.extrude(shapes.roundRect(0.8, 0.8, 0.15), 0.1, m.white, m.navy, { back: true }); b.at(0, -0.05, 0.02, () => b.extrude(i % 2 ? shapes.heart(0.28, 18) : shapes.star(0.3, 0.13, 5), 0.02, m.pink, null)); }, -0.25); }
  }

  // ---- B: dua gerbang + papan foto + lampu ----
  {
    const b = at(0, -110);
    P.gate(b, -111);
    P.gate(at(0, -141), -141);
    const boards = [[-7.6, -92, 0.55, photos.billboard], [7.8, -101, -0.55, photos.bidadari], [-7.8, -124, 0.5, photos.kamera], [8, -134, -0.5, photos.tinggi], [-8, -153, 0.5, photos.kiri]];
    for (const [x, z, ry, photo] of boards) { const bb = at(x, z); bb.at(x, 0, z, () => P.photoBoard(bb, photo, 3.1, 3.8, 2.2), ry); }
    for (const [x, z, s] of [[4.3, -88, 1], [-4.3, -100, -1], [4.3, -120, 1], [-4.3, -130, -1], [4.5, -152, 1], [-4.5, -77, -1]]) P.lamp(at(x, z), x, 0.3, z, s);
  }

  // ---- C: bukit + bingkai tinggi ----
  {
    const b = at(55, -190);
    b.at(55, 0, -190, () => b.group(() => b.sphere(0, 0, 0, 11, 2.7, 7.5, m.hill, { su: 36, sv: 10, p1: Math.PI / 2, uS: 5, vS: 1.5 })));
    const hy = (x, z) => 2.7 * Math.sqrt(Math.max(0, 1 - (x / 11) ** 2 - (z / 7.5) ** 2));
    const r2 = M.rng(77);
    for (let i = 0; i < 230; i++) {
      const x = (r2() - 0.5) * 20, z = (r2() - 0.35) * 11;
      const y = hy(x, z);
      if (y < 0.3 || (Math.abs(x) < 3.1 && Math.abs(z) < 0.6)) continue;
      const mat = [m.whiteD, m.skyD, m.blueD][i % 3];
      for (let k = -2; k <= 2; k++) P.leaf(b, 55 + x, y - 0.05, -190 + z, k * 0.36 + (r2() - 0.5) * 0.2, 0.45 + r2() * 0.45 - Math.abs(k) * 0.08, 0.05, mat);
    }
    for (let i = 0; i < 44; i++) {
      const x = (r2() - 0.5) * 17, z = 0.3 + r2() * 5.5;
      const y = hy(x, z);
      if (y < 0.3) continue;
      b.rod([55 + x, y - 0.1, -190 + z], [55 + x, y + 0.45, -190 + z], 0.035, m.royal, 4);
      P.flower(b, 55 + x, y + 0.55, -190 + z, 0.15 + r2() * 0.08, i % 3 ? m.white : m.red, i % 3 ? m.red : m.white);
    }
    for (const [x, z, c] of [[-5.5, 2.5, 0], [-7, 0.5, 1], [6.5, 1.8, 0], [4.6, 3.8, 1]]) {
      const y = hy(x, z);
      b.rod([55 + x, y - 0.2, -190 + z], [55 + x, y + 2.2, -190 + z], 0.05, m.silver, 5);
      b.sphere(55 + x, y + 2.3, -190 + z, 0.13, 0.13, 0.13, m.pink, { su: 6, sv: 4 });
      b.rect(55 + x + 0.55, y + 1.85, -190 + z, 1.05, 0.34, c ? m.royalD : m.redD);
      b.rect(55 + x + 0.55, y + 1.51, -190 + z, 1.05, 0.34, m.whiteD);
    }
    // papan tiga hati
    b.at(55 + 3.6, hy(3.6, 4.4) + 0.75, -185.6, () => {
      b.extrude([[-1.1, -0.45], [0.8, -0.45], [1.35, 0], [0.8, 0.45], [-1.1, 0.45]], 0.14, m.white, m.navy, { back: true });
      [-0.6, 0, 0.6].forEach((x, i) => b.at(x, -0.03, 0.03, () => b.extrude(shapes.heart(0.24, 18), 0.02, i === 1 ? m.royal : m.red, null)));
    }, -0.1);
    b.rod([58.6, 0.5, -185.7], [58.6, hy(3.6, 4.4) + 0.4, -185.7], 0.08, m.white);
    b.at(55, 2.35, -190, () => P.tallFrame(b, photos.tinggi));
    // layang-layang segitiga
    for (const [x, y, z, a] of [[-4.6, 8.3, -1, 0.5], [-3.9, 9.6, -1.4, -0.4], [4.4, 10.1, -1.2, 0.2], [5.1, 8.7, -0.8, -0.7], [3.6, 11.4, -2, 0.9], [-5.8, 6.4, -1.5, -0.2]]) {
      b.at(55 + x, y, -190 + z, () => { b.extrude([[0, 0.95], [-0.28, -0.2], [0, -0.45]], 0, m.redD, null); b.extrude([[0, 0.95], [0, -0.45], [0.28, -0.2]], 0, m.whiteD, null); }, 0, 0, a);
    }
  }

  // ---- E: palang + lampu cuaca ----
  {
    const b = at(-21, -325);
    b.at(-21.6, 0, -325, () => {
      b.box(0, 0.35, 0, 7.4, 0.7, 2.0, m.navy);
      b.box(0, 0.75, 0, 7.7, 0.14, 2.2, m.royal);
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.at(s * 2.4, 0.92 + i * 0.17, 0, () => b.torus(0, 0, 0, 0.42, 0.09, m.silver, { su: 16, sv: 5 }), 0, Math.PI / 2);
      b.box(0, 1.85, 0, 6.6, 0.22, 1.2, m.navy);
      b.rect(0, 1.82, 0.62, 6.5, 0.44, m.barrier, [[0, 1], [1, 1], [1, 0], [0, 0]]);
      for (const s of [-1, 1]) b.sphere(s * 3.35, 1.85, 0.6, 0.22, 0.22, 0.22, m.pink, { su: 8, sv: 6 });
    }, 0.1);
    P.lamp(at(-13, -327), -12.9, 0.2, -327, 1);
    const s = at(-13, -325);
    s.at(-13.4, 3.1, -326.4, () => {
      s.extrude(shapes.roundRect(1.5, 1.5, 0.2), 0.12, m.white, m.navy, { back: true });
      for (const [x, y, r] of [[-0.3, 0.1, 0.24], [0.05, 0.24, 0.33], [0.38, 0.08, 0.22]]) s.disc(x, y, 0.03 + r * 0.01, r, m.royal);
      for (const x of [-0.3, 0.05, 0.38]) s.rect(x, -0.38, 0.04, 0.09, 0.3, m.blueD);
    }, -0.2);
  }

  // ---- F/E: hiasan pinggir jalan malam ----
  for (let z = -262; z > -440; z -= 13) {
    const r = roadAtZ('night', z);
    for (const s of [-1, 1]) {
      const x = r.p[0] + s * (5 + R() * 4);
      if (!free(x, z, 1)) continue;
      const b = at(x, z);
      b.cyl(x, 0, z, 0.07, 0.07, 1.4, m.white, { seg: 5 });
      b.quad([x, 1.35, z], [x + s * 0.9, 1.2, z], [x + s * 0.9, 1.75, z], [x, 1.9, z], s > 0 ? m.redD : m.whiteD);
      b.at(x + s * 2.5, 0.1, z - 4, () => P.cloud(b, R, 1), R(), 0, 0, 0.55 + R() * 0.3);
    }
  }

  // ---- I: awan di bawah sayap ----
  {
    const b = at(40, -626);
    for (const [x, y, z, s] of [[-7, 0.6, 3, 0.9], [6.5, 0.4, 4, 0.8], [-2, 0.2, 6, 0.6], [9, 1.5, -4, 1.1], [-10, 2, -6, 1.2]]) b.at(40 + x, y, -630 + z, () => P.cloud(b, R, 1), 0, 0, 0, s);
  }

  // ---- J: awan di jalan langit ----
  {
    const spots = [[-31, 6, -718, 1.5], [-9, 8, -734, 1.2], [-28, 11, -746, 1.3], [-4, 8, -714, 1.4], [-36, 4, -712, 1.3], [-12, 5, -705, 0.9], [-30, 2, -722, 1.1], [-3, 14, -758, 1.4], [-24, 6, -750, 1.0], [-33, 9, -766, 1.7], [-32, 3, -700, 1.6], [-10, 1.5, -702, 1.3], [-34, 8, -726, 1.9], [-8, 5, -722, 1.5], [-2, 11, -742, 1.8], [-36, 13, -754, 2.0], [-7, 13.5, -762, 1.6], [-30, 7, -704, 1.0], [-3, 2, -690, 1.0], [-15, 3.2, -736, 1.3], [-31, 17, -775, 2.3], [-12, 18, -785, 2], [2, 9, -760, 1.5], [-28, 1, -690, 1.1]];
    for (const [x, y, z, s] of spots) { const b = at(x, z); b.at(x, y, z, () => P.cloud(b, R, 1), (R() - 0.5) * 0.6, 0, 0, s); }
  }

  // ---- L: panggung akhir ----
  {
    const b = at(0, -884);
    P.medallion(b, 0, 0.45, -884);
    const boards = [
      [-19.5, -871, 0.5, photos.bidadari, 5.2, 6.4], [13.5, -865.5, -0.45, photos.tinggi, 5.2, 6.9], [-24, -888, 0.6, photos.kamera, 7, 5.4], [22.5, -882, -0.6, photos.awan, 5.6, 7],
      [-13, -901, 0.25, photos.utama, 7.4, 5.6], [13.5, -902, -0.25, photos.kiri, 5.2, 6.5], [-28, -905, 0.4, photos.kanan, 5.2, 6.5], [29, -908, -0.4, photos.utama, 7, 5.4],
    ];
    for (const [x, z, ry, photo, w, h] of boards) { const bb = at(x, z); bb.at(x, 0, z, () => P.photoBoard(bb, photo, w, h, 1.1), ry); }
    const r3 = M.rng(99);
    for (let i = 0; i < 90; i++) {
      const a = r3() * Math.PI * 2, d = 9 + r3() * 20;
      const x = Math.cos(a) * d, z = -884 + Math.sin(a) * d * 0.7;
      const bb = at(x, z);
      if (i % 3 === 0) bb.at(x, 0.1, z, () => P.cloud(bb, r3, 1), 0, 0, 0, 0.3 + r3() * 0.4);
      else if (i % 3 === 1) { bb.rod([x, 0, z], [x, 1.1, z], 0.05, m.royal, 4); bb.sphere(x, 1.35, z, 0.36, 0.42, 0.36, i % 2 ? m.pink : m.white, { su: 8, sv: 6 }); }
      else P.house(bb, x, z, 0.7, r3() - 0.5);
    }
    // barisan ladang dengan pohon di kejauhan
    for (let row = 0; row < 8; row++) {
      const z = -930 - row * 13;
      for (let x = -80; x < 80; x += 17) {
        const bb = at(x, z);
        bb.floor(x + (row % 2) * 8, 0.12, z, 15, 8.5, row % 2 ? m.stripes : m.dots);
        for (let k = 0; k < 4; k++) bb.sphere(x + (row % 2) * 8 - 4 + k * 1.7, 0.9, z + 1.5, 0.8, 0.9, 0.8, m.royal, { su: 8, sv: 5 });
        if ((x + row * 7) % 3 === 0) P.house(bb, x + 5, z - 2, 1.4, 0);
      }
    }
  }

  // ---- latar yang ikut kamera: gunung & awan jauh ----
  const backdrop = [];
  {
    const r4 = M.rng(4);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2 + r4() * 0.1, d = 150 + (i % 3) * 16 + r4() * 8;
      const b = new Builder();
      const x = Math.sin(a) * d, z = Math.cos(a) * d, h = 12 + r4() * 15 + (i % 3) * 5;
      P.mountain(b, x, z, 19 + r4() * 8, h, 100 + i);
      // puncak pendamping supaya siluetnya bergerigi
      for (const s of [-1, 1]) P.mountain(b, x + Math.cos(a) * s * (10 + r4() * 6), z - Math.sin(a) * s * (10 + r4() * 6), 10 + r4() * 6, h * (0.42 + r4() * 0.3), 300 + i * 2 + s);
      backdrop.push(b.build());
    }
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + r4() * 0.2, d = 118 + r4() * 25, y = 24 + r4() * 34;
      const b = new Builder();
      b.at(Math.sin(a) * d, y, Math.cos(a) * d, () => P.cloud(b, r4, 1), a + Math.PI, 0, 0, 2.2 + r4() * 1.8);
      backdrop.push(b.build());
    }
  }

  return { chunks: [...chunks.values()].filter((b) => !b.empty).map((b) => b.build()), roads: roadMeshes, backdrop };
}

return { buildWorld, roadAtZ, ST, PATHS };
})(modMesh, modMath, modAssets, modProps);

const modPhotos = ((materialMod, meshMod, text3dMod) => {
const { Texture, material, pack } = materialMod;
const { triangulate } = meshMod;
const { font, contoursOf } = text3dMod;
// Memuat foto pengguna (lewat ffmpeg) menjadi tekstur untuk tiap slot.

// aspek = lebar / tinggi bidang di dunia 3D; fx, fy = titik fokus crop
const SLOTS = {
  utama: { aspect: 4 / 3, tw: 1024, th: 1024, label: 'Frame TV (pembuka & penutup)' },
  tinggi: { aspect: 3 / 4, tw: 512, th: 1024, label: 'Bingkai tinggi di bukit' },
  kamera: { aspect: 4 / 3, tw: 1024, th: 1024, label: 'Layar kamera + HUD' },
  bidadari: { aspect: 4 / 5, tw: 512, th: 512, label: 'Potret bersayap', sticker: true },
  kiri: { aspect: 3 / 4, tw: 512, th: 512, label: 'Bingkai kembar kiri' },
  kanan: { aspect: 3 / 4, tw: 512, th: 512, label: 'Bingkai kembar kanan' },
  awan: { aspect: 4 / 5, tw: 512, th: 512, label: 'Bingkai awan' },
  billboard: { aspect: 4 / 5, tw: 256, th: 256, label: 'Papan di pinggir jalan' },
};
const ORDER = Object.keys(SLOTS);

function decode(file, slot, fx = 0.5, fy = 0.38) {
  const s = SLOTS[slot], A = s.aspect.toFixed(5);
  const vf = `crop='if(gt(iw/ih,${A}),ih*${A},iw)':'if(gt(iw/ih,${A}),ih,iw/${A})':'(iw-ow)*${fx}':'(ih-oh)*${fy}',scale=${s.tw}:${s.th}:flags=lanczos`;
  const bad = 'Foto tidak bisa dibaca (rusak atau bukan gambar): ' + path.basename(file);
  let buf;
  try {
    buf = execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', ['-v', 'error', '-i', file, '-vf', vf, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1'], { maxBuffer: 32 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    throw new Error(e.code === 'ENOENT' ? 'ffmpeg tidak ditemukan. Install ffmpeg atau isi FFMPEG_PATH.' : bad);
  }
  if (buf.length < s.tw * s.th * 4) throw new Error(bad);
  const d = new Uint32Array(s.tw * s.th);
  for (let i = 0; i < d.length; i++) d[i] = buf.readUInt32LE(i * 4);
  return d;
}

/** stiker: garis putih mengikuti siluet (PNG transparan) atau bentuk kubah */
function sticker(d, w, h) {
  let clear = 0;
  for (let i = 0; i < d.length; i++) if ((d[i] >>> 24) < 128) clear++;
  const hasAlpha = clear > d.length * 0.08;
  const inside = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (hasAlpha) inside[i] = (d[i] >>> 24) >= 128 ? 1 : 0;
      else {
        const nx = (x / w - 0.5) / 0.44, ny = (y / h - 0.47) / 0.43;
        inside[i] = ny < 0 ? (nx * nx + ny * ny < 1 ? 1 : 0) : (Math.abs(nx) < 1 && ny < 1.05 ? 1 : 0);
      }
    }
  }
  const R = Math.round(w * 0.028), R2 = Math.round(w * 0.042);
  const dist = new Float32Array(w * h).fill(1e9);
  for (let i = 0; i < d.length; i++) if (inside[i]) dist[i] = 0;
  const relax = (i, j, c) => { if (dist[j] + c < dist[i]) dist[i] = dist[j] + c; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x) relax(i, i - 1, 1); if (y) { relax(i, i - w, 1); if (x) relax(i, i - w - 1, 1.414); if (x < w - 1) relax(i, i - w + 1, 1.414); } }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (x < w - 1) relax(i, i + 1, 1); if (y < h - 1) { relax(i, i + w, 1); if (x) relax(i, i + w - 1, 1.414); if (x < w - 1) relax(i, i + w + 1, 1.414); } }
  const out = new Uint32Array(w * h);
  for (let i = 0; i < d.length; i++) {
    out[i] = inside[i] ? (d[i] | 0xff000000) >>> 0 : dist[i] <= R ? pack(255, 255, 255) : dist[i] <= R2 ? pack(31, 38, 96) : 0;
  }
  return out;
}

/** gambar pengganti kalau belum ada foto */
function placeholder(slot, n) {
  const s = SLOTS[slot], w = s.tw, h = s.th, d = new Uint32Array(w * h);
  const A = s.aspect;
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w, px = (u - 0.5) * A;
      let c = pack(150 + 80 * v, 180 + 40 * v, 240);
      if (Math.floor((u * A + v) * 16) % 2) c = pack(160 + 80 * v, 190 + 40 * v, 244);
      const head = Math.hypot(px, v - 0.42) < 0.15, body = Math.hypot(px / 1.35, v - 0.92) < 0.24;
      if (head || body) c = pack(251, 252, 255);
      d[y * w + x] = c;
    }
  }
  const g = font[String(n)];
  if (g) {
    for (const t of triangulate(contoursOf(g))) {
      const pts = t.map((p) => [(0.5 + ((p[0] - g.a / 2) * 0.16) / A) * w, (0.475 - (p[1] - 0.36) * 0.16) * h]);
      const x0 = Math.floor(Math.min(...pts.map((p) => p[0]))), x1 = Math.ceil(Math.max(...pts.map((p) => p[0])));
      const y0 = Math.floor(Math.min(...pts.map((p) => p[1]))), y1 = Math.ceil(Math.max(...pts.map((p) => p[1])));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const e = (a, b) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
          const e0 = e(pts[0], pts[1]), e1 = e(pts[1], pts[2]), e2 = e(pts[2], pts[0]);
          if ((e0 >= -1 && e1 >= -1 && e2 >= -1) || (e0 <= 1 && e1 <= 1 && e2 <= 1)) d[y * w + x] = pack(244, 42, 114);
        }
      }
    }
  }
  return d;
}

/**
 * files: array path foto (berurutan) atau objek {slot: path}.
 * Foto yang kurang akan diulang.
 */
function loadPhotos(files = []) {
  const bySlot = {};
  if (Array.isArray(files)) {
    const list = files.filter(Boolean);
    ORDER.forEach((k, i) => { if (list.length) bySlot[k] = list[i % list.length]; });
  } else {
    const list = ORDER.map((k) => files[k]).filter(Boolean);
    ORDER.forEach((k, i) => { bySlot[k] = files[k] || list[i % (list.length || 1)]; });
  }
  const out = {};
  ORDER.forEach((slot, i) => {
    const s = SLOTS[slot];
    let fx = 0.5;
    // satu foto berdua: bingkai kembar mengambil sisi kiri & kanan
    if ((slot === 'kiri' || slot === 'kanan') && bySlot.kiri === bySlot.kanan) fx = slot === 'kiri' ? 0.15 : 0.85;
    let data = bySlot[slot] ? decode(bySlot[slot], slot, fx) : placeholder(slot, i + 1);
    if (s.sticker) data = sticker(data, s.tw, s.th);
    else for (let k = 0; k < data.length; k++) data[k] = (data[k] | 0xff000000) >>> 0;
    const tex = new Texture(s.tw, s.th, data, true);
    out[slot] = material({ tex, unlit: true, cls: 2, bilinear: !s.sticker, alphaTest: !!s.sticker, double: true });
  });
  return out;
}

/** lempar error kalau file tidak bisa dipakai sebagai foto */
const checkPhoto = (file) => void decode(file, 'billboard');

return { loadPhotos, checkPhoto, SLOTS, ORDER };
})(modMaterial, modMesh, modText3d);

const modFilm = ((M, text3dMod, assetsMod, P, worldMod) => {
const { word, sanitize } = text3dMod;
const { mats } = assetsMod;
const { buildWorld, roadAtZ } = worldMod;
// Timeline: jalur kamera, teks, dan objek bergerak. Semua fungsi hanya bergantung pada t,
// jadi frame bisa dirender acak dan paralel.

const DURATION = 26.2;
const { TRS, lerp, prog, smooth, smoother, outBack, outCubic, inCubic, clamp, mix3 } = M;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- kamera
const linear = (x) => x;
const soft = (x) => lerp(x, smooth(x), 0.5);
const shot = (t0, t1, e0, e1, a0, a1, fov = 46, ease = soft) => ({ t0, t1, e0, e1, a0, a1, fov, ease });

const SHOTS = [
  shot(0.0, 1.95, [0, 5.15, 3.4], [-0.5, 5.5, 6.0], [0, 5.15, -6], [-0.2, 5.0, -6], 46, (x) => lerp(x, outCubic(x), 0.25)),
  shot(2.55, 3.7, [-1.0, 5.3, 13.2], [-0.2, 5.0, 11.7], [-0.7, 4.15, 0], [-0.5, 4.15, 0]),
  shot(3.95, 4.0, [-2.9, 4.9, 4.2], [-3.0, 4.9, 3.0], [-3.0, 4.8, 0], [-3.0, 4.8, 0], 62),
  // gerbang
  shot(4.001, 4.65, [2.2, 4.9, -79], [0.45, 4.9, -96.6], [0.2, 3.0, -95], [0, 5.0, -111], 48, outCubic),
  shot(4.7, 5.02, [0.42, 4.92, -96.9], [0.05, 5.0, -99.2], [0, 5.05, -111], [0, 5.3, -111], 48),
  shot(5.4, 5.8, [0.15, 5.0, -125.6], [-0.15, 5.2, -130.6], [0, 5.3, -141], [0, 5.5, -141], 48),
  // bukit
  shot(6.12, 7.5, [52.6, 6.4, -175.6], [56.0, 7.1, -176.8], [55, 6.75, -190], [55, 6.95, -190], 46),
  shot(7.74, 7.8, [57.6, 10.0, -182.6], [58.2, 10.2, -184.0], [57.6, 10.2, -190], [58.2, 10.3, -190], 46),
  // badai
  shot(8.2, 8.85, [-21.4, 4.5, -249.8], [-19.2, 4.7, -250.8], [-20, 6.1, -265], [-20, 6.1, -265], 46),
  // jalan malam
  shot(9.2, 9.65, [-20.4, 6.6, -311.2], [-19.6, 6.2, -313.2], [-19.6, 2.9, -328], [-19.4, 3.0, -328], 46),
  // hati
  shot(9.98, 10.9, [-19.6, 4.9, -348.6], [-18.3, 5.7, -350.6], [-18.5, 6.1, -368], [-18.5, 6.4, -368], 46),
  shot(11.17, 11.249, [-18.5, 7.9, -360.6], [-18.5, 8.1, -362.6], [-18.5, 8.1, -368], [-18.5, 8.2, -368], 46),
  // hancur & pecahan
  shot(11.25, 13.34, [-17.8, 8.0, -381], [-18.2, 6.4, -379.6], [-19.6, 3.8, -400], [-19.8, 4.7, -400], 46),
  // jalan melingkar
  shot(13.7, 13.78, [4, 9.5, -458], [8, 9, -463], [30, 2, -497], [33, 2.5, -498], 54, linear),
  shot(14.15, 16.15, [36.0, 6.9, -481.2], [46.6, 7.3, -481.8], [36.4, 5.0, -496], [47.0, 5.2, -496], 46, linear),
  // layar kamera
  shot(16.75, 17.82, [87.8, 6.7, -547.8], [90.8, 6.3, -549.4], [90.1, 6.2, -560], [90.1, 6.2, -560], 46),
  // sayap
  shot(18.2, 18.84, [38.8, 7.4, -615], [41.6, 8.1, -611.5], [40, 7.1, -630], [40, 6.8, -630], 46),
  // langit
  shot(19.66, 19.98, [-19.8, 10.4, -696.6], [-19.3, 10.7, -698.4], [-19.2, 9.4, -712], [-19.2, 9.5, -712], 47),
  shot(20.36, 20.85, [-19.4, 12.6, -719.4], [-20.4, 13.0, -721.0], [-20, 13.3, -735], [-20, 13.4, -735], 47),
  // bingkai awan
  shot(21.2, 21.52, [-12.2, 6.2, -850.8], [-10.2, 6.0, -851.6], [-9.6, 5.7, -866], [-9.5, 5.7, -866], 46),
  // panggung akhir
  shot(22.02, 24.8, [0, 17.0, -853], [0.8, 24.5, -843], [0, 4.4, -884], [0, 3.6, -884], 50, soft),
  // kembali ke awal (loop): menukik, potong, lalu turun ke frame TV
  shot(25.12, 25.15, [0.6, 9.5, -866], [0.6, 8.6, -868], [0, 1.5, -884], [0, 1.2, -884], 54),
  shot(25.151, 25.2, [-5.5, 27, 27], [-5.3, 26.4, 26.4], [0, 2, -6], [0, 2.1, -6], 46),
  shot(26.2, 26.3, [0, 5.15, 3.4], [0, 5.15, 3.4], [0, 5.15, -6], [0, 5.15, -6], 46),
];
// lengkungan lintasan & kemiringan saat transisi: [indeks shot tujuan]
const ARCS = { 1: [0, 0.8, 0], 5: [0, -3.1, 0], 6: [0, 6, 0], 8: [0, 7, 0], 13: [0, 3, 0], 14: [0, 1.5, 0], 15: [0, 6, 0], 16: [0, 7, 0], 17: [0, 3.5, 0], 19: [0, 9, 0], 20: [0, 1.5, 0] };
const ROLL = { 6: 0.09, 8: -0.08, 13: 0.1, 14: -0.06, 15: -0.06, 16: 0.07, 17: -0.05, 19: 0.08, 20: -0.07, 21: 0.1 };
const EASE_IN = { 2: inCubic, 7: inCubic, 11: inCubic, 13: (x) => x * x, 21: inCubic, 22: inCubic };
const EASE = { 14: (x) => smooth(x) };

function pose(s, t) {
  const k = s.ease(prog(t, s.t0, s.t1));
  return { eye: mix3(s.e0, s.e1, k), target: mix3(s.a0, s.a1, k), fov: s.fov };
}

function camera(t) {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1].t0) i++;
  const A = SHOTS[i];
  let res;
  if (t <= A.t1 || i + 1 >= SHOTS.length) res = { ...pose(A, Math.min(t, A.t1)), roll: 0 };
  else {
    const B = SHOTS[i + 1];
    const x = (t - A.t1) / (B.t0 - A.t1);
    const s = (EASE_IN[i + 1] || EASE[i + 1] || smoother)(x);
    const a = pose(A, A.t1), b = pose(B, B.t0);
    const bump = Math.sin(Math.PI * s);
    const arc = ARCS[i + 1] || [0, 0, 0];
    const eye = mix3(a.eye, b.eye, s);
    eye[0] += arc[0] * bump; eye[1] += arc[1] * bump; eye[2] += arc[2] * bump;
    // mata kamera menoleh lebih dulu ke tujuan, baru badannya menyusul
    const lead = EASE_IN[i + 1] || EASE[i + 1] ? s : smoother(Math.min(1, x * 1.5));
    const target = mix3(a.target, b.target, lead);
    // pandangan ikut naik saat kamera melambung, supaya tujuan tetap terlihat
    target[1] += i + 1 === 5 ? -1.5 * bump : Math.max(0, arc[1]) * 0.8 * bump;
    res = { eye, target, fov: lerp(a.fov, b.fov, s), roll: (ROLL[i + 1] || 0) * bump };
  }
  // napas halus kamera
  res.eye = [res.eye[0] + Math.sin(t * 1.7) * 0.07, res.eye[1] + Math.sin(t * 2.3 + 1) * 0.05, res.eye[2]];
  if (t < 0.6 || t > 25.8) { const k = t < 0.6 ? smooth(t / 0.6) : smooth((DURATION - t) / 0.4); res.eye[0] = lerp(0, res.eye[0], k); res.eye[1] = lerp(5.15, res.eye[1], k); }
  return res;
}

// ---------------------------------------------------------------- suasana
const nightAt = (t) => smooth(prog(t, 7.82, 8.06)) * (1 - smooth(prog(t, 11.55, 11.82)));

function flashAt(t) {
  if (t > 3.88 && t < 4.2) return { rgb: [30, 38, 100], a: t < 4.0 ? prog(t, 3.88, 3.99) : 1 - prog(t, 4.0, 4.2) };
  if (t > 25.0 && t < 25.38) return { rgb: [226, 240, 252], a: t < 25.15 ? prog(t, 25.0, 25.14) : 1 - prog(t, 25.16, 25.38) };
  if (t > 11.08 && t < 11.45) return { rgb: [236, 66, 140], facets: true, a: 0.84 * (t < 11.22 ? prog(t, 11.08, 11.2) : 1 - prog(t, 11.24, 11.45)) };
  return null;
}

// ---------------------------------------------------------------- teks
// pos = pusat kata, size = tinggi em, maxW = lebar maksimum
const WORDS = [
  { pos: [-2.75, 5.55, 3.1], size: 1.85, maxW: 5.6, style: 'white', t: 2.6, out: 4.0, yaw: 0.12, tilt: -0.04 },
  { pos: [-0.35, 2.25, 3.6], size: 1.45, maxW: 7.8, style: 'navy', t: 3.02, out: 4.0, yaw: 0.02, tilt: 0.02 },
  { pos: [0, 5.72, -110.3], size: 2.45, maxW: 9.6, style: 'white', t: 4.42, out: 5.7, tilt: 0.015 },
  { pos: [0, 5.72, -140.3], size: 2.45, maxW: 9.6, style: 'navy', t: 5.12, out: 6.3, tilt: -0.01 },
  { pos: [55, 10.6, -189.3], size: 3.45, maxW: 10.5, style: 'navy', t: 5.86, out: 8.0, tilt: -0.04 },
  { pos: [-20.1, 4.5, -262.6], size: 2.85, maxW: 9.0, style: 'white', t: 8.08, out: 9.15, tilt: 0.05 },
  { pos: [-21.3, 2.95, -324.7], size: 2.25, maxW: 7.0, style: 'white', t: 9.12, out: 10.1, yaw: 0.1 },
  { pos: [-18.55, 3.75, -363.6], size: 3.4, maxW: 12.2, style: 'white', t: 9.74, out: 11.3, tilt: 0.03 },
  { pos: [-18.3, 7.0, -363.0], size: 3.8, maxW: 11, style: 'white', t: 10.46, out: 11.3, tilt: -0.04, slam: true },
  { pos: [-19.6, 4.3, -395.5], size: 2.6, maxW: 9.5, style: 'white', t: 11.27, out: 12.6, burst: 11.76, stagger: 0.018 },
  { pos: [-19.3, 6.0, -393], size: 2.7, maxW: 9, style: 'navy', t: 11.84, out: 13.6, burst: 12.85, drift: true },
  { pos: [33.4, 3.1, -495], size: 2.7, maxW: 4.2, style: 'navy', t: 14.12, out: 16.7, yaw: 0.12, tilt: 0.05 },
  { pos: [36.9, 5.4, -495.6], size: 2.7, maxW: 4.2, style: 'white', t: 14.42, out: 16.7, tilt: -0.06 },
  { pos: [40.3, 2.85, -494.6], size: 2.7, maxW: 4.2, style: 'navy', t: 14.74, out: 16.7, tilt: 0.04 },
  { pos: [43.6, 5.25, -495.5], size: 2.7, maxW: 4.2, style: 'white', t: 15.08, out: 16.7, tilt: -0.05 },
  { pos: [46.8, 2.9, -495], size: 2.7, maxW: 4.2, style: 'navy', t: 15.46, out: 16.7, tilt: 0.05 },
  { pos: [49.4, 5.25, -495.4], size: 2.85, maxW: 6.0, style: 'white', t: 15.82, out: 16.7, yaw: -0.12, tilt: -0.03 },
  { pos: [86.9, 6.5, -558.6], size: 1.9, maxW: 4.6, style: 'white', t: 16.86, out: 18.0, yaw: 0.08 },
  { pos: [93.0, 5.85, -558.4], size: 1.95, maxW: 4.6, style: 'navy', t: 17.36, out: 18.0, yaw: -0.08, tilt: -0.05 },
  { pos: [40, 4.35, -626.8], size: 2.15, maxW: 9.4, style: 'navy', t: 18.14, out: 19.25, arc: 0.35 },
  { pos: [-19.3, 9.7, -712], size: 3.3, maxW: 9.5, style: 'navy', t: 19.3, out: 20.6, tilt: -0.03 },
  { pos: [-20, 13.6, -735], size: 3.1, maxW: 10, style: 'white', t: 20.1, out: 21.3, tilt: 0.04 },
  { pos: [0, 12.7, -880], size: 4.3, maxW: 19, style: 'navy', t: 21.82, out: 25.4 },
  { pos: [0, 8.2, -879.5], size: 5.8, maxW: 30, style: 'navy', t: 22.08, out: 25.4, tilt: 0.02 },
];

// ---------------------------------------------------------------- film
function createFilm({ photos, texts }) {
  const m = mats();
  const world = buildWorld(photos);
  const list = DEFAULT_TEXTS.map((d, i) => sanitize(texts && texts[i] !== undefined && texts[i] !== null ? texts[i] : d));
  const words = WORDS.map((w, i) => {
    const data = word(list[i], w.style);
    const scale = data.width > 0 ? Math.min(w.size, w.maxW / data.width) : w.size;
    return { ...w, data, scale };
  });

  const G = {
    tv: P.tvFrame(photos.utama), helmet: P.helmetMesh(), bike: P.bikeMesh(), pinwheel: P.pinwheelMesh(),
    ringPink: P.make((b) => P.ringPlatform(b, 3.7)), balloon: [P.balloonMesh(0), P.balloonMesh(1)],
    storm: P.stormMesh(), rain: [P.rainMesh(3, 190, 30, 12, 16), P.rainMesh(9, 190, 30, 12, 16)],
    heart: P.heartMesh(), orbit: [P.orbitMesh(4.1), P.orbitMesh(4.7)], crack: P.crackMesh(),
    twinL: P.twinFrame(photos.kiri, false), twinR: P.twinFrame(photos.kanan, true), tag: [P.tagMesh(m.royal), P.tagMesh(m.pink)], bow: P.bowMesh(),
    device: P.deviceFrame(photos.kamera), bracket: P.bracketMesh(2.3, m.hud), bracketP: P.bracketMesh(0.8, m.hudPink), reticle: P.reticleMesh(),
    wingL: P.wingMesh(-1), wingR: P.wingMesh(1), halo: P.haloMesh(),
    portrait: P.make((b) => b.rect(0, 0, 0, 4.0, 5.0, photos.bidadari)),
    ringI: P.make((b) => P.ringPlatform(b, 5.6, 0.2)),
    cloudFrame: P.cloudFrame(photos.awan),
    spark: P.sparkMesh(m.spark), sparkP: P.sparkMesh(m.sparkPink),
    shardPink: [1, 2, 3, 4].map((i) => P.shardMesh(40 + i, i % 2 ? m.roseD : m.pinkD)),
    shardPhoto: [photos.utama, photos.tinggi, photos.kamera, photos.awan, m.silver, m.pale].map((mat, i) => P.shardMesh(70 + i, mat)),
    hbar: P.make((b) => b.rect(0, 0, 0, 8.6, 0.16, m.scan)),
    dots: P.make((b) => { for (let i = 0; i < 9; i++) { b.disc(i * 0.28, Math.sin(i * 0.9) * 0.12, 0, 0.035, m.hud, 6); } b.disc(2.6, Math.sin(8.1) * 0.12, 0, 0.1, m.hudPink, 10); }),
    platform: P.make((b) => { b.box(0, 0, 0, 3.4, 0.22, 0.7, m.pink); b.box(0, 0.14, 0, 3.5, 0.08, 0.78, m.white); for (const s of [-1.3, 1.3]) { b.cyl(s, -2.6, 0, 0.14, 0.14, 2.5, m.royal); b.cyl(s, -1.4, 0, 0.2, 0.2, 0.22, m.white); } }),
    star: P.make((b) => { const R = M.rng(12); for (let i = 0; i < 150; i++) { const a = R() * TAU, d = 190 + R() * 20, y = 8 + R() * 110, s = 0.25 + R() * 0.5; b.disc(Math.sin(a) * d, y, Math.cos(a) * d, s, m.glow, 4); } }),
  };

  const balloons = [
    [-19, 9, -30, 0], [17, 13, -36, 1], [-30, 14, -10, 1], [13, 10, -128, 0], [-15, 14, -170, 1], [40, 13, -212, 0], [73, 11, -205, 1],
    [-9, 6, -285, 1], [-33, 10, -300, 0], [-31, 12, -385, 1], [-6, 14, -392, 0], [-38, 8, -440, 1], [-2, 16, -450, 0], [25, 12, -540, 0], [62, 15, -535, 1],
    [70, 10, -590, 0], [112, 14, -590, 1], [49, 5.5, -634, 0], [27, 13, -660, 1], [-36, 17, -735, 0], [-4, 19, -770, 1],
    [28, 13, -800, 0], [-22, 12, -905, 0], [24, 14, -915, 1], [-34, 17, -940, 1], [38, 11, -860, 0], [-31, 9, -862, 1],
  ];

  /** gambar satu kata dengan animasi per huruf */
  function drawWord(R, w, t) {
    if (t < w.t - 0.01 || t > w.out) return;
    const n = w.data.letters.length;
    const age = t - w.t;
    let [x, y, z] = w.pos;
    y += Math.sin(t * 2.4 + x) * 0.05;
    let wordS = 1 + Math.max(0, 1 - age * 2.2) * 0.06;
    if (w.slam) wordS = 1 + (1 - outCubic(prog(age, 0, 0.22))) * 0.9;
    const base = TRS(x, y, z, w.yaw || 0, 0, (w.tilt || 0) + Math.sin(t * 1.6 + z) * 0.008, w.scale * wordS);
    for (let i = 0; i < n; i++) {
      const L = w.data.letters[i];
      const a = age - i * (w.stagger || 0.045);
      if (a <= 0 || !L.mesh) continue;
      const k = outBack(a / 0.34);
      const wob = (1 - clamp(a / 0.45)) * (i % 2 ? 0.45 : -0.45) * (w.slam ? 0.25 : 1);
      let lx = L.x, ly = (1 - outCubic(a / 0.34)) * (w.slam ? 0 : -0.55), lz = 0, rz = wob, ry = 0, rx = 0;
      if (w.arc) { ly += -w.arc * 0.1 + Math.pow(lx / (w.data.width || 1), 2) * w.arc; lz -= Math.pow(lx / (w.data.width || 1), 2) * 1.2; }
      if (w.drift && !w.hold) { const d = prog(t, w.t + 0.5, w.burst); lx *= 1 + d * d * 0.55; ry += d * Math.sin(i * 2.1) * 0.5; ly += d * Math.sin(i * 1.7) * 0.12; }
      if (w.burst && t > w.burst) {
        const q = t - w.burst, dir = i - (n - 1) / 2;
        lx += dir * q * 2.6; ly += q * (1.6 - (i % 3)) * 1.7 - q * q * 1.2; lz += q * (2 + ((i * 7) % 5)) * 0.9;
        rz += q * dir * 1.6; rx += q * (i % 2 ? 2.4 : -2); ry += q * 1.5;
      }
      R.draw(L.mesh, M.mul(base, TRS(lx, ly, lz, ry, rx, rz, Math.max(0.001, k))));
    }
  }

  function sparks(R, t, t0, x, y, z, rx, ry, count, seed) {
    const r = M.rng(seed);
    for (let i = 0; i < count; i++) {
      const a = r() * TAU, px = x + Math.cos(a) * rx * (0.75 + r() * 0.45), py = y + Math.sin(a) * ry * (0.7 + r() * 0.6);
      const ph = r() * TAU, size = 0.35 + r() * 0.6;
      const k = prog(t, t0 + r() * 0.3, t0 + 0.45) * (0.55 + 0.45 * Math.sin(t * 7 + ph));
      if (k > 0.03) R.draw(i % 3 === 2 ? G.sparkP : G.spark, TRS(px, py, z + r() * 0.4, 0, 0, t * 0.6 + ph, size * k));
    }
  }

  function helmets(R, t) {
    const at = (pos, yaw, s, rz = 0) => R.draw(G.helmet, TRS(pos[0], pos[1], pos[2], yaw, 0, rz, s));
    const front = [[[-2.75, 3.6, -3.3], 0.2], [[2.95, 3.7, -3.6], -0.3]];
    const word_ = [[[-3.05, 4.9, -0.1], 0.1], [[4.75, 5.0, -0.5], -0.32]];
    if (t < 0.85) {
      front.forEach(([p, yaw], i) => {
        const k = inCubic(prog(t, 0.18, 0.85)), s = i ? 1 : -1;
        at([p[0] + s * 7.5 * k, p[1] + 2.0 * k, p[2] + 3.5 * k], yaw + s * k * 1.4, 1 + 0.02 * Math.sin(t * 6), s * k * 0.6);
      });
    } else if (t >= 1.95 && t < 4.02) {
      word_.forEach(([p, yaw], i) => {
        const k = outBack(prog(t, 1.97 + i * 0.07, 2.68 + i * 0.07), 0.9), s = i ? 1 : -1;
        const from = [p[0] + s * 13, p[1] + 3, p[2] + 5];
        const pos = mix3(from, p, k);
        pos[1] += Math.sin(t * 2.6 + i * 2) * 0.09;
        at(pos, yaw + (1 - k) * s * 2.2, 1.3, (1 - k) * s * 0.8);
      });
    } else if (t > 25.3) {
      front.forEach(([p, yaw], i) => {
        const k = outCubic(prog(t, 25.4 + i * 0.05, 26.2)), s = i ? 1 : -1;
        at(mix3([p[0] + s * 9, p[1] + 9, p[2] + 6], p, k), yaw + (1 - k) * s * 2.5, 1, (1 - k) * s);
      });
    }
  }

  function bike(R, pos, yaw, t, s = 1) {
    const bob = Math.sin(t * 17) * 0.035;
    R.draw(G.bike, TRS(pos[0], pos[1] + bob, pos[2], yaw, 0, Math.sin(t * 3.1) * 0.06, s));
  }

  function render(R, t, cam) {
    const near = (a, b) => t >= a && t <= b;

    // ---- teks & kilau (paling depan digambar dulu) ----
    for (const w of words) drawWord(R, w, t);
    words.forEach((w, i) => {
      if (t < w.t || t > Math.min(w.out, w.burst || 99)) return;
      const ww = w.data.width * w.scale;
      sparks(R, t, w.t + 0.1, w.pos[0], w.pos[1], w.pos[2] + 0.25, ww / 2 + 0.35, w.scale * 0.55, i === 22 ? 3 : 5, 300 + i);
    });

    // ---- A: pembuka ----
    if (t < 4.05 || t > 24.9) {
      helmets(R, t);
      R.draw(G.tv, TRS(0, 5.2, -6));
    }
    if (near(2.85, 4.02)) {
      const k = outBack(prog(t, 2.85, 3.3), 1.2);
      R.draw(G.ringPink, TRS(-0.35, 1.0, 0.7, t * 0.25, 0.04, 0, Math.max(0.01, k)));
    }

    // ---- B: motor & kincir ----
    if (near(3.9, 6.4)) {
      const z = -89 - (t - 4) * 32;
      const r = roadAtZ('gates', z);
      bike(R, [r.p[0] + 0.55, r.p[1] + 0.05, z], r.yaw, t, 1.05);
      for (const gz of [-111, -141]) {
        for (const s of [-1, 1]) {
          R.draw(G.pinwheel, TRS(s * 4.3, 10.7, gz + 0.45, 0, 0, t * 4 * s + gz, 0.95));
          R.draw(G.pinwheel, TRS(s * 2.1, 11.1, gz + 0.2, 0, 0, -t * 5 * s, 0.6));
        }
      }
    }

    // ---- D: badai ----
    if (near(7.6, 9.3)) {
      const sway = Math.sin(t * 1.9) * 0.25;
      R.draw(G.storm, TRS(-20 + sway, 8.7 + Math.sin(t * 2.7) * 0.1, -266.5, 0, 0, Math.sin(t * 1.3) * 0.02));
      for (let i = 0; i < 2; i++) {
        const fall = (t * 13 + i * 3) % 12;
        for (let k = 0; k < 2; k++) R.draw(G.rain[i], TRS(-20, -fall + k * 12 - 2, -261 - i * 5));
      }
    }

    // ---- E: motor malam + hati ----
    if (near(8.9, 10.2)) {
      const z = -318 - (t - 9) * 24;
      const r = roadAtZ('night', z);
      bike(R, [r.p[0] + 1.2, r.p[1], z], r.yaw, t, 1.1);
    }
    if (near(8.9, 11.3)) {
      const beat = 1 + Math.pow(Math.max(0, Math.sin(t * 7.4)), 6) * 0.07;
      const hy = 8.0 + Math.sin(t * 2) * 0.12, sway = Math.sin(t * 1.5) * 0.14;
      R.draw(G.heart, TRS(-18.5, hy, -368, sway, 0, sway * 0.25, beat));
      R.draw(G.orbit[0], TRS(-18.5, hy, -368, t * 0.9, 0.35, t * 0.3));
      R.draw(G.orbit[1], TRS(-18.5, hy, -368, -t * 0.7 + 1, -0.3, -t * 0.4));
      if (t > 10.8) {
        const k = prog(t, 10.82, 11.06);
        R.draw(G.crack, TRS(-18.5, hy, -366.6, sway, 0, 0, lerp(0.35, 1.05, outCubic(k))));
      }
    }

    // ---- F: pecahan & motor ----
    if (near(11.0, 13.6)) {
      const z = -426 + (t - 11.3) * 20;
      const r = roadAtZ('night', Math.min(z, -386));
      bike(R, [r.p[0] - 0.8, r.p[1], Math.min(z, -386)], r.yaw + Math.PI, t, 1.15);
    }
    if (near(11.28, 12.4)) {
      const q = t - 11.28, rnd = M.rng(13);
      for (let i = 0; i < 16; i++) {
        const sx = (rnd() - 0.5) * 12, sy = 7 + rnd() * 5, sz = -392 + rnd() * 9;
        const y = sy - q * q * 9 - q * (1 + rnd() * 4);
        R.draw(G.shardPink[i % 4], TRS(sx + (rnd() - 0.5) * q * 7, y, sz + q * 5, q * 5 + i, q * 3 + i, i, 0.6 + rnd() * 0.8));
      }
    }
    if (near(11.62, 13.5)) {
      const q = t - 11.62, rnd = M.rng(21);
      for (let i = 0; i < 52; i++) {
        const a = rnd() * TAU, el = rnd() * 2 - 0.7, sp = 6 + rnd() * 15;
        const k = (1 - Math.exp(-q * 1.7)) / 1.7;
        const px = -19.4 + Math.cos(a) * (3 + rnd() * 3) + Math.cos(a) * sp * k;
        const py = 5.2 + Math.sin(a) * (1.8 + rnd() * 2) + el * sp * 0.4 * k - q * q * 0.5 + Math.sin(q * 2 + i) * 0.15;
        const pz = -397 + (rnd() - 0.55) * 14 + Math.sin(a * 3) * sp * 0.45 * k + q * 1.2;
        const size = (0.4 + rnd() * 0.85) * clamp(q * 8) * (1 - prog(t, 13.1, 13.5));
        R.draw(G.shardPhoto[i % G.shardPhoto.length], TRS(px, Math.max(0.6, py), pz, q * (rnd() * 3 - 1.5) + i, q * (rnd() * 3 - 1.5) + i * 0.7, i, size));
      }
    }

    // ---- G: bingkai kembar ----
    if (near(13.3, 16.8)) {
      const c = camera(Math.min(t, 16.15));
      const cx = 42 + (clamp(c.target[0], 36.6, 46.8) - 36.6) * 0.82;
      const assemble = prog(t, 14.0, 14.55);
      if (assemble > 0.98) {
        for (const [mesh, off, tg] of [[G.twinL, -3.45, 0], [G.twinR, 3.45, 1]]) {
          const y = 8.7 + Math.sin(t * 1.8 + tg * 2) * 0.12;
          R.draw(mesh, TRS(cx + off, y, -507, -off * 0.012, 0, Math.sin(t * 1.4 + tg) * 0.015, 1.3));
          R.draw(G.tag[tg], TRS(cx + off * 2.0, y + 1.6, -506.7, 0, 0, Math.sin(t * 3 + tg * 3) * 0.18, 1.25));
        }
      } else {
        // bingkai tersusun dari pecahan
        const rnd = M.rng(55), k = 1 - outCubic(assemble);
        for (const [mesh, off] of [[G.twinL, -3.45], [G.twinR, 3.45]]) {
          R.draw(mesh, TRS(cx + off, 8.7 + k * 6, -507, k * 2 * Math.sign(off), 0, 0, 1.3 * Math.max(0.05, outCubic(assemble))));
          for (let i = 0; i < 9; i++) R.draw(G.shardPhoto[i % 4], TRS(cx + off + (rnd() - 0.5) * 16 * k + (rnd() - 0.5) * 4, 8.7 + (rnd() - 0.5) * 14 * k + (rnd() - 0.5) * 5, -506 + rnd() * 6 * k, i + t * 3 * k, i * 2 + t * k, i, 1.2 * k));
        }
      }
      if (t > 15.72) R.draw(G.bow, TRS(cx, 12.45 + Math.sin(t * 3) * 0.08, -505.6, 0, 0, 0, 1.35 * outBack(prog(t, 15.72, 16.05))));
      words.slice(11, 17).forEach((w, i) => { if (t > w.t - 0.15) R.draw(G.platform, TRS(w.pos[0], w.pos[1] - w.scale * 0.55 * outBack(prog(t, w.t - 0.15, w.t + 0.2)), w.pos[2] - 0.45, 0, 0, i % 2 ? 0.03 : -0.03)); });
      const a = t * 0.9;
      bike(R, [40 + Math.cos(-a) * 9.6, 1.15, -499 + Math.sin(-a) * 9.6], Math.atan2(Math.sin(-a), -Math.cos(-a)), t, 0.8);
    }

    // ---- H: layar kamera + HUD ----
    if (near(16.2, 18.1)) {
      const k = outCubic(prog(t, 16.3, 17.0));
      const yaw = (1 - k) * 0.75 + Math.sin(t * 1.4) * 0.035;
      const base = TRS(90, 6.2 + Math.sin(t * 2.1) * 0.08, -560, yaw, 0, (1 - k) * -0.1);
      const d = (mesh, x, y, z, rz = 0, s = 1) => R.draw(mesh, M.mul(base, TRS(x, y, z, 0, 0, rz, s)));
      const fx = 0.7 + Math.sin(t * 2.3) * 0.12, fy = 0.85 + Math.sin(t * 3.1) * 0.08;
      if (t > 16.7) {
        d(G.bracket, fx, fy, 0.25, 0, lerp(1.7, 1, outCubic(prog(t, 16.7, 17.05))));
        d(G.bracketP, fx - 0.55, fy + 0.2, 0.28, 0, 1 + Math.sin(t * 9) * 0.05);
        d(G.bracketP, fx + 0.55, fy + 0.2, 0.28, 0, 1 + Math.sin(t * 9 + 2) * 0.05);
        d(G.reticle, -1.75, -1.35, 0.3, t * 1.8, outBack(prog(t, 16.8, 17.15)));
        d(G.dots, -1.0, -1.35, 0.3);
        d(G.hbar, 0, ((t * 4.2) % 6.2) - 3.1, 0.15);
      }
      R.draw(G.device, base);
    }

    // ---- I: sayap ----
    if (near(17.6, 19.4)) {
      const k = outBack(prog(t, 17.82, 18.4), 1.3);
      const flap = Math.sin(t * 4.4) * 0.12 + (1 - k) * 0.9;
      const y = 7.95 + Math.sin(t * 2.2) * 0.14;
      R.draw(G.portrait, TRS(40, y, -629.6, Math.sin(t * 1.3) * 0.05, 0, 0, Math.max(0.05, k)));
      R.draw(G.wingL, TRS(39.6, y - 0.2, -630.2, flap, 0, flap * 0.5, 1.25 * Math.max(0.05, k)));
      R.draw(G.wingR, TRS(40.4, y - 0.2, -630.2, -flap, 0, -flap * 0.5, 1.25 * Math.max(0.05, k)));
      R.draw(G.halo, TRS(40.25, y + 3.55 + Math.sin(t * 3) * 0.1, -629.2, 0, -1.2, 0.08, Math.max(0.05, k)));
      R.draw(G.ringI, TRS(40, 3.15, -629.5, -t * 0.3, 0.02, 0, Math.max(0.05, outCubic(prog(t, 17.9, 18.45)))));
      const z = -633 + (t - 18.1) * 12;
      bike(R, [30.4, 0.65, z], 0, t, 1.1);
    }

    // ---- K: bingkai awan ----
    if (near(19.0, 25.2)) R.draw(G.cloudFrame, TRS(-9.5, 5.8 + Math.sin(t * 2) * 0.12, -866, 0.05 + Math.sin(t * 1.2) * 0.05, 0, Math.sin(t * 1.7) * 0.03));

    // ---- balon ----
    balloons.forEach(([x, y, z, v], i) => {
      if (Math.abs(z - cam.eye[2]) > 170) return;
      R.draw(G.balloon[v], TRS(x + Math.sin(t * 0.5 + i) * 0.6, y + Math.sin(t * 1.3 + i * 1.7) * 0.5, z, Math.sin(t * 0.7 + i) * 0.4));
    });

    // ---- dunia statis (dari yang terdekat) ----
    const f = M.norm(M.sub(cam.target, cam.eye));
    const depthOf = (mesh) => (mesh.center[0] - cam.eye[0]) * f[0] + (mesh.center[2] - cam.eye[2]) * f[2];
    for (const mesh of world.roads) R.draw(mesh, null, 0);
    const sorted = world.chunks.filter((c) => depthOf(c) + c.radius > 0 && depthOf(c) - c.radius < 360).sort((a, b) => depthOf(a) - depthOf(b));
    for (const mesh of sorted) R.draw(mesh);
    const follow = TRS(cam.eye[0], 0, cam.eye[2]);
    for (const mesh of world.backdrop) R.draw(mesh, follow);
    if (nightAt(t) > 0.5) R.draw(G.star, follow);
  }

  return { render, words: list };
}

return { createFilm, camera, nightAt, flashAt, DURATION };
})(modMath, modText3d, modAssets, modProps, modWorld);

const modRender = ((rasterMod, postMod, materialMod, filmMod, photosMod) => {
const { Renderer, Camera } = rasterMod;
const { finishScene, Downsampler, motionBlur, flash } = postMod;
const { pack } = materialMod;
const { createFilm, camera, nightAt, flashAt, DURATION } = filmMod;
const { loadPhotos } = photosMod;
// Merender satu frame: scene -> garis tinta/kabut/malam -> downsample -> motion blur -> kilatan.

const QUALITY = {
  cepat: { w: 640, h: 480, ss: 1.25, fps: 24, crf: 25 },
  normal: { w: 960, h: 720, ss: 1.5, fps: 30, crf: 25 },
  hd: { w: 1440, h: 1080, ss: 1.5, fps: 30, crf: 24 },
};

const mix = (a, b, t) => a + (b - a) * t;

function createRenderer({ photos, texts, quality = 'normal', photoCache } = {}) {
  const q = QUALITY[quality] || QUALITY.normal;
  const { w, h, fps } = q;
  const sw = Math.round(w * q.ss), sh = Math.round(h * q.ss);
  const film = createFilm({ photos: photoCache || loadPhotos(photos), texts });
  const R = new Renderer(sw, sh);
  const ds = new Downsampler(sw, sh, w, h);
  const small = new Uint32Array(w * h);
  const thick = Math.max(1, Math.round(sw / 720));

  function frame(t, out) {
    const night = nightAt(t);
    const cam = camera(t);
    const sky = (v) => {
      const k = Math.min(1, v * 1.4);
      return pack(mix(mix(205, 236, k), mix(20, 50, k), night), mix(mix(228, 245, k), mix(27, 66, k), night), mix(mix(247, 252, k), mix(64, 116, k), night));
    };
    R.begin(cam, sky);
    film.render(R, t, cam);
    R.flush();
    finishScene(R, { night, thick, fogColor: [mix(218, 40, night), mix(234, 52, night), mix(249, 100, night)].map(Math.round) });
    ds.run(R.color, small);
    const before = camera(t >= 1 / fps ? t - 1 / fps : t);
    const jump = Math.hypot(cam.eye[0] - before.eye[0], cam.eye[1] - before.eye[1], cam.eye[2] - before.eye[2]);
    if (jump < 24) motionBlur(small, out, w, h, R.depth, sw, sh, R.cam, new Camera(before, sw, sh), 0.45);
    else out.set(small);
    const fl = flashAt(t);
    if (fl) flash(out, w, h, fl.rgb, fl.a, t, fl.facets);
    return out;
  }

  return { frame, w, h, fps, crf: q.crf, duration: DURATION };
}

return { createRenderer, QUALITY, DURATION };
})(modRaster, modPost, modMaterial, modFilm, modPhotos);

// =========================================================================
//  GITHUB ASSET LOADER & SINGLE-PROCESS STREAMING RENDERER
// =========================================================================
let assetsReady = false;

async function ensureAssets() {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const fontFile = path.join(CACHE_DIR, 'font.json');
  const audioFile = path.join(CACHE_DIR, 'audio.mp3');

  if (!fs.existsSync(fontFile) || fs.statSync(fontFile).size < 1000) {
    const buf = await fetchBuffer(ASSET_BASE + '/font.json', { maxBytes: 10 * 1024 * 1024, checkSsrf: false });
    const parsed = JSON.parse(buf.toString('utf8'));
    if (!parsed || !parsed.A) throw new Error('font.json dari GitHub tidak valid');
    fs.writeFileSync(fontFile, buf);
  }
  if (!assetsReady || !fontData.A) {
    const parsed = JSON.parse(fs.readFileSync(fontFile, 'utf8'));
    for (const k of Object.keys(fontData)) delete fontData[k];
    Object.assign(fontData, parsed);
    modText3d.clearCache();
  }

  if (!fs.existsSync(audioFile) || fs.statSync(audioFile).size < 10000) {
    const buf = await fetchBuffer(ASSET_BASE + '/audio.mp3', { maxBytes: 25 * 1024 * 1024, checkSsrf: false });
    fs.writeFileSync(audioFile, buf);
  }

  assetsReady = true;
  return { fontFile, audioFile };
}

async function renderLove3D(opts) {
  const quality = opts.quality || 'cepat';
  const output = opts.output;
  const audioFile = opts.audioFile;
  const audioStart = Number(opts.audioStart) || 0;
  const duration = modRender.DURATION;

  const r = modRender.createRenderer({
    photos: opts.photos || [],
    texts: opts.texts || null,
    quality
  });

  const args = [
    '-y', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', r.w + 'x' + r.h, '-r', String(r.fps), '-i', 'pipe:0'
  ];
  if (audioFile && fs.existsSync(audioFile)) {
    if (audioStart > 0) args.push('-ss', String(audioStart));
    args.push('-i', audioFile);
  } else {
    args.push('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo');
  }

  const fadeOut = (duration - 1.2).toFixed(2);
  args.push(
    '-map', '0:v', '-map', '1:a:0?',
    '-af', 'apad,afade=t=in:st=0:d=0.3,afade=t=out:st=' + fadeOut + ':d=1.2',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(r.crf), '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '128k',
    '-t', String(duration),
    '-movflags', '+faststart',
    output
  );

  const ff = spawn(process.env.FFMPEG_PATH || 'ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] });
  let errLog = '';
  ff.stderr.on('data', (d) => { errLog = (errLog + d).slice(-2000); });
  ff.stdin.on('error', () => {});

  const done = new Promise((resolve, reject) => {
    ff.on('error', (e) => reject(new Error('ffmpeg tidak bisa dijalankan: ' + e.message)));
    ff.on('close', (code) => code === 0 ? resolve() : reject(new Error('ffmpeg gagal (' + code + '): ' + errLog)));
  });
  done.catch(() => {});

  const outBuf = new Uint32Array(r.w * r.h);
  const frameView = Buffer.from(outBuf.buffer, outBuf.byteOffset, outBuf.byteLength);
  const totalFrames = Math.ceil(duration * r.fps);
  for (let f = 0; f < totalFrames; f++) {
    if (ff.exitCode !== null || ff.stdin.destroyed) break;
    r.frame(f / r.fps, outBuf);
    if (!ff.stdin.write(Buffer.from(frameView))) {
      await Promise.race([once(ff.stdin, 'drain'), done]);
    }
    if (f % 2 === 0) await new Promise((res) => setImmediate(res));
  }
  ff.stdin.end();
  await done;
  return output;
}

// =========================================================================
//  NAHIDA AI PLUGIN HANDLER
// =========================================================================
let sedangRender = false;

function parseArgs(raw) {
  let text = String(raw || '').trim();
  let customTexts = null;

  const teksMatch = text.match(/--teks\s+([\s\S]+)$/i);
  if (teksMatch) {
    const rawList = teksMatch[1].split(';').map((s) => s.trim()).filter((s) => s.length > 0);
    if (rawList.length > 0) {
      customTexts = DEFAULT_TEXTS.map((d, i) => (i < rawList.length ? rawList[i] : d));
    }
    text = text.slice(0, teksMatch.index).trim();
  }

  let quality = 'cepat';
  const tokens = text.split(/[|\s]+/).map((s) => s.trim()).filter(Boolean);
  const urls = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const low = tok.toLowerCase();
    if (low === 'cepat' || low === 'normal' || low === 'hd') {
      quality = low;
    } else if (/^https?:\/\//i.test(tok)) {
      urls.push(tok);
    }
  }
  return { quality, urls: urls.slice(0, 8), customTexts };
}

async function handler(m, ctx) {
  const safeCtx = ctx || {};
  const sock = safeCtx.sock || safeCtx.conn || global.mainSock;
  const rawText = typeof safeCtx.text === 'string'
    ? safeCtx.text
    : String((m && m.text) || '').replace(/^\S+\s*/, '');
  const trimmed = rawText.trim();

  if (/^clear$/i.test(trimmed)) {
    fs.rmSync(CACHE_DIR, { recursive: true, force: true });
    assetsReady = false;
    for (const k of Object.keys(fontData)) delete fontData[k];
    modText3d.clearCache();
    await react(sock, m, '✅');
    return reply(sock, m, nahidaText('Cache font dan audio love3d sudah dibersihkan.', null, 'LOVE 3D'));
  }

  const parsed = parseArgs(trimmed);
  let repliedImg = null;
  try {
    repliedImg = await extractImageBuffer(m);
  } catch (_e) {}

  if (!parsed.urls.length && !repliedImg) {
    return reply(sock, m, nahidaText(
      'kirim 1 sampai 8 url foto dipisah |, atau reply/kirim foto langsung dengan caption .love3d.',
      [
        ['format', '.love3d url1|url2|...|url8'],
        ['kualitas', '.love3d cepat|url1|... (default: cepat, opsi: cepat / normal / hd)'],
        ['slot 1-4', '1: tv, 2: bingkai bukit, 3: layar kamera, 4: stiker sayap'],
        ['slot 5-8', '5: kembar kiri, 6: kembar kanan, 7: awan, 8: billboard'],
        ['kurang dari 8', 'foto otomatis diisi dan diulang ke semua slot'],
        ['lirik', 'otomatis Penjaga Hati, custom via --teks kata1;kata2;...'],
        ['audio', 'otomatis dari github, atau reply audio/video untuk lagu custom'],
        ['reset', '.love3d clear']
      ],
      'LOVE 3D'
    ));
  }

  if (sedangRender) {
    return reply(sock, m, nahidaText('Masih ada render love3d yang berjalan, tunggu sebentar ya.', null, 'LOVE 3D'));
  }

  sedangRender = true;
  await react(sock, m, '⏳');
  let folder = null;
  try {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), 'love3d-'));
    const assets = await ensureAssets();

    const photoFiles = [];
    if (parsed.urls.length > 0) {
      for (let i = 0; i < parsed.urls.length; i++) {
        const buf = await fetchBuffer(parsed.urls[i], { maxBytes: 15 * 1024 * 1024, checkSsrf: true });
        const fpath = path.join(folder, 'photo_' + i + '.img');
        fs.writeFileSync(fpath, buf);
        modPhotos.checkPhoto(fpath);
        photoFiles.push(fpath);
      }
    } else if (repliedImg) {
      const fpath = path.join(folder, 'photo_0.img');
      fs.writeFileSync(fpath, repliedImg);
      modPhotos.checkPhoto(fpath);
      photoFiles.push(fpath);
    }

    let audioFile = assets.audioFile;
    try {
      const customAudio = await extractQuotedAudio(m);
      if (customAudio && customAudio.length > 0) {
        audioFile = path.join(folder, 'custom_audio.bin');
        fs.writeFileSync(audioFile, customAudio);
      }
    } catch (_e) {}

    const output = path.join(folder, 'love3d.mp4');
    await renderLove3D({
      photos: photoFiles,
      texts: parsed.customTexts,
      audioFile,
      audioStart: 0,
      quality: parsed.quality,
      output
    });

    await sock.sendMessage(m.chat, {
      video: fs.readFileSync(output),
      mimetype: 'video/mp4',
      caption: nahidaText(
        'Video Love 3D Penjaga Hati sudah selesai dibuat.',
        [
          ['foto', photoFiles.length + ' foto (8 slot)'],
          ['kualitas', parsed.quality]
        ],
        'LOVE 3D'
      )
    }, { quoted: resolveQuoted(m) });
    await react(sock, m, '✅');
  } catch (e) {
    await react(sock, m, '❌');
    await reply(sock, m, nahidaText('Render gagal: ' + (e && e.message ? e.message : String(e)), null, 'LOVE 3D'));
  } finally {
    sedangRender = false;
    if (folder) fs.rmSync(folder, { recursive: true, force: true });
  }
}

handler.help = ['love3d url1|url2|...|url8'];
handler.tags = ['maker'];
handler.command = ['love3d', 'v3d', 'story3d'];
handler.description = 'Video 3D comic-style Penjaga Hati (8 slot foto + lirik 3D + audio)';
handler.cooldown = 20;
handler.limit = true;

export default handler;
