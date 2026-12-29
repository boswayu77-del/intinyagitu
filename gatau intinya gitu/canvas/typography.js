// .typography url1|url2|... [--teks a;b] [--wm nama] [--logo A;B;C]
// Butuh: npm i @napi-rs/canvas  +  ffmpeg
import fs from 'fs'
import os from 'os'
import path from 'path'
import net from 'net'
import dns from 'dns'
import http from 'http'
import https from 'https'
import crypto from 'crypto'
import { spawn } from 'child_process'
import { once } from 'events'
import canvasPkg from '@napi-rs/canvas'

const { createCanvas, GlobalFonts, loadImage } = canvasPkg

/* ==================== SETTING ==================== */
const CONFIG = {
  assetUrl: 'https://raw.githubusercontent.com/boswayu77-del/intinyagitu/main/gatau%20intinya%20gitu/assets',

  teks: [
    'That', 'girl', 'Is the gun', 'to my holster',
    "She's runnin'", 'through', 'my mind', 'all day',
    'Shawty', 'Melody', 'In my', 'NA', 'Everyday', 'Stuck On Replay',
  ],
  watermark: 'NAHIDA AI',
  logo: ['NAHIDA', 'TYPOGRAPHY', 'EDIT'],

  width: 768,
  height: 576,
  fps: 30,
  crf: 20,
  preset: 'veryfast',
  motionBlur: true, // false = render lebih cepat
}

/* ==================== ENGINE ==================== */
const E = (() => {
const W = 768;
const H = 576;

/* ---------- matematika & keyframe ---------- */
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rad = (d) => (d * Math.PI) / 180;
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeOutBack = (t) => {
  t = clamp(t);
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

function kf(keys) {
  const n = keys.length;
  const dim = keys[0].length - 1;
  const tang = [];
  for (let d = 1; d <= dim; d++) {
    const m = new Array(n).fill(0);
    const slope = [];
    for (let i = 0; i < n - 1; i++) slope[i] = (keys[i + 1][d] - keys[i][d]) / (keys[i + 1][0] - keys[i][0]);
    for (let i = 0; i < n; i++) {
      if (i === 0) m[i] = slope[0] || 0;
      else if (i === n - 1) m[i] = slope[n - 2] || 0;
      else if (slope[i - 1] * slope[i] <= 0) m[i] = 0;
      else m[i] = (2 * slope[i - 1] * slope[i]) / (slope[i - 1] + slope[i]);
    }
    tang[d] = m;
  }
  return (f) => {
    if (f <= keys[0][0]) return keys[0].slice(1);
    if (f >= keys[n - 1][0]) return keys[n - 1].slice(1);
    let i = 0;
    while (f > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0];
    const t = (f - keys[i][0]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    const out = [];
    for (let d = 1; d <= dim; d++) {
      out.push(
        (2 * t3 - 3 * t2 + 1) * keys[i][d] +
          (t3 - 2 * t2 + t) * h * tang[d][i] +
          (-2 * t3 + 3 * t2) * keys[i + 1][d] +
          (t3 - t2) * h * tang[d][i + 1],
      );
    }
    return out;
  };
}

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

/* ---------- canvas helper ---------- */
function makeCanvas(w = W, h = H) {
  const c = createCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  return [c, x];
}

const scratch = makeCanvas();
const settings = { motionBlur: true };

function applyState(ctx, s) {
  ctx.translate(s.x, s.y);
  if (s.r) ctx.rotate(rad(s.r));
  const k = s.s === undefined ? 1 : s.s;
  ctx.scale(k * (s.sx === undefined ? 1 : s.sx), k * (s.sy === undefined ? 1 : s.sy));
}

function corners(s, w, h) {
  const k = s.s === undefined ? 1 : s.s;
  const hw = (w / 2) * k * (s.sx === undefined ? 1 : s.sx);
  const hh = (h / 2) * k * (s.sy === undefined ? 1 : s.sy);
  const c = Math.cos(rad(s.r || 0));
  const n = Math.sin(rad(s.r || 0));
  return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => [s.x + x * c - y * n, s.y + x * n + y * c]);
}

function mb(ctx, f, state, w, h, paint, shutter = 0.3) {
  const cur = state(f);
  const alpha = cur.a === undefined ? 1 : cur.a;
  if (alpha <= 0.003 || cur.s === 0) return;
  let samples = 1;
  if (settings.motionBlur) {
    const a = corners(state(f - shutter / 2), w, h);
    const b = corners(state(f + shutter / 2), w, h);
    let d = 0;
    for (let i = 0; i < 4; i++) d = Math.max(d, Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]));
    if (d > 2.5) samples = clamp(Math.ceil(d / 2.5), 2, 16);
  }
  const box = corners(cur, w, h);
  const xs = box.map((p) => p[0]);
  const ys = box.map((p) => p[1]);
  if (samples === 1) {
    if (Math.max(...xs) < -80 || Math.min(...xs) > W + 80 || Math.max(...ys) < -80 || Math.min(...ys) > H + 80) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    applyState(ctx, cur);
    paint(ctx);
    ctx.restore();
    return;
  }
  const [sc, sx] = scratch;
  sx.clearRect(0, 0, W, H);
  sx.save();
  sx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < samples; i++) {
    const s = state(f - shutter / 2 + (shutter * (i + 0.5)) / samples);
    sx.save();
    sx.globalAlpha = 1 / samples;
    applyState(sx, s);
    paint(sx);
    sx.restore();
  }
  sx.restore();
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.drawImage(sc, 0, 0);
  ctx.restore();
}

