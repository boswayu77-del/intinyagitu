"use strict";

/*
 - Name = YouTube Scrape
 - Creator = Sinjuganteng

  YouTube public monitor/scraper versi Node.js
  - Tanpa dependency npm, tanpa API key, tanpa login
  - Hanya data publik: profil channel, video terbaru, search, live
  - Bukan untuk data privat, lokasi, aktivitas pribadi, atau bypass captcha

  CLI:
    node youtube-monitor.js search "lofi" --limit 10
    node youtube-monitor.js search "lofi" --live
    node youtube-monitor.js channel @LofiGirl
    node youtube-monitor.js videos @LofiGirl --limit 10
    node youtube-monitor.js live @LofiGirl
    node youtube-monitor.js stalk @LofiGirl
    node youtube-monitor.js watch @LofiGirl --interval 300

  Module:
    const yt = require("./youtube-monitor");
    const hasil = await yt.searchVideos("lofi", { liveOnly: true });
    const akun = await yt.stalkChannel("@LofiGirl");
*/

const BASE = "https://www.youtube.com";
const LIVE_FILTER = "EgJAAQ=="; // filter Live pada halaman hasil pencarian
const cache = new Map();

async function fetchText(url, { cacheMs = 60_000 } = {}) {
  const cached = cache.get(url);
  if (cached && Date.now() - cached.time < cacheMs) return cached.value;

  const response = await fetch(url, {
    redirect: "follow",
    headers: {
      "user-agent":
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 " +
        "(KHTML, like Gecko) Chrome/131.0 Safari/537.36",
      "accept-language": "id-ID,id;q=0.9,en;q=0.8",
      accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
  });

  const text = await response.text();
  if (response.status === 429) {
    throw new Error("YouTube membatasi request (429). Tunggu dulu, jangan spam polling.");
  }
  if (!response.ok) throw new Error(`YouTube HTTP ${response.status}: ${url}`);
  if (/automated queries/i.test(text)) {
    throw new Error("IP/jaringan kena blokir automated queries dari Google. Tunggu atau ganti jaringan; kode ini tidak membypass-nya.");
  }
  if (/captcha|unusual traffic|consent\.youtube\.com/i.test(text) && !text.includes("ytInitialData")) {
    throw new Error("YouTube menampilkan captcha/consent. Kode ini tidak membypass-nya.");
  }

  const value = { text, finalUrl: response.url };
  cache.set(url, { time: Date.now(), value });
  return value;
}

function extractJsonAfter(html, markers) {
  for (const marker of markers) {
    let index = html.indexOf(marker);
    while (index !== -1) {
      const start = html.indexOf("{", index + marker.length);
      if (start === -1) break;
      let depth = 0;
      let inString = false;
      let escaped = false;
      for (let i = start; i < html.length; i++) {
        const ch = html[i];
        if (inString) {
          if (escaped) escaped = false;
          else if (ch === "\\") escaped = true;
          else if (ch === '"') inString = false;
          continue;
        }
        if (ch === '"') inString = true;
        else if (ch === "{") depth++;
        else if (ch === "}") {
          depth--;
          if (depth === 0) {
            try {
              return JSON.parse(html.slice(start, i + 1));
            } catch {
              break;
            }
          }
        }
      }
      index = html.indexOf(marker, index + marker.length);
    }
  }
  return null;
}

function initialData(html) {
  return extractJsonAfter(html, [
    "var ytInitialData =",
    "ytInitialData =",
    'window["ytInitialData"] =',
  ]);
}

function playerResponse(html) {
  return extractJsonAfter(html, [
    "var ytInitialPlayerResponse =",
    "ytInitialPlayerResponse =",
  ]);
}

function walk(value, visit, seen = new Set()) {
  if (!value || typeof value !== "object" || seen.has(value)) return;
  seen.add(value);
  visit(value);
  for (const child of Object.values(value)) walk(child, visit, seen);
}

function textOf(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value.simpleText === "string") return value.simpleText;
  if (typeof value.content === "string") return value.content;
  if (Array.isArray(value.runs)) return value.runs.map((run) => run.text || "").join("");
  if (Array.isArray(value)) return value.map(textOf).filter(Boolean).join(" ");
  return "";
}

