/*
 * Name = Intro 4 Vid Jam 
 * Creator = Sinjuganteng
 * Bot = NAHIDA AI
 * Note = jgn hps wm. 
*/

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn, spawnSync } from 'node:child_process';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import canvasPkg from '@napi-rs/canvas';

const { createCanvas, GlobalFonts, Path2D } = canvasPkg;

const CONFIG = {
  maxSide: 960,
  fps: 30,
  crf: 21,
  preset: 'veryfast',
  fovDeg: 50
};

const LAYERS = new Set(['embedScene', 'shape', 'text', 'nullobj', 'camera']);
const LEGACY_CACHE_DIR = path.join(os.tmpdir(), 'introvid3_cache_ejDSZAFy6Q');
const LOCAL_AUDIO_DIR = path.join(process.cwd(), 'assets', 'introvid3');

const EMBEDDED_PRESET_XML_B64 = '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';

const BOLD_MAP = {
  A: '𝗔', B: '𝗕', C: '𝗖', D: '𝗗', E: '𝗘', F: '𝗙', G: '𝗚', H: '𝗛', I: '𝗜', J: '𝗝', K: '𝗞', L: '𝗟', M: '𝗠',
  N: '𝗡', O: '𝗢', P: '𝗣', Q: '𝗤', R: '𝗥', S: '𝗦', T: '𝗧', U: '𝗨', V: '𝗩', W: '𝗪', X: '𝗫', Y: '𝗬', Z: '𝗭',
  a: '𝗮', b: '𝗯', c: '𝗰', d: '𝗱', e: '𝗲', f: '𝗳', g: '𝗴', h: '𝗵', i: '𝗶', j: '𝗷', k: '𝗸', l: '𝗹', m: '𝗺',
  n: '𝗻', o: '𝗼', p: '𝗽', q: '𝗾', r: '𝗿', s: 's', t: '𝘁', u: '𝘂', v: '𝘃', w: '𝘄', x: '𝘅', y: '𝘆', z: '𝘇',
  0: '𝟬', 1: '𝟭', 2: '𝟮', 3: '𝟯', 4: '𝟰', 5: '𝟱', 6: '𝟲', 7: '𝟳', 8: '𝟴', 9: '𝟵'
};

const SC_MAP = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ',
  n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ'
};

function boldTitle(text) {
  return String(text || '').replace(/[A-Za-z0-9]/g, (c) => BOLD_MAP[c] || c);
}

function sc(text) {
  return String(text || '').toLowerCase().replace(/[a-z]/g, (c) => SC_MAP[c] || c);
}

