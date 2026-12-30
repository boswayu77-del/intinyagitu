/*
 * Name = Intro 4 Ya gitu
 * Creator = Sinjuganteng
 * Bot = NAHIDA AU
 * Note = jgn hps wm buat g mdh
*/

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import zlib from 'node:zlib';
import { spawn, spawnSync } from 'node:child_process';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import canvasPkg from '@napi-rs/canvas';

const { createCanvas, GlobalFonts, loadImage, Path2D } = canvasPkg;

const CONFIG = {
  shareUser: 'X6yP3RW2LTQr07NKDmE7CZCcmwq2',
  sharePackage: 'Bw5yR2N4Wo-3905b6e60a451a44',
  shareUrl: 'https://alightcreative.com/am/share/u/X6yP3RW2LTQr07NKDmE7CZCcmwq2/p/Bw5yR2N4Wo-3905b6e60a451a44',
  shareApiBase: 'https://am.zervida.my.id/api/link',
  fontFallbackUrl: 'https://raw.githubusercontent.com/boswayu77-del/intinyagitu/main/gatau%20intinya%20gitu/assets/texgyreheros-bold.otf',
  maxSide: 960,
  fps: 30,
  crf: 21,
  preset: 'veryfast',
  fovDeg: 50
};

const LAYERS = new Set(['embedScene', 'shape', 'image', 'video', 'text', 'nullobj', 'camera']);
const CACHE_DIR = path.join(os.tmpdir(), 'introvid4_cache_' + CONFIG.sharePackage.slice(0, 10));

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

function isPrivateIp(ip) {
  const v = net.isIP(ip);
  if (v === 4) {
    const p = ip.split('.').map(Number);
    if (p[0] === 10 || p[0] === 127 || p[0] === 0) return true;
    if (p[0] === 169 && p[1] === 254) return true;
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
    if (p[0] === 192 && p[1] === 168) return true;
    if (p[0] === 100 && p[1] >= 64 && p[1] <= 127) return true;
    return false;
  }
  if (v === 6) {
    const low = ip.toLowerCase();
    return low === '::1' || low === '::' || low.startsWith('fc') || low.startsWith('fd') || low.startsWith('fe80');
  }
  return true;
}

function safeLookup(hostname, options, cb) {
  const opts = typeof options === 'object' ? Object.assign({}, options, { all: true }) : { all: true };
  dns.lookup(hostname, opts, (err, list) => {
    if (err) return cb(err);
    const valid = (list || []).filter((item) => !isPrivateIp(item.address));
    if (!valid.length) return cb(new Error('Host tidak diizinkan.'));
    if (typeof options === 'object' && options && options.all) return cb(null, valid);
    return cb(null, valid[0].address, valid[0].family);
  });
}

function requestUrl(url, opts, redirects) {
  const o = opts || {};
  const depth = redirects || 0;
  return new Promise((resolve, reject) => {
    if (depth > 6) return reject(new Error('Terlalu banyak redirect.'));
    let parsed;
    try {
      parsed = new URL(url);
    } catch (_err) {
      return reject(new Error('URL tidak valid.'));
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return reject(new Error('Protokol URL harus http atau https.'));
    }
    const client = parsed.protocol === 'https:' ? https : http;
    const method = o.method || 'GET';
    const headers = Object.assign({
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': o.accept || '*/*'
    }, o.headers || {});
    let bodyBuf = null;
    if (o.body !== undefined && o.body !== null) {
      bodyBuf = Buffer.isBuffer(o.body) ? o.body : Buffer.from(String(o.body), 'utf8');
      headers['Content-Length'] = String(bodyBuf.length);
    }
    const req = client.request({
      protocol: parsed.protocol,
      hostname: parsed.hostname,
      port: parsed.port || undefined,
      path: parsed.pathname + parsed.search,
      method: method,
      lookup: safeLookup,
      headers: headers
    }, (res) => {
      const status = res.statusCode || 0;
      if (status >= 300 && status < 400 && res.headers.location) {
        res.resume();
        const nextUrl = new URL(res.headers.location, url).toString();
        const nextOpts = status === 303 ? Object.assign({}, o, { method: 'GET', body: null }) : o;
        return resolve(requestUrl(nextUrl, nextOpts, depth + 1));
      }
      const chunks = [];
      let total = 0;
      res.on('data', (chunk) => {
        total += chunk.length;
        if (total > 100 * 1024 * 1024) {
          req.destroy();
          reject(new Error('Ukuran unduhan melebihi batas.'));
          return;
        }
        chunks.push(chunk);
      });
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        if (status < 200 || status >= 300) {
          return reject(new Error('HTTP ' + status + ' saat mengunduh ' + parsed.hostname));
        }
        resolve(buf);
      });
    });
    req.setTimeout(o.timeout || 25000, () => {
      req.destroy(new Error('Waktu unduh habis.'));
    });
    req.on('error', reject);
    if (bodyBuf) req.write(bodyBuf);
    req.end();
  });
}

function downloadUrl(url, accept, redirects) {
  return requestUrl(url, { method: 'GET', accept: accept || '*/*' }, redirects || 0);
}

function sniffImage(b) {
  if (!b || b.length < 12) return false;
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return true;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return true;
  if (b.slice(0, 4).toString('ascii') === 'RIFF' && b.slice(8, 12).toString('ascii') === 'WEBP') return true;
  if (b.slice(0, 3).toString('ascii') === 'GIF') return true;
  return false;
}

function extractXmlFromZip(buf) {
  if (!buf || buf.length < 30) return null;
  if (buf.readUInt32LE(0) !== 0x04034b50) return null;
  let off = 0;
  while (off + 30 < buf.length && buf.readUInt32LE(off) === 0x04034b50) {
    const compMethod = buf.readUInt16LE(off + 8);
    const compSize = buf.readUInt32LE(off + 18);
    const nameLen = buf.readUInt16LE(off + 26);
    const extraLen = buf.readUInt16LE(off + 28);
    const name = buf.slice(off + 30, off + 30 + nameLen).toString('utf8');
    const dataStart = off + 30 + nameLen + extraLen;
    const dataEnd = dataStart + compSize;
    if (dataEnd > buf.length) break;
    if (name.toLowerCase().endsWith('.xml')) {
      const slice = buf.slice(dataStart, dataEnd);
      if (compMethod === 0) return slice.toString('utf8');
      if (compMethod === 8) return zlib.inflateRawSync(slice).toString('utf8');
    }
    off = dataEnd;
  }
  return null;
}

async function decodeImageBuffer(buf) {
  try {
    return await loadImage(buf);
  } catch (err) {
    const ff = await findFfmpeg();
    const res = spawnSync(ff, [
      '-loglevel', 'error', '-i', 'pipe:0',
      '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', 'pipe:1'
    ], { input: buf, maxBuffer: 32 * 1024 * 1024 });
    if (res.status === 0 && res.stdout && res.stdout.length > 32) {
      return await loadImage(res.stdout);
    }
    throw err;
  }
}

function buildShareMediaUrl(filename) {
  return CONFIG.shareApiBase
    + '/' + encodeURIComponent(CONFIG.sharePackage)
    + '/media/' + encodeURIComponent(filename)
    + '?user=' + encodeURIComponent(CONFIG.shareUser);
}

async function fetchCachedShareFile(filename, expectImage, overrideUrl) {
  if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });
  const safeName = String(filename || 'asset').replace(/[^A-Za-z0-9._-]/g, '_');
  const cachePath = path.join(CACHE_DIR, safeName);
  if (fs.existsSync(cachePath)) {
    const existing = fs.readFileSync(cachePath);
    if (existing.length > 32 && (!expectImage || sniffImage(existing))) {
      return existing;
    }
    try { fs.unlinkSync(cachePath); } catch (_err) {}
  }
  const url = overrideUrl || buildShareMediaUrl(filename);
  let lastErr = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const buf = await downloadUrl(url, expectImage ? 'image/*' : '*/*');
      if (buf.length < 32) throw new Error('File aset terlalu kecil.');
      if (expectImage && !sniffImage(buf)) throw new Error('Respons aset bukan gambar valid.');
      fs.writeFileSync(cachePath, buf);
      return buf;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
    }
  }
  throw lastErr || new Error('Gagal mengunduh aset ' + filename);
}

function resolveRemoteUrl(raw, base) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith('/')) {
    try { return new URL(s, base).toString(); } catch (_err) { return ''; }
  }
  return '';
}

function deepExtractFromJson(obj, baseUrl, mediaUrls, xmlUrls) {
  const found = { xmlText: '' };
  const visited = new Set();
  function walk(val, keyHint) {
    if (val === null || val === undefined) return;
    if (typeof val === 'string') {
      const s = val.trim();
      if (!s) return;
      if (s.includes('<scene') && s.includes('</scene>')) {
        if (!found.xmlText) found.xmlText = s;
        return;
      }
      if (/^(https?:\/\/|\/)/i.test(s)) {
        const full = resolveRemoteUrl(s, baseUrl);
        if (!full) return;
        const lowKey = String(keyHint || '').toLowerCase();
        const lowUrl = full.toLowerCase();
        if (lowKey.includes('xml') || lowUrl.includes('.xml') || lowUrl.includes('amproj') || lowKey.includes('project') || lowKey.includes('preset')) {
          if (xmlUrls.indexOf(full) === -1) xmlUrls.push(full);
        } else {
          const fname = decodeURIComponent(full.split('?')[0].split('/').pop() || '');
          if (fname && !mediaUrls.has(fname)) mediaUrls.set(fname, full);
        }
      }
      return;
    }
    if (typeof val !== 'object') return;
    if (visited.has(val)) return;
    visited.add(val);
    if (Array.isArray(val)) {
      for (let i = 0; i < val.length; i++) walk(val[i], keyHint);
      return;
    }
    const nameVal = val.name || val.filename || val.fileName || val.uri || '';
    const urlVal = val.url || val.href || val.downloadUrl || val.src || val.link || '';
    if (nameVal && urlVal && typeof urlVal === 'string') {
      const full = resolveRemoteUrl(urlVal, baseUrl);
      const cleanName = String(nameVal).replace(/^amproj:/, '');
      if (full && cleanName) mediaUrls.set(cleanName, full);
    }
    const keys = Object.keys(val);
    for (let i = 0; i < keys.length; i++) {
      walk(val[keys[i]], keys[i]);
    }
  }
  walk(obj, '');
  return found.xmlText;
}

