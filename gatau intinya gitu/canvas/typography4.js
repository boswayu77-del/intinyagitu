/*
 * Name = Typography 2
 * Creator = Sinjuganteng
 * Bot = NAHIDA AU
 * Note = jgn hps wm buat g mdh
*/

import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import { downloadContentFromMessage } from '@whiskeysockets/baileys'
import { spawn } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'

const SIZE = 720
const FPS = 30
const TOTAL = 801
const K = SIZE / 576
const FONT_DIR = path.join(process.cwd(), 'tmp', 'typography4_fonts')
const DEFAULT_AUDIO_PATH = path.join(FONT_DIR, 'typography4_sound.mp3')
const DEFAULT_AUDIO_URLS = [
  'https://raw.githubusercontent.com/boswayu77-del/intinyagitu/main/gatau%20intinya%20gitu/assets/typography4_sound.mp3',
  'https://github.com/boswayu77-del/intinyagitu/raw/main/gatau%20intinya%20gitu/assets/typography4_sound.mp3'
]

const TEKS = [
  'I hold',
  'imagination',
  'cover all',
  'of the',
  'Sadness',
  "I don't fell",
  'something',
  'Spesial',
  'trun on the phone to get',
  'a some special',
  'Never Thought',
  "I'd living in true",
  'the truth that been has so blue'
]

const FONTS = [
  ['T4Sign', 'allison', 400, 'ofl/allison/Allison-Regular.ttf'],
  ['T4Elegant', 'italianno', 400, 'ofl/italianno/Italianno-Regular.ttf'],
  ['T4Brush', 'yellowtail', 400, 'apache/yellowtail/Yellowtail-Regular.ttf'],
  ['T4Serif', 'dm-serif-display', 400, 'ofl/dmserifdisplay/DMSerifDisplay-Regular.ttf'],
  ['T4Sans', 'poppins', 500, 'ofl/poppins/Poppins-Medium.ttf'],
  ['T4Bold', 'poppins', 600, 'ofl/poppins/Poppins-SemiBold.ttf'],
  ['T4Plain', 'arimo', 400, 'ofl/arimo/Arimo%5Bwght%5D.ttf']
]

let fontsReady = false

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

async function ensureDefaultAudio() {
  fs.mkdirSync(FONT_DIR, { recursive: true })
  if (fs.existsSync(DEFAULT_AUDIO_PATH) && fs.statSync(DEFAULT_AUDIO_PATH).size > 1000) {
    return DEFAULT_AUDIO_PATH
  }
  for (const url of DEFAULT_AUDIO_URLS) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(25000) })
      if (!res.ok) continue
      const ct = String(res.headers.get('content-type') || '').toLowerCase()
      if (ct.includes('text/html')) continue
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.length < 1000) continue
      fs.writeFileSync(DEFAULT_AUDIO_PATH, buf)
      return DEFAULT_AUDIO_PATH
    } catch {}
  }
  return null
}

async function loadFonts() {
  if (fontsReady) return
  fs.mkdirSync(FONT_DIR, { recursive: true })
  const missing = []
  for (const [family, id, weight, repo] of FONTS) {
    const file = path.join(FONT_DIR, `${family}.ttf`)
    if (!fs.existsSync(file)) {
      const urls = [
        `https://cdn.jsdelivr.net/fontsource/fonts/${id}@latest/latin-${weight}-normal.ttf`,
        `https://raw.githubusercontent.com/google/fonts/main/${repo}`
      ]
      for (const url of urls) {
        try {
          const res = await fetch(url, { signal: AbortSignal.timeout(20000) })
          if (!res.ok) continue
          fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()))
          break
        } catch {}
      }
    }
    if (fs.existsSync(file)) GlobalFonts.register(fs.readFileSync(file), family)
    else missing.push(id)
  }
  if (missing.length) throw new Error(`Font gagal diunduh: ${missing.join(', ')}. Taruh manual di ${FONT_DIR}`)
  fontsReady = true
}

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const lerp = (a, b, t) => a + (b - a) * t
const ease = t => 1 - Math.pow(1 - clamp(t), 3)
const easeBack = t => {
  const c1 = 1.45
  const c3 = c1 + 1
  const x = clamp(t) - 1
  return 1 + c3 * x * x * x + c1 * x * x
}
const RAD = Math.PI / 180

function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function track(keys) {
  const list = Object.entries(keys).map(([f, v]) => [+f, [].concat(v)]).sort((a, b) => a[0] - b[0])
  return f => {
    if (f <= list[0][0]) return list[0][1]
    const last = list[list.length - 1]
    if (f >= last[0]) return last[1]
    let i = 0
    while (list[i + 1][0] < f) i++
    const [fa, a] = list[i]
    const [fb, b] = list[i + 1]
    const t = (f - fa) / (fb - fa)
    return a.map((v, n) => lerp(v, b[n], t))
  }
}

function floatMotion(f, phase, ampX, ampY, ampAng, ampScale, speed) {
  const sp = speed || 1
  const t = (f / FPS) * sp + phase
  return {
    dx: Math.sin(t * 1.65) * ampX + Math.cos(t * 0.85) * (ampX * 0.45),
    dy: Math.cos(t * 1.35 + 0.6) * ampY + Math.sin(t * 2.1) * (ampY * 0.35),
    dang: Math.sin(t * 1.45 + 1.1) * ampAng + Math.cos(t * 0.7) * (ampAng * 0.4),
    sx: 1 + Math.sin(t * 1.2 + 0.4) * ampScale,
    sy: 1 + Math.cos(t * 1.5 + 1.7) * ampScale,
    skewX: Math.sin(t * 1.1 + 2.2) * (ampScale * 0.85),
    curlWave: Math.sin(t * 2.2 + 0.5) * 0.055 + Math.cos(t * 1.3) * 0.03
  }
}

const CAM_A = track({
  0: [262, 462, 6.6, 24], 6: [205, 425, 6.0, 22], 12: [166.5, 391.3, 5.37, 19.8], 15: [165.3, 391.6, 5.0, 18.9], 18: [165.5, 392.7, 4.58, 17.9],
  21: [165.9, 393.4, 4.21, 17.5], 24: [166.3, 394.1, 3.85, 17.3], 27: [166.2, 394.7, 3.52, 17.1], 30: [165.5, 395.1, 3.22, 16.9], 33: [163.9, 395.3, 2.96, 16.7],
  36: [161.4, 395.3, 2.73, 16.5], 39: [158.4, 395.1, 2.54, 16.1], 42: [155.3, 394.7, 2.4, 15.8], 45: [152.8, 394.4, 2.33, 15.4], 48: [151.8, 394.2, 2.33, 15.1],
  51: [152.7, 392.8, 2.33, 14.7], 54: [155.8, 390, 2.33, 13.9], 57: [160.9, 385.8, 2.33, 13.1], 60: [167.5, 380.1, 2.33, 12], 63: [175.6, 372.5, 2.33, 10.8],
  66: [184.5, 363.6, 2.33, 9.6], 69: [194.2, 353.2, 2.33, 8.2], 72: [204.4, 341.9, 2.33, 6.8], 75: [215, 330.3, 2.34, 5.5], 78: [225.4, 319.3, 2.34, 4.2],
  81: [235.9, 309.2, 2.34, 3.1], 84: [245.8, 300.7, 2.34, 2.2], 87: [254.5, 294.3, 2.34, 1.5], 90: [261.9, 289.8, 2.34, 0.9], 93: [267.7, 287.1, 2.34, 0.7],
  96: [271.9, 285.7, 2.33, 0.7], 99: [273.9, 285.3, 2.31, 0.8], 103: [272, 285.3, 2.0, 1.4], 105: [270.5, 285.4, 1.81, 1.8], 108: [269.5, 285.4, 1.8, 1.85],
  111: [266.3, 284.2, 1.79, 2.06], 114: [263.2, 282.7, 1.77, 2.18], 117: [261, 281.6, 1.74, 2.2], 120: [256.5, 279.7, 1.39, 2.23], 123: [256.1, 279.5, 1.38, 2.23],
  126: [257.8, 279.9, 1.36, 2.12], 129: [261.2, 281.2, 1.35, 1.99], 132: [263, 282, 1.3, 1.8], 135: [276, 287, 1.02, 1.1], 138: [277.7, 287.6, 1, 0.99],
  141: [283.2, 288.4, 1, 0.52], 144: [288, 288, 1, 0], 147: [293.8, 285.7, 1, -0.49], 150: [301.9, 282, 0.99, -0.82], 152: [318, 276, 0.72, -3]
})

