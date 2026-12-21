/**
 * Name    : IDE Lyric (Cinematic 7-Scene Kinetic Typography + Play2 Scraper / Audio-Video)
 * Bot     : Alya Ai
 * Creator : NotZack (@mhmmd.z.k_)
 * Usage   : .idelyric <judul lagu> [mulai] [akhir] [30|60|120]
 */

const handler = async (m, { sock }) => {
    const { createCanvas, loadImage, GlobalFonts } = await import('@napi-rs/canvas')
    const { spawn, spawnSync } = await import('child_process')
    const { default: fs } = await import('fs')
    const { default: os } = await import('os')
    const { default: path } = await import('path')
    const { pathToFileURL, fileURLToPath } = await import('url')

    const COMMAND = 'idelyric'
    const W = 1280
    const H = 720
    const MIN_SEC = 6
    const MAX_SEC = 75
    const VALID_FPS = [30, 60, 120]
    const FONT_BASE = 'https://cdn.jsdelivr.net/npm/@fontsource'

    const AUDIO_APIS = [
        'https://api.siputzx.my.id/api/d/ytmp3?url={url}',
        'https://api.ryzumi.vip/api/downloader/ytmp3?url={url}',
        'https://api.nekolabs.web.id/downloader/youtube/v1?url={url}&format=mp3',
        'https://api.vreden.my.id/api/v1/download/youtube/audio?url={url}&quality=128'
    ]

    const PIPED_HOSTS = ['https://pipedapi.kavin.rocks', 'https://api.piped.private.coffee']
    const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36'

    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
    const lerp = (a, b, t) => a + (b - a) * t
    const norm = (t, t0, t1) => clamp((t - t0) / Math.max(0.0001, t1 - t0), 0, 1)
    const easeOut = t => 1 - Math.pow(1 - clamp(t), 3)
    const easeInOut = t => {
        const x = clamp(t)
        return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
    }
    const easeOutExpo = t => {
        const x = clamp(t)
        return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)
    }
    const easeOutBack = t => {
        const x = clamp(t)
        const c1 = 1.70158
        const c3 = c1 + 1
        return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
    }
    // C2-continuous smootherstep (zero velocity AND zero acceleration at both ends -> zero stutter)
    const smoother = t => {
        const x = clamp(t)
        return x * x * x * (x * (x * 6 - 15) + 10)
    }
    const easeInOutQuart = t => {
        const x = clamp(t)
        return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2
    }
    const easeOutQuint = t => 1 - Math.pow(1 - clamp(t), 5)
    const easeInOutSine = t => -(Math.cos(Math.PI * clamp(t)) - 1) / 2
    const easeOutCubic = t => 1 - Math.pow(1 - clamp(t), 3)

    // Subtle, silky handheld camera breathing (purely continuous sine waves, zero audio jitter)
    function camDrift(t, amp = 1) {
        return {
            x: (Math.sin(t * 0.62) * 3.2 + Math.sin(t * 1.17 + 1.2) * 1.1) * amp,
            y: (Math.cos(t * 0.51 + 0.5) * 2.4 + Math.sin(t * 0.98 + 2.1) * 0.9) * amp,
            rot: (Math.sin(t * 0.43 + 0.8) * 0.0032 + Math.cos(t * 0.87) * 0.0011) * amp
        }
    }

    function addCam(a, b) {
        if (!b) return a
        return {
            tx: (a.tx || 0) + (b.tx || 0),
            ty: (a.ty || 0) + (b.ty || 0),
            scale: (a.scale !== undefined ? a.scale : 1) * (b.scale !== undefined ? b.scale : 1),
            rot: (a.rot || 0) + (b.rot || 0),
            skewX: (a.skewX || 0) + (b.skewX || 0),
            skewY: (a.skewY || 0) + (b.skewY || 0)
        }
    }

    function applyCamera(ctx, cam, pivotX = W / 2, pivotY = H / 2) {
        const tx = cam.tx || 0
        const ty = cam.ty || 0
        const scale = cam.scale !== undefined ? cam.scale : 1
        const rot = cam.rot || 0
        const skewX = cam.skewX || 0
        const skewY = cam.skewY || 0
        ctx.translate(pivotX + tx, pivotY + ty)
        if (rot) ctx.rotate(rot)
        if (skewX || skewY) ctx.transform(1, skewY, skewX, 1, 0, 0)
        if (scale !== 1) ctx.scale(scale, scale)
        ctx.translate(-pivotX, -pivotY)
    }

    // Connected, matched-velocity C2 transitions (smootherstep = zero sudden jump)
    function transitionCam(kind, phase, prog) {
        const s = smoother(prog)
        const e = phase === 'in' ? 1 - s : s
        if (kind === 1) {
            // Water/Google exiting -> smooth zoom-in & slight pan into iMessage
            return { tx: -75 * e, ty: -18 * e, scale: 1 + 0.16 * e, rot: -0.032 * e, skewX: 0, skewY: -0.012 * e }
        }
        if (kind === 2) {
            // iMessage: glides smoothly in from right, lifts gently up into Apple Music
            if (phase === 'in') return { tx: 75 * e, ty: 18 * e, scale: 1 - 0.10 * e, rot: 0.028 * e, skewX: 0, skewY: 0.010 * e }
            return { tx: -24 * e, ty: -68 * e, scale: 1 + 0.12 * e, rot: -0.024 * e, skewX: 0, skewY: -0.010 * e }
        }
        if (kind === 3) {
            // Apple Music: glides up in, exits with Video 1 connected diagonal turn into Notebook
            if (phase === 'in') return { tx: 0, ty: 68 * e, scale: 1 - 0.09 * e, rot: 0.018 * e, skewX: 0, skewY: 0.008 * e }
            return { tx: -260 * e, ty: -55 * e, scale: 1 + 0.08 * e, rot: -0.14 * e, skewX: -0.03 * e, skewY: -0.02 * e }
        }
        if (kind === 4) {
            // Notebook: rotates in seamlessly from Apple Music's edge, swings smoothly into YouTube
            if (phase === 'in') return { tx: 260 * e, ty: 55 * e, scale: 1 - 0.08 * e, rot: 0.12 * e, skewX: 0.026 * e, skewY: 0.018 * e }
            return { tx: -210 * e, ty: 32 * e, scale: 1 + 0.10 * e, rot: -0.10 * e, skewX: -0.02 * e, skewY: -0.018 * e }
        }
        if (kind === 5) {
            // YouTube: enters tilted from Notebook, zooms smoothly through center player into Finale
            if (phase === 'in') return { tx: 210 * e, ty: -24 * e, scale: 1 - 0.09 * e, rot: -0.085 * e, skewX: 0, skewY: -0.020 * e }
            return { tx: 0, ty: -14 * e, scale: 1 + 0.24 * e, rot: 0.022 * e, skewX: 0, skewY: 0.008 * e }
        }
        // Finale: emerges smoothly from YouTube zoom-through
        return { tx: 0, ty: 14 * e, scale: 1 - 0.12 * e, rot: -0.018 * e, skewX: 0, skewY: 0 }
    }

    const hashStr = s => {
        let h = 2166136261
        for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
        return h >>> 0
    }

    const makeRng = seed => {
        let s = seed | 0
        return () => {
            s = (s + 0x6d2b79f5) | 0
            let t = Math.imul(s ^ (s >>> 15), 1 | s)
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296
        }
    }

    const cleanUnicode = s =>
        String(s || '')
            .normalize('NFKC')
            .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, '')

    const fmtClock = sec => {
        const s = Math.max(0, Math.round(sec))
        return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
    }

    const parseClock = token => {
        let match = /^(\d{1,3}):(\d{1,2})(?:[.,](\d+))?$/.exec(token)
        if (match) {
            const min = Number(match[1])
            const sec = Number(match[2])
            if (sec >= 60) return null
            const frac = match[3] ? Number('0.' + match[3]) : 0
            const val = min * 60 + sec + frac
            return Number.isFinite(val) ? val : null
        }
        match = /^(\d{1,4})(?:[.,](\d+))?s$/i.exec(token)
        if (match) {
            const val = Number(match[1]) + (match[2] ? Number('0.' + match[2]) : 0)
            return Number.isFinite(val) ? val : null
        }
        return null
    }

    const normText = s =>
        cleanUnicode(s)
            .normalize('NFKD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9 ]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()

    const parseArgs = raw => {
        const tokens = cleanUnicode(raw).trim().split(/\s+/).filter(Boolean)
        let fps = 30
        let invalidFps = null

        if (tokens.length) {
            const last = tokens[tokens.length - 1]
            const explicitFps = /^(\d{1,4})fps$/i.exec(last)
            const bareFps = /^(30|60|120)$/.exec(last)
            if (explicitFps) {
                const n = Number(explicitFps[1])
                if (VALID_FPS.includes(n)) {
                    fps = n
                    tokens.pop()
                } else {
                    invalidFps = n
                    tokens.pop()
                }
            } else if (bareFps) {
                fps = Number(bareFps[1])
                tokens.pop()
            }
        }

        const times = []
        while (tokens.length && times.length < 2) {
            const t = parseClock(tokens[tokens.length - 1])
            if (t === null) break
            times.unshift(t)
            tokens.pop()
        }

        const text = tokens.join(' ').trim()
        const split = text.split(/\s+[-|]\s+/)
        return {
            query: text.replace(/\s+[-|]\s+/g, ' ').trim(),
            track: split.length > 1 ? split[0].trim() : '',
            artist: split.length > 1 ? split.slice(1).join(' ').trim() : '',
            start: times.length ? times[0] : null,
            end: times.length > 1 ? times[1] : null,
            fps,
            invalidFps
        }
    }

    async function loadPlay2Scraper() {
        if (handler.play2Scraper) return handler.play2Scraper
        const paths = []
        try {
            let cur = path.dirname(fileURLToPath(import.meta.url))
            for (let i = 0; i < 6; i++) {
                paths.push(path.join(cur, 'lib', 'play2-scraper.js'))
                const parent = path.dirname(cur)
                if (parent === cur) break
                cur = parent
            }
        } catch {}
        paths.push(
            path.join(process.cwd(), 'lib', 'play2-scraper.js'),
            path.join(process.cwd(), 'src', 'lib', 'play2-scraper.js')
        )
        const seen = new Set()
        let lastErr = ''
        for (const fp of paths) {
            const normFp = path.resolve(fp)
            if (seen.has(normFp)) continue
            seen.add(normFp)
            if (!fs.existsSync(normFp)) continue
            try {
                const mod = await import(pathToFileURL(normFp).href)
                if (mod && typeof mod.downloadTrackAudio === 'function') {
                    handler.play2Scraper = mod
                    handler.play2ScraperErr = ''
                    return mod
                }
            } catch (e) {
                lastErr = String(e && e.message ? e.message : e).slice(0, 120)
            }
        }
        handler.play2ScraperErr = lastErr || 'lib/play2-scraper.js tidak ditemukan'
        return null
    }

    async function resolveFfmpegBin() {
        if (handler.ffmpegBin) return handler.ffmpegBin
        try {
            const mod = await import('@ffmpeg-installer/ffmpeg')
            const binPath = (mod && mod.path) || (mod && mod.default && mod.default.path)
            if (binPath && fs.existsSync(binPath)) {
                handler.ffmpegBin = binPath
                return binPath
            }
        } catch {}
        handler.ffmpegBin = 'ffmpeg'
        return 'ffmpeg'
    }


    async function grab(url, ms = 15000, init = {}) {
        const res = await fetch(url, {
            ...init,
            signal: AbortSignal.timeout(ms),
            headers: { 'User-Agent': UA, ...(init.headers || {}) }
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return Buffer.from(await res.arrayBuffer())
    }

    const grabJson = async (url, ms, init) => JSON.parse((await grab(url, ms, init)).toString('utf8'))

    const react = async (bot, chat, key, text) => {
        try {
            await bot.sendMessage(chat, { react: { text, key } })
        } catch {}
    }

    const enc = encodeURIComponent

    function parseLrc(raw) {
        const rows = []
        const stampRe = /\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g
        for (const line of String(raw || '').split(/\r?\n/)) {
            const stamps = [...line.matchAll(stampRe)]
            if (!stamps.length) continue
            let body = line.replace(stampRe, '').trim()
            let words = null
            if (/<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/.test(body)) {
                const segs = []
                const re = /<(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)>([^<]*)/g
                let hit
                while ((hit = re.exec(body))) {
                    segs.push({ t: Number(hit[1]) * 60 + parseFloat(hit[2].replace(':', '.')), text: hit[3] })
                }
                if (segs.length) {
                    words = []
                    segs.forEach((seg, i) => {
                        const parts = seg.text.split(/\s+/).filter(Boolean)
                        const span = (i + 1 < segs.length ? segs[i + 1].t : seg.t + 0.5) - seg.t
                        parts.forEach((p, k) => words.push({ w: p, t: seg.t + span * (k / parts.length) }))
                    })
                }
                body = body.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
            }
            for (const s of stamps) {
                rows.push({ time: Number(s[1]) * 60 + parseFloat(s[2].replace(':', '.')), text: body, words })
            }
        }
        return rows.sort((a, b) => a.time - b.time)
    }

    function scoreItem(item, args) {
        const qn = normText(args.query)
        const name = item.trackName || item.name || ''
        const tn = normText(name)
        const full = normText(`${name} ${item.artistName || ''}`)
        const flaw = /\b(remix|live|cover|karaoke|instrumental|sped|slowed|acoustic|nightcore)\b/
        let s = 0
        if (args.track) {
            const wanted = normText(args.track)
            if (tn === wanted) s += 100
            else if (tn.includes(wanted)) s += 60
        } else if (tn === qn) s += 100
        else if (full === qn) s += 95
        else if (full.includes(qn)) s += 60
        const qt = qn.split(' ').filter(Boolean)
        const have = full.split(' ')
        s += 50 * (qt.filter(w => have.includes(w)).length / Math.max(1, qt.length))
        if (args.artist) {
            const an = normText(item.artistName)
            const aq = normText(args.artist)
            if (an && (an.includes(aq) || aq.includes(an))) s += 40
        }
        const d = Number(item.duration) || 0
        if (d && (d < 60 || d > 600)) s -= 20
        if (flaw.test(tn) && !flaw.test(qn)) s -= 25
        return s
    }

    async function fromLrclib(args) {
        const urls = []
        if (args.track) {
            urls.push(
                `https://lrclib.net/api/search?track_name=${enc(args.track)}${args.artist ? `&artist_name=${enc(args.artist)}` : ''}`
            )
        }
        urls.push(`https://lrclib.net/api/search?q=${enc(args.query)}`)
        let best = null
        for (const url of urls) {
            let list = null
            try {
                list = await grabJson(url, 15000, { headers: { 'Lrclib-Client': 'IdeLyric (whatsapp bot)' } })
            } catch {
                continue
            }
            if (!Array.isArray(list)) continue
            list.forEach((it, idx) => {
                if (!it.syncedLyrics || it.instrumental) return
                const sc = scoreItem(it, args) - idx * 0.4
                if (!best || sc > best.sc) best = { sc, it }
            })
            if (best) break
        }
        if (!best) return null
        const it = best.it
        return {
            source: 'lrclib',
            track: it.trackName || it.name,
            artist: it.artistName || '',
            album: it.albumName || '',
            duration: Number(it.duration) || 0,
            rows: parseLrc(it.syncedLyrics)
        }
    }

    async function fromNetease(args) {
        const head = { headers: { Referer: 'https://music.163.com/' } }
        const found = await grabJson(
            `https://music.163.com/api/search/get/web?csrf_token=hlpretag=&hlposttag=&s=${enc(args.query)}&type=1&offset=0&total=true&limit=8`,
            15000,
            head
        )
        const songs = found && found.result && found.result.songs ? found.result.songs : []
        let best = null
        songs.forEach((s, idx) => {
            const item = {
                trackName: s.name,
                artistName: (s.artists || []).map(a => a.name).join(' '),
                duration: (s.duration || 0) / 1000
            }
            const sc = scoreItem(item, args) - idx * 0.4
            if (!best || sc > best.sc) best = { sc, s, item }
        })
        if (!best) return null
        const lyric = await grabJson(`https://music.163.com/api/song/lyric?id=${best.s.id}&lv=1&kv=1&tv=-1`, 15000, head)
        const rows = parseLrc(lyric && lyric.lrc ? lyric.lrc.lyric : '')
        if (rows.length < 3) return null
        return {
            source: 'netease',
            track: best.item.trackName,
            artist: best.item.artistName,
            album: best.s.album ? best.s.album.name || '' : '',
            duration: best.item.duration,
            rows
        }
    }

    async function findLyrics(args) {
        let found = null
        try {
            found = await fromLrclib(args)
        } catch {}
        if (found && found.rows.length >= 3) return found
        try {
            found = await fromNetease(args)
        } catch {}
        return found && found.rows.length >= 3 ? found : null
    }

    function selectLines(rows, start, end) {
        const out = []
        rows.forEach((r, i) => {
            const text = cleanUnicode(r.text).replace(/[♪♫♬]+/g, '').trim()
            if (!text || /^\[[^\]]*\]$/.test(text)) return
            const next = rows.slice(i + 1).find(x => x.time > r.time + 0.05)
            const stop = next ? next.time : r.time + 5
            if (r.time < start - 0.8 || r.time >= end - 0.5) return
            const t0 = Math.max(r.time, start + 0.08)
            const t1 = Math.min(stop, r.time + 9, end - 0.25)
            if (t1 - t0 < 0.45) return
            out.push({
                time: t0 - start,
                end: t1 - start,
                text,
                words: r.words && r.time >= start ? r.words.map(w => ({ w: w.w, t: w.t - start })) : null
            })
        })
        return out
    }

    async function saveBuffer(buf, dir, ext = 'bin', minBytes = 40000) {
        if (!buf || buf.length < minBytes) throw new Error('audio terlalu kecil')
        if (buf.length > 80 * 1024 * 1024) throw new Error('audio terlalu besar')
        const file = path.join(dir, `audio-${Date.now()}.${ext}`)
        fs.writeFileSync(file, buf)
        return file
    }

    function probeAudio(ffmpegBin, file) {
        const r = spawnSync(ffmpegBin, ['-hide_banner', '-i', file], { encoding: 'utf8', timeout: 30000 })
        const text = `${r.stderr || ''}`
        if (!/Audio:/.test(text)) return 0
        const match = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(text)
        if (match) {
            const sec = Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3])
            if (Number.isFinite(sec) && sec > 0) return sec
        }
        const scan = spawnSync(ffmpegBin, ['-hide_banner', '-i', file, '-vn', '-f', 'null', '-'], {
            encoding: 'utf8',
            timeout: 30000
        })
        const scanText = `${scan.stderr || ''}`
        const times = [...scanText.matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g)]
        if (times.length) {
            const last = times[times.length - 1]
            const sec = Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3])
            if (Number.isFinite(sec) && sec > 0) return sec
        }
        return 0
    }

    function prepareAudioTrack(ffmpegBin, file, audioStart, dur, dir) {
        const out = path.join(dir, 'trimmed.m4a')
        const fadeOutStart = Math.max(0, dur - 0.6).toFixed(2)
        const seekStr = Math.max(0, Number(audioStart) || 0).toFixed(3)
        const durStr = String(dur)
        const attempts = [
            [
                '-y',
                '-v',
                'error',
                '-ss',
                seekStr,
                '-i',
                file,
                '-t',
                durStr,
                '-vn',
                '-ac',
                '2',
                '-ar',
                '44100',
                '-af',
                `asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.2,afade=t=out:st=${fadeOutStart}:d=0.6,apad`,
                '-t',
                durStr,
                '-c:a',
                'aac',
                '-b:a',
                '192k',
                out
            ],
            [
                '-y',
                '-v',
                'error',
                '-i',
                file,
                '-ss',
                seekStr,
                '-t',
                durStr,
                '-vn',
                '-ac',
                '2',
                '-ar',
                '44100',
                '-af',
                'asetpts=PTS-STARTPTS',
                '-c:a',
                'aac',
                '-b:a',
                '192k',
                out
            ],
            [
                '-y',
                '-v',
                'error',
                '-i',
                file,
                '-t',
                durStr,
                '-vn',
                '-ac',
                '2',
                '-ar',
                '44100',
                '-af',
                'asetpts=PTS-STARTPTS',
                '-c:a',
                'aac',
                '-b:a',
                '192k',
                out
            ]
        ]

        let lastErr = ''
        for (const cmdArgs of attempts) {
            const r = spawnSync(ffmpegBin, cmdArgs, { encoding: 'utf8', timeout: 60000 })
            if (r.status === 0 && fs.existsSync(out) && fs.statSync(out).size >= 1000 && probeAudio(ffmpegBin, out) >= 1) {
                return out
            }
            lastErr = (r.stderr || '').trim().slice(-200) || `exit ${r.status}`
        }
        throw new Error(`gagal memproses audio: ${lastErr}`)
    }

    async function tryLocalYoutubeScrape(ffmpegBin, info, rawQuery, dir) {
        const ytScrapePaths = [
            path.resolve(process.cwd(), 'telegram', 'lib', 'scrape', 'youtube.js'),
            path.resolve(process.cwd(), 'lib', 'scrape', 'youtube.js')
        ]
        let ytmp3Fn = null
        for (const fp of ytScrapePaths) {
            if (!fs.existsSync(fp)) continue
            try {
                const mod = await import(pathToFileURL(fp).href)
                const fn = (mod && mod.ytmp3) || (mod && mod.default && mod.default.ytmp3)
                if (typeof fn === 'function') {
                    ytmp3Fn = fn
                    break
                }
            } catch {}
        }
        let ytdlFn = null
        if (!ytmp3Fn) {
            for (const pkg of ['@distube/ytdl-core', 'ytdl-core']) {
                try {
                    const mod = await import(pkg)
                    const fn = (mod && mod.default) || mod
                    if (typeof fn === 'function') {
                        ytdlFn = fn
                        break
                    }
                } catch {}
            }
        }
        if (!ytmp3Fn && !ytdlFn) return null

        let watchUrl = ''
        let videoId = ''
        let thumbUrl = ''
        if (/^https?:\/\//i.test(rawQuery) && /(?:youtube\.com|youtu\.be)/i.test(rawQuery)) {
            watchUrl = rawQuery
        } else {
            try {
                const ytsMod = await import('yt-search')
                const yts = (ytsMod && ytsMod.default) || ytsMod
                if (typeof yts === 'function') {
                    const q = `${info.track} ${info.artist}`.trim() || rawQuery
                    const res = await yts(q)
                    const vids = res && Array.isArray(res.videos) ? res.videos : []
                    const pick = vids.find(v => v && v.videoId && Number(v.seconds || 0) > 15 && Number(v.seconds || 0) <= 900)
                    if (pick) {
                        videoId = pick.videoId
                        watchUrl = `https://www.youtube.com/watch?v=${pick.videoId}`
                        thumbUrl = pick.thumbnail || pick.image || ''
                    }
                }
            } catch {}
        }
        if (!watchUrl) return null

        let buf = null
        if (ytmp3Fn) {
            const out = await ytmp3Fn(watchUrl)
            buf = Buffer.isBuffer(out && out.buffer) ? out.buffer : Buffer.isBuffer(out) ? out : null
        } else if (ytdlFn) {
            buf = await new Promise((resolve, reject) => {
                let settled = false
                const chunks = []
                let total = 0
                const stream = ytdlFn(watchUrl, { filter: 'audioonly', quality: 'highestaudio', highWaterMark: 1 << 23 })
                const done = (err, res) => {
                    if (settled) return
                    settled = true
                    clearTimeout(timer)
                    try { stream.destroy() } catch {}
                    if (err) reject(err)
                    else resolve(res)
                }
                const timer = setTimeout(() => done(new Error('ytdl timeout')), 45000)
                stream.on('data', d => {
                    total += d.length
                    if (total > 26 * 1024 * 1024) done(new Error('audio terlalu besar'))
                    else chunks.push(d)
                })
                stream.on('error', e => done(e))
                stream.on('end', () => done(null, Buffer.concat(chunks, total)))
            })
        }
        if (!buf || buf.length < 4000) return null
        const file = await saveBuffer(buf, dir, 'mp3', 4000)
        const duration = probeAudio(ffmpegBin, file)
        if (duration <= 5) return null
        return {
            file,
            duration,
            video: { id: videoId },
            thumbnailUrl: thumbUrl,
            source: 'YouTube Engine'
        }
    }

    async function findAudioViaPlay2(scraper, ffmpegBin, info, rawQuery, dir, minTargetEnd) {
        if (!scraper) throw new Error('play2-scraper tidak tersedia')
        const q = `${info.track} ${info.artist}`.trim() || rawQuery
        const candidates = []

        if (typeof scraper.detectMusicUrl === 'function' && typeof scraper.resolveMusicUrl === 'function') {
            const direct = scraper.detectMusicUrl(rawQuery)
            if (direct) {
                try {
                    const resolved = await scraper.resolveMusicUrl(direct)
                    if (resolved) candidates.push(resolved)
                } catch {}
            }
        }

        if (!candidates.length && typeof scraper.searchAllPlatforms === 'function') {
            try {
                const grouped = await scraper.searchAllPlatforms(q, { perPlatform: 2 })
                const yt = Array.isArray(grouped.yt) ? grouped.yt : []
                const sc = Array.isArray(grouped.sc) ? grouped.sc : []
                const sp = Array.isArray(grouped.sp) ? grouped.sp : []
                const am = Array.isArray(grouped.am) ? grouped.am : []
                const ordered = [yt[0], sc[0], yt[1], sp[0], am[0], sc[1]].filter(Boolean)
                ordered.forEach(item => candidates.push(item))
            } catch {}
        }

        if (!candidates.length && typeof scraper.searchByPlatform === 'function') {
            for (const pKey of ['yt', 'sc', 'sp', 'am']) {
                try {
                    const list = await scraper.searchByPlatform(pKey, q, 2)
                    if (Array.isArray(list) && list.length) {
                        list.forEach(item => candidates.push(item))
                        break
                    }
                } catch {}
            }
        }

        if (!candidates.length) throw new Error('play2-scraper tidak menemukan lagu')

        let lastErr = ''
        let fallbackShort = null
        for (const track of candidates.slice(0, 6)) {
            try {
                const payload = await scraper.downloadTrackAudio(track, { asVoiceNote: false })
                if (!payload || !Buffer.isBuffer(payload.buffer) || payload.buffer.length < 4000) continue
                const ext = payload.ext || 'mp3'
                const file = await saveBuffer(payload.buffer, dir, ext, 4000)
                const duration = probeAudio(ffmpegBin, file)
                if (duration > 5) {
                    const result = {
                        file,
                        duration,
                        video: { id: track.youtubeId || '' },
                        thumbnailUrl: track.thumbnailUrl || '',
                        source: payload.audioSource || track.platformLabel || 'play2'
                    }
                    const isPreview = /preview/i.test(result.source)
                    if (isPreview && minTargetEnd && duration < minTargetEnd) {
                        if (!fallbackShort) fallbackShort = result
                        continue
                    }
                    return result
                }
            } catch (e) {
                lastErr = String(e && e.message ? e.message : e).slice(0, 140)
            }
        }
        if (fallbackShort) return fallbackShort
        throw new Error(lastErr || 'downloadTrackAudio gagal')
    }

    function extractVideoCover(ffmpegBin, videoFile, atSec, dir) {
        try {
            const outImg = path.join(dir, 'video-cover.jpg')
            const seek = Math.max(0.5, Number(atSec) || 1).toFixed(2)
            const r = spawnSync(
                ffmpegBin,
                ['-y', '-v', 'error', '-ss', seek, '-i', videoFile, '-frames:v', '1', '-q:v', '3', outImg],
                { encoding: 'utf8', timeout: 20000 }
            )
            if (r.status === 0 && fs.existsSync(outImg) && fs.statSync(outImg).size > 2000) {
                return outImg
            }
        } catch {}
        return ''
    }

    async function fetchArtwork(scraper, info, videoId, thumbUrl, fallbackCoverFile) {
        if (scraper && thumbUrl && typeof scraper.downloadSquareThumbnail === 'function') {
            try {
                const buf = await scraper.downloadSquareThumbnail(thumbUrl)
                if (buf && buf.length > 2000) return await loadImage(buf)
            } catch {}
        }
        const urls = []
        if (thumbUrl) urls.push(thumbUrl)
        try {
            const q = `${info.track} ${info.artist}`.trim()
            const itunes = await grabJson(`https://itunes.apple.com/search?term=${enc(q)}&entity=song&limit=3`, 10000)
            const hit = itunes && Array.isArray(itunes.results) ? itunes.results[0] : null
            if (hit && hit.artworkUrl100) {
                urls.push(hit.artworkUrl100.replace('100x100bb', '600x600bb'))
            }
        } catch {}
        if (videoId) {
            urls.push(`https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`)
            urls.push(`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`)
        }
        for (const u of urls) {
            try {
                const buf = await grab(u, 10000)
                if (buf.length > 4000) return await loadImage(buf)
            } catch {}
        }
        if (fallbackCoverFile && fs.existsSync(fallbackCoverFile)) {
            try {
                return await loadImage(fs.readFileSync(fallbackCoverFile))
            } catch {}
        }
        return null
    }

    async function pipedSearch(query) {
        for (const host of PIPED_HOSTS) {
            try {
                const data = await grabJson(`${host}/search?q=${enc(query)}&filter=music_songs`, 12000)
                const items = (data.items || [])
                    .filter(i => i.url && i.url.includes('v='))
                    .map(i => ({
                        id: i.url.split('v=')[1],
                        title: i.title || '',
                        channel: i.uploaderName || '',
                        seconds: i.duration || 0
                    }))
                if (items.length) return items
            } catch {}
        }
        return []
    }

    function collectUrls(node, key = '', out = []) {
        if (typeof node === 'string') {
            if (/^https?:\/\//i.test(node)) out.push({ url: node, key })
        } else if (node && typeof node === 'object') {
            for (const k of Object.keys(node)) collectUrls(node[k], k, out)
        }
        return out
    }

    const rankUrl = u => {
        const k = u.key.toLowerCase()
        let s = 0
        if (/(^|_)(dl|download|downloadurl|audio|mp3|link|stream)/.test(k)) s += 5
        if (/thumb|image|cover|poster|avatar|icon/.test(k)) s -= 9
        if (/\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(u.url)) s -= 9
        if (/\.(mp3|m4a|webm|opus|aac)(\?|$)/i.test(u.url)) s += 4
        return s
    }

    async function audioViaPiped(id, dir) {
        for (const host of PIPED_HOSTS) {
            try {
                const data = await grabJson(`${host}/streams/${id}`, 15000)
                const list = (data.audioStreams || [])
                    .filter(s => s.url)
                    .sort((a, b) => Math.abs((a.bitrate || 0) - 128000) - Math.abs((b.bitrate || 0) - 128000))
                if (!list.length) continue
                const buf = await grab(list[0].url, 90000)
                return await saveBuffer(buf, dir, /mp4|m4a/.test(list[0].mimeType || '') ? 'm4a' : 'webm', 10000)
            } catch {}
        }
        throw new Error('piped gagal')
    }

    async function audioViaApis(ffmpegBin, id, dir) {
        const url = `https://www.youtube.com/watch?v=${id}`
        for (const tpl of AUDIO_APIS) {
            try {
                const json = await grabJson(tpl.replace('{url}', enc(url)).replace('{id}', id), 40000)
                const cands = collectUrls(json).sort((a, b) => rankUrl(b) - rankUrl(a))
                for (const c of cands.slice(0, 3)) {
                    if (rankUrl(c) < -3) continue
                    try {
                        const file = await saveBuffer(await grab(c.url, 90000), dir, 'mp3', 10000)
                        if (probeAudio(ffmpegBin, file) > 10) return file
                    } catch {}
                }
            } catch {}
        }
        throw new Error('api audio gagal')
    }

    async function findAudioFallback(ffmpegBin, info, dir) {
        const q = `${info.artist} ${info.track}`.trim()
        const list = await pipedSearch(q)
        for (const v of list.slice(0, 3)) {
            for (const fn of [() => audioViaPiped(v.id, dir), () => audioViaApis(ffmpegBin, v.id, dir)]) {
                try {
                    const file = await fn()
                    const dur = probeAudio(ffmpegBin, file)
                    if (dur > 10) return { file, duration: dur, video: v }
                } catch {}
            }
        }
        throw new Error('fallback audio gagal')
    }

    function unwrapMessage(raw) {
        let cur = raw
        for (let i = 0; i < 6 && cur && typeof cur === 'object'; i++) {
            if (cur.ephemeralMessage && cur.ephemeralMessage.message) {
                cur = cur.ephemeralMessage.message
            } else if (cur.viewOnceMessage && cur.viewOnceMessage.message) {
                cur = cur.viewOnceMessage.message
            } else if (cur.viewOnceMessageV2 && cur.viewOnceMessageV2.message) {
                cur = cur.viewOnceMessageV2.message
            } else if (cur.viewOnceMessageV2Extension && cur.viewOnceMessageV2Extension.message) {
                cur = cur.viewOnceMessageV2Extension.message
            } else if (cur.documentWithCaptionMessage && cur.documentWithCaptionMessage.message) {
                cur = cur.documentWithCaptionMessage.message
            } else {
                break
            }
        }
        return cur || {}
    }

    function inspectMediaNode(node) {
        if (!node) return { isMedia: false, isVideo: false, mime: '', ext: 'bin', mediaKey: '' }
        const msg = unwrapMessage(node.message || node.msg || {})
        const rawInner = unwrapMessage(node.msg || {})
        let mediaKey = ''
        let inner = rawInner
        if (msg.audioMessage) {
            mediaKey = 'audioMessage'
            inner = msg.audioMessage
        } else if (msg.videoMessage) {
            mediaKey = 'videoMessage'
            inner = msg.videoMessage
        } else if (msg.ptvMessage) {
            mediaKey = 'ptvMessage'
            inner = msg.ptvMessage
        } else if (msg.documentMessage) {
            mediaKey = 'documentMessage'
            inner = msg.documentMessage
        }
        const mime = String(node.mimetype || inner.mimetype || msg.mimetype || '').toLowerCase()
        const fileName = String(inner.fileName || node.fileName || '').toLowerCase()
        const mtype = String(node.mtype || node.type || mediaKey || '').toLowerCase()
        const extFromName = /\.(mp3|m4a|ogg|opus|wav|aac|flac|mp4|webm|mkv|mov|3gp|m4v)$/.exec(fileName)
        const isVideo =
            /^video\//.test(mime) ||
            /video|ptv/.test(mtype) ||
            Boolean(msg.videoMessage || msg.ptvMessage) ||
            Boolean(extFromName && /^(mp4|webm|mkv|mov|3gp|m4v)$/.test(extFromName[1]))
        const isAudio =
            /^audio\//.test(mime) ||
            /audio|ptt/.test(mtype) ||
            Boolean(msg.audioMessage) ||
            Boolean(extFromName && /^(mp3|m4a|ogg|opus|wav|aac|flac)$/.test(extFromName[1]))
        const isMedia = isVideo || isAudio
        let ext = 'bin'
        if (extFromName) ext = extFromName[1]
        else if (/mpeg|mp3/.test(mime)) ext = 'mp3'
        else if (/ogg|opus/.test(mime)) ext = 'ogg'
        else if (/m4a|aac/.test(mime)) ext = 'm4a'
        else if (/wav/.test(mime)) ext = 'wav'
        else if (/flac/.test(mime)) ext = 'flac'
        else if (/mp4|m4v/.test(mime)) ext = 'mp4'
        else if (/webm/.test(mime)) ext = 'webm'
        else if (/matroska|mkv/.test(mime)) ext = 'mkv'
        else if (/quicktime|mov/.test(mime)) ext = 'mov'
        else if (isVideo) ext = 'mp4'
        else if (isAudio) ext = 'mp3'
        if (!mediaKey) mediaKey = isVideo ? 'videoMessage' : 'audioMessage'
        return { isMedia, isVideo, mime, ext, mediaKey, inner }
    }

    async function downloadMediaBuffer(node, fallbackKey, meta, sock) {
        if (typeof node.download === 'function') {
            try {
                const b = await node.download()
                if (b && b.length) return Buffer.from(b)
            } catch {}
        }
        if (sock && typeof sock.downloadMediaMessage === 'function') {
            try {
                const b = await sock.downloadMediaMessage(node)
                if (b && b.length) return Buffer.from(b)
            } catch {}
        }
        for (const pkg of ['@ntzckofficial/baileys', '@whiskeysockets/baileys', 'baileys']) {
            try {
                const mod = await import(pkg)
                const dl = mod.downloadMediaMessage || (mod.default && mod.default.downloadMediaMessage)
                if (typeof dl === 'function') {
                    const wrapped = node.message
                        ? { key: node.key || fallbackKey, message: unwrapMessage(node.message) }
                        : { key: node.key || fallbackKey, message: { [meta.mediaKey || 'audioMessage']: meta.inner || node.msg || node } }
                    const b = await dl(wrapped, 'buffer', {})
                    if (b && b.length) return Buffer.from(b)
                }
            } catch {}
        }
        return null
    }

    async function mediaFromMessage(ffmpegBin, m, sock, dir) {
        const sources = []
        if (m.quoted) sources.push({ node: m.quoted, label: 'reply' })
        sources.push({ node: m, label: 'lampiran' })

        for (const src of sources) {
            const meta = inspectMediaNode(src.node)
            if (!meta.isMedia) continue
            const kind = meta.isVideo ? 'video' : 'audio'
            const buf = await downloadMediaBuffer(src.node, m.key, meta, sock)
            if (!buf || !buf.length) throw new Error(`gagal mengunduh ${kind} ${src.label}`)
            const file = await saveBuffer(buf, dir, meta.ext, 4000)
            const duration = probeAudio(ffmpegBin, file)
            if (duration <= 1) throw new Error(`file ${kind} ${src.label} tidak memiliki stream audio valid`)
            return {
                file,
                duration,
                fromReply: true,
                isVideo: meta.isVideo,
                source: `${src.label} ${kind}`
            }
        }
        return null
    }

    const SANS_FB = '"Inter", "DejaVu Sans", "Liberation Sans", Arial, sans-serif'
    const SERIF_FB = '"Libre Baskerville", "DejaVu Serif", "Liberation Serif", Georgia, serif'

    const FONT_SET = [
        ['LyricSans4', 'inter', 400, 'normal'],
        ['LyricSans5', 'inter', 500, 'normal'],
        ['LyricSans7', 'inter', 700, 'normal'],
        ['LyricSans8', 'inter', 800, 'normal'],
        ['LyricSerif4', 'libre-baskerville', 400, 'normal'],
        ['LyricSerif7', 'libre-baskerville', 700, 'normal'],
        ['LyricSerifI', 'libre-baskerville', 400, 'italic']
    ]

    const fontUrlList = ([, pkg, wt, style]) => [
        `${FONT_BASE}/${pkg}@5.0.8/files/${pkg}-latin-${wt}-${style}.woff`,
        `${FONT_BASE}/${pkg}/files/${pkg}-latin-${wt}-${style}.woff`,
        `https://fastly.jsdelivr.net/npm/@fontsource/${pkg}@5.0.8/files/${pkg}-latin-${wt}-${style}.woff`
    ]

    function loadFonts() {
        if (!handler.fontReady) {
            handler.fontReady = Promise.all(
                FONT_SET.map(async spec => {
                    for (const url of fontUrlList(spec)) {
                        try {
                            const buf = await grab(url, 20000)
                            if (buf.length > 4000 && GlobalFonts.register(buf, spec[0])) return true
                        } catch {}
                    }
                    return false
                })
            )
        }
        return handler.fontReady
    }

    const fontSans = (wt, px) => {
        const fam = wt >= 800 ? 'LyricSans8' : wt >= 700 ? 'LyricSans7' : wt >= 500 ? 'LyricSans5' : 'LyricSans4'
        return `${wt} ${px}px "${fam}", ${SANS_FB}`
    }

    const fontSerif = (wt, px, italic = false) => {
        const fam = italic ? 'LyricSerifI' : wt >= 700 ? 'LyricSerif7' : 'LyricSerif4'
        return `${italic ? 'italic ' : ''}${wt} ${px}px "${fam}", ${SERIF_FB}`
    }

    function decodePcm(ffmpegBin, file, dur) {
        return new Promise((resolve, reject) => {
            const p = spawn(
                ffmpegBin,
                ['-v', 'error', '-i', file, '-t', String(dur + 0.2), '-vn', '-ac', '1', '-ar', '8000', '-f', 'f32le', 'pipe:1'],
                { stdio: ['ignore', 'pipe', 'pipe'] }
            )
            const chunks = []
            const timer = setTimeout(() => {
                p.kill('SIGKILL')
                reject(new Error('decode timeout'))
            }, 60000)
            p.stdout.on('data', d => chunks.push(d))
            p.on('error', e => {
                clearTimeout(timer)
                reject(e)
            })
            p.on('close', code => {
                clearTimeout(timer)
                code === 0 ? resolve(Buffer.concat(chunks)) : reject(new Error(`decode exit ${code}`))
            })
        })
    }

    function buildEnv(buf, frames, fps) {
        const n = Math.floor(buf.length / 4)
        if (n < 800) return null
        const x = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + n * 4))
        const spf = 8000 / fps
        const rms = new Float32Array(frames)
        const bass = new Float32Array(frames)
        let y = 0
        for (let f = 0; f < frames; f++) {
            const a = Math.floor(f * spf)
            const b = Math.min(n, Math.floor((f + 1) * spf))
            let s = 0
            let sb = 0
            for (let i = a; i < b; i++) {
                y += 0.068 * (x[i] - y)
                s += x[i] * x[i]
                sb += y * y
            }
            const c = Math.max(1, b - a)
            rms[f] = Math.sqrt(s / c)
            bass[f] = Math.sqrt(sb / c)
        }
        const normalize = arr => {
            const sorted = Float32Array.from(arr).sort()
            const p = sorted[Math.floor(sorted.length * 0.95)] || 1e-6
            return arr.map(v => clamp(v / Math.max(p, 1e-6)))
        }
        const r = normalize(rms)
        const bn = normalize(bass)
        const sm = new Float32Array(frames)
        const onset = new Float32Array(frames)
        const decay = Math.pow(0.86, 30 / fps)
        let env = 0
        for (let f = 0; f < frames; f++) {
            env = Math.max(bn[f], env * decay)
            sm[f] = env
            const win = Math.max(3, Math.round((6 * fps) / 30))
            let mean = 0
            for (let k = 1; k <= win; k++) mean += bn[Math.max(0, f - k)]
            onset[f] = clamp((bn[f] - mean / win - 0.12) * 3)
        }
        const rs = new Float32Array(frames)
        let acc = 0
        const alpha = clamp((0.35 * 30) / fps, 0.06, 0.4)
        for (let f = 0; f < frames; f++) {
            acc += (r[f] - acc) * alpha
            rs[f] = acc
        }
        return { bass: sm, rms: rs, onset }
    }

    function envAt(audioEnv, f, fps) {
        if (!audioEnv) {
            const t = f / fps
            return { bass: 0.45 + 0.35 * Math.sin(t * Math.PI * 3.8), rms: 0.45, onset: 0 }
        }
        const i = Math.min(f, audioEnv.bass.length - 1)
        return { bass: audioEnv.bass[i], rms: audioEnv.rms[i], onset: audioEnv.onset[i] }
    }

    function buildScenePlan(lines, dur) {
        const sceneCount = Math.min(7, Math.max(1, lines.length))
        const groups = Array.from({ length: sceneCount }, () => [])
        lines.forEach((line, idx) => {
            const bucket = Math.min(sceneCount - 1, Math.floor((idx * sceneCount) / lines.length))
            groups[bucket].push(line)
        })
        const scenes = []
        for (let i = 0; i < sceneCount; i++) {
            const grp = groups[i]
            if (!grp.length) continue
            const tStart = scenes.length ? grp[0].time : 0
            if (scenes.length) scenes[scenes.length - 1].end = tStart
            scenes.push({
                kind: i,
                start: scenes.length ? tStart : 0,
                end: i === sceneCount - 1 ? dur : grp[grp.length - 1].end,
                lines: grp
            })
        }
        if (scenes.length) scenes[scenes.length - 1].end = dur
        return scenes
    }

    function roundRectPath(ctx, x, y, w, h, r) {
        const rr = Math.min(r, w / 2, h / 2)
        ctx.beginPath()
        ctx.moveTo(x + rr, y)
        ctx.arcTo(x + w, y, x + w, y + h, rr)
        ctx.arcTo(x + w, y + h, x, y + h, rr)
        ctx.arcTo(x, y + h, x, y, rr)
        ctx.arcTo(x, y, x + w, y, rr)
        ctx.closePath()
    }

    function wrapWords(ctx, text, maxW) {
        const words = String(text || '').split(/\s+/).filter(Boolean)
        if (!words.length) return ['']
        const out = []
        let cur = words[0]
        for (let i = 1; i < words.length; i++) {
            const next = `${cur} ${words[i]}`
            if (ctx.measureText(next).width <= maxW) cur = next
            else {
                out.push(cur)
                cur = words[i]
            }
        }
        out.push(cur)
        return out
    }

    function typeSlice(str, p) {
        const n = Math.floor(clamp(p) * str.length + 0.001)
        return str.slice(0, n)
    }

    function splitPhrase(text) {
        const words = String(text || '').trim().split(/\s+/).filter(Boolean)
        if (words.length <= 2) return [words.join(' '), '']
        const mid = Math.ceil(words.length * 0.55)
        return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')]
    }

    function makeFallbackArt() {
        const cv = createCanvas(640, 360)
        const c = cv.getContext('2d')
        const sky = c.createLinearGradient(0, 0, 0, 360)
        sky.addColorStop(0, '#1e2b4d')
        sky.addColorStop(0.45, '#6b475c')
        sky.addColorStop(0.75, '#e89855')
        sky.addColorStop(1, '#23161c')
        c.fillStyle = sky
        c.fillRect(0, 0, 640, 360)
        const sun = c.createRadialGradient(480, 210, 8, 480, 210, 210)
        sun.addColorStop(0, 'rgba(255,220,145,0.85)')
        sun.addColorStop(0.4, 'rgba(245,140,80,0.35)')
        sun.addColorStop(1, 'rgba(245,140,80,0)')
        c.fillStyle = sun
        c.fillRect(0, 0, 640, 360)
        c.fillStyle = '#141218'
        c.beginPath()
        c.moveTo(0, 260)
        c.quadraticCurveTo(180, 190, 340, 255)
        c.lineTo(640, 245)
        c.lineTo(640, 360)
        c.lineTo(0, 360)
        c.closePath()
        c.fill()
        return cv
    }

    function initVisualState({ track, artist, lines, dur, seed, artwork, audioEnv, startOffset }) {
        const rng = makeRng(seed)
        const caustics = Array.from({ length: 24 }, (_, i) => ({
            x: rng() * W,
            y: rng() * H,
            r: 120 + (i % 5) * 44,
            px: rng() * Math.PI * 2,
            py: rng() * Math.PI * 2,
            sp: 0.42 + (i % 4) * 0.14
        }))
        const bokeh = Array.from({ length: 56 }, () => ({
            x: rng() * W,
            y: rng() * H,
            size: 2 + rng() * 5.2,
            vy: 14 + rng() * 24,
            vx: (rng() - 0.5) * 14,
            phase: rng() * Math.PI * 2,
            alpha: 0.24 + rng() * 0.56
        }))
        const scenes = buildScenePlan(lines, dur)
        return {
            canvas: createCanvas(W, H),
            track: cleanUnicode(track || 'Untitled'),
            artist: cleanUnicode(artist || ''),
            lines,
            scenes,
            dur,
            startOffset,
            artwork: artwork || makeFallbackArt(),
            audioEnv,
            caustics,
            bokeh
        }
    }

    function drawCaustics(ctx, S, t) {
        const bg = ctx.createLinearGradient(0, 0, W, H)
        bg.addColorStop(0, '#0a436e')
        bg.addColorStop(0.48, '#136b9c')
        bg.addColorStop(1, '#09345a')
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, W, H)

        ctx.save()
        ctx.globalCompositeOperation = 'screen'
        for (let i = 0; i < S.caustics.length; i++) {
            const n = S.caustics[i]
            const x = n.x + Math.sin(t * n.sp + n.px) * 52
            const y = n.y + Math.cos(t * n.sp * 0.85 + n.py) * 38
            const r = n.r + Math.sin(t * 1.1 + i) * 16
            const g = ctx.createRadialGradient(x, y, r * 0.12, x, y, r)
            g.addColorStop(0, 'rgba(130,232,255,0.23)')
            g.addColorStop(0.55, 'rgba(56,189,248,0.11)')
            g.addColorStop(1, 'rgba(14,116,184,0)')
            ctx.fillStyle = g
            ctx.beginPath()
            ctx.arc(x, y, r, 0, Math.PI * 2)
            ctx.fill()
        }
        ctx.strokeStyle = 'rgba(186,242,255,0.16)'
        ctx.lineWidth = 8
        for (let i = 0; i < 12; i++) {
            const cx = ((i * 213 + t * 18) % 1500) - 110
            const cy = ((i * 157 + Math.sin(t * 0.7 + i) * 34) % 860) - 70
            const rx = 80 + (i % 4) * 36 + Math.sin(t * 1.3 + i) * 14
            const ry = 50 + (i % 3) * 26 + Math.cos(t * 1.1 + i) * 12
            ctx.beginPath()
            ctx.ellipse(cx, cy, rx, ry, Math.sin(t * 0.4 + i) * 0.45, 0, Math.PI * 2)
            ctx.stroke()
        }
        ctx.restore()
    }

    function drawMacDots(ctx, x, y) {
        const cols = ['#ff5f56', '#ffbd2e', '#27c93f']
        cols.forEach((col, i) => {
            ctx.fillStyle = col
            ctx.beginPath()
            ctx.arc(x + i * 20, y, 6, 0, Math.PI * 2)
            ctx.fill()
        })
    }

    function drawNotesWindow(ctx, sc, t) {
        const wx = 115
        const wy = 72
        const ww = 1050
        const wh = 576
        ctx.save()
        ctx.shadowColor = 'rgba(0,0,0,0.62)'
        ctx.shadowBlur = 46
        ctx.shadowOffsetY = 26
        roundRectPath(ctx, wx, wy, ww, wh, 16)
        ctx.fillStyle = 'rgba(24,26,30,0.92)'
        ctx.fill()
        ctx.restore()

        ctx.save()
        roundRectPath(ctx, wx, wy, ww, wh, 16)
        ctx.clip()

        ctx.fillStyle = 'rgba(34,36,42,0.92)'
        ctx.fillRect(wx, wy, ww, 44)
        ctx.strokeStyle = 'rgba(255,255,255,0.08)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(wx, wy + 44)
        ctx.lineTo(wx + ww, wy + 44)
        ctx.stroke()

        drawMacDots(ctx, wx + 24, wy + 22)
        ctx.font = fontSans(500, 14)
        ctx.fillStyle = '#f6c344'
        ctx.fillText('Notes', wx + 92, wy + 27)
        ctx.fillStyle = 'rgba(255,255,255,0.45)'
        ctx.fillText('>  Late Night Draft', wx + 140, wy + 27)
        ctx.fillText('Aa', wx + ww - 84, wy + 27)

        const cursorOn = Math.floor(t * 2.2) % 2 === 0
        let curY = wy + 132
        const showLines = sc.lines.slice(0, 3)

        showLines.forEach((line, idx) => {
            if (t < line.time) return
            const p = norm(t, line.time, Math.max(line.time + 0.6, line.end - 0.15))
            const words = line.text.split(/\s+/).filter(Boolean)
            const typedText = typeSlice(line.text, p)
            const isLastActive = idx === showLines.length - 1 || t < showLines[idx + 1].time

            if (idx === 0 && words.length >= 3) {
                const hiIdx = Math.max(1, words.length - 2)
                const head = words.slice(0, hiIdx).join(' ')
                const impact = words[hiIdx].toUpperCase()
                const tail = words.slice(hiIdx + 1).join(' ')

                const pHead = norm(p, 0, 0.45)
                const pImp = norm(p, 0.42, 0.72)
                const pTail = norm(p, 0.68, 1.0)

                ctx.font = fontSans(700, 54)
                ctx.fillStyle = '#f4f5f7'
                const headShown = typeSlice(head, pHead)
                ctx.fillText(headShown, wx + 72, curY)
                curY += 80

                let xPos = wx + 72
                if (pImp > 0.01) {
                    const scPop = lerp(0.78, 1, easeOutBack(pImp))
                    ctx.save()
                    ctx.font = fontSans(800, 70)
                    const impW = ctx.measureText(impact).width
                    ctx.translate(xPos + impW * 0.5, curY - 22)
                    ctx.scale(scPop, scPop)
                    ctx.shadowColor = 'rgba(255,107,87,0.6)'
                    ctx.shadowBlur = 24
                    ctx.fillStyle = '#ff6b57'
                    ctx.fillText(impact, -impW * 0.5, 22)
                    xPos += impW + 22
                    ctx.restore()
                }
                if (pTail > 0.01) {
                    ctx.save()
                    ctx.font = fontSans(700, 54)
                    ctx.shadowColor = 'rgba(96,165,250,0.55)'
                    ctx.shadowBlur = 20
                    ctx.fillStyle = `rgba(96,165,250,${easeOut(pTail).toFixed(3)})`
                    const tailShown = typeSlice(tail, pTail)
                    ctx.fillText(tailShown, xPos, curY)
                    xPos += ctx.measureText(tailShown).width
                    ctx.restore()
                }
                if (isLastActive && cursorOn) {
                    ctx.fillStyle = '#fbbf24'
                    ctx.fillRect(xPos + 8, curY - 46, 3.5, 52)
                }
                curY += 76
            } else {
                ctx.font = fontSans(500, 44)
                ctx.fillStyle = 'rgba(244,245,247,0.88)'
                const wrapped = wrapWords(ctx, typedText, ww - 144)
                wrapped.slice(0, 2).forEach((wl, wi) => {
                    ctx.fillText(wl, wx + 72, curY)
                    if (isLastActive && wi === Math.min(wrapped.length, 2) - 1 && cursorOn) {
                        const tw = ctx.measureText(wl).width
                        ctx.fillStyle = '#fbbf24'
                        ctx.fillRect(wx + 72 + tw + 6, curY - 36, 3.5, 42)
                        ctx.fillStyle = 'rgba(244,245,247,0.88)'
                    }
                    curY += 58
                })
            }
        })

        ctx.restore()
        roundRectPath(ctx, wx, wy, ww, wh, 16)
        ctx.strokeStyle = 'rgba(255,255,255,0.14)'
        ctx.lineWidth = 1.2
        ctx.stroke()
    }

    function drawGoogleWindow(ctx, sc, t, xOffset) {
        const wx = 115 + xOffset
        const wy = 64
        const ww = 1050
        const wh = 592

        ctx.save()
        ctx.shadowColor = 'rgba(0,0,0,0.42)'
        ctx.shadowBlur = 46
        ctx.shadowOffsetY = 24
        roundRectPath(ctx, wx, wy, ww, wh, 16)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        ctx.restore()

        ctx.save()
        roundRectPath(ctx, wx, wy, ww, wh, 16)
        ctx.clip()

        ctx.fillStyle = '#f1f3f4'
        ctx.fillRect(wx, wy, ww, 46)
        drawMacDots(ctx, wx + 24, wy + 23)
        roundRectPath(ctx, wx + ww / 2 - 190, wy + 9, 380, 28, 14)
        ctx.fillStyle = '#e8eaed'
        ctx.fill()
        ctx.font = fontSans(500, 13)
        ctx.fillStyle = '#5f6368'
        ctx.textAlign = 'center'
        ctx.fillText('google.com', wx + ww / 2, wy + 28)

        const letters = [
            ['G', '#4285F4'],
            ['o', '#EA4335'],
            ['o', '#FBBC05'],
            ['g', '#4285F4'],
            ['l', '#34A853'],
            ['e', '#EA4335']
        ]
        ctx.font = fontSans(700, 84)
        ctx.textAlign = 'left'
        const totalLogoW = letters.reduce((acc, [ch]) => acc + ctx.measureText(ch).width, 0)
        let lx = wx + (ww - totalLogoW) / 2
        const ly = wy + 206
        letters.forEach(([ch, col]) => {
            ctx.fillStyle = col
            ctx.fillText(ch, lx, ly)
            lx += ctx.measureText(ch).width
        })

        const bx = wx + (ww - 720) / 2
        const by = wy + 238
        const bw = 720
        const bh = 62

        ctx.save()
        ctx.shadowColor = 'rgba(32,33,36,0.16)'
        ctx.shadowBlur = 16
        ctx.shadowOffsetY = 4
        roundRectPath(ctx, bx, by, bw, bh, 31)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
        ctx.restore()
        roundRectPath(ctx, bx, by, bw, bh, 31)
        ctx.strokeStyle = '#dfe1e5'
        ctx.lineWidth = 1.2
        ctx.stroke()

        ctx.strokeStyle = '#9aa0a6'
        ctx.lineWidth = 2.4
        ctx.beginPath()
        ctx.arc(bx + 32, by + 29, 8, 0, Math.PI * 2)
        ctx.moveTo(bx + 38, by + 35)
        ctx.lineTo(bx + 44, by + 41)
        ctx.stroke()

        let topText = ''
        let dropText = ''
        let dropStart = sc.start + (sc.end - sc.start) * 0.52
        if (sc.lines.length >= 2) {
            topText = sc.lines[0].text
            dropText = sc.lines[1].text
            dropStart = sc.lines[1].time
        } else if (sc.lines.length === 1) {
            const parts = splitPhrase(sc.lines[0].text)
            topText = parts[0]
            dropText = parts[1]
        }

        const pTop = norm(t, sc.start + 0.05, Math.max(sc.start + 0.5, dropStart - 0.1))
        const typedTop = typeSlice(topText, pTop)
        ctx.font = fontSans(400, 24)
        ctx.fillStyle = '#202124'
        ctx.fillText(typedTop, bx + 60, by + 39)
        if (t < dropStart && Math.floor(t * 2.6) % 2 === 0) {
            const tw = ctx.measureText(typedTop).width
            ctx.fillStyle = '#4285F4'
            ctx.fillRect(bx + 62 + tw, by + 16, 2.5, 28)
        }

        const dropP = easeOut(norm(t, dropStart - 0.05, dropStart + 0.32))
        if (dropText && dropP > 0.01) {
            const dy = by + bh + 12 + lerp(-12, 0, dropP)
            ctx.save()
            ctx.globalAlpha = dropP
            ctx.shadowColor = 'rgba(32,33,36,0.16)'
            ctx.shadowBlur = 24
            ctx.shadowOffsetY = 10
            roundRectPath(ctx, bx, dy, bw, 60, 20)
            ctx.fillStyle = '#ffffff'
            ctx.fill()
            ctx.restore()

            ctx.save()
            ctx.globalAlpha = dropP
            roundRectPath(ctx, bx, dy, bw, 60, 20)
            ctx.strokeStyle = '#e5e7eb'
            ctx.lineWidth = 1
            ctx.stroke()
            ctx.font = fontSans(700, 25)
            ctx.fillStyle = '#111827'
            const pDrop = norm(t, dropStart, Math.max(dropStart + 0.4, sc.end - 0.25))
            ctx.fillText(typeSlice(dropText, pDrop), bx + 60, dy + 38)
            ctx.restore()
        } else {
            ctx.save()
            ctx.globalAlpha = 1 - dropP
            roundRectPath(ctx, wx + ww / 2 - 154, by + 92, 142, 40, 6)
            ctx.fillStyle = '#f8f9fa'
            ctx.fill()
            roundRectPath(ctx, wx + ww / 2 + 12, by + 92, 152, 40, 6)
            ctx.fill()
            ctx.font = fontSans(500, 14)
            ctx.fillStyle = '#3c4043'
            ctx.textAlign = 'center'
            ctx.fillText('Google Search', wx + ww / 2 - 83, by + 117)
            ctx.fillText("I'm Feeling Lucky", wx + ww / 2 + 88, by + 117)
            ctx.textAlign = 'left'
            ctx.restore()
        }
        // Video 1 signature iOS iMessage notification banner dropping near end of Google scene
        const notifStart = Math.max(sc.start + 0.5, sc.end - 1.15)
        const notifP = easeOutCubic(norm(t, notifStart, notifStart + 0.42))
        if (notifP > 0.01) {
            const nw = 430
            const nh = 58
            const nx = wx + (ww - nw) / 2
            const ny = wy + lerp(-68, 56, notifP)
            ctx.save()
            ctx.globalAlpha = notifP
            ctx.shadowColor = 'rgba(0,0,0,0.34)'
            ctx.shadowBlur = 24
            ctx.shadowOffsetY = 10
            roundRectPath(ctx, nx, ny, nw, nh, 18)
            ctx.fillStyle = 'rgba(30,36,52,0.92)'
            ctx.fill()
            ctx.restore()

            ctx.save()
            ctx.globalAlpha = notifP
            roundRectPath(ctx, nx, ny, nw, nh, 18)
            ctx.strokeStyle = 'rgba(255,255,255,0.16)'
            ctx.lineWidth = 1
            ctx.stroke()
            ctx.fillStyle = '#30d158'
            ctx.beginPath()
            ctx.arc(nx + 28, ny + nh / 2, 13, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = '#ffffff'
            ctx.font = fontSans(700, 12)
            ctx.fillText('Messages', nx + 52, ny + 24)
            ctx.fillStyle = 'rgba(255,255,255,0.82)'
            ctx.font = fontSans(400, 13)
            const previewTxt = (dropText || topText || 'New message').slice(0, 42)
            ctx.fillText(previewTxt, nx + 52, ny + 43)
            ctx.restore()
        }
        ctx.restore()
    }

    function drawSceneWater(ctx, S, sc0, sc1, t, env, alpha, trOut) {
        ctx.save()
        ctx.globalAlpha = alpha
        drawCaustics(ctx, S, t)

        const panStart = sc1 ? sc1.start - 0.55 : sc0.end + 10
        const panEnd = sc1 ? sc1.start + 0.35 : sc0.end + 11
        const pan = sc1 ? smoother(norm(t, panStart, panEnd)) : 0
        const worldX = lerp(0, -1340, pan)

        const drift = camDrift(t, 0.7)
        const panArc = Math.sin(pan * Math.PI)

        const p0 = smoother(norm(t, Math.min(0, sc0.start), sc0.end))
        const notesCam = {
            tx: lerp(38, -8, p0),
            ty: lerp(22, -6, p0),
            scale: lerp(0.95, 1.05, p0),
            rot: lerp(-0.042, 0.012, p0),
            skewX: lerp(-0.012, 0.005, p0),
            skewY: lerp(-0.020, 0.009, p0)
        }

        const p1 = sc1 ? smoother(norm(t, sc1.start - 0.15, sc1.end)) : 0
        const googleCam = {
            tx: lerp(-12, 4, p1),
            ty: lerp(10, -24, p1),
            scale: lerp(0.90, 1.18, p1),
            rot: lerp(0.026, -0.012, p1),
            skewX: lerp(0.009, -0.005, p1),
            skewY: lerp(0.016, -0.008, p1)
        }

        const baseCam = {
            tx: lerp(notesCam.tx, googleCam.tx, pan) + drift.x,
            ty: lerp(notesCam.ty, googleCam.ty, pan) + drift.y,
            scale: lerp(notesCam.scale, googleCam.scale, pan) - panArc * 0.075,
            rot: lerp(notesCam.rot, googleCam.rot, pan) + drift.rot - panArc * 0.025,
            skewX: lerp(notesCam.skewX, googleCam.skewX, pan) - panArc * 0.032,
            skewY: lerp(notesCam.skewY, googleCam.skewY, pan) + panArc * 0.018
        }

        applyCamera(ctx, addCam(baseCam, trOut))
        ctx.translate(worldX, 0)

        if (pan < 0.995) drawNotesWindow(ctx, sc0, t)
        if (sc1 && pan > 0.005) drawGoogleWindow(ctx, sc1, t, 1340)
        ctx.restore()
    }

    function drawSceneIMessage(ctx, sc, t, env, alpha, tr) {
        ctx.save()
        ctx.globalAlpha = alpha
        const bg = ctx.createRadialGradient(W * 0.65, H * 0.4, 20, W * 0.5, H * 0.5, W * 0.75)
        bg.addColorStop(0, '#0f1930')
        bg.addColorStop(0.6, '#05070c')
        bg.addColorStop(1, '#020306')
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, W, H)

        const p = smoother(norm(t, sc.start, sc.end))
        const drift = camDrift(t, 0.65)
        const focusRight = sc.lines.length >= 2
            ? smoother(norm(t, sc.lines[1].time - 0.15, sc.lines[1].time + 0.75))
            : smoother(norm(p, 0.3, 0.75))

        applyCamera(ctx, addCam({
            tx: lerp(28, -24, focusRight) + drift.x,
            ty: lerp(16, -12, p) + drift.y,
            scale: lerp(0.96, 1.07, p),
            rot: lerp(-0.036, 0.014, p) + drift.rot,
            skewX: lerp(-0.012, 0.006, p),
            skewY: lerp(-0.018, 0.010, p)
        }, tr))

        ctx.font = fontSans(500, 16)
        ctx.fillStyle = 'rgba(255,255,255,0.42)'
        ctx.textAlign = 'center'
        ctx.fillText('Today 18:25', W / 2, 92)
        ctx.textAlign = 'left'

        const bubbles = []
        if (sc.lines.length >= 2) {
            bubbles.push({ side: 'left', text: sc.lines[0].text, t0: sc.lines[0].time })
            sc.lines.slice(1, 3).forEach(l => bubbles.push({ side: 'right', text: l.text, t0: l.time }))
        } else if (sc.lines.length === 1) {
            const parts = splitPhrase(sc.lines[0].text)
            bubbles.push({ side: 'left', text: parts[0], t0: sc.lines[0].time })
            if (parts[1]) {
                bubbles.push({
                    side: 'right',
                    text: parts[1],
                    t0: lerp(sc.lines[0].time, sc.lines[0].end, 0.48)
                })
            }
        }

        let by = 228
        ctx.font = fontSans(500, 34)
        bubbles.forEach((b, idx) => {
            const bp = easeOutBack(norm(t, b.t0, b.t0 + 0.42))
            const bop = clamp(norm(t, b.t0, b.t0 + 0.25))
            if (bop <= 0.01) return
            const linesW = wrapWords(ctx, b.text, 760)
            const textW = Math.max(...linesW.map(lw => ctx.measureText(lw).width))
            const bw = textW + 64
            const bh = linesW.length * 44 + 34
            const bx = b.side === 'left' ? 120 : W - 120 - bw

            ctx.save()
            ctx.globalAlpha = alpha * bop
            ctx.translate(bx + bw / 2, by + bh / 2 + lerp(22, 0, bp))
            const bsc = lerp(0.9, 1, bp)
            ctx.scale(bsc, bsc)
            ctx.translate(-(bx + bw / 2), -(by + bh / 2))

            if (b.side === 'right') {
                ctx.shadowColor = 'rgba(10,132,255,0.52)'
                ctx.shadowBlur = 34
                const grad = ctx.createLinearGradient(bx, by, bx + bw, by + bh)
                grad.addColorStop(0, '#1b91ff')
                grad.addColorStop(1, '#0a7aff')
                ctx.fillStyle = grad
            } else {
                ctx.shadowColor = 'rgba(0,0,0,0.45)'
                ctx.shadowBlur = 24
                ctx.fillStyle = '#26262a'
            }
            roundRectPath(ctx, bx, by, bw, bh, 28)
            ctx.fill()
            ctx.shadowBlur = 0

            ctx.fillStyle = '#ffffff'
            linesW.forEach((lw, li) => {
                ctx.fillText(lw, bx + 32, by + 48 + li * 44)
            })
            if (idx === bubbles.length - 1 && b.side === 'right') {
                const delOp = easeOut(norm(t, b.t0 + 0.45, b.t0 + 0.85))
                ctx.fillStyle = `rgba(255,255,255,${(0.45 * delOp).toFixed(3)})`
                ctx.font = fontSans(500, 15)
                ctx.textAlign = 'right'
                ctx.fillText('Delivered', bx + bw - 8, by + bh + 24)
                ctx.textAlign = 'left'
                ctx.font = fontSans(500, 34)
            }
            ctx.restore()
            by += bh + 28
        })

        roundRectPath(ctx, 120, H - 96, W - 240, 52, 26)
        ctx.fillStyle = 'rgba(255,255,255,0.03)'
        ctx.fill()
        ctx.strokeStyle = 'rgba(255,255,255,0.16)'
        ctx.lineWidth = 1.5
        ctx.stroke()
        ctx.font = fontSans(400, 17)
        ctx.fillStyle = 'rgba(255,255,255,0.35)'
        ctx.fillText('iMessage', 148, H - 64)
        ctx.restore()
    }

    function drawSceneApple(ctx, S, sc, t, env, alpha, tr) {
        ctx.save()
        ctx.globalAlpha = alpha

        const base = ctx.createLinearGradient(0, 0, W, H)
        base.addColorStop(0, '#2a0d16')
        base.addColorStop(0.55, '#1c0b1f')
        base.addColorStop(1, '#120918')
        ctx.fillStyle = base
        ctx.fillRect(0, 0, W, H)

        const p = norm(t, sc.start, sc.end)
        const drift = camDrift(t, 0.85)
        const orbs = [
            [W * (0.24 + Math.sin(t * 0.45) * 0.05), H * (0.25 + Math.cos(t * 0.4) * 0.04), 440 + env.bass * 52, 'rgba(162,42,48,0.68)'],
            [W * (0.78 + Math.cos(t * 0.38) * 0.05), H * (0.70 + Math.sin(t * 0.5) * 0.04), 480 + env.rms * 46, 'rgba(106,36,98,0.62)'],
            [W * 0.6, H * 0.2, 370, 'rgba(140,52,42,0.44)']
        ]
        orbs.forEach(([ox, oy, orad, ocol]) => {
            const g = ctx.createRadialGradient(ox, oy, 10, ox, oy, orad)
            g.addColorStop(0, ocol)
            g.addColorStop(1, 'rgba(0,0,0,0)')
            ctx.fillStyle = g
            ctx.fillRect(0, 0, W, H)
        })

        // Video 1 signature: calm Apple Music lyrics, then smooth diagonal 3D tilt sweep into Notebook
        const endSweep = smoother(norm(p, 0.70, 1.0))
        applyCamera(ctx, addCam({
            tx: lerp(8, -36, endSweep) + drift.x * 0.7,
            ty: lerp(4, -14, endSweep) + drift.y * 0.7,
            scale: lerp(0.99, 1.09, smoother(p)),
            rot: lerp(-0.010, -0.115, endSweep) + drift.rot * 0.6,
            skewX: lerp(-0.004, -0.032, endSweep),
            skewY: lerp(-0.006, -0.028, endSweep)
        }, tr))

        ctx.save()
        roundRectPath(ctx, 104, 60, 68, 68, 12)
        ctx.clip()
        ctx.drawImage(S.artwork, 104, 60, 68, 68)
        ctx.restore()
        roundRectPath(ctx, 104, 60, 68, 68, 12)
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'
        ctx.lineWidth = 1.2
        ctx.stroke()

        ctx.font = fontSans(700, 22)
        ctx.fillStyle = '#ffffff'
        ctx.fillText(S.track.slice(0, 38), 190, 89)
        ctx.font = fontSans(500, 16)
        ctx.fillStyle = 'rgba(255,255,255,0.62)'
        ctx.fillText((S.artist || 'Synced Lyrics').slice(0, 42), 190, 114)

        for (let i = 0; i < 4; i++) {
            const h = 6 + Math.abs(Math.sin(t * (7 + i * 2.1) + i * 1.3)) * (14 + env.bass * 10)
            roundRectPath(ctx, W - 130 + i * 8, 102 - h, 4, h, 2)
            ctx.fillStyle = 'rgba(255,255,255,0.85)'
            ctx.fill()
        }

        let activeIdx = 0
        let smoothIdx = 0
        sc.lines.forEach((l, i) => {
            if (t >= l.time - 0.1) activeIdx = i
            if (i > 0) {
                smoothIdx += easeOutQuint(norm(t, l.time - 0.18, l.time + 0.34))
            }
        })
        const scrollY = 256 - smoothIdx * 98
        ctx.save()
        ctx.beginPath()
        ctx.rect(80, 155, W - 160, H - 180)
        ctx.clip()

        sc.lines.forEach((line, i) => {
            const yBase = scrollY + i * 96
            const isActive = i === activeIdx
            ctx.font = fontSans(800, isActive ? 46 : 38)
            const words = line.text.split(/\s+/).filter(Boolean)
            const span = Math.max(0.4, line.end - line.time)
            let xCur = 104
            words.forEach((w, wi) => {
                const wt = line.time + (wi / Math.max(1, words.length)) * span * 0.85
                const wp = isActive ? easeOut(norm(t, wt - 0.05, wt + 0.25)) : i < activeIdx ? 0.32 : 0.24
                const a = isActive ? lerp(0.28, 1, wp) : wp
                ctx.save()
                if (isActive && wp > 0.25) {
                    ctx.shadowColor = `rgba(255,255,255,${(wp * 0.45).toFixed(2)})`
                    ctx.shadowBlur = 18
                }
                ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`
                const drawW = `${w} `
                ctx.fillText(drawW, xCur, yBase)
                xCur += ctx.measureText(drawW).width
                ctx.restore()
            })
        })
        ctx.restore()
        ctx.restore()
    }

    function drawSceneNotebook(ctx, sc, t, env, alpha, tr) {
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.fillStyle = '#f8f3e8'
        ctx.fillRect(0, 0, W, H)

        const p = norm(t, sc.start, sc.end)
        const drift = camDrift(t, 0.85)
        const nbSecond = sc.lines.length >= 2 ? sc.lines[1] : null
        const swing2 = nbSecond
            ? smoother(norm(t, nbSecond.time - 0.3, nbSecond.time + 0.65))
            : smoother(norm(p, 0.32, 0.74))

        applyCamera(ctx, addCam({
            tx: lerp(18, -22, swing2) + drift.x * 0.7,
            ty: lerp(10, -14, smoother(p)) + drift.y * 0.7,
            scale: lerp(1.02, 1.14, smoother(p)),
            rot: lerp(-0.028, -0.105, swing2) + drift.rot * 0.6,
            skewX: lerp(-0.008, -0.024, swing2),
            skewY: lerp(-0.010, -0.020, swing2)
        }, tr))

        // Subtle open-book center fold shadow like Video 1
        const foldGrad = ctx.createLinearGradient(W * 0.44, 0, W * 0.56, 0)
        foldGrad.addColorStop(0, 'rgba(120,105,85,0)')
        foldGrad.addColorStop(0.47, 'rgba(110,95,75,0.09)')
        foldGrad.addColorStop(0.5, 'rgba(85,72,56,0.16)')
        foldGrad.addColorStop(0.53, 'rgba(110,95,75,0.08)')
        foldGrad.addColorStop(1, 'rgba(120,105,85,0)')
        ctx.fillStyle = foldGrad
        ctx.fillRect(W * 0.42, -160, W * 0.16, H + 320)

        ctx.strokeStyle = 'rgba(185,175,160,0.32)'
        ctx.lineWidth = 1.2
        for (let y = -120; y < H + 160; y += 42) {
            ctx.beginPath()
            ctx.moveTo(-220, y)
            ctx.lineTo(W + 220, y)
            ctx.stroke()
        }
        ctx.strokeStyle = 'rgba(220,120,120,0.36)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(105, -160)
        ctx.lineTo(105, H + 160)
        ctx.stroke()

        ctx.font = fontSerif(400, 17, true)
        ctx.fillStyle = '#9e9384'
        ctx.fillText('entry 04 - late night', 136, 86)

        ctx.save()
        ctx.translate(W - 150, 82)
        ctx.rotate(0.28)
        ctx.fillStyle = 'rgba(242,162,160,0.45)'
        ctx.fillRect(-72, -15, 144, 30)
        ctx.restore()

        const firstLine = sc.lines[0]
        const secondLine = sc.lines.length >= 2 ? sc.lines[1] : null
        const p1 = easeOut(norm(t, firstLine.time, firstLine.time + 0.7))
        const lift = secondLine ? easeInOut(norm(t, secondLine.time - 0.15, secondLine.time + 0.4)) : 0

        ctx.save()
        ctx.globalAlpha = alpha * p1 * lerp(1, 0.34, lift)
        ctx.font = fontSerif(700, 62, true)
        ctx.fillStyle = '#8f1323'
        ctx.textAlign = 'center'
        const y1 = H / 2 - 12 + lerp(26, 0, p1) - lift * 62
        ctx.fillText(firstLine.text.slice(0, 42), W / 2, y1)
        ctx.restore()

        const uStart = secondLine ? secondLine.time + 0.55 : firstLine.time + (firstLine.end - firstLine.time) * 0.45
        if (secondLine) {
            const p2 = easeOut(norm(t, secondLine.time, secondLine.time + 0.7))
            ctx.save()
            ctx.globalAlpha = alpha * p2
            ctx.font = fontSerif(400, 54, false)
            ctx.fillStyle = '#201c1a'
            ctx.textAlign = 'center'
            ctx.fillText(secondLine.text.slice(0, 46), W / 2, H / 2 + 44 + lerp(28, 0, p2))
            ctx.restore()
        }

        const uP = easeOut(norm(t, uStart, uStart + 0.75))
        if (uP > 0.01) {
            ctx.save()
            ctx.strokeStyle = '#9f1d2e'
            ctx.lineWidth = 4.5
            ctx.lineCap = 'round'
            ctx.beginPath()
            const x0 = W / 2 - 260
            const x1 = lerp(x0, W / 2 + 260, uP)
            ctx.moveTo(x0, H / 2 + 66)
            ctx.quadraticCurveTo(W / 2, H / 2 + 54, x1, H / 2 + 64)
            ctx.stroke()
            ctx.restore()
        }

        const vP = easeOut(norm(t, uStart + 0.25, uStart + 1.25))
        if (vP > 0.01) {
            ctx.save()
            ctx.strokeStyle = '#4d7c4f'
            ctx.lineWidth = 3.2
            ctx.lineCap = 'round'
            const drawVine = (sx, dir) => {
                ctx.beginPath()
                ctx.moveTo(sx, H / 2 + 210)
                ctx.quadraticCurveTo(sx + dir * 24 * vP, H / 2 + 100, sx + dir * 56 * vP, lerp(H / 2 + 210, H / 2 - 12, vP))
                ctx.stroke()
                if (vP > 0.45) {
                    const lOp = easeOut(norm(vP, 0.45, 1))
                    ctx.fillStyle = `rgba(122,181,106,${lOp.toFixed(3)})`
                    for (let k = 0; k < 3; k++) {
                        const lx = sx + dir * (12 + k * 18) * vP
                        const ly = H / 2 + 135 - k * 56
                        ctx.beginPath()
                        ctx.ellipse(lx, ly, 12, 6, dir * (k % 2 ? 0.5 : -0.5), 0, Math.PI * 2)
                        ctx.fill()
                    }
                }
            }
            drawVine(W / 2 - 285, 1)
            drawVine(W / 2 + 285, -1)
            ctx.restore()
        }

        ctx.textAlign = 'left'
        ctx.restore()
    }

    function drawSceneYouTube(ctx, S, sc, t, env, alpha, tr) {
        ctx.save()
        ctx.globalAlpha = alpha
        const bg = ctx.createRadialGradient(W * 0.5, H * 0.3, 40, W * 0.5, H * 0.5, W * 0.72)
        bg.addColorStop(0, '#162238')
        bg.addColorStop(0.7, '#090d16')
        bg.addColorStop(1, '#04060a')
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, W, H)

        const p = norm(t, sc.start, sc.end)
        const sp = smoother(p)
        const drift = camDrift(t, 0.65)
        applyCamera(ctx, addCam({
            tx: lerp(22, -10, sp) + drift.x,
            ty: lerp(14, -22, sp) + drift.y,
            scale: lerp(0.94, 1.18, sp),
            rot: lerp(-0.115, 0.032, smoother(norm(p, 0, 0.92))) + drift.rot,
            skewX: lerp(-0.026, 0.008, sp),
            skewY: lerp(-0.032, 0.012, sp)
        }, tr))

        const wx = 115
        const wy = 46
        const ww = 1050
        const wh = 628

        ctx.save()
        ctx.shadowColor = 'rgba(0,0,0,0.75)'
        ctx.shadowBlur = 46
        ctx.shadowOffsetY = 26
        roundRectPath(ctx, wx, wy, ww, wh, 16)
        ctx.fillStyle = '#0f0f0f'
        ctx.fill()
        ctx.restore()

        ctx.save()
        roundRectPath(ctx, wx, wy, ww, wh, 16)
        ctx.clip()

        ctx.fillStyle = '#181818'
        ctx.fillRect(wx, wy, ww, 36)
        drawMacDots(ctx, wx + 22, wy + 18)

        roundRectPath(ctx, wx + 24, wy + 52, 30, 21, 6)
        ctx.fillStyle = '#ff0000'
        ctx.fill()
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.moveTo(wx + 35, wy + 57)
        ctx.lineTo(wx + 45, wy + 62.5)
        ctx.lineTo(wx + 35, wy + 68)
        ctx.closePath()
        ctx.fill()
        ctx.font = fontSans(800, 20)
        ctx.fillText('YouTube', wx + 62, wy + 70)

        roundRectPath(ctx, wx + 260, wy + 44, 530, 38, 19)
        ctx.fillStyle = '#121212'
        ctx.fill()
        ctx.strokeStyle = '#303030'
        ctx.lineWidth = 1.2
        ctx.stroke()

        const combined = sc.lines.map(l => l.text).join(' ')
        ctx.font = fontSans(400, 15)
        ctx.fillStyle = '#f1f1f1'
        ctx.fillText(typeSlice(combined, norm(p, 0, 0.65)).slice(0, 48), wx + 280, wy + 68)

        const px = wx + 20
        const py = wy + 98
        const pw = ww - 40
        const ph = wh - 156

        ctx.save()
        roundRectPath(ctx, px, py, pw, ph, 10)
        ctx.clip()
        const imgScale = lerp(1.02, 1.12, p)
        const iw = pw * imgScale
        const ih = ph * imgScale
        ctx.drawImage(S.artwork, px - (iw - pw) / 2, py - (ih - ph) / 2, iw, ih)

        const vig = ctx.createLinearGradient(0, py, 0, py + ph)
        vig.addColorStop(0, 'rgba(0,0,0,0.32)')
        vig.addColorStop(0.5, 'rgba(0,0,0,0.22)')
        vig.addColorStop(1, 'rgba(0,0,0,0.74)')
        ctx.fillStyle = vig
        ctx.fillRect(px, py, pw, ph)

        const [lTop, lBot] = sc.lines.length >= 2 ? [sc.lines[0].text, sc.lines[1].text] : splitPhrase(sc.lines[0].text)
        const pTop = easeOut(norm(p, 0.14, 0.38))
        const pBot = easeOutBack(norm(p, 0.45, 0.72))

        ctx.textAlign = 'center'
        if (pTop > 0.01) {
            ctx.save()
            ctx.globalAlpha = alpha * pTop
            ctx.font = fontSerif(700, 50, true)
            ctx.shadowColor = 'rgba(0,0,0,0.85)'
            ctx.shadowBlur = 22
            ctx.fillStyle = '#ffffff'
            ctx.fillText(lTop.slice(0, 38), px + pw / 2, py + ph / 2 - 12 + lerp(18, 0, pTop))
            ctx.restore()
        }
        if (lBot && pBot > 0.01) {
            ctx.save()
            ctx.globalAlpha = alpha * clamp(norm(p, 0.45, 0.6))
            ctx.font = fontSerif(700, 56, true)
            ctx.shadowColor = 'rgba(251,191,36,0.48)'
            ctx.shadowBlur = 24
            ctx.fillStyle = '#fde68a'
            ctx.fillText(lBot.slice(0, 34), px + pw / 2, py + ph / 2 + 54 + lerp(20, 0, pBot))
            ctx.restore()
        }
        ctx.textAlign = 'left'

        const progW = (pw - 32) * lerp(0.52, 0.68, p)
        ctx.fillStyle = 'rgba(255,255,255,0.28)'
        ctx.fillRect(px + 16, py + ph - 38, pw - 32, 4)
        ctx.fillStyle = '#ff0000'
        ctx.fillRect(px + 16, py + ph - 38, progW, 4)
        ctx.beginPath()
        ctx.arc(px + 16 + progW, py + ph - 36, 6, 0, Math.PI * 2)
        ctx.fill()

        ctx.font = fontSans(500, 13)
        ctx.fillStyle = 'rgba(255,255,255,0.88)'
        ctx.fillText(`${fmtClock(S.startOffset + t)} / ${fmtClock(S.startOffset + S.dur)}`, px + 24, py + ph - 14)
        ctx.restore()

        ctx.font = fontSans(700, 16)
        ctx.fillStyle = '#f1f1f1'
        ctx.fillText(`${S.artist ? `${S.artist} - ` : ''}${S.track} (Official Lyrics)`.slice(0, 62), wx + 22, wy + wh - 20)
        ctx.restore()

        roundRectPath(ctx, wx, wy, ww, wh, 16)
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'
        ctx.lineWidth = 1
        ctx.stroke()
        ctx.restore()
    }

    function drawSceneFinale(ctx, S, sc, t, env, alpha, tr) {
        ctx.save()
        ctx.globalAlpha = alpha
        const p = norm(t, sc.start, sc.end)
        const sp = smoother(p)
        const drift = camDrift(t, 0.8)
        applyCamera(ctx, addCam({
            tx: drift.x,
            ty: lerp(10, -12, sp) + drift.y,
            scale: lerp(0.96, 1.10, sp),
            rot: lerp(-0.016, 0.014, sp) + drift.rot,
            skewX: 0,
            skewY: 0
        }, tr))

        let blueMix = 0
        if (p >= 0.36 && p <= 0.72) {
            blueMix = p < 0.44 ? norm(p, 0.36, 0.44) : p > 0.64 ? 1 - norm(p, 0.64, 0.72) : 1
        }

        const rBg = ctx.createRadialGradient(W / 2, H * 0.48, 20, W / 2, H * 0.5, W * 0.68)
        rBg.addColorStop(0, '#5e1818')
        rBg.addColorStop(0.45, '#2a0a0c')
        rBg.addColorStop(1, '#080203')
        ctx.fillStyle = rBg
        ctx.fillRect(-400, -400, W + 800, H + 800)

        if (blueMix > 0.01) {
            ctx.save()
            ctx.globalAlpha = alpha * blueMix
            const bBg = ctx.createRadialGradient(W / 2, H * 0.48, 20, W / 2, H * 0.5, W * 0.68)
            bBg.addColorStop(0, '#152849')
            bBg.addColorStop(0.5, '#091224')
            bBg.addColorStop(1, '#03060d')
            ctx.fillStyle = bBg
            ctx.fillRect(-400, -400, W + 800, H + 800)
            ctx.restore()
        }

        for (const pk of S.bokeh) {
            const x = (((pk.x + pk.vx * (t - sc.start)) % W) + W) % W
            const y = (((pk.y - pk.vy * (t - sc.start)) % H) + H) % H
            const tw = 0.55 + 0.45 * Math.sin(t * 2.8 + pk.phase)
            const a = pk.alpha * tw * alpha
            const r = Math.round(lerp(255, 180, blueMix))
            const g = Math.round(lerp(220, 215, blueMix))
            const b = Math.round(lerp(150, 255, blueMix))
            const rad = pk.size * (2.2 + env.bass * 0.4)
            const grad = ctx.createRadialGradient(x, y, 0, x, y, rad)
            grad.addColorStop(0, `rgba(${r},${g},${b},${a.toFixed(3)})`)
            grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
            ctx.fillStyle = grad
            ctx.beginPath()
            ctx.arc(x, y, rad, 0, Math.PI * 2)
            ctx.fill()
        }

        const lA = sc.lines[0] ? sc.lines[0].text : S.track
        const lB = sc.lines.length >= 2 ? sc.lines[1].text : lA
        const lC = sc.lines.length >= 3 ? sc.lines[sc.lines.length - 1].text : lB

        ctx.textAlign = 'center'

        if (p < 0.44) {
            const opA = p > 0.34 ? 1 - norm(p, 0.34, 0.44) : 1
            const [wTop, wRest] = splitPhrase(lA)
            const sw = norm(p, 0.1, 0.38)
            ctx.save()
            ctx.globalAlpha = alpha * opA
            if (sw > 0 && sw < 1) {
                ctx.strokeStyle = `rgba(255,220,195,${((1 - sw) * 0.65).toFixed(3)})`
                ctx.lineWidth = 2.2
                ctx.beginPath()
                ctx.arc(W / 2, H / 2, lerp(80, 440, easeOut(sw)), 0, Math.PI * 2)
                ctx.stroke()
            }
            ctx.font = fontSerif(400, 52, true)
            ctx.fillStyle = '#f8fafc'
            ctx.fillText(wTop.slice(0, 32), W / 2, H / 2 - 48)

            const scCap = lerp(0.86, 1.04, smoother(norm(p, 0.06, 0.26)))
            ctx.save()
            ctx.translate(W / 2, H / 2 + 24)
            ctx.scale(scCap, scCap)
            ctx.font = fontSerif(700, 64, false)
            ctx.shadowColor = 'rgba(255,210,170,0.52)'
            ctx.shadowBlur = 28
            ctx.fillStyle = '#fcd34d'
            ctx.fillText((wRest || wTop).toUpperCase().slice(0, 26), 0, 20)
            ctx.restore()
            ctx.restore()
        }

        if (p >= 0.36 && p <= 0.74) {
            const opB = p < 0.44 ? norm(p, 0.36, 0.44) : p > 0.66 ? 1 - norm(p, 0.66, 0.74) : 1
            ctx.save()
            ctx.globalAlpha = alpha * opB
            const lineLen = lerp(0, 225, easeOut(norm(p, 0.36, 0.52)))
            ctx.strokeStyle = 'rgba(220,235,255,0.48)'
            ctx.lineWidth = 1.6
            ctx.beginPath()
            ctx.moveTo(W / 2, 0)
            ctx.lineTo(W / 2, lineLen)
            ctx.stroke()

            ctx.strokeStyle = 'rgba(180,210,255,0.22)'
            ctx.beginPath()
            ctx.arc(W / 2, H / 2 + 12, 145, 0, Math.PI * 2)
            ctx.stroke()
            ctx.strokeStyle = 'rgba(180,210,255,0.12)'
            ctx.beginPath()
            ctx.arc(W / 2, H / 2 + 12, 215, 0, Math.PI * 2)
            ctx.stroke()

            const [bTop, bBot] = splitPhrase(lB)
            ctx.font = fontSans(600, 19)
            ctx.fillStyle = 'rgba(210,228,255,0.75)'
            ctx.fillText(bTop.toUpperCase().slice(0, 32), W / 2, H / 2 - 22)
            ctx.font = fontSerif(700, 68, true)
            ctx.fillStyle = '#ffffff'
            ctx.fillText((bBot || bTop).slice(0, 28), W / 2, H / 2 + 52)
            ctx.restore()
        }

        if (p >= 0.66) {
            const opC = norm(p, 0.66, 0.75)
            ctx.save()
            ctx.globalAlpha = alpha * opC

            ctx.save()
            ctx.translate(W / 2, H / 2 - 14)
            ctx.rotate(lerp(-0.075, -0.035, norm(p, 0.66, 1)))
            roundRectPath(ctx, -280, -56, 560, 112, 20)
            ctx.fillStyle = 'rgba(255,255,255,0.09)'
            ctx.fill()
            ctx.strokeStyle = 'rgba(255,255,255,0.16)'
            ctx.lineWidth = 1.2
            ctx.stroke()

            ctx.save()
            roundRectPath(ctx, -258, -36, 72, 72, 12)
            ctx.clip()
            ctx.drawImage(S.artwork, -258, -36, 72, 72)
            ctx.restore()

            ctx.textAlign = 'left'
            ctx.font = fontSans(600, 13)
            ctx.fillStyle = 'rgba(255,255,255,0.48)'
            ctx.fillText(`NOW PLAYING  -  ${(S.artist || 'MUSIC').toUpperCase().slice(0, 24)}`, -168, -8)
            ctx.font = fontSans(600, 18)
            ctx.fillStyle = 'rgba(255,255,255,0.78)'
            ctx.fillText(S.track.slice(0, 32), -168, 20)
            ctx.restore()

            const [cTop, cBot] = splitPhrase(lC)
            ctx.textAlign = 'center'
            ctx.font = fontSerif(400, 44, true)
            ctx.fillStyle = 'rgba(255,255,255,0.92)'
            ctx.fillText(cTop.slice(0, 34), W / 2, H / 2 - 8)

            ctx.font = fontSerif(700, 68, true)
            ctx.shadowColor = 'rgba(253,164,175,0.55)'
            ctx.shadowBlur = 28
            ctx.fillStyle = '#fda4af'
            ctx.fillText((cBot || cTop).slice(0, 28), W / 2, H / 2 + 64)
            ctx.shadowBlur = 0

            const subOp = easeOut(norm(p, 0.78, 0.9))
            ctx.font = fontSans(600, 14)
            ctx.fillStyle = `rgba(255,255,255,${(0.52 * subOp).toFixed(3)})`
            ctx.fillText(`${S.track.toUpperCase()}  -  ${(S.artist || 'LYRICS').toUpperCase()}`.slice(0, 56), W / 2, H / 2 + 114)
            ctx.restore()
        }

        ctx.textAlign = 'left'
        ctx.restore()
    }

    function renderFrameBuffer(S, f, fps) {
        const t = f / fps
        const env = envAt(S.audioEnv, f, fps)
        const ctx = S.canvas.getContext('2d')
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.globalCompositeOperation = 'source-over'
        ctx.globalAlpha = 1
        ctx.fillStyle = '#000000'
        ctx.fillRect(0, 0, W, H)

        const XFADE = 0.45
        const sc0 = S.scenes[0]
        const sc1 = S.scenes.length > 1 ? S.scenes[1] : null

        const waterEnd = sc1 ? sc1.end : sc0.end
        if (t <= waterEnd + XFADE) {
            const outP = t > waterEnd - XFADE ? norm(t, waterEnd - XFADE, waterEnd + XFADE) : 0
            const a = outP > 0 ? 1 - smoother(outP) : 1
            const trOut = outP > 0 ? transitionCam(1, 'out', outP) : null
            if (a > 0.006) drawSceneWater(ctx, S, sc0, sc1, t, env, a, trOut)
        }

        for (let i = 2; i < S.scenes.length; i++) {
            const sc = S.scenes[i]
            const isLast = i === S.scenes.length - 1
            if (t < sc.start - XFADE || (!isLast && t > sc.end + XFADE)) continue

            let a = 1
            let tr = { tx: 0, ty: 0, scale: 1, rot: 0, skewX: 0, skewY: 0 }
            if (t < sc.start + XFADE) {
                const inP = norm(t, sc.start - XFADE, sc.start + XFADE)
                a *= smoother(inP)
                tr = addCam(tr, transitionCam(sc.kind, 'in', inP))
            }
            if (!isLast && t > sc.end - XFADE) {
                const outP = norm(t, sc.end - XFADE, sc.end + XFADE)
                a *= 1 - smoother(outP)
                tr = addCam(tr, transitionCam(sc.kind, 'out', outP))
            }
            if (a <= 0.006) continue

            if (sc.kind === 2) drawSceneIMessage(ctx, sc, t, env, a, tr)
            else if (sc.kind === 3) drawSceneApple(ctx, S, sc, t, env, a, tr)
            else if (sc.kind === 4) drawSceneNotebook(ctx, sc, t, env, a, tr)
            else if (sc.kind === 5) drawSceneYouTube(ctx, S, sc, t, env, a, tr)
            else drawSceneFinale(ctx, S, sc, t, env, a, tr)
        }

        const fadeOut = norm(t, S.dur - 0.55, S.dur)
        if (fadeOut > 0.005) {
            ctx.fillStyle = `rgba(0,0,0,${fadeOut.toFixed(3)})`
            ctx.fillRect(0, 0, W, H)
        }

        const imgData = ctx.getImageData(0, 0, W, H).data
        return Buffer.from(imgData.buffer, imgData.byteOffset, imgData.byteLength)
    }

    function probeFfmpeg(ffmpegBin) {
        for (const vf of ['scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', 'format=yuv420p']) {
            const r = spawnSync(
                ffmpegBin,
                ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=64x64:d=0.2:r=10', '-vf', vf, '-c:v', 'libx264', '-preset', 'ultrafast', '-f', 'null', '-'],
                { encoding: 'utf8', timeout: 20000 }
            )
            if (r.status === 0) return vf
        }
        return null
    }

    function startEncoder({ ffmpegBin, out, trimmedAudio, dur, vf, fps }) {
        const fpsScale = fps === 120 ? 1.55 : fps === 60 ? 1.28 : 1.0
        const kbps = clamp(Math.floor(((14.5 * 8192) / dur) * fpsScale) - 180, 1400, 7500)
        const preset = fps >= 60 ? 'superfast' : 'veryfast'
        const crf = fps === 120 ? '22' : '20'

        const args = [
            '-y',
            '-v',
            'error',
            '-f',
            'rawvideo',
            '-pix_fmt',
            'rgba',
            '-s',
            `${W}x${H}`,
            '-r',
            String(fps),
            '-i',
            'pipe:0'
        ]
        if (trimmedAudio) args.push('-i', trimmedAudio)
        args.push('-map', '0:v:0')
        if (trimmedAudio) args.push('-map', '1:a:0')
        args.push(
            '-vf',
            vf,
            '-c:v',
            'libx264',
            '-threads',
            '2',
            '-x264-params',
            'rc-lookahead=15:sync-lookahead=0',
            '-preset',
            preset,
            '-crf',
            crf,
            '-maxrate',
            `${kbps}k`,
            '-bufsize',
            `${kbps * 2}k`,
            '-profile:v',
            'high',
            '-pix_fmt',
            'yuv420p',
            '-r',
            String(fps),
            '-vsync',
            'cfr',
            '-g',
            String(fps * 2)
        )
        if (vf.includes('bt709')) {
            args.push('-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709')
        }
        if (trimmedAudio) {
            args.push('-c:a', 'aac', '-b:a', '192k', '-avoid_negative_ts', 'make_zero', '-shortest')
        }
        args.push('-movflags', '+faststart', out)

        const p = spawn(ffmpegBin, args, { stdio: ['pipe', 'ignore', 'pipe'] })
        let err = ''
        let failed = null
        let closed = false
        let exitSignal = null
        p.stderr.on('data', d => (err = (err + d.toString()).slice(-800)))
        p.stdin.on('error', e => {
            failed = failed || e
        })
        p.on('error', e => {
            failed = failed || e
        })
        const done = new Promise(resolve => {
            p.on('close', (code, signal) => {
                closed = true
                exitSignal = signal || null
                resolve({ code, signal })
            })
        })

        const formatFailure = async fallbackErr => {
            await Promise.race([done, new Promise(r => setTimeout(r, 400))])
            const detail = err.trim().split('\n').slice(-2).join(' ')
            if (exitSignal === 'SIGKILL') {
                return new Error('ffmpeg dihentikan server (kemungkinan RAM penuh di container, coba pakai FPS 30 atau 60).')
            }
            if (detail) return new Error(`ffmpeg error: ${detail}`)
            return fallbackErr || new Error('ffmpeg berhenti lebih awal (EPIPE).')
        }

        return {
            write: buf =>
                new Promise((resolve, reject) => {
                    if (failed || closed) {
                        formatFailure(failed).then(reject)
                        return
                    }
                    const ok = p.stdin.write(buf)
                    if (ok) {
                        resolve()
                        return
                    }
                    const onDrain = () => {
                        cleanup()
                        resolve()
                    }
                    const onErr = e => {
                        cleanup()
                        formatFailure(e).then(reject)
                    }
                    const onClose = () => {
                        cleanup()
                        formatFailure(failed).then(reject)
                    }
                    const cleanup = () => {
                        p.stdin.removeListener('drain', onDrain)
                        p.stdin.removeListener('error', onErr)
                        p.removeListener('close', onClose)
                    }
                    p.stdin.once('drain', onDrain)
                    p.stdin.once('error', onErr)
                    p.once('close', onClose)
                }),
            finish: async () => {
                if (!closed) p.stdin.end()
                const { code, signal } = await done
                if (code !== 0) {
                    if (signal === 'SIGKILL') {
                        throw new Error('ffmpeg dihentikan server (kemungkinan RAM penuh di container, coba pakai FPS 30 atau 60).')
                    }
                    throw new Error(`ffmpeg gagal (${code}) ${err.trim().split('\n').slice(-2).join(' ')}`)
                }
            },
            abort: () => {
                try {
                    p.kill('SIGKILL')
                } catch {}
            }
        }
    }

    async function renderVideo(S, encoder, frames, fps) {
        const limit = Date.now() + 10 * 60 * 1000
        for (let f = 0; f < frames; f++) {
            if (Date.now() > limit) throw new Error('Render terlalu lama, coba durasi lebih pendek atau FPS 30/60.')
            await encoder.write(renderFrameBuffer(S, f, fps))
        }
        await encoder.finish()
    }

    if (!handler.active) handler.active = new Set()
    const active = handler.active

    const chat = m.chat || (m.key ? m.key.remoteJid : '')
    const sender = m.sender || (m.key ? m.key.participant : '') || ''
    const key = `${chat}:${sender}`
    const say = t => m.reply(t)
    const rawMsg = m.text || m.body || ''
    const pMatch = rawMsg.match(new RegExp(`^(\\S?)${COMMAND}\\b`, 'i'))
    const prefix = pMatch && pMatch[1] !== undefined ? pMatch[1] : '.'
    const p = `${prefix}${COMMAND}`
    const strip = v => (v || '').replace(new RegExp(`^\\S?${COMMAND}\\b\\s*`, 'i'), '')
    const raw = [strip(m.text), strip(m.msg ? m.msg.caption : ''), strip(m.body)].map(v => (v || '').trim()).find(Boolean) || ''
    const args = parseArgs(raw)

    const usage = [
        '*IDE Lyric (7-Scene Cinematic Typography)*',
        'Video lirik 16:9 bergaya macOS Notes, Google Search, iMessage, Apple Music, Notebook, YouTube, dan Cinematic Finale.',
        '',
        `Format  : ${p} <judul lagu> [mulai] [akhir] [30|60|120]`,
        `Contoh  : ${p} The One That Got Away Katy Perry 0:20 0:50 120`,
        `FPS     : 30 (default), 60, atau 120`,
        `Durasi  : ${MIN_SEC}-${MAX_SEC} detik (tanpa waktu = otomatis 30 detik dari awal lirik).`,
        'Sumber audio: reply/kirim langsung audio atau video, atau otomatis lewat play2-scraper (YT Music, Spotify, SoundCloud, Apple Music).'
    ].join('\n')

    if (!args.query) return say(usage)
    if (args.invalidFps !== null) return say(`FPS ${args.invalidFps} tidak didukung. Gunakan 30, 60, atau 120.`)

    if (active.has(key)) {
        await react(sock, chat, m.key, '⏳')
        return say('Prosesmu sebelumnya masih berjalan, tunggu sebentar.')
    }
    if (active.size >= 2) return say('Server sedang merender 2 video sekaligus, coba lagi beberapa saat.')

    active.add(key)
    await react(sock, chat, m.key, '⏳')
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'idelyric-'))

    try {
        const ffmpegBin = await resolveFfmpegBin()
        const vf = probeFfmpeg(ffmpegBin)
        if (!vf) throw new Error('ffmpeg dengan libx264 tidak tersedia di server bot.')

        const [scraper] = await Promise.all([loadPlay2Scraper(), loadFonts()])

        const info = await findLyrics(args)
        if (!info) throw new Error(`Lirik tersinkron tidak ketemu. Coba tulis judul dan artis, contoh: ${p} judul - artis 0:20 0:50 60`)

        const firstRow = info.rows.find(r => r.text && r.text.trim())
        const start = args.start === null ? Math.max(0, (firstRow ? firstRow.time : 0) - 0.4) : args.start
        let end = args.end === null ? start + 30 : args.end
        if (end <= start) throw new Error('Waktu akhir harus lebih besar dari waktu mulai.')
        if (end - start > MAX_SEC) end = start + MAX_SEC

        let audio = null
        const notes = []
        try {
            audio = await mediaFromMessage(ffmpegBin, m, sock, dir)
        } catch (e) {
            notes.push(`media: ${String(e.message || e).slice(0, 120)}`)
        }
        if (!audio) {
            if (scraper) {
                try {
                    audio = await findAudioViaPlay2(scraper, ffmpegBin, info, args.query, dir, start + MIN_SEC)
                } catch (e) {
                    notes.push(`play2: ${String(e.message || e).slice(0, 120)}`)
                }
            } else if (handler.play2ScraperErr) {
                notes.push(`play2: ${handler.play2ScraperErr}`)
            }
        }
        if (!audio) {
            try {
                audio = await tryLocalYoutubeScrape(ffmpegBin, info, args.query, dir)
            } catch (e) {
                notes.push(`yt-engine: ${String(e.message || e).slice(0, 120)}`)
            }
        }
        if (!audio) {
            try {
                audio = await findAudioFallback(ffmpegBin, info, dir)
            } catch (e) {
                notes.push(String(e.message || e).slice(0, 120))
            }
        }
        let audioNote = notes.filter(Boolean).join(' | ')

        let audioStart = start
        if (audio && audio.duration) {
            if (audio.fromReply && audio.duration < start + MIN_SEC) {
                audioStart = 0
            } else if (end > audio.duration) {
                end = Math.min(end, audio.duration)
            }
            if (!audio.fromReply && end - start < MIN_SEC) {
                audio = null
                audioNote = 'rentang waktu melewati durasi audio'
            }
        }
        const dur = Math.round((end - start) * 10) / 10
        if (dur < MIN_SEC) throw new Error(`Durasi minimal ${MIN_SEC} detik.`)

        const lines = selectLines(info.rows, start, start + dur)
        if (!lines.length) throw new Error('Tidak ada lirik di rentang waktu itu. Cek lagi waktu mulai dan akhirnya.')

        let trimmedAudio = null
        if (audio) {
            try {
                trimmedAudio = prepareAudioTrack(ffmpegBin, audio.file, audioStart, dur, dir)
            } catch (e) {
                audio = null
                audioNote = String(e.message || e).slice(0, 200)
            }
        }

        const fps = args.fps
        const frames = Math.round(dur * fps)
        let audioEnv = null
        if (trimmedAudio) {
            try {
                audioEnv = buildEnv(await decodePcm(ffmpegBin, trimmedAudio, dur), frames, fps)
            } catch {}
        }

        const videoId = audio && audio.video ? audio.video.id : ''
        const thumbUrl = audio && audio.thumbnailUrl ? audio.thumbnailUrl : ''
        const videoCoverFile =
            audio && audio.isVideo ? extractVideoCover(ffmpegBin, audio.file, audioStart + Math.min(2, dur * 0.2), dir) : ''
        const artwork = await fetchArtwork(scraper, info, videoId, thumbUrl, videoCoverFile)

        const title = `${info.track}${info.artist ? ' - ' + info.artist : ''}`
        const estSec = Math.round(frames * 0.012 + 8)
        if (!trimmedAudio && audioNote) {
            console.warn('[IDELYRIC] audio gagal:', audioNote)
        }
        const srcLabel = trimmedAudio
            ? (audio && audio.source ? `audio ${audio.source}` : 'audio ok')
            : `tanpa audio${audioNote ? ` (${audioNote})` : ''}`
        await say(
            `${title}\nWaktu: ${fmtClock(start)} - ${fmtClock(start + dur)} | ${fps} fps | ${lines.length} baris lirik | ${srcLabel}\nSedang merender, estimasi ~${estSec} detik...`
        )

        const S = initVisualState({
            track: info.track,
            artist: info.artist,
            lines,
            dur,
            seed: hashStr(`${info.track}|${info.artist}|${Math.round(start)}`),
            artwork,
            audioEnv,
            startOffset: start
        })

        const out = path.join(dir, 'out.mp4')
        const encoder = startEncoder({ ffmpegBin, out, trimmedAudio, dur, vf, fps })
        try {
            await renderVideo(S, encoder, frames, fps)
        } catch (e) {
            encoder.abort()
            throw e
        }

        const video = fs.readFileSync(out)
        const caption = `${title}\n${fmtClock(start)} - ${fmtClock(start + dur)} | ${fps} fps${
            trimmedAudio ? '' : `\nAudio gagal diambil${audioNote ? ` (${audioNote})` : ''}.`
        }`
        await sock.sendMessage(chat, { video, caption, mimetype: 'video/mp4' }, { quoted: m })
        await react(sock, chat, m.key, '✅')
    } catch (error) {
        console.error('[IDELYRIC]', error)
        await react(sock, chat, m.key, '❌')
        await say(`Gagal: ${error.message}`)
    } finally {
        active.delete(key)
        try {
            fs.rmSync(dir, { recursive: true, force: true })
        } catch {}
    }
}

handler.command = ['idelyric']

export default handler