function nahidaText(message, details, title) {
  const lines = [
    boldTitle(title ? 'NAHIDA AI - ' + title.toUpperCase() : 'NAHIDA AI'),
    ''
  ];
  if (message) lines.push(sc(message));
  if (Array.isArray(details) && details.length) {
    lines.push('');
    for (let i = 0; i < details.length; i++) {
      const pair = details[i];
      if (!pair || !pair[0]) continue;
      lines.push(sc(pair[0]) + ': ' + String(pair[1] !== undefined ? pair[1] : ''));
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
  if (m && m.raw) return m.raw;
  return m;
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
  if (m && typeof m.reply === 'function') {
    return m.reply(text);
  }
  return null;
}

function getEmbeddedPresetXml() {
  return zlib.inflateSync(Buffer.from(EMBEDDED_PRESET_XML_B64, 'base64')).toString('utf8');
}

function drawGearRing(ctx, radius, teeth, toothDepth, innerRadius, angleRad, strokeCol, fillCol) {
  ctx.save();
  ctx.rotate(angleRad);
  ctx.beginPath();
  const steps = teeth * 2;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = i % 2 === 0 ? radius + toothDepth : radius;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  if (fillCol) {
    ctx.fillStyle = fillCol;
    ctx.fill();
  }
  if (strokeCol) {
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, innerRadius, 0, Math.PI * 2);
  ctx.strokeStyle = strokeCol || 'rgba(180,220,255,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (innerRadius * 0.28), Math.sin(a) * (innerRadius * 0.28));
    ctx.lineTo(Math.cos(a) * innerRadius, Math.sin(a) * innerRadius);
    ctx.strokeStyle = 'rgba(170,215,255,0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

function drawProceduralClockFace(ctx, w, h, animSec) {
  const cx = w / 2;
  const cy = h / 2;
  const R = Math.min(w, h) * 0.485;
  const t = typeof animSec === 'number' ? animSec : 0;

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  const bgGrad = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, Math.max(w, h) * 0.72);
  bgGrad.addColorStop(0, '#0d1d3a');
  bgGrad.addColorStop(0.55, '#070e1d');
  bgGrad.addColorStop(1, '#02040a');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.translate(cx, cy);

  const auraGrad = ctx.createRadialGradient(0, 0, R * 0.55, 0, 0, R * 1.15);
  auraGrad.addColorStop(0, 'rgba(0, 136, 255, 0.22)');
  auraGrad.addColorStop(0.7, 'rgba(0, 102, 220, 0.09)');
  auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(0, 0, R * 1.15, 0, Math.PI * 2);
  ctx.fill();

  const dialGrad = ctx.createRadialGradient(0, -R * 0.15, R * 0.04, 0, 0, R);
  dialGrad.addColorStop(0, '#162848');
  dialGrad.addColorStop(0.65, '#0b1426');
  dialGrad.addColorStop(0.92, '#060c18');
  dialGrad.addColorStop(1, '#1d355e');
  ctx.fillStyle = dialGrad;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fill();

  drawGearRing(ctx, R * 0.52, 24, R * 0.032, R * 0.42, t * 0.65, 'rgba(130, 195, 255, 0.32)', 'rgba(20, 48, 92, 0.32)');
  drawGearRing(ctx, R * 0.30, 16, R * 0.025, R * 0.22, -t * 1.15, 'rgba(170, 220, 255, 0.42)', 'rgba(30, 72, 130, 0.38)');

  const ringRadii = [R, R * 0.96, R * 0.89, R * 0.68, R * 0.64];
  const ringWidths = [6, 2.2, 2.5, 2.2, 1.4];
  const ringColors = ['#d8ecff', '#5aa8ff', '#a8d4ff', '#6cb6ff', 'rgba(180,225,255,0.45)'];
  for (let i = 0; i < ringRadii.length; i++) {
    ctx.beginPath();
    ctx.arc(0, 0, ringRadii[i], 0, Math.PI * 2);
    ctx.strokeStyle = ringColors[i];
    ctx.lineWidth = ringWidths[i];
    ctx.stroke();
  }

  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const r0 = isHour ? R * 0.89 : R * 0.915;
    const r1 = R * 0.955;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.strokeStyle = isHour ? '#eef7ff' : 'rgba(155, 208, 255, 0.65)';
    ctx.lineWidth = isHour ? 4.2 : 1.8;
    ctx.stroke();
  }

  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 ' + Math.round(R * 0.135) + 'px serif';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const rx = Math.cos(a) * (R * 0.785);
    const ry = Math.sin(a) * (R * 0.785);
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(a + Math.PI / 2);
    ctx.shadowColor = 'rgba(0, 150, 255, 0.75)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#f2f8ff';
    ctx.fillText(romans[i], 0, 0);
    ctx.restore();
  }

  if (typeof animSec === 'number') {
    const sweepAngle = t * 2.4 - Math.PI / 2;
    ctx.save();
    ctx.rotate(sweepAngle);
    const sweepGrad = ctx.createLinearGradient(0, 0, R, 0);
    sweepGrad.addColorStop(0, 'rgba(0, 170, 255, 0.28)');
    sweepGrad.addColorStop(1, 'rgba(0, 170, 255, 0)');
    ctx.fillStyle = sweepGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, R * 0.96, -0.35, 0.04);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const hourAng = t * 1.4 - Math.PI / 2;
    const minAng = t * 7.8 - Math.PI / 2;

    ctx.save();
    ctx.rotate(hourAng);
    ctx.shadowColor = 'rgba(0, 160, 255, 0.85)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#e8f4ff';
    ctx.beginPath();
    ctx.moveTo(-R * 0.08, -7);
    ctx.lineTo(R * 0.44, -4);
    ctx.lineTo(R * 0.56, 0);
    ctx.lineTo(R * 0.44, 4);
    ctx.lineTo(-R * 0.08, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.rotate(minAng);
    ctx.shadowColor = 'rgba(90, 200, 255, 0.95)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-R * 0.12, -4.5);
    ctx.lineTo(R * 0.72, -2.2);
    ctx.lineTo(R * 0.84, 0);
    ctx.lineTo(R * 0.72, 2.2);
    ctx.lineTo(-R * 0.12, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    ctx.strokeStyle = 'rgba(140, 210, 255, 0.35)';
    ctx.lineWidth = 2;
    const crackAngles = [0.2, 1.05, 1.95, 2.85, 3.7, 4.55, 5.4];
    for (let i = 0; i < crackAngles.length; i++) {
      const a = crackAngles[i];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * R * 0.48, Math.sin(a) * R * 0.48);
      ctx.lineTo(Math.cos(a + 0.08) * R * 0.98, Math.sin(a + 0.08) * R * 0.98);
      ctx.stroke();
    }
  }

  ctx.beginPath();
  ctx.arc(0, 0, R * 0.048, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#0088ff';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.restore();
}

function buildClockFaceCanvas(w, h) {
  const c = createCanvas(w, h);
  drawProceduralClockFace(c.getContext('2d'), w, h, null);
  return c;
}

function drawOrnateClockHand(ctx, hubX, hubY, angleRad, length, width, isHour) {
  ctx.save();
  ctx.translate(hubX, hubY);
  ctx.rotate(angleRad);

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';

  ctx.beginPath();
  ctx.moveTo(-width * 0.32, length * 0.12);
  ctx.lineTo(-width * 0.48, 0);
  ctx.lineTo(-width * 0.24, -length * 0.68);
  ctx.lineTo(-width * 0.62, -length * 0.78);
  ctx.lineTo(0, -length);
  ctx.lineTo(width * 0.62, -length * 0.78);
  ctx.lineTo(width * 0.24, -length * 0.68);
  ctx.lineTo(width * 0.48, 0);
  ctx.lineTo(width * 0.32, length * 0.12);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, width * 0.92, 0, Math.PI * 2);
  ctx.fill();

  if (isHour) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(0, -length * 0.72, width * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }

  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(0, 0, width * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function buildClockHandsSprite() {
  const c = createCanvas(720, 720);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 720, 720);
  drawOrnateClockHand(ctx, 538.24, 653.86, 0, 610, 22, false);
  drawOrnateClockHand(ctx, 436.90, 656.13, (-41.707306 * Math.PI) / 180, 415, 28, true);
  return c;
}

function generateProceduralIntroAudioWav(durationMs) {
  const sampleRate = 44100;
  const channels = 2;
  const totalSamples = Math.max(sampleRate, Math.ceil((durationMs / 1000) * sampleRate));
  const dataSize = totalSamples * channels * 2;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * channels * 2, 28);
  buf.writeUInt16LE(channels * 2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  let seed = 133791;
  function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 4294967296) * 2 - 1;
  }

  const durSec = durationMs / 1000;
  let offset = 44;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    let sL = 0;
    let sR = 0;

    if (t < 1.52) {
      const progress = t / 1.52;
      const tickInterval = 0.125;
      const tickPhase = t % tickInterval;
      if (tickPhase < 0.028) {
        const env = Math.exp(-tickPhase * 155);
        const click = (Math.sin(2 * Math.PI * 2400 * tickPhase) * 0.55 + Math.sin(2 * Math.PI * 5200 * tickPhase) * 0.35 + rand() * 0.25) * env * (0.28 + 0.25 * progress);
        const pan = Math.floor(t / tickInterval) % 2 === 0 ? 0.65 : 0.35;
        sL += click * pan;
        sR += click * (1 - pan);
      }
      const riserFreq = 65 + progress * progress * 195;
      const riser = Math.sin(2 * Math.PI * riserFreq * t) * (0.14 * progress * progress);
      sL += riser;
      sR += riser;
    }

    if (t >= 1.49 && t < 3.45) {
      const dt = t - 1.49;
      if (dt < 0.9) {
        const subFreq = 92 * Math.exp(-dt * 4.5) + 32;
        const subEnv = Math.exp(-dt * 3.1);
        const sub = Math.sin(2 * Math.PI * subFreq * dt) * subEnv * 0.58;
        sL += sub;
        sR += sub;
      }
      if (dt < 0.42) {
        const shatterEnv = Math.exp(-dt * 11.5);
        const glass = (rand() * 0.5 + Math.sin(2 * Math.PI * 3700 * dt) * 0.22 + Math.sin(2 * Math.PI * 6100 * dt) * 0.18) * shatterEnv * 0.34;
        sL += glass * 0.95;
        sR += glass * 1.05;
      }
      const padEnv = Math.min(1, dt * 4) * Math.exp(-Math.max(0, dt - 1.2) * 1.8);
      const padL = (Math.sin(2 * Math.PI * 110 * t) * 0.12 + Math.sin(2 * Math.PI * 164.81 * t) * 0.09 + Math.sin(2 * Math.PI * 220.4 * t) * 0.07) * padEnv;
      const padR = (Math.sin(2 * Math.PI * 110.3 * t) * 0.12 + Math.sin(2 * Math.PI * 165.1 * t) * 0.09 + Math.sin(2 * Math.PI * 219.8 * t) * 0.07) * padEnv;
      sL += padL;
      sR += padR;
    }

    if (t >= 3.35 && t < 3.68) {
      const st = (t - 3.35) % 0.105;
      if (st < 0.045) {
        const gEnv = Math.exp(-st * 65);
        const glitch = (Math.sin(2 * Math.PI * 880 * st) * 0.22 + rand() * 0.18) * gEnv;
        sL += glitch;
        sR += glitch;
      }
    }

    const fadeOut = t > durSec - 0.12 ? Math.max(0, (durSec - t) / 0.12) : 1;
    const clL = Math.max(-0.96, Math.min(0.96, Math.tanh(sL * fadeOut * 1.15)));
    const clR = Math.max(-0.96, Math.min(0.96, Math.tanh(sR * fadeOut * 1.15)));
    buf.writeInt16LE(Math.round(clL * 32767), offset);
    buf.writeInt16LE(Math.round(clR * 32767), offset + 2);
    offset += 4;
  }

  return buf;
}

