#!/usr/bin/env node
/**
┌─ ◈ 𝗞𝗢𝗠𝗜𝗞𝗨 𝗦𝗖𝗥𝗔𝗣𝗘𝗥 (𝗘𝗦𝗠 / 𝗖𝗟𝗜)
│ › 𝗔𝘂𝘁𝗵𝗼𝗿  : Sinjuganteng
│ › 𝗦𝗼𝘂𝗿𝗰𝗲  : https://komiku(.)to
│ › 𝗥𝘂𝗻𝘁𝗶𝗺𝗲 : Node.js 18+ / Termux (Zero Dependency)
│ › 𝗦𝗰𝗿𝗶𝗽𝘁  : https://github.com/boswayu77-del/intinyagitu/blob/main/gatau%20intinya%20gitu/scrape/komiku.mjs
└─ 𝗡𝗼𝘁𝗲 : Bebas pakai & modifikasi, cukup cantumkan kredit author.

*Fitur Utama :*
▸ Beranda, peringkat komik, dan update chapter terbaru
▸ Browse & filter tipe (Manga, Manhwa, Manhua, Komik, Chapter), status (Ongoing, Completed, Hiatus), & genre
▸ Pencarian judul komik + pagination
▸ Direktori pustaka A-Z lengkap beserta total komik per huruf
▸ Detail komik lengkap (sinopsis, judul alternatif, cover, status, genre, statistik, & seluruh daftar chapter)
▸ Read chapter & ambil semua link gambar halaman secara terurut (lengkap dengan navigasi prev/next chapter & resolusi/srcset)
▸ Built-in SvelteKit __data.json decoder (tanpa cheerio/axios/puppeteer)
▸ Siap jalan langsung lewat CLI Termux atau di-import ke bot/project lain
**/

/**
 * Komiku (komiku.to) SvelteKit __data.json Scraper
 * Zero-dependency ESM module & CLI for Node.js 18+.
 *
 * Verified routes:
 *   Home / Listing : /__data.json?tipe=...&status=...&genre=...&page=...
 *   Search         : /search/__data.json?q=...&page=...
 *   A-Z Directory  : /pustaka/a-z/__data.json?letter=A&page=1
 *   Comic Detail   : /manga/{slug}/__data.json
 *   Chapter Reader : /{comicSlug}-chapter-{number}/__data.json
 *
 * Usage as module:
 *   import { KomikuScraper, decodeSvelteData } from './komiku_scraper.mjs';
 *   const komiku = new KomikuScraper();
 *   const list = await komiku.getListing({ tipe: 'manhwa', status: 'ongoing' });
 *   const az = await komiku.getAZ({ letter: 'A', page: 1 });
 *   const detail = await komiku.getDetail('one-piece');
 *   const chapter = await komiku.getChapter('aoppella-hajimari-no-playlist', 1);
 *
 * Usage as CLI:
 *   node komiku_scraper.mjs home
 *   node komiku_scraper.mjs list --tipe=manhwa --status=ongoing --page=1
 *   node komiku_scraper.mjs search "One Piece"
 *   node komiku_scraper.mjs az --letter=A --page=1
 *   node komiku_scraper.mjs detail one-piece
 *   node komiku_scraper.mjs chapter aoppella-hajimari-no-playlist 1
 *   node komiku_scraper.mjs chapter aoppella-hajimari-no-playlist-chapter-1
 */

import { pathToFileURL } from 'node:url';

const DEFAULT_BASE_URL = 'https://komiku.to';
const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_DECODE_DEPTH = 128;
const MAX_RESPONSE_BYTES = 10 * 1024 * 1024;

const VALID_TYPES = new Set(['komik', 'manga', 'manhwa', 'manhua', 'chapter', 'lainnya']);
const VALID_STATUSES = new Set(['ongoing', 'completed', 'hiatus']);

function stripControlChars(value) {
  return String(value).replace(/[\u0000-\u001F\u007F]/g, '');
}

export function validateBaseUrl(rawUrl) {
  const cleaned = stripControlChars(rawUrl).trim();
  let parsed;
  try {
    parsed = new URL(cleaned);
  } catch {
    throw new Error(`Invalid baseUrl: ${cleaned}`);
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error(`Unsupported protocol in baseUrl: ${parsed.protocol}`);
  }
  if (parsed.username || parsed.password) {
    throw new Error('baseUrl must not contain userinfo credentials');
  }
  return parsed.origin;
}