function allTexts(value) {
  const texts = [];
  walk(value, (node) => {
    if (typeof node.simpleText === "string") texts.push(node.simpleText);
    if (typeof node.content === "string" && node.content.length < 300) texts.push(node.content);
    if (typeof node.label === "string") texts.push(node.label);
    if (typeof node.text === "string" && node.text.length < 300) texts.push(node.text);
  });
  return [...new Set(texts.map((x) => x.trim()).filter(Boolean))];
}

function bestThumbnail(thumbnails) {
  if (!Array.isArray(thumbnails) || !thumbnails.length) return null;
  return [...thumbnails].sort((a, b) => (b.width || 0) - (a.width || 0))[0]?.url || null;
}

function thumbnailFrom(node) {
  let found = null;
  walk(node, (child) => {
    if (!found && Array.isArray(child.thumbnails)) found = bestThumbnail(child.thumbnails);
    if (!found && Array.isArray(child.sources)) found = bestThumbnail(child.sources);
  });
  return found;
}

function channelRefFrom(node) {
  let result = { channelId: null, channelName: "", channelUrl: null };
  walk(node, (child) => {
    const endpoint = child.browseEndpoint || child.navigationEndpoint?.browseEndpoint;
    if (!result.channelId && endpoint?.browseId?.startsWith("UC")) {
      result.channelId = endpoint.browseId;
      result.channelUrl = endpoint.canonicalBaseUrl
        ? BASE + endpoint.canonicalBaseUrl
        : `${BASE}/channel/${endpoint.browseId}`;
    }
  });
  return result;
}

function parseVideoRenderer(video) {
  if (!video?.videoId) return null;
  const badges = (video.badges || [])
    .map((badge) => textOf(badge.metadataBadgeRenderer?.label) || badge.metadataBadgeRenderer?.style || "")
    .filter(Boolean);
  const viewText = textOf(video.viewCountText) || textOf(video.shortViewCountText);
  const overlays = allTexts(video.thumbnailOverlays || []);
  const isLive =
    badges.some((x) => /live/i.test(x)) ||
    overlays.some((x) => /^live$/i.test(x)) ||
    /watching|menonton/i.test(viewText);
  const channel = channelRefFrom(video.ownerText || video.longBylineText || video.shortBylineText || {});

  return {
    type: "video",
    videoId: video.videoId,
    title: textOf(video.title),
    url: `${BASE}/watch?v=${video.videoId}`,
    thumbnail: thumbnailFrom(video.thumbnail),
    channelName:
      textOf(video.ownerText) || textOf(video.longBylineText) || textOf(video.shortBylineText),
    channelId: channel.channelId,
    channelUrl: channel.channelUrl,
    publishedText: textOf(video.publishedTimeText),
    durationText: textOf(video.lengthText),
    viewText,
    isLive,
    badges,
  };
}