function findLocalAudioFile(filename) {
  const dirs = [LOCAL_AUDIO_DIR, LEGACY_CACHE_DIR];
  for (let i = 0; i < dirs.length; i++) {
    const p = path.join(dirs[i], filename);
    if (fs.existsSync(p)) {
      const st = fs.statSync(p);
      if (st.size > 512) return p;
    }
  }
  return null;
}

function ensureLocalItalicFont() {
  const candidates = [
    path.join(LOCAL_AUDIO_DIR, 'MarchiveItalic.ttf'),
    path.join(LEGACY_CACHE_DIR, 'MarchiveItalic.ttf'),
    '/usr/share/fonts/truetype/dejavu/DejaVuSerif-BoldItalic.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-BoldOblique.ttf',
    '/usr/share/fonts/truetype/liberation/LiberationSerif-BoldItalic.ttf',
    '/usr/share/fonts/truetype/liberation/LiberationSans-BoldItalic.ttf',
    '/usr/share/fonts/truetype/freefont/FreeSerifBoldItalic.ttf'
  ];
  for (let i = 0; i < candidates.length; i++) {
    const p = candidates[i];
    if (fs.existsSync(p)) {
      const fam = 'IntroVid3Font';
      try {
        GlobalFonts.registerFromPath(p, fam);
        return fam;
      } catch (_err) {}
    }
  }
  return 'serif';
}

function buildStandaloneBundle() {
  const xml = getEmbeddedPresetXml();
  const images = new Map();
  images.set('amproj:New Project 125 [C28D0D0].png', buildClockFaceCanvas(720, 1280));
  images.set('amproj:clock-hand-png-6.png', buildClockHandsSprite());

  const videoCanvas = createCanvas(1280, 720);
  const videoCtx = videoCanvas.getContext('2d');
  function renderProceduralVideo(_uri, mediaSec) {
    drawProceduralClockFace(videoCtx, 1280, 720, mediaSec);
    return videoCanvas;
  }

  const fontFamily = ensureLocalItalicFont();
  const fontMap = new Map();
  fontMap.set('imported?name=MarchiveItalic.ttf', fontFamily);

  return {
    xml: xml,
    images: images,
    renderProceduralVideo: renderProceduralVideo,
    fontMap: fontMap
  };
}

function parseXml(source) {
  const root = { tag: 'root', attrs: {}, kids: [], text: '' };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<\/([\w.-]+)\s*>|<([\w.-]+)((?:\s+[\w:.-]+="[^"]*")*)\s*(\/?)>|([^<]+)/g;
  const decode = (v) => v
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

  for (const m of source.matchAll(re)) {
    const close = m[1];
    const open = m[2];
    const rawAttrs = m[3];
    const selfClose = m[4];
    const text = m[5];
    const top = stack[stack.length - 1];
    if (close) {
      stack.pop();
    } else if (open) {
      const attrs = {};
      for (const a of rawAttrs.matchAll(/([\w:.-]+)="([^"]*)"/g)) {
        attrs[a[1]] = decode(a[2]);
      }
      const node = { tag: open, attrs: attrs, kids: [], text: '' };
      top.kids.push(node);
      if (!selfClose) stack.push(node);
    } else if (text && text.trim()) {
      top.text += decode(text);
    }
  }
  return root.kids.find((n) => n.tag === 'scene');
}

function child(node, tag) {
  return node && node.kids ? node.kids.find((n) => n.tag === tag) : null;
}

function nums(v) {
  return String(v).split(',').map(Number);
}

function collectNodes(node, pred, out) {
  const list = out || [];
  if (!node) return list;
  if (pred(node)) list.push(node);
  const kids = node.kids || [];
  for (let i = 0; i < kids.length; i++) collectNodes(kids[i], pred, list);
  return list;
}

async function findFfmpeg() {
  const bins = [process.env.FFMPEG_PATH, 'ffmpeg'];
  try {
    const mod = await import('ffmpeg-static');
    const p = mod.default || mod;
    if (typeof p === 'string' && fs.existsSync(p)) bins.push(p);
  } catch (_err) {}
  const found = bins.filter(Boolean).find((b) => spawnSync(b, ['-version']).status === 0);
  if (!found) throw new Error('ffmpeg tidak ditemukan di server.');
  return found;
}


function unwrapMessage(msg) {
  let cur = msg;
  for (let i = 0; i < 6 && cur && typeof cur === 'object'; i++) {
    if (cur.ephemeralMessage && cur.ephemeralMessage.message) { cur = cur.ephemeralMessage.message; continue; }
    if (cur.viewOnceMessage && cur.viewOnceMessage.message) { cur = cur.viewOnceMessage.message; continue; }
    if (cur.viewOnceMessageV2 && cur.viewOnceMessageV2.message) { cur = cur.viewOnceMessageV2.message; continue; }
    if (cur.viewOnceMessageV2Extension && cur.viewOnceMessageV2Extension.message) { cur = cur.viewOnceMessageV2Extension.message; continue; }
    break;
  }
  return cur;
}

async function extractQuotedAudio(m) {
  const qmsg = unwrapMessage(m && m.quoted && m.quoted.message);
  if (!qmsg) return null;
  const media = qmsg.audioMessage || qmsg.videoMessage || qmsg.documentMessage;
  if (!media) return null;
  const mediaType = qmsg.audioMessage ? 'audio' : (qmsg.videoMessage ? 'video' : 'document');
  const stream = await downloadContentFromMessage(media, mediaType);
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}


function bezier(x1, y1, x2, y2, p) {
  const at = (a, b, s) => 3 * a * s * Math.pow(1 - s, 2) + 3 * b * s * s * (1 - s) + Math.pow(s, 3);
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (at(x1, x2, mid) < p) lo = mid;
    else hi = mid;
  }
  return at(y1, y2, (lo + hi) / 2);
}

function ease(spec, p) {
  if (!spec) return p;
  if (spec.startsWith('reverse ')) return 1 - ease(spec.slice(8), 1 - p);
  const parts = spec.split(/\s+/);
  const type = parts[0];
  if (type === 'cubicBezier') {
    return bezier(Number(parts[1]), Number(parts[2]), Number(parts[3]), Number(parts[4]), p);
  }
  if (type === 'step') {
    const stepAt = Number(parts[1]);
    return p >= (isNaN(stepAt) ? 1 : stepAt) ? 1 : 0;
  }
  if (type === 'cyclic') {
    const freq = Number(parts[1]) || 0.5;
    const phase = Number(parts[2]) || 0;
    const cycles = Math.max(1, freq * 8);
    return 0.5 - 0.5 * Math.cos((p * cycles + phase) * Math.PI * 2);
  }
  if (type === 'elastic') {
    return p >= 1 ? 1 : 1 - Math.exp(-6 * p) * Math.cos(10 * p);
  }
  return p;
}

