/**
 * ⟐ TikTok Stalk Profile
 *   by Sinjuganteng
 *
 *   Base  : https://www.tiktok.com
 *   Code  : https://github.com/boswayu77-del/intinyagitu/blob/main/gatau%20intinya%20gitu/scrape/stalk-tiktok.js
 *   Fitur : Khusus stalk profil publik lengkap, statistik akun,
 *           video publik, ringkasan performa, hashtag/musik teratas,
 *           fallback oEmbed + indeks pencarian, CLI/Node.js
 *           (no deps/API key).
 *   Note  : Jangan hapus credit. Data publik saja, tidak support
 *           download, konten private, bypass login/captcha.
 */

"use strict";

const CREATOR = "Sinjuganteng";
const SOURCE = "https://www.tiktok.com";
const cache = new Map();

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function absoluteUrl(value, base = SOURCE) {
  if (!value) return null;
  try {
    return new URL(String(value).replaceAll("&amp;", "&"), base).href;
  } catch {
    return null;
  }
}

function cleanUsername(input) {
  const value = String(input || "").trim();
  const fromUrl = value.match(/tiktok\.com\/@([^/?#]+)/i)?.[1];
  const username = decodeURIComponent(fromUrl || value.replace(/^@/, ""))
    .replace(/\/live$/i, "")
    .trim();
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(username)) {
    throw new Error("username TikTok tidak valid");
  }
  return username;
}

function profileUrl(username) {
  return `${SOURCE}/@${encodeURIComponent(cleanUsername(username))}`;
}

function liveUrl(username) {
  return `${profileUrl(username)}/live`;
}

function searchUrl(query, type = "top") {
  const q = String(query || "").trim();
  if (!q) throw new Error("kata kunci wajib diisi");
  const paths = {
    top: "/search",
    user: "/search/user",
    users: "/search/user",
    video: "/search/video",
    videos: "/search/video",
    live: "/search/live",
    photo: "/search/photo",
    photos: "/search/photo",
  };
  const path = paths[String(type).toLowerCase()];
  if (!path) throw new Error("type harus top, user, video, live, atau photo");
  return `${SOURCE}${path}?q=${encodeURIComponent(q)}&t=${Date.now()}`;
}

async function fetchPage(url, { cacheMs = 60_000, retries = 3 } = {}) {
  const cached = cache.get(url);
  if (cached && Date.now() - cached.time < cacheMs) return cached.value;

  let lastError;
  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30_000);
    try {
      const response = await fetch(url, {
        redirect: "follow",
        signal: controller.signal,
        headers: {
          "user-agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
            "(KHTML, like Gecko) Chrome/131.0 Safari/537.36",
          "accept-language": "id-ID,id;q=0.9,en;q=0.8",
          accept: "text/html,application/xhtml+xml",
          referer: `${SOURCE}/`,
        },
      });
      const html = await response.text();
      if ([429, 502, 503, 504].includes(response.status) && attempt < retries) {
        await sleep(attempt * 1000);
        continue;
      }
      if (!response.ok) throw new Error(`TikTok HTTP ${response.status}: ${url}`);

      const blocked = detectBlock(html, response.url);
      const value = { html, finalUrl: response.url, blocked };
      if (!blocked) cache.set(url, { time: Date.now(), value });
      return value;
    } catch (error) {
      lastError = error;
      if (attempt < retries) await sleep(attempt * 1000);
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError || new Error(`Gagal mengambil ${url}`);
}

async function fetchText(url, { method = "GET", body, referer } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch(url, {
      method,
      body,
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
          "(KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        "accept-language": "id-ID,id;q=0.9,en;q=0.8",
        accept: "text/html,application/xhtml+xml,application/json",
        ...(body ? { "content-type": "application/x-www-form-urlencoded" } : {}),
        ...(referer ? { referer } : {}),
      },
    });
    const text = await response.text();
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
    return { text, finalUrl: response.url };
  } finally {
    clearTimeout(timer);
  }
}

function detectBlock(html, url = "") {
  const text = String(html).toLowerCase();
  if (/drag the slider|tarik penggeser|fit the puzzle|sesuai dengan puzzle|captcha/.test(text)) {
    return "captcha";
  }
  if (/masuk untuk mencari|log in to search|login to continue|masuk untuk melanjutkan/.test(text)) {
    return "login-wall";
  }
  if (/\/login(?:\?|$)/.test(url)) return "login-wall";
  return null;
}