/* ---------- bentuk dasar ---------- */
function roundRect(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r, color) {
  if (r <= 0.2) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function glow(ctx, x, y, r, rgb, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.55, `rgba(${rgb},${a * 0.55})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/* ---------- teks ---------- */
const measureCtx = makeCanvas(4, 4)[1];
function fontOf(size, family = 'TypoMain') {
  return `${size}px ${family}`;
}
function measure(text, size, track = 0, family = 'TypoMain') {
  measureCtx.font = fontOf(size, family);
  measureCtx.letterSpacing = `${(track * size).toFixed(2)}px`;
  const w = measureCtx.measureText(text).width;
  measureCtx.letterSpacing = '0px';
  return w - track * size;
}
function fit(text, size, maxW, track = 0) {
  const w = measure(text, size, track);
  return w > maxW ? (size * maxW) / w : size;
}
function textPaint(text, size, color, track = 0) {
  const w = measure(text, size, track);
  return {
    w,
    h: size * 1.25,
    paint(ctx) {
      ctx.font = fontOf(size);
      ctx.letterSpacing = `${(track * size).toFixed(2)}px`;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillStyle = color;
      ctx.fillText(text, -w / 2, size * 0.34);
      ctx.letterSpacing = '0px';
    },
  };
}

const glyphCache = new Map();
const clearCache = () => glyphCache.clear();
function glyph(ch, { size = 120, fill = '#fff', stroke = null, strokeW = 0, shadow = null, sdx = 0, sdy = 0 } = {}) {
  const key = [ch, size, fill, stroke, strokeW, shadow, sdx, sdy].join('|');
  let g = glyphCache.get(key);
  if (g) return g;
  const adv = measure(ch, size);
  const pad = size * 0.25;
  const [c, x] = makeCanvas(adv + pad * 2, size * 1.5);
  x.font = fontOf(size);
  x.textBaseline = 'alphabetic';
  x.lineJoin = 'round';
  const bx = pad;
  const by = c.height / 2 + size * 0.34;
  if (shadow) {
    x.fillStyle = shadow;
    x.fillText(ch, bx + sdx, by + sdy);
  }
  if (stroke) {
    x.strokeStyle = stroke;
    x.lineWidth = strokeW * 2;
    x.strokeText(ch, bx, by);
  }
  x.fillStyle = fill;
  x.fillText(ch, bx, by);
  g = { c, adv, size };
  glyphCache.set(key, g);
  return g;
}
function drawGlyph(ctx, g, size) {
  const k = size / g.size;
  ctx.drawImage(g.c, (-g.c.width * k) / 2, (-g.c.height * k) / 2, g.c.width * k, g.c.height * k);
}
function layout(text, size, track = 0) {
  const chars = Array.from(text);
  const adv = chars.map((c) => measure(c, size));
  const total = adv.reduce((a, b) => a + b, 0) + track * size * Math.max(0, chars.length - 1);
  let x = -total / 2;
  return {
    total,
    items: chars.map((ch, i) => {
      const cx = x + adv[i] / 2;
      x += adv[i] + track * size;
      return { ch, x: cx, w: adv[i] };
    }),
  };
}

return {
  W, H, settings, clamp, lerp, rad, easeOut, easeOutBack, kf, rng,
  makeCanvas, clearCache, mb, roundRect, circle, glow, measure, fit, textPaint, glyph, drawGlyph, layout, fontOf,
};
})()

/* ==================== SPRITE ==================== */
const S = (() => {
const { makeCanvas, roundRect, circle } = E;

function squareCrop(img) {
  const s = Math.min(img.width, img.height);
  return { sx: (img.width - s) / 2, sy: (img.height - s) * 0.35, s };
}

function polaroid(img, W0 = 640) {
  const H0 = W0 * 1.22;
  const pad = W0 * 0.1;
  const [c, x] = makeCanvas(W0 + pad * 2, H0 + pad * 2);
  x.save();
  x.shadowColor = 'rgba(70,20,55,0.55)';
  x.shadowBlur = W0 * 0.055;
  x.shadowOffsetX = W0 * 0.028;
  x.shadowOffsetY = W0 * 0.02;
  x.fillStyle = '#fdf4f2';
  x.fillRect(pad, pad, W0, H0);
  x.restore();
  const { sx, sy, s } = squareCrop(img);
  const win = W0 * 0.86;
  x.drawImage(img, sx, sy, s, s, pad + W0 * 0.07, pad + W0 * 0.07, win, win);
  return {
    ratio: 1.22,
    paint(ctx, w) {
      const k = w / W0;
      ctx.drawImage(c, -(W0 / 2 + pad) * k, -(H0 / 2 + pad) * k, c.width * k, c.height * k);
    },
  };
}

function card(img, S = 420) {
  const pad = S * 0.12;
  const [c, x] = makeCanvas(S + pad * 2, S + pad * 2);
  x.save();
  x.shadowColor = 'rgba(70,20,55,0.6)';
  x.shadowBlur = S * 0.07;
  x.shadowOffsetX = S * 0.03;
  x.shadowOffsetY = S * 0.025;
  x.fillStyle = '#2a1820';
  x.fillRect(pad, pad, S, S);
  x.restore();
  const { sx, sy, s } = squareCrop(img);
  const b = S * 0.008;
  x.drawImage(img, sx, sy, s, s, pad + b, pad + b, S - b * 2, S - b * 2);
  return {
    paint(ctx, w) {
      const k = w / S;
      ctx.drawImage(c, -(S / 2 + pad) * k, -(S / 2 + pad) * k, c.width * k, c.height * k);
    },
  };
}

function emoji() {
  const S = 900;
  const [c, x] = makeCanvas(S, S);
  const R = 400;
  const cx = S / 2;
  const cy = S / 2;
  let g = x.createRadialGradient(cx - 90, cy - 150, 40, cx, cy, R);
  g.addColorStop(0, '#fff27a');
  g.addColorStop(0.45, '#fdd835');
  g.addColorStop(0.82, '#f9a612');
  g.addColorStop(1, '#d97106');
  circle(x, cx, cy, R, g);
  // kilap di bagian atas
  g = x.createLinearGradient(0, cy - R, 0, cy - R * 0.45);
  g.addColorStop(0, 'rgba(255,255,255,0.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.beginPath();
  x.ellipse(cx, cy - R * 0.7, R * 0.6, R * 0.26, 0, 0, Math.PI * 2);
  x.fill();

  const heart = (hx, hy, s, rot) => {
    x.save();
    x.translate(hx, hy);
    x.rotate(rot);
    x.beginPath();
    x.moveTo(0, s * 0.95);
    x.bezierCurveTo(-s * 0.55, s * 0.55, -s * 1.25, s * 0.05, -s * 1.05, -s * 0.5);
    x.bezierCurveTo(-s * 0.85, -s * 1.0, -s * 0.2, -s * 0.95, 0, -s * 0.45);
    x.bezierCurveTo(s * 0.2, -s * 0.95, s * 0.85, -s * 1.0, s * 1.05, -s * 0.5);
    x.bezierCurveTo(s * 1.25, s * 0.05, s * 0.55, s * 0.55, 0, s * 0.95);
    const hg = x.createRadialGradient(-s * 0.35, -s * 0.4, s * 0.1, 0, 0, s * 1.3);
    hg.addColorStop(0, '#ff6a5c');
    hg.addColorStop(0.45, '#f0180f');
    hg.addColorStop(1, '#a80505');
    x.fillStyle = hg;
    x.fill();
    x.restore();
  };
  heart(cx - 180, cy - 70, 122, -0.14);
  heart(cx + 180, cy - 70, 122, 0.14);

  x.lineCap = 'round';
  x.strokeStyle = '#6b3a05';
  x.lineWidth = 30;
  x.beginPath();
  x.moveTo(cx - 265, cy - 215);
  x.quadraticCurveTo(cx - 205, cy - 285, cx - 90, cy - 265);
  x.moveTo(cx + 265, cy - 215);
  x.quadraticCurveTo(cx + 205, cy - 285, cx + 90, cy - 265);
  x.stroke();

  x.beginPath();
  x.moveTo(cx - 205, cy + 178);
  x.quadraticCurveTo(cx, cy + 200, cx + 205, cy + 178);
  x.bezierCurveTo(cx + 165, cy + 375, cx - 165, cy + 375, cx - 205, cy + 178);
  g = x.createLinearGradient(0, cy + 180, 0, cy + 330);
  g.addColorStop(0, '#4a2304');
  g.addColorStop(1, '#8a4708');
  x.fillStyle = g;
  x.fill();

  x.beginPath();
  x.moveTo(cx + 70, cy + 285);
  x.bezierCurveTo(cx + 95, cy + 245, cx + 160, cy + 240, cx + 165, cy + 300);
  x.bezierCurveTo(cx + 172, cy + 360, cx + 165, cy + 385, cx + 182, cy + 410);
  x.bezierCurveTo(cx + 198, cy + 452, cx + 135, cy + 462, cx + 133, cy + 420);
  x.bezierCurveTo(cx + 132, cy + 395, cx + 135, cy + 310, cx + 112, cy + 305);
  x.bezierCurveTo(cx + 95, cy + 340, cx + 55, cy + 330, cx + 70, cy + 285);
  g = x.createLinearGradient(0, cy + 250, 0, cy + 450);
  g.addColorStop(0, '#f2fcff');
  g.addColorStop(1, '#46c3f5');
  x.fillStyle = g;
  x.fill();

  return {
    paint(ctx, d) {
      const k = d / (R * 2);
      ctx.drawImage(c, (-S / 2) * k, (-S / 2) * k, S * k, S * k);
    },
  };
}

function note(kind) {
  const [c, x] = makeCanvas(300, 300);
  x.fillStyle = '#0b0608';
  x.strokeStyle = '#0b0608';
  x.lineCap = 'round';
  x.lineJoin = 'round';
  const head = (hx, hy, rx, ry) => {
    x.beginPath();
    x.ellipse(hx, hy, rx, ry, -0.4, 0, Math.PI * 2);
    x.fill();
  };
  if (kind === 'sixteenth') {
    head(110, 240, 46, 32);
    x.fillRect(143, 30, 12, 208);
    for (const dy of [0, 52]) {
      x.beginPath();
      x.moveTo(150, 28 + dy);
      x.bezierCurveTo(160, 75 + dy, 235, 80 + dy, 205, 160 + dy);
      x.bezierCurveTo(215, 105 + dy, 175, 95 + dy, 150, 82 + dy);
      x.closePath();
      x.fill();
    }
  } else if (kind === 'beam') {
    head(70, 245, 42, 30);
    head(210, 215, 42, 30);
    x.fillRect(99, 75, 13, 168);
    x.fillRect(239, 45, 13, 168);
    x.beginPath();
    x.moveTo(99, 70);
    x.lineTo(252, 32);
    x.lineTo(252, 84);
    x.lineTo(99, 122);
    x.closePath();
    x.fill();
  } else {
    x.lineWidth = 13;
    x.beginPath();
    x.moveTo(150, 185);
    x.bezierCurveTo(128, 180, 130, 148, 162, 148);
    x.bezierCurveTo(200, 150, 212, 215, 158, 225);
    x.bezierCurveTo(105, 232, 78, 180, 108, 138);
    x.bezierCurveTo(135, 105, 190, 80, 180, 40);
    x.bezierCurveTo(170, 5, 136, 35, 142, 85);
    x.lineTo(170, 250);
    x.bezierCurveTo(178, 290, 130, 298, 118, 272);
    x.stroke();
    circle(x, 133, 266, 17, '#0b0608');
  }
  return {
    paint(ctx, h) {
      const k = h / 260;
      ctx.drawImage(c, -150 * k, -150 * k, 300 * k, 300 * k);
    },
  };
}

function softDot(rgb = '12,6,8') {
  const [c, x] = makeCanvas(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, `rgba(${rgb},1)`);
  g.addColorStop(0.55, `rgba(${rgb},0.96)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return {
    paint(ctx, px, py, r) {
      ctx.drawImage(c, px - r * 1.25, py - r * 1.25, r * 2.5, r * 2.5);
    },
  };
}

return { polaroid, card, emoji, note, softDot, squareCrop, roundRect };
})()

/* ==================== DOWNLOAD ==================== */
const { loadPhoto, download } = (() => {
const MAX_BYTES = 15 * 1024 * 1024;
const MAX_PIXELS = 40e6;
const MAX_SIDE = 1600;
const TIMEOUT_MS = 20000;

function isPrivate(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || b === 0)) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  const v = ip.toLowerCase();
  if (v.startsWith('::ffff:') && net.isIPv4(v.slice(7))) return isPrivate(v.slice(7));
  // selain global unicast (2000::/3) dianggap privat
  return !/^[23][0-9a-f]{3}:/.test(v) || v.startsWith('2002:');
}

const blocked = () => new Error('URL mengarah ke jaringan lokal/privat, ditolak');

function safeLookup(hostname, options, cb) {
  dns.lookup(hostname, { all: true, family: options.family || 0 }, (err, list) => {
    if (err) return cb(err);
    if (!list.length || list.some((a) => isPrivate(a.address))) return cb(blocked());
    if (options.all) return cb(null, list);
    return cb(null, list[0].address, list[0].family);
  });
}

function download(url, accept = 'image/*', redirects = 0) {
  return new Promise((resolve, reject) => {
    let u;
    try {
      u = new URL(url);
    } catch {
      return reject(new Error('URL tidak valid'));
    }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return reject(new Error('URL harus http/https'));
    const host = u.hostname.replace(/^\[|\]$/g, '');
    if (net.isIP(host) && isPrivate(host)) return reject(blocked());

    const lib = u.protocol === 'https:' ? https : http;
    const req = lib.get(
      u,
      { lookup: safeLookup, headers: { 'User-Agent': 'Mozilla/5.0 (typography-bot)', Accept: accept } },
      (res) => {
        const { statusCode, headers } = res;
        if (statusCode >= 300 && statusCode < 400 && headers.location) {
          res.resume();
          clearTimeout(timer);
          if (redirects >= 5) return reject(new Error('Terlalu banyak redirect'));
          return resolve(download(new URL(headers.location, u).href, accept, redirects + 1));
        }
        if (statusCode !== 200) {
          req.destroy();
          return reject(new Error(`Gagal download (HTTP ${statusCode})`));
        }
        if (Number(headers['content-length']) > MAX_BYTES) return req.destroy(new Error('File lebih dari 15 MB'));
        const chunks = [];
        let size = 0;
        res.on('data', (c) => {
          size += c.length;
          if (size > MAX_BYTES) return req.destroy(new Error('File lebih dari 15 MB'));
          chunks.push(c);
        });
        res.on('end', () => {
          clearTimeout(timer);
          resolve(Buffer.concat(chunks));
        });
        res.on('error', reject);
      },
    );
    const timer = setTimeout(() => req.destroy(new Error('Download kelamaan (timeout)')), TIMEOUT_MS);
    req.on('error', (e) => {
      clearTimeout(timer);
      reject(e);
    });
  });
}

function sniff(b) {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.length > 10 && b.toString('ascii', 0, 4) === 'GIF8') return [b.readUInt16LE(6), b.readUInt16LE(8)];
  if (b.length > 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const kind = b.toString('ascii', 12, 16);
    if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (kind === 'VP8L') {
      const v = b.readUInt32LE(21);
      return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1];
    }
  }
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      if (m === 0x01 || (m >= 0xd0 && m <= 0xd9)) { i += 2; continue; }
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

async function loadPhoto(url) {
  const buf = await download(url);
  const dim = sniff(buf);
  if (!dim) throw new Error('Link itu bukan gambar JPG/PNG/WEBP/GIF (pakai link gambar langsung)');
  if (dim[0] * dim[1] > MAX_PIXELS) throw new Error('Resolusi foto kegedean');
  const img = await loadImage(buf);

  const k = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
  if (k === 1) return img;
  const c = createCanvas(Math.round(img.width * k), Math.round(img.height * k));
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

return { loadPhoto, download };
})()