const CAM_B = track({
  153: [-190, 190, 0.84, 2.5], 156: [-85, 185, 0.84, 2.5], 159: [14.7, 178.7, 0.843, 2.51], 162: [129.1, 165.6, 0.844, 2.75], 165: [224.3, 157.1, 0.847, 2.61],
  168: [273.8, 156.2, 0.857, 2.23], 171: [284.9, 155.7, 0.861, 2.21], 174: [294.4, 154.8, 0.872, 1.78], 177: [302.6, 161.6, 0.904, -0.3], 180: [307.7, 181, 0.939, -3.1],
  183: [313.7, 207.5, 0.967, -5.52], 186: [322.1, 224.7, 0.995, -6.36], 189: [323.6, 228.3, 1.013, -6.16], 192: [312.9, 226.1, 1.023, -5.44], 195: [291.1, 228.5, 1.035, -4.29],
  198: [278.5, 241.8, 1.018, -3.37], 201: [278.3, 262.4, 1.008, -1.37], 204: [288, 288, 1, 0], 207: [307.1, 318.1, 0.967, 0.66], 210: [332.1, 352.5, 0.941, 0.99],
  213: [361.5, 389.6, 0.916, 1.17], 216: [392.3, 428.3, 0.903, 1.49], 219: [423.4, 465.7, 0.885, 1.85], 222: [450.5, 500.6, 0.878, 2.07], 225: [471.8, 532.3, 0.874, 1.74],
  228: [482.2, 558.6, 0.888, 0.6], 231: [486.8, 580.3, 0.892, -0.15], 234: [488.9, 596.9, 0.899, -0.62], 237: [489, 611.5, 0.898, -0.09], 240: [487.6, 620.6, 0.896, 0.5],
  243: [484.8, 625.5, 0.892, 1.22], 246: [481, 630.4, 0.887, 2.1], 249: [475.7, 635.3, 0.878, 3.03], 252: [468.7, 639, 0.867, 4.05], 255: [459.4, 641.5, 0.852, 5.01],
  258: [448.4, 642.9, 0.834, 6], 261: [436.1, 642.8, 0.812, 6.85], 264: [423.7, 641.9, 0.787, 7.59], 267: [412.5, 641.3, 0.757, 8.15], 270: [404.7, 641.3, 0.723, 8.61],
  273: [401, 643.2, 0.682, 9.05], 276: [402.5, 647.3, 0.634, 9.4], 279: [411.4, 653.2, 0.578, 9.83], 282: [426.8, 662, 0.508, 10.36], 286: [420, 640, 0.34, 11], 290: [400, 600, 0.2, 12]
})

const CAM_C = track({
  286: [301, 284, 4.6, 1.5], 290: [301.5, 284, 3.1, 1.3], 294: [301.7, 283.6, 2.34, 1.12], 297: [301.9, 283.3, 2.01, 0.86], 300: [301.3, 282.7, 1.79, 0.65],
  303: [301.2, 281.1, 1.61, 0.23], 306: [300.1, 279.1, 1.47, -0.12], 309: [299.2, 277.7, 1.37, -0.28], 312: [297.7, 277.4, 1.28, -0.38], 315: [296.5, 278.3, 1.22, -0.51],
  318: [295.5, 280.2, 1.16, -0.56], 321: [294.3, 282.8, 1.11, -0.55], 324: [292.9, 285.4, 1.07, -0.45], 327: [290.8, 287.4, 1.03, -0.26], 330: [288, 288, 1, 0],
  333: [284.5, 286.1, 0.978, 0.35], 336: [280.6, 283.7, 0.956, 0.74], 339: [277.6, 280.1, 0.939, 1.14], 342: [275.6, 276.7, 0.924, 1.52], 345: [275.7, 273.6, 0.913, 1.91],
  348: [278.2, 272, 0.9, 2.29], 351: [283.8, 271.9, 0.889, 2.65], 354: [291, 272.8, 0.877, 2.96], 357: [299.5, 274.3, 0.866, 3.21], 360: [308.1, 276, 0.854, 3.42],
  363: [315.5, 276.9, 0.842, 3.55], 366: [320.5, 277, 0.827, 3.63], 369: [323.1, 275.9, 0.811, 3.63], 372: [322.8, 273.8, 0.788, 3.57], 375: [319.4, 270.4, 0.761, 3.43],
  378: [314.2, 266.8, 0.731, 3.22], 381: [308, 263.6, 0.692, 2.96], 384: [301.5, 261.5, 0.643, 2.67], 387: [295.8, 261.1, 0.573, 2.33], 391: [292, 264, 0.44, 2], 397: [290, 272, 0.22, 1]
})

const CAM_D = track({
  402: [285, 285, 3.3, 3], 408: [285.5, 285.5, 2.375, 3.07], 411: [287.3, 286.6, 2.09, 3.22], 414: [288.8, 288, 1.84, 3.27], 417: [289.9, 289.8, 1.62, 3.13],
  420: [289.9, 291.2, 1.43, 2.96], 423: [287.8, 291.8, 1.275, 2.75], 426: [283.7, 291.3, 1.147, 2.47], 429: [277.3, 289.6, 1.043, 2.07], 432: [269.8, 287.2, 0.964, 1.71],
  435: [262.1, 284.7, 0.902, 1.31], 438: [256.4, 283.2, 0.855, 0.99], 441: [252.8, 283, 0.82, 0.74], 444: [252.7, 284.6, 0.796, 0.47], 447: [255.9, 287.9, 0.783, 0.18],
  450: [261.5, 291.8, 0.777, -0.1], 453: [268.3, 295.5, 0.777, -0.34], 456: [274.9, 298.2, 0.783, -0.57], 459: [280.3, 299.3, 0.793, -0.72], 462: [284.4, 298.6, 0.811, -0.86],
  465: [286.9, 296.2, 0.831, -0.82], 468: [287.8, 293.2, 0.858, -0.69], 471: [287.9, 290.2, 0.891, -0.59], 474: [287.8, 288.1, 0.926, -0.52], 477: [287.7, 287.3, 0.964, -0.28],
  480: [288, 288, 1, 0], 483: [288.7, 289.8, 1.032, 0.33], 486: [289.6, 292.3, 1.059, 0.65], 489: [290.5, 294.7, 1.079, 1.03], 492: [291.2, 296.8, 1.093, 1.36],
  495: [291.8, 297.8, 1.097, 1.67], 498: [292.7, 297.7, 1.097, 1.99], 501: [295.5, 296.4, 1.097, 2.19], 504: [303, 294.1, 1.101, 2.02], 507: [320.4, 291.2, 1.11, 0.71],
  510: [360.8, 287.4, 1.146, -3.69], 513: [428.9, 283.6, 1.216, -12.4], 516: [530, 278, 1.3, -24]
})

const CAM_E = track({
  516: [278, 284, 2.15, 49], 519: [282.2, 281.8, 1.89, 40.4], 522: [283.4, 280.4, 1.7, 32.1], 525: [285.8, 279.3, 1.55, 25.3], 528: [289, 279.7, 1.43, 20],
  531: [292.4, 281.3, 1.325, 15.4], 534: [295.4, 283.8, 1.24, 11.4], 537: [297, 286.4, 1.16, 8], 540: [296.3, 288.5, 1.1, 4.9], 543: [293, 289.2, 1.047, 2.3],
  546: [288, 288, 1, 0], 549: [281.7, 285.4, 0.96, -2.1], 552: [275.7, 281.9, 0.927, -4], 555: [272, 279, 0.9, -5.9], 558: [273.1, 278.2, 0.878, -7.9],
  561: [281.6, 281.3, 0.862, -10.5], 564: [304.8, 292.6, 0.848, -14.2], 567: [358.2, 325.9, 0.84, -21.3], 570: [409.9, 371.8, 0.841, -31.5], 574: [480, 440, 0.84, -44]
})

const CAM_F = track({
  575: [279, 291, 2.99, -2.6], 576: [281.3, 290.8, 2.91, -2.76], 579: [287.3, 291.2, 2.74, -3.06], 582: [292.5, 291.4, 2.59, -3.19], 585: [297.2, 291, 2.45, -3.28],
  588: [301, 290.1, 2.31, -3.27], 591: [304, 289.3, 2.19, -3.24], 594: [306.6, 288.4, 2.06, -3.11], 597: [308.9, 288.2, 1.96, -2.92], 600: [310.9, 288.5, 1.86, -2.65],
  603: [312.6, 289.6, 1.78, -2.38], 606: [313.7, 291.2, 1.72, -2.05], 609: [313.9, 292.9, 1.68, -1.72], 612: [312, 294, 1.5, -1.4], 618: [308.4, 295.7, 1.34, -0.8],
  621: [304.1, 294.5, 1.34, -0.53], 624: [299.8, 292.7, 1.335, -0.26], 627: [294, 290, 1.12, -0.1], 630: [288, 288, 1, 0], 639: [290.5, 287.5, 0.995, -0.2],
  642: [298, 290, 1.14, -0.5], 648: [308.8, 294.3, 1.33, -0.97], 651: [313.4, 295.4, 1.35, -1.32], 655: [315, 296, 1.2, -1.4], 660: [320, 298, 0.8, -1.5]
})