function parseLockup(lockup) {
  const videoId = lockup?.contentId;
  if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return null;
  if (lockup.contentType && !/VIDEO|SHORT/i.test(lockup.contentType)) return null;

  const metadata = lockup.metadata?.lockupMetadataViewModel;
  const texts = allTexts(lockup);
  const title = textOf(metadata?.title) || texts[0] || "";
  const viewText = texts.find((x) => /views|watching|ditonton|menonton/i.test(x)) || "";
  const publishedText = texts.find((x) => /ago|yang lalu|streamed|premiered/i.test(x)) || "";
  const durationText = texts.find((x) => /^\d{1,2}:\d{2}(:\d{2})?$/.test(x)) || "";
  const handle = texts.find((x) => /^@[A-Za-z0-9._-]+$/.test(x)) || "";
  const channel = channelRefFrom(lockup);
  const isLive = texts.some((x) => /^live$/i.test(x)) || /watching|menonton/i.test(viewText);

  return {
    type: "video",
    videoId,
    title,
    url: `${BASE}/watch?v=${videoId}`,
    thumbnail: thumbnailFrom(lockup.contentImage || lockup),
    channelName: handle,
    channelId: channel.channelId,
    channelUrl: channel.channelUrl || (handle ? `${BASE}/${handle}` : null),
    publishedText,
    durationText,
    viewText,
    isLive,
    badges: isLive ? ["LIVE"] : [],
  };
}

function parseVideos(data, limit = 20) {
  const videos = [];
  const seen = new Set();
  const add = (video) => {
    if (video?.videoId && !seen.has(video.videoId) && videos.length < limit) {
      seen.add(video.videoId);
      videos.push(video);
    }
  };

  walk(data, (node) => {
    if (node.videoRenderer) add(parseVideoRenderer(node.videoRenderer));
    if (node.gridVideoRenderer) add(parseVideoRenderer(node.gridVideoRenderer));
    if (node.compactVideoRenderer) add(parseVideoRenderer(node.compactVideoRenderer));
    if (node.lockupViewModel) add(parseLockup(node.lockupViewModel));
    if (node.reelItemRenderer?.videoId) {
      const reel = node.reelItemRenderer;
      add({
        type: "short",
        videoId: reel.videoId,
        title: textOf(reel.headline),
        url: `${BASE}/shorts/${reel.videoId}`,
        thumbnail: thumbnailFrom(reel.thumbnail),
        channelName: "",
        channelId: null,
        channelUrl: null,
        publishedText: "",
        durationText: "",
        viewText: textOf(reel.viewCountText),
        isLive: false,
        badges: ["SHORTS"],
      });
    }
  });
  return videos;
}

function parseChannels(data, limit = 20) {
  const channels = [];
  const seen = new Set();
  walk(data, (node) => {
    const channel = node.channelRenderer;
    if (!channel?.channelId || seen.has(channel.channelId) || channels.length >= limit) return;
    seen.add(channel.channelId);
    const canonical = channel.navigationEndpoint?.browseEndpoint?.canonicalBaseUrl;
    channels.push({
      type: "channel",
      channelId: channel.channelId,
      name: textOf(channel.title),
      handle: canonical?.startsWith("/@") ? canonical.slice(1) : "",
      url: canonical ? BASE + canonical : `${BASE}/channel/${channel.channelId}`,
      avatar: thumbnailFrom(channel.thumbnail),
      subscribersText: textOf(channel.subscriberCountText),
      videoCountText: textOf(channel.videoCountText),
      description: textOf(channel.descriptionSnippet),
    });
  });
  return channels;
}

async function searchYouTube(query, { limit = 20, liveOnly = false } = {}) {
  if (!String(query || "").trim()) throw new Error("query wajib diisi");
  const params = new URLSearchParams({ search_query: query });
  if (liveOnly) params.set("sp", LIVE_FILTER);
  const url = `${BASE}/results?${params}`;
  const { text } = await fetchText(url);
  const data = initialData(text);
  if (!data) throw new Error("ytInitialData tidak ditemukan di halaman search");
  return {
    query,
    liveOnly,
    url,
    videos: parseVideos(data, limit),
    channels: liveOnly ? [] : parseChannels(data, limit),
  };
}

async function searchVideos(query, options = {}) {
  return (await searchYouTube(query, options)).videos;
}

async function searchLive(query, options = {}) {
  const videos = await searchVideos(query, { ...options, liveOnly: true });
  return videos.filter((video) => video.isLive);
}

async function searchChannels(query, options = {}) {
  return (await searchYouTube(query, options)).channels;
}

