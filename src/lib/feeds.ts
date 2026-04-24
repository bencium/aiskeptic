import type { EntityFeed } from "@/data/feeds"

export interface LatestPost {
  title: string
  url: string
  snippet: string
  published: string | null
  author: string | null
  source: "rss" | "bluesky"
}

// ----- RSS / Atom via public free services (no auth) -----
// Primary: rss2json.com public endpoint — parses RSS and returns JSON,
// 10,000 reqs/day free, no API key required.
// Fallback 1: corsproxy.io — raw proxy; we parse the XML client-side.
// Fallback 2: allorigins.win /raw — same; parse client-side.
const RSS2JSON = "https://api.rss2json.com/v1/api.json?rss_url="
const CORS_PROXIES = [
  (url: string) => `https://corsproxy.io/?url=${encodeURIComponent(url)}`,
  (url: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
]

function decodeEntities(s: string): string {
  if (typeof document === "undefined") return s
  const el = document.createElement("textarea")
  el.innerHTML = s
  return el.value
}

function stripTags(s: string): string {
  return decodeEntities(s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim())
}

function parseRssXml(xml: string): LatestPost | null {
  try {
    const doc = new DOMParser().parseFromString(xml, "application/xml")
    if (doc.querySelector("parsererror")) return null

    // Try RSS <item> first, then Atom <entry>
    const entry =
      doc.querySelector("item") ?? doc.querySelector("entry") ?? null
    if (!entry) return null

    const textOf = (sel: string): string => {
      const el = entry.querySelector(sel)
      return el?.textContent?.trim() ?? ""
    }

    const title = textOf("title")
    // RSS <link> has text; Atom has <link href="..."/>
    let url = textOf("link")
    if (!url) {
      const linkEl = entry.querySelector("link")
      url = linkEl?.getAttribute("href") ?? ""
    }
    const description =
      textOf("description") ||
      textOf("summary") ||
      textOf("content") ||
      ""
    const published =
      textOf("pubDate") || textOf("published") || textOf("updated") || null
    // dc:creator and author formats vary
    const author =
      entry.getElementsByTagName("dc:creator")[0]?.textContent?.trim() ||
      textOf("author") ||
      null

    if (!title && !description) return null

    return {
      title: title || "(untitled)",
      url: url || "",
      snippet: stripTags(description).slice(0, 300),
      published,
      author,
      source: "rss",
    }
  } catch {
    return null
  }
}

async function tryRss2Json(url: string, signal?: AbortSignal): Promise<LatestPost | null> {
  try {
    const res = await fetch(RSS2JSON + encodeURIComponent(url), { signal })
    if (!res.ok) return null
    const data = await res.json()
    const item = data?.items?.[0]
    if (!item) return null
    return {
      title: decodeEntities(item.title ?? "(untitled)"),
      url: item.link ?? "",
      snippet: stripTags(item.description ?? item.content ?? "").slice(0, 300),
      published: item.pubDate ?? null,
      author: item.author || null,
      source: "rss",
    }
  } catch {
    return null
  }
}

async function fetchRss(url: string, signal?: AbortSignal): Promise<LatestPost | null> {
  // Try structured JSON endpoint first
  const viaJson = await tryRss2Json(url, signal)
  if (viaJson) return viaJson

  // Fall back to raw CORS proxies + client XML parsing
  for (const proxy of CORS_PROXIES) {
    try {
      const res = await fetch(proxy(url), { signal })
      if (!res.ok) continue
      const xml = await res.text()
      const parsed = parseRssXml(xml)
      if (parsed) return parsed
    } catch {
      // try next proxy
    }
  }
  return null
}

// ----- Bluesky via their public API (CORS-enabled) -----
async function fetchBluesky(handle: string, signal?: AbortSignal): Promise<LatestPost | null> {
  try {
    const url =
      "https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed" +
      `?actor=${encodeURIComponent(handle)}&limit=1&filter=posts_no_replies`
    const res = await fetch(url, { signal })
    if (!res.ok) return null
    const data = await res.json()
    const item = data?.feed?.[0]?.post
    if (!item) return null
    const text: string = item?.record?.text ?? ""
    const rkey = String(item.uri ?? "").split("/").pop() ?? ""
    return {
      title: text.split("\n")[0].slice(0, 140) || handle,
      url: `https://bsky.app/profile/${handle}/post/${rkey}`,
      snippet: text.slice(0, 300),
      published: item?.record?.createdAt ?? item?.indexedAt ?? null,
      author: item?.author?.displayName ?? handle,
      source: "bluesky",
    }
  } catch {
    return null
  }
}

export async function fetchLatest(
  feed: EntityFeed,
  signal?: AbortSignal
): Promise<LatestPost | null> {
  if (feed.kind === "bluesky" && feed.handle) {
    return fetchBluesky(feed.handle, signal)
  }
  if (feed.kind === "rss" && feed.url) {
    return fetchRss(feed.url, signal)
  }
  return null
}