const BLUR = track({
  0: 0, 99: 0, 101: 2, 103: 7, 105: 3, 108: 0, 115: 0, 117: 6, 120: 2, 122: 0, 130: 0, 133: 6, 135: 2, 138: 0, 148: 0, 151: 6, 153: 9, 156: 3, 159: 0,
  283: 0, 287: 4, 289: 6, 292: 2, 296: 0, 384: 0, 390: 4, 396: 6, 400: 0, 509: 0, 513: 5, 516: 8, 519: 3, 523: 0, 565: 0, 570: 5, 574: 9, 578: 3, 582: 0,
  609: 0, 612: 7, 615: 2, 618: 0, 624: 0, 627: 5, 630: 0, 639: 0, 642: 6, 646: 0, 651: 0, 654: 7, 659: 9, 664: 2, 668: 0
})

const WASH = track({
  0: 0, 282: 0, 289: 0.7, 292: 0.25, 296: 0, 386: 0, 392: 0.45, 397: 1, 402: 0.85, 408: 0, 514: 0, 516: 0.35, 521: 0, 570: 0, 574: 0.45, 579: 0, 656: 0, 660: 0.75, 665: 0
})

function camApply(ctx, cam) {
  const [wx, wy, s, r] = cam
  ctx.setTransform(K, 0, 0, K, 0, 0)
  ctx.translate(288, 288)
  ctx.rotate(r * RAD)
  ctx.scale(s, s)
  ctx.translate(-wx, -wy)
}

function toWorld(cam, x, y) {
  const [wx, wy, s, r] = cam
  const dx = (x - 288) / s
  const dy = (y - 288) / s
  const c = Math.cos(r * RAD)
  const n = Math.sin(r * RAD)
  return [wx + c * dx + n * dy, wy - n * dx + c * dy]
}

function spline(points, steps = 14) {
  const out = []
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(points.length - 1, i + 2)]
    for (let j = 0; j < steps; j++) {
      const t = j / steps
      const t2 = t * t
      const t3 = t2 * t
      out.push([0, 1].map(k => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3)))
    }
  }
  out.push(points[points.length - 1])
  return out
}

function strokeLine(ctx, pts, progress, width, color) {
  if (progress <= 0) return
  const n = Math.max(2, Math.round(pts.length * clamp(progress)))
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < n; i++) ctx.lineTo(pts[i][0], pts[i][1])
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = color
  ctx.stroke()
}

const STRING_A1 = spline([[196, 266], [150, 274], [108, 270], [82, 250], [80, 224], [97, 211], [121, 221], [134, 191], [157, 180], [172, 197], [167, 229], [150, 266], [136, 304]])
const STRING_A2 = spline([[290, 196], [330, 188], [370, 197], [398, 214], [414, 240]])
const CURVE_B = spline([[374, 240], [363, 182], [365, 112], [378, 66], [406, 47], [446, 49], [468, 72], [466, 106], [452, 140], [439, 175], [453, 156], [481, 147], [516, 156], [531, 186], [527, 226], [505, 255], [470, 272], [430, 278], [382, 262], [340, 262], [300, 276], [254, 301], [214, 342], [180, 392], [162, 442], [161, 491], [180, 536], [216, 569], [262, 578], [306, 564], [346, 535]], 10)
const WAVE_B = spline([[0, 225], [60, 231], [130, 228], [190, 205], [240, 150], [300, 137], [380, 160], [440, 195], [486, 236]].map(([x, y]) => toWorld(CAM_B(246), x, y)))
const STRING_F1 = spline([[62, -12], [90, 60], [116, 118], [150, 160], [192, 187], [248, 210], [300, 221], [348, 217], [392, 209], [434, 216], [455, 235]])
const STRING_F2 = spline([[478, 276], [432, 308], [392, 350], [362, 398], [348, 446]])

function cover(ctx, img, x, y, w, h) {
  const r = Math.max(w / img.width, h / img.height)
  const sw = w / r
  const sh = h / r
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) * 0.35, sw, sh, x, y, w, h)
}

function fit(ctx, text, family, size, max) {
  ctx.font = `${size}px ${family}`
  const w = ctx.measureText(text).width
  if (w > max) {
    size *= max / w
    ctx.font = `${size}px ${family}`
  }
  return size
}

function reveal(ctx, text, x, y, size, progress) {
  if (progress <= 0) return
  const w = ctx.measureText(text).width
  ctx.save()
  if (progress < 1) {
    ctx.beginPath()
    ctx.rect(x - w / 2 - size * 0.2, y - size * 1.2, (w + size * 0.4) * progress, size * 2.4)
    ctx.clip()
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x, y)
  ctx.restore()
}