function decodeEntities(value = "") {
  return String(value)
    .replace(/\\u([0-9a-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(Number(num)))
    .replaceAll("&nbsp;", " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&apos;", "'");
}

function stripTags(html = "") {
  return decodeEntities(
    String(html)
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|span|strong|em|h\d)>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

function attr(tag, name) {
  const match = String(tag).match(
    new RegExp(`${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i")
  );
  return decodeEntities(match?.[1] || match?.[2] || match?.[3] || "");
}

function metaContent(html, property) {
  const patterns = [
    new RegExp(`<meta[^>]+property=["']${property}["'][^>]+content=["']([^"']*)`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+property=["']${property}["']`, "i"),
    new RegExp(`<meta[^>]+name=["']${property}["'][^>]+content=["']([^"']*)`, "i"),
  ];
  for (const pattern of patterns) {
    const match = String(html).match(pattern);
    if (match) return decodeEntities(match[1]);
  }
  return "";
}

function imageFrom(html, baseUrl = SOURCE) {
  const img = String(html).match(/<img\b[^>]*>/i)?.[0] || "";
  return absoluteUrl(attr(img, "src") || attr(img, "data-src"), baseUrl);
}

function embeddedJson(html) {
  const results = [];
  const scriptRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = scriptRegex.exec(html))) {
    const attrs = match[1];
    const body = decodeEntities(match[2].trim());
    const interesting =
      /__UNIVERSAL_DATA_FOR_REHYDRATION__|SIGI_STATE|__NEXT_DATA__|application\/json|application\/ld\+json/i.test(attrs) ||
      body.startsWith("{") ||
      body.startsWith("[");
    if (!interesting || body.length < 2) continue;
    try {
      results.push(JSON.parse(body));
    } catch {
      // Script lain yang bukan JSON murni dilewati.
    }
  }
  return results;
}

function numberOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(String(value).replace(/,/g, ""));
  return Number.isFinite(number) ? number : null;
}

function firstString(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return decodeEntities(value.trim());
    if (Array.isArray(value) && typeof value[0] === "string") return decodeEntities(value[0]);
    if (value && typeof value === "object") {
      const nested = firstString(value.url, value.uri, value.src, value.url_list, value.urlList);
      if (nested) return nested;
    }
  }
  return "";
}

function normalizeUser(raw, stats = {}) {
  if (!raw || typeof raw !== "object") return null;
  const username = firstString(raw.uniqueId, raw.unique_id, raw.username, raw.user_name)
    .replace(/^@/, "");
  if (!username || !/^[A-Za-z0-9._-]{1,64}$/.test(username)) return null;
  const mergedStats = { ...(raw.stats || {}), ...(raw.statistics || {}), ...stats };
  return {
    id: firstString(raw.id, raw.uid, raw.userId, raw.user_id) || null,
    secUid: firstString(raw.secUid, raw.sec_uid) || null,
    username,
    nickname: firstString(raw.nickname, raw.nickName, raw.name, raw.displayName) || username,
    avatar:
      absoluteUrl(firstString(
        raw.avatarLarger,
        raw.avatarMedium,
        raw.avatarThumb,
        raw.avatar_larger,
        raw.avatar_medium,
        raw.avatar_thumb,
        raw.avatar
      )) || null,
    verified: Boolean(raw.verified || raw.isVerified || raw.is_verified),
    private: Boolean(raw.privateAccount || raw.isPrivate || raw.is_private),
    bio: firstString(raw.signature, raw.bio, raw.description),
    bioLink: absoluteUrl(firstString(raw.bioLink, raw.bio_link, raw.link)) || null,
    region: firstString(raw.region, raw.country) || null,
    following: numberOrNull(mergedStats.followingCount ?? mergedStats.following_count),
    followers: numberOrNull(mergedStats.followerCount ?? mergedStats.follower_count),
    likes: numberOrNull(mergedStats.heartCount ?? mergedStats.heart ?? mergedStats.likeCount ?? mergedStats.like_count),
    videos: numberOrNull(mergedStats.videoCount ?? mergedStats.video_count),
    friends: numberOrNull(mergedStats.friendCount ?? mergedStats.friend_count),
    isLive: Boolean(raw.isLive || raw.is_live || raw.roomId || raw.room_id),
    roomId: firstString(raw.roomId, raw.room_id) || null,
    url: profileUrl(username),
    liveUrl: liveUrl(username),
  };
}

function normalizeVideo(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = firstString(raw.id, raw.aweme_id, raw.videoId, raw.video_id);
  const authorRaw = raw.author || raw.user || raw.owner || {};
  const author = normalizeUser(authorRaw);
  const username =
    author?.username ||
    firstString(raw.authorUniqueId, raw.username, raw.uniqueId).replace(/^@/, "");
  if (!id || !/^\d{5,}$/.test(id)) return null;

  const stats = raw.stats || raw.statistics || {};
  const video = raw.video || {};
  const music = raw.music || {};
  let createTime = numberOrNull(raw.createTime ?? raw.create_time ?? raw.createdAt);
  if (!createTime && /^\d{15,}$/.test(id)) {
    try { createTime = Number(BigInt(id) >> 32n); } catch {}
  }
  const description = firstString(raw.desc, raw.description, raw.title, raw.caption);
  const isPhoto = Boolean(raw.imagePost || raw.image_post || raw.photoMode || raw.isPhoto);

  return {
    id,
    type: isPhoto ? "photo" : "video",
    description,
    createdAt: createTime
      ? new Date(createTime > 10_000_000_000 ? createTime : createTime * 1000).toISOString()
      : null,
    author: author || (username ? { username, url: profileUrl(username) } : null),
    cover:
      absoluteUrl(firstString(
        video.cover,
        video.originCover,
        video.dynamicCover,
        video.coverUrl,
        video.thumbnail,
        video.poster,
        raw.cover,
        raw.coverUrl,
        raw.thumbnail,
        raw.thumbnailUrl,
        raw.poster,
        raw.image,
        raw.imagePost?.images?.[0]?.imageURL,
        raw.image_post?.images?.[0]?.image_url
      )) || null,
    duration: numberOrNull(video.duration ?? raw.duration) || null,
    width: numberOrNull(video.width ?? raw.width) || null,
    height: numberOrNull(video.height ?? raw.height) || null,
    views: numberOrNull(stats.playCount ?? stats.play_count ?? raw.playCount ?? raw.play_count ?? raw.viewCount),
    likes: numberOrNull(stats.diggCount ?? stats.digg_count ?? raw.diggCount ?? raw.likeCount),
    comments: numberOrNull(stats.commentCount ?? stats.comment_count ?? raw.commentCount),
    shares: numberOrNull(stats.shareCount ?? stats.share_count ?? raw.shareCount),
    saves: numberOrNull(stats.collectCount ?? stats.collect_count ?? raw.collectCount),
    music: music && (music.title || music.id)
      ? {
          id: firstString(music.id) || null,
          title: firstString(music.title),
          author: firstString(music.authorName, music.author),
          cover: absoluteUrl(firstString(music.coverLarge, music.coverMedium, music.coverThumb)) || null,
        }
      : null,
    hashtags: Array.isArray(raw.textExtra || raw.text_extra)
      ? [...new Set((raw.textExtra || raw.text_extra)
          .map((item) => item?.hashtagName || item?.hashtag_name)
          .filter(Boolean))]
      : [...new Set([...description.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((match) => match[1]))],
    url: username
      ? `${SOURCE}/@${encodeURIComponent(username)}/${isPhoto ? "photo" : "video"}/${id}`
      : `${SOURCE}/video/${id}`,
  };
}

function normalizeLive(raw) {
  if (!raw || typeof raw !== "object") return null;
  const ownerRaw = raw.owner || raw.host || raw.user || raw.author || raw.anchor || {};
  const owner = normalizeUser(ownerRaw);
  const username =
    owner?.username ||
    firstString(raw.ownerUniqueId, raw.username, raw.uniqueId).replace(/^@/, "");
  const roomId = firstString(raw.roomId, raw.room_id, raw.liveRoomId, raw.live_room_id);
  const looksLive =
    Boolean(roomId) ||
    raw.isLive === true ||
    raw.is_live === true ||
    /live/i.test(firstString(raw.status, raw.liveStatus, raw.live_status));
  if (!looksLive || !username) return null;

  return {
    roomId: roomId || null,
    title: firstString(raw.title, raw.liveTitle, raw.live_title, raw.description),
    host: owner || { username, url: profileUrl(username) },
    viewers: numberOrNull(
      raw.viewerCount ?? raw.viewer_count ?? raw.userCount ?? raw.user_count ?? raw.watchCount
    ),
    likes: numberOrNull(raw.likeCount ?? raw.like_count ?? raw.diggCount),
    cover:
      absoluteUrl(firstString(raw.cover, raw.coverUrl, raw.cover_url, raw.thumbnail, raw.image)) || null,
    startedAt: (() => {
      const value = numberOrNull(raw.startTime ?? raw.start_time ?? raw.createTime);
      return value ? new Date(value > 10_000_000_000 ? value : value * 1000).toISOString() : null;
    })(),
    url: liveUrl(username),
  };
}

function collectFromJson(value, output, seenObjects = new WeakSet(), depth = 0) {
  if (!value || typeof value !== "object" || depth > 30 || seenObjects.has(value)) return;
  seenObjects.add(value);

  if (!Array.isArray(value)) {
    const user = normalizeUser(
      value.user || value.author || value.owner || value,
      value.stats || value.statistics || {}
    );
    if (user && (value.uniqueId || value.unique_id || value.username || value.user?.uniqueId)) {
      output.users.set(user.username.toLowerCase(), {
        ...(output.users.get(user.username.toLowerCase()) || {}),
        ...Object.fromEntries(Object.entries(user).filter(([, v]) => v !== null && v !== "")),
      });
    }

    const video = normalizeVideo(value);
    if (video && (value.desc !== undefined || value.video || value.author || value.stats)) {
      output.videos.set(video.id, video);
    }

    const live = normalizeLive(value);
    if (live) output.lives.set(live.host.username.toLowerCase(), live);
  }

  for (const child of Object.values(value)) {
    collectFromJson(child, output, seenObjects, depth + 1);
  }
}

function parseAnchors(html, baseUrl = SOURCE) {
  const users = new Map();
  const videos = new Map();
  const lives = new Map();
  const anchorRegex = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let match;

  while ((match = anchorRegex.exec(html))) {
    const href = absoluteUrl(attr(match[1], "href"), baseUrl);
    if (!href) continue;
    const url = new URL(href);
    if (!/(^|\.)tiktok\.com$/i.test(url.hostname)) continue;
    const inner = match[2];
    const text = stripTags(inner).replace(/\n+/g, " ").trim();
    const image = imageFrom(inner, href);

    const liveMatch = url.pathname.match(/^\/@([^/]+)\/live\/?$/i);
    if (liveMatch) {
      const username = decodeURIComponent(liveMatch[1]);
      lives.set(username.toLowerCase(), {
        roomId: null,
        title: text,
        host: { username, nickname: text || username, avatar: image, url: profileUrl(username) },
        viewers: null,
        likes: null,
        cover: image,
        startedAt: null,
        url: liveUrl(username),
      });
      continue;
    }

    const videoMatch = url.pathname.match(/^\/@([^/]+)\/(video|photo)\/(\d+)\/?$/i);
    if (videoMatch) {
      const username = decodeURIComponent(videoMatch[1]);
      const id = videoMatch[3];
      videos.set(id, {
        id,
        type: videoMatch[2].toLowerCase(),
        description: text,
        createdAt: null,
        author: { username, url: profileUrl(username) },
        cover: image,
        duration: null,
        views: null,
        likes: null,
        comments: null,
        shares: null,
        saves: null,
        music: null,
        hashtags: [],
        url: href,
      });
      continue;
    }

    const userMatch = url.pathname.match(/^\/@([^/]+)\/?$/i);
    if (userMatch) {
      const username = decodeURIComponent(userMatch[1]);
      if (!users.has(username.toLowerCase())) {
        users.set(username.toLowerCase(), {
          id: null,
          username,
          nickname: text.replace(new RegExp(`@?${username}`, "i"), "").trim() || username,
          avatar: image,
          verified: /verified|terverifikasi/i.test(inner),
          private: false,
          bio: "",
          bioLink: null,
          following: null,
          followers: null,
          likes: null,
          videos: null,
          isLive: /\blive\b/i.test(text),
          roomId: null,
          url: profileUrl(username),
          liveUrl: liveUrl(username),
        });
      }
    }
  }
  return { users, videos, lives };
}

function mergeMaps(primary, fallback) {
  const merged = new Map(fallback);
  for (const [key, value] of primary) {
    merged.set(key, { ...(merged.get(key) || {}), ...value });
  }
  return merged;
}

function parsePage(html, baseUrl = SOURCE) {
  const fromJson = { users: new Map(), videos: new Map(), lives: new Map() };
  for (const json of embeddedJson(html)) collectFromJson(json, fromJson);
  const fromAnchors = parseAnchors(html, baseUrl);
  return {
    users: [...mergeMaps(fromJson.users, fromAnchors.users).values()],
    videos: [...mergeMaps(fromJson.videos, fromAnchors.videos).values()],
    lives: [...mergeMaps(fromJson.lives, fromAnchors.lives).values()],
  };
}

function parseCompactNumber(value) {
  if (!value) return null;
  const match = String(value).replace(/\s/g, "").match(/([\d.,]+)([kKmMjJtT]?)/);
  if (!match) return null;
  let number = Number(match[1].replace(/\.(?=\d{3}\b)/g, "").replace(",", "."));
  const suffix = match[2].toLowerCase();
  if (suffix === "k") number *= 1_000;
  if (suffix === "m" || suffix === "j" || suffix === "t") number *= 1_000_000;
  return Number.isFinite(number) ? Math.round(number) : null;
}

function statsFromSnippet(text) {
  const value = String(text || "");
  const pick = (patterns) => {
    for (const pattern of patterns) {
      const match = value.match(pattern);
      if (match) return parseCompactNumber(match[1]);
    }
    return null;
  };
  return {
    followers: pick([/([\d.,]+\s*[kKmM]?)\s*(?:Followers|Pengikut|Follower)\b/i]),
    following: pick([/([\d.,]+\s*[kKmM]?)\s*(?:Following|Mengikuti)\b/i]),
    likes: pick([/([\d.,]+\s*[kKmM]?)\s*(?:Likes|Suka)\b/i]),
    comments: pick([/([\d.,]+\s*[kKmM]?)\s*(?:Comments|Komentar)\b/i]),
  };
}

function unwrapSearchHref(href, baseUrl) {
  const absolute = absoluteUrl(href, baseUrl);
  if (!absolute) return null;
  try {
    const url = new URL(absolute);
    const candidates = [
      url.searchParams.get("uddg"),
      url.searchParams.get("ru"),
      url.searchParams.get("url"),
      url.searchParams.get("redirect_url"),
      url.searchParams.get("u"),
    ].filter(Boolean);

    for (const wrapped of candidates) {
      let value = wrapped;
      try {
        value = decodeURIComponent(value);
      } catch {}
      if (/^https?:\/\//i.test(value)) return value;

      // Bing membungkus tujuan di parameter u dengan prefix a1 + base64url.
      const encoded = value.replace(/^a1/, "").replaceAll("-", "+").replaceAll("_", "/");
      try {
        const decoded = Buffer.from(encoded, "base64").toString("utf8");
        if (/^https?:\/\//i.test(decoded)) return decoded;
      } catch {}
    }

    const embedded = decodeURIComponent(absolute).match(
      /https?:\/\/(?:www\.)?tiktok\.com\/@[A-Za-z0-9._-]+(?:\/(?:video|photo)\/\d+|\/live)?/i
    );
    return embedded?.[0] || absolute;
  } catch {
    return absolute;
  }
}

function parseSearchEngine(html, baseUrl) {
  const results = [];
  const seen = new Set();
  const anchorRegex = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = anchorRegex.exec(html))) {
    const href = unwrapSearchHref(attr(match[1], "href"), baseUrl);
    if (!href || !/tiktok\.com\/@/i.test(href)) continue;
    let url;
    try {
      url = new URL(href);
    } catch {
      continue;
    }
    if (!/(^|\.)tiktok\.com$/i.test(url.hostname)) continue;
    const clean = `${SOURCE}${url.pathname}`;
    if (seen.has(clean)) continue;
    seen.add(clean);
    const after = html.slice(match.index, match.index + 2500);
    const snippetHtml =
      after.match(/class="[^"]*(?:result__snippet|b_caption|b_snippet)[^"]*"[^>]*>([\s\S]*?)<\/(?:a|p|div)>/i)?.[1] ||
      after.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] ||
      "";
    results.push({
      title: stripTags(match[2]).replace(/\n+/g, " ").trim(),
      snippet: stripTags(snippetHtml).replace(/\n+/g, " ").trim(),
      url: clean,
    });
  }
  return results;
}

function indexedResultsToTikTok(results) {
  const users = new Map();
  const videos = new Map();
  const lives = new Map();

  for (const result of results) {
    const url = new URL(result.url);
    const stats = statsFromSnippet(`${result.title} ${result.snippet}`);
    const liveMatch = url.pathname.match(/^\/@([^/]+)\/live\/?$/i);
    const videoMatch = url.pathname.match(/^\/@([^/]+)\/(video|photo)\/(\d+)\/?$/i);
    const userMatch = url.pathname.match(/^\/@([^/]+)\/?$/i);

    if (liveMatch) {
      const username = decodeURIComponent(liveMatch[1]);
      lives.set(username.toLowerCase(), {
        roomId: null,
        title: result.title.replace(/\s*\|\s*TikTok.*$/i, ""),
        host: { username, nickname: username, url: profileUrl(username) },
        viewers: null,
        likes: stats.likes,
        cover: null,
        startedAt: null,
        url: liveUrl(username),
        source: "search-index",
        verifiedCurrent: false,
      });
    } else if (videoMatch) {
      const username = decodeURIComponent(videoMatch[1]);
      const id = videoMatch[3];
      videos.set(id, {
        id,
        type: videoMatch[2].toLowerCase(),
        description: result.snippet || result.title,
        createdAt: null,
        author: { username, url: profileUrl(username) },
        cover: null,
        duration: null,
        views: null,
        likes: stats.likes,
        comments: stats.comments,
        shares: null,
        saves: null,
        music: null,
        hashtags: [],
        url: result.url,
        source: "search-index",
      });
    } else if (userMatch) {
      const username = decodeURIComponent(userMatch[1]);
      users.set(username.toLowerCase(), {
        id: null,
        username,
        nickname: result.title.replace(/\s+on TikTok.*$/i, "").replace(/\s*\(@[^)]+\).*$/, "").trim() || username,
        avatar: null,
        verified: false,
        private: false,
        bio: result.snippet,
        bioLink: null,
        following: stats.following,
        followers: stats.followers,
        likes: stats.likes,
        videos: null,
        isLive: false,
        roomId: null,
        url: profileUrl(username),
        liveUrl: liveUrl(username),
        source: "search-index",
      });
    }
  }
  return {
    users: [...users.values()],
    videos: [...videos.values()],
    lives: [...lives.values()],
  };
}

async function fallbackSearch(query, type = "top") {
  const q = String(query).trim();
  const queries = {
    top: `site:tiktok.com/@ ${q}`,
    user: `site:tiktok.com/@ ${q} TikTok followers`,
    users: `site:tiktok.com/@ ${q} TikTok followers`,
    video: `site:tiktok.com/@ ${q} "/video/"`,
    videos: `site:tiktok.com/@ ${q} "/video/"`,
    live: `site:tiktok.com/@ ${q} "/live" TikTok LIVE`,
    photo: `site:tiktok.com/@ ${q} "/photo/"`,
    photos: `site:tiktok.com/@ ${q} "/photo/"`,
  };
  const searchQuery = queries[String(type).toLowerCase()] || queries.top;
  const engineUrls = [
    ["bing", `https://www.bing.com/search?q=${encodeURIComponent(searchQuery)}&setlang=id&cc=ID`],
    ["qwant", `https://lite.qwant.com/?q=${encodeURIComponent(searchQuery)}&t=web&locale=id_ID&l=id`],
    ["yandex", `https://yandex.com/search/?text=${encodeURIComponent(searchQuery)}`],
    ["yahoo", `https://search.yahoo.com/search?p=${encodeURIComponent(searchQuery)}`],
    ["mojeek", `https://www.mojeek.com/search?q=${encodeURIComponent(searchQuery)}&dlen=511`],
    ["duckduckgo-lite", `https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(searchQuery)}&kl=id-id`],
    ["duckduckgo-html", `https://html.duckduckgo.com/html/?q=${encodeURIComponent(searchQuery)}&kl=id-id`],
    ["brave", `https://search.brave.com/search?q=${encodeURIComponent(searchQuery)}&source=web&country=id`],
    ["ecosia", `https://www.ecosia.org/search?q=${encodeURIComponent(searchQuery)}`],
  ];
  const attempts = engineUrls.map(([engine, url]) => async () => {
    const page = await fetchText(url, { referer: new URL(url).origin + "/" });
    const results = parseSearchEngine(page.text, page.finalUrl);
    if (!results.length && /anomaly-modal|captcha|verify you are human|bot check/i.test(page.text)) {
      throw new Error(`${engine}: captcha`);
    }
    return { engine, results };
  });

  const errors = [];
  for (let i = 0; i < attempts.length; i++) {
    try {
      const found = await attempts[i]();
      const parsed = indexedResultsToTikTok(found.results);
      if (parsed.users.length || parsed.videos.length || parsed.lives.length) {
        return { ...parsed, engine: found.engine, errors };
      }
      errors.push(`${found.engine}: kosong`);
    } catch (error) {
      const cause = error.cause?.code || error.cause?.message || "";
      errors.push(`${engineUrls[i][0]}: ${error.message}${cause ? ` (${cause})` : ""}`);
    }
  }
  return { users: [], videos: [], lives: [], engine: null, errors };
}

function mergeUnique(primary, fallback, keyFn) {
  const map = new Map();
  for (const item of [...fallback, ...primary]) {
    const key = keyFn(item);
    map.set(key, { ...(map.get(key) || {}), ...item });
  }
  return [...map.values()];
}

async function search(query, { type = "top", limit = 30 } = {}) {
  const normalizedType = String(type).toLowerCase();
  const url = searchUrl(query, normalizedType);
  const page = await fetchPage(url, { cacheMs: 0, retries: 2 });
  let parsed = parsePage(page.html, page.finalUrl);
  const max = Math.max(1, Number(limit) || 30);
  const relevantEmpty =
    normalizedType === "user" || normalizedType === "users"
      ? !parsed.users.length
      : normalizedType === "video" || normalizedType === "videos"
        ? !parsed.videos.length
        : normalizedType === "live"
          ? !parsed.lives.length
          : normalizedType === "photo" || normalizedType === "photos"
            ? !parsed.videos.some((video) => video.type === "photo")
            : !parsed.users.length && !parsed.videos.length && !parsed.lives.length;

  let fallback = null;
  if (page.blocked || relevantEmpty) {
    fallback = await fallbackSearch(query, normalizedType);
    parsed = {
      users: mergeUnique(parsed.users, fallback.users, (item) => item.username.toLowerCase()),
      videos: mergeUnique(parsed.videos, fallback.videos, (item) => item.id),
      lives: mergeUnique(parsed.lives, fallback.lives, (item) => item.host.username.toLowerCase()),
    };

    // Search LIVE dari indeks bisa basi. Bila kosong, saring LIVE discovery saat ini.
    if (normalizedType === "live" && !parsed.lives.length) {
      const discovery = await liveDiscovery({ limit: 50 }).catch(() => null);
      const needle = String(query).trim().toLowerCase();
      const current = (discovery?.lives || []).filter((live) =>
        `${live.title || ""} ${live.host?.username || ""} ${live.host?.nickname || ""}`
          .toLowerCase()
          .includes(needle)
      );
      if (current.length) {
        parsed.lives = current.map((live) => ({ ...live, verifiedCurrent: true }));
        fallback.engine = fallback.engine || "tiktok-live-discovery";
      }
    }
  }

  if (normalizedType === "photo" || normalizedType === "photos") {
    parsed.videos = parsed.videos.filter((video) => video.type === "photo");
  }

  return {
    query: String(query).trim(),
    type: normalizedType,
    url: page.finalUrl,
    blocked: page.blocked,
    fallbackUsed: Boolean(fallback?.engine),
    fallbackEngine: fallback?.engine || null,
    fallbackErrors: fallback?.errors || [],
    total: {
      users: parsed.users.length,
      videos: parsed.videos.length,
      lives: parsed.lives.length,
    },
    users: parsed.users.slice(0, max),
    videos: parsed.videos.slice(0, max),
    lives: parsed.lives.slice(0, max),
    note: page.blocked
      ? fallback?.engine
        ? `TikTok menampilkan ${page.blocked}; hasil dilengkapi dari indeks ${fallback.engine} dan bisa tidak real-time.`
        : `TikTok menampilkan ${page.blocked}; fallback pencarian juga kosong/gagal dan captcha tidak dibypass.`
      : null,
  };
}

const searchUsers = (query, options = {}) => search(query, { ...options, type: "user" });
const searchVideos = (query, options = {}) => search(query, { ...options, type: "video" });
const searchLive = (query, options = {}) => search(query, { ...options, type: "live" });
const searchPhotos = (query, options = {}) => search(query, { ...options, type: "photo" });

async function profileFallback(username) {
  const result = { user: null, videos: [], oembed: null, engine: null, errors: [] };
  try {
    const url = `${SOURCE}/oembed?url=${encodeURIComponent(profileUrl(username))}`;
    const page = await fetchText(url, { referer: `${SOURCE}/` });
    result.oembed = JSON.parse(page.text);
  } catch (error) {
    result.errors.push(`oembed: ${error.message}`);
  }

  const indexedUser = await fallbackSearch(`"@${username}"`, "user");
  result.engine = indexedUser.engine;
  result.errors.push(...indexedUser.errors);
  result.user =
    indexedUser.users.find((user) => user.username.toLowerCase() === username.toLowerCase()) || null;

  const indexedVideos = await fallbackSearch(`"@${username}"`, "video");
  result.engine = result.engine || indexedVideos.engine;
  result.errors.push(...indexedVideos.errors);
  result.videos = indexedVideos.videos.filter(
    (video) => video.author?.username?.toLowerCase() === username.toLowerCase()
  );
  return result;
}

function metaContent(html, key) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`, "i"),
  ];
  for (const pattern of patterns) {
    const match = String(html || "").match(pattern);
    if (match) return decodeEntities(match[1]);
  }
  return "";
}

function mergeVideo(base, extra) {
  if (!extra) return base;
  const merged = { ...base };
  for (const [key, value] of Object.entries(extra)) {
    if (
      merged[key] === null ||
      merged[key] === "" ||
      merged[key] === 0 ||
      (Array.isArray(merged[key]) && !merged[key].length)
    ) {
      if (value !== null && value !== "" && value !== 0) merged[key] = value;
    }
  }
  return merged;
}

async function enrichVideo(video, username) {
  const sparse = [video.cover, video.duration, video.likes, video.comments, video.shares, video.music]
    .some((value) => value === null || value === "");
  if (!sparse) return video;

  let enriched = { ...video };
  const urls = [
    `${video.url}?lang=en`,
    `${video.url}?is_from_webapp=1&sender_device=pc`,
    `https://m.tiktok.com/@${encodeURIComponent(username)}/video/${video.id}`,
    `${SOURCE}/player/v1/${video.id}?description=1&music_info=1`,
    `${SOURCE}/embed/v2/${video.id}`,
    video.url,
  ];

  for (const url of urls) {
    try {
      const page = await fetchPage(url, { cacheMs: 0, retries: 2 });
      const parsed = parsePage(page.html, page.finalUrl);
      const found = parsed.videos.find((item) => item.id === video.id);
      enriched = mergeVideo(enriched, found);
      enriched = mergeVideo(enriched, {
        cover: metaContent(page.html, "og:image") || metaContent(page.html, "twitter:image") || null,
        description: metaContent(page.html, "og:description") || null,
      });
      if (enriched.cover && enriched.likes !== null && enriched.comments !== null && enriched.music) break;
    } catch {
      // Sumber berikutnya masih dicoba.
    }
  }

  return {
    ...enriched,
    author: enriched.author || { username, url: profileUrl(username) },
  };
}