export function sanitizeSlug(value, label = 'slug') {
  const cleaned = stripControlChars(value).trim().replace(/^\/+|\/+$/g, '');
  if (!cleaned) {
    throw new Error(`Invalid ${label}: empty value`);
  }
  if (cleaned.includes('..') || cleaned.includes('\\') || /[?#\s]/.test(cleaned)) {
    throw new Error(`Invalid ${label}: disallowed characters`);
  }
  return cleaned;
}

export function sanitizePage(page) {
  if (page === undefined || page === null || page === '') return undefined;
  const num = Number(page);
  if (!Number.isInteger(num) || num < 1 || num > 100000) {
    throw new Error(`Invalid page number: ${page}`);
  }
  return num;
}

/**
 * Decode SvelteKit __data.json payload (devalue flat-array format) into plain JS objects.
 * Returns an array of decoded node payloads (excluding "skip" nodes).
 */
export function decodeSvelteData(raw, options = {}) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.nodes)) {
    throw new Error('Invalid SvelteKit __data.json payload: missing nodes array');
  }

  const maxDepth = Number.isInteger(options.maxDepth) && options.maxDepth > 0
    ? options.maxDepth
    : MAX_DECODE_DEPTH;

  const dataNodes = raw.nodes.filter((n) => n && n.type === 'data' && Array.isArray(n.data));

  return dataNodes.map((node) => {
    const arr = node.data;
    if (arr.length === 0) return null;

    const cache = new Map();

    const resolve = (idx, depth) => {
      if (depth > maxDepth) {
        throw new Error('Maximum decode depth exceeded');
      }
      if (idx === -1) return undefined;
      if (idx === -2) return NaN;
      if (idx === -3) return Infinity;
      if (idx === -4) return -Infinity;
      if (idx === -5) return -0;

      if (!Number.isInteger(idx) || idx < 0 || idx >= arr.length) {
        return undefined;
      }
      if (cache.has(idx)) {
        return cache.get(idx);
      }

      const val = arr[idx];
      if (val === null || typeof val !== 'object') {
        return val;
      }

      if (Array.isArray(val)) {
        if (typeof val[0] === 'string') {
          if (val[0] === 'Date') return new Date(val[1]);
          if (val[0] === 'RegExp') return new RegExp(val[1], val[2]);
          if (val[0] === 'BigInt') return BigInt(val[1]);
          if (val[0] === 'Set') {
            const set = new Set();
            cache.set(idx, set);
            for (let i = 1; i < val.length; i += 1) {
              set.add(resolve(val[i], depth + 1));
            }
            return set;
          }
          if (val[0] === 'Map') {
            const map = new Map();
            cache.set(idx, map);
            for (let i = 1; i + 1 < val.length; i += 2) {
              map.set(resolve(val[i], depth + 1), resolve(val[i + 1], depth + 1));
            }
            return map;
          }
        }

        const out = [];
        cache.set(idx, out);
        for (const itemIdx of val) {
          out.push(resolve(itemIdx, depth + 1));
        }
        return out;
      }

      const out = Object.create(null);
      cache.set(idx, out);
      for (const [k, v] of Object.entries(val)) {
        if (FORBIDDEN_KEYS.has(k)) continue;
        out[k] = resolve(v, depth + 1);
      }
      return Object.assign({}, out);
    };

    return resolve(0, 0);
  });
}

/**
 * Merge all decoded SvelteKit route nodes into a single object (later nodes override earlier ones).
 */
export function mergeSvelteNodes(nodes) {
  const merged = {};
  for (const node of nodes) {
    if (node && typeof node === 'object' && !Array.isArray(node)) {
      for (const [k, v] of Object.entries(node)) {
        if (!FORBIDDEN_KEYS.has(k)) {
          merged[k] = v;
        }
      }
    }
  }
  return merged;
}

function pickThumbnailUrl(thumbnail) {
  if (!thumbnail) return null;
  if (typeof thumbnail === 'string') return thumbnail;
  const variants = thumbnail.variants || {};
  return (
    variants.w512 ||
    variants.w480 ||
    variants.w358 ||
    variants.w320 ||
    variants.original ||
    Object.values(variants).find((v) => typeof v === 'string') ||
    null
  );
}

/**
 * Normalize a comic listing item from Komiku __data.json.
 */
export function normalizeComicItem(item, baseUrl = DEFAULT_BASE_URL) {
  if (!item || typeof item !== 'object') return null;

  const slug = typeof item.slug === 'string' ? item.slug : null;

  return {
    id: item.id ?? null,
    slug,
    title: item.title ?? null,
    url: slug ? `${baseUrl}/manga/${slug}` : null,
    isPremium: Boolean(item.is_premium),
    publishedAt: item.published_at ?? null,
    cover: pickThumbnailUrl(item.thumbnail),
    thumbnail: item.thumbnail ?? null,
    status: item.status?.name ?? item.status ?? null,
    statusSlug: item.status?.slug ?? null,
    type: item.type?.name ?? item.type ?? null,
    genres: Array.isArray(item.genres)
      ? item.genres.map((g) => (typeof g === 'string' ? g : g?.name)).filter(Boolean)
      : [],
    latestChapter: item.latest_chapter ?? null,
    stats: item.stats ?? null,
    ageRating: item.age_rating ?? null
  };
}

