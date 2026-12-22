/**
 * Name    : Videotron Golden Tiger
 * Bot     : Alya Ai
 * Creator : Sinjuganteng
 * Usage   : .videotron pesan|pengirim
 */

const handler = async (m, { sock }) => {
    const { createCanvas, loadImage, GlobalFonts } = await import('@napi-rs/canvas')
    const { default: fs } = await import('fs')
    const { default: os } = await import('os')
    const { default: path } = await import('path')
    const { fileURLToPath } = await import('url')

    const COMMAND = 'videotron'
    const BG_URL = 'https://raw.githubusercontent.com/boswayu77-del/intinyagitu/main/gatau%20intinya%20gitu/assets/videotron.jpg'
    const FONT_BASE = 'https://cdn.jsdelivr.net/npm/@fontsource'
    const FONT_FAMILY = 'VideotronInter'

    // Calibrated 4-corner perspective quad matching reference 131255.jpg on 756x1344
    const QUAD = {
        tl: [180, 636],
        tr: [668, 676],
        br: [668, 862],
        bl: [180, 844]
    }

    function cleanText(str, maxLen) {
        return String(str || '')
            .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, maxLen)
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
        const cacheDir = path.join(os.tmpdir(), 'videotron-fonts-v2')
        try {
            fs.mkdirSync(cacheDir, { recursive: true })
        } catch {}

        const specs = [
            {
                file: 'inter-700.woff2',
                url: `${FONT_BASE}/inter/files/inter-latin-700-normal.woff2`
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

        if (BG_URL) {
            const cacheDir = path.join(os.tmpdir(), 'videotron-cache')
            const cacheFile = path.join(cacheDir, 'videotron.jpg')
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
            } catch {}
        }

        const here = path.dirname(fileURLToPath(import.meta.url))
        const localPaths = [
            path.join(here, 'videotron.jpg'),
            path.join(here, 'videotron_bg.jpg'),
            path.join(here, 'assets', 'videotron.jpg'),
            path.join(process.cwd(), 'assets', 'videotron.jpg')
        ]
        for (const fp of localPaths) {
            if (fs.existsSync(fp)) {
                handler.bgCache = await loadImage(fp)
                return handler.bgCache
            }
        }

        throw new Error('Gagal memuat background videotron.jpg dari GitHub maupun folder lokal.')
    }

    function drawPerspectiveStripWarp(dstCtx, srcCanvas, quad, slices) {
        const sw = srcCanvas.width
        const sh = srcCanvas.height
        const [tlx, tly] = quad.tl
        const [trx, try_] = quad.tr
        const [brx, bry] = quad.br
        const [blx, bly] = quad.bl

        for (let i = 0; i < slices; i++) {
            const u0 = i / slices
            const u1 = (i + 1) / slices
            const sx = u0 * sw
            const sliceW = Math.max(1, (u1 - u0) * sw)

            const x0 = tlx + (trx - tlx) * u0
            const y0 = tly + (try_ - tly) * u0
            const x1 = tlx + (trx - tlx) * u1
            const y1 = tly + (try_ - tly) * u1
            const bx0 = blx + (brx - blx) * u0
            const by0 = bly + (bry - bly) * u0

            const dx = x1 - x0
            const dy = y1 - y0
            const vx = bx0 - x0
            const vy = by0 - y0

            dstCtx.save()
            dstCtx.transform(
                (dx / sliceW) * 1.04,
                dy / sliceW,
                vx / sh,
                vy / sh,
                x0,
                y0
            )
            dstCtx.drawImage(srcCanvas, sx, 0, sliceW, sh, 0, 0, sliceW, sh)
            dstCtx.restore()
        }
    }

    async function renderVideotron(pesan, pengirim) {
        const [bgImg, family] = await Promise.all([loadBackgroundImage(), ensureFonts()])
        const w = bgImg.width || 756
        const h = bgImg.height || 1344
        const canvas = createCanvas(w, h)
        const ctx = canvas.getContext('2d')

        ctx.drawImage(bgImg, 0, 0, w, h)

        // Render wide offscreen canvas then condense horizontally (0.88) to match tall club LED font
        const condenseX = 0.88
        const tw = 720
        const th = 310
        const wideW = Math.round(tw / condenseX)
        const wideCanvas = createCanvas(wideW, th)
        const wctx = wideCanvas.getContext('2d')

        const upperMsg = pesan.toUpperCase()
        const fromLine = pengirim ? `FROM : ${pengirim.toUpperCase()}` : ''
        const maxW = wideW - 26
        const maxMsgH = fromLine ? 204 : 265

        let msgSize = 66
        let msgLines = []
        let lineH = 0

        for (; msgSize >= 30; msgSize -= 2) {
            wctx.font = `700 ${msgSize}px "${family}", sans-serif`
            const wrapped = wrapLines(wctx, upperMsg, maxW)
            lineH = msgSize * 0.97
            if (wrapped.length <= 4 && wrapped.length * lineH <= maxMsgH) {
                msgLines = wrapped
                break
            }
        }
        if (!msgLines.length) {
            msgSize = 30
            wctx.font = `700 ${msgSize}px "${family}", sans-serif`
            msgLines = wrapLines(wctx, upperMsg, maxW).slice(0, 4)
            lineH = msgSize * 0.97
        }

        let fromSize = 44
        if (fromLine) {
            for (; fromSize >= 24; fromSize -= 1) {
                wctx.font = `700 ${fromSize}px "${family}", sans-serif`
                if (wctx.measureText(fromLine).width <= maxW) break
            }
        }

        const msgBlockH = msgLines.length * lineH
        const fromGap = fromLine ? 22 : 0
        const totalH = msgBlockH + fromGap + (fromLine ? fromSize : 0)
        const startY = fromLine
            ? Math.max(46, (th - totalH) / 2 + lineH / 2 - 4)
            : (th - msgBlockH) / 2 + lineH / 2

        wctx.textAlign = 'center'
        wctx.textBaseline = 'middle'

        // Authentic bright club LED screen bloom
        wctx.shadowColor = 'rgba(215, 240, 255, 0.55)'
        wctx.shadowBlur = 10
        wctx.fillStyle = '#eef4fa'
        wctx.font = `700 ${msgSize}px "${family}", sans-serif`

        msgLines.forEach((ln, i) => {
            wctx.fillText(ln, wideW / 2, startY + i * lineH)
        })

        if (fromLine) {
            const fromY = Math.min(th - 28, startY + (msgLines.length - 1) * lineH + lineH / 2 + fromGap + fromSize / 2)
            wctx.shadowColor = 'rgba(215, 240, 255, 0.45)'
            wctx.shadowBlur = 8
            wctx.fillStyle = '#e8f0f8'
            wctx.font = `700 ${fromSize}px "${family}", sans-serif`
            wctx.fillText(fromLine, wideW / 2, fromY)
        }

        const txtCanvas = createCanvas(tw, th)
        const tctx = txtCanvas.getContext('2d')
        tctx.drawImage(wideCanvas, 0, 0, wideW, th, 0, 0, tw, th)

        const scaleX = w / 756
        const scaleY = h / 1344
        const scaledQuad = {
            tl: [QUAD.tl[0] * scaleX, QUAD.tl[1] * scaleY],
            tr: [QUAD.tr[0] * scaleX, QUAD.tr[1] * scaleY],
            br: [QUAD.br[0] * scaleX, QUAD.br[1] * scaleY],
            bl: [QUAD.bl[0] * scaleX, QUAD.bl[1] * scaleY]
        }

        ctx.save()
        ctx.globalAlpha = 0.95
        drawPerspectiveStripWarp(ctx, txtCanvas, scaledQuad, 64)
        ctx.restore()

        return canvas.toBuffer('image/jpeg', 92)
    }

    const chat = m.chat || (m.key ? m.key.remoteJid : '')
    const rawMsg = m.text || m.body || ''
    const pMatch = rawMsg.match(/^(\S?)(?:videotron|goldentiger)\b/i)
    const prefix = pMatch && pMatch[1] !== undefined ? pMatch[1] : '.'
    const p = `${prefix}${COMMAND}`
    const strip = v => (v || '').replace(/^\S?(?:videotron|goldentiger)\b\s*/i, '')
    const raw = [strip(m.text), strip(m.msg ? m.msg.caption : ''), strip(m.body)].map(v => (v || '').trim()).find(Boolean) || ''

    const usage = [
        '*Videotron Golden Tiger*',
        `Format  : ${p} pesan|pengirim`,
        `Contoh  : ${p} manusia cuma punya satu hati, kalo dua berati hati hati|KM MART`,
        `Catatan : pengirim opsional (boleh langsung ${p} pesan).`
    ].join('\n')

    if (!raw) return m.reply(usage)

    const parts = raw.split('|')
    const pesan = cleanText(parts[0] || '', 180)
    const pengirim = parts.length > 1 ? cleanText(parts.slice(1).join(' '), 48) : ''

    if (!pesan) return m.reply(usage)

    try {
        await sock.sendMessage(chat, { react: { text: '⏳', key: m.key } })
    } catch {}

    try {
        const buffer = await renderVideotron(pesan, pengirim)
        await sock.sendMessage(
            chat,
            {
                image: buffer,
                caption: pengirim ? `${pesan.toUpperCase()}\nFROM : ${pengirim.toUpperCase()}` : pesan.toUpperCase()
            },
            { quoted: m }
        )
        try {
            await sock.sendMessage(chat, { react: { text: '✅', key: m.key } })
        } catch {}
    } catch (error) {
        console.error('[VIDEOTRON]', error)
        try {
            await sock.sendMessage(chat, { react: { text: '❌', key: m.key } })
        } catch {}
        await m.reply(`Gagal: ${error.message}`)
    }
}

handler.command = ['videotron', 'goldentiger']

export default handler