async function enrichVideos(videos, username) {
  let result = [];
  for (const video of videos) {
    result.push(await enrichVideo(video, username));
    await sleep(350);
  }

  const sparseIndexes = result
    .map((video, index) => [video, index])
    .filter(([video]) => video.likes === null || video.comments === null || !video.music)
    .map(([, index]) => index);

  if (sparseIndexes.length) {
    await sleep(1500);
    for (const index of sparseIndexes) {
      result[index] = await enrichVideo(result[index], username);
      await sleep(500);
    }
  }
  return result;
}

async function profile(input, { limit = 30 } = {}) {
  const username = cleanUsername(input);
  const page = await fetchPage(profileUrl(username));
  const parsed = parsePage(page.html, page.finalUrl);
  let exact =
    parsed.users.find((user) => user.username.toLowerCase() === username.toLowerCase()) || {};
  const title = metaContent(page.html, "og:title");
  const description = metaContent(page.html, "og:description");
  const image = metaContent(page.html, "og:image");
  let videos = parsed.videos
    .filter((video) => !video.author?.username || video.author.username.toLowerCase() === username.toLowerCase())
    .slice(0, Math.max(1, Number(limit) || 30));

  const sources = ["profile-page"];
  const sourceErrors = [];
  if (page.blocked || exact.followers == null || videos.length < 10) {
    try {
      const embedPage = await fetchPage(`${SOURCE}/embed/@${encodeURIComponent(username)}`);
      const embedParsed = parsePage(embedPage.html, embedPage.finalUrl);
      const embedUser =
        embedParsed.users.find((user) => user.username.toLowerCase() === username.toLowerCase()) || {};
      exact = {
        ...embedUser,
        ...Object.fromEntries(Object.entries(exact).filter(([, value]) => value !== null && value !== "")),
      };
      const embedVideos = embedParsed.videos
        .filter((video) => !video.author?.username || video.author.username.toLowerCase() === username.toLowerCase())
        .map((video) => ({
          ...video,
          author: video.author || { username, url: profileUrl(username) },
          url: video.url.includes("/@")
            ? video.url
            : `${SOURCE}/@${encodeURIComponent(username)}/${video.type}/${video.id}`,
          source: "profile-embed",
        }));
      videos = mergeUnique(videos, embedVideos, (video) => video.id)
        .slice(0, Math.max(1, Number(limit) || 30));
      if (embedVideos.length || Object.keys(embedUser).length) sources.push("profile-embed");
      if (embedPage.blocked) sourceErrors.push(`profile-embed: ${embedPage.blocked}`);
    } catch (error) {
      const cause = error.cause?.code || error.cause?.message || "";
      sourceErrors.push(`profile-embed: ${error.message}${cause ? ` (${cause})` : ""}`);
    }
  }

  videos = videos.map((video) => ({
    ...video,
    author: video.author || { username, url: profileUrl(username) },
    url: video.url.includes("/@")
      ? video.url
      : `${SOURCE}/@${encodeURIComponent(username)}/${video.type}/${video.id}`,
  }));

  const beforeEnrich = JSON.stringify(videos);
  videos = await enrichVideos(videos, username);
  if (JSON.stringify(videos) !== beforeEnrich) sources.push("video-pages");

  let fallback = null;
  if (page.blocked || exact.followers == null || !videos.length) {
    fallback = await profileFallback(username);
    exact = { ...(fallback.user || {}), ...Object.fromEntries(
      Object.entries(exact).filter(([, value]) => value !== null && value !== "")
    ) };
    if (fallback.oembed?.author_name && !exact.nickname) {
      exact.nickname = fallback.oembed.author_name;
    }
    videos = mergeUnique(videos, fallback.videos, (video) => video.id)
      .slice(0, Math.max(1, Number(limit) || 30));
  }
  const live = parsed.lives.find(
    (item) => item.host?.username?.toLowerCase() === username.toLowerCase()
  );

  return {
    username,
    nickname: exact.nickname || title.replace(/\s*\(@[^)]+\).*$/, "").trim() || username,
    id: exact.id || null,
    secUid: exact.secUid || null,
    avatar: exact.avatar || absoluteUrl(image) || null,
    verified: Boolean(exact.verified),
    private: Boolean(exact.private),
    bio: exact.bio || description,
    bioLink: exact.bioLink || null,
    region: exact.region || null,
    following: exact.following ?? null,
    followers: exact.followers ?? null,
    likes: exact.likes ?? null,
    videoCount: exact.videos ?? null,
    friends: exact.friends ?? null,
    isLive: Boolean(exact.isLive || live),
    roomId: exact.roomId || live?.roomId || null,
    url: profileUrl(username),
    liveUrl: liveUrl(username),
    videos,
    blocked: page.blocked,
    sources: [
      ...sources,
      ...(fallback?.oembed ? ["oembed"] : []),
      ...(fallback?.engine ? [`search-index:${fallback.engine}`] : []),
    ],
    sourceErrors,
    fallbackUsed: Boolean(fallback && (fallback.oembed || fallback.engine)),
    fallbackEngine: fallback?.engine || (fallback?.oembed ? "oembed" : null),
    fallbackErrors: fallback?.errors || [],
    note: page.blocked
      ? fallback && (fallback.oembed || fallback.engine)
        ? `TikTok menampilkan ${page.blocked}; profil dilengkapi dari oEmbed/indeks pencarian dan statistik bisa tidak real-time.`
        : `TikTok menampilkan ${page.blocked}; fallback juga gagal dan captcha tidak dibypass.`
      : null,
  };
}

