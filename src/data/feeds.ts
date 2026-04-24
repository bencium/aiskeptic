// Feed URLs per entity. Used by EntityDetail to fetch and display the latest
// public post/article via the Supabase Edge Function proxy 'feeds'.
//
// An entity can have multiple feeds; only the first is rendered by default.
// Unknown or paywalled feeds are omitted — if an entity has no entry here,
// the drawer simply doesn't show a "Latest" card.

export type FeedKind = "rss" | "bluesky"

export interface EntityFeed {
  kind: FeedKind
  url?: string // for RSS (full URL)
  handle?: string // for Bluesky (e.g. "emilymbender.bsky.social")
  label: string // short display label ("Newsletter", "Podcast", "Bluesky", ...)
}

export const FEEDS_BY_ENTITY: Record<string, EntityFeed[]> = {
  "ed-zitron": [
    { kind: "rss", url: "https://www.wheresyoured.at/rss/", label: "Where's Your Ed At" },
  ],
  "paris-marx": [
    { kind: "rss", url: "https://disconnect.blog/rss", label: "Disconnect" },
  ],
  "brian-merchant": [
    { kind: "rss", url: "https://www.bloodinthemachine.com/feed", label: "Blood in the Machine" },
  ],
  "cory-doctorow": [
    { kind: "rss", url: "https://pluralistic.net/feed/", label: "Pluralistic" },
  ],
  "404-media": [
    { kind: "rss", url: "https://www.404media.co/rss/", label: "404 Media" },
  ],
  "gary-marcus": [
    { kind: "rss", url: "https://garymarcus.substack.com/feed", label: "Marcus on AI" },
  ],
  "erik-hoel": [
    { kind: "rss", url: "https://www.theintrinsicperspective.com/feed", label: "The Intrinsic Perspective" },
  ],
  futurism: [
    { kind: "rss", url: "https://futurism.com/feed", label: "Futurism" },
  ],
  wired: [
    { kind: "rss", url: "https://www.wired.com/feed/tag/ai/latest/rss", label: "Wired AI" },
  ],
  guardian: [
    { kind: "rss", url: "https://www.theguardian.com/technology/artificialintelligenceai/rss", label: "Guardian AI" },
  ],
  "mit-tech-review": [
    { kind: "rss", url: "https://www.technologyreview.com/feed/", label: "MIT Tech Review" },
  ],
  bloomberg: [
    { kind: "rss", url: "https://feeds.bloomberg.com/technology/news.rss", label: "Bloomberg Tech" },
  ],
  "emily-bender": [
    { kind: "bluesky", handle: "emilymbender.bsky.social", label: "Bluesky" },
  ],
  "tech-wont-save-us": [
    { kind: "rss", url: "https://feeds.transistor.fm/tech-wont-save-us", label: "Tech Won't Save Us" },
  ],
  "better-offline": [
    { kind: "rss", url: "https://feeds.megaphone.fm/better-offline", label: "Better Offline" },
  ],
  "mahht": [
    { kind: "rss", url: "https://feeds.buzzsprout.com/2126417.rss", label: "Mystery AI Hype Theater 3000" },
  ],
}

export function feedsFor(entityId: string): EntityFeed[] {
  return FEEDS_BY_ENTITY[entityId] ?? []
}
