
/**
 * Name    : DANA Transaction
 * Bot     : Alya AI
 * Creator : Sinjuganteng
 * Usage   : .detaildana tanggal|iddana|nominal|nama|nomor
 * Example : .detaildana 08 Des 2026 - 09:25|0823••••3910|89500|Ambatukam|08381351777
 **/

import { createCanvas, GlobalFonts, Path2D } from '@napi-rs/canvas'

const W = 691
const H = 1536
const SCALE = 2
const TZ = 'Asia/Jakarta'
const FAMILY = 'DanaSans'
const STACK = `"${FAMILY}", "Helvetica Neue", Helvetica, Arial, sans-serif`

const BLUE = '#118eea'
const DARK = '#17191d'
const GRAY = '#858585'
const LIGHT = '#e8f5fc'

const FONT_URLS = [
    'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/inter/Inter%5Bopsz%2Cwght%5D.ttf',
    'https://raw.githubusercontent.com/google/fonts/main/ofl/inter/Inter%5Bopsz%2Cwght%5D.ttf'
]

const active = new Set()

const keyOf = m =>
    `${m.chat || m.key?.remoteJid}|${m.sender || m.key?.participant || m.key?.remoteJid}`

async function grab(url, ms = 20000) {
    const res = await fetch(url, { signal: AbortSignal.timeout(ms) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return Buffer.from(await res.arrayBuffer())
}

let fontReady

async function loadFonts() {
    if (!fontReady) {
        fontReady = (async () => {
            for (const url of FONT_URLS) {
                try {
                    const buf = await grab(url, 30000)
                    if (buf.length > 50000 && GlobalFonts.register(buf, FAMILY)) return
                } catch {}
            }
        })().catch(() => {
            fontReady = null
        })
    }
    return fontReady
}

function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2)
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
}

function box(ctx, x, y, w, h, r, color) {
    ctx.fillStyle = color
    rr(ctx, x, y, w, h, r)
    ctx.fill()
}

function text(ctx, value, x, y, size, weight = 400, color = DARK, align = 'left') {
    ctx.save()
    ctx.font = `${weight} ${size}px ${STACK}`
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.textBaseline = 'alphabetic'
    ctx.fillText(String(value), x, y)
    ctx.restore()
}

function fitText(ctx, value, maxWidth, size, weight = 400, min = 10) {
    let fs = size
    ctx.font = `${weight} ${fs}px ${STACK}`

    while (ctx.measureText(value).width > maxWidth && fs > min) {
        fs -= 0.5
        ctx.font = `${weight} ${fs}px ${STACK}`
    }

    if (ctx.measureText(value).width <= maxWidth) return { value, size: fs }

    let result = String(value)
    while (result.length > 1 && ctx.measureText(result + '…').width > maxWidth) {
        result = result.slice(0, -1)
    }

    return { value: result + '…', size: fs }
}

function fitted(ctx, value, x, y, maxWidth, size, weight = 400, color = DARK, align = 'left') {
    const result = fitText(ctx, String(value), maxWidth, size, weight)
    text(ctx, result.value, x, y, result.size, weight, color, align)
}

function line(ctx, x1, y1, x2, y2, color = '#eeeeee', width = 1) {
    ctx.beginPath()
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
}

function circle(ctx, x, y, r, color) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
}

function drawDanaLogo(ctx, x, y, scale = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(scale, scale)

    circle(ctx, 0, 0, 32, '#118eea')

    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.moveTo(-15, -8)
    ctx.lineTo(1, -12)
    ctx.quadraticCurveTo(8, -14, 15, -10)
    ctx.lineTo(15, 9)
    ctx.quadraticCurveTo(7, 5, 0, 8)
    ctx.lineTo(-15, 12)
    ctx.closePath()
    ctx.fill()

    ctx.restore()

    text(ctx, 'D', x + 43 * scale, y + 13 * scale, 39 * scale, 700, '#118eea')
    text(ctx, 'A', x + 84 * scale, y + 13 * scale, 39 * scale, 700, '#118eea')
    text(ctx, 'N', x + 123 * scale, y + 13 * scale, 39 * scale, 700, '#118eea')
    text(ctx, 'A', x + 163 * scale, y + 13 * scale, 39 * scale, 700, '#118eea')
}