function polaroid(ctx, o) {
  const w = o.w
  const h = w * 1.21
  const dev = o.px * K
  const hw = w / 2
  const hh = h / 2
  let cur = null
  if (o.curl && (o.curl[1] > 0.02 || o.curl[2] > 0.02)) {
    const [corner, a, b] = o.curl
    const sx = corner[1] === 'r' ? 1 : -1
    const sy = corner[0] === 'b' ? 1 : -1
    const k = [sx * hw, sy * hh]
    const ca = clamp(a, 0.02, 0.98)
    const cb = clamp(b, 0.02, 0.98)
    const p = [k[0] - sx * ca * w, k[1]]
    const q = [k[0], k[1] - sy * cb * h]
    const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
    const inner = [mid[0] + (mid[0] - k[0]) * 0.28, mid[1] + (mid[1] - k[1]) * 0.28]
    const flap = [mid[0] + (mid[0] - k[0]) * 0.96, mid[1] + (mid[1] - k[1]) * 0.96]
    cur = { sx, sy, k, p, q, mid, inner, flap, lift: (ca + cb) * 0.5 }
  }
  const shape = () => {
    ctx.beginPath()
    if (!cur) {
      ctx.rect(-hw, -hh, w, h)
      return
    }
    const { sx, sy, p, q, inner } = cur
    ctx.moveTo(p[0], p[1])
    ctx.lineTo(-sx * hw, sy * hh)
    ctx.lineTo(-sx * hw, -sy * hh)
    ctx.lineTo(sx * hw, -sy * hh)
    ctx.lineTo(q[0], q[1])
    ctx.quadraticCurveTo(inner[0], inner[1], p[0], p[1])
    ctx.closePath()
  }
  ctx.save()
  ctx.translate(o.x, o.y)
  ctx.rotate(o.ang * RAD)
  if (o.skewX || o.sx || o.sy) {
    const sx = o.sx !== undefined ? o.sx : 1
    const sy = o.sy !== undefined ? o.sy : 1
    const sk = o.skewX !== undefined ? o.skewX : 0
    ctx.transform(sx, sk * 0.35, sk, sy, 0, 0)
  }
  if (cur) {
    const { k, p, q, mid } = cur
    const out = [k[0] + (k[0] - mid[0]) * 0.26, k[1] + (k[1] - mid[1]) * 0.26]
    const g = ctx.createLinearGradient(mid[0], mid[1], out[0], out[1])
    g.addColorStop(0, 'rgba(32,26,46,0.82)')
    g.addColorStop(0.55, 'rgba(65,58,80,0.42)')
    g.addColorStop(1, 'rgba(90,85,100,0)')
    ctx.beginPath()
    ctx.moveTo(p[0], p[1])
    ctx.lineTo(out[0], out[1])
    ctx.lineTo(q[0], q[1])
    ctx.closePath()
    ctx.fillStyle = g
    ctx.fill()
  }
  const liftBoost = cur ? (1 + cur.lift * 0.35) : 1
  ctx.save()
  ctx.shadowColor = 'rgba(25,18,40,0.44)'
  ctx.shadowBlur = Math.min(76, w * 0.115 * dev * liftBoost)
  ctx.shadowOffsetX = w * 0.026 * dev * liftBoost
  ctx.shadowOffsetY = w * 0.038 * dev * liftBoost
  shape()
  ctx.fillStyle = '#d2d1dc'
  ctx.fill()
  ctx.restore()
  ctx.save()
  shape()
  ctx.clip()
  const fg = ctx.createLinearGradient(-hw, -hh, hw, hh)
  fg.addColorStop(0, '#c6c5d1')
  fg.addColorStop(0.6, '#d8d7e1')
  fg.addColorStop(1, '#cccbd6')
  ctx.fillStyle = fg
  ctx.fillRect(-hw, -hh, w, h)
  const wx = -0.44 * w
  const wy = -0.535 * w
  const ww = 0.88 * w
  const wh = 0.905 * w
  ctx.fillStyle = '#111114'
  ctx.fillRect(wx, wy, ww, wh)
  if (o.img) cover(ctx, o.img, wx, wy, ww, wh)
  if (o.dim) {
    ctx.fillStyle = `rgba(95,92,108,${o.dim})`
    ctx.fillRect(wx, wy, ww, wh)
  }
  const vg = ctx.createRadialGradient(0, wy + wh * 0.45, ww * 0.3, 0, wy + wh * 0.45, ww * 0.78)
  vg.addColorStop(0, 'rgba(0,0,0,0)')
  vg.addColorStop(1, 'rgba(0,0,0,0.45)')
  ctx.fillStyle = vg
  ctx.fillRect(wx, wy, ww, wh)
  ctx.strokeStyle = 'rgba(40,36,60,0.45)'
  ctx.lineWidth = w * 0.006
  ctx.strokeRect(wx, wy, ww, wh)
  if (o.music) {
    const y = 0.485 * w
    ctx.fillStyle = '#19191d'
    ctx.beginPath()
    ctx.arc(-0.33 * w, y, 0.055 * w, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#d6d5df'
    ctx.beginPath()
    ctx.moveTo(-0.347 * w, y - 0.027 * w)
    ctx.lineTo(-0.302 * w, y)
    ctx.lineTo(-0.347 * w, y + 0.027 * w)
    ctx.closePath()
    ctx.fill()
    const r = rng(77)
    ctx.fillStyle = '#19191d'
    for (let i = 0; i < 24; i++) {
      const pulse = o.f !== undefined ? (0.82 + 0.28 * Math.sin(o.f * 0.25 + i * 0.7)) : 1
      const bh = w * (0.025 + r() * 0.085) * pulse
      ctx.fillRect(-0.23 * w + i * 0.0265 * w, y - bh / 2, 0.013 * w, bh)
    }
  } else if (o.cap) {
    ctx.fillStyle = o.color || '#b3202a'
    const size = fit(ctx, o.cap, o.font || 'T4Sign', w * (o.size || 0.2), w * 0.84)
    const rev = o.reveal !== undefined ? o.reveal : 1
    reveal(ctx, o.cap, o.capX || 0, 0.485 * w, size, rev)
  }
  ctx.restore()
  shape()
  ctx.strokeStyle = 'rgba(72,66,96,0.62)'
  ctx.lineWidth = Math.max(0.5, w * 0.006)
  ctx.stroke()
  if (cur) {
    const { p, q, inner, flap, mid } = cur
    const g = ctx.createLinearGradient((mid[0] + inner[0]) / 2, (mid[1] + inner[1]) / 2, flap[0], flap[1])
    g.addColorStop(0, '#858390')
    g.addColorStop(0.24, '#f0eff6')
    g.addColorStop(0.58, '#bebdc9')
    g.addColorStop(1, '#7f7d8a')
    ctx.save()
    ctx.shadowColor = 'rgba(10,8,20,0.52)'
    ctx.shadowBlur = Math.min(64, w * 0.095 * dev)
    ctx.shadowOffsetX = -cur.sx * w * 0.026 * dev
    ctx.shadowOffsetY = -cur.sy * w * 0.026 * dev
    ctx.beginPath()
    ctx.moveTo(q[0], q[1])
    ctx.quadraticCurveTo(inner[0], inner[1], p[0], p[1])
    ctx.bezierCurveTo(lerp(p[0], flap[0], 0.3), lerp(p[1], flap[1], 0.75), flap[0], flap[1], q[0], q[1])
    ctx.closePath()
    ctx.fillStyle = g
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}

function sparkle(ctx, x, y, r, alpha = 1, color = '#ee4a55') {
  ctx.save()
  ctx.translate(x, y)
  ctx.globalAlpha *= alpha
  ctx.beginPath()
  ctx.moveTo(0, -r)
  ctx.quadraticCurveTo(r * 0.16, -r * 0.2, r * 0.8, 0)
  ctx.quadraticCurveTo(r * 0.16, r * 0.2, 0, r)
  ctx.quadraticCurveTo(-r * 0.16, r * 0.2, -r * 0.8, 0)
  ctx.quadraticCurveTo(-r * 0.16, -r * 0.2, 0, -r)
  ctx.fillStyle = color
  ctx.fill()
  ctx.restore()
}

function sparkles(ctx, list, f) {
  list.forEach(([x, y, r, a = 0.9], i) => sparkle(ctx, x + Math.sin(f / 23 + i) * 2, y + Math.cos(f / 29 + i * 2) * 2, r * (0.9 + 0.12 * Math.sin(f / 7 + i * 1.7)), a))
}

function burst(ctx, x, y, R, r, n, rot, seed) {
  const rand = rng(seed)
  ctx.beginPath()
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 + rot
    const d = i % 2 ? r * (0.85 + rand() * 0.3) : R * (0.72 + rand() * 0.45)
    const px = x + Math.cos(a) * d
    const py = y + Math.sin(a) * d
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
  }
  ctx.closePath()
  ctx.strokeStyle = 'rgba(222,62,74,0.78)'
  ctx.lineWidth = 2.6
  ctx.lineJoin = 'miter'
  ctx.stroke()
}

function makeDot(hard) {
  const c = createCanvas(64, 64)
  const x = c.getContext('2d')
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(238,52,62,1)')
  g.addColorStop(hard, 'rgba(238,52,62,0.92)')
  g.addColorStop(1, 'rgba(238,52,62,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 64, 64)
  return c
}

function makeParticles(seed, n, x0, y0, x1, y1, max = 7) {
  const r = rng(seed)
  return Array.from({ length: n }, () => ({
    x: lerp(x0, x1, r()), y: lerp(y0, y1, r()), s: 1.5 + Math.pow(r(), 2.2) * max, a: 0.18 + r() * 0.5, p: r() * 7, v: 0.04 + r() * 0.16, soft: r() > 0.7
  }))
}

function particles(ctx, list, f, dots, alpha = 1) {
  for (const p of list) {
    const x = p.x + Math.sin(f / 37 + p.p) * 6
    const y = p.y + f * p.v + Math.cos(f / 31 + p.p) * 4
    ctx.globalAlpha = p.a * alpha
    ctx.drawImage(dots[p.soft ? 1 : 0], x - p.s * 1.3, y - p.s * 1.3, p.s * 2.6, p.s * 2.6)
  }
  ctx.globalAlpha = 1
}

function makeBg(inner, outer) {
  const c = createCanvas(SIZE, SIZE)
  const x = c.getContext('2d')
  const g = x.createRadialGradient(SIZE / 2, SIZE / 2, SIZE * 0.18, SIZE / 2, SIZE / 2, SIZE * 0.66)
  g.addColorStop(0, inner)
  g.addColorStop(1, outer)
  x.fillStyle = g
  x.fillRect(0, 0, SIZE, SIZE)
  return c
}

function makePaper() {
  const c = createCanvas(512, 512)
  const x = c.getContext('2d')
  const r = rng(9)
  for (let i = 0; i < 260; i++) {
    const px = r() * 512
    const py = r() * 512
    const rad = 12 + r() * 60
    const light = r() > 0.5
    const g = x.createRadialGradient(px, py, 0, px, py, rad)
    g.addColorStop(0, light ? 'rgba(255,255,255,0.16)' : 'rgba(150,115,90,0.07)')
    g.addColorStop(1, light ? 'rgba(255,255,255,0)' : 'rgba(150,115,90,0)')
    x.fillStyle = g
    x.fillRect(px - rad, py - rad, rad * 2, rad * 2)
  }
  for (let i = 0; i < 2600; i++) {
    x.fillStyle = r() > 0.5 ? 'rgba(120,90,70,0.10)' : 'rgba(255,255,255,0.35)'
    x.fillRect(r() * 512, r() * 512, 1.3, 1.3)
  }
  return c
}

function makeBrush() {
  const r = rng(31)
  const base = [[8, 268], [52, 226], [122, 204], [176, 178], [262, 166], [330, 140], [424, 126], [486, 112], [468, 148], [536, 134], [500, 180], [548, 206], [516, 246], [552, 252], [468, 302], [486, 318], [420, 352], [362, 358], [318, 398], [250, 386], [196, 418], [144, 388], [78, 408], [96, 370], [28, 394], [52, 340], [6, 330]]
  const poly = []
  base.forEach((p, i) => {
    const q = base[(i + 1) % base.length]
    for (let j = 0; j < 5; j++) {
      const t = j / 5
      poly.push([lerp(p[0], q[0], t) + (r() - 0.5) * 15, lerp(p[1], q[1], t) + (r() - 0.5) * 15])
    }
  })
  const bristles = Array.from({ length: 46 }, () => {
    const y = 150 + r() * 240
    const right = r() > 0.5
    const x = right ? 440 + r() * 70 - (y - 150) * 0.45 : 70 + r() * 70 - (y - 150) * 0.2
    const len = 25 + r() * 75
    const d = right ? 1 : -1
    return [x, y, x + d * len, y - d * len * 0.42, 1 + r() * 5]
  })
  return { poly, bristles }
}

function sceneA(ctx, f, a) {
  ctx.drawImage(a.bgA, 0, 0)
  const cam = CAM_A(f)
  camApply(ctx, cam)
  const appear = clamp((f - 24) / 20)
  ctx.globalAlpha = appear
  burst(ctx, 470, 32, 140, 68, 12, f * 0.0016, 4)
  burst(ctx, -24, 104, 124, 58, 11, -f * 0.0014, 7)
  burst(ctx, 300, 566, 152, 70, 11, f * 0.0012, 12)
  strokeLine(ctx, STRING_A1, 1, 1.7, '#8f1c26')
  strokeLine(ctx, STRING_A2, 1, 1.7, '#8f1c26')
  ctx.globalAlpha = 1
  particles(ctx, a.pA, f, a.dots, clamp((f - 16) / 20))
  const c1 = track({ 0: [0.82, 0.64], 16: [0.72, 0.56], 30: [0.46, 0.38], 48: [0.24, 0.22], 76: [0.34, 0.3], 104: [0.22, 0.2], 144: [0.28, 0.26] })(f)
  const c2 = track({ 54: [0.2, 0.2], 78: [0.5, 0.46], 92: [0.76, 0.68], 104: [0.68, 0.6], 124: [0.46, 0.4], 144: [0.26, 0.24] })(f)
  const c3 = track({ 80: [0.42, 0.62], 105: [0.24, 0.42], 125: [0.38, 0.56], 145: [0.26, 0.46] })(f)
  const m1 = floatMotion(f, 0.2, 4.5, 5.5, 3.2, 0.022, 1.1)
  const m2 = floatMotion(f, 2.1, 5.2, 6.0, 3.6, 0.025, 1.05)
  const m3 = floatMotion(f, 4.0, 4.8, 5.2, 3.4, 0.024, 1.15)
  const s = cam[2]
  polaroid(ctx, {
    x: 119 + m1.dx, y: 373 + m1.dy, w: 115, ang: -21 + m1.dang,
    sx: m1.sx, sy: m1.sy, skewX: m1.skewX,
    img: a.photo(0), cap: a.text[0], reveal: (f - 13) / 24, size: 0.23, px: s,
    curl: ['br', clamp(c1[0] + m1.curlWave, 0.08, 0.94), clamp(c1[1] + m1.curlWave * 0.85, 0.08, 0.92)]
  })
  polaroid(ctx, {
    x: 248 + m2.dx, y: 239 + m2.dy, w: 116, ang: -10.7 + m2.dang,
    sx: m2.sx, sy: m2.sy, skewX: m2.skewX,
    img: a.photo(1), cap: a.text[1], reveal: (f - 56) / 36, size: 0.2, px: s,
    curl: ['bl', clamp(c2[0] + m2.curlWave, 0.08, 0.94), clamp(c2[1] + m2.curlWave * 0.85, 0.08, 0.92)]
  })
  polaroid(ctx, {
    x: 434 + m3.dx, y: 299 + m3.dy, w: 108, ang: -8 + m3.dang,
    sx: m3.sx, sy: m3.sy, skewX: m3.skewX, f,
    img: a.photo(2), music: true, px: s,
    curl: ['tl', clamp(c3[0] + m3.curlWave, 0.1, 0.88), clamp(c3[1] + m3.curlWave * 0.9, 0.12, 0.9)]
  })
  if (f > 130) {
    ctx.setTransform(K, 0, 0, K, 0, 0)
    const [bx, by, br] = track({ 130: [20, 430, 10], 138: [95, 440, 36], 152: [120, 448, 40] })(f)
    ctx.globalAlpha = 0.66
    ctx.drawImage(a.dots[1], bx - br, by - br, br * 2, br * 2)
    ctx.globalAlpha = 1
  }
}

function sceneB(ctx, f, a) {
  ctx.drawImage(a.bg, 0, 0)
  camApply(ctx, CAM_B(f))
  const s = CAM_B(f)[2]
  const peel = track({ 258: 0, 270: 0.14, 276: 0.3, 282: 0.52, 288: 0.8 })(f)[0]
  const sheet = () => {
    ctx.beginPath()
    ctx.moveTo(-35, -128)
    ctx.quadraticCurveTo(300, -74, 648, -58)
    ctx.quadraticCurveTo(700, 500, 836, 1010 - peel * 560)
    if (peel > 0) ctx.lineTo(836 - peel * 760, 1018)
    else ctx.lineTo(836, 1010)
    ctx.quadraticCurveTo(330, 1050, -30, 1015)
    ctx.closePath()
  }
  ctx.save()
  ctx.shadowColor = 'rgba(30,20,30,0.45)'
  ctx.shadowBlur = 34
  ctx.shadowOffsetX = -6
  ctx.shadowOffsetY = 10
  sheet()
  ctx.fillStyle = '#f2e7dd'
  ctx.fill()
  ctx.restore()
  ctx.save()
  sheet()
  ctx.clip()
  const g = ctx.createRadialGradient(270, 360, 40, 330, 420, 680)
  g.addColorStop(0, '#fbf3ea')
  g.addColorStop(0.65, '#f0e5dd')
  g.addColorStop(1, '#ddd3cf')
  ctx.fillStyle = g
  ctx.fillRect(-60, -160, 920, 1220)
  ctx.drawImage(a.paper, -60, -160, 920, 1220)
  const r = rng(5)
  for (let i = -1; i < 16; i++) {
    const y = 38 + i * 68
    const x0 = 6 + r() * 36
    ctx.beginPath()
    ctx.moveTo(x0, y + 8)
    ctx.quadraticCurveTo(380, y - 9 + r() * 6, 850, y - 4)
    ctx.setLineDash([4.5, 1.6])
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(72,62,66,0.62)'
    ctx.stroke()
  }
  ctx.setLineDash([])
  ctx.restore()
  strokeLine(ctx, CURVE_B, (f - 166) / 46, 4.2, '#d82e34')
  strokeLine(ctx, WAVE_B, (f - 212) / 22, 4.2, '#d82e34')
  ctx.save()
  ctx.translate(234, 192)
  ctx.rotate(-7 * RAD)
  ctx.fillStyle = '#8d0f16'
  const s1 = fit(ctx, a.text[2], 'T4Sign', 82, 188)
  reveal(ctx, a.text[2], 0, 0, s1, (f - 156) / 18)
  ctx.restore()
  ctx.save()
  ctx.translate(384, 346)
  ctx.rotate(-3 * RAD)
  ctx.fillStyle = '#24232b'
  const s2 = fit(ctx, a.text[3], 'T4Sign', 86, 130)
  reveal(ctx, a.text[3], 0, 0, s2, (f - 189) / 17)
  strokeLine(ctx, [[-20, -22], [88, -26]], (f - 200) / 8, 2, '#24232b')
  ctx.restore()
  const mb = floatMotion(f, 1.3, 6.5, 7.5, 3.8, 0.022, 1.05)
  const cb = track({ 205: [0.68, 0.62], 226: [0.46, 0.42], 246: [0.3, 0.28], 266: [0.48, 0.44], 284: [0.66, 0.6] })(f)
  polaroid(ctx, {
    x: 527 + mb.dx, y: 655 + mb.dy, w: 244, ang: 4 + mb.dang,
    sx: mb.sx, sy: mb.sy, skewX: mb.skewX,
    img: a.photo(3), cap: a.text[4], capX: 12, size: 0.2, color: '#b8303a',
    reveal: (f - 222) / 24, px: s,
    curl: ['br', clamp(cb[0] + mb.curlWave, 0.1, 0.92), clamp(cb[1] + mb.curlWave * 0.9, 0.1, 0.9)]
  })
  particles(ctx, a.pB, f, a.dots, 1.25)
  if (peel > 0) {
    const p = [836, 1010 - peel * 560]
    const q = [836 - peel * 760, 1018]
    const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
    const tip = [2 * mid[0] - 836, 2 * mid[1] - 1018]
    const bg = ctx.createLinearGradient(mid[0], mid[1], tip[0], tip[1])
    bg.addColorStop(0, '#a98f74')
    bg.addColorStop(0.3, '#e4d2b8')
    bg.addColorStop(1, '#c9b498')
    ctx.save()
    ctx.shadowColor = 'rgba(40,25,20,0.45)'
    ctx.shadowBlur = 36
    ctx.shadowOffsetX = -14
    ctx.shadowOffsetY = -10
    ctx.beginPath()
    ctx.moveTo(p[0], p[1])
    ctx.quadraticCurveTo(lerp(p[0], tip[0], 0.45), lerp(p[1], tip[1], 0.7), tip[0], tip[1])
    ctx.quadraticCurveTo(lerp(q[0], tip[0], 0.6), lerp(q[1], tip[1], 0.45), q[0], q[1])
    ctx.closePath()
    ctx.fillStyle = bg
    ctx.fill()
    ctx.restore()
  }
  ctx.setTransform(K, 0, 0, K, 0, 0)
  const [bx, by, br] = track({ 156: [90, 90, 26], 168: [98, 100, 28], 186: [176, 66, 30], 204: [470, 62, 46], 216: [560, 10, 36], 222: [640, -40, 30], 264: [-60, 150, 30], 272: [40, 170, 34], 282: [106, 208, 26] })(f)
  ctx.globalAlpha = 0.82
  ctx.drawImage(a.dots[1], bx - br, by - br, br * 2, br * 2)
  ctx.globalAlpha = 1
}

function sceneC(ctx, f, a) {
  ctx.drawImage(a.bg, 0, 0)
  camApply(ctx, CAM_C(f))
  const s = CAM_C(f)[2]
  ctx.save()
  ctx.strokeStyle = 'rgba(88,86,92,0.78)'
  ctx.lineWidth = 4.2
  ctx.lineJoin = 'round'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  const drift = (f - 330) * 0.12
  ;[[a.text[5], 232, 1], [a.text[6], 418, -1]].forEach(([t, y, d]) => {
    ctx.font = '232px T4Sans'
    const w = ctx.measureText(t).width
    const size = 232 * clamp(900 / w, 0.6, 1.25)
    ctx.font = `${size}px T4Sans`
    ctx.strokeText(t, 288 + drift * d, y)
  })
  ctx.restore()
  const { poly, bristles } = a.brush
  ctx.beginPath()
  poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
  const bg = ctx.createLinearGradient(0, 400, 540, 130)
  bg.addColorStop(0, '#e6434a')
  bg.addColorStop(0.5, '#ee343c')
  bg.addColorStop(1, '#d8272f')
  ctx.fillStyle = bg
  ctx.fill()
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#e8373f'
  for (const [x, y, x2, y2, lw] of bristles) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x2, y2)
    ctx.lineWidth = lw
    ctx.stroke()
  }
  ctx.save()
  ctx.translate(200, 92)
  ctx.rotate(-8 * RAD)
  ctx.fillStyle = '#242327'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  fit(ctx, a.text[5], 'T4Serif', 60, 300)
  ctx.fillText(a.text[5], -8, -28)
  fit(ctx, a.text[6], 'T4Serif', 60, 300)
  ctx.fillText(a.text[6], 4, 28)
  ctx.restore()
  particles(ctx, a.pC, f, a.dots)
  const mc = floatMotion(f, 0.9, 6.2, 7.2, 3.4, 0.024, 1.1)
  const tl = track({ 286: [0.98, 0.98], 290: [0.96, 0.94], 298: [0.82, 0.82], 306: [0.64, 0.68], 318: [0.4, 0.4], 330: [0.14, 0.1], 340: [0, 0] })(f)
  const br = track({ 340: [0, 0], 354: [0.34, 0.34], 366: [0.68, 0.74], 378: [0.8, 0.84], 390: [0.92, 0.92] })(f)
  const activeCurl = f < 340
    ? ['tl', clamp(tl[0] + (tl[0] > 0.05 ? mc.curlWave * 0.6 : 0), 0, 0.98), clamp(tl[1] + (tl[1] > 0.05 ? mc.curlWave * 0.6 : 0), 0, 0.98)]
    : ['br', clamp(br[0] + (br[0] > 0.05 ? mc.curlWave * 0.6 : 0), 0, 0.98), clamp(br[1] + (br[1] > 0.05 ? mc.curlWave * 0.6 : 0), 0, 0.98)]
  polaroid(ctx, {
    x: 302 + mc.dx, y: 290 + mc.dy, w: 258, ang: -3 + mc.dang,
    sx: mc.sx, sy: mc.sy, skewX: mc.skewX,
    img: a.photo(4), cap: a.text[7], font: 'T4Elegant', size: 0.25, color: '#c23440', px: s,
    curl: activeCurl
  })
  ctx.fillStyle = '#c6444d'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const line = `${a.text[5]} ${a.text[6]} ${a.text[7].toLowerCase() === 'spesial' ? 'special' : a.text[7].toLowerCase()}`
  fit(ctx, line, 'T4Plain', 29, 400)
  ctx.fillText(line, 300, 546)
  if (f >= 385) {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalCompositeOperation = 'color'
    ctx.fillStyle = `rgba(150,110,255,${clamp((f - 385) / 6) * 0.7})`
    ctx.globalAlpha = 1
    ctx.fillRect(0, 0, SIZE, SIZE)
    ctx.globalCompositeOperation = 'source-over'
  }
}