async function tryResponseForXml(buf, sourceUrl, mediaUrls) {
  if (!buf || !buf.length) return '';
  if (buf.length > 30 && buf.readUInt32LE(0) === 0x04034b50) {
    const unzipped = extractXmlFromZip(buf);
    if (unzipped && unzipped.includes('<scene')) return unzipped;
  }
  const txt = buf.toString('utf8').trim();
  if (txt.includes('<scene') && txt.includes('</scene>')) {
    return txt;
  }
  if (txt.startsWith('{') || txt.startsWith('[')) {
    try {
      const parsed = JSON.parse(txt);
      const xmlUrls = [];
      const inlineXml = deepExtractFromJson(parsed, sourceUrl, mediaUrls, xmlUrls);
      if (inlineXml) return inlineXml;
      for (let i = 0; i < xmlUrls.length; i++) {
        try {
          const sub = await downloadUrl(xmlUrls[i], '*/*');
          const res = await tryResponseForXml(sub, xmlUrls[i], mediaUrls);
          if (res) return res;
        } catch (_err) {}
      }
    } catch (_err) {}
  }
  return '';
}

async function discoverApiPathsFromPlayer() {
  const discovered = [];
  const pages = [
    'https://am.zervida.my.id/runtime/preset.html',
    'https://am.zervida.my.id/'
  ];
  for (let i = 0; i < pages.length; i++) {
    try {
      const html = (await downloadUrl(pages[i], 'text/html,*/*')).toString('utf8');
      const matches = html.match(/\/api\/[A-Za-z0-9_./:-]+/g) || [];
      for (let j = 0; j < matches.length; j++) {
        const p = matches[j].replace(/['"`)\s,;]+$/g, '');
        if (discovered.indexOf(p) === -1) discovered.push(p);
      }
      const scripts = html.match(/<script[^>]+src=["']([^"']+)["']/gi) || [];
      for (let j = 0; j < scripts.length && j < 4; j++) {
        const sm = scripts[j].match(/src=["']([^"']+)["']/i);
        if (!sm) continue;
        const jsUrl = resolveRemoteUrl(sm[1], pages[i]);
        if (!jsUrl || !jsUrl.includes('zervida')) continue;
        try {
          const jsTxt = (await downloadUrl(jsUrl, '*/*')).toString('utf8');
          const jsMatches = jsTxt.match(/\/api\/[A-Za-z0-9_./:-]+/g) || [];
          for (let k = 0; k < jsMatches.length; k++) {
            const p = jsMatches[k].replace(/['"`)\s,;]+$/g, '');
            if (discovered.indexOf(p) === -1) discovered.push(p);
          }
        } catch (_err) {}
      }
    } catch (_err) {}
  }
  return discovered;
}

async function fetchProjectXmlAndManifest() {
  if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });
  const xmlCache = path.join(CACHE_DIR, 'project.xml');
  const mapCache = path.join(CACHE_DIR, 'media_map.json');
  const mediaUrls = new Map();

  if (fs.existsSync(xmlCache)) {
    const cachedXml = fs.readFileSync(xmlCache, 'utf8');
    if (cachedXml.includes('<scene')) {
      if (fs.existsSync(mapCache)) {
        try {
          const obj = JSON.parse(fs.readFileSync(mapCache, 'utf8'));
          const ks = Object.keys(obj || {});
          for (let i = 0; i < ks.length; i++) mediaUrls.set(ks[i], obj[ks[i]]);
        } catch (_err) {}
      }
      return { xml: cachedXml, mediaUrls: mediaUrls };
    }
  }

  const pkg = encodeURIComponent(CONFIG.sharePackage);
  const usr = encodeURIComponent(CONFIG.shareUser);
  const fullShare = encodeURIComponent(CONFIG.shareUrl);
  const origin = 'https://am.zervida.my.id';
  const refHeaders = {
    'Origin': origin,
    'Referer': origin + '/runtime/preset.html',
    'Content-Type': 'application/json'
  };

  const attempts = [
    { url: CONFIG.shareApiBase, opts: { method: 'POST', headers: refHeaders, body: JSON.stringify({ url: CONFIG.shareUrl }) } },
    { url: CONFIG.shareApiBase, opts: { method: 'POST', headers: refHeaders, body: JSON.stringify({ link: CONFIG.shareUrl }) } },
    { url: CONFIG.shareApiBase + '?url=' + fullShare, opts: { method: 'GET', headers: { 'Referer': origin + '/' } } },
    { url: CONFIG.shareApiBase + '?link=' + fullShare, opts: { method: 'GET', headers: { 'Referer': origin + '/' } } },
    { url: CONFIG.shareApiBase + '/' + pkg + '/xml?user=' + usr, opts: { method: 'GET' } },
    { url: CONFIG.shareApiBase + '/' + pkg + '/project.xml?user=' + usr, opts: { method: 'GET' } },
    { url: CONFIG.shareApiBase + '/' + pkg + '/preset?user=' + usr, opts: { method: 'GET' } },
    { url: CONFIG.shareApiBase + '/' + pkg + '/download?user=' + usr, opts: { method: 'GET' } },
    { url: CONFIG.shareApiBase + '/' + pkg + '?user=' + usr, opts: { method: 'GET' } }
  ];

  let xmlText = '';
  let lastErr = null;

  for (let i = 0; i < attempts.length; i++) {
    try {
      const buf = await requestUrl(attempts[i].url, attempts[i].opts);
      const found = await tryResponseForXml(buf, attempts[i].url, mediaUrls);
      if (found) {
        xmlText = found;
        break;
      }
    } catch (err) {
      lastErr = err;
    }
  }

  if (!xmlText) {
    const paths = await discoverApiPathsFromPlayer();
    for (let i = 0; i < paths.length; i++) {
      const base = origin + paths[i].replace(/\/+$/, '');
      const extraAttempts = [
        { url: base, opts: { method: 'POST', headers: refHeaders, body: JSON.stringify({ url: CONFIG.shareUrl }) } },
        { url: base + '?url=' + fullShare, opts: { method: 'GET', headers: { 'Referer': origin + '/' } } },
        { url: base + '/' + pkg + '?user=' + usr, opts: { method: 'GET' } }
      ];
      for (let j = 0; j < extraAttempts.length; j++) {
        try {
          const buf = await requestUrl(extraAttempts[j].url, extraAttempts[j].opts);
          const found = await tryResponseForXml(buf, extraAttempts[j].url, mediaUrls);
          if (found) {
            xmlText = found;
            break;
          }
        } catch (err) {
          lastErr = err;
        }
      }
      if (xmlText) break;
    }
  }

  if (!xmlText) {
    throw new Error('Gagal mengambil XML preset dari link AM: ' + (lastErr ? lastErr.message : 'endpoint tidak merespons XML'));
  }

  fs.writeFileSync(xmlCache, xmlText, 'utf8');
  const mapObj = {};
  for (const [k, v] of mediaUrls.entries()) mapObj[k] = v;
  fs.writeFileSync(mapCache, JSON.stringify(mapObj), 'utf8');
  return { xml: xmlText, mediaUrls: mediaUrls };
}

function parseXml(source) {
  const stack = [{ tag: 'root', attrs: {}, kids: [] }];
  const re = /<!--[\s\S]*?-->|<\/?([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*"[^"]*")*)\s*(\/?)>|([^<]+)/g;
  const attrRe = /([\w:.-]+)\s*=\s*"([^"]*)"/g;
  const unesc = (s) => s
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
  let m;
  while ((m = re.exec(source))) {
    if (m[0].startsWith('<!--')) continue;
    if (m[4] !== undefined) {
      const top = stack[stack.length - 1];
      top.text = (top.text || '') + unesc(m[4]);
      continue;
    }
    const closing = m[0].startsWith('</');
    const tag = m[1];
    if (closing) {
      if (stack.length > 1) stack.pop();
      continue;
    }
    const attrs = {};
    let am;
    while ((am = attrRe.exec(m[2]))) attrs[am[1]] = unesc(am[2]);
    const node = { tag: tag, attrs: attrs, kids: [] };
    stack[stack.length - 1].kids.push(node);
    if (!m[3]) stack.push(node);
  }
  return stack[0].kids.find((k) => k.tag === 'scene');
}

function child(node, tag) {
  return node && node.kids ? node.kids.find((k) => k.tag === tag) : null;
}

function nums(v) {
  return String(v || '').split(',').map(Number);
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
  for (const bin of ['ffmpeg', '/usr/bin/ffmpeg']) {
    if (spawnSync(bin, ['-version'], { stdio: 'ignore' }).status === 0) return bin;
  }
  try {
    const mod = await import('ffmpeg-static');
    if (mod.default && fs.existsSync(mod.default)) return mod.default;
  } catch (_err) {}
  throw new Error('ffmpeg tidak ditemukan di server.');
}

async function extractVideoFrames(videoBuf, fps) {
  const ff = await findFfmpeg();
  const stamp = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  const dir = path.join(os.tmpdir(), 'introvid4_vf_' + stamp);
  fs.mkdirSync(dir, { recursive: true });
  const inPath = path.join(dir, 'in.mp4');
  fs.writeFileSync(inPath, videoBuf);
  try {
    const res = spawnSync(ff, [
      '-loglevel', 'error', '-i', inPath,
      '-vf', 'fps=' + fps, '-q:v', '4',
      path.join(dir, 'f_%04d.jpg')
    ]);
    if (res.status !== 0) return [];
    const files = fs.readdirSync(dir)
      .filter((f) => f.startsWith('f_') && f.endsWith('.jpg'))
      .sort();
    const frames = [];
    for (let i = 0; i < files.length; i++) {
      try {
        frames.push(await loadImage(fs.readFileSync(path.join(dir, files[i]))));
      } catch (_err) {}
    }
    return frames;
  } finally {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_err) {}
  }
}

function sniffFontBuffer(buf) {
  if (!buf || buf.length < 12) return false;
  const sig = buf.slice(0, 4).toString('ascii');
  if (sig === 'OTTO' || sig === 'true' || sig === 'typ1') return true;
  if (buf[0] === 0x00 && buf[1] === 0x01 && buf[2] === 0x00 && buf[3] === 0x00) return true;
  return false;
}