async function stalk(input, options = {}) {
  const data = await profile(input, options);
  const videos = data.videos;
  const totals = videos.reduce(
    (sum, video) => ({
      views: sum.views + (video.views || 0),
      likes: sum.likes + (video.likes || 0),
      comments: sum.comments + (video.comments || 0),
      shares: sum.shares + (video.shares || 0),
    }),
    { views: 0, likes: 0, comments: 0, shares: 0 }
  );
  const countTop = (values) => {
    const counts = new Map();
    for (const value of values.filter(Boolean)) counts.set(value, (counts.get(value) || 0) + 1);
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, count]) => ({ name, count }));
  };
  const dates = videos.map((video) => video.createdAt).filter(Boolean).sort();
  const average = (value) => videos.length ? Math.round(value / videos.length) : 0;

  return {
    ...data,
    summary: {
      sampledVideos: videos.length,
      sampledTotals: {
        ...totals,
        saves: videos.reduce((sum, video) => sum + (video.saves || 0), 0),
      },
      sampledAverages: {
        views: average(totals.views),
        likes: average(totals.likes),
        comments: average(totals.comments),
        shares: average(totals.shares),
      },
      engagementRateByViews: totals.views
        ? Number((((totals.likes + totals.comments + totals.shares) / totals.views) * 100).toFixed(2))
        : null,
      followerFollowingRatio: data.followers && data.following
        ? Number((data.followers / data.following).toFixed(2))
        : null,
      likesPerFollower: data.likes && data.followers
        ? Number((data.likes / data.followers).toFixed(2))
        : null,
      oldestSampledVideoAt: dates[0] || null,
      newestSampledVideoAt: dates[dates.length - 1] || null,
      topHashtags: countTop(videos.flatMap((video) => video.hashtags || [])),
      topMusic: countTop(videos.map((video) => video.music?.title)),
      latestVideo: videos[0] || null,
      topVideoByViews: [...videos].sort((a, b) => (b.views || 0) - (a.views || 0))[0] || null,
      topVideoByLikes: [...videos].sort((a, b) => (b.likes || 0) - (a.likes || 0))[0] || null,
      topVideoByComments: [...videos].sort((a, b) => (b.comments || 0) - (a.comments || 0))[0] || null,
      topVideoByShares: [...videos].sort((a, b) => (b.shares || 0) - (a.shares || 0))[0] || null,
    },
  };
}