function streaks(ctx, f) {
  ctx.setTransform(K, 0, 0, K, 0, 0)
  const t = f - 397
  ;[[70, -40, 80, 3], [168, -190, 110, 4], [262, -90, 60, 2], [392, -240, 130, 3], [470, -20, 50, 4]].forEach(([x, y, len, w], i) => {
    const py = y + t * (30 + i * 4)
    const g = ctx.createLinearGradient(0, py, 0, py + len)
    g.addColorStop(0, 'rgba(226,80,190,0)')
    g.addColorStop(1, 'rgba(226,80,190,0.7)')
    ctx.fillStyle = g
    ctx.fillRect(x, py, w, len)
  })
}

const STARS_D = [[78, 187, 24], [213, 183, 17], [90, 228, 23], [490, 303, 21], [322, 412, 31], [373, 468, 15, 0.65], [155, 543, 15, 0.65], [468, 97, 13, 0.6], [325, 107, 6, 0.6], [489, 9, 17, 0.7], [70, 76, 9, 0.5], [424, 282, 5, 0.6], [240, 130, 3, 0.4], [520, 420, 8, 0.4]]
const STARS_E = [[233, 22, 13, 0.75], [418, 73, 17, 0.85], [377, 60, 9, 0.7], [128, 208, 20], [142, 240, 18], [243, 207, 14, 0.75], [425, 298, 19, 0.85], [310, 368, 25], [53, 320, 17, 0.75], [538, 355, 31, 0.85], [189, 468, 14, 0.65], [493, 497, 12, 0.6], [418, 560, 23, 0.6], [133, 133, 7, 0.5], [355, 405, 13, 0.7], [352, 228, 3], [380, 272, 3]]
const STARS_F = [[236, 80, 12, 0.85], [414, 108, 14, 0.9], [360, 95, 8, 0.6], [176, 240, 17], [186, 264, 17], [254, 229, 10, 0.75], [428, 286, 17, 0.9], [334, 362, 22], [118, 320, 12, 0.7], [494, 332, 18, 0.7], [452, 548, 28, 0.7], [484, 460, 11, 0.6], [432, 490, 13, 0.55], [365, 397, 10, 0.6], [403, 165, 8, 0.6]]