function normalizeChannelInput(input) {
  const value = String(input || "").trim();
  if (!value) throw new Error("channel wajib diisi, contoh @LofiGirl");
  if (/^UC[A-Za-z0-9_-]{20,}$/.test(value)) return `${BASE}/channel/${value}`;
  if (/^@[A-Za-z0-9._-]+$/.test(value)) return `${BASE}/${value}`;
  if (/^https?:\/\//i.test(value)) {
    const url = new URL(value);
    if (!/(^|\.)youtube\.com$/i.test(url.hostname)) throw new Error("URL harus youtube.com");
    const parts = url.pathname.split("/").filter(Boolean);
    if (!parts.length) throw new Error("URL channel tidak valid");
    if (parts[0].startsWith("@")) return `${BASE}/${parts[0]}`;
    if (["channel", "c", "user"].includes(parts[0]) && parts[1]) {
      return `${BASE}/${parts[0]}/${parts[1]}`;
    }
    throw new Error("URL channel tidak dikenali");
  }
  return `${BASE}/@${value.replace(/^@/, "")}`;
}

function metaContent(html, property) {
  const patterns = [
    new RegExp(`<meta[^>]+property=["']${property}["'][^>]+content=["']([^"']*)`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+property=["']${property}["']`, "i"),
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) return match[1].replaceAll("&amp;", "&");
  }
  return "";
}

function parseChannelProfile(data, html, requestedUrl) {
  let metadata = null;
  let header = null;
  walk(data, (node) => {
    if (!metadata && node.channelMetadataRenderer) metadata = node.channelMetadataRenderer;
    if (!header && (node.c4TabbedHeaderRenderer || node.pageHeaderRenderer)) {
      header = node.c4TabbedHeaderRenderer || node.pageHeaderRenderer;
    }
  });

  const texts = allTexts(header || {});
  const handle =
    texts.find((x) => /^@[A-Za-z0-9._-]+$/.test(x)) ||
    requestedUrl.match(/\/(@[A-Za-z0-9._-]+)/)?.[1] ||
    "";
  const subscribersText =
    textOf(header?.subscriberCountText) ||
    texts.find((x) => /subscribers|subscriber|pelanggan/i.test(x)) ||
    "";
  const videoCountText =
    texts.find((x) => /videos|video/i.test(x) && /\d/.test(x)) || "";
  const channelId =
    metadata?.externalId ||
    html.match(/"externalId":"(UC[A-Za-z0-9_-]+)"/)?.[1] ||
    requestedUrl.match(/\/channel\/(UC[A-Za-z0-9_-]+)/)?.[1] ||
    null;

  return {
    type: "channel",
    channelId,
    name: metadata?.title || metaContent(html, "og:title").replace(/ - YouTube$/, ""),
    handle,
    url: handle ? `${BASE}/${handle}` : channelId ? `${BASE}/channel/${channelId}` : requestedUrl,
    avatar: thumbnailFrom(metadata?.avatar) || metaContent(html, "og:image") || null,
    banner: thumbnailFrom(header?.banner),
    description: metadata?.description || metaContent(html, "og:description"),
    subscribersText,
    videoCountText,
    keywords: metadata?.keywords || "",
  };
}

async function getChannel(input) {
  const url = normalizeChannelInput(input);
  const { text, finalUrl } = await fetchText(url);
  const data = initialData(text);
  if (!data) throw new Error("ytInitialData tidak ditemukan di halaman channel");
  return parseChannelProfile(data, text, finalUrl || url);
}

async function getChannelVideos(input, { limit = 20, tab = "videos" } = {}) {
  if (!["videos", "streams", "shorts"].includes(tab)) {
    throw new Error("tab harus videos, streams, atau shorts");
  }
  const channelUrl = normalizeChannelInput(input);
  const { text } = await fetchText(`${channelUrl}/${tab}`);
  const data = initialData(text);
  if (!data) throw new Error(`ytInitialData tidak ditemukan di tab ${tab}`);
  return parseVideos(data, limit);
}

function decodeXml(value = "") {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'");
}

function xmlTag(xml, tag) {
  const match = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return decodeXml(match?.[1]?.trim() || "");
}

async function getLatestUploads(channelId, { limit = 15 } = {}) {
  if (!channelId) return [];
  const url = `${BASE}/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
  const { text } = await fetchText(url, { cacheMs: 300_000 });
  return [...text.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
    .slice(0, limit)
    .map((match) => {
      const entry = match[1];
      const videoId = xmlTag(entry, "yt:videoId");
      return {
        type: "video",
        videoId,
        title: xmlTag(entry, "title"),
        url: `${BASE}/watch?v=${videoId}`,
        thumbnail: entry.match(/<media:thumbnail[^>]+url="([^"]+)"/)?.[1] || null,
        channelName: xmlTag(entry, "name"),
        channelId,
        publishedAt: xmlTag(entry, "published"),
        updatedAt: xmlTag(entry, "updated"),
        description: xmlTag(entry, "media:description"),
        viewCount: Number(entry.match(/<media:statistics[^>]+views="(\d+)"/)?.[1] || 0),
        isLive: false,
      };
    })
    .filter((video) => video.videoId);
}

async function getChannelLive(input) {
  try {
    const streams = await getChannelVideos(input, { limit: 30, tab: "streams" });
    const live = streams.filter((video) => video.isLive);
    if (live.length) return live;
  } catch {
    // Lanjut ke fallback /live; error aslinya tetap muncul bila fallback juga gagal.
  }

  // Fallback: /@handle/live menyajikan watch page live pada URL yang sama.
  const channelUrl = normalizeChannelInput(input);
  const { text, finalUrl } = await fetchText(`${channelUrl}/live`, { cacheMs: 30_000 });
  const player = playerResponse(text);
  const details = player?.videoDetails;
  const videoId = details?.videoId || finalUrl.match(/[?&]v=([A-Za-z0-9_-]{11})/)?.[1];
  if (!videoId || !(details?.isLive || details?.isLiveContent)) return [];

  return [{
    type: "video",
    videoId,
    title: details.title || "",
    url: `${BASE}/watch?v=${videoId}`,
    thumbnail: bestThumbnail(details.thumbnail?.thumbnails),
    channelName: details.author || "",
    channelId: details.channelId || null,
    channelUrl: details.channelId ? `${BASE}/channel/${details.channelId}` : channelUrl,
    publishedText: "",
    durationText: "",
    viewText: details.viewCount ? `${details.viewCount} watching` : "",
    isLive: true,
    badges: ["LIVE"],
  }];
}

async function stalkChannel(input, { limit = 10 } = {}) {
  const profile = await getChannel(input);
  const [videos, live, latestUploads] = await Promise.all([
    getChannelVideos(input, { limit, tab: "videos" }).catch(() => []),
    getChannelLive(input).catch(() => []),
    getLatestUploads(profile.channelId, { limit }).catch(() => []),
  ]);
  return { profile, isLive: live.length > 0, live, videos, latestUploads };
}

function watchChannel(input, {
  intervalMs = 300_000,
  onUpdate = () => {},
  onLive = () => {},
  onVideo = () => {},
  onError = () => {},
} = {}) {
  const interval = Math.max(60_000, intervalMs); // jangan polling terlalu agresif
  let stopped = false;
  let knownVideos = null;
  let knownLive = null;

  const tick = async () => {
    if (stopped) return;
    try {
      cache.clear();
      const result = await stalkChannel(input, { limit: 10 });
      const videoIds = new Set(result.latestUploads.map((x) => x.videoId));
      const liveIds = new Set(result.live.map((x) => x.videoId));

      if (knownVideos) {
        for (const video of result.latestUploads) {
          if (!knownVideos.has(video.videoId)) await onVideo(video, result);
        }
      }
      if (knownLive) {
        for (const video of result.live) {
          if (!knownLive.has(video.videoId)) await onLive(video, result);
        }
      }
      knownVideos = videoIds;
      knownLive = liveIds;
      await onUpdate(result);
    } catch (error) {
      await onError(error);
    }
  };

  tick();
  const timer = setInterval(tick, interval);
  return {
    stop() {
      stopped = true;
      clearInterval(timer);
    },
  };
}

function printVideos(videos) {
  if (!videos.length) return console.log("Tidak ada hasil.");
  videos.forEach((video, index) => {
    console.log(`${index + 1}. ${video.isLive ? "🔴 LIVE " : ""}${video.title}`);
    console.log(`   ${video.channelName || "-"} • ${video.viewText || "-"} • ${video.publishedText || video.publishedAt || "-"}`);
    console.log(`   ${video.url}`);
  });
}

async function main(argv) {
  const [command, ...rest] = argv;
  const flags = {};
  const positional = [];
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === "--live") flags.live = true;
    else if (rest[i].startsWith("--")) flags[rest[i].slice(2)] = rest[++i];
    else positional.push(rest[i]);
  }
  const value = positional.join(" ");
  const limit = Number(flags.limit || 10);

  if (command === "search") {
    const result = await searchYouTube(value, { limit, liveOnly: flags.live });
    printVideos(result.videos);
    if (result.channels.length) {
      console.log("\nChannel:");
      result.channels.forEach((channel) =>
        console.log(`- ${channel.name} ${channel.handle} • ${channel.subscribersText}\n  ${channel.url}`)
      );
    }
  } else if (command === "channel") {
    console.log(JSON.stringify(await getChannel(value), null, 2));
  } else if (command === "videos") {
    printVideos(await getChannelVideos(value, { limit, tab: flags.tab || "videos" }));
  } else if (command === "live") {
    if (value.startsWith("@") || value.includes("youtube.com")) printVideos(await getChannelLive(value));
    else printVideos(await searchLive(value, { limit }));
  } else if (command === "stalk" || command === "monitor") {
    const result = await stalkChannel(value, { limit });
    console.log(JSON.stringify(result, null, 2));
  } else if (command === "watch") {
    console.log(`Memantau ${value}. Tekan Ctrl+C untuk berhenti.`);
    watchChannel(value, {
      intervalMs: Number(flags.interval || 300) * 1000,
      onUpdate: (result) =>
        console.log(`[${new Date().toLocaleTimeString("id-ID")}] ${result.profile.name}: ${result.isLive ? "LIVE" : "tidak live"}`),
      onLive: (video) => console.log(`🔴 LIVE: ${video.title}\n${video.url}`),
      onVideo: (video) => console.log(`Video baru: ${video.title}\n${video.url}`),
      onError: (error) => console.error(error.message),
    });
    await new Promise(() => {});
  } else {
    console.log([
      'node youtube-monitor.js search "lofi" --limit 10',
      'node youtube-monitor.js search "lofi" --live',
      "node youtube-monitor.js channel @LofiGirl",
      "node youtube-monitor.js videos @LofiGirl",
      "node youtube-monitor.js live @LofiGirl",
      "node youtube-monitor.js stalk @LofiGirl",
      "node youtube-monitor.js watch @LofiGirl --interval 300",
    ].join("\n"));
  }
}

if (require.main === module) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = {
  searchYouTube,
  searchVideos,
  searchLive,
  searchChannels,
  getChannel,
  getChannelVideos,
  getChannelLive,
  getLatestUploads,
  stalkChannel,
  monitorChannel: stalkChannel,
  watchChannel,
  normalizeChannelInput,
  // Diekspor untuk unit test parser.
  _parseVideos: parseVideos,
  _parseChannels: parseChannels,
  _initialData: initialData,
};