async function profileVideos(input, options = {}) {
  const data = await profile(input, options);
  return {
    username: data.username,
    url: data.url,
    blocked: data.blocked,
    total: data.videos.length,
    videos: data.videos,
  };
}

async function liveDiscovery({ limit = 30 } = {}) {
  const page = await fetchPage(`${SOURCE}/live`);
  const parsed = parsePage(page.html, page.finalUrl);
  return {
    url: page.finalUrl,
    blocked: page.blocked,
    total: parsed.lives.length,
    lives: parsed.lives.slice(0, Math.max(1, Number(limit) || 30)),
    users: parsed.users.slice(0, Math.max(1, Number(limit) || 30)),
    note: page.blocked ? `TikTok menampilkan ${page.blocked}; hasil bisa tidak lengkap.` : null,
  };
}

async function liveRoom(input) {
  const username = cleanUsername(input);
  const page = await fetchPage(liveUrl(username));
  const parsed = parsePage(page.html, page.finalUrl);
  const live = parsed.lives.find(
    (item) => item.host?.username?.toLowerCase() === username.toLowerCase()
  );
  const title = metaContent(page.html, "og:title") || stripTags(page.html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "");
  const indicatesLive = /sedang live|is live|tiktok live/i.test(title);
  return {
    username,
    isLive: Boolean(live || indicatesLive),
    roomId: live?.roomId || null,
    title: live?.title || title,
    host: live?.host || { username, url: profileUrl(username) },
    viewers: live?.viewers ?? null,
    likes: live?.likes ?? null,
    cover: live?.cover || absoluteUrl(metaContent(page.html, "og:image")) || null,
    startedAt: live?.startedAt || null,
    url: liveUrl(username),
    recommendations: parsed.lives
      .filter((item) => item.host?.username?.toLowerCase() !== username.toLowerCase())
      .slice(0, 20),
    blocked: page.blocked,
    note: page.blocked
      ? `TikTok menampilkan ${page.blocked}; status live bisa tidak lengkap dan tidak dibypass.`
      : null,
  };
}