function typed(ctx, text, cx, cy, size, f, start, end, color) {
  const chars = Array.from(text)
  const total = ctx.measureText(text).width
  let prefix = ''
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  for (let i = 0; i < chars.length; i++) {
    const x = cx - total / 2 + ctx.measureText(prefix).width
    const w = ctx.measureText(chars[i]).width
    prefix += chars[i]
    const age = f - (start + ((end - start) * i) / chars.length)
    if (age < 0) continue
    const k = clamp(0.4 + age / 6)
    ctx.save()
    ctx.translate(x + w / 2, cy + size * 0.34)
    ctx.scale(k, k)
    ctx.globalAlpha *= clamp(0.45 + age / 4)
    ctx.fillStyle = color
    ctx.fillText(chars[i], -w / 2, 0)
    ctx.restore()
  }
}

function sceneD(ctx, f, a) {
  ctx.drawImage(a.bg, 0, 0)
  camApply(ctx, CAM_D(f))
  const d = (f - 480) * 0.22
  const lines = [
    [[352 - d, 16], [436 + d, -4]],
    [[370, 24], [514 - d, 32], [411, 139 + d], [578, 82], [494 + d, 227], [604, 168]],
    [[-6, 26], [10, 62 + d], [21, -4], [40, -6], [63, 49 + d], [70, -10]],
    [[-20, 280], [9, 268 - d], [116 + d, 594]],
    [[430, 590], [543 - d, 451], [614, 518]]
  ]
  const show = clamp((f - 420) / 22)
  lines.forEach(p => strokeLine(ctx, p, show, 1.5, 'rgba(196,44,58,0.85)'))
  sparkles(ctx, STARS_D, f)
  particles(ctx, a.pD, f, a.dots, 0.7)
  const grad = ctx.createLinearGradient(40, 0, 520, 0)
  grad.addColorStop(0, '#c92a32')
  grad.addColorStop(0.5, '#ae0f18')
  grad.addColorStop(1, '#c92a32')
  const s1 = fit(ctx, a.text[8], 'T4Sans', 37, 476)
  typed(ctx, a.text[8], 277, 262, s1, f, 403, 434, grad)
  const s2 = fit(ctx, a.text[9], 'T4Sans', s1, 440)
  typed(ctx, a.text[9], 278, 318, s2, f, 435, 464, grad)
}