function drawWatermark(ctx) {
    ctx.save()
    ctx.globalAlpha = 0.065

    for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 5; col++) {
            const x = col * 150 + (row % 2 ? -65 : 0)
            const y = 198 + row * 91

            ctx.save()
            ctx.translate(x, y)
            ctx.rotate(-0.65)

            circle(ctx, 0, 0, 20, '#118eea')

            ctx.strokeStyle = '#118eea'
            ctx.lineWidth = 5
            ctx.beginPath()
            ctx.moveTo(-9, -5)
            ctx.lineTo(8, -9)
            ctx.lineTo(9, 7)
            ctx.lineTo(-8, 10)
            ctx.stroke()

            text(ctx, 'DANA', 29, 9, 19, 700, '#118eea')

            ctx.restore()
        }
    }

    ctx.restore()
}

function drawStatusBar(ctx) {
    text(ctx, '09:26', 42, 40, 21, 600, '#ffffff')

    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.lineCap = 'round'

    ctx.beginPath()
    ctx.moveTo(111, 27)
    ctx.lineTo(111, 38)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(105, 34)
    ctx.lineTo(111, 40)
    ctx.lineTo(117, 34)
    ctx.stroke()

    text(ctx, '75', 507, 34, 12, 600, '#ffffff')

    ctx.beginPath()
    ctx.moveTo(534, 38)
    ctx.lineTo(534, 31)
    ctx.lineTo(540, 31)
    ctx.lineTo(540, 38)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(546, 40)
    ctx.lineTo(546, 29)
    ctx.lineTo(552, 29)
    ctx.lineTo(552, 40)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(558, 40)
    ctx.lineTo(558, 25)
    ctx.lineTo(564, 25)
    ctx.lineTo(564, 40)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(590, 33, 10, Math.PI, 0)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(590, 33, 5, Math.PI, 0)
    ctx.stroke()

    box(ctx, 598, 25, 33, 18, 5, '#80c96c')
    text(ctx, '72', 603, 39, 13, 700, '#ffffff')

    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.strokeRect(632, 30, 3, 8)
}

function drawHeader(ctx) {
    ctx.fillStyle = BLUE
    ctx.fillRect(0, 0, W, 420)

    drawStatusBar(ctx)

    text(ctx, '×', 27, 101, 35, 300, '#ffffff')
    text(ctx, 'Detail Transaksi', 81, 101, 26, 500, '#ffffff')

    ctx.globalAlpha = 0.25
    box(ctx, 7, 195, 4, 90, 2, '#ffffff')
    ctx.globalAlpha = 1
}

function drawSuccess(ctx) {
    circle(ctx, 64, 443, 11, '#16bf82')

    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(59, 443)
    ctx.lineTo(63, 447)
    ctx.lineTo(70, 438)
    ctx.stroke()

    text(ctx, 'Transaksi berhasil!', 84, 449, 16, 400, '#858585')
}

function drawChevron(ctx, x, y) {
    ctx.strokeStyle = '#bfc2c6'
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(x - 7, y - 3)
    ctx.lineTo(x, y + 4)
    ctx.lineTo(x + 7, y - 3)
    ctx.stroke()
}

function drawProtection(ctx) {
    box(ctx, 50, 650, 590, 56, 12, '#eaf7fd')

    circle(ctx, 70, 678, 9, '#128eea')
    text(ctx, '✦', 70, 683, 13, 700, '#ffffff', 'center')

    text(ctx, 'DANA SIAGA', 83, 684, 17, 700, '#1689d2')
    line(ctx, 187, 664, 187, 694, '#b7d9eb', 1)

    text(ctx, 'Proteksi Kirim Uang', 211, 685, 19, 400, '#333333')

    ctx.strokeStyle = '#188acb'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(614, 668)
    ctx.lineTo(623, 678)
    ctx.lineTo(614, 688)
    ctx.stroke()
}