async function checkLive(input) {
  const room = await liveRoom(input);
  return {
    username: room.username,
    isLive: room.isLive,
    title: room.title,
    viewers: room.viewers,
    url: room.url,
    blocked: room.blocked,
  };
}

async function watch(input, { intervalSeconds = 300, onUpdate, signal } = {}) {
  const username = cleanUsername(input);
  const interval = Math.max(60, Number(intervalSeconds) || 300);
  let previous = null;

  while (!signal?.aborted) {
    cache.delete(liveUrl(username));
    cache.delete(profileUrl(username));
    const [live, account] = await Promise.all([
      checkLive(username),
      profile(username, { limit: 5 }).catch((error) => ({ error: error.message })),
    ]);
    const current = {
      username,
      checkedAt: new Date().toISOString(),
      isLive: live.isLive,
      live,
      followers: account.followers ?? null,
      likes: account.likes ?? null,
      latestVideoId: account.videos?.[0]?.id || null,
      blocked: live.blocked || account.blocked || null,
    };
    const changed =
      !previous ||
      previous.isLive !== current.isLive ||
      previous.latestVideoId !== current.latestVideoId ||
      previous.followers !== current.followers;
    if (changed && typeof onUpdate === "function") await onUpdate(current, previous);
    previous = current;
    await sleep(interval * 1000);
  }
  return previous;
}