function sceneE(ctx, f, a) {
  ctx.drawImage(a.bg, 0, 0)
  camApply(ctx, CAM_E(f))
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#d53440'
  ctx.lineWidth = 3.4
  const d = (f - 546) * 0.35
  ctx.beginPath()
  ctx.moveTo(-70, 268 + d)
  ctx.quadraticCurveTo(200 + d, 184 + d, 408, -36)
  ctx.moveTo(180, 626)
  ctx.quadraticCurveTo(338 - d, 388 - d, 640, 268)
  ctx.stroke()
  sparkles(ctx, STARS_E, f)
  particles(ctx, a.pE, f, a.dots, 0.6)
  const words = a.text[10].trim().split(/\s+/)
  const first = words.length > 1 ? words.slice(0, Math.ceil(words.length / 2)).join(' ') : ''
  const second = words.length > 1 ? words.slice(Math.ceil(words.length / 2)).join(' ') : words[0]
  ctx.save()
  ctx.translate(292, 272)
  ctx.rotate(-31 * RAD)
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  let big = 142
  let small = 114
  const measure = () => {
    ctx.font = `${small}px T4Brush`
    const w1 = first ? ctx.measureText(first).width + 34 : 0
    ctx.font = `${big}px T4Brush`
    return [w1, ctx.measureText(second).width]
  }
  let [w1, w2] = measure()
  const scale = Math.min(1, 560 / (w1 + w2))
  big *= scale
  small *= scale
  ;[w1, w2] = measure()
  const x0 = -(w1 + w2) / 2
  const prog = clamp((f - 516) / 28)
  ctx.save()
  ctx.beginPath()
  ctx.rect(x0 - 40, -200, (w1 + w2 + 90) * prog, 340)
  ctx.clip()
  const paint = (dx, dy, color) => {
    ctx.fillStyle = color
    if (first) {
      ctx.font = `${small}px T4Brush`
      ctx.fillText(first, x0 + dx, 38 + dy)
    }
    ctx.font = `${big}px T4Brush`
    ctx.fillText(second, x0 + w1 + dx, 26 + dy)
  }
  paint(2.5, 3.5, '#8f121c')
  const g = ctx.createLinearGradient(x0, 0, -x0, 0)
  const sh = clamp((f - 534) / 22)
  g.addColorStop(0, '#e2525b')
  g.addColorStop(clamp(sh - 0.14, 0.001, 0.996), '#d9232f')
  g.addColorStop(clamp(sh, 0.002, 0.998), sh > 0 && sh < 1 ? '#ffe3e6' : '#dc2a36')
  g.addColorStop(clamp(sh + 0.14, 0.003, 0.999), '#d9232f')
  g.addColorStop(1, '#e2525b')
  paint(0, 0, g)
  const ux = x0 + w1 + w2 * 0.55
  strokeLine(ctx, spline([[ux - 20, 66], [ux + 30, 54], [ux + w2 * 0.38, 48]]), (f - 536) / 8, 5, '#d02430')
  strokeLine(ctx, spline([[ux, 82], [ux + 36, 72], [ux + w2 * 0.3, 68]]), (f - 540) / 8, 3.5, '#d02430')
  ctx.restore()
  ctx.restore()
}

function sceneF(ctx, f, a) {
  ctx.drawImage(a.bg, 0, 0)
  camApply(ctx, CAM_F(f))
  const s = CAM_F(f)[2]
  strokeLine(ctx, STRING_F1, (f - 596) / 18, 1.7, '#9c1f2a')
  strokeLine(ctx, STRING_F2, (f - 618) / 14, 1.7, '#9c1f2a')
  sparkles(ctx, STARS_F, f)
  particles(ctx, a.pF, f, a.dots, 0.65)
  ctx.font = '21px T4Sans'
  const size = fit(ctx, a.text[11], 'T4Sans', 21, 190)
  typed(ctx, a.text[11], 307, 290, size, f, 575, 612, '#a8121c')
  if (f >= 602) {
    const e1 = 1 - easeBack((f - 602) / 18)
    const e2 = 1 - easeBack((f - 606) / 18)
    const e3 = 1 - easeBack((f - 610) / 18)
    const m1 = floatMotion(f, 0.4, 7.5, 8.5, 4.6, 0.028, 1.35)
    const m2 = floatMotion(f, 2.3, 8.5, 7.5, 4.8, 0.028, 1.25)
    const m3 = floatMotion(f, 4.1, 8.0, 9.0, 5.0, 0.028, 1.3)
    const cf1 = track({ 602: [0.76, 0.72], 624: [0.42, 0.38], 644: [0.56, 0.52], 660: [0.72, 0.66] })(f)
    const cf2 = track({ 606: [0.84, 0.78], 628: [0.52, 0.46], 646: [0.64, 0.58], 660: [0.78, 0.72] })(f)
    const cf3 = track({ 610: [0.86, 0.74], 632: [0.58, 0.44], 648: [0.7, 0.56], 660: [0.82, 0.68] })(f)
    polaroid(ctx, {
      x: 180 - e1 * 215 + m1.dx, y: 136 - e1 * 195 + m1.dy, w: 104,
      ang: 17 - e1 * 32 + m1.dang, sx: m1.sx, sy: m1.sy, skewX: m1.skewX,
      img: a.photo(0), px: s, dim: 0.16,
      curl: ['br', clamp(cf1[0] + m1.curlWave, 0.12, 0.94), clamp(cf1[1] + m1.curlWave * 0.9, 0.12, 0.92)]
    })
    polaroid(ctx, {
      x: 503 + e2 * 235 + m2.dx, y: 248 - e2 * 65 + m2.dy, w: 168,
      ang: -14 + e2 * 28 + m2.dang, sx: m2.sx, sy: m2.sy, skewX: m2.skewX,
      img: a.photo(1), px: s, dim: 0.16,
      curl: ['bl', clamp(cf2[0] + m2.curlWave, 0.12, 0.94), clamp(cf2[1] + m2.curlWave * 0.9, 0.12, 0.92)]
    })
    polaroid(ctx, {
      x: 133 - e3 * 235 + m3.dx, y: 468 + e3 * 195 + m3.dy, w: 196,
      ang: 39 - e3 * 34 + m3.dang, sx: m3.sx, sy: m3.sy, skewX: m3.skewX,
      img: a.photo(3), px: s, dim: 0.16,
      curl: ['tr', clamp(cf3[0] + m3.curlWave, 0.12, 0.94), clamp(cf3[1] + m3.curlWave * 0.9, 0.12, 0.92)]
    })
  }
}

function sceneG(ctx, f, a) {
  ctx.drawImage(a.bg, 0, 0)
  ctx.setTransform(K, 0, 0, K, 0, 0)
  if (f < 750) {
    const text = a.text[12]
    const size = fit(ctx, text, 'T4Sans', 22, 368)
    const z = track({ 662: 1.65, 678: 1.45, 696: 1.28, 714: 1.14, 730: 1, 750: 0.97 })(f)[0]
    const left = track({ 662: -110, 668: -36, 678: 15, 690: 46, 696: 68, 714: 95, 732: 104 })(f)[0]
    const width = ctx.measureText(text).width
    const cx = lerp(left + (width * z) / 2, 288, clamp((f - 722) / 10))
    ctx.save()
    ctx.translate(cx, 285)
    ctx.scale(z, z)
    ctx.globalAlpha = 1 - clamp((f - 736) / 12)
    typed(ctx, text, 0, 0, size, f, 662, 729, '#a8131d')
    ctx.restore()
  }
}