function drawLower(ctx) {
    box(ctx, 22, 904, 647, 159, 13, '#ffffff')
    ctx.strokeStyle = '#eeeeee'
    ctx.lineWidth = 1
    rr(ctx, 22, 904, 647, 159, 13)
    ctx.stroke()

    ctx.save()
    ctx.translate(345, 984)
    ctx.strokeStyle = '#b7b7b7'
    ctx.lineWidth = 3
    ctx.lineCap = 'round'

    for (let i = 0; i < 10; i++) {
        ctx.save()
        ctx.rotate((Math.PI * 2 * i) / 10)
        ctx.globalAlpha = 0.25 + i * 0.075
        ctx.beginPath()
        ctx.moveTo(0, -13)
        ctx.lineTo(0, -20)
        ctx.stroke()
        ctx.restore()
    }
    ctx.restore()

    box(ctx, 22, 1097, 647, 46, 5, '#ffffff')
    ctx.strokeStyle = '#84c2e3'
    ctx.lineWidth = 2
    rr(ctx, 22, 1097, 647, 46, 5)
    ctx.stroke()

    text(ctx, 'BAGIKAN', 345, 1126, 16, 700, '#559fc9', 'center')

    text(ctx, 'Diamankan oleh', 212, 1187, 17, 400, '#888888')

    circle(ctx, 364, 1179, 10, '#168ee0')
    text(ctx, '♙', 364, 1185, 13, 700, '#ffffff', 'center')

    text(ctx, 'DANA', 380, 1181, 15, 700, '#258cc7')
    text(ctx, 'PROTECTION', 380, 1194, 12, 700, '#258cc7')

    text(ctx, '*Termasuk PPN', 345, 1240, 15, 400, '#c5c5c5', 'center')
    text(ctx, 'PT Espay Debit Indonesia Koe', 345, 1267, 15, 400, '#c5c5c5', 'center')
    text(ctx, 'NPWP. 073.210.332.0-613.000', 345, 1288, 15, 400, '#c5c5c5', 'center')
    text(ctx, 'Capital Place Lt. 18, Jl. Jend. Gatot Subroto Kav. 18, Kuningan Barat, Mampang', 345, 1310, 13, 400, '#c5c5c5', 'center')
    text(ctx, 'Prapatan', 345, 1331, 15, 400, '#c5c5c5', 'center')
    text(ctx, 'Jakarta Selatan. DKI Jakarta - 12710', 345, 1354, 15, 400, '#c5c5c5', 'center')

    line(ctx, 0, 1418, W, 1418, '#eeeeee', 1)

    box(ctx, 22, 1430, 647, 62, 5, '#ffffff')
    ctx.strokeStyle = '#80badb'
    ctx.lineWidth = 2
    rr(ctx, 22, 1430, 647, 62, 5)
    ctx.stroke()

    circle(ctx, 240, 1461, 22, '#168bd2')
    circle(ctx, 240, 1461, 17, '#f7f7f7')
    circle(ctx, 240, 1461, 13, '#168bd2')
    text(ctx, '★', 240, 1467, 16, 700, '#ffda49', 'center')

    text(ctx, 'BUTUH BANTUAN?', 275, 1471, 22, 700, '#4396c5', 'left')

    box(ctx, 237, 1522, 217, 5, 3, '#222222')
}

function formatDate(value) {
    if (!value) {
        return new Date().toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            timeZone: TZ
        }) + ' · ' + new Date().toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            timeZone: TZ
        })
    }

    return value.replace(/\s*-\s*/, ' · ').replace(/\s*\|\s*/, ' · ')
}

function formatAmount(value) {
    const raw = String(value || '').trim()
    const digits = raw.replace(/[^\d]/g, '')

    if (!digits) throw new Error('Nominal tidak valid.')

    const amount = Number(digits)
    if (!Number.isSafeInteger(amount) || amount < 1) {
        throw new Error('Nominal tidak valid.')
    }

    return 'Rp' + amount.toLocaleString('id-ID')
}

function parseInput(raw) {
    const parts = raw.split('|').map(v => v.trim())

    if (parts.length < 5) {
        throw new Error('Format kurang lengkap.')
    }

    const [date, id, amount, name, number] = parts

    if (!date || !id || !amount || !name || !number) {
        throw new Error('Semua data harus diisi.')
    }

    if (date.length > 50) throw new Error('Tanggal terlalu panjang.')
    if (id.length > 40) throw new Error('ID DANA terlalu panjang.')
    if (name.length > 60) throw new Error('Nama terlalu panjang.')
    if (number.length > 25) throw new Error('Nomor terlalu panjang.')

    const formattedAmount = formatAmount(amount)

    return {
        date: formatDate(date),
        id,
        amount: formattedAmount,
        name,
        number
    }
}