const actions = {
  stalk: {
    description: "Stalk profil publik TikTok lengkap",
    sampleInput: { username: "tiktok", limit: 10 },
    run: ({ username, input, limit }) => stalk(username || input, { limit }),
  },
};

async function runAction(name, input = {}) {
  if (name !== "stalk") {
    return {
      ok: false,
      status: 400,
      creator: CREATOR,
      source: SOURCE,
      data: { message: "file ini khusus stalk aja" },
    };
  }
  try {
    return {
      ok: true,
      status: 200,
      creator: CREATOR,
      source: SOURCE,
      data: await stalk(input.username || input.input, { limit: input.limit }),
    };
  } catch (error) {
    return {
      ok: false,
      status: 500,
      creator: CREATOR,
      source: SOURCE,
      data: { message: error.message },
    };
  }
}

async function main(argv) {
  if (!argv.length || ["help", "-h", "--help"].includes(argv[0])) {
    console.log([
      "TikTok Stalk Profile — Sinjuganteng",
      "",
      "node stalk-tiktok.js @tiktok",
      "node stalk-tiktok.js @tiktok --limit 10",
      "node stalk-tiktok.js stalk @tiktok --limit 10",
    ].join("\n"));
    return;
  }

  const args = argv[0] === "stalk" ? argv.slice(1) : argv;
  const username = args.find((arg) => !arg.startsWith("--"));
  const limitIndex = args.findIndex((arg) => arg === "--limit" || arg.startsWith("--limit="));
  let limit = 10;
  if (limitIndex >= 0) {
    limit = args[limitIndex].includes("=")
      ? Number(args[limitIndex].split("=", 2)[1])
      : Number(args[limitIndex + 1]);
  }

  const result = await runAction("stalk", { username, limit });
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}

if (require.main === module) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(JSON.stringify({
      ok: false,
      status: 500,
      creator: CREATOR,
      source: SOURCE,
      data: { message: error.message },
    }, null, 2));
    process.exitCode = 1;
  });
}

module.exports = {
  creator: CREATOR,
  source: SOURCE,
  actions,
  runAction,
  stalk,
};