function evalValue(node, p, fallback) {
  if (!node) return fallback;
  if (node.attrs && node.attrs.value !== undefined) return nums(node.attrs.value);
  const keys = (node.kids || [])
    .filter((n) => n.tag === 'kf')
    .map((n) => ({ t: Number(n.attrs.t), v: nums(n.attrs.v), e: n.attrs.e }))
    .sort((a, b) => a.t - b.t);
  if (!keys.length) return fallback;
  if (p <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (p <= b.t) {
      const q = ease(b.e, (p - a.t) / (b.t - a.t || 1));
      return a.v.map((v, j) => v + (b.v[j] - v) * q);
    }
  }
  return keys[keys.length - 1].v;
}

function getEffects(layer, suffix) {
  return (layer.kids || []).filter((n) => n.tag === 'effect' && n.attrs.id && n.attrs.id.endsWith(suffix));
}

function getEffect(layer, suffix) {
  return (layer.kids || []).find((n) => n.tag === 'effect' && n.attrs.id && n.attrs.id.endsWith(suffix)) || null;
}

function getProp(node, name, p, fallback) {
  if (!node || !node.kids) return fallback;
  const found = node.kids.find((n) => n.tag === 'property' && n.attrs.name === name);
  return found ? evalValue(found, p, fallback) : fallback;
}

function parseColorRgba(hex) {
  const h = hex || '#ffffffff';
  const a = parseInt(h.slice(1, 3), 16) / 255;
  const r = parseInt(h.slice(3, 5), 16);
  const g = parseInt(h.slice(5, 7), 16);
  const b = parseInt(h.slice(7, 9), 16);
  return { r: r, g: g, b: b, a: a };
}

function parseColor(hex) {
  const c = parseColorRgba(hex);
  return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + c.a.toFixed(3) + ')';
}

function timingOf(layer, t) {
  const start = Number(layer.attrs.startTime || 0);
  const end = Number(layer.attrs.endTime || 0);
  const p = (t - start) / (end - start || 1);
  return { on: t >= start && t < end, p: p < 0 ? 0 : p > 1 ? 1 : p, start: start, localMs: t - start };
}

function opacityOf(layer, p) {
  const tr = child(layer, 'transform');
  return evalValue(child(tr, 'opacity'), p, [1])[0];
}

function oscOffset(layer, sec, p) {
  const list = getEffects(layer, '.oscillate3').concat(getEffects(layer, '.oscillate'));
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < list.length; i++) {
    const ef = list[i];
    const angle = (getProp(ef, 'angle', p, [0])[0] * Math.PI) / 180;
    const freq = getProp(ef, 'freq', p, [0.25])[0];
    const mag = getProp(ef, 'mag', p, [0])[0];
    const phase = getProp(ef, 'phase', p, [0])[0];
    const d = Math.sin(sec * freq * Math.PI * 2 + phase * Math.PI * 2) * mag;
    dx += Math.cos(angle) * d;
    dy += Math.sin(angle) * d;
  }
  return [dx, dy];
}

function swingRotation(layer, sec, p) {
  const list = getEffects(layer, '.swing').concat(getEffects(layer, '.swing2'));
  let dr = 0;
  for (let i = 0; i < list.length; i++) {
    const ef = list[i];
    const freq = getProp(ef, 'freq', p, [0.5])[0];
    const a1 = getProp(ef, 'a1', p, [-15])[0];
    const a2 = getProp(ef, 'a2', p, [15])[0];
    const phase = getProp(ef, 'phase', p, [0])[0];
    const s = 0.5 + 0.5 * Math.sin(sec * freq * Math.PI * 2 + phase * Math.PI * 2);
    dr += a1 + (a2 - a1) * s;
  }
  return dr;
}

function resolveRawWorld(layer, byId, t) {
  const chain = [];
  let cur = layer;
  let guard = 0;
  while (cur && guard < 12) {
    chain.push(cur);
    cur = cur.attrs && cur.attrs.parent ? byId.get(cur.attrs.parent) : null;
    guard++;
  }
  chain.reverse();

  const sec = t / 1000;
  let wx = 0;
  let wy = 0;
  let wz = 0;
  let wr = 0;
  let wsx = 1;
  let wsy = 1;
  let usePerspective = false;
  let leafPiv = [0, 0];

  for (let i = 0; i < chain.length; i++) {
    const node = chain[i];
    const isLeaf = i === chain.length - 1;
    if (node.attrs && node.attrs.type === 'perspective') usePerspective = true;
    const tm = timingOf(node, t);
    const tr = child(node, 'transform');
    const loc = evalValue(child(tr, 'location'), tm.p, [0, 0, 0]);
    const piv = evalValue(child(tr, 'pivot'), tm.p, [0, 0]);
    const rot = evalValue(child(tr, 'rotation'), tm.p, [0])[0] + swingRotation(node, sec, tm.p);
    const scl = evalValue(child(tr, 'scale'), tm.p, [1, 1]);
    const osc = oscOffset(node, sec, tm.p);

    if (isLeaf) leafPiv = [piv[0] || 0, piv[1] || 0];

    const lx = (loc[0] || 0) + osc[0] + (isLeaf ? leafPiv[0] : 0);
    const ly = (loc[1] || 0) + osc[1] + (isLeaf ? leafPiv[1] : 0);
    const lz = loc[2] || 0;

    if (i === 0) {
      wx = lx;
      wy = ly;
      wz = lz;
      wr = rot;
      wsx = scl[0];
      wsy = scl[1];
    } else {
      const rad = (wr * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const rx = (lx * wsx) * cos - (ly * wsy) * sin;
      const ry = (lx * wsx) * sin + (ly * wsy) * cos;
      wx += rx;
      wy += ry;
      wz += lz;
      wr += rot;
      wsx *= scl[0];
      wsy *= scl[1];
    }
  }
  return { x: wx, y: wy, z: wz, r: wr, sx: wsx, sy: wsy, px: leafPiv[0], py: leafPiv[1], usePerspective: usePerspective };
}

function resolveActiveCamera(layers, byId, t) {
  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i];
    if (layer.tag !== 'camera' || layer.attrs.hidden === 'true') continue;
    const tm = timingOf(layer, t);
    if (!tm.on) continue;
    const wt = resolveRawWorld(layer, byId, t);
    const fov = getProp(layer, 'fov', tm.p, [CONFIG.fovDeg])[0];
    return { x: wt.x, y: wt.y, z: wt.z, r: wt.r, fov: fov || CONFIG.fovDeg };
  }
  return null;
}