/**
 * Normalize comic detail payload from /manga/{slug}/__data.json.
 */
export function normalizeComicDetail(data, baseUrl = DEFAULT_BASE_URL) {
  const c = data?.comic || {};
  const base = normalizeComicItem(c, baseUrl) || {};

  return {
    ...base,
    altTitles: c.alt_titles ?? null,
    synopsis: c.synopsis ?? null,
    summary: c.summary ?? null,
    about: c.about ?? null,
    coverPhoto: c.cover_photo ?? null,
    updatedAt: c.updated_at ?? null,
    firstChapter: c.first_chapter ?? null,
    creator: c.creator ?? null,
    scanlators: c.scanlators ?? null,
    viewsDay: c.views_day ?? null,
    chatEnabled: Boolean(c.chat_enabled),
    terms: c.terms ?? null,
    fields: c.fields ?? null,
    characters: Array.isArray(c.characters) ? c.characters : [],
    gated: Boolean(data?.gated),
    trending: Boolean(data?.trending)
  };
}

/**
 * Normalize ordered chapter pages from /{comicSlug}-chapter-{number}/__data.json.
 */
export function normalizeChapterPages(pages) {
  if (!Array.isArray(pages)) return [];
  return pages
    .filter((p) => p && typeof p === 'object' && typeof p.src === 'string')
    .map((p, idx) => ({
      pageNumber: p.page_number ?? idx + 1,
      part: p.part ?? 1,
      width: p.width ?? null,
      height: p.height ?? null,
      src: p.src,
      srcset: p.srcset ?? null,
      srcsetAvif: p.srcset_avif ?? null
    }))
    .sort((a, b) => (a.pageNumber - b.pageNumber) || (a.part - b.part));
}

export class KomikuScraper {
  constructor(options = {}) {
    this.baseUrl = validateBaseUrl(options.baseUrl || DEFAULT_BASE_URL);
    this.userAgent = stripControlChars(options.userAgent || DEFAULT_USER_AGENT);
    this.timeoutMs = Number.isInteger(options.timeoutMs) && options.timeoutMs > 0
      ? options.timeoutMs
      : 15000;
    this.retries = Number.isInteger(options.retries) && options.retries >= 0
      ? options.retries
      : 2;
    this.fetchImpl = options.fetch || globalThis.fetch;
    if (typeof this.fetchImpl !== 'function') {
      throw new Error('No fetch implementation available (requires Node.js 18+)');
    }
  }

