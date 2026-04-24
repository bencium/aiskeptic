import { useMemo } from "react"
import { EXPLAINERS_BY_CLUSTER } from "@/data/explainers"
import { CLUSTERS, clusterById } from "@/data/clusters"
import { ENTITIES } from "@/data/entities"
import { stakesFor, STAKE_META } from "@/data/stakes"
import type { Cluster, Entity } from "@/types"
import { ArrowUpRight, BookOpen } from "lucide-react"

interface Props {
  activeCluster: Cluster | "all"
  onOpenEntity: (e: Entity) => void
}

export default function ExplainerView({ activeCluster, onOpenEntity }: Props) {
  const groups = useMemo(() => {
    const clusters =
      activeCluster === "all" ? CLUSTERS : CLUSTERS.filter((c) => c.id === activeCluster)
    return clusters
      .map((c) => ({ cluster: c, explainers: EXPLAINERS_BY_CLUSTER[c.id] ?? [] }))
      .filter((g) => g.explainers.length > 0)
  }, [activeCluster])

  return (
    <div className="flex-1 bg-[#0d0e10] flex flex-col">
      <div className="px-6 py-4 border-b border-[#1f2125] flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div className="font-mono text-[11px] tracking-[0.15em] text-[#f59e0b]">// WHY</div>
          <div className="text-[14px] text-[#e8e6e0] mt-1">
            Plain-language: what these top voices actually do — and why they say they do it
          </div>
        </div>
        <div className="font-mono text-[11px] text-[#a8abb3] flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5" />
          reading length ~15 min
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <div className="max-w-[920px] mx-auto px-6 py-8 space-y-12">
          {groups.map(({ cluster, explainers }) => (
            <section key={cluster.id}>
              <div className="flex items-baseline gap-3 mb-5 pb-2 border-b border-[#1f2125]">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: cluster.color, boxShadow: `0 0 10px ${cluster.color}` }}
                />
                <h2 className="text-[20px] font-semibold tracking-tight text-[#e8e6e0]">
                  {cluster.label}
                </h2>
                <span className="font-mono text-[11px] text-[#808389] ml-1">
                  {explainers.length} voice{explainers.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="space-y-6">
                {explainers.map((ex) => (
                  <ExplainerCard
                    key={ex.entityId}
                    explainer={ex}
                    clusterColor={cluster.color}
                    onOpenEntity={onOpenEntity}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <div className="px-6 py-3 border-t border-[#1f2125] font-mono text-[11px] text-[#808389]">
        Written from entities' public statements, affiliations, and documented funding —
        no claims about hidden motives. "Stakes" rows flag publicly-documented interests;
        they do not imply bad faith.
      </div>
    </div>
  )
}

function ExplainerCard({
  explainer,
  clusterColor,
  onOpenEntity,
}: {
  explainer: { entityId: string; headline: string; body: string }
  clusterColor: string
  onOpenEntity: (e: Entity) => void
}) {
  const entity = ENTITIES.find((e) => e.id === explainer.entityId)
  if (!entity) return null
  const stakes = stakesFor(entity.id)
  const paragraphs = explainer.body.split("\n\n")
  const c = clusterById(entity.cluster)!

  return (
    <article className="relative bg-[#131518] border border-[#1f2125] rounded p-6 hover:border-[#2a2d33] transition-colors">
      <div
        className="absolute top-0 left-0 bottom-0 w-[3px] rounded-l"
        style={{ background: clusterColor, opacity: 0.7 }}
      />

      <div className="pl-3">
        <div className="flex items-center gap-2.5 mb-1.5">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.color }} />
          <span className="font-mono text-[11px] text-[#a8abb3] uppercase tracking-wider">
            {entity.type}
          </span>
        </div>

        <button
          onClick={() => onOpenEntity(entity)}
          className="group flex items-start gap-2 text-left mb-1"
        >
          <h3 className="text-[22px] font-semibold tracking-tight text-[#e8e6e0] group-hover:text-[#f59e0b] transition-colors leading-tight">
            {entity.name}
            <ArrowUpRight className="inline h-4 w-4 ml-1 -translate-y-1 opacity-60 group-hover:opacity-100" />
          </h3>
        </button>

        <p className="text-[14px] text-[#f59e0b] italic mb-4">{explainer.headline}</p>

        <div className="space-y-3.5 text-[14px] leading-relaxed text-[#d4d2cc]">
          {paragraphs.map((p, i) => {
            const isStakes = p.startsWith("Stakes:")
            if (isStakes) {
              return (
                <div
                  key={i}
                  className="bg-[#0d0e10] border border-[#1f2125] rounded px-4 py-3 text-[13px]"
                >
                  <div className="font-mono text-[10px] tracking-[0.15em] text-[#f59e0b] uppercase mb-1.5">
                    Publicly-documented stakes
                  </div>
                  <div className="text-[#d4d2cc]">
                    {p.replace(/^Stakes:\s*/, "")}
                  </div>
                  {stakes.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {stakes.map((s, si) => {
                        const meta = STAKE_META[s.kind]
                        const Icon = meta.icon
                        return (
                          <span
                            key={si}
                            className="inline-flex items-center gap-1.5 bg-[#131518] border rounded px-2 py-0.5 text-[11px]"
                            style={{ borderColor: `${meta.tone}40`, color: meta.tone }}
                            title={s.note}
                          >
                            <Icon className="h-3 w-3" />
                            {meta.label}
                          </span>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            }
            return <p key={i}>{p}</p>
          })}
        </div>
      </div>
    </article>
  )
}