function resolveWorldTransform(layer, byId, t, sceneW, sceneH, cam) {
  const raw = resolveRawWorld(layer, byId, t);

  let wx = raw.x;
  let wy = raw.y;
  let wz = raw.z;
  let wr = raw.r;
  let fovDeg = CONFIG.fovDeg;

  if (cam) {
    fovDeg = cam.fov || CONFIG.fovDeg;
    let dx = wx - cam.x;
    let dy = wy - cam.y;
    if (cam.r) {
      const rad = (-cam.r * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const rx = dx * cos - dy * sin;
      const ry = dx * sin + dy * cos;
      dx = rx;
      dy = ry;
    }
    wx = sceneW / 2 + dx;
    wy = sceneH / 2 + dy;
    wz = wz - cam.z;
    wr = wr - cam.r;
  }

  let screenX = wx;
  let screenY = wy;
  let perspScale = 1;

  if (cam || raw.usePerspective || Math.abs(wz) > 1) {
    const halfFov = (fovDeg * Math.PI) / 360;
    const focal = sceneW / (2 * Math.tan(halfFov));
    const denom = focal + wz;
    if (denom <= 25) return null;
    perspScale = focal / denom;
    const cx = sceneW / 2;
    const cy = sceneH / 2;
    screenX = cx + (wx - cx) * perspScale;
    screenY = cy + (wy - cy) * perspScale;
  }

  return {
    x: screenX,
    y: screenY,
    r: wr,
    sx: raw.sx * perspScale,
    sy: raw.sy * perspScale,
    px: raw.px,
    py: raw.py
  };
}

function quatTo2dMatrix(q) {
  let x = q[0] || 0;
  let y = q[1] || 0;
  let z = q[2] || 0;
  let w = q[3] !== undefined ? q[3] : 1;
  const len = Math.sqrt(x * x + y * y + z * z + w * w) || 1;
  x /= len; y /= len; z /= len; w /= len;
  const a = 1 - 2 * (y * y + z * z);
  const b = 2 * (x * y + z * w);
  const c = 2 * (x * y - z * w);
  const d = 1 - 2 * (x * x + z * z);
  const ex = 2 * (x * z + y * w);
  const ey = 2 * (y * z - x * w);
  return { a: a, b: b, c: c, d: d, ex: ex, ey: ey };
}

function makeChromaKeyed(img, keyHex, threshold, feather) {
  const c = createCanvas(img.width, img.height);
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const id = ctx.getImageData(0, 0, c.width, c.height);
  const data = id.data;
  const kc = parseColorRgba(keyHex || '#ffffffff');
  const thr = Math.max(0.11, threshold || 0.08);
  const fea = Math.max(0.05, feather || 0.05);
  const maxDist = 441.67295593;
  for (let i = 0; i < data.length; i += 4) {
    const dr = data[i] - kc.r;
    const dg = data[i + 1] - kc.g;
    const db = data[i + 2] - kc.b;
    const d = Math.sqrt(dr * dr + dg * dg + db * db) / maxDist;
    if (d <= thr) {
      data[i + 3] = 0;
    } else if (d < thr + fea) {
      const k = (d - thr) / fea;
      data[i + 3] = Math.round(data[i + 3] * k);
    }
  }
  ctx.putImageData(id, 0, 0);
  return c;
}

function makeSolidTinted(img, fillHex) {
  const c = createCanvas(img.width, img.height);
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = parseColor(fillHex || '#ff000000');
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

function drawImageCover(ctx, img, w, h) {
  const iw = img.width || 1;
  const ih = img.height || 1;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}


function drawShapeLayer(ctx, layer, tm, env) {
  const p = tm.p;
  const shapeType = layer.attrs.s || '.rect';
  const fillType = layer.attrs.fillType || 'color';
  const strokeNode = child(layer, 'stroke');

  if (shapeType === '.wideline') {
    const end = getProp(layer, 'end', p, [200, 0]);
    const lw = getProp(layer, 'lineWidth', p, [2])[0];
    const fn = child(layer, 'fillColor');
    ctx.strokeStyle = parseColor(fn && fn.attrs ? fn.attrs.value : '#ffffffff');
    ctx.lineWidth = Math.max(1.5, lw * 2);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(end[0], end[1]);
    ctx.stroke();
    return;
  }

  const size = getProp(layer, 'size', p, null);
  if (!size) {
    const d = child(layer, 'path');
    if (d && d.attrs && d.attrs.d) {
      const p2d = new Path2D(d.attrs.d);
      if (fillType !== 'none') {
        const fn = child(layer, 'fillColor');
        ctx.fillStyle = parseColor(fn && fn.attrs ? fn.attrs.value : '#ffffffff');
        ctx.fill(p2d);
      }
      if (strokeNode) {
        const scNode = child(strokeNode, 'color');
        const swNode = child(strokeNode, 'size');
        ctx.strokeStyle = parseColor(scNode && scNode.attrs ? scNode.attrs.value : '#ffffffff');
        ctx.lineWidth = swNode && swNode.attrs ? Number(swNode.attrs.value || 4) : 4;
        ctx.stroke(p2d);
      }
    }
    return;
  }

  const w = size[0] * 2;
  const h = size[1] * 2;

  if (fillType === 'media') {
    let img = null;
    const vidUri = layer.attrs.fillVideo || '';
    const imgUri = layer.attrs.fillImage || '';

    if (vidUri && env.renderProceduralVideo) {
      const speed = Number(layer.attrs.speed || 1);
      const inMs = Number(layer.attrs.inTime || 0);
      const mediaSec = Math.max(0, (tm.localMs * speed + inMs) / 1000);
      img = env.renderProceduralVideo(vidUri, mediaSec);
    } else if (imgUri && env.mediaMap.has(imgUri)) {
      img = env.mediaMap.get(imgUri);
    }
    if (!img) return;

    const chroma = getEffect(layer, '.chromakey');
    const solid = getEffect(layer, '.solidcolor');
    if ((chroma || solid) && imgUri) {
      const cacheKey = imgUri + (chroma ? ':ck' : '') + (solid ? ':sc' : '');
      if (env.fxCache.has(cacheKey)) {
        img = env.fxCache.get(cacheKey);
      } else {
        if (chroma) {
          const keyNode = (chroma.kids || []).find((n) => n.tag === 'property' && n.attrs.name === 'keyColor');
          const thr = getProp(chroma, 'threshold', 0, [0.08])[0];
          const fea = getProp(chroma, 'feather', 0, [0.05])[0];
          img = makeChromaKeyed(img, keyNode ? keyNode.attrs.value : '#ffffffff', thr, fea);
        }
        if (solid) {
          const colNode = (solid.kids || []).find((n) => n.tag === 'property' && n.attrs.name === 'color');
          img = makeSolidTinted(img, colNode ? colNode.attrs.value : '#ff000000');
        }
        env.fxCache.set(cacheKey, img);
      }
    }
    drawImageCover(ctx, img, w, h);
    return;
  }

  let fillStyle = null;
  if (fillType === 'gradient') {
    const gr = child(layer, 'gradient');
    const scHex = gr && gr.attrs ? gr.attrs.startColor : '#ffffffff';
    const ecHex = gr && gr.attrs ? gr.attrs.endColor : '#ff000000';
    const st = gr && gr.attrs && gr.attrs.start ? nums(gr.attrs.start) : [0, 0];
    const en = gr && gr.attrs && gr.attrs.end ? nums(gr.attrs.end) : [1, 1];
    const g = ctx.createLinearGradient(
      -w / 2 + st[0] * w,
      -h / 2 + st[1] * h,
      -w / 2 + en[0] * w,
      -h / 2 + en[1] * h
    );
    g.addColorStop(0, parseColor(scHex));
    g.addColorStop(1, parseColor(ecHex));
    fillStyle = g;
  } else if (fillType !== 'none') {
    const fillNode = child(layer, 'fillColor');
    fillStyle = parseColor(fillNode && fillNode.attrs ? fillNode.attrs.value : '#ffffffff');
  }

  if (shapeType === '.circle') {
    ctx.beginPath();
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (shapeType === '.roundrect') {
    const rad = getProp(layer, 'cornerRadius', p, [20])[0];
    drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, rad);
  } else if (shapeType === '.triangle') {
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(w / 2, h / 2);
    ctx.lineTo(-w / 2, h / 2);
    ctx.closePath();
  } else {
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
  }

  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeNode) {
    const scNode = child(strokeNode, 'color');
    const swNode = child(strokeNode, 'size');
    ctx.strokeStyle = parseColor(scNode && scNode.attrs ? scNode.attrs.value : '#ffffffff');
    ctx.lineWidth = swNode && swNode.attrs ? Number(swNode.attrs.value || 4) : 4;
    ctx.stroke();
  }
}


function drawTextLayer(ctx, layer, p, env) {
  const fontAttr = String(layer.attrs.font || '');
  const family = (env.fontMap && env.fontMap.get(fontAttr)) || 'IntroVidFallback, sans-serif';
  const isItalic = /italic/i.test(fontAttr);
  const rawSize = Number(layer.attrs.size || 18);
  let px = rawSize * 2.55;
  const align = layer.attrs.align || 'center';
  const fillNode = child(layer, 'fillColor');
  const strokeNode = child(layer, 'stroke');
  const contentNode = child(layer, 'content');
  const text = contentNode ? contentNode.text : '';
  if (!text) return;

  const lines = text.split(/\r?\n/);
  const wrapW = Number(layer.attrs.wrapWidth || 0);
  const maxW = wrapW > 0 ? Math.max(wrapW * 1.15, env.sceneW * 0.85) : env.sceneW * 0.88;

  const stylePrefix = isItalic ? 'italic bold ' : 'bold ';
  ctx.font = stylePrefix + px.toFixed(1) + 'px ' + family;
  let widest = 0;
  for (let i = 0; i < lines.length; i++) {
    const mw = ctx.measureText(lines[i]).width;
    if (mw > widest) widest = mw;
  }
  if (widest > maxW && widest > 1) {
    px = px * (maxW / widest);
    ctx.font = stylePrefix + px.toFixed(1) + 'px ' + family;
  }

  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const fillStyle = parseColor(fillNode && fillNode.attrs ? fillNode.attrs.value : '#ffffffff');
  const lineH = px * 1.22;
  const y0 = -((lines.length - 1) * lineH) / 2;

  for (let i = 0; i < lines.length; i++) {
    const ly = y0 + i * lineH;
    if (strokeNode) {
      const scNode = child(strokeNode, 'color');
      const swNode = child(strokeNode, 'size');
      ctx.strokeStyle = parseColor(scNode && scNode.attrs ? scNode.attrs.value : '#ff000000');
      ctx.lineWidth = (swNode && swNode.attrs ? Number(swNode.attrs.value || 4) : 4) * 1.6;
      ctx.lineJoin = 'round';
      ctx.strokeText(lines[i], 0, ly);
    }
    ctx.fillStyle = fillStyle;
    ctx.fillText(lines[i], 0, ly);
  }
}

function createPool(w, h) {
  const free = [];
  return {
    get() {
      const canvas = free.pop() || createCanvas(w, h);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.filter = 'none';
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';
      ctx.clearRect(0, 0, w, h);
      return { canvas: canvas, ctx: ctx };
    },
    put(item) {
      free.push(item.canvas);
    }
  };
}

function mapBlendMode(blend) {
  if (blend === 'screen') return 'screen';
  if (blend === 'add' || blend === 'linear-dodge') return 'lighter';
  if (blend === 'multiply') return 'multiply';
  if (blend === 'overlay') return 'overlay';
  if (blend === 'soft-overlay' || blend === 'soft-light') return 'soft-light';
  if (blend === 'darken') return 'darken';
  if (blend === 'lighten') return 'lighten';
  if (blend === 'difference') return 'difference';
  if (blend === 'mask') return 'destination-in';
  if (blend === 'exclude') return 'destination-out';
  return 'source-over';
}

function innerHasMask(inner) {
  if (!inner || !inner.kids) return false;
  for (let i = 0; i < inner.kids.length; i++) {
    const b = inner.kids[i].attrs && inner.kids[i].attrs.blending;
    if (b === 'mask' || b === 'exclude') return true;
  }
  return false;
}

function drawScene(ctx, scene, time, env, outW, outH, isInner) {
  const sceneW = Number(scene.attrs.width || 720);
  const sceneH = Number(scene.attrs.height || 1280);
  const total = Number(scene.attrs.totalTime || 3865);
  const t = (isInner || scene.attrs.retime === 'freeze')
    ? Math.max(0, Math.min(time, total - 1))
    : time;
  const layers = scene.kids.filter((n) => LAYERS.has(n.tag));
  const byId = new Map(layers.map((n) => [n.attrs.id, n]));
  const cam = isInner ? null : resolveActiveCamera(layers, byId, t);

  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i];
    if (layer.tag === 'nullobj' || layer.tag === 'camera' || layer.attrs.hidden === 'true') continue;
    const tm = timingOf(layer, t);
    if (!tm.on) continue;

    let alpha = opacityOf(layer, tm.p);
    const blink = getEffect(layer, '.blink2');
    if (blink) {
      const freq = getProp(blink, 'freq', tm.p, [4])[0];
      if (Math.sin((t / 1000) * freq * Math.PI * 2) < 0) alpha = 0;
    }
    if (alpha <= 0.004) continue;

    const lift = getEffect(layer, '.lift');
    if (lift && !isInner) {
      const snap = env.pool.get();
      snap.ctx.drawImage(ctx.canvas, 0, 0);
      const tile = getEffect(layer, '.tile');
      const sat = getEffect(layer, '.satvib');
      const tileScale = tile ? getProp(tile, 'scale', tm.p, [1])[0] : 1;
      const satVal = sat ? getProp(sat, 'saturation', tm.p, [0])[0] : 0;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = alpha;
      if (satVal <= -0.5) ctx.filter = 'grayscale(100%)';
      const invS = tileScale > 0.05 ? (1 / tileScale) : 1;
      ctx.translate(outW / 2, outH / 2);
      ctx.scale(invS, invS);
      ctx.drawImage(snap.canvas, -outW / 2, -outH / 2);
      ctx.restore();
      env.pool.put(snap);
      continue;
    }

    const wt = resolveWorldTransform(layer, byId, t, sceneW, sceneH, cam);
    if (!wt) continue;

    const blur = getEffect(layer, '.gaussianblur') || getEffect(layer, '.directionalblur');
    const glow = getEffect(layer, '.glow') || getEffect(layer, '.outerglow') || getEffect(layer, '.edgeglow');
    const extrude = getEffect(layer, '.extrude');
    const shadowNode = child(layer, 'shadow');
    const blend = layer.attrs.blending || '';
    const isGroup = layer.tag === 'embedScene';
    const inner = isGroup ? child(layer, 'scene') : null;
    const hasMask = isGroup && innerHasMask(inner);

    let blurPx = 0;
    if (blur) {
      const str = getProp(blur, 'strength', tm.p, [0])[0];
      if (str > 0.001) blurPx = Math.min(48, str * 48 * env.scaleK);
    }

    const needsBuffer = Boolean(blurPx > 0.5 || blend || glow || hasMask || extrude || (isGroup && (alpha < 0.99 || shadowNode)));
    const buf = needsBuffer ? env.pool.get() : null;
    const target = buf ? buf.ctx : ctx;

    target.save();
    if (buf) target.setTransform(ctx.getTransform());
    target.translate(wt.x, wt.y);
    if (wt.r) target.rotate((wt.r * Math.PI) / 180);
    if (extrude) {
      const q = getProp(extrude, 'orient', tm.p, [0, 0, 0, 1]);
      const m = quatTo2dMatrix(q);
      target.transform(m.a, m.b, m.c, m.d, 0, 0);
    }
    target.scale(wt.sx, wt.sy);
    if (wt.px || wt.py) target.translate(-wt.px, -wt.py);

    if (shadowNode && !buf) {
      const sSizeNode = child(shadowNode, 'size');
      const sSize = sSizeNode && sSizeNode.attrs ? Number(sSizeNode.attrs.value || 14) : 14;
      target.shadowColor = 'rgba(0,0,0,0.62)';
      target.shadowBlur = sSize * 1.5 * env.scaleK;
      target.shadowOffsetX = 0;
      target.shadowOffsetY = sSize * 0.25 * env.scaleK;
    }

    if (!buf) target.globalAlpha *= alpha;

    if (isGroup && inner) {
      const iw = Number(inner.attrs.width || sceneW);
      const ih = Number(inner.attrs.height || sceneH);
      const innerT = t - tm.start + Number(layer.attrs.inTime || 0);
      target.translate(-iw / 2, -ih / 2);
      drawScene(target, inner, innerT, env, outW, outH, true);
    } else if (layer.tag === 'shape') {
      drawShapeLayer(target, layer, tm, env);
    } else if (layer.tag === 'text') {
      drawTextLayer(target, layer, tm.p, env);
    }
    target.restore();

    if (buf) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = alpha;
      ctx.globalCompositeOperation = mapBlendMode(blend);
      if (blurPx > 0.5) ctx.filter = 'blur(' + blurPx.toFixed(1) + 'px)';
      if (glow) {
        const gColNode = (glow.kids || []).find((n) => n.tag === 'property' && (n.attrs.name === 'color' || n.attrs.name === 'fillColor'));
        const gRad = getProp(glow, 'radius', tm.p, [14])[0];
        ctx.shadowColor = parseColor(gColNode ? gColNode.attrs.value : '#ff0088ff');
        ctx.shadowBlur = Math.min(42, gRad * 1.4 * env.scaleK);
      } else if (shadowNode) {
        const sSizeNode = child(shadowNode, 'size');
        const sSize = sSizeNode && sSizeNode.attrs ? Number(sSizeNode.attrs.value || 14) : 14;
        ctx.shadowColor = 'rgba(0,0,0,0.62)';
        ctx.shadowBlur = sSize * 1.5 * env.scaleK;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = sSize * 0.25 * env.scaleK;
      }
      ctx.drawImage(buf.canvas, 0, 0);
      ctx.restore();
      env.pool.put(buf);
    }
  }
}