/* ==================== TIMELINE ==================== */
const { createTimeline, TOTAL } = (() => {
const { W, H, kf, clamp, lerp, rad, easeOut, easeOutBack, mb, circle, glow, roundRect, textPaint, fit, measure, glyph, drawGlyph, layout } = E;

const TOTAL = 810;
const REPEAT_SHIFT = 327; // bagian ulangan = bagian utama digeser 10.9 detik

const C = {
  pink: '#e1cbd7', ink: '#0a0508', orange: '#f6a612', orange2: '#f3b21f',
  pill: '#3e3440', purple: '#c65ced', purpleStripe: '#a62e93',
  amber: '#eda916', cream: '#fef0ee',
};

function createTimeline({ photos, texts, watermark, logo }) {
  const [layerA, ctxA] = E.makeCanvas();
  const [layerB, ctxB] = E.makeCanvas();

  /* ---------- aset ---------- */
  const img = (slot) => photos[(slot - 1) % photos.length];
  const cache = new Map();
  const memo = (key, make) => cache.get(key) || cache.set(key, make()).get(key);
  const pol = (slot, res = 560) => memo(`p${slot}:${res}`, () => S.polaroid(img(slot), res));
  const card = (slot) => memo(`c${slot}`, () => S.card(img(slot)));
  const emo = S.emoji();
  const notes = { sixteenth: S.note('sixteenth'), clef: S.note('clef'), beam: S.note('beam') };
  const dot = S.softDot();
  const T = texts;

  const stateOf = (track, base = 100) => (f) => {
    const [x, y, w, r] = track(f);
    return { x, y, s: w / base, r };
  };
  const drawPol = (ctx, f, slot, track, res) =>
    mb(ctx, f, stateOf(track), 100, 122, (c) => pol(slot, res).paint(c, 100));

  const word = (text, size, maxW, color, tr = -0.035) => {
    const s = fit(text, size, maxW, tr);
    return textPaint(text, s, color, tr);
  };
  const drawWord = (ctx, f, t, state, shutter) => mb(ctx, f, state, t.w, t.h, t.paint, shutter);

  const clipped = (ctx, x, y, w, h, fn) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    fn();
    ctx.restore();
  };

  /* ================= A : teks jatuh di background pink (0 - 3s) ================= */
  function pinkBg(ctx, f) {
    ctx.fillStyle = C.pink;
    ctx.fillRect(0, 0, W, H);
    glow(ctx, 700 + 60 * Math.sin(f / 19), 580 + 40 * Math.cos(f / 15), 390, '253,245,251', 0.95);
    glow(ctx, 30 + 60 * Math.sin(f / 27 + 2), 520 + 50 * Math.cos(f / 23), 340, '252,240,249', 0.8);
    glow(ctx, 420 + 230 * Math.sin(f / 37 + 1), 40 + 50 * Math.sin(f / 17), 300, '250,238,247', 0.5);
  }

  const w1 = word(T[0], 42, 200, C.orange);
  const w2 = word(T[1], 38, 170, C.ink);
  const w3 = word(T[2], 47, 240, C.ink);
  const w4 = word(T[3], 48, 275, C.orange2);
  const kW1 = kf([
    [16, 384, 325, 0, -85], [17, 384, 320, 0.12, -80], [18, 384, 279, 0.22, -68], [19, 384, 262, 0.45, -45],
    [20, 384, 267, 0.7, -18], [21, 384, 279, 0.9, 5], [22, 382, 286, 1, 16], [23, 384, 290, 1, 20],
    [24, 379, 293, 1, 22], [25, 370, 301, 1, 22], [26, 355, 305, 1, 16], [27, 349, 298, 1, 8],
    [28, 348, 277, 1, 2], [29, 348, 255, 1, 0], [30, 345, 250, 1, -4], [33, 336, 283, 1, -8],
    [36, 338, 286, 1, -7], [39, 336, 300, 1, -3], [42, 336, 310, 1, 0], [44, 336, 317, 1, 1], [46, 336, 368, 1, 2],
  ]);
  const kW2 = kf([
    [23, 430, 110, 0], [24, 431, 140, 0], [25, 432, 216, -4], [26, 434, 288, -4], [27, 434, 307, 6], [28, 434, 281, 12],
    [29, 437, 252, 0], [30, 439, 243, -10], [33, 439, 303, 9], [36, 439, 295, -5], [39, 439, 274, -10],
    [42, 437, 269, -8], [44, 468, 281, -6], [46, 504, 305, -4], [48, 492, 300, -2], [50, 492, 290, 0],
    [53, 498, 284, 0], [56, 502, 281, 0], [57, 502, 346, 0], [59, 504, 390, 0],
  ]);
  const kW3 = kf([
    [43, 326, 150], [44, 326, 202], [45, 324, 207], [46, 302, 223], [47, 302, 247], [48, 302, 278], [49, 302, 302],
    [50, 302, 320], [51, 302, 322], [52, 302, 317], [54, 302, 295], [56, 302, 278], [57, 287, 274], [58, 276, 274],
    [59, 266, 278], [61, 254, 288], [63, 247, 293], [66, 240, 293], [69, 235, 293], [72, 233, 300], [75, 233, 312],
    [78, 233, 324], [81, 233, 348], [84, 233, 362], [85, 233, 357], [86, 233, 343], [87, 233, 319], [88, 233, 290],
    [89, 233, 259], [90, 232, 235],
  ]);
  const kW3r = kf([[44, 4], [47, 2], [51, -2], [56, 0]]);
  const kW3a = kf([[83, 1], [84, 0.8], [85, 0.55], [86, 0.4], [87, 0.32], [89, 0.2], [91, 0]]);
  const kW4 = kf([
    [59, 488, 160], [60, 488, 192], [61, 518, 221], [62, 518, 270], [63, 518, 319], [66, 518, 302], [69, 518, 292],
    [72, 518, 307], [75, 518, 319], [78, 518, 331], [81, 518, 355], [84, 518, 368], [85, 518, 362], [87, 518, 330],
    [89, 518, 280],
  ]);
  const kW4a = kf([[82, 1], [84, 0.8], [85, 0.5], [86, 0.28], [87, 0.15], [88, 0]]);

  function sceneA(ctx, f) {
    pinkBg(ctx, f);
    if (f >= 16.5 && f < 45) {
      drawWord(ctx, f, w1, (t) => {
        const [x, y, s, r] = kW1(t);
        return { x, y, s, r, a: t > 44 ? 0.4 : 1 };
      });
    }
    if (f >= 24.5 && f < 59) {
      const draw = () => drawWord(ctx, f, w2, (t) => {
        const [x, y, r] = kW2(t);
        return { x, y, r };
      });
      if (f >= 56) clipped(ctx, 0, 0, W, 368, draw);
      else draw();
    }
    if (f >= 43.5 && f < 91) {
      const draw = () => drawWord(ctx, f, w3, (t) => {
        const [x, y] = kW3(t);
        return { x, y, r: kW3r(t)[0], a: kW3a(t)[0] };
      });
      if (f < 46) clipped(ctx, 0, 204, W, H, draw);
      else draw();
    }
    if (f >= 59.5 && f < 88) {
      const draw = () => drawWord(ctx, f, w4, (t) => {
        const [x, y] = kW4(t);
        return { x, y, a: kW4a(t)[0] };
      });
      if (f < 62) clipped(ctx, 0, 190, W, H, draw);
      else draw();
    }
  }

  /* ================= B : polaroid + lingkaran + stack teks (3 - 5.8s) ================= */
  const camB = kf([
    [89, 324, 640, 0.48], [91, 324, 559, 0.48], [92, 324, 550, 0.48], [93, 324, 506, 0.48], [94, 324, 437, 0.48],
    [95, 324, 353, 0.48], [96, 322, 274, 0.48], [97, 322, 216, 0.48], [98, 322, 190, 0.49], [99, 322, 190, 0.49],
    [100, 322, 202, 0.49], [102, 322, 240, 0.49], [104, 319, 276, 0.5], [105, 319, 283, 0.505], [106, 319, 286, 0.515],
    [108, 317, 269, 0.525], [109, 317, 252, 0.53], [110, 314, 240, 0.535], [112, 312, 226, 0.545], [114, 312, 226, 0.555],
    [117, 305, 235, 0.6], [120, 300, 235, 0.64], [126, 295, 229, 0.69], [132, 293, 226, 0.74], [138, 286, 217, 0.86],
    [144, 281, 211, 0.93], [150, 275, 206, 0.98], [156, 275, 206, 1.0], [165, 272, 204, 1.02], [177, 271, 203, 1.04],
    [195, 270, 202, 1.05],
  ]);
  const world = (f, wx, wy) => {
    const [px, py, s] = camB(f);
    return { x: px + s * (wx - 275), y: py + s * (wy - 206), s };
  };
  const bigC = kf([[91, 648, 520, 0], [92, 648, 520, 35], [93, 648, 520, 62], [94, 648, 520, 81], [95, 648, 522, 98],
    [96, 648, 525, 112], [98, 648, 535, 127], [100, 649, 545, 153], [104, 649, 560, 190], [108, 649, 572, 218],
    [113, 649, 578, 243], [120, 648, 586, 260], [129, 648, 584, 281], [156, 648, 570, 288], [190, 648, 570, 292]]);
  const blackC = kf([[99, 556, -20, 0], [100, 552, -35, 8], [101, 552, -80, 31], [102, 550, -123, 45],
    [104, 550, -192, 68], [108, 558, -183, 101], [113, 562, -140, 133], [120, 558, -148, 155], [129, 556, -150, 175],
    [156, 556, -190, 180]]);
  const leftC = kf([[100, -291, 268, 0], [101, -291, 268, 14], [102, -291, 270, 30], [103, -292, 274, 62],
    [105, -295, 280, 100], [108, -298, 292, 150], [111, -301, 320, 184], [113, -303, 325, 197], [120, -314, 297, 232],
    [129, -320, 292, 250], [156, -320, 292, 250]]);
  const blob = kf([[137, -170, -150, 120], [138, -150, -120, 150], [141, -90, -60, 180], [144, -55, -30, 192],
    [150, -38, -5, 196], [156, -36, 0, 192], [177, -48, -22, 200]]);
  const bar1 = kf([[90, 211, 590, 12], [91, 211, 560, 13], [92, 211, 526, 14], [94, 211, 506, 15], [97, 209, 485, 16],
    [102, 202, 463, 17], [108, 182, 451, 20], [113, 156, 458, 22], [120, 117, 460, 25], [129, 73, 466, 28],
    [136, 12, 492, 30], [142, -60, 540, 30]]);
  const bar2 = kf([[92, 228, 600, 12], [94, 228, 570, 14], [97, 230, 542, 16], [102, 226, 521, 17], [108, 211, 514, 20],
    [113, 185, 514, 22], [120, 152, 536, 25], [129, 114, 553, 28], [136, 55, 590, 30], [142, -20, 640, 30]]);
  const polF = kf([[90, 45], [96, 30], [97, 22], [98, 12], [99, 5], [100, 0], [101, -5], [102, -9], [103, -13], [104, -18],
    [105, -22], [108, -23], [111, -22], [114, -17], [120, -12], [129, -14], [156, -14.5]]);
  const polBr = kf([[90, 30], [100, 2], [108, 8], [120, 9], [156, 13]]);
  const polBo = kf([[91, 40, 60], [100, 20, 40], [104, 40, 60], [108, 60, 80], [156, 74, 90]]);

  const dxThrough = kf([[99, -700], [101, -570], [104, -408], [105, -322], [106, -212], [107, -110], [108, -36], [109, 28],
    [110, 66], [111, 75], [113, 60], [117, -20], [120, -40], [123, -35], [126, 3], [129, 18], [132, 12], [136, 0]]);
  const dyThrough = kf([[101, 104], [102, 60], [104, -14], [105, -28], [108, 0], [110, 49], [113, 73], [120, 45], [130, 46], [156, 44]]);
  const dxMind = kf([[113, -700], [114, -600], [117, -420], [120, -240], [123, 24], [126, 65], [129, 0], [132, -45], [135, -30], [138, 0], [141, 20], [145, 0]]);
  const dxDay = kf([[126, -600], [129, -480], [132, -314], [135, 23], [138, 64], [141, 0], [144, -44], [147, -24], [150, 9], [156, 0]]);
  const pillSx = kf([[133, 0], [135, 0.08], [138, 0.5], [141, 0.75], [144, 1.12], [147, 1]]);

  const s1 = word(T[4], 43, 250, C.ink, -0.045);
  const s2 = word(T[5], 44.5, 190, C.orange, -0.045);
  const s3 = word(T[6], 49, 230, C.ink, -0.045);
  const s4 = word(T[7], 48, 165, '#f8b41e', -0.045);
  const pillW = Math.max(120, s4.w + 48);

  function sceneB(ctx, f) {
    pinkBg(ctx, f);
    const orangeDisc = (c) => {
      const g = c.createLinearGradient(0, -100, 0, 100);
      g.addColorStop(0, '#eda916');
      g.addColorStop(1, '#fdbc27');
      circle(c, 0, 0, 100, g);
    };
    const disc = (track, paint) => {
      const state = (t) => {
        const [wx, wy, r] = track(t);
        const p = world(t, wx, wy);
        return { x: p.x, y: p.y, s: (p.s * r) / 100 };
      };
      if (track(f)[2] > 0.5) mb(ctx, f, state, 200, 200, paint, 0.16);
    };
    disc(leftC, orangeDisc);
    disc(bigC, orangeDisc);
    disc(blackC, (c) => circle(c, 0, 0, 100, '#020004'));
    if (f >= 137) {
      const [bx, by, br] = blob(f);
      ctx.fillStyle = C.amber;
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const r = br * (1 + 0.035 * Math.sin(5 * a + f * 0.12) + 0.022 * Math.sin(11 * a - f * 0.2));
        ctx.lineTo(bx + r * Math.cos(a), by + r * Math.sin(a));
      }
      ctx.fill();
    }
    for (const [track, from] of [[bar1, 91.5], [bar2, 93]]) {
      if (f >= from && f < 142) {
        const bw = track(f)[2];
        mb(ctx, f, (t) => {
          const [x, top] = track(t);
          return { x, y: top + 150 };
        }, bw, 300, (c) => {
          c.fillStyle = '#120a10';
          roundRect(c, -bw / 2, -150, bw, 320, bw / 2);
          c.fill();
        });
      }
    }
    const polState = (back) => (t) => {
      const [ox, oy] = back ? polBo(t) : [0, 0];
      const p = world(t, 556 + ox, 330 + oy);
      return { x: p.x, y: p.y, s: (p.s * (back ? 135 : 174)) / 100, r: back ? polBr(t)[0] : polF(t)[0] };
    };
    mb(ctx, f, polState(true), 100, 122, (c) => pol(2).paint(c, 100), 0.16);
    mb(ctx, f, polState(false), 100, 122, (c) => pol(1).paint(c, 100), 0.16);

    drawWord(ctx, f, s1, (t) => world(t, 275, 206), 0.12);
    if (f >= 100) drawWord(ctx, f, s2, (t) => world(t, 237 + dxThrough(t)[0], 206 + dyThrough(t)[0]));
    if (f >= 114) drawWord(ctx, f, s3, (t) => world(t, 266 + dxMind(t)[0], 297));
    if (f >= 133) {
      mb(ctx, f, (t) => ({ ...world(t, 267, 364), sx: pillSx(t)[0] }), pillW, 61, (c) => {
        c.fillStyle = C.pill;
        roundRect(c, -pillW / 2, -30.5, pillW, 61, 13);
        c.fill();
      });
    }
    if (f >= 129) drawWord(ctx, f, s4, (t) => world(t, 267 + dxDay(t)[0], 364));
  }

  /* ---------- wipe pita oranye bergelombang ---------- */
  const bandTop = kf([[173, -125], [174, -80], [175, -25], [176, 35], [177, 90], [178, 190], [179, 300], [180, 405], [181, 470], [182, 512], [183, 545], [184, 570], [186, 610]]);
  const wave = (x, f, p = 0) => 8 * Math.sin(x / 95 + f * 0.45 + p) + 3 * Math.sin(x / 43 - f * 0.3);
  function bandWipe(ctx, f, top, drawNew) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-10, -20);
    ctx.lineTo(W + 10, -20);
    for (let x = W + 10; x >= -10; x -= 16) ctx.lineTo(x, top + 8 + wave(x, f));
    ctx.clip();
    drawNew();
    ctx.restore();
    const ribbon = (y0, y1, color, p0, p1) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let x = -10; x <= W + 26; x += 16) ctx.lineTo(x, top + y0 + wave(x, f, p0));
      for (let x = W + 22; x >= -10; x -= 16) ctx.lineTo(x, top + y1 + wave(x, f, p1));
      ctx.fill();
    };
    ribbon(0, 112, '#fff3ee', 0, 0.6);
    ribbon(24, 88, '#f6ad1c', 0.2, 0.4);
  }

  /* ================= C : ruang ungu + 3 polaroid + teks (6 - 7s) ================= */
  const cA = kf([[173, 445, -140, 205, 32], [177, 430, -60, 200, 30], [180, 410, 40, 195, 27], [183, 403, 103, 172, 22],
    [186, 384, 121, 165, 18], [189, 360, 137, 155, 15], [192, 343, 144, 148, 12], [195, 329, 137, 147, 8],
    [198, 326, 121, 150, 5], [201, 302, 98, 172, 2], [204, 272, 5, 245, -1], [207, 215, -150, 300, -4], [210, 150, -340, 360, -6]]);
  const cB = kf([[180, 445, 60, 150, 26], [183, 448, 112, 128, 25], [186, 475, 187, 110, 20], [189, 480, 197, 108, 18],
    [192, 485, 199, 112, 13], [195, 499, 192, 115, 10], [198, 518, 175, 125, 8], [201, 545, 146, 140, 6],
    [204, 601, 72, 172, 8], [207, 690, -25, 215, 8], [210, 790, -150, 250, 8]]);
  const cD = kf([[173, 545, 390, 150, 33], [177, 530, 390, 145, 28], [180, 515, 372, 150, 25], [183, 528, 432, 140, 20],
    [186, 542, 461, 140, 17], [189, 552, 475, 140, 15], [192, 557, 463, 142, 13], [195, 566, 456, 148, 11],
    [198, 583, 439, 155, 9], [201, 600, 432, 165, 7], [204, 642, 440, 192, 6], [207, 735, 412, 240, 5], [210, 905, 395, 300, 4]]);
  const shawtyK = kf([[179, 515, 268, 34, 22], [183, 535, 325, 40, 19], [186, 562, 372, 44, 15], [189, 575, 368, 46, 13],
    [192, 583, 360, 49, 11], [195, 583, 343, 50, 9], [198, 595, 331, 52, 7], [201, 614, 312, 56, 6], [204, 659, 288, 63, 4],
    [207, 780, 255, 78, 3], [210, 965, 230, 95, 2]]);
  const starRnd = E.rng(11);
  const stars = Array.from({ length: 140 }, (_, i) => ({
    x: starRnd() * 1000 - 110, y: starRnd() * 760 - 90, r: i % 17 === 0 ? 4 + starRnd() * 4 : 0.7 + starRnd() * 1.7, a: 0.35 + starRnd() * 0.6,
  }));
  const starZ = kf([[173, 1], [195, 1.06], [204, 1.22], [216, 1.6]]);

  const fitC = fit(T[8], 50, 210) / 50;
  function letters(ctx, f, text, { track, style, appear, step, budget = 18, dur = 5, tr = 0, rise = 16, fitK = 1 }) {
    const L = layout(text, 100, tr);
    step = Math.min(step, budget / Math.max(1, L.items.length - 1));
    L.items.forEach((it, i) => {
      if (it.ch === ' ') return;
      const start = appear + i * step;
      if (f < start) return;
      const g = glyph(it.ch, style);
      mb(ctx, f, (t) => {
        const [cx, cy, size, rot] = track(t);
        const k = (size * fitK) / 100;
        const p = clamp((t - start) / dur);
        const c = Math.cos(rad(rot));
        const n = Math.sin(rad(rot));
        const bob = 2.5 * Math.sin(i * 0.9 + t * 0.22);
        return {
          x: cx + it.x * k * c,
          y: cy + it.x * k * n + (1 - easeOut(p)) * rise + bob,
          s: Math.max(0.01, (size * fitK * (0.35 + 0.65 * easeOutBack(p))) / 100),
          r: rot,
          a: clamp(p * 2.5),
        };
      }, 90, 120, (c) => drawGlyph(c, g, 100));
    });
  }

  function sceneC(ctx, f) {
    ctx.fillStyle = C.purple;
    ctx.fillRect(0, 0, W, H);
    glow(ctx, 40 + 40 * Math.sin(f / 9), 570, 330, '245,160,255', 0.75);
    glow(ctx, 760, 530 + 40 * Math.cos(f / 11), 340, '250,170,255', 0.8);
    glow(ctx, 690, 90, 260, '225,125,250', 0.6);
    const z = starZ(f)[0];
    for (const s of stars) {
      const y = s.y - (f - 173) * (0.25 + s.r * 0.08);
      ctx.globalAlpha = s.a;
      circle(ctx, 353 + (s.x - 353) * z, 401 + (y - 401) * z, s.r * z, '#fff6ff');
    }
    ctx.globalAlpha = 1;
    drawPol(ctx, f, 4, cB);
    drawPol(ctx, f, 3, cA);
    drawPol(ctx, f, 5, cD);
    letters(ctx, f, T[8], {
      track: shawtyK, appear: 179, step: 2.8, budget: 17, fitK: fitC,
      style: { size: 130, fill: '#fff9f4', shadow: '#f39b63', sdx: 8, sdy: 7 },
    });
  }

  /* ================= D : oranye, partikel, not musik (7 - 8s) ================= */
  const partRnd = E.rng(23);
  const parts = Array.from({ length: 360 }, () => ({
    x: (partRnd() - 0.5) * 1300, y: (partRnd() - 0.5) * 1050, r: 2 + Math.pow(partRnd(), 2.4) * 7,
  }));
  const zD = kf([[196, 0.7], [216, 0.75], [225, 0.95], [237, 1.42], [252, 2.1]]);
  const n16 = kf([[196, 285, 370, 45, 0], [216, 288, 360, 55, 0], [219, 281, 336, 64, 0], [225, 276, 307, 90, 0], [228, 275, 308, 98, 0], [237, 252, 283, 118, -3], [252, 225, 250, 142, -5]]);
  const nClef = kf([[196, 322, 372, 36, 0], [216, 322, 368, 42, 0], [219, 325, 356, 52, 0], [225, 330, 345, 68, 0], [228, 335, 348, 75, 0], [237, 331, 343, 92, 0], [252, 318, 335, 114, 0]]);
  const nBeam = kf([[196, 410, 320, 45, 0], [216, 413, 310, 52, 0], [219, 420, 295, 65, 0], [225, 430, 278, 88, 0], [228, 435, 281, 95, 0], [237, 461, 252, 115, 3], [252, 492, 215, 140, 5]]);
  const melK = kf([[216, 382, 382, 20, 2], [222, 405, 374, 26, 4], [225, 420, 372, 29, 5], [228, 440, 368, 34, 5], [237, 468, 372, 43, 5], [252, 500, 380, 52, 6]]);
  const fitD = fit(T[9], 34, 170) / 34;

  function bgD(ctx, f) {
    ctx.fillStyle = C.amber;
    ctx.fillRect(0, 0, W, H);
    glow(ctx, 690 + 30 * Math.sin(f / 8), 520, 430, '255,240,110', 0.95);
    glow(ctx, 330 + 60 * Math.cos(f / 13), 640, 380, '255,200,40', 0.85);
  }
  function particlesD(ctx, f, alpha = 1) {
    const z = zD(f)[0];
    const a = (f - 216) * 0.004;
    const c = Math.cos(a);
    const n = Math.sin(a);
    ctx.globalAlpha = alpha;
    for (const p of parts) {
      const x = 345 + (p.x * c - p.y * n) * z;
      const y = 375 + (p.x * n + p.y * c) * z;
      if (x > -20 && x < W + 20 && y > -20 && y < H + 20) dot.paint(ctx, x, y, p.r * z * 0.95);
    }
    ctx.globalAlpha = 1;
  }
  function notesD(ctx, f, alpha = 1) {
    if (alpha <= 0) return;
    for (const [track, kind] of [[n16, 'sixteenth'], [nClef, 'clef'], [nBeam, 'beam']]) {
      mb(ctx, f, (t) => {
        const [x, y, h, r] = track(t);
        return { x, y, s: h / 100, r, a: alpha };
      }, 100, 100, (c) => notes[kind].paint(c, 100));
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    letters(ctx, f, T[9], {
      track: melK, appear: 218, step: 2.2, budget: 13, tr: 0.05, fitK: fitD, rise: 6,
      style: { size: 130, fill: '#ffffff', shadow: 'rgba(150,95,215,0.95)', sdx: 11, sdy: 7 },
    });
    ctx.restore();
  }
  function sceneD(ctx, f) {
    bgD(ctx, f);
    particlesD(ctx, f);
    notesD(ctx, f);
  }

  /* iris lingkaran C -> D */
  const irisCD = kf([[195, 348, 408, 0], [198, 348, 408, 4], [201, 350, 406, 6], [204, 353, 403, 12], [207, 353, 401, 23], [210, 355, 392, 50], [213, 358, 352, 128], [215, 378, 305, 420], [216, 384, 288, 720]]);
  function transCD(ctx, f) {
    sceneC(ctx, f);
    const [cx, cy, r] = irisCD(f);
    if (r <= 0.5) return;
    const k = clamp(r / 170, 0.22, 1);
    ctxB.clearRect(0, 0, W, H);
    particlesD(ctxB, f);
    notesD(ctxB, f);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    bgD(ctx, f);
    const ox = lerp(cx, 340, k);
    const oy = lerp(cy, 360, k);
    ctx.translate(ox, oy);
    ctx.scale(k, k);
    ctx.drawImage(layerB, -340, -360);
    ctx.restore();
  }

  /* ================= E : garis oranye miring + teks (8 - 8.5s) ================= */
  function bgE(ctx, f) {
    ctx.fillStyle = C.cream;
    ctx.fillRect(0, 0, W, H);
    glow(ctx, 340 + 80 * Math.sin(f / 9), 640, 320, '255,224,120', 0.55);
    ctx.save();
    ctx.translate(384, 288);
    ctx.strokeStyle = '#eeaa16';
    ctx.lineWidth = 60;
    ctx.lineJoin = 'round';
    const q = Math.SQRT1_2;
    const drift = ((f - 252) * 1.8) % 191;
    for (let k = -4; k <= 3; k++) {
      ctx.beginPath();
      for (let v = -640; v <= 640; v += 16) {
        const u = 210 + k * 191 + drift + 25 * Math.sin((v / 300) * Math.PI * 2 + f * 0.07);
        ctx.lineTo(v * q + u * q, v * q - u * q);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  const inK = kf([[239, 235, 430, 45, 12], [243, 360, 390, 76, 10], [246, 392, 347, 92, 8], [249, 390, 336, 92, 6], [252, 390, 318, 92, 5], [258, 394, 288, 95, 4], [270, 398, 262, 97, 3]]);
  const fitE = fit(T[10], 92, 420, 0.14) / 92;
  const bokeh = [
    kf([[237, 170, 420, 8], [240, 135, 432, 14], [243, 92, 478, 36], [246, 108, 490, 72], [250, -40, 575, 125]]),
    kf([[237, 60, 240, 22], [240, 36, 252, 30], [243, -8, 278, 36], [247, -90, 320, 44]]),
    kf([[237, 700, 40, 12], [241, 740, 14, 18], [245, 800, -30, 24]]),
  ];
  const textE = (ctx, f) =>
    letters(ctx, f, T[10], {
      track: inK, appear: 239, step: 2, budget: 9, tr: 0.14, fitK: fitE, rise: 40,
      style: { size: 160, fill: '#43343c' },
    });
  const eFade = kf([[237, 0], [240, 0.55], [243, 0.8], [246, 0.93], [249, 1]]);
  const dFade = kf([[237, 1], [240, 0.6], [243, 0.38], [246, 0.18], [251, 0]]);

  function sceneE(ctx, f) {
    bgE(ctx, f);
    textE(ctx, f);
  }
  function transDE(ctx, f) {
    bgD(ctx, f);
    particlesD(ctx, f);
    ctxB.clearRect(0, 0, W, H);
    bgE(ctxB, f);
    ctx.save();
    ctx.globalAlpha = eFade(f)[0];
    ctx.drawImage(layerB, 0, 0);
    ctx.restore();
    particlesD(ctx, f, dFade(f)[0] * 0.5);
    notesD(ctx, f, dFade(f)[0]);
    textE(ctx, f);
    for (const b of bokeh) {
      const [x, y, r] = b(f);
      dot.paint(ctx, x, y, r);
    }
  }

  /* ================= F : foto utama naik dari bawah (8.4 - 9s) ================= */
  const fTop = kf([[251, 578], [252, 560], [253, 500], [255, 310], [258, 154], [261, 60], [263, 8], [264, 0]]);
  const fZoom = kf([[253, 1.62], [258, 1.45], [261, 1.31], [264, 1.19], [267, 1.08], [270, 1]]);
  function fullPhoto(ctx, slot, zoom, top = 0, fy = 250) {
    const im = img(slot);
    const { sx, sy, s } = S.squareCrop(im);
    const d = 768 * zoom;
    ctx.drawImage(im, sx, sy, s, s, 384 - 384 * zoom, fy + (-96 - fy) * zoom + top, d, d);
  }
  function transEF(ctx, f) {
    sceneE(ctx, f);
    const top = fTop(f)[0];
    if (top >= H) return;
    const g = ctx.createLinearGradient(0, top - 16, 0, top);
    g.addColorStop(0, 'rgba(170,70,140,0)');
    g.addColorStop(1, 'rgba(170,70,140,0.4)');
    ctx.fillStyle = g;
    ctx.fillRect(0, top - 16, W, 16);
    clipped(ctx, 0, top, W, H - top, () => fullPhoto(ctx, 6, fZoom(f)[0], top));
  }

  /* ================= G : grid kotak + kamera zoom out (9 - 10.7s) ================= */
  function grid(ctx, { spacing, angle, width, color, dash }) {
    ctx.save();
    ctx.translate(384, 288);
    ctx.rotate(rad(angle));
    const R = 500;
    const n = Math.ceil(R / spacing) + 1;
    ctx.fillStyle = color;
    for (let i = -n; i <= n; i++) {
      const p = (i + 0.5) * spacing;
      ctx.fillRect(p - width / 2, -R, width, R * 2);
      ctx.fillRect(-R, p - width / 2, R * 2, width);
    }
    if (dash) {
      ctx.fillStyle = dash;
      const len = spacing * 0.72;
      for (let i = -n; i <= n; i++) {
        const p = (i + 0.5) * spacing;
        for (let j = -n; j <= n; j++) {
          if ((((j + i * 2) % 4) + 4) % 4 !== 0) continue;
          const q = (j + 0.5) * spacing + spacing * 0.14;
          ctx.fillRect(p - width / 2, q, width, len);
          if (i % 2 === 0) ctx.fillRect(q + spacing, p - width / 2, len, width);
        }
      }
    }
    ctx.restore();
  }
  const gSpace = kf([[270, 190], [273, 165], [276, 130], [279, 92], [285, 70], [290, 57], [297, 42], [300, 34], [306, 26], [312, 22], [330, 19]]);
  const gRnd = E.rng(5);
  const gDots = Array.from({ length: 160 }, () => ({ x: (gRnd() - 0.5) * 2400, y: (gRnd() - 0.5) * 1900, r: 3 + gRnd() * 7 }));
  const g6 = kf([[270, 384, 386, 893, 0], [273, 412, 344, 660, 4], [276, 402, 306, 446, 8], [279, 392, 300, 290, 14],
    [282, 390, 302, 228, 19], [285, 388, 316, 178, 22], [288, 388, 320, 158, 24], [291, 386, 310, 142, 26], [294, 385, 300, 126, 26],
    [297, 385, 292, 110, 27], [300, 386, 283, 90, 28], [306, 387, 274, 72, 28], [312, 388, 272, 60, 28], [330, 386, 290, 36, 28]]);
  const g7 = kf([[282, -240, 352, 200, -2], [285, -150, 350, 200, -2], [288, -20, 345, 195, -2], [291, 96, 348, 180, -1],
    [294, 127, 342, 176, -1], [297, 162, 336, 160, -1], [300, 214, 313, 132, 0], [303, 240, 312, 115, 0], [306, 252, 308, 104, 0],
    [309, 270, 312, 94, 0], [316, 290, 312, 78, 0], [330, 320, 305, 55, 0]]);
  const g8 = kf([[281, 960, 345, 200, -6], [285, 800, 350, 205, -5], [288, 672, 358, 200, -4], [291, 624, 346, 190, -3],
    [294, 569, 341, 152, -3], [297, 540, 326, 128, -2], [300, 506, 302, 90, -2], [306, 470, 305, 70, -2], [316, 450, 310, 58, -2], [330, 430, 305, 45, -2]]);
  const g9 = kf([[290, 1010, 440, 270, 15], [291, 950, 430, 260, 14], [294, 696, 384, 200, 13], [297, 662, 394, 215, 12],
    [300, 590, 362, 215, 11], [303, 576, 348, 170, 11], [306, 533, 348, 150, 11], [309, 492, 338, 130, 11], [316, 470, 335, 108, 11], [330, 440, 325, 75, 11]]);
  const g10 = kf([[292, -190, 610, 250, -13], [294, -110, 570, 240, -12], [297, 60, 528, 210, -11], [300, 132, 432, 205, -10],
    [303, 192, 432, 175, -10], [306, 228, 408, 140, -10], [309, 252, 386, 122, -10], [316, 280, 375, 103, -10], [330, 320, 350, 72, -10]]);

  function sceneG(ctx, f) {
    ctx.fillStyle = '#fef1ee';
    ctx.fillRect(0, 0, W, H);
    glow(ctx, 120 + 100 * Math.sin(f / 14), 620, 340, '255,255,255', 0.9);
    const sp = gSpace(f)[0];
    grid(ctx, { spacing: sp, angle: -55 - (f - 270) * 0.05, width: Math.max(1.3, sp * 0.078), color: '#efae1e', dash: '#140a0a' });
    glow(ctx, 710, 540, 300, '255,252,245', 0.75);
    const z = sp / 70;
    ctx.fillStyle = '#100808';
    for (const p of gDots) {
      const x = 384 + p.x * z;
      const y = 288 + p.y * z + (f - 280) * 0.4;
      if (x > -15 && x < W + 15 && y > -15 && y < H + 15) circle(ctx, x, y, Math.max(1, p.r * z), '#100808');
    }
    drawPol(ctx, f, 6, g6, 900);
    drawPol(ctx, f, 8, g8);
    drawPol(ctx, f, 7, g7);
    drawPol(ctx, f, 9, g9);
    drawPol(ctx, f, 10, g10);
  }

  /* ---------- H : emoji love ---------- */
  const emoK = kf([[312, 384, 340, 1500], [313, 384, 340, 1300], [314, 384, 340, 1000], [315, 384, 336, 720], [316, 384, 332, 565],
    [318, 384, 330, 427], [320, 384, 324, 360], [322, 384, 317, 300], [324, 384, 310, 236], [326, 384, 300, 186], [328, 384, 290, 130],
    [330, 385, 290, 100], [332, 386, 288, 66], [334, 386, 288, 24]]);
  function emojiLayer(ctx, f) {
    if (f < 312.5 || f >= 332) return;
    ctx.save();
    if (f > 327) ctx.filter = `blur(${clamp((f - 327) * 0.9, 0, 5)}px)`;
    mb(ctx, f, (t) => {
      const [x, y, d] = emoK(t);
      return { x, y, s: d / 100, a: clamp((t - 312) * 0.7) * clamp((332 - t) / 3) };
    }, 100, 100, (c) => emo.paint(c, 100), 0.12);
    ctx.restore();
  }

  /* ================= I : ungu bergelombang + LA LA + teks kuning (11 - 13.3s) ================= */
  const iTheta = kf([[318, -4], [330, -9], [345, -18], [360, -26], [380, -31], [410, -34]]);
  const iZoom = kf([[318, 1], [366, 1], [390, 1.14], [410, 1.2]]);
  function bgI(ctx, f) {
    ctx.fillStyle = C.purple;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(384, 288);
    ctx.rotate(rad(iTheta(f)[0]));
    const z = iZoom(f)[0];
    ctx.scale(z, z);
    ctx.strokeStyle = C.purpleStripe;
    ctx.lineWidth = 43;
    ctx.lineJoin = 'round';
    for (let k = -7; k <= 7; k++) {
      ctx.beginPath();
      for (let v = -540; v <= 540; v += 15) {
        ctx.lineTo(k * 94 + 46 * Math.sin(v / 60 + f * 0.085 + k * 0.12), v);
      }
      ctx.stroke();
    }
    ctx.restore();
    glow(ctx, 640 + 120 * Math.sin(f / 21), 610, 360, '255,165,255', 0.7);
    glow(ctx, 20, 120 + 200 * Math.sin(f / 26), 280, '245,140,255', 0.35);
  }
  const p11 = kf([[326, 0, 700, 235, 62], [327, 40, 640, 230, 58], [328, 90, 556, 262, 54], [330, 190, 466, 256, 46], [333, 290, 372, 228, 33],
    [336, 345, 330, 200, 25], [339, 386, 302, 196, 20], [342, 424, 296, 192, 17], [345, 444, 348, 190, 17], [348, 398, 292, 180, 17],
    [351, 378, 276, 170, 17], [354, 384, 283, 165, 17], [357, 385, 288, 152, 17], [360, 386, 290, 142, 18], [363, 386, 288, 140, 20],
    [366, 396, 280, 142, 24], [369, 390, 252, 160, 32], [372, 388, 184, 180, 46], [375, 380, 130, 195, -28], [378, 376, 72, 200, -20],
    [381, 385, 32, 210, -14], [396, 385, 8, 220, -10], [412, 385, -10, 230, -8]]);
  const na = Array.from(T[11]).slice(0, 4);
  const naL = layout(na.join(''), 100, 0.26);
  const g1 = kf([[349, 168, 437, 32, -20], [354, 202, 405, 50, -18], [357, 252, 384, 56, -17], [360, 252, 362, 60, -15], [363, 264, 360, 64, -15],
    [366, 252, 345, 68, -14], [369, 235, 300, 76, -10], [372, 200, 205, 96, 9], [375, 105, 65, 105, 27], [378, 20, -90, 110, 35]]);
  const g2 = kf([[352, 548, 278, 30, -15], [354, 560, 272, 40, -15], [357, 578, 248, 56, -12], [360, 578, 230, 62, -10], [363, 570, 222, 66, -10],
    [366, 578, 216, 71, -8], [369, 602, 211, 82, 0], [372, 618, 206, 108, 12], [375, 632, 230, 128, 25], [378, 636, 240, 132, 30],
    [381, 644, 218, 136, 32], [384, 640, 222, 140, 35], [390, 644, 208, 143, 38], [410, 652, 198, 150, 40]]);
  const g3 = kf([[358, 30, 400, 80, -25], [360, 70, 366, 92, -25], [363, 118, 322, 125, -22], [366, 118, 258, 138, -20], [369, 105, 170, 150, -18],
    [372, 80, -50, 160, -10], [376, 55, -220, 170, -6]]);
  const huge = [
    { ch: na[0] || 'L', from: 361, k: kf([[361, 500, 545, 55, 22], [363, 462, 525, 74, 25], [366, 440, 488, 95, 30], [369, 428, 432, 122, 36],
      [372, 440, 372, 230, 42], [375, 362, 335, 330, -18], [378, 340, 232, 420, -22], [381, 270, 90, 480, -50], [386, 160, -220, 520, -70]]) },
    { ch: na[1] || na[0] || 'A', from: 364, k: kf([[364, 535, 560, 55, 25], [366, 525, 545, 90, 28], [369, 545, 535, 118, 34], [372, 600, 520, 230, 45],
      [375, 480, 600, 330, 70], [378, 430, 575, 430, 90], [381, 350, 482, 500, 97], [384, 330, 452, 540, 99], [390, 312, 434, 580, 100], [410, 298, 434, 620, 100]]) },
    { ch: na[1] || na[0] || 'A', from: 375, k: kf([[375, 640, -200, 300, -55], [378, 430, -20, 420, -90], [381, 310, 110, 500, -100], [384, 292, 100, 545, -101], [390, 272, 82, 590, -101], [410, 255, 70, 640, -101]]) },
  ];
  const bigLetter = (ch) => (c) => {
    c.font = E.fontOf(100);
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#fff3f0';
    c.fillText(ch, 0, 36);
  };
  function naGroup(ctx, f, track, start) {
    if (f < start) return;
    naL.items.forEach((it, i) => {
      const s0 = start + i * 3;
      if (f < s0) return;
      mb(ctx, f, (t) => {
        const [x, y, size, rot] = track(t);
        const p = clamp((t - s0) / 5);
        const off = (it.x * size) / 100;
        return { x: x + off * Math.cos(rad(rot)), y: y + off * Math.sin(rad(rot)), r: rot, s: Math.max(0.01, (size / 100) * (0.3 + 0.7 * easeOutBack(p))), a: clamp(p * 3) };
      }, 75, 80, bigLetter(it.ch));
    });
  }
  const evK = kf([[369, 522, 470, 14, 10], [372, 505, 450, 20, 10], [375, 478, 430, 25, 10], [378, 422, 386, 31, 9], [381, 392, 345, 39, 9],
    [384, 362, 312, 46, 9], [387, 345, 292, 52, 9], [390, 342, 288, 54, 9], [396, 342, 276, 55, 8], [410, 348, 268, 57, 8]]);
  const fitI = fit(T[12], 54, 270, 0.03) / 54;

  function sceneI(ctx, f) {
    bgI(ctx, f);
    drawPol(ctx, f, 11, p11);
    if (f < 379) naGroup(ctx, f, g1, 349);
    naGroup(ctx, f, g2, 352);
    if (f < 377) naGroup(ctx, f, g3, 358);
    for (const h of huge) {
      if (f < h.from) continue;
      mb(ctx, f, (t) => {
        const [x, y, size, r] = h.k(t);
        return { x, y, r, s: size / 100 };
      }, 72, 76, bigLetter(h.ch));
    }
    letters(ctx, f, T[12], {
      track: evK, appear: 369, step: 2.2, budget: 19, tr: 0.03, fitK: fitI, rise: 10,
      style: { size: 130, fill: '#ffdb45' },
    });
  }

  /* ================= J : grid lavender + tumpukan foto + teks penutup (13.3 - 15.7s) ================= */
  const camJ = kf([[395, 1.24], [398, 1.2], [402, 1.12], [408, 1.05], [420, 1.0], [429, 0.98], [435, 0.9], [438, 0.8], [441, 0.7], [444, 0.62],
    [447, 0.58], [450, 0.56], [456, 0.55], [462, 0.56], [465, 0.62], [468, 0.72], [471, 0.95], [473, 2.1]]);
  const stacks = [
    { slot: 12, x: 215, y: 220, w: 175, r: -4, bx: 14, by: -10, br: 7 },
    { slot: 13, x: 556, y: 224, w: 155, r: -2, bx: 10, by: -6, br: 7 },
    { slot: 14, x: 232, y: 430, w: 158, r: 13, bx: -8, by: -10, br: 3 },
    { slot: 15, x: 520, y: 428, w: 172, r: 11, bx: 8, by: -6, br: -9 },
  ];
  const p16 = kf([[397, 230, 720, 200, 52], [398, 250, 700, 200, 50], [400, 270, 600, 200, 45], [402, 300, 485, 202, 40], [404, 355, 468, 204, 35],
    [406, 374, 398, 204, 30], [408, 384, 372, 204, 25], [410, 384, 348, 202, 17], [414, 384, 324, 201, 10], [420, 385, 310, 200, 5],
    [429, 385, 301, 200, 2], [436, 385, 300, 200, 0]]);
  const endK = kf([[433, 398, 352, 66], [447, 396, 358, 68], [450, 400, 352, 68], [456, 400, 352, 69], [462, 402, 357, 73], [465, 407, 368, 83],
    [468, 408, 396, 108], [471, 420, 575, 235], [473, 430, 800, 360]]);
  const spread = kf([[436, 0.6], [439, 0.42], [441, 0.3], [443, 0.21], [445, 0.15], [447, 0.1], [449, 0.07], [451, 0.045], [453, 0.022], [456, 0]]);

  const words = T[13].trim().split(/\s+/);
  const redWord = words.length >= 3 ? 1 : words.length - 1;
  const endText = words.join(' ');
  const endChars = [];
  words.forEach((w, wi) => {
    Array.from(w).forEach((ch) => endChars.push({ ch, wi }));
    if (wi < words.length - 1) endChars.push({ ch: ' ', wi });
  });
  const endL = layout(endText, 100, 0.012);
  const fitJ = Math.min(1.15, 590 / measure(endText, 68, 0.012));

  function sceneJ(ctx, f) {
    const z = camJ(f)[0];
    ctx.fillStyle = '#fef1ef';
    ctx.fillRect(0, 0, W, H);
    grid(ctx, { spacing: 63 * (0.55 + 0.45 * z), angle: -52, width: 4.2, color: '#dcc6de' });
    glow(ctx, 660 + 80 * Math.sin(f / 16), 570, 340, '255,255,255', 0.9);
    for (const st of stacks) {
      const state = (back) => (t) => {
        const k = camJ(t)[0];
        const x = st.x + (back ? st.bx : 0);
        const y = st.y + (back ? st.by : 0);
        const drift = 3 * Math.sin(t / 14 + st.slot);
        return { x: 384 + (x - 384) * k, y: 300 + (y - 300) * k + drift * k, s: (st.w * k) / 100, r: st.r + (back ? st.br : 0) };
      };
      mb(ctx, f, state(true), 100, 100, (c) => card(st.slot).paint(c, 100));
      mb(ctx, f, state(false), 100, 100, (c) => card(st.slot).paint(c, 100));
    }
    mb(ctx, f, (t) => {
      const [x, y, w, r] = p16(t);
      const k = camJ(Math.max(420, t))[0];
      const zk = t < 420 ? 1 : k;
      return { x: 384 + (x - 384) * zk, y: 300 + (y - 300) * zk, s: (w * zk) / 100, r };
    }, 100, 122, (c) => pol(16, 900).paint(c, 100));
    let li = 0;
    endL.items.forEach((it, i) => {
      const meta = endChars[i];
      if (!meta || it.ch === ' ') return;
      const start = 433.5 + li++ * Math.min(0.8, 11 / endChars.length);
      if (f < start) return;
      const red = meta.wi === redWord;
      const g = glyph(it.ch, red
        ? { size: 200, fill: '#f4262e', stroke: '#9a151c', strokeW: 2.5 }
        : { size: 200, fill: '#ffffff', stroke: '#645860', strokeW: 4 });
      mb(ctx, f, (t) => {
        const [cx, cy, size] = endK(t);
        const rest = Math.exp(-Math.max(0, t - start) / 3.8); // 1 -> 0
        const sz = size * fitJ;
        return {
          x: cx + ((it.x * sz) / 100) * (1 + spread(t)[0]),
          y: cy + rest * 200,
          s: (sz / 100) * (1 - 0.6 * rest),
        };
      }, 75, 110, (c) => drawGlyph(c, g, 100));
    });
  }

  /* transisi I -> J : zoom blur */
  const ijP = kf([[398, 0], [400, 0.62], [402, 0.8], [404, 0.88], [406, 0.93], [408, 0.95], [410, 1]]);
  function transIJ(ctx, f) {
    sceneJ(ctx, f);
    const p = ijP(f)[0];
    if (p >= 1) return;
    ctxB.clearRect(0, 0, W, H);
    sceneI(ctxB, Math.min(f, 399));
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const s = 1 + p * 0.55 + i * 0.05 * Math.sin(Math.PI * Math.min(1, p * 1.2));
      ctx.globalAlpha = (1 - p) / (1 + i * 0.6);
      ctx.drawImage(layerB, 384 - 384 * s, 288 - 288 * s, W * s, H * s);
    }
    ctx.restore();
  }

  /* transisi G -> I : lingkaran mengecil */
  const irisGI = kf([[321, 900], [322, 600], [324, 390], [325, 214], [326, 130], [328, 62], [329, 0]]);
  function transGI(ctx, f) {
    sceneI(ctx, f);
    const r = irisGI(f)[0];
    if (r <= 1) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(384, 300, r, 0, Math.PI * 2);
    ctx.clip();
    sceneG(ctx, f);
    ctx.restore();
    const edge = 46;
    const g = ctx.createRadialGradient(384, 300, Math.max(0, r - edge), 384, 300, r + edge);
    g.addColorStop(0, 'rgba(255,244,250,0)');
    g.addColorStop(0.5, 'rgba(255,244,250,0.95)');
    g.addColorStop(1, 'rgba(255,244,250,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  /* ---------- urutan scene utama (frame 0 - 473) ---------- */
  function main(ctx, f) {
    if (f < 91) sceneA(ctx, f);
    else if (f < 173) sceneB(ctx, f);
    else if (f < 187) bandWipeBC(ctx, f);
    else if (f < 196) sceneC(ctx, f);
    else if (f < 216) transCD(ctx, f);
    else if (f < 237) sceneD(ctx, f);
    else if (f < 251) transDE(ctx, f);
    else if (f < 270) transEF(ctx, f);
    else if (f < 321) sceneG(ctx, f);
    else if (f < 329) transGI(ctx, f);
    else if (f < 398) sceneI(ctx, f);
    else if (f < 410) transIJ(ctx, f);
    else sceneJ(ctx, f);
    emojiLayer(ctx, f);
  }
  function bandWipeBC(ctx, f) {
    sceneB(ctx, f);
    bandWipe(ctx, f, bandTop(f)[0], () => sceneC(ctx, f));
  }

  /* ================= flashback hitam-putih + logo (15.8 - 16.8s) ================= */
  const recapMap = kf([[474, 40], [476, 63], [478, 75], [480, 96], [482, 112], [484, 135], [486, 150], [488, 184], [490, 196],
    [492, 222], [494, 243], [496, 262], [498, 280], [500, 298], [502, 320], [513, 326]]);
  const logoA = kf([[474, 0], [477, 0.55], [480, 1], [495, 1], [499, 0.55], [503, 0]]);

  function grade(ctx) {
    const data = ctx.getImageData(0, 0, W, H);
    const src = data.data;
    const out = new Uint8ClampedArray(src.length);
    for (let i = 0; i < src.length; i += 4) {
      const gray = src[i] * 0.3 + src[i + 1] * 0.59 + src[i + 2] * 0.11;
      out[i] = src[i] * 0.16 + (gray * 0.93 + 6) * 0.84;
      out[i + 1] = src[i + 1] * 0.16 + (gray * 0.88 + 5) * 0.84;
      out[i + 2] = src[i + 2] * 0.16 + (gray * 0.93 + 10) * 0.84;
      out[i + 3] = 255;
    }
    // chromatic aberration: geser channel merah & biru
    const off = 4;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        src[i] = out[(y * W + Math.min(W - 1, x + off)) * 4];
        src[i + 1] = out[i + 1];
        src[i + 2] = out[(y * W + Math.max(0, x - off)) * 4 + 2];
      }
    }
    ctx.putImageData(data, 0, 0);
  }
  function drawLogo(ctx, f) {
    const a = logoA(f)[0];
    if (a <= 0) return;
    const lines = logo.filter(Boolean).slice(0, 3);
    const sizes = [118, 66, 66];
    ctx.save();
    ctx.globalAlpha = a;
    const grow = 1 + (f - 474) * 0.003;
    ctx.translate(384, 300);
    ctx.scale(grow, grow);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    let y = lines.length === 1 ? 40 : -34;
    lines.forEach((line, i) => {
      let size = sizes[i];
      const sp = 0.16;
      ctx.font = `${size}px TypoWm`;
      ctx.letterSpacing = `${size * sp}px`;
      const w = ctx.measureText(line).width;
      if (w > 560) {
        size *= 560 / w;
        ctx.font = `${size}px TypoWm`;
        ctx.letterSpacing = `${size * sp}px`;
      }
      if (i) y += size * 1.04;
      ctx.fillStyle = 'rgba(55,45,66,0.75)';
      for (let d = 6; d > 0; d -= 2) ctx.fillText(line, d, y + d * 0.6);
      const g = ctx.createLinearGradient(0, y - size * 0.8, 0, y);
      [['#ffffff', 0], ['#77707f', 0.34], ['#eeeaf2', 0.55], ['#4b4554', 0.72], ['#cfcad6', 1]].forEach(([c, p]) => g.addColorStop(p, c));
      ctx.fillStyle = g;
      ctx.fillText(line, 0, y);
    });
    ctx.letterSpacing = '0px';
    ctx.restore();
  }
  function recap(ctx, f) {
    ctxA.clearRect(0, 0, W, H);
    main(ctxA, recapMap(f)[0]);
    grade(ctxA);
    ctx.drawImage(layerA, 0, 0);
    drawLogo(ctx, f);
  }

  /* ================= penutup ================= */
  const dimK = kf([[776, 0], [780, 0.09], [786, 0.23], [792, 0.37], [798, 0.5], [803, 0.66], [809, 0.8]]);
  const repWipe = kf([[502, -130], [504, -40], [507, 190], [509, 405], [511, 515], [513, 610]]);

  function watermarkLayer(ctx) {
    if (!watermark) return;
    ctx.save();
    ctx.font = '23px TypoWm';
    ctx.letterSpacing = '1px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(90,40,80,0.35)';
    ctx.fillText(watermark, 386, 558);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(watermark, 384, 556);
    ctx.restore();
  }

  function render(ctx, n) {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (n < 474) main(ctx, n);
    else if (n < 502) recap(ctx, n);
    else if (n < 513) {
      recap(ctx, n);
      bandWipe(ctx, n, repWipe(n)[0], () => main(ctx, Math.max(183, n - REPEAT_SHIFT)));
    } else {
      if (n < 801) main(ctx, n - REPEAT_SHIFT);
      if (n >= 800) {
        ctx.save();
        ctx.globalAlpha = clamp((n - 799) / 2);
        fullPhoto(ctx, 16, 1.06 + (n - 800) * 0.007);
        ctx.restore();
      }
      const d = dimK(n)[0];
      if (d > 0) {
        ctx.fillStyle = `rgba(8,4,8,${d})`;
        ctx.fillRect(0, 0, W, H);
      }
    }
    watermarkLayer(ctx);
  }

  return { render, total: TOTAL };
}

return { createTimeline, TOTAL };
})()

