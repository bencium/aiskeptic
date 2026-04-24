import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import type { Entity } from "@/types"
import { ENTITIES } from "@/data/entities"
import { clusterById } from "@/data/clusters"
import { stakesFor, STAKE_META } from "@/data/stakes"
import { feedsFor, type EntityFeed } from "@/data/feeds"
import { fetchLatest, type LatestPost } from "@/lib/feeds"
import { useQuery } from "@tanstack/react-query"
import { ExternalLink, ArrowUpRight, X, Rss, Radio } from "lucide-react"
import { cn } from "@/lib/utils"

interface Props {
  entity: Entity | null
  onClose: () => void
  onOpenEntity: (e: Entity) => void
}

const TYPE_LABELS: Record<string, string> = {
  individual: "Individual",
  outlet: "Outlet",
  podcast: "Podcast",
  institute: "Institute",
  advocacy: "Advocacy",
  union: "Union",
  "think-tank": "Think Tank",
}

export default function EntityDetail({ entity, onClose, onOpenEntity }: Props) {
  const open = entity !== null
  const c = entity ? clusterById(entity.cluster) : null
  const linked = entity
    ? entity.connections.map((id) => ENTITIES.find((x) => x.id === id)).filter(Boolean) as Entity[]
    : []

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl bg-[#0d0e10] border-l border-[#1f2125] text-[#e8e6e0] p-0 overflow-y-auto"
      >
        <SheetHeader className="sr-only">
          <SheetTitle>{entity?.name ?? "Entity detail"}</SheetTitle>
          <SheetDescription>{entity?.bio ?? "Detailed research view"}</SheetDescription>
        </SheetHeader>
        {entity && c && (
          <div className="flex flex-col">
            <div
              className="px-6 pt-5 pb-6 border-b border-[#1f2125] relative"
              style={{
                backgroundImage: `radial-gradient(circle at 100% 0%, ${c.color}22 0%, transparent 50%)`,
              }}
            >
              <button
                onClick={onClose}
                className="absolute top-4 right-4 h-7 w-7 rounded border border-[#1f2125] text-[#a8abb3] hover:text-[#e8e6e0] hover:border-[#2a2d33] flex items-center justify-center transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>

              <div className="flex items-center gap-2 mb-3">
                <span className="h-2 w-2 rounded-full" style={{ background: c.color, boxShadow: `0 0 8px ${c.color}` }} />
                <span className="font-mono text-[11px] tracking-[0.15em] uppercase" style={{ color: c.color }}>
                  {c.label}
                </span>
                <span className="font-mono text-[11px] text-[#808389]">/ {TYPE_LABELS[entity.type]}</span>
              </div>
              <h2 className="text-xl font-semibold tracking-tight">{entity.name}</h2>
              <p className="text-[13px] text-[#a8abb3] mt-2 leading-relaxed">{entity.bio}</p>
            </div>

            {feedsFor(entity.id).length > 0 && (
              <Section label="Most recent activity">
                <LatestPostCard feed={feedsFor(entity.id)[0]} />
              </Section>
            )}

            {stakesFor(entity.id).length > 0 && (
              <Section label="Publicly-documented stakes">
                <p className="text-[11px] text-[#a8abb3] leading-relaxed mb-3">
                  Publicly-documented financial or institutional interests. Not bad-faith flags — context so you
                  can weigh the position with full information.
                </p>
                <ul className="space-y-2.5">
                  {stakesFor(entity.id).map((s, i) => {
                    const meta = STAKE_META[s.kind]
                    const Icon = meta.icon
                    return (
                      <li
                        key={i}
                        className="flex items-start gap-3 border rounded px-3 py-2"
                        style={{ borderColor: `${meta.tone}30`, background: `${meta.tone}0a` }}
                      >
                        <span
                          className="shrink-0 mt-0.5 h-6 w-6 rounded flex items-center justify-center"
                          style={{ background: `${meta.tone}22`, color: meta.tone }}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <div className="flex-1">
                          <div className="text-[13px] font-medium" style={{ color: meta.tone }}>
                            {meta.label}
                          </div>
                          <div className="text-[12px] text-[#d4d2cc] mt-0.5 leading-relaxed">{s.note}</div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </Section>
            )}

            <Section label="Documented positions">
              <ul className="space-y-2">
                {entity.positions.map((p, i) => (
                  <li key={i} className="flex gap-3 text-[13px] leading-relaxed">
                    <span className="font-mono text-[11px] text-[#808389] mt-1 shrink-0">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[#d4d2cc]">{p}</span>
                  </li>
                ))}
              </ul>
            </Section>

            {entity.affiliations.length > 0 && (
              <Section label="Affiliations">
                <ul className="space-y-2">
                  {entity.affiliations.map((a, i) => (
                    <li key={i} className="flex items-start justify-between gap-3">
                      <div>
                        <button
                          disabled={!a.entityId}
                          onClick={() => {
                            const t = ENTITIES.find((x) => x.id === a.entityId)
                            if (t) onOpenEntity(t)
                          }}
                          className={cn(
                            "text-[13px] text-left leading-relaxed",
                            a.entityId ? "text-[#e8e6e0] hover:text-[#f59e0b] transition-colors cursor-pointer underline-offset-2 hover:underline" : "text-[#d4d2cc]"
                          )}
                        >
                          {a.label}
                          {a.entityId && <ArrowUpRight className="inline h-3 w-3 ml-1 -translate-y-0.5" />}
                        </button>
                      </div>
                      {a.source && <SourceLink s={a.source} />}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {entity.funding.length > 0 && (
              <Section label="Funding / revenue">
                <ul className="space-y-2">
                  {entity.funding.map((f, i) => (
                    <li key={i} className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="text-[13px] text-[#d4d2cc]">{f.source}</div>
                        {f.note && <div className="text-[12px] text-[#a8abb3] mt-0.5">{f.note}</div>}
                      </div>
                      {f.citation && <SourceLink s={f.citation} />}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {entity.reach.length > 0 && (
              <Section label="Reach">
                <ul className="space-y-1.5">
                  {entity.reach.map((r, i) => (
                    <li key={i} className="flex items-start justify-between gap-3 text-[12px]">
                      <span className="text-[#a8abb3]">{r.metric}</span>
                      <span className="text-[#e8e6e0] font-mono text-[12px]">{r.value}</span>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {linked.length > 0 && (
              <Section label={`Connected entities (${linked.length})`}>
                <div className="flex flex-wrap gap-1.5">
                  {linked.map((l) => {
                    const lc = clusterById(l.cluster)!
                    return (
                      <button
                        key={l.id}
                        onClick={() => onOpenEntity(l)}
                        className="flex items-center gap-1.5 bg-[#131518] border border-[#1f2125] rounded px-2 py-1 hover:border-[#2a2d33] transition-colors"
                      >
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: lc.color }} />
                        <span className="text-[12px] text-[#e8e6e0]">{l.name}</span>
                        <ArrowUpRight className="h-3 w-3 text-[#808389]" />
                      </button>
                    )
                  })}
                </div>
              </Section>
            )}

            {entity.sources.length > 0 && (
              <Section label="Sources / citations">
                <ul className="space-y-1.5">
                  {entity.sources.map((s, i) => (
                    <li key={i}>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-start gap-2 text-[12px] text-[#a8abb3] hover:text-[#f59e0b] transition-colors"
                      >
                        <span className="font-mono text-[10px] text-[#808389] mt-0.5 shrink-0 group-hover:text-[#f59e0b]/60">
                          [{String(i + 1).padStart(2, "0")}]
                        </span>
                        <span className="leading-relaxed">
                          {s.title}
                          {s.publisher && <span className="text-[#808389]"> — {s.publisher}</span>}
                          <ExternalLink className="inline h-3 w-3 ml-1 opacity-60" />
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            <div className="h-8" />
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="px-6 py-5 border-b border-[#1f2125]">
      <div className="font-mono text-[11px] tracking-[0.15em] text-[#808389] uppercase mb-3">{label}</div>
      {children}
    </div>
  )
}

function SourceLink({ s }: { s: { url: string; title: string; publisher?: string } }) {
  return (
    <a
      href={s.url}
      target="_blank"
      rel="noopener noreferrer"
      title={s.title + (s.publisher ? ` — ${s.publisher}` : "")}
      className="shrink-0 mt-0.5 h-5 w-5 rounded border border-[#1f2125] text-[#808389] hover:text-[#f59e0b] hover:border-[#f59e0b]/40 flex items-center justify-center transition-colors"
    >
      <ExternalLink className="h-3 w-3" />
    </a>
  )
}

function LatestPostCard({ feed }: { feed: EntityFeed }) {
  const key = feed.kind === "bluesky" ? `bsky:${feed.handle}` : `rss:${feed.url}`
  const q = useQuery({
    queryKey: ["feed", key],
    queryFn: ({ signal }) => fetchLatest(feed, signal),
    staleTime: 5 * 60 * 1000, // 5 min
    retry: 1,
  })

  const Icon = feed.kind === "bluesky" ? Radio : Rss
  const sourceLabel = feed.label

  if (q.isLoading) {
    return (
      <div className="bg-[#0d0e10] border border-[#1f2125] rounded p-3 flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 text-[#808389] animate-pulse" />
        <span className="font-mono text-[11px] text-[#808389]">
          fetching {sourceLabel}…
        </span>
      </div>
    )
  }

  const post: LatestPost | null | undefined = q.data
  if (q.isError || !post) {
    return (
      <div className="bg-[#0d0e10] border border-[#1f2125] rounded p-3 space-y-1">
        <div className="flex items-center gap-2">
          <Icon className="h-3.5 w-3.5 text-[#808389]" />
          <span className="font-mono text-[11px] text-[#808389]">
            {sourceLabel} · live fetch unavailable
          </span>
        </div>
        <div className="font-mono text-[10px] text-[#55575e] pl-5 leading-snug">
          External feeds are blocked in the preview sandbox; they'll populate on the deployed site.
        </div>
      </div>
    )
  }

  return (
    <a
      href={post.url || "#"}
      target={post.url ? "_blank" : undefined}
      rel="noopener noreferrer"
      className="group block bg-[#0d0e10] border border-[#1f2125] rounded p-4 hover:border-[#2a2d33] transition-colors"
    >
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.15em] uppercase text-[#a8abb3]">
          <Icon className="h-3 w-3 text-[#f59e0b]" />
          {sourceLabel}
          {post.source === "bluesky" && <span className="text-[#808389]">/ bsky</span>}
          {post.source === "rss" && <span className="text-[#808389]">/ rss</span>}
        </div>
        {post.published && (
          <span className="font-mono text-[10px] text-[#808389]">
            {formatRelative(post.published)}
          </span>
        )}
      </div>
      <div className="text-[13px] text-[#e8e6e0] font-medium leading-snug group-hover:text-[#f59e0b] transition-colors">
        {post.title}
      </div>
      {post.snippet && post.snippet !== post.title && (
        <div className="text-[12px] text-[#a8abb3] mt-1.5 leading-relaxed line-clamp-3">
          {post.snippet}
        </div>
      )}
      {post.url && (
        <div className="flex items-center gap-1 mt-2 font-mono text-[10px] text-[#808389] group-hover:text-[#f59e0b] transition-colors">
          read <ExternalLink className="h-3 w-3" />
        </div>
      )}
    </a>
  )
}

function formatRelative(iso: string): string {
  const then = new Date(iso).getTime()
  if (isNaN(then)) return iso.slice(0, 10)
  const now = Date.now()
  const s = Math.max(0, Math.floor((now - then) / 1000))
  if (s < 60) return `${s}s ago`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d}d ago`
  const mo = Math.floor(d / 30)
  if (mo < 12) return `${mo}mo ago`
  return `${Math.floor(mo / 12)}y ago`
}