function applyNameTexts(scene, nameParts) {
  if (!nameParts || !nameParts.length) return 0;
  const textNodes = collectNodes(scene, (n) => n.tag === 'text');
  const uniqueOriginals = [];
  for (let i = 0; i < textNodes.length; i++) {
    const c = child(textNodes[i], 'content');
    const orig = c ? String(c.text || '').trim() : '';
    if (orig && uniqueOriginals.indexOf(orig) === -1) uniqueOriginals.push(orig);
  }
  let replaced = 0;
  for (let i = 0; i < textNodes.length; i++) {
    const c = child(textNodes[i], 'content');
    if (!c) continue;
    const orig = String(c.text || '').trim();
    if (nameParts.length === 1) {
      c.text = nameParts[0];
      replaced++;
    } else {
      const idx = uniqueOriginals.indexOf(orig);
      c.text = nameParts[(idx >= 0 ? idx : i) % nameParts.length];
      replaced++;
    }
  }
  return replaced;
}



async function renderIntroVid3(options) {
  const bundle = buildStandaloneBundle();
  const scene = parseXml(bundle.xml);
  if (!scene) throw new Error('XML preset tidak valid.');

  const replacedTexts = applyNameTexts(scene, options.nameParts);
  const sceneW = Number(scene.attrs.width || 720);
  const sceneH = Number(scene.attrs.height || 1280);
  const ratio = Math.min(1, CONFIG.maxSide / Math.max(sceneW, sceneH));
  const outW = Math.max(2, Math.round((sceneW * ratio) / 2) * 2);
  const outH = Math.max(2, Math.round((sceneH * ratio) / 2) * 2);
  const fps = CONFIG.fps;
  const scaleK = outW / sceneW;
  const totalMs = Math.max(1000, Math.min(60000, Number(scene.attrs.totalTime || 3865)));
  const totalFrames = Math.floor((totalMs / 1000) * fps);

  const env = {
    mediaMap: bundle.images,
    renderProceduralVideo: bundle.renderProceduralVideo,
    fontMap: bundle.fontMap,
    fxCache: new Map(),
    pool: createPool(outW, outH),
    scaleK: scaleK,
    sceneW: sceneW,
    sceneH: sceneH
  };

  const canvas = createCanvas(outW, outH);
  const ctx = canvas.getContext('2d');
  const stamp = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  const outPath = path.join(os.tmpdir(), 'introvid3_' + stamp + '.mp4');
  const tempAudios = [];
  const audioTracks = [];
  let audioMode = 'procedural';

  if (options.audioBuffer && options.audioBuffer.length) {
    const p = path.join(os.tmpdir(), 'introvid3_aud_user_' + stamp + '.mp4');
    fs.writeFileSync(p, options.audioBuffer);
    tempAudios.push(p);
    audioTracks.push({ path: p, delayMs: 0, inMs: 0, outMs: 0, gain: 1 });
    audioMode = 'custom';
  } else {
    const audioLayers = collectNodes(scene, (n) => n.tag === 'audio' && n.attrs.hidden !== 'true');
    for (let i = 0; i < audioLayers.length; i++) {
      const al = audioLayers[i];
      const src = String(al.attrs.src || '').replace(/^amproj:/, '');
      const localPath = src ? findLocalAudioFile(src) : null;
      if (!localPath) continue;
      const gainNode = child(al, 'gain');
      const gainVal = gainNode && gainNode.attrs && gainNode.attrs.value !== undefined ? Number(gainNode.attrs.value) : 1;
      audioTracks.push({
        path: localPath,
        delayMs: Math.max(0, Math.round(Number(al.attrs.startTime || 0))),
        inMs: Math.max(0, Number(al.attrs.inTime || 0)),
        outMs: Math.max(0, Number(al.attrs.outTime || 0)),
        gain: isNaN(gainVal) ? 1 : gainVal
      });
    }
    if (audioTracks.length > 0) {
      audioMode = 'local';
    } else {
      const wavPath = path.join(os.tmpdir(), 'introvid3_sfx_' + stamp + '.wav');
      fs.writeFileSync(wavPath, generateProceduralIntroAudioWav(totalMs));
      tempAudios.push(wavPath);
      audioTracks.push({ path: wavPath, delayMs: 0, inMs: 0, outMs: 0, gain: 1 });
      audioMode = 'procedural';
    }
  }

  const ffArgs = [
    '-y', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba',
    '-s', outW + 'x' + outH, '-r', String(fps), '-i', '-'
  ];

  if (audioTracks.length >= 1) {
    const filters = [];
    const labels = [];
    for (let i = 0; i < audioTracks.length; i++) {
      const trk = audioTracks[i];
      ffArgs.push('-i', trk.path);
      const lbl = '[a' + i + ']';
      labels.push(lbl);
      const chain = [];
      if (trk.outMs > trk.inMs) {
        chain.push('atrim=start=' + (trk.inMs / 1000).toFixed(3) + ':end=' + (trk.outMs / 1000).toFixed(3));
        chain.push('asetpts=PTS-STARTPTS');
      }
      if (Math.abs(trk.gain - 1) > 0.05) {
        chain.push('volume=' + trk.gain.toFixed(2));
      }
      if (trk.delayMs > 0) {
        chain.push('adelay=' + trk.delayMs + '|' + trk.delayMs);
      }
      if (!chain.length) chain.push('anull');
      filters.push('[' + (i + 1) + ':a]' + chain.join(',') + lbl);
    }
    if (audioTracks.length === 1) {
      ffArgs.push('-filter_complex', filters[0], '-map', '0:v:0', '-map', labels[0], '-c:a', 'aac', '-b:a', '128k', '-shortest');
    } else {
      filters.push(labels.join('') + 'amix=inputs=' + audioTracks.length + ':duration=longest:normalize=0[aout]');
      ffArgs.push('-filter_complex', filters.join(';'), '-map', '0:v:0', '-map', '[aout]', '-c:a', 'aac', '-b:a', '128k', '-shortest');
    }
  }

  ffArgs.push(
    '-c:v', 'libx264', '-preset', CONFIG.preset, '-crf', String(CONFIG.crf),
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outPath
  );

  const ffmpeg = spawn(await findFfmpeg(), ffArgs);
  let stderr = '';
  ffmpeg.stderr.on('data', (d) => { stderr += d; });
  ffmpeg.stdin.on('error', () => {});

  const done = new Promise((resolve, reject) => {
    ffmpeg.on('error', reject);
    ffmpeg.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr.trim() || 'ffmpeg gagal (exit ' + code + ')'));
    });
  });
  done.catch(() => {});

  try {
    const bg = parseColor(scene.attrs.bgcolor || '#ff000000');
    for (let i = 0; i < totalFrames && ffmpeg.exitCode === null; i++) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, outW, outH);
      ctx.save();
      ctx.scale(scaleK, scaleK);
      drawScene(ctx, scene, (i * 1000) / fps, env, outW, outH, false);
      ctx.restore();

      const ok = ffmpeg.stdin.write(Buffer.from(canvas.data()));
      if (!ok) {
        await Promise.race([new Promise((r) => ffmpeg.stdin.once('drain', r)), done]);
      }
      if (i % 15 === 0) await new Promise((r) => setImmediate(r));
    }
    ffmpeg.stdin.end();
    await done;
    return {
      buffer: fs.readFileSync(outPath),
      stats: {
        width: outW,
        height: outH,
        durationSec: (totalMs / 1000).toFixed(1),
        replacedTexts: replacedTexts,
        audioMode: audioMode
      }
    };
  } finally {
    ffmpeg.kill();
    try { if (fs.existsSync(outPath)) fs.unlinkSync(outPath); } catch (_err) {}
    for (let i = 0; i < tempAudios.length; i++) {
      try { if (fs.existsSync(tempAudios[i])) fs.unlinkSync(tempAudios[i]); } catch (_err) {}
    }
  }
}