/* ==================== ASSETS ==================== */
const ASSET_DIR = path.join(process.cwd(), 'assets', 'typography')
const asset = (name) => path.join(ASSET_DIR, name)

// link github.com/.../blob|tree/... otomatis diubah ke link raw
const rawUrl = (u) =>
  u.replace(/\/+$/, '').replace(/^https:\/\/github\.com\/([^/]+)\/([^/]+)\/(?:blob|tree)\//i, 'https://raw.githubusercontent.com/$1/$2/')

async function fetchAsset(name) {
  if (fs.existsSync(asset(name))) return
  if (CONFIG.assetUrl.includes('USERNAME/REPO')) throw new Error('Isi dulu assetUrl di file plugin')
  const buf = await download(`${rawUrl(CONFIG.assetUrl)}/${name}`, '*/*')
  if (!buf.length || buf[0] === 0x3c) throw new Error('link asset salah (bukan file asli)')
  fs.writeFileSync(asset(name) + '.tmp', buf)
  fs.renameSync(asset(name) + '.tmp', asset(name))
}

let fontsReady = false
async function prepareAssets() {
  fs.mkdirSync(ASSET_DIR, { recursive: true })
  for (const name of ['texgyreheros-bold.otf', 'Anton-Regular.ttf']) {
    await fetchAsset(name).catch((e) => {
      throw new Error(`Asset ${name}: ${e.message}`)
    })
  }
  // audio boleh kosong: video tetap jadi, cuma tanpa suara
  await fetchAsset('audio.mp3').catch((e) => console.warn('[typography] audio.mp3:', e.message))

  if (fontsReady) return
  const custom = ['main.otf', 'main.ttf'].map(asset).find((f) => fs.existsSync(f))
  for (const [file, name] of [[custom || asset('texgyreheros-bold.otf'), 'TypoMain'], [asset('Anton-Regular.ttf'), 'TypoWm']]) {
    if (!GlobalFonts.registerFromPath(file, name)) throw new Error(`Font rusak, hapus ${file}`)
  }
  fontsReady = true
}

/* ==================== RENDER ==================== */
const SLOTS = 16

function parseCommand(input = '') {
  const parts = ` ${input}`.split(/\s--(teks|wm|logo)(?=\s|$)/i)
  const out = { photos: parts[0].split(/[|\s]+/).filter(Boolean) }
  for (let i = 1; i < parts.length; i += 2) {
    const key = parts[i].toLowerCase()
    const val = (parts[i + 1] || '').trim()
    if (!val) continue
    if (key === 'teks') out.teks = val.split(';').map((s) => s.trim().slice(0, 30))
    if (key === 'wm') out.watermark = val.slice(0, 24)
    if (key === 'logo') out.logo = val.split(';').map((s) => s.trim().slice(0, 16)).slice(0, 3)
  }
  return out
}

async function encode(timeline, output) {
  const { fps, crf, preset, width, height } = CONFIG
  const [canvas, ctx] = E.makeCanvas(E.W, E.H)
  const frames = Math.round((TOTAL / 30) * fps)
  const duration = frames / fps
  const audio = fs.existsSync(asset('audio.mp3')) ? asset('audio.mp3') : null

  const args = ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${E.W}x${E.H}`, '-r', String(fps), '-i', 'pipe:0']
  if (audio) args.push('-i', audio)
  args.push('-map', '0:v:0')
  if (audio) args.push('-map', '1:a:0?', '-af', `apad,afade=t=out:st=${(duration - 0.8).toFixed(2)}:d=0.8`, '-c:a', 'aac', '-b:a', '128k', '-ar', '44100')
  if (width !== E.W || height !== E.H) args.push('-vf', `scale=${width}:${height}:flags=lanczos`)
  args.push('-c:v', 'libx264', '-preset', preset, '-crf', String(crf), '-pix_fmt', 'yuv420p', '-t', duration.toFixed(3), '-movflags', '+faststart', output)

  const ff = spawn(process.env.FFMPEG_PATH || 'ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] })
  let stderr = ''
  let dead = null
  ff.stderr.on('data', (d) => (stderr = (stderr + d).slice(-2000)))
  ff.stdin.on('error', () => {})
  const done = new Promise((resolve) => {
    ff.on('error', (e) => resolve((dead = new Error(`ffmpeg tidak bisa dijalankan: ${e.message}`))))
    ff.on('close', (code) => resolve((dead = code === 0 ? false : new Error(`ffmpeg gagal (${code}): ${stderr}`))))
  })

  try {
    for (let n = 0; n < frames && dead === null; n++) {
      timeline.render(ctx, (n * 30) / fps)
      const frame = Buffer.from(canvas.data())
      if (!ff.stdin.write(frame)) await Promise.race([once(ff.stdin, 'drain'), done])
      else await new Promise(setImmediate) // kasih napas ke event loop bot
    }
    ff.stdin.end()
  } catch (e) {
    ff.kill('SIGKILL')
    throw e
  }
  const err = await done
  if (err) {
    fs.rmSync(output, { force: true })
    throw err
  }
  return output
}

async function doRender(opts) {
  await prepareAssets()
  const photos = []
  for (const [i, url] of opts.photos.slice(0, SLOTS).entries()) {
    try {
      photos.push(await loadPhoto(url))
    } catch (e) {
      throw new Error(`Foto ke-${i + 1}: ${e.message}`)
    }
  }

  E.clearCache()
  E.settings.motionBlur = CONFIG.motionBlur
  const timeline = createTimeline({
    photos,
    texts: CONFIG.teks.map((def, i) => (opts.teks && opts.teks[i]) ? opts.teks[i] : def),
    watermark: opts.watermark !== undefined ? opts.watermark : CONFIG.watermark,
    logo: opts.logo !== undefined ? opts.logo : CONFIG.logo,
  })

  const output = path.join(os.tmpdir(), `typography-${crypto.randomBytes(6).toString('hex')}.mp4`)
  try {
    return await encode(timeline, output)
  } finally {
    E.clearCache()
  }
}

// satu render per waktu biar server nggak jebol
let chain = Promise.resolve()
let pending = 0
function renderTypography(opts) {
  pending++
  const run = chain.then(() => doRender(opts)).finally(() => pending--)
  chain = run.catch(() => {})
  return run
}

/* ==================== COMMAND ==================== */
const busyUsers = new Set()

const BOLD_MAP = {
  A: '𝗔', B: '𝗕', C: '𝗖', D: '𝗗', E: '𝗘', F: '𝗙', G: '𝗚', H: '𝗛', I: '𝗜',
  J: '𝗝', K: '𝗞', L: '𝗟', M: '𝗠', N: '𝗡', O: '𝗢', P: '𝗣', Q: '𝗤', R: '𝗥',
  S: '𝗦', T: '𝗧', U: '𝗨', V: '𝗩', W: '𝗪', X: '𝗫', Y: '𝗬', Z: '𝗭',
  0: '𝟬', 1: '𝟭', 2: '𝟮', 3: '𝟯', 4: '𝟰', 5: '𝟱', 6: '𝟲', 7: '𝟳', 8: '𝟴', 9: '𝟵'
}
const SMALL_CAPS_MAP = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ',
  j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
  s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ'
}
const boldTitle = (s) => String(s || '').toUpperCase().split('').map((c) => BOLD_MAP[c] || c).join('')
const sc = (s) => String(s || '').toLowerCase().split('').map((c) => SMALL_CAPS_MAP[c] || c).join('')

async function sendReact(sock, m, emoji) {
  try {
    const key = m && m.raw && m.raw.key ? m.raw.key : (m && m.key ? m.key : null)
    if (sock && key && m.chat) await sock.sendMessage(m.chat, { react: { text: emoji, key } })
  } catch {}
}

let handler = async (m, ctx = {}) => {
  const sock = ctx.sock || ctx.conn || null
  const prefix = ctx.prefix || ctx.usedPrefix || m.prefix || '.'
  const command = ctx.command || m.command || 'typography'
  const text = String(ctx.text !== undefined ? ctx.text : (m.text || '')).trim()
  const quotedMsg = m && m.raw && m.raw.key ? m.raw : m

  if (!text) {
    await sendReact(sock, m, '🌿')
    return m.reply(
      boldTitle('typography video') + '\n' +
      sc('kirim url foto yang mau dijadikan video typography ya.') + '\n\n' +
      sc('contoh') + ' : `' + prefix + command + ' url1|url2|url3`\n' +
      sc('opsi') + ' : `--teks a;b;c --wm nama --logo a;b;c`'
    )
  }
  if (busyUsers.has(m.sender)) {
    return m.reply(sc('render kamu masih jalan, tunggu sebentar ya.'))
  }
  if (pending >= 3) {
    return m.reply(sc('antrian render sedang penuh, coba lagi sebentar ya.'))
  }

  const options = parseCommand(text)
  if (!options.photos.length || !options.photos.every((u) => /^https?:\/\//i.test(u))) {
    await sendReact(sock, m, '🌿')
    return m.reply(sc('fotonya pakai url gambar langsung (http/https) ya.'))
  }

  busyUsers.add(m.sender)
  await sendReact(sock, m, '⏳')
  let file
  try {
    await m.reply(sc(pending ? 'masuk antrian render, tunggu sebentar ya.' : 'sedang merender video typography, tunggu sebentar ya.'))
    file = await renderTypography(options)
    if (sock) {
      await sock.sendMessage(
        m.chat,
        {
          video: fs.readFileSync(file),
          mimetype: 'video/mp4',
          caption: boldTitle('typography video') + '\n' + sc('ini video typography kamu sudah selesai dirender ya.')
        },
        { quoted: quotedMsg }
      )
    }
    await sendReact(sock, m, '✅')
  } catch (e) {
    console.error(e)
    await sendReact(sock, m, '❌')
    const reason = (e && e.message ? e.message : String(e)).split('\n')[0].slice(0, 200)
    await m.reply(boldTitle('typography video') + '\n' + sc('maaf ya, render gagal.') + '\n\n' + sc('alasan') + ' : ' + reason)
  } finally {
    busyUsers.delete(m.sender)
    if (file) fs.rmSync(file, { force: true })
  }
}

handler.help = ['typography url1|url2|...']
handler.tags = ['maker']
handler.command = ['typography', 'typo']
handler.description = 'Render video typography musik dari URL foto'

export default handler