function extractFontFromZip(buf, preferName) {
  if (!buf || buf.length < 30) return null;
  if (buf.readUInt32LE(0) !== 0x04034b50) return null;
  const pref = String(preferName || '').toLowerCase();
  let fallbackBuf = null;
  let off = 0;
  while (off + 30 < buf.length && buf.readUInt32LE(off) === 0x04034b50) {
    const compMethod = buf.readUInt16LE(off + 8);
    const compSize = buf.readUInt32LE(off + 18);
    const nameLen = buf.readUInt16LE(off + 26);
    const extraLen = buf.readUInt16LE(off + 28);
    const name = buf.slice(off + 30, off + 30 + nameLen).toString('utf8');
    const dataStart = off + 30 + nameLen + extraLen;
    const dataEnd = dataStart + compSize;
    if (dataEnd > buf.length) break;
    const low = name.toLowerCase();
    if ((low.endsWith('.ttf') || low.endsWith('.otf')) && !low.includes('__macosx')) {
      const slice = buf.slice(dataStart, dataEnd);
      let out = null;
      if (compMethod === 0) out = slice;
      else if (compMethod === 8) out = zlib.inflateRawSync(slice);
      if (out && sniffFontBuffer(out)) {
        if (pref && low.includes(pref.replace(/\.(ttf|otf)$/i, ''))) return out;
        if (!fallbackBuf) fallbackBuf = out;
      }
    }
    off = dataEnd;
  }
  return fallbackBuf;
}

function getKnownFontUrls(rawName) {
  const low = String(rawName || '').toLowerCase();
  if (low.includes('techno_hideo') || low.includes('techno hideo')) {
    return [
      'https://raw.githubusercontent.com/Gaming-With-Portals/Sundowner-Modding-Utility/main/techno_hideo.ttf',
      'https://raw.githubusercontent.com/Gaming-With-Portals/Sundowner-Modding-Utility/master/techno_hideo.ttf',
      'https://dl.dafont.com/dl/?f=techno_hideo'
    ];
  }
  if (low.includes('ethnocentric')) {
    return [
      'https://raw.githubusercontent.com/team3499/team3499.org/master/docroot/core/fonts/ethnocentric-rg.otf',
      'https://dl.dafont.com/dl/?f=ethnocentric'
    ];
  }
  return [];
}

async function ensureFontRegistered(fontAttr, mediaUrls) {
  if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });
  const rawName = String(fontAttr || '').replace(/^imported\?name=/i, '').replace(/^amproj:/i, '').trim();
  const cleanName = rawName || 'texgyreheros-bold.otf';
  const safeFile = cleanName.replace(/[^A-Za-z0-9._-]/g, '_');
  const family = 'AMFont_' + cleanName.replace(/[^A-Za-z0-9]/g, '_');

  const localDirs = [
    path.join(process.cwd(), 'assets', 'fonts'),
    path.join(process.cwd(), 'assets', 'introvid4'),
    CACHE_DIR
  ];
  for (let i = 0; i < localDirs.length; i++) {
    const p1 = path.join(localDirs[i], cleanName);
    const p2 = path.join(localDirs[i], safeFile);
    const hit = fs.existsSync(p1) ? p1 : (fs.existsSync(p2) ? p2 : '');
    if (hit) {
      const b = fs.readFileSync(hit);
      if (sniffFontBuffer(b)) {
        try {
          GlobalFonts.registerFromPath(hit, family);
          return family;
        } catch (_err) {}
      } else if (localDirs[i] === CACHE_DIR) {
        try { fs.unlinkSync(hit); } catch (_err) {}
      }
    }
  }

  const urls = [];
  if (rawName) {
    const override = mediaUrls && mediaUrls.get(rawName);
    if (override) urls.push(override);
    const known = getKnownFontUrls(rawName);
    for (let i = 0; i < known.length; i++) urls.push(known[i]);
    urls.push(buildShareMediaUrl(rawName));
  }
  urls.push(CONFIG.fontFallbackUrl);

  const cachePath = path.join(CACHE_DIR, safeFile);
  for (let i = 0; i < urls.length; i++) {
    try {
      let buf = await downloadUrl(urls[i], '*/*');
      if (buf.length > 30 && buf.readUInt32LE(0) === 0x04034b50) {
        const extracted = extractFontFromZip(buf, rawName);
        if (extracted) buf = extracted;
      }
      if (sniffFontBuffer(buf)) {
        fs.writeFileSync(cachePath, buf);
        GlobalFonts.registerFromPath(cachePath, family);
        return family;
      }
    } catch (_err) {}
  }
  return 'sans-serif';
}

async function loadProjectBundle() {
  const fetched = await fetchProjectXmlAndManifest();
  const scene = parseXml(fetched.xml);
  if (!scene) throw new Error('XML preset tidak valid atau rusak.');

  const imageUris = new Set();
  const audioUris = new Set();
  const fontAttrs = new Set();
  const activeVideoUris = new Set();

  const shapeNodes = collectNodes(scene, (n) => (n.tag === 'shape' || n.tag === 'image' || n.tag === 'video') && n.attrs.hidden !== 'true');
  for (let i = 0; i < shapeNodes.length; i++) {
    const fi = shapeNodes[i].attrs.fillImage || (shapeNodes[i].tag === 'image' ? shapeNodes[i].attrs.src : '');
    const fv = shapeNodes[i].attrs.fillVideo || (shapeNodes[i].tag === 'video' ? shapeNodes[i].attrs.src : '');
    if (fi) imageUris.add(fi);
    if (fv) activeVideoUris.add(fv);
  }

  const audioNodes = collectNodes(scene, (n) => n.tag === 'audio' && n.attrs.hidden !== 'true');
  for (let i = 0; i < audioNodes.length; i++) {
    if (audioNodes[i].attrs.src) audioUris.add(audioNodes[i].attrs.src);
  }

  const textNodes = collectNodes(scene, (n) => n.tag === 'text' && n.attrs.hidden !== 'true');
  for (let i = 0; i < textNodes.length; i++) {
    if (textNodes[i].attrs.font) fontAttrs.add(textNodes[i].attrs.font);
  }

  const images = new Map();
  let imageLoaded = 0;
  for (const uri of imageUris) {
    const fname = uri.replace(/^amproj:/, '');
    try {
      const override = fetched.mediaUrls.get(fname) || fetched.mediaUrls.get(uri) || '';
      const buf = await fetchCachedShareFile(fname, true, override);
      images.set(uri, await decodeImageBuffer(buf));
      imageLoaded++;
    } catch (_err) {}
  }

  const videoFrames = new Map();
  for (const uri of activeVideoUris) {
    const fname = uri.replace(/^amproj:/, '');
    try {
      const override = fetched.mediaUrls.get(fname) || fetched.mediaUrls.get(uri) || '';
      const buf = await fetchCachedShareFile(fname, false, override);
      const frames = await extractVideoFrames(buf, CONFIG.fps);
      if (frames.length) videoFrames.set(uri, { frames: frames, fps: CONFIG.fps });
    } catch (_err) {}
  }

  const audioFiles = new Map();
  for (const uri of audioUris) {
    const fname = uri.replace(/^amproj:/, '');
    try {
      const override = fetched.mediaUrls.get(fname) || fetched.mediaUrls.get(uri) || '';
      const buf = await fetchCachedShareFile(fname, false, override);
      audioFiles.set(uri, buf);
    } catch (_err) {}
  }

  const fontMap = new Map();
  for (const fa of fontAttrs) {
    fontMap.set(fa, await ensureFontRegistered(fa, fetched.mediaUrls));
  }
  if (!fontMap.size) {
    fontMap.set('default', await ensureFontRegistered('', fetched.mediaUrls));
  }

  return {
    xml: fetched.xml,
    images: images,
    videoFrames: videoFrames,
    audioFiles: audioFiles,
    fontMap: fontMap,
    imageLoaded: imageLoaded + videoFrames.size,
    imageTotal: imageUris.size + activeVideoUris.size
  };
}

function unwrapMessage(msg) {
  let cur = msg;
  while (cur) {
    if (cur.ephemeralMessage && cur.ephemeralMessage.message) cur = cur.ephemeralMessage.message;
    else if (cur.viewOnceMessage && cur.viewOnceMessage.message) cur = cur.viewOnceMessage.message;
    else if (cur.viewOnceMessageV2 && cur.viewOnceMessageV2.message) cur = cur.viewOnceMessageV2.message;
    else if (cur.documentWithCaptionMessage && cur.documentWithCaptionMessage.message) cur = cur.documentWithCaptionMessage.message;
    else break;
  }
  return cur;
}

