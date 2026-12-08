import fs from 'fs'
import path from 'path'
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import sharp from 'sharp'

const BG_URL = 'https://alyaai-rose.vercel.app/f/a978f152c1.jpg'

const FONT_DIR = path.join(process.cwd(), 'tmp', 'fonts')
const FONT_FILE = path.join(FONT_DIR, 'Roboto-Medium.ttf')
const FONT_URLS = [
    'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.7/fonts/Roboto/Roboto-Medium.ttf',
    'https://cdn.jsdelivr.net/gh/googlefonts/roboto@main/src/hinted/Roboto-Medium.ttf',
    'https://raw.githubusercontent.com/googlefonts/roboto/main/src/hinted/Roboto-Medium.ttf'
]

const REF_WIDTH = 736
const REF_HEIGHT = 1308

const L = {
    rpLeft: 40,
    rpRight: 96,
    totalSearchY: [100, 155],
    tabSearchY: [238, 282],
    totalSize: 46,
    totalGapX: 11.5,
    totalDy: 2,
    totalMaxW: 580,
    tabGapX: 9.5,
    tabDy: 0,
    tabMaxW: 285,
    totalFallback: { x: 96, y: 135, size: 46, color: '#FFF6EE' },
    tabFallback: { x: 96.5, y: 268, size: 27.5, color: '#FFF5EC' },
    textAlpha: 0.96
}

const MAX_AMOUNT = 999999999999

let fontReady = false
let bgPromise = null