function parseArgs(rawText) {
  const nameParts = String(rawText || '')
    .trim()
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
  return { nameParts: nameParts };
}

let renderQueue = Promise.resolve();

const handler = async (m, ctx = {}) => {
  const sock = ctx.sock || ctx.conn || null;
  const prefix = ctx.prefix || ctx.usedPrefix || m.prefix || '.';
  const cmd = ctx.command || m.command || 'introvid3';
  const rawText = String(ctx.text !== undefined ? ctx.text : (m.text || '')).trim();
  const parsed = parseArgs(rawText);

  if (!parsed.nameParts.length) {
    await react(sock, m, '🌿');
    return reply(sock, m, nahidaText(
      'Kirim nama yang ingin dimasukkan ke video intro 3. Semua elemen jam, pecahan 3D, dan audio sudah dibuat mandiri tanpa link eksternal.',
      [
        ['Format', prefix + cmd + ' <nama>'],
        ['Contoh', prefix + cmd + ' Nahida'],
        ['Audio custom', 'Reply audio/video dengan ' + prefix + cmd + ' <nama>']
      ],
      'INTROVID 3'
    ));
  }

  await react(sock, m, '⏳');
  await reply(sock, m, nahidaText(
    'Aku sedang merender video intro 3 mandiri dengan efek jam dan pecahan 3D, tunggu sebentar ya.',
    [
      ['Nama', parsed.nameParts.join(' | ')],
      ['Mode', '100% lokal (offline)']
    ],
    'INTROVID 3'
  ));

  const task = renderQueue.then(async () => {
    const audioBuffer = await extractQuotedAudio(m);
    const result = await renderIntroVid3({
      nameParts: parsed.nameParts,
      audioBuffer: audioBuffer
    });
    const caption = nahidaText(
      'Video intro 3 kamu sudah siap.',
      [
        ['Nama', parsed.nameParts.join(' | ')],
        ['Resolusi', result.stats.width + 'x' + result.stats.height + ' @ ' + CONFIG.fps + 'fps'],
        ['Durasi', result.stats.durationSec + ' detik'],
        ['Audio', result.stats.audioMode]
      ],
      'INTROVID 3'
    );
    await sock.sendMessage(
      m.chat,
      { video: result.buffer, mimetype: 'video/mp4', caption: caption },
      { quoted: resolveQuoted(m) }
    );
    await react(sock, m, '✅');
  }).catch(async (err) => {
    await react(sock, m, '❌');
    await reply(sock, m, nahidaText(
      'Maaf ya, render introvid 3 belum berhasil.',
      [['Alasan', err && err.message ? err.message : String(err)]],
      'INTROVID 3'
    ));
  });

  renderQueue = task.catch(() => {});
  return task;
};

handler.help = ['introvid3 <nama>'];
handler.tags = ['maker'];
handler.command = ['introvid3'];

export default handler;