function drawFrame(ctx, canvas, temp, f, a) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  ctx.save()
  if (f < 153) sceneA(ctx, f, a)
  else if (f < 289) sceneB(ctx, f, a)
  else if (f < 398) sceneC(ctx, f, a)
  else if (f < 404) {
    ctx.drawImage(a.bg, 0, 0)
  } else if (f < 516) sceneD(ctx, f, a)
  else if (f < 575) sceneE(ctx, f, a)
  else if (f < 661) sceneF(ctx, f, a)
  else sceneG(ctx, f, a)
  ctx.restore()
  const blur = BLUR(f)[0]
  if (blur > 0.4) {
    const t = temp.getContext('2d')
    t.clearRect(0, 0, SIZE, SIZE)
    t.drawImage(canvas, 0, 0)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.filter = `blur(${(blur * K).toFixed(1)}px)`
    ctx.drawImage(temp, 0, 0)
    ctx.filter = 'none'
  }
  const wash = WASH(f)[0]
  if (wash > 0.01) {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = wash
    ctx.fillStyle = f >= 656 ? '#eaeaea' : '#ffffff'
    ctx.fillRect(0, 0, SIZE, SIZE)
    ctx.globalAlpha = 1
  }
  if (f >= 398 && f < 410) streaks(ctx, f)
}

async function normalizeImage(buf) {
  const img = await loadImage(buf)
  const r = Math.min(1, 1000 / Math.max(img.width, img.height))
  const c = createCanvas(Math.max(1, Math.round(img.width * r)), Math.max(1, Math.round(img.height * r)))
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return c
}

async function fetchImage(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw new Error(`Foto gagal diambil (${res.status}): ${url}`)
  return normalizeImage(Buffer.from(await res.arrayBuffer()))
}

function makeAssets(photos, text) {
  return {
    photo: i => photos[i % photos.length],
    text,
    bgA: makeBg('#fdfdfd', '#e2e2e3'),
    bg: makeBg('#f5f5f5', '#e0e0e1'),
    paper: makePaper(),
    brush: makeBrush(),
    dots: [makeDot(0.72), makeDot(0.3)],
    pA: makeParticles(11, 90, -90, -60, 660, 620),
    pB: makeParticles(21, 110, 0, -60, 800, 940, 8),
    pC: makeParticles(41, 55, -20, -20, 600, 580, 9),
    pD: makeParticles(51, 34, 0, -20, 580, 520, 4),
    pE: makeParticles(61, 40, 0, -40, 580, 540, 4),
    pF: makeParticles(71, 46, 0, -40, 580, 540, 4)
  }
}

async function renderVideo(assets, audioBuffer) {
  const canvas = createCanvas(SIZE, SIZE)
  const ctx = canvas.getContext('2d')
  const temp = createCanvas(SIZE, SIZE)
  const stamp = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  const out = path.join(os.tmpdir(), `t4_${stamp}.mp4`)
  let audioFile = null
  let isTempAudio = false
  if (audioBuffer) {
    audioFile = path.join(os.tmpdir(), `t4_${stamp}.audio`)
    fs.writeFileSync(audioFile, audioBuffer)
    isTempAudio = true
  } else {
    audioFile = await ensureDefaultAudio()
  }
  const args = [
    '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${SIZE}x${SIZE}`, '-r', String(FPS), '-i', 'pipe:0',
    ...(audioFile ? ['-i', audioFile, '-map', '0:v:0', '-map', '1:a:0', '-af', 'apad', '-c:a', 'aac', '-b:a', '128k'] : []),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-t', (TOTAL / FPS).toFixed(3), out
  ]
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] })
  let log = ''
  let dead = false
  ff.stderr.on('data', d => (log = (log + d).slice(-1500)))
  ff.stdin.on('error', () => (dead = true))
  const done = new Promise((resolve, reject) => {
    ff.on('error', reject)
    ff.on('close', code => {
      dead = true
      code === 0 ? resolve() : reject(new Error(`ffmpeg gagal: ${log}`))
    })
  })
  done.catch(() => {})
  try {
    for (let f = 0; f < TOTAL && !dead; f++) {
      drawFrame(ctx, canvas, temp, f, assets)
      const ok = ff.stdin.write(Buffer.from(canvas.data()))
      if (!ok && !dead) {
        await new Promise(resolve => {
          const finish = () => {
            ff.stdin.off('drain', finish)
            ff.off('close', finish)
            resolve()
          }
          ff.stdin.on('drain', finish)
          ff.on('close', finish)
        })
      } else await new Promise(resolve => setImmediate(resolve))
    }
    ff.stdin.end()
    await done
    return fs.readFileSync(out)
  } finally {
    ff.kill('SIGKILL')
    fs.rmSync(out, { force: true })
    if (isTempAudio && audioFile) fs.rmSync(audioFile, { force: true })
  }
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

async function extractAudioBuffer(m) {
  try {
    const qmsg = unwrapMessage(m && m.quoted && m.quoted.message)
    if (qmsg && qmsg.audioMessage) return await downloadBaileysMedia(qmsg.audioMessage, 'audio')
    if (qmsg && qmsg.videoMessage) return await downloadBaileysMedia(qmsg.videoMessage, 'video')
    const q = m && m.quoted ? m.quoted : null
    const qMime = (q && (q.mimetype || (q.msg && q.msg.mimetype))) ? (q.mimetype || q.msg.mimetype) : ''
    if (q && /^(audio|video)\//.test(qMime) && typeof q.download === 'function') return await q.download()
  } catch {}
  return null
}

let busy = false

const handler = async (m, ctx = {}) => {
  const sock = ctx.sock || ctx.conn || global.mainSock || null
  const prefix = ctx.prefix || ctx.usedPrefix || m.prefix || '.'
  const command = ctx.command || m.command || 'typography4'
  const rawInput = ctx.text !== undefined ? ctx.text : String(m.text || '').replace(/^\S+\s*/, '')
  const input = String(rawInput || '').trim()
  const quotedObj = resolveQuoted(m)
  const say = text => sock.sendMessage(m.chat, { text }, { quoted: quotedObj })

  const parts = input.split('|').map(v => v.trim()).filter(Boolean)
  const urls = parts.filter(v => /^https?:\/\//i.test(v))
  const custom = parts.filter(v => !/^https?:\/\//i.test(v))

  const imgBuf = await extractImageBuffer(m)

  if (!urls.length && !imgBuf) {
    await safeReact(sock, m, '🌿')
    return say(
      `${boldTitle('Typography 4')}\n` +
      `${sc('polaroid bergerak + sound asli')}\n\n` +
      `Kirim atau reply foto dengan ${prefix}${command}, atau masukkan 1 sampai 5 URL foto:\n` +
      `${prefix}${command} url1|url2|url3|url4|url5\n\n` +
      `${sc('urutan foto:')}\n` +
      `1. polaroid pertama\n` +
      `2. polaroid kedua\n` +
      `3. kartu lagu\n` +
      `4. polaroid di kertas\n` +
      `5. polaroid besar\n\n` +
      `${sc('opsi tambahan:')}\n` +
      `Ganti lirik (maks ${TEKS.length}): ${prefix}${command} url1|teks1|teks2\n` +
      `Sound bawaan sudah aktif otomatis, reply audio atau video jika ingin ganti lagu.`
    )
  }

  if (busy) {
    await safeReact(sock, m, '⏳')
    return say('Masih ada render lain yang berjalan, tunggu sebentar ya.')
  }

  busy = true
  try {
    await safeReact(sock, m, '⏳')
    await say(`${boldTitle('Typography 4')}\n${sc('sedang merender video, sekitar 1 sampai 2 menit...')}`)
    await loadFonts()

    const photos = []
    if (imgBuf) photos.push(await normalizeImage(imgBuf))
    if (urls.length) {
      const fetched = await Promise.all(urls.slice(0, Math.max(1, 5 - photos.length)).map(fetchImage))
      photos.push(...fetched)
    }
    if (!photos.length) throw new Error('Foto tidak ditemukan.')

    const text = TEKS.map((v, i) => (custom[i] || v).slice(0, 48))
    const audio = await extractAudioBuffer(m)
    const video = await renderVideo(makeAssets(photos, text), audio)

    await sock.sendMessage(
      m.chat,
      {
        video,
        mimetype: 'video/mp4',
        caption: `${boldTitle('Typography 4')}\n${sc('selesai dirender dengan sound bawaan')}`
      },
      { quoted: quotedObj }
    )
    await safeReact(sock, m, '✅')
  } catch (e) {
    console.error(e)
    await safeReact(sock, m, '❌')
    await say(`${boldTitle('Typography 4')}\nGagal merender: ${e.message}`)
  } finally {
    busy = false
  }
}

handler.help = ['typography4 <url1> | <url2>']
handler.tags = ['maker']
handler.command = ['typography4']

export default handler