const download = async (url, timeout = 30000) => {
    const response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(timeout)
    })

    if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`)

    const buffer = Buffer.from(await response.arrayBuffer())
    if (!buffer.length) throw new Error('Aset kosong')

    return buffer
}

const ensureFont = async () => {
    if (fontReady) return true
    fs.mkdirSync(FONT_DIR, { recursive: true })

    if (!fs.existsSync(FONT_FILE) || fs.statSync(FONT_FILE).size < 10240) {
        for (const url of FONT_URLS) {
            try {
                const buf = await download(url)
                fs.writeFileSync(FONT_FILE, buf)
                break
            } catch {}
        }
    }

    if (fs.existsSync(FONT_FILE)) {
        try {
            GlobalFonts.registerFromPath(FONT_FILE, 'RobotoMed')
            fontReady = true
        } catch {}
    }

    return fontReady
}

const loadBackground = () => {
    if (!bgPromise) {
        bgPromise = download(BG_URL)
            .then(async (buffer) => {
                const png = await sharp(buffer, { limitInputPixels: 80000000 })
                    .rotate()
                    .png()
                    .toBuffer()
                return loadImage(png)
            })
            .catch((error) => {
                bgPromise = null
                throw error
            })
    }
    return bgPromise
}

const parseAmount = (input) => {
    const raw = String(input ?? '')
        .trim()
        .toLowerCase()
        .replace(/^rp\.?\s*/, '')

    const match = raw.match(/^([\d.,]+)\s*(k|rb|ribu|jt|juta|m|b|miliar)?$/)
    if (!match) return null

    const [, num, unit] = match
    let value

    if (unit) {
        const mult = /^(k|rb|ribu)$/.test(unit)
            ? 1e3
            : /^(jt|juta)$/.test(unit)
                ? 1e6
                : 1e9
        value = Math.round(parseFloat(num.replace(',', '.')) * mult)
    } else {
        value = Number(num.replace(/[.,]/g, ''))
    }

    if (!Number.isFinite(value) || value < 0 || value > MAX_AMOUNT) return null
    return value
}

const formatRupiah = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

const findInk = (ctx, canvas, x0, y0, x1, y1) => {
    const left = Math.max(0, Math.round(x0))
    const top = Math.max(0, Math.round(y0))
    const w = Math.min(canvas.width, Math.round(x1)) - left
    const h = Math.min(canvas.height, Math.round(y1)) - top

    if (w < 1 || h < 1) return null

    const { data } = ctx.getImageData(left, top, w, h)

    let minX = w
    let minY = h
    let maxX = -1
    let maxY = -1
    const samples = []

    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4
            const r = data[i]
            const g = data[i + 1]
            const b = data[i + 2]
            if (r > 215 && g > 205 && b > 195) {
                if (x < minX) minX = x
                if (x > maxX) maxX = x
                if (y < minY) minY = y
                if (y > maxY) maxY = y
                const lum = r * 0.299 + g * 0.587 + b * 0.114
                samples.push({ r, g, b, lum })
            }
        }
    }

    if (maxX < 0) return null

    let color = '#FFF6EE'
    if (samples.length) {
        samples.sort((a, b) => b.lum - a.lum)
        const topSlice = samples.slice(0, Math.max(1, Math.ceil(samples.length * 0.35)))
        const avgR = Math.round(topSlice.reduce((s, p) => s + p.r, 0) / topSlice.length)
        const avgG = Math.round(topSlice.reduce((s, p) => s + p.g, 0) / topSlice.length)
        const avgB = Math.round(topSlice.reduce((s, p) => s + p.b, 0) / topSlice.length)
        color = `rgb(${avgR}, ${avgG}, ${avgB})`
    }

    return {
        left: left + minX,
        top: top + minY,
        right: left + maxX,
        bottom: top + maxY,
        color
    }
}

const drawFitted = (ctx, text, x, y, fontSize, maxWidth, color, hasFont) => {
    const family = hasFont ? 'RobotoMed, sans-serif' : 'sans-serif'
    const weight = hasFont ? '500' : '600'
    let size = fontSize

    ctx.font = `${weight} ${size}px ${family}`
    const w = ctx.measureText(text).width

    if (w > maxWidth) {
        size = size * (maxWidth / w)
        ctx.font = `${weight} ${size}px ${family}`
    }

    ctx.save()
    ctx.fillStyle = color
    ctx.shadowColor = 'rgba(238, 90, 18, 0.28)'
    ctx.shadowBlur = 0.8
    ctx.fillText(text, x, y)
    ctx.restore()
}

const handler = async (m, {
    sock,
    conn,
    text,
    reply,
    usedPrefix,
    command
}) => {
    const client = sock || conn
    const p = usedPrefix || '.'
    const cmd = command || 'fakeseabank'

    const sendReply = async (message) => {
        if (typeof reply === 'function') return await reply(message)
        return await m.reply(message)
    }

    const amount = parseAmount(text)

    if (amount === null) {
        return sendReply(
            `Format: ${p}${cmd} nominal\n\n` +
            `Contoh:\n${p}${cmd} 10.000.000\n${p}${cmd} 10000000\n${p}${cmd} 10jt\n${p}${cmd} 500rb\n\n` +
            'Maksimal 999.999.999.999.'
        )
    }

    if (!client?.sendMessage) return sendReply('Koneksi WhatsApp tidak tersedia.')

    const react = async (emoji) => {
        try {
            await client.sendMessage(m.chat, {
                react: { text: emoji, key: m.key }
            })
        } catch {}
    }

    await react('⏳')

    try {
        const [hasFont, background] = await Promise.all([
            ensureFont(),
            loadBackground()
        ])

        const canvas = createCanvas(background.width, background.height)
        const ctx = canvas.getContext('2d')
        ctx.drawImage(background, 0, 0, canvas.width, canvas.height)

        const sx = canvas.width / REF_WIDTH
        const sy = canvas.height / REF_HEIGHT
        const number = formatRupiah(amount)

        const locateRp = (rangeY, gapX, dy, fixedSize, fallback) => {
            const rpBox = findInk(
                ctx, canvas,
                L.rpLeft * sx, rangeY[0] * sy, L.rpRight * sx, rangeY[1] * sy
            )

            if (!rpBox) {
                return {
                    x: fallback.x * sx,
                    y: fallback.y * sy,
                    size: fallback.size * sx,
                    color: fallback.color
                }
            }

            const rBox = findInk(
                ctx, canvas,
                rpBox.left, rangeY[0] * sy, rpBox.left + 12 * sx, rangeY[1] * sy
            ) || rpBox

            const rHeight = rBox.bottom - rBox.top + 1
            const size = fixedSize ? fixedSize * sx : rHeight / 0.711

            return {
                x: rpBox.right + 1 + gapX * sx,
                y: rBox.bottom + 1 + dy * sy,
                size,
                color: rpBox.color
            }
        }

        const total = locateRp(L.totalSearchY, L.totalGapX, L.totalDy, L.totalSize, L.totalFallback)
        const tab = locateRp(L.tabSearchY, L.tabGapX, L.tabDy, null, L.tabFallback)

        ctx.textAlign = 'left'
        ctx.textBaseline = 'alphabetic'
        ctx.globalAlpha = L.textAlpha

        drawFitted(ctx, number, total.x, total.y, total.size, L.totalMaxW * sx, total.color, hasFont)
        drawFitted(ctx, number, tab.x, tab.y, tab.size, L.tabMaxW * sx, tab.color, hasFont)

        ctx.globalAlpha = 1

        const buffer = Buffer.from(await canvas.encode('png'))

        await client.sendMessage(
            m.chat,
            {
                image: buffer,
                mimetype: 'image/png',
                caption: `Powered by ${global.namaBot || 'Bot'}`
            },
            { quoted: m }
        )

        await react('✅')
    } catch (error) {
        console.error('[FAKESEABANK]', error)
        await react('❌')
        return sendReply(`❌ Gagal membuat gambar: ${error.message}`)
    }
}

handler.help = ['fakeseabank <nominal>']
handler.tags = ['maker']
handler.command = ['fakeseabank', 'fakesea']
handler.limit = true

export default handler