async function render(cfg) {
    await loadFonts()

    const canvas = createCanvas(W * SCALE, H * SCALE)
    const ctx = canvas.getContext('2d')

    ctx.scale(SCALE, SCALE)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'

    ctx.fillStyle = '#f8f8f8'
    ctx.fillRect(0, 0, W, H)

    drawHeader(ctx)

    box(ctx, 22, 149, 647, 732, 7, '#ffffff')

    ctx.save()
    rr(ctx, 22, 149, 647, 732, 7)
    ctx.clip()

    drawWatermark(ctx)
    ctx.restore()

    drawDanaLogo(ctx, 266, 265, 1)

    fitted(ctx, cfg.date, 49, 392, 270, 17, 400, '#858585')
    fitted(ctx, `ID DANA ${cfg.id}`, 642, 392, 205, 17, 400, '#858585', 'right')

    line(ctx, 49, 419, 642, 419, '#eeeeee', 1)

    drawSuccess(ctx)

    const transfer = `Kirim Uang ${cfg.amount} ke ${cfg.name} - ${cfg.number}`
    fitted(ctx, transfer, 51, 487, 590, 20, 700, '#17191d')

    box(ctx, 50, 519, 590, 55, 6, '#e9f6fd')

    text(ctx, 'Total Bayar', 64, 554, 21, 700, '#17191d')
    fitted(ctx, cfg.amount, 623, 554, 155, 22, 700, '#17191d', 'right')

    text(ctx, 'Metode Pembayaran', 51, 605, 19, 400, '#888888')
    text(ctx, 'Saldo DANA', 638, 605, 19, 400, '#555555', 'right')
    text(ctx, '(SmartPay)', 638, 630, 19, 400, '#555555', 'right')

    drawProtection(ctx)

    line(ctx, 50, 727, 640, 727, '#eeeeee', 1)

    text(ctx, 'Detail Penerima', 51, 769, 20, 500, '#333333')
    drawChevron(ctx, 632, 759)

    text(ctx, 'Detail Transaksi', 51, 834, 20, 500, '#333333')
    drawChevron(ctx, 632, 824)

    drawLower(ctx)

    return canvas.encode('png')
}

const handler = async (m, { sock, conn, usedPrefix, command, text: input, args }) => {
    const bot = sock || conn
    const chat = m.chat || m.key?.remoteJid
    const key = keyOf(m)

    const say = value =>
        bot.sendMessage(chat, { text: value }, { quoted: m })

    const react = async emoji => {
        try {
            await bot.sendMessage(chat, {
                react: { text: emoji, key: m.key }
            })
        } catch {}
    }

    if (active.has(key)) {
        await react('⏳')
        return say('⏳ Tunggu proses sebelumnya selesai.')
    }

    const raw = (input ?? (Array.isArray(args) ? args.join(' ') : '')).trim()

    if (!raw) {
        const p = `${usedPrefix || '.'}${command || 'dana'}`
        return say(
            `Format:\n${p} tanggal|iddana|nominal|nama|nomor\n\nContoh:\n${p} 08 Des 2026 - 09:25|0823••••3910|89500|Mulyani|08381351777\n\nTotal Bayar otomatis mengikuti nominal.`
        )
    }

    active.add(key)
    await react('⏳')

    try {
        const cfg = parseInput(raw)
        const image = await render(cfg)

        await bot.sendMessage(chat, {
            image,
            mimetype: 'image/png'
        }, {
            quoted: m
        })

        await react('✅')
    } catch (error) {
        console.error('[DANA]', error)
        await react('❌')
        await say(`❌ Gagal membuat gambar: ${error.message}`)
    } finally {
        active.delete(key)
    }
}

handler.help = ['detaildana']
handler.tags = ['maker']
handler.command = ['detaildana']
handler.limit = true

export default handler
