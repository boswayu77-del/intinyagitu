/**
 * Name    : Fake Donate
 * Bot     : Alya Ai
 * Creator : Sinjuganteng
 * Usage   : .fakedonate nominal|nama|pesan
 */

const handler = async (m, { sock }) => {
    const { createCanvas, loadImage, GlobalFonts } = await import('@napi-rs/canvas')
    const { default: fs } = await import('fs')
    const { default: os } = await import('os')
    const { default: path } = await import('path')
    const { fileURLToPath } = await import('url')

    const COMMAND = 'fakedonate'
    const BG_URL = 'https://raw.githubusercontent.com/boswayu77-del/intinyagitu/main/gatau%20intinya%20gitu/assets/fakedonate.jpg'
    const FONT_BASE = 'https://cdn.jsdelivr.net/npm/@fontsource'
    const FONT_FAMILY = 'FakeDonateInterEB'

    const BOX = {
        cx: 377,
        cy: 407,
        stretchX: 0.94,
        maxTextWidth: 636,
        maxMsgHeight: 106,
        tiltRad: -0.0115,
        skewX: 0.014
    }

    function cleanText(str, maxLen) {
        return String(str || '')
            .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, maxLen)
    }

    function formatNominal(raw) {
        const cleaned = cleanText(raw, 40)
        if (/^\d+$/.test(cleaned)) {
            return cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
        }
        return cleaned
    }

    function wrapLines(ctx, text, maxWidth) {
        const words = String(text || '').split(/\s+/).filter(Boolean)
        if (!words.length) return []
        const lines = []
        let current = ''
        for (const w of words) {
            const candidate = current ? `${current} ${w}` : w
            if (ctx.measureText(candidate).width <= maxWidth) {
                current = candidate
            } else {
                if (current) lines.push(current)
                if (ctx.measureText(w).width > maxWidth) {
                    let chunk = ''
                    for (const ch of w) {
                        const next = chunk + ch
                        if (ctx.measureText(next).width > maxWidth && chunk) {
                            lines.push(chunk)
                            chunk = ch
                        } else {
                            chunk = next
                        }
                    }
                    current = chunk
                } else {
                    current = w
                }
            }
        }
        if (current) lines.push(current)
        return lines
    }

    async function fetchBufferWithTimeout(url, timeoutMs) {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), timeoutMs)
        try {
            const res = await fetch(url, { signal: controller.signal })
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            return Buffer.from(await res.arrayBuffer())
        } finally {
            clearTimeout(timer)
        }
    }

    async function ensureFonts() {
        if (handler.fontsReady) return handler.fontsReady
        const cacheDir = path.join(os.tmpdir(), 'fakedonate-fonts-v3')
        try {
            fs.mkdirSync(cacheDir, { recursive: true })
        } catch {}

        const specs = [
            {
                file: 'inter-800.woff2',
                url: `${FONT_BASE}/inter/files/inter-latin-800-normal.woff2`
            }
        ]

        let loaded = false
        for (const sp of specs) {
            const dest = path.join(cacheDir, sp.file)
            try {
                if (!fs.existsSync(dest) || fs.statSync(dest).size < 1000) {
                    const buf = await fetchBufferWithTimeout(sp.url, 8000)
                    if (buf.length >= 1000) fs.writeFileSync(dest, buf)
                }
                if (fs.existsSync(dest) && fs.statSync(dest).size >= 1000) {
                    GlobalFonts.registerFromPath(dest, FONT_FAMILY)
                    loaded = true
                }
            } catch {}
        }

        handler.fontsReady = loaded ? FONT_FAMILY : 'sans-serif'
        return handler.fontsReady
    }

    async function loadBackgroundImage() {
        if (handler.bgCache) return handler.bgCache

        const cacheDir = path.join(os.tmpdir(), 'fakedonate-cache')
        const cacheFile = path.join(cacheDir, 'fakedonate.jpg')

        if (fs.existsSync(cacheFile) && fs.statSync(cacheFile).size >= 5000) {
            try {
                handler.bgCache = await loadImage(cacheFile)
                return handler.bgCache
            } catch {}
        }

        try {
            const buf = await fetchBufferWithTimeout(BG_URL, 12000)
            if (buf.length >= 5000) {
                try {
                    fs.mkdirSync(cacheDir, { recursive: true })
                    fs.writeFileSync(cacheFile, buf)
                } catch {}
                handler.bgCache = await loadImage(buf)
                return handler.bgCache
            }
        } catch (err) {
            const here = path.dirname(fileURLToPath(import.meta.url))
            const fallbacks = [
                path.join(here, 'fakedonate.jpg'),
                path.join(here, 'fakedonate_bg.jpg'),
                path.join(here, 'assets', 'fakedonate.jpg'),
                path.join(process.cwd(), 'assets', 'fakedonate.jpg')
            ]
            for (const fp of fallbacks) {
                if (fs.existsSync(fp)) {
                    handler.bgCache = await loadImage(fp)
                    return handler.bgCache
                }
            }
            throw new Error(`Gagal memuat background dari GitHub (${err.message || err}).`)
        }

        throw new Error('Background dari GitHub tidak valid atau kosong.')
    }

    async function renderFakeDonate(nominal, nama, pesan) {
        const [bgImg, family] = await Promise.all([loadBackgroundImage(), ensureFonts()])
        const w = bgImg.width || 763
        const h = bgImg.height || 1344
        const canvas = createCanvas(w, h)
        const ctx = canvas.getContext('2d')

        ctx.drawImage(bgImg, 0, 0, w, h)

        const scaleX = w / 763
        const scaleY = h / 1344
        const cx = BOX.cx * scaleX
        const cy = BOX.cy * scaleY
        const maxW = BOX.maxTextWidth * scaleX

        ctx.save()
        ctx.translate(cx, cy)
        ctx.transform(BOX.stretchX, BOX.tiltRad, BOX.skewX, 1, 0, 0)
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'

        // Subtle LCD screen white bloom matching TV display
        ctx.shadowColor = 'rgba(255,255,255,0.32)'
        ctx.shadowBlur = 3.2 * scaleX
        ctx.shadowOffsetX = 0
        ctx.shadowOffsetY = 0

        // Header line: "<nominal> dari [pink circle] <nama>"
        const prefix = `${nominal} dari`
        const nameText = nama
        let headerSize = Math.round(31 * scaleX)
        let dotR = 12.5 * scaleX
        let gap1 = 8 * scaleX
        let gap2 = 8 * scaleX
        let totalHeaderW = 0

        for (; headerSize >= Math.round(17 * scaleX); headerSize--) {
            ctx.font = `800 ${headerSize}px "${family}", sans-serif`
            dotR = headerSize * 0.405
            gap1 = headerSize * 0.26
            gap2 = headerSize * 0.26
            const wPre = ctx.measureText(prefix).width
            const wName = ctx.measureText(nameText).width
            totalHeaderW = wPre + gap1 + dotR * 2 + gap2 + wName
            if (totalHeaderW <= maxW) break
        }

        // Message lines auto-fit (Inter ExtraBold 28px calibrated 1:1 to reference)
        let msgSize = 28 * scaleX
        let msgLines = []
        let lineHeight = 0

        if (pesan) {
            for (; msgSize >= 15 * scaleX; msgSize -= 0.5) {
                ctx.font = `800 ${msgSize.toFixed(1)}px "${family}", sans-serif`
                const wrapped = wrapLines(ctx, pesan, maxW)
                lineHeight = msgSize * 1.38
                if (wrapped.length <= 3 && wrapped.length * lineHeight <= BOX.maxMsgHeight * scaleY) {
                    msgLines = wrapped
                    break
                }
            }
            if (!msgLines.length) {
                const minSz = 15 * scaleX
                ctx.font = `800 ${minSz.toFixed(1)}px "${family}", sans-serif`
                msgLines = wrapLines(ctx, pesan, maxW).slice(0, 3)
                lineHeight = minSz * 1.38
            }
        }

        // Exact vertical placement calibrated to reference (header cy=363, line1 cy=411.5, line2 cy=450)
        let headerY = 0
        let msgStartY = 0
        if (msgLines.length === 1) {
            headerY = -24 * scaleY
            msgStartY = 24 * scaleY
        } else if (msgLines.length === 2) {
            headerY = -44 * scaleY
            msgStartY = 4.5 * scaleY
        } else if (msgLines.length >= 3) {
            headerY = -55 * scaleY
            msgStartY = -12 * scaleY
        }

        // Draw header
        ctx.font = `800 ${headerSize}px "${family}", sans-serif`
        ctx.fillStyle = '#fcfdff'
        const wPre = ctx.measureText(prefix).width
        let curX = -totalHeaderW / 2
        ctx.fillText(prefix, curX, headerY)
        curX += wPre + gap1

        // Draw pastel pink circle dot
        ctx.save()
        ctx.shadowColor = 'rgba(255,220,238,0.35)'
        ctx.shadowBlur = 2.5 * scaleX
        ctx.beginPath()
        ctx.arc(curX + dotR, headerY, dotR, 0, Math.PI * 2)
        ctx.fillStyle = '#f9d9ea'
        ctx.fill()
        ctx.restore()
        curX += dotR * 2 + gap2

        // Draw sender name
        ctx.fillStyle = '#fcfdff'
        ctx.fillText(nameText, curX, headerY)

        // Draw message lines centered
        if (msgLines.length) {
            ctx.textAlign = 'center'
            ctx.font = `800 ${msgSize.toFixed(1)}px "${family}", sans-serif`
            ctx.fillStyle = '#fafcff'
            msgLines.forEach((ln, i) => {
                ctx.fillText(ln, 0, msgStartY + i * lineHeight)
            })
        }

        ctx.restore()
        return canvas.toBuffer('image/jpeg', 92)
    }

    const chat = m.chat || (m.key ? m.key.remoteJid : '')
    const rawMsg = m.text || m.body || ''
    const pMatch = rawMsg.match(new RegExp(`^(\\S?)${COMMAND}\\b`, 'i'))
    const prefix = pMatch && pMatch[1] !== undefined ? pMatch[1] : '.'
    const p = `${prefix}${COMMAND}`
    const strip = v => (v || '').replace(new RegExp(`^\\S?${COMMAND}\\b\\s*`, 'i'), '')
    const raw = [strip(m.text), strip(m.msg ? m.msg.caption : ''), strip(m.body)].map(v => (v || '').trim()).find(Boolean) || ''

    const usage = [
        '*Fake Donate*',
        `Format  : ${p} nominal|nama|pesan`,
        `Contoh  : ${p} 135000|@Joelteamsobek|selama omongan tidak sesuai fakta kita kasih senyum aja #joelteamsobek`
    ].join('\n')

    if (!raw || !raw.includes('|')) return m.reply(usage)

    const parts = raw.split('|')
    const nominal = formatNominal(parts[0])
    const nama = cleanText(parts[1] || '', 48)
    const pesan = cleanText(parts.slice(2).join('|'), 220)

    if (!nominal || !nama || !pesan) return m.reply(usage)

    try {
        await sock.sendMessage(chat, { react: { text: '⏳', key: m.key } })
    } catch {}

    try {
        const buffer = await renderFakeDonate(nominal, nama, pesan)
        await sock.sendMessage(
            chat,
            {
                image: buffer,
                caption: `${nominal} dari ${nama}\n${pesan}`
            },
            { quoted: m }
        )
        try {
            await sock.sendMessage(chat, { react: { text: '✅', key: m.key } })
        } catch {}
    } catch (error) {
        console.error('[FAKEDONATE]', error)
        try {
            await sock.sendMessage(chat, { react: { text: '❌', key: m.key } })
        } catch {}
        await m.reply(`Gagal: ${error.message}`)
    }
}

handler.command = ['fakedonate']

export default handler