  buildDataUrl(routePath = '/', params = {}) {
    let cleanPath = stripControlChars(routePath).trim();
    if (/^https?:\/\//i.test(cleanPath)) {
      const parsed = new URL(cleanPath);
      if (parsed.origin !== this.baseUrl) {
        throw new Error(`Refusing cross-origin URL: ${parsed.origin}`);
      }
      cleanPath = parsed.pathname;
    }
    if (cleanPath.includes('..') || cleanPath.includes('\\')) {
      throw new Error(`Invalid routePath: ${routePath}`);
    }
    if (!cleanPath.startsWith('/')) cleanPath = `/${cleanPath}`;
    if (!cleanPath.endsWith('/__data.json')) {
      cleanPath = `${cleanPath.replace(/\/+$/, '')}/__data.json`;
    }

    const url = new URL(cleanPath, this.baseUrl);
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') {
        url.searchParams.set(k, stripControlChars(v));
      }
    }
    return url.toString();
  }

  async requestJson(url) {
    let lastError;
    for (let attempt = 0; attempt <= this.retries; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const res = await this.fetchImpl(url, {
          method: 'GET',
          headers: {
            Accept: '*/*',
            'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
            'User-Agent': this.userAgent,
            Referer: `${this.baseUrl}/`
          },
          signal: controller.signal
        });

        if (res.status === 429 || res.status >= 500) {
          throw new Error(`HTTP ${res.status} for ${url}`);
        }
        if (!res.ok) {
          const err = new Error(`HTTP ${res.status} for ${url}`);
          err.noRetry = true;
          throw err;
        }

        const text = await res.text();
        if (Buffer.byteLength(text, 'utf8') > MAX_RESPONSE_BYTES) {
          const err = new Error('Response payload exceeds 10 MB limit');
          err.noRetry = true;
          throw err;
        }
        return JSON.parse(text);
      } catch (err) {
        lastError = err;
        if (err?.noRetry || attempt === this.retries) break;
        const backoffMs = 400 * (attempt + 1);
        await new Promise((r) => setTimeout(r, backoffMs));
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastError;
  }

  /**
   * Fetch and decode any Komiku SvelteKit route (__data.json).
   */
  async getPageData(routePath = '/', params = {}) {
    const url = this.buildDataUrl(routePath, params);
    const raw = await this.requestJson(url);
    const nodes = decodeSvelteData(raw);
    return {
      url,
      nodes,
      data: mergeSvelteNodes(nodes)
    };
  }

  /**
   * Scrape homepage sections (rankings, latest updates, popular by genre).
   */
  async getHome() {
    return this.getPageData('/');
  }

  /**
   * Scrape filtered comic listing (tipe: komik|manga|manhwa|manhua|chapter|lainnya,
   * status: ongoing|completed|hiatus, genre, page).
   */
  async getListing({ tipe, status, genre, page, path = '/' } = {}) {
    const params = {};
    if (tipe) {
      const normType = stripControlChars(tipe).trim().toLowerCase();
      if (!VALID_TYPES.has(normType)) {
        throw new Error(`Invalid tipe "${tipe}". Allowed: ${[...VALID_TYPES].join(', ')}`);
      }
      params.tipe = normType;
    }
    if (status) {
      const normStatus = stripControlChars(status).trim().toLowerCase();
      if (!VALID_STATUSES.has(normStatus)) {
        throw new Error(`Invalid status "${status}". Allowed: ${[...VALID_STATUSES].join(', ')}`);
      }
      params.status = normStatus;
    }
    if (genre) {
      params.genre = sanitizeSlug(genre, 'genre').toLowerCase();
    }
    const cleanPage = sanitizePage(page);
    if (cleanPage) params.page = String(cleanPage);

    const result = await this.getPageData(path, params);
    const listing = result.data.listing || {};
    const rawItems = Array.isArray(listing.items) ? listing.items : [];

    return {
      url: result.url,
      page: listing.page ?? cleanPage ?? 1,
      perPage: listing.per_page ?? rawItems.length,
      total: listing.total ?? rawItems.length,
      filters: listing.filters ?? null,
      items: rawItems.map((it) => normalizeComicItem(it, this.baseUrl)),
      raw: result.data
    };
  }

  /**
   * Search comics by keyword (/search/__data.json?q=...).
   */
  async search(query, { page, path = '/search' } = {}) {
    const q = stripControlChars(query || '').trim();
    if (!q) {
      throw new Error('Search query cannot be empty');
    }
    const params = { q };
    const cleanPage = sanitizePage(page);
    if (cleanPage) params.page = String(cleanPage);

    const result = await this.getPageData(path, params);
    const listing = result.data.listing || result.data.results || {};
    const rawItems = Array.isArray(listing.items)
      ? listing.items
      : Array.isArray(result.data.items)
        ? result.data.items
        : [];

    return {
      url: result.url,
      query: q,
      total: listing.total ?? rawItems.length,
      items: rawItems.map((it) => normalizeComicItem(it, this.baseUrl)),
      raw: result.data
    };
  }

  /**
   * Scrape A-Z directory (/pustaka/a-z/__data.json?letter=A&page=1).
   */
  async getAZ({ letter = 'A', page, path = '/pustaka/a-z' } = {}) {
    const cleanLetter = stripControlChars(letter).trim().toUpperCase();
    if (!/^[A-Z0-9#]$/.test(cleanLetter)) {
      throw new Error(`Invalid letter: ${letter}`);
    }
    const params = { letter: cleanLetter };
    const cleanPage = sanitizePage(page);
    if (cleanPage) params.page = String(cleanPage);

    const result = await this.getPageData(path, params);
    const idxData = result.data.index || result.data.listing || {};
    const rawItems = Array.isArray(idxData.items) ? idxData.items : [];

    return {
      url: result.url,
      letter: cleanLetter,
      page: idxData.page ?? cleanPage ?? 1,
      perPage: idxData.per_page ?? rawItems.length,
      total: idxData.total ?? rawItems.length,
      totalAll: idxData.total_all ?? null,
      letters: idxData.letters ?? null,
      filters: idxData.filters ?? null,
      items: rawItems.map((it) => normalizeComicItem(it, this.baseUrl)),
      raw: result.data
    };
  }

  /**
   * Scrape comic detail & chapter list (/manga/{slug}/__data.json).
   */
  async getDetail(slug) {
    const cleanSlug = sanitizeSlug(slug, 'comic slug');
    const result = await this.getPageData(`/manga/${cleanSlug}`);
    const d = result.data;
    const chapters = Array.isArray(d.chapters) ? d.chapters : [];

    return {
      url: result.url,
      slug: cleanSlug,
      comic: normalizeComicDetail(d, this.baseUrl),
      chapterTotal: d.chapterTotal ?? chapters.length,
      chapters,
      upcoming: d.upcoming ?? null,
      upcomingEstimate: d.upcomingEstimate ?? null,
      reviews: d.reviews ?? null,
      shares: d.shares ?? null,
      raw: d
    };
  }

  /**
   * Scrape chapter reader (/{comicSlug}-chapter-{number}/__data.json).
   * Accepts:
   *   - getChapter('aoppella-hajimari-no-playlist', 1)
   *   - getChapter('aoppella-hajimari-no-playlist', 'chapter-1')
   *   - getChapter('aoppella-hajimari-no-playlist-chapter-1')
   *   - getChapter('/aoppella-hajimari-no-playlist-chapter-1')
   */
  async getChapter(comicSlugOrChapterPath, chapterNumberOrSlug) {
    let routePath;
    if (chapterNumberOrSlug !== undefined && chapterNumberOrSlug !== null && chapterNumberOrSlug !== '') {
      const cSlug = sanitizeSlug(comicSlugOrChapterPath, 'comic slug');
      const chPart = sanitizeSlug(String(chapterNumberOrSlug), 'chapter number');
      const suffix = chPart.startsWith('chapter-') ? chPart : `chapter-${chPart}`;
      routePath = `/${cSlug}-${suffix}`;
    } else {
      const single = sanitizeSlug(comicSlugOrChapterPath, 'chapter slug');
      routePath = `/${single}`;
    }

    const result = await this.getPageData(routePath);
    const d = result.data;
    const ch = d.chapter || {};
    const pages = normalizeChapterPages(d.pages);

    return {
      url: result.url,
      id: ch.id ?? null,
      number: ch.number ?? null,
      slug: ch.slug ?? null,
      isPremium: Boolean(ch.is_premium),
      publishedAt: ch.published_at ?? null,
      pageCount: ch.page_count ?? pages.length,
      comic: ch.comic ? normalizeComicItem(ch.comic, this.baseUrl) : null,
      prev: ch.prev ?? null,
      next: ch.next ?? null,
      uploader: ch.uploader ?? null,
      latestNumber: d.latestNumber ?? null,
      chapterTotal: d.chapterTotal ?? null,
      gated: Boolean(d.gated),
      locked: Boolean(d.locked),
      images: pages.map((p) => p.src),
      pages,
      raw: d
    };
  }
}

function parseCliArgs(argv) {
  const positional = [];
  const flags = {};
  for (const arg of argv) {
    if (arg.startsWith('--')) {
      const eq = arg.indexOf('=');
      if (eq === -1) {
        flags[arg.slice(2)] = true;
      } else {
        flags[arg.slice(2, eq)] = arg.slice(eq + 1);
      }
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
}

async function runCli(argv) {
  const { positional, flags } = parseCliArgs(argv);
  const cmd = positional[0];
  const scraper = new KomikuScraper({
    baseUrl: flags.base || DEFAULT_BASE_URL
  });

  let output;
  switch (cmd) {
    case 'home':
      output = await scraper.getHome();
      break;
    case 'list':
      output = await scraper.getListing({
        tipe: flags.tipe,
        status: flags.status,
        genre: flags.genre,
        page: flags.page,
        path: flags.path || '/'
      });
      break;
    case 'search':
      output = await scraper.search(positional.slice(1).join(' ') || flags.q, {
        page: flags.page,
        path: flags.path || '/search'
      });
      break;
    case 'az':
      output = await scraper.getAZ({
        letter: flags.letter || positional[1] || 'A',
        page: flags.page || positional[2],
        path: flags.path || '/pustaka/a-z'
      });
      break;
    case 'detail':
      output = await scraper.getDetail(positional[1] || flags.slug);
      break;
    case 'chapter':
      output = await scraper.getChapter(positional[1], positional[2]);
      break;
    default:
      console.error(
        'Usage: node komiku_scraper.mjs <home|list|search|az|detail|chapter> [args] [--flags]'
      );
      process.exitCode = 1;
      return;
  }

  console.log(JSON.stringify(output, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli(process.argv.slice(2)).catch((err) => {
    console.error(`[komiku_scraper] ${err.message}`);
    process.exitCode = 1;
  });
}
