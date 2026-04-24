import { useMemo } from "react"
import { NARRATIVES } from "@/data/narratives"
import { CLUSTERS, clusterById } from "@/data/clusters"
import { ENTITIES } from "@/data/entities"
import { stakesFor, STAKE_META } from "@/data/stakes"
import type { Entity, Cluster, Narrative } from "@/types"
import { cn } from "@/lib/utils"
import { Quote, Users } from "lucide-react"

interface Props {
  activeCluster: Cluster | "all"
  onOpenEntity: (e: Entity) => void
  amplifierFilter?: string[] | null
}

export default function NarrativeView({
  activeCluster,
  onOpenEntity,
  amplifierFilter,
}: Props) {
  const grouped = useMemo(() => {
    const ampSet = amplifierFilter ? new Set(amplifierFilter) : null
    const clusters =
      activeCluster === "all" ? CLUSTERS : CLUSTERS.filter((c) => c.id === activeCluster)
    return clusters
      .map((c) => ({
        cluster: c,
        narratives: NARRATIVES.filter(
          (n) =>
            n.cluster === c.id &&
            (!ampSet || n.elevatedBy.some((id) => ampSet.has(id)))
        ),
      }))
      .filter((g) => g.narratives.length > 0)
  }, [activeCluster, amplifierFilter])

  return (
    <div className="flex-1 bg-[#0d0e10] flex flex-col">
      <div className="px-6 py-4 border-b border-[#1f2125] flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div className="font-mono text-[11px] tracking-[0.15em] text-[#f59e0b]">
            // NARRATIVES
          </div>
          <div className="text-[14px] text-[#e8e6e0] mt-1">
            The specific claims circulating in AI criticism — and who elevates each
          </div>
        </div>
        <div className="font-mono text-[11px] text-[#a8abb3]">
          {NARRATIVES.length} claims · {NARRATIVES.reduce((a, n) => a + n.elevatedBy.length, 0)}{" "}
          voicings
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <div className="px-6 py-6 space-y-10 max-w-[1400px] mx-auto">
          {grouped.map(({ cluster, narratives }) => (
            <section key={cluster.id}>
              <div className="flex items-baseline justify-between mb-4 pb-2 border-b border-[#1f2125]">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      background: cluster.color,
                      boxShadow: `0 0 8px ${cluster.color}`,
                    }}
                  />
                  <h2 className="font-mono text-[12px] tracking-[0.15em] uppercase text-[#e8e6e0]">
                    {cluster.label}
                  </h2>
                  <span className="font-mono text-[11px] text-[#808389] ml-1">
                    {narratives.length} claim{narratives.length === 1 ? "" : "s"}
                  </span>
                </div>
                <span className="text-[12px] text-[#a8abb3] max-w-md text-right hidden md:block">
                  {cluster.description.split(".")[0]}.
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {narratives.map((n) => (
                  <NarrativeCard
                    key={n.id}
                    narrative={n}
                    clusterColor={cluster.color}
                    onOpenEntity={onOpenEntity}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}

function NarrativeCard({
  narrative,
  clusterColor,
  onOpenEntity,
}: {
  narrative: Narrative
  clusterColor: string
  onOpenEntity: (e: Entity) => void
}) {
  const voices = narrative.elevatedBy
    .map((id) => ENTITIES.find((e) => e.id === id))
    .filter(Boolean) as Entity[]

  return (
    <div
      className={cn(
        "group relative bg-[#131518] border border-[#1f2125] rounded p-5 transition-colors",
        "hover:border-[#2a2d33]"
      )}
    >
      {/* Subtle cluster-tinted accent bar */}
      <div
        className="absolute top-0 left-0 bottom-0 w-[3px] rounded-l"
        style={{ background: clusterColor, opacity: 0.7 }}
      />

      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex items-start gap-2.5 flex-1">
          <Quote
            className="h-4 w-4 mt-0.5 shrink-0"
            style={{ color: clusterColor, opacity: 0.6 }}
          />
          <h3 className="text-[17px] font-semibold text-[#e8e6e0] leading-snug tracking-tight">
            {narrative.claim}
          </h3>
        </div>
        <div className="font-mono text-[11px] text-[#a8abb3] flex items-center gap-1 shrink-0 pt-1">
          <Users className="h-3 w-3" />
          {voices.length}
        </div>
      </div>

      <p className="text-[13px] text-[#d4d2cc] leading-relaxed mb-4 pl-6">
        {narrative.summary}
      </p>

      <div className="pl-6">
        <div className="font-mono text-[10px] tracking-[0.15em] uppercase text-[#808389] mb-2">
          Voiced by
        </div>
        <div className="flex flex-wrap gap-1.5">
          {voices.map((v) => {
            const c = clusterById(v.cluster)!
            const vstakes = stakesFor(v.id)
            return (
              <button
                key={v.id}
                onClick={() => onOpenEntity(v)}
                className="flex items-center gap-1.5 bg-[#0d0e10] border border-[#1f2125] rounded px-2 py-1 hover:border-[#2a2d33] hover:bg-[#1a1c1f] transition-colors text-left"
                title={vstakes.length > 0 ? `${v.bio}\n\nStakes: ${vstakes.map((s) => STAKE_META[s.kind].label).join(", ")}` : v.bio}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ background: c.color }}
                />
                <span className="text-[12px] text-[#e8e6e0]">{v.name}</span>
                {vstakes.length > 0 && (
                  <span className="flex items-center gap-0.5 ml-1 pl-1.5 border-l border-[#1f2125]">
                    {vstakes.slice(0, 3).map((s, i) => {
                      const meta = STAKE_META[s.kind]
                      const Icon = meta.icon
                      return (
                        <Icon
                          key={i}
                          className="h-3 w-3"
                          style={{ color: meta.tone }}
                        />
                      )
                    })}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