async function extractQuotedAudio(m) {
  const qmsg = unwrapMessage(m && m.quoted && m.quoted.message);
  if (!qmsg) return null;
  const media = qmsg.audioMessage || qmsg.videoMessage;
  if (!media) return null;
  const mediaType = qmsg.audioMessage ? 'audio' : 'video';
  const stream = await downloadContentFromMessage(media, mediaType);
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

async function extractQuotedImage(m) {
  const qmsg = unwrapMessage(m && m.quoted && m.quoted.message);
  if (!qmsg || !qmsg.imageMessage) return null;
  const stream = await downloadContentFromMessage(qmsg.imageMessage, 'image');
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

function bezier(x1, y1, x2, y2, p) {
  const c = (a, b, t) => ((3 * a - 3 * b + 1) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  const d = (a, b, t) => (3 * (3 * a - 3 * b + 1) * t + 2 * (3 * b - 6 * a)) * t + 3 * a;
  let t = p;
  for (let i = 0; i < 8; i++) {
    const dx = d(x1, x2, t);
    if (Math.abs(dx) < 1e-6) break;
    t = Math.max(0, Math.min(1, t - (c(x1, x2, t) - p) / dx));
  }
  return c(y1, y2, t);
}

function ease(spec, p) {
  if (!spec) return p;
  const parts = spec.trim().split(/\s+/);
  const kind = parts[0];
  const a = parts.slice(1).map(Number);
  if (kind === 'cubicBezier' && a.length >= 4) return bezier(a[0], a[1], a[2], a[3], p);
  if (kind === 'elastic') {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    const period = Math.max(0.15, a[0] !== undefined ? a[0] : 0.45);
    const amp = a[1] !== undefined ? Math.max(0.5, a[1]) : 1.0;
    return 1 + amp * Math.pow(2, -9.5 * p) * Math.sin(((p - period / 4) * (2 * Math.PI)) / period) * -1;
  }
  if (kind === 'step') return p >= (a[0] !== undefined ? a[0] : 1) ? 1 : 0;
  if (kind === 'overshoot') {
    const s = a[0] !== undefined ? a[0] : 1.7;
    const t = p - 1;
    return t * t * ((s + 1) * t + s) + 1;
  }
  if (kind === 'bounce') {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (p < 1 / d1) return n1 * p * p;
    if (p < 2 / d1) return n1 * (p - 1.5 / d1) * (p - 1.5 / d1) + 0.75;
    if (p < 2.5 / d1) return n1 * (p - 2.25 / d1) * (p - 2.25 / d1) + 0.9375;
    return n1 * (p - 2.625 / d1) * (p - 2.625 / d1) + 0.984375;
  }
  return p;
}

function evalValue(node, p, fallback) {
  if (!node) return fallback;
  const kfs = (node.kids || [])
    .filter((k) => k.tag === 'kf')
    .sort((a, b) => Number(a.attrs.t) - Number(b.attrs.t));
  if (!kfs.length) return node.attrs.value !== undefined ? nums(node.attrs.value) : fallback;
  if (p <= Number(kfs[0].attrs.t)) return nums(kfs[0].attrs.v);
  if (p >= Number(kfs[kfs.length - 1].attrs.t)) return nums(kfs[kfs.length - 1].attrs.v);
  for (let i = 0; i < kfs.length - 1; i++) {
    const t0 = Number(kfs[i].attrs.t);
    const t1 = Number(kfs[i + 1].attrs.t);
    if (p >= t0 && p <= t1) {
      const f = ease(kfs[i + 1].attrs.e || kfs[i].attrs.e, (p - t0) / (t1 - t0 || 1));
      const v0 = nums(kfs[i].attrs.v);
      const v1 = nums(kfs[i + 1].attrs.v);
      return v0.map((n, j) => n + ((v1[j] !== undefined ? v1[j] : n) - n) * f);
    }
  }
  return fallback;
}

function parseColorRgba(hex) {
  const s = String(hex || '#ffffffff').replace('#', '');
  const a = s.length === 8 ? parseInt(s.slice(0, 2), 16) / 255 : 1;
  const o = s.length === 8 ? 2 : 0;
  return [
    parseInt(s.slice(o, o + 2), 16) || 0,
    parseInt(s.slice(o + 2, o + 4), 16) || 0,
    parseInt(s.slice(o + 4, o + 6), 16) || 0,
    a
  ];
}

function rgbaStr(c) {
  return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + Math.max(0, Math.min(1, c[3])).toFixed(3) + ')';
}

function parseColor(hex) {
  return rgbaStr(parseColorRgba(hex));
}

function evalColor(node, p, fallbackHex) {
  if (!node) return parseColor(fallbackHex || '#ffffffff');
  const kfs = (node.kids || [])
    .filter((k) => k.tag === 'kf')
    .sort((a, b) => Number(a.attrs.t) - Number(b.attrs.t));
  if (!kfs.length) return parseColor(node.attrs && node.attrs.value ? node.attrs.value : (fallbackHex || '#ffffffff'));
  if (p <= Number(kfs[0].attrs.t)) return parseColor(kfs[0].attrs.v);
  if (p >= Number(kfs[kfs.length - 1].attrs.t)) return parseColor(kfs[kfs.length - 1].attrs.v);
  for (let i = 0; i < kfs.length - 1; i++) {
    const t0 = Number(kfs[i].attrs.t);
    const t1 = Number(kfs[i + 1].attrs.t);
    if (p >= t0 && p <= t1) {
      const f = ease(kfs[i + 1].attrs.e || kfs[i].attrs.e, (p - t0) / (t1 - t0 || 1));
      const c0 = parseColorRgba(kfs[i].attrs.v);
      const c1 = parseColorRgba(kfs[i + 1].attrs.v);
      return rgbaStr([
        c0[0] + (c1[0] - c0[0]) * f,
        c0[1] + (c1[1] - c0[1]) * f,
        c0[2] + (c1[2] - c0[2]) * f,
        c0[3] + (c1[3] - c0[3]) * f
      ]);
    }
  }
  return parseColor(fallbackHex || '#ffffffff');
}

function getEffects(layer, suffix) {
  return (layer.kids || []).filter((k) => {
    if (k.tag !== 'effect') return false;
    const id = k.attrs.id || '';
    if (Array.isArray(suffix)) {
      for (let i = 0; i < suffix.length; i++) {
        if (id.endsWith(suffix[i])) return true;
      }
      return false;
    }
    return id.endsWith(suffix);
  });
}

function getEffect(layer, suffix) {
  return getEffects(layer, suffix)[0] || null;
}

function getProp(node, name, p, fallback) {
  const prop = (node && node.kids || []).find((k) => k.tag === 'property' && k.attrs.name === name);
  return evalValue(prop, p, fallback);
}

function timingOf(layer, t) {
  const s = Number(layer.attrs.startTime || 0);
  const e = Number(layer.attrs.endTime || 0);
  if (t < s || t >= e) return null;
  return { s: s, e: e, localMs: t - s, p: (t - s) / Math.max(1, e - s) };
}

function opacityOf(layer, p, localMs, durMs) {
  const tr = child(layer, 'transform');
  let op = tr ? evalValue(child(tr, 'opacity'), p, [1])[0] : 1;
  const fade = getEffect(layer, '.fade');
  if (fade) {
    const inSec = getProp(fade, 'inTime', p, [0])[0];
    const outSec = getProp(fade, 'outTime', p, [0])[0];
    const curSec = (localMs || 0) / 1000;
    const totSec = (durMs || 1) / 1000;
    if (inSec > 0 && curSec < inSec) op *= Math.max(0, Math.min(1, curSec / inSec));
    if (outSec > 0 && totSec - curSec < outSec) op *= Math.max(0, Math.min(1, (totSec - curSec) / outSec));
  }
  return Math.max(0, Math.min(1, op));
}

function oscOffset(layer, sec, p) {
  let dx = 0;
  let dy = 0;
  const list = getEffects(layer, ['.oscillate', '.oscillate3']);
  for (let i = 0; i < list.length; i++) {
    const fx = list[i];
    const mag = getProp(fx, 'mag', p, [0])[0];
    if (!mag) continue;
    const ang = (getProp(fx, 'angle', p, [0])[0] * Math.PI) / 180;
    const freq = getProp(fx, 'freq', p, [1])[0];
    const phase = getProp(fx, 'phase', p, [0])[0];
    const v = Math.sin(sec * freq * Math.PI * 2 + phase * Math.PI * 2) * mag * 0.45;
    dx += Math.cos(ang) * v;
    dy += Math.sin(ang) * v;
  }
  const shakes = getEffects(layer, ['.shake', '.shake2']);
  for (let i = 0; i < shakes.length; i++) {
    const fx = shakes[i];
    const mag = getProp(fx, 'mag', p, [0])[0];
    if (!mag) continue;
    const freq = getProp(fx, 'freq', p, [2])[0];
    const seed = getProp(fx, 'seed', p, [0])[0] + i * 7.3;
    const ang = (getProp(fx, 'angle', p, [45])[0] * Math.PI) / 180;
    const n1 = Math.sin(sec * freq * 11.3 + seed) * 0.65 + Math.cos(sec * freq * 19.7 + seed * 1.7) * 0.35;
    const n2 = Math.cos(sec * freq * 13.1 + seed * 2.1) * 0.65 + Math.sin(sec * freq * 23.3 + seed) * 0.35;
    const amp = mag * 0.22;
    dx += (Math.cos(ang) * n1 - Math.sin(ang) * n2) * amp;
    dy += (Math.sin(ang) * n1 + Math.cos(ang) * n2) * amp;
  }
  return [dx, dy];
}

function swingRotation(layer, sec, p) {
  let dr = 0;
  const list = getEffects(layer, ['.swing', '.swing2']);
  for (let i = 0; i < list.length; i++) {
    const fx = list[i];
    const a1 = getProp(fx, 'a1', p, [0])[0];
    const a2 = getProp(fx, 'a2', p, [0])[0];
    const freq = getProp(fx, 'freq', p, [1])[0];
    const phase = getProp(fx, 'phase', p, [0])[0];
    const s = (Math.sin(sec * freq * Math.PI * 2 + phase * Math.PI * 2) + 1) * 0.5;
    dr += a1 + (a2 - a1) * s;
  }
  return dr;
}

function resolveRawWorld(layer, byId, t) {
  const s = Number(layer.attrs.startTime || 0);
  const e = Number(layer.attrs.endTime || 1);
  const p = Math.max(0, Math.min(1, (t - s) / Math.max(1, e - s)));
  const tr = child(layer, 'transform');
  const loc = tr ? evalValue(child(tr, 'location'), p, [0, 0, 0]) : [0, 0, 0];
  const piv = tr ? evalValue(child(tr, 'pivot'), p, [0, 0]) : [0, 0];
  const scl = tr ? evalValue(child(tr, 'scale'), p, [1, 1]) : [1, 1];
  const rot = (tr ? evalValue(child(tr, 'rotation'), p, [0])[0] : 0) + swingRotation(layer, t / 1000, p);
  const osc = oscOffset(layer, t / 1000, p);

  let lx = (loc[0] || 0) + (piv[0] || 0) + osc[0];
  let ly = (loc[1] || 0) + (piv[1] || 0) + osc[1];
  let lz = loc[2] || 0;
  let sx = scl[0] !== undefined ? scl[0] : 1;
  let sy = scl[1] !== undefined ? scl[1] : sx;
  let rz = rot;

  const pid = layer.attrs.parent;
  if (pid && byId.has(pid)) {
    const pr = resolveRawWorld(byId.get(pid), byId, t);
    const rad = (pr.rz * Math.PI) / 180;
    const cs = Math.cos(rad);
    const sn = Math.sin(rad);
    const rx = (lx * pr.sx) * cs - (ly * pr.sy) * sn;
    const ry = (lx * pr.sx) * sn + (ly * pr.sy) * cs;
    lx = pr.x + rx;
    ly = pr.y + ry;
    lz = pr.z + lz;
    sx *= pr.sx;
    sy *= pr.sy;
    rz += pr.rz;
  }

  return {
    x: lx,
    y: ly,
    z: lz,
    px: piv[0] || 0,
    py: piv[1] || 0,
    sx: sx,
    sy: sy,
    rz: rz,
    p: p
  };
}

function resolveActiveCamera(layers, byId, t) {
  for (let i = 0; i < layers.length; i++) {
    const l = layers[i];
    if (l.tag !== 'camera' || l.attrs.hidden === 'true') continue;
    const tm = timingOf(l, t);
    if (!tm) continue;
    const w = resolveRawWorld(l, byId, t);
    const fov = getProp(l, 'fov', tm.p, [CONFIG.fovDeg])[0];
    return { x: w.x, y: w.y, z: w.z, rz: w.rz, fov: fov || CONFIG.fovDeg };
  }
  return null;
}

function resolveWorldTransform(layer, byId, t, sceneW, sceneH, cam) {
  const w = resolveRawWorld(layer, byId, t);
  if (!cam) return w;
  const focal = (sceneH / 2) / Math.tan(((cam.fov || CONFIG.fovDeg) * Math.PI) / 360);
  const dz = Math.max(40, (cam.z || focal) - (w.z || 0));
  const persp = focal / dz;
  let dx = w.x - cam.x;
  let dy = w.y - cam.y;
  if (cam.rz) {
    const cr = (-cam.rz * Math.PI) / 180;
    const cs = Math.cos(cr);
    const sn = Math.sin(cr);
    const rx = dx * cs - dy * sn;
    const ry = dx * sn + dy * cs;
    dx = rx;
    dy = ry;
  }
  return {
    x: sceneW / 2 + dx * persp,
    y: sceneH / 2 + dy * persp,
    z: w.z,
    px: w.px,
    py: w.py,
    sx: w.sx * persp,
    sy: w.sy * persp,
    rz: w.rz - (cam.rz || 0),
    p: w.p
  };
}

function quatTo2dMatrix(q) {
  const x = q[0] || 0;
  const y = q[1] || 0;
  const z = q[2] || 0;
  const w = q[3] !== undefined ? q[3] : 1;
  const len = Math.hypot(x, y, z, w) || 1;
  const qx = x / len;
  const qy = y / len;
  const qz = z / len;
  const qw = w / len;
  const a = 1 - 2 * (qy * qy + qz * qz);
  const b = 2 * (qx * qy + qz * qw);
  const c = 2 * (qx * qy - qz * qw);
  const d = 1 - 2 * (qx * qx + qz * qz);
  return [a, b, c, d];
}

function sampleSvgPathPoints(dStr) {
  const tokens = String(dStr || '').match(/[MCLZ]|-?\d*\.?\d+(?:e[+-]?\d+)?/gi) || [];
  const pts = [];
  let idx = 0;
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let cmd = '';

  function nextNum() {
    return Number(tokens[idx++] || 0);
  }

  while (idx < tokens.length) {
    if (/^[MCLZ]$/i.test(tokens[idx])) {
      cmd = tokens[idx++];
    }
    if (cmd === 'M') {
      cx = nextNum();
      cy = nextNum();
      sx = cx;
      sy = cy;
      pts.push([cx, cy]);
      cmd = 'L';
    } else if (cmd === 'L') {
      const nx = nextNum();
      const ny = nextNum();
      const steps = 16;
      for (let i = 1; i <= steps; i++) {
        const f = i / steps;
        pts.push([cx + (nx - cx) * f, cy + (ny - cy) * f]);
      }
      cx = nx;
      cy = ny;
    } else if (cmd === 'C') {
      const x1 = nextNum();
      const y1 = nextNum();
      const x2 = nextNum();
      const y2 = nextNum();
      const x3 = nextNum();
      const y3 = nextNum();
      const steps = 28;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const mt = 1 - t;
        const px = mt * mt * mt * cx + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x3;
        const py = mt * mt * mt * cy + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y3;
        pts.push([px, py]);
      }
      cx = x3;
      cy = y3;
    } else if (cmd === 'Z') {
      pts.push([sx, sy]);
      cx = sx;
      cy = sy;
    } else {
      idx++;
    }
  }
  return pts;
}

function makeChromaKeyed(img, keyHex, threshold, feather) {
  const c = createCanvas(img.width, img.height);
  const cx = c.getContext('2d');
  cx.drawImage(img, 0, 0);
  const id = cx.getImageData(0, 0, img.width, img.height);
  const d = id.data;
  const key = parseColorRgba(keyHex || '#ffffffff');
  const thr = Math.max(0.01, threshold || 0.08) * 441.67;
  const fea = Math.max(0.001, feather || 0.05) * 441.67;
  for (let i = 0; i < d.length; i += 4) {
    const dist = Math.hypot(d[i] - key[0], d[i + 1] - key[1], d[i + 2] - key[2]);
    if (dist <= thr) {
      d[i + 3] = 0;
    } else if (dist < thr + fea) {
      d[i + 3] = Math.round(d[i + 3] * ((dist - thr) / fea));
    }
  }
  cx.putImageData(id, 0, 0);
  return c;
}

function makeSolidTinted(img, fillHex) {
  const c = createCanvas(img.width, img.height);
  const cx = c.getContext('2d');
  cx.drawImage(img, 0, 0);
  cx.globalCompositeOperation = 'source-in';
  cx.fillStyle = parseColor(fillHex || '#ffffffff');
  cx.fillRect(0, 0, img.width, img.height);
  return c;
}

function drawImageCover(ctx, img, w, h) {
  const iw = img.width || 1;
  const ih = img.height || 1;
  const s = Math.max(w / iw, h / ih);
  const sw = w / s;
  const sh = h / s;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const cr = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + cr, y);
  ctx.lineTo(x + w - cr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + cr);
  ctx.lineTo(x + w, y + h - cr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - cr, y + h);
  ctx.lineTo(x + cr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - cr);
  ctx.lineTo(x, y + cr);
  ctx.quadraticCurveTo(x, y, x + cr, y);
  ctx.closePath();
}

function drawStarPath(ctx, points, outerR, innerR, offsetDeg) {
  const n = Math.max(3, Math.round(points || 5));
  const off = ((offsetDeg || 0) * Math.PI) / 180 - Math.PI / 2;
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = off + (i * Math.PI) / n;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawShapeLayer(ctx, layer, tm, env, colorOverride) {
  const p = tm.p;
  const shapeType = layer.attrs.s || '.rect';
  const fillType = layer.tag === 'image' || layer.tag === 'video' ? 'media' : (layer.attrs.fillType || 'color');
  const strokeNode = child(layer, 'stroke') || child(layer, 'path-stroke');
  const strokeEnabled = strokeNode && strokeNode.attrs && strokeNode.attrs.enabled !== 'false';

  if (shapeType === '.wideline') {
    const end = getProp(layer, 'end', p, [200, 0]);
    const lw = getProp(layer, 'lineWidth', p, [2])[0];
    ctx.strokeStyle = colorOverride || evalColor(child(layer, 'fillColor'), p, '#ffffffff');
    ctx.lineWidth = Math.max(1.5, lw * 2);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(end[0], end[1]);
    ctx.stroke();
    return;
  }

  if (shapeType === '.star') {
    const pts = getProp(layer, 'pointCount', p, [5])[0];
    const outerR = Math.max(1, getProp(layer, 'outerRadius', p, [100])[0]);
    const innerR = Math.max(1, getProp(layer, 'innerRadius', p, [50])[0]);
    const offA = getProp(layer, 'offsetAngle', p, [0])[0];
    drawStarPath(ctx, pts, outerR, innerR, offA);
    if (fillType !== 'none') {
      ctx.fillStyle = colorOverride || evalColor(child(layer, 'fillColor'), p, '#ffffffff');
      ctx.fill();
    }
    if (strokeEnabled) {
      const scNode = child(strokeNode, 'color');
      const swNode = child(strokeNode, 'size');
      ctx.strokeStyle = colorOverride || evalColor(scNode, p, '#ffffffff');
      ctx.lineWidth = swNode && swNode.attrs ? Number(swNode.attrs.value || 3) : 3;
      ctx.stroke();
    }
    return;
  }

  const size = getProp(layer, 'size', p, null);
  if (!size && fillType !== 'media') {
    const d = child(layer, 'path');
    if (d && d.attrs && d.attrs.d) {
      const p2d = new Path2D(d.attrs.d);
      if (fillType !== 'none') {
        ctx.fillStyle = colorOverride || evalColor(child(layer, 'fillColor'), p, '#ffffffff');
        ctx.fill(p2d);
      }
      if (strokeEnabled) {
        const scNode = child(strokeNode, 'color');
        const swNode = child(strokeNode, 'size');
        ctx.strokeStyle = colorOverride || evalColor(scNode, p, '#ffffffff');
        ctx.lineWidth = swNode && swNode.attrs ? Number(swNode.attrs.value || 4) : 4;
        ctx.stroke(p2d);
      }
    }
    return;
  }

  let w = size ? size[0] * 2 : env.sceneW;
  let h = size ? size[1] * 2 : env.sceneH;

  if (fillType === 'media') {
    let img = null;
    const vidUri = layer.attrs.fillVideo || (layer.tag === 'video' ? layer.attrs.src : '') || '';
    const imgUri = layer.attrs.fillImage || (layer.tag === 'image' ? layer.attrs.src : '') || '';

    if (vidUri && env.videoFrames && env.videoFrames.has(vidUri)) {
      const vf = env.videoFrames.get(vidUri);
      const speed = Number(layer.attrs.speed || 1);
      const inMs = Number(layer.attrs.inTime || 0);
      const mediaSec = Math.max(0, (tm.localMs * speed + inMs) / 1000);
      const idx = Math.min(vf.frames.length - 1, Math.max(0, Math.floor(mediaSec * vf.fps)));
      img = vf.frames[idx];
    } else if (imgUri && env.mediaMap.has(imgUri)) {
      img = env.mediaMap.get(imgUri);
    }
    if (!img) return;
    if (!size) {
      w = img.width || env.sceneW;
      h = img.height || env.sceneH;
    }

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
  if (colorOverride) {
    fillStyle = colorOverride;
  } else if (fillType === 'gradient') {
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
    fillStyle = evalColor(child(layer, 'fillColor'), p, '#ffffffff');
  }

  if (shapeType === '.circle' || shapeType === '.oval') {
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2);
  } else if (shapeType === '.roundrect') {
    const rad = getProp(layer, 'cornerRadius', p, [16])[0];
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
  if (strokeEnabled) {
    const scNode = child(strokeNode, 'color');
    const swNode = child(strokeNode, 'size');
    ctx.strokeStyle = colorOverride || evalColor(scNode, p, '#ffffffff');
    ctx.lineWidth = swNode && swNode.attrs ? Number(swNode.attrs.value || 4) : 4;
    ctx.stroke();
  }
}

function drawSpacedText(ctx, line, x, y, spacingPx, isStroke) {
  if (!spacingPx || line.length <= 1) {
    if (isStroke) ctx.strokeText(line, x, y);
    else ctx.fillText(line, x, y);
    return;
  }
  const chars = Array.from(line);
  let totalW = 0;
  const widths = [];
  for (let i = 0; i < chars.length; i++) {
    const cw = ctx.measureText(chars[i]).width;
    widths.push(cw);
    totalW += cw + (i < chars.length - 1 ? spacingPx : 0);
  }
  let curX = x - totalW / 2;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    if (isStroke) ctx.strokeText(chars[i], curX, y);
    else ctx.fillText(chars[i], curX, y);
    curX += widths[i] + spacingPx;
  }
  ctx.textAlign = prevAlign;
}

function drawTextLayer(ctx, layer, p, env, colorOverride) {
  const cNode = child(layer, 'content');
  const text = cNode && cNode.text ? cNode.text : '';
  if (!text) return;
  const fAttr = layer.attrs.font || 'default';
  const family = (env.fontMap && env.fontMap.get(fAttr)) || 'sans-serif';
  const isItalic = /italic|oblique/i.test(fAttr);
  const fSize = Math.max(10, Number(layer.attrs.size || 32) * 3.15);
  const align = layer.attrs.align || 'center';
  const color = colorOverride || evalColor(child(layer, 'fillColor'), p, '#ffffffff');
  const strokeNode = child(layer, 'stroke');
  const glow = getEffect(layer, ['.edgeglow', '.glow', '.softglow']);
  const spacingFx = getEffect(layer, '.textspacing');
  const letterSpacing = spacingFx ? getProp(spacingFx, 'letterspacing', p, [0])[0] * fSize : 0;

  ctx.font = (isItalic ? 'italic 700 ' : '700 ') + fSize + 'px "' + family + '", sans-serif';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';

  const lines = text.split('\n');
  const lh = fSize * 1.18;
  const startY = -((lines.length - 1) * lh) / 2;

  if (glow && !colorOverride) {
    const gcNode = (glow.kids || []).find((n) => n.tag === 'property' && (n.attrs.name === 'fillColor' || n.attrs.name === 'glowColor' || n.attrs.name === 'color'));
    const gc = parseColor(gcNode && gcNode.attrs ? gcNode.attrs.value : '#ffffffff');
    const outAlpha = getProp(glow, 'outsideAlpha', p, [1])[0];
    if (outAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha *= Math.min(1, outAlpha);
      ctx.shadowColor = gc;
      ctx.shadowBlur = 22;
      ctx.fillStyle = gc;
      for (let i = 0; i < lines.length; i++) {
        drawSpacedText(ctx, lines[i], 0, startY + i * lh, letterSpacing, false);
      }
      ctx.restore();
    }
  }

  ctx.fillStyle = color;
  for (let i = 0; i < lines.length; i++) {
    const y = startY + i * lh;
    if (strokeNode) {
      const scNode = child(strokeNode, 'color');
      const swNode = child(strokeNode, 'size');
      ctx.strokeStyle = colorOverride || evalColor(scNode, p, '#ff000000');
      ctx.lineWidth = swNode && swNode.attrs ? Number(swNode.attrs.value || 4) : 4;
      drawSpacedText(ctx, lines[i], 0, y, letterSpacing, true);
    }
    drawSpacedText(ctx, lines[i], 0, y, letterSpacing, false);
  }
}

function createPool() {
  const buckets = new Map();
  return {
    acquire: function (w, h) {
      const key = w + 'x' + h;
      const list = buckets.get(key);
      if (list && list.length) {
        const c = list.pop();
        const cx = c.getContext('2d');
        cx.setTransform(1, 0, 0, 1, 0, 0);
        cx.globalAlpha = 1;
        cx.globalCompositeOperation = 'source-over';
        cx.filter = 'none';
        cx.clearRect(0, 0, w, h);
        return c;
      }
      return createCanvas(w, h);
    },
    release: function (c) {
      if (!c) return;
      const key = c.width + 'x' + c.height;
      let list = buckets.get(key);
      if (!list) {
        list = [];
        buckets.set(key, list);
      }
      if (list.length < 10) list.push(c);
    }
  };
}

function mapBlendMode(blend) {
  const b = String(blend || 'normal').toLowerCase();
  if (b === 'mask') return 'destination-in';
  if (b === 'exclude') return 'destination-out';
  if (b === 'screen') return 'screen';
  if (b === 'multiply') return 'multiply';
  if (b === 'add' || b === 'linear-dodge' || b === 'lighten') return 'lighter';
  if (b === 'overlay') return 'overlay';
  if (b === 'darken') return 'darken';
  if (b === 'color-dodge') return 'color-dodge';
  if (b === 'difference') return 'difference';
  return 'source-over';
}

function innerHasMask(inner) {
  const kids = (inner && inner.kids) || [];
  for (let i = 0; i < kids.length; i++) {
    const b = String((kids[i].attrs && kids[i].attrs.blending) || '').toLowerCase();
    if (b === 'mask' || b === 'exclude') return true;
  }
  return false;
}

function drawPathRepeatLayer(ctx, layer, layers, layerIdx, tm, env, byId, time, sceneW, sceneH, cam) {
  const rp = getEffect(layer, '.repeat.path');
  if (!rp) return false;
  let pathLayer = null;
  for (let j = layerIdx - 1; j >= 0; j--) {
    if (layers[j].tag === 'shape' && child(layers[j], 'path')) {
      pathLayer = layers[j];
      break;
    }
  }
  if (!pathLayer) return false;
  const pNode = child(pathLayer, 'path');
  const dStr = pNode && pNode.attrs ? pNode.attrs.d : '';
  if (!dStr) return false;

  const cacheKey = 'pathpts:' + (pathLayer.attrs.id || dStr.slice(0, 24));
  let pts = env.fxCache.get(cacheKey);
  if (!pts) {
    pts = sampleSvgPathPoints(dStr);
    env.fxCache.set(cacheKey, pts);
  }
  if (pts.length < 2) return false;

  const pw = resolveWorldTransform(pathLayer, byId, time, sceneW, sceneH, cam);
  const w = resolveWorldTransform(layer, byId, time, sceneW, sceneH, cam);
  const startPos = Math.max(0, Math.min(1, getProp(rp, 'startPos', tm.p, [0])[0]));
  const endPos = Math.max(0, Math.min(1, getProp(rp, 'endPos', tm.p, [1])[0]));
  const lo = Math.min(startPos, endPos);
  const hi = Math.max(startPos, endPos);
  if (hi - lo < 0.002) return true;

  const size = getProp(layer, 'size', tm.p, [50, 50]);
  const baseR = Math.max(2, (size[0] || 50) * Math.abs(w.sx || 1) * 0.55);
  const rgb = getEffect(layer, '.rgbsep');
  const rgbStr = rgb ? getProp(rgb, 'strength', tm.p, [0])[0] : 0;
  const rgbShift = rgbStr * 28;
  const steps = Math.min(72, Math.max(12, Math.round((hi - lo) * 90)));

  function renderRibbon(dx, dy, color, alphaMul) {
    ctx.save();
    ctx.globalAlpha *= alphaMul;
    ctx.fillStyle = color;
    for (let k = 0; k <= steps; k++) {
      const f = k / steps;
      const u = lo + (hi - lo) * f;
      const fidx = u * (pts.length - 1);
      const i0 = Math.floor(fidx);
      const i1 = Math.min(pts.length - 1, i0 + 1);
      const frac = fidx - i0;
      const lx = pts[i0][0] + (pts[i1][0] - pts[i0][0]) * frac;
      const ly = pts[i0][1] + (pts[i1][1] - pts[i0][1]) * frac;
      const wx = pw.x + lx * pw.sx + dx;
      const wy = pw.y + ly * pw.sy + dy;
      const taper = Math.sin(f * Math.PI);
      const r = Math.max(1.5, baseR * (0.25 + 0.75 * taper));
      ctx.beginPath();
      ctx.arc(wx, wy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (rgbShift > 1.5) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    renderRibbon(-rgbShift, 0, 'rgba(255,40,90,0.7)', 0.75);
    renderRibbon(rgbShift, 0, 'rgba(40,220,255,0.7)', 0.75);
    ctx.restore();
  }
  ctx.save();
  ctx.shadowColor = 'rgba(130, 175, 255, 0.85)';
  ctx.shadowBlur = 16;
  renderRibbon(0, 0, evalColor(child(layer, 'fillColor'), tm.p, '#ffffffff'), 1);
  ctx.restore();
  return true;
}

function drawSingleLayerPass(ctx, layer, tm, env, byId, time, sceneW, sceneH, cam, colorOverride) {
  const w = resolveWorldTransform(layer, byId, time, sceneW, sceneH, cam);
  const extrude = getEffect(layer, '.extrude');
  const squeeze = getEffect(layer, '.squeeze');
  const sqVal = squeeze ? getProp(squeeze, 'strength', tm.p, [0])[0] : 0;

  ctx.save();
  ctx.translate(w.x, w.y);
  if (w.rz) ctx.rotate((w.rz * Math.PI) / 180);
  if (extrude) {
    const q = getProp(extrude, 'orient', tm.p, [0, 0, 0, 1]);
    const mat = quatTo2dMatrix(q);
    ctx.transform(mat[0], mat[1], mat[2], mat[3], 0, 0);
  }
  const sqX = 1 - sqVal * 0.35;
  const sqY = 1 + sqVal * 0.35;
  ctx.scale(w.sx * sqX, w.sy * sqY);
  if (w.px || w.py) ctx.translate(-w.px, -w.py);

  if (layer.tag === 'shape' || layer.tag === 'image' || layer.tag === 'video') {
    drawShapeLayer(ctx, layer, tm, env, colorOverride);
  } else if (layer.tag === 'text') {
    drawTextLayer(ctx, layer, tm.p, env, colorOverride);
  }
  ctx.restore();
}

function drawScene(ctx, scene, time, env, outW, outH, isInner) {
  const sceneW = Number(scene.attrs.width || env.sceneW || 1080);
  const sceneH = Number(scene.attrs.height || env.sceneH || 1920);
  const layers = (scene.kids || []).filter((k) => LAYERS.has(k.tag));
  const byId = new Map();
  for (let i = 0; i < layers.length; i++) {
    if (layers[i].attrs.id) byId.set(layers[i].attrs.id, layers[i]);
  }
  const cam = isInner ? null : resolveActiveCamera(layers, byId, time);

  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i];
    if (layer.tag === 'nullobj' || layer.tag === 'camera' || layer.attrs.hidden === 'true') continue;
    const tm = timingOf(layer, time);
    if (!tm) continue;

    const blink = getEffect(layer, '.blink2');
    if (blink) {
      const freq = getProp(blink, 'freq', tm.p, [4])[0];
      const phase = ((tm.localMs / 1000) * freq) % 1;
      if (phase >= 0.5) continue;
    }

    const op = opacityOf(layer, tm.p, tm.localMs, tm.e - tm.s);
    if (op <= 0.004) continue;

    const lift = getEffect(layer, '.lift');
    if (lift && !isInner) {
      const snap = env.pool.acquire(outW, outH);
      const sctx = snap.getContext('2d');
      sctx.drawImage(ctx.canvas, 0, 0);
      const tile = getEffect(layer, '.tile');
      const satvib = getEffect(layer, '.satvib');
      const rgb = getEffect(layer, '.rgbsep');
      const halftone = getEffect(layer, '.halftonedots');
      const scaleVal = tile ? getProp(tile, 'scale', tm.p, [1])[0] : 1;
      const satVal = satvib ? getProp(satvib, 'saturation', tm.p, [0])[0] : 0;
      const rgbStr = rgb ? getProp(rgb, 'strength', tm.p, [0])[0] : 0;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = op;
      ctx.globalCompositeOperation = mapBlendMode(layer.attrs.blending);
      if (satVal <= -0.5) ctx.filter = 'grayscale(100%)';
      ctx.translate(outW / 2, outH / 2);
      ctx.scale(scaleVal, scaleVal);
      ctx.drawImage(snap, -outW / 2, -outH / 2);
      if (rgbStr > 0.01) {
        const shift = rgbStr * 36;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = op * 0.35;
        ctx.drawImage(snap, -outW / 2 - shift, -outH / 2);
        ctx.drawImage(snap, -outW / 2 + shift, -outH / 2);
      }
      ctx.restore();

      if (halftone) {
        const hStr = getProp(halftone, 'strength', tm.p, [0.25])[0];
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = op * hStr * 0.35;
        ctx.fillStyle = '#000000';
        const step = Math.max(8, Math.round(outW / 42));
        for (let y = 0; y < outH; y += step) {
          for (let x = 0; x < outW; x += step) {
            ctx.beginPath();
            ctx.arc(x + ((y / step) % 2) * (step / 2), y, step * 0.22, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      env.pool.release(snap);
      continue;
    }

    if (layer.tag === 'embedScene') {
      const inner = child(layer, 'scene');
      if (!inner) continue;
      const innerW = Number(inner.attrs.width || sceneW);
      const innerH = Number(inner.attrs.height || sceneH);
      const inTime = Number(layer.attrs.inTime || 0);
      const innerTime = tm.localMs + inTime;

      const w = resolveWorldTransform(layer, byId, time, sceneW, sceneH, cam);
      const extrude = getEffect(layer, '.extrude');
      const blurFx = getEffect(layer, ['.gaussianblur', '.boxblur3']);
      const blurStr = blurFx ? getProp(blurFx, 'strength', tm.p, [0])[0] : 0;
      const expFx = getEffect(layer, '.exposure');
      const expVal = expFx ? getProp(expFx, 'exposure', tm.p, [0])[0] : 0;
      const tileFx = getEffect(layer, '.tile');
      const tileScale = tileFx ? getProp(tileFx, 'scale', tm.p, [1])[0] : 1;
      const stretchFx = getEffect(layer, '.stretch2');
      const stretchScale = stretchFx ? getProp(stretchFx, 'scale', tm.p, [1])[0] : 1;
      const waveFx = getEffect(layer, '.wavewarp2');
      const waveMag = waveFx ? getProp(waveFx, 'm2', tm.p, [0])[0] : 0;

      const bufW = Math.max(2, Math.round(innerW * env.scaleK));
      const bufH = Math.max(2, Math.round(innerH * env.scaleK));
      const hasMask = innerHasMask(inner);
      const needsBuf = hasMask || op < 0.995 || !!extrude || blurStr > 0.02 || Math.abs(expVal) > 0.08 || waveMag > 0.2 || (layer.attrs.blending && layer.attrs.blending !== 'normal');

      if (needsBuf) {
        const buf = env.pool.acquire(bufW, bufH);
        const bctx = buf.getContext('2d');
        bctx.save();
        bctx.scale(env.scaleK, env.scaleK);
        drawScene(bctx, inner, innerTime, env, bufW, bufH, true);
        bctx.restore();

        ctx.save();
        ctx.globalAlpha *= op;
        ctx.globalCompositeOperation = mapBlendMode(layer.attrs.blending);
        const filters = [];
        if (blurStr > 0.02) filters.push('blur(' + Math.min(36, blurStr * 24).toFixed(1) + 'px)');
        if (Math.abs(expVal) > 0.08) {
          const bright = Math.max(0.2, Math.min(2.6, Math.pow(2, expVal * 0.48)));
          filters.push('brightness(' + bright.toFixed(2) + ')');
        }
        if (filters.length) ctx.filter = filters.join(' ');
        ctx.translate(w.x, w.y);
        if (w.rz) ctx.rotate((w.rz * Math.PI) / 180);
        if (extrude) {
          const q = getProp(extrude, 'orient', tm.p, [0, 0, 0, 1]);
          const mat = quatTo2dMatrix(q);
          ctx.transform(mat[0], mat[1], mat[2], mat[3], 0, 0);
        }
        const totalS = tileScale * (1 + (stretchScale - 1) * 0.35);
        ctx.scale(w.sx * totalS, w.sy * totalS);
        ctx.translate(-innerW / 2 - w.px, -innerH / 2 - w.py);

        if (waveMag > 0.2) {
          const strips = 28;
          const sh = bufH / strips;
          const dsh = innerH / strips;
          const sp = getProp(waveFx, 'm1', tm.p, [12])[0];
          for (let s = 0; s < strips; s++) {
            const dx = Math.sin((s / strips) * sp * 0.4 + tm.p * 8) * waveMag * 6;
            ctx.drawImage(buf, 0, s * sh, bufW, sh, dx, s * dsh, innerW, dsh);
          }
        } else {
          ctx.drawImage(buf, 0, 0, bufW, bufH, 0, 0, innerW, innerH);
        }
        ctx.restore();
        env.pool.release(buf);
      } else {
        ctx.save();
        ctx.translate(w.x, w.y);
        if (w.rz) ctx.rotate((w.rz * Math.PI) / 180);
        const totalS = tileScale * (1 + (stretchScale - 1) * 0.35);
        ctx.scale(w.sx * totalS, w.sy * totalS);
        ctx.translate(-innerW / 2 - w.px, -innerH / 2 - w.py);
        drawScene(ctx, inner, innerTime, env, outW, outH, true);
        ctx.restore();
      }
      continue;
    }

    ctx.save();
    ctx.globalAlpha *= op;
    ctx.globalCompositeOperation = mapBlendMode(layer.attrs.blending);

    if (drawPathRepeatLayer(ctx, layer, layers, i, tm, env, byId, time, sceneW, sceneH, cam)) {
      ctx.restore();
      continue;
    }

    const blurFx = getEffect(layer, ['.gaussianblur', '.boxblur3']);
    const blurStr = blurFx ? getProp(blurFx, 'strength', tm.p, [0])[0] : 0;
    if (blurStr > 0.02) ctx.filter = 'blur(' + Math.min(48, blurStr * 20).toFixed(1) + 'px)';

    const echo = getEffect(layer, '.repeat.echokf');
    if (echo) {
      const eSec = getProp(echo, 'seconds', tm.p, [0.15])[0];
      const eCount = Math.min(8, Math.max(2, Math.round(getProp(echo, 'count', tm.p, [6])[0] * 0.55)));
      for (let k = eCount; k >= 1; k--) {
        const dt = (k / eCount) * eSec * 1000;
        const et = time - dt;
        const etm = timingOf(layer, et);
        if (!etm) continue;
        ctx.save();
        ctx.globalAlpha *= (1 - k / (eCount + 1)) * 0.32;
        drawSingleLayerPass(ctx, layer, etm, env, byId, et, sceneW, sceneH, cam, null);
        ctx.restore();
      }
    }

    const rgb = getEffect(layer, ['.rgbsep', '.chromaticzoomblur']);
    const rgbStr = rgb ? getProp(rgb, 'strength', tm.p, [0])[0] : 0;
    if (rgbStr > 0.008) {
      const shift = Math.min(28, rgbStr * 36);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha *= 0.55;
      ctx.translate(-shift, 0);
      drawSingleLayerPass(ctx, layer, tm, env, byId, time, sceneW, sceneH, cam, 'rgba(255,40,90,0.85)');
      ctx.translate(shift * 2, 0);
      drawSingleLayerPass(ctx, layer, tm, env, byId, time, sceneW, sceneH, cam, 'rgba(40,220,255,0.85)');
      ctx.restore();
    }

    drawSingleLayerPass(ctx, layer, tm, env, byId, time, sceneW, sceneH, cam, null);
    ctx.restore();
  }
}

function applyNameTexts(scene, nameParts) {
  if (!nameParts || !nameParts.length) return 0;
  const textLayers = collectNodes(scene, (n) => n.tag === 'text' && n.attrs.hidden !== 'true');
  const active = textLayers
    .map((l) => ({ layer: l, content: child(l, 'content') }))
    .filter((item) => item.content && String(item.content.text || '').trim().length > 0);
  if (!active.length) return 0;

  if (nameParts.length === 1) {
    const full = nameParts[0];
    const singleSlots = active.filter((a) => String(a.content.text).trim().length === 1);
    const multiSlots = active.filter((a) => String(a.content.text).trim().length > 1);
    if (singleSlots.length >= 2 && multiSlots.length >= 1) {
      const chars = Array.from(full.replace(/\s+/g, ''));
      for (let i = 0; i < singleSlots.length; i++) {
        const ch = chars[i < chars.length ? i : chars.length - 1] || full[0] || 'A';
        const orig = String(singleSlots[i].content.text).trim();
        singleSlots[i].content.text = orig === orig.toUpperCase() && orig !== orig.toLowerCase() ? ch.toUpperCase() : ch;
      }
      for (let i = 0; i < multiSlots.length; i++) {
        multiSlots[i].content.text = full;
      }
      return active.length;
    }
  }

  let count = 0;
  for (let i = 0; i < active.length; i++) {
    const nextVal = nameParts[i < nameParts.length ? i : nameParts.length - 1];
    if (nextVal) {
      active[i].content.text = nextVal;
      count++;
    }
  }
  return count;
}

async function renderIntroVid4(options) {
  const bundle = await loadProjectBundle();
  const scene = parseXml(bundle.xml);
  if (!scene) throw new Error('XML preset tidak valid.');

  const replacedTexts = applyNameTexts(scene, options.nameParts);

  const mediaMap = new Map();
  for (const [uri, img] of bundle.images.entries()) {
    mediaMap.set(uri, img);
  }

  const imageSlotUris = [];
  const mediaSlots = collectNodes(scene, (n) => n.tag === 'media')
    .filter((n) => String(n.attrs.type || '').startsWith('image/'))
    .map((n) => n.attrs.uri)
    .filter(Boolean);
  for (let i = 0; i < mediaSlots.length; i++) {
    if (imageSlotUris.indexOf(mediaSlots[i]) === -1) imageSlotUris.push(mediaSlots[i]);
  }

  if (options.quotedImageBuffer && options.quotedImageBuffer.length && imageSlotUris.length) {
    mediaMap.set(imageSlotUris[0], await decodeImageBuffer(options.quotedImageBuffer));
  }

  if (options.photoUrls && options.photoUrls.length && imageSlotUris.length) {
    for (let i = 0; i < options.photoUrls.length && i < imageSlotUris.length; i++) {
      const buf = await downloadUrl(options.photoUrls[i], 'image/*');
      mediaMap.set(imageSlotUris[i], await decodeImageBuffer(buf));
    }
  }

  const sceneW = Number(scene.attrs.width || 1080);
  const sceneH = Number(scene.attrs.height || 1920);
  const ratio = Math.min(1, CONFIG.maxSide / Math.max(sceneW, sceneH));
  const outW = Math.max(2, Math.round((sceneW * ratio) / 2) * 2);
  const outH = Math.max(2, Math.round((sceneH * ratio) / 2) * 2);
  const fps = CONFIG.fps;
  const scaleK = outW / sceneW;
  const totalMs = Math.max(1000, Math.min(60000, Number(scene.attrs.totalTime || 6585)));
  const totalFrames = Math.floor((totalMs / 1000) * fps);

  const env = {
    mediaMap: mediaMap,
    videoFrames: bundle.videoFrames,
    fontMap: bundle.fontMap,
    fxCache: new Map(),
    pool: createPool(),
    scaleK: scaleK,
    sceneW: sceneW,
    sceneH: sceneH
  };

  const canvas = createCanvas(outW, outH);
  const ctx = canvas.getContext('2d');
  const stamp = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  const outPath = path.join(os.tmpdir(), 'introvid4_' + stamp + '.mp4');
  const tempAudios = [];
  const audioTracks = [];

  if (options.audioBuffer && options.audioBuffer.length) {
    const p = path.join(os.tmpdir(), 'introvid4_aud_user_' + stamp + '.mp4');
    fs.writeFileSync(p, options.audioBuffer);
    tempAudios.push(p);
    audioTracks.push({ path: p, delayMs: 0, inMs: 0, outMs: 0, gain: 1 });
  } else if (options.audioUrl) {
    const abuf = await downloadUrl(options.audioUrl, '*/*');
    const p = path.join(os.tmpdir(), 'introvid4_aud_url_' + stamp + '.mp4');
    fs.writeFileSync(p, abuf);
    tempAudios.push(p);
    audioTracks.push({ path: p, delayMs: 0, inMs: 0, outMs: 0, gain: 1 });
  } else {
    const audioLayers = collectNodes(scene, (n) => n.tag === 'audio' && n.attrs.hidden !== 'true');
    for (let i = 0; i < audioLayers.length; i++) {
      const al = audioLayers[i];
      const src = al.attrs.src || '';
      const abuf = bundle.audioFiles.get(src);
      if (!abuf) continue;
      const p = path.join(os.tmpdir(), 'introvid4_aud_' + i + '_' + stamp + '.mp4');
      fs.writeFileSync(p, abuf);
      tempAudios.push(p);
      const gainNode = child(al, 'gain');
      const gainVal = gainNode && gainNode.attrs && gainNode.attrs.value !== undefined ? Number(gainNode.attrs.value) : 1;
      audioTracks.push({
        path: p,
        delayMs: Math.max(0, Math.round(Number(al.attrs.startTime || 0))),
        inMs: Math.max(0, Number(al.attrs.inTime || 0)),
        outMs: Math.max(0, Number(al.attrs.outTime || 0)),
        gain: isNaN(gainVal) ? 1 : gainVal
      });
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
        imageLoaded: bundle.imageLoaded,
        imageTotal: bundle.imageTotal,
        audioCount: audioTracks.length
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
  let text = String(rawText || '').trim();
  let photoUrls = [];
  let audioUrl = '';

  const fotoMatch = text.match(/--foto\s+([^\n]+?)(?=\s--|$)/i);
  if (fotoMatch) {
    photoUrls = fotoMatch[1]
      .replace(/(https?:\/\/)/gi, '|$1')
      .split(/[|\s]+/)
      .map((s) => s.trim())
      .filter((u) => /^https?:\/\//i.test(u));
    text = text.replace(fotoMatch[0], '').trim();
  }

  const audMatch = text.match(/--audio\s+(\S+)/i);
  if (audMatch) {
    audioUrl = audMatch[1].trim();
    text = text.replace(audMatch[0], '').trim();
  }

  const nameParts = text
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  return { nameParts: nameParts, photoUrls: photoUrls, audioUrl: audioUrl };
}

let renderQueue = Promise.resolve();

const handler = async (m, ctx = {}) => {
  const sock = ctx.sock || ctx.conn || null;
  const prefix = ctx.prefix || ctx.usedPrefix || m.prefix || '.';
  const cmd = ctx.command || m.command || 'introvid4';
  const rawText = String(ctx.text !== undefined ? ctx.text : (m.text || '')).trim();
  const parsed = parseArgs(rawText);

  if (rawText.toLowerCase() === 'xml') {
    await react(sock, m, '⏳');
    try {
      const fetched = await fetchProjectXmlAndManifest();
      await sock.sendMessage(
        m.chat,
        {
          document: Buffer.from(fetched.xml, 'utf8'),
          mimetype: 'text/xml',
          fileName: 'introvid4_preset.xml',
          caption: nahidaText('File XML preset introvid 4 berhasil diambil.', null, 'INTROVID 4')
        },
        { quoted: resolveQuoted(m) }
      );
      await react(sock, m, '✅');
    } catch (err) {
      await react(sock, m, '❌');
      await reply(sock, m, nahidaText(
        'Gagal mengambil XML introvid 4.',
        [['Alasan', err && err.message ? err.message : String(err)]],
        'INTROVID 4'
      ));
    }
    return;
  }

  if (rawText.toLowerCase() === 'clear') {
    try { fs.rmSync(CACHE_DIR, { recursive: true, force: true }); } catch (_err) {}
    await react(sock, m, '✅');
    return reply(sock, m, nahidaText('Cache preset introvid 4 berhasil dibersihkan.', null, 'INTROVID 4'));
  }

  if (!parsed.nameParts.length && !parsed.photoUrls.length && !(m && m.quoted)) {
    await react(sock, m, '🌿');
    return reply(sock, m, nahidaText(
      'Kirim nama untuk dirender langsung dari preset AM introvid 4 lengkap dengan bintang intro, ribbon slash, efek huruf per huruf, dan audionya.',
      [
        ['Format', prefix + cmd + ' <nama>'],
        ['Contoh', prefix + cmd + ' Sinju'],
        ['Custom huruf', prefix + cmd + ' S | I | N | J | SINJU'],
        ['Ganti audio', 'Reply audio/video atau tambah --audio <url>'],
        ['Export XML', prefix + cmd + ' xml']
      ],
      'INTROVID 4'
    ));
  }

  await react(sock, m, '⏳');
  await reply(sock, m, nahidaText(
    'Aku sedang mengambil aset preset AM dan merender video introvid 4 kamu, tunggu sebentar ya.',
    [
      ['Nama', parsed.nameParts.length ? parsed.nameParts.join(' | ') : 'Default preset'],
      ['Resolusi', 'Auto preset @ ' + CONFIG.fps + 'fps']
    ],
    'INTROVID 4'
  ));

  const task = renderQueue.then(async () => {
    const audioBuffer = await extractQuotedAudio(m);
    const quotedImageBuffer = await extractQuotedImage(m);
    const result = await renderIntroVid4({
      nameParts: parsed.nameParts,
      photoUrls: parsed.photoUrls,
      audioUrl: parsed.audioUrl,
      audioBuffer: audioBuffer,
      quotedImageBuffer: quotedImageBuffer
    });
    const caption = nahidaText(
      'Video introvid 4 kamu sudah selesai dirender langsung dari preset AM.',
      [
        ['Nama', parsed.nameParts.length ? parsed.nameParts.join(' | ') : 'Default preset'],
        ['Resolusi', result.stats.width + 'x' + result.stats.height + ' @ ' + CONFIG.fps + 'fps'],
        ['Durasi', result.stats.durationSec + ' detik'],
        ['Elemen media', result.stats.imageLoaded + '/' + result.stats.imageTotal + ' | Audio: ' + result.stats.audioCount]
      ],
      'INTROVID 4'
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
      'Maaf ya, render introvid 4 belum berhasil.',
      [['Alasan', err && err.message ? err.message : String(err)]],
      'INTROVID 4'
    ));
  });

  renderQueue = task.catch(() => {});
  return task;
};

handler.help = ['introvid4 <nama>'];
handler.tags = ['maker'];
handler.command = ['introvid4'];

export default handler;
