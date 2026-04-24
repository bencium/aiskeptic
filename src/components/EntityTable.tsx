import { useMemo, useState } from "react"
import { ENTITIES } from "@/data/entities"
import { CLUSTERS, clusterById } from "@/data/clusters"
import { stakesFor, STAKE_META } from "@/data/stakes"
import type { Entity, Cluster, EntityType } from "@/types"
import { cn } from "@/lib/utils"
import { ArrowUpDown, Search } from "lucide-react"

interface Props {
  activeCluster: Cluster | "all"
  onOpenEntity: (e: Entity) => void
  query: string
  onQueryChange: (v: string) => void
  amplifierFilter?: string[] | null
}

const TYPE_LABELS: Record<EntityType, string> = {
  individual: "Individual",
  outlet: "Outlet",
  podcast: "Podcast",
  institute: "Institute",
  advocacy: "Advocacy",
  union: "Union",
  "think-tank": "Think Tank",
}

type SortKey = "name" | "type" | "cluster" | "connections" | "funding"

export default function EntityTable({
  activeCluster,
  onOpenEntity,
  query,
  onQueryChange,
  amplifierFilter,
}: Props) {
  const [typeFilter, setTypeFilter] = useState<EntityType | "all">("all")
  const [sortKey, setSortKey] = useState<SortKey>("name")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc")

  const rows = useMemo(() => {
    let list = ENTITIES
    if (amplifierFilter) {
      const set = new Set(amplifierFilter)
      list = list.filter((e) => set.has(e.id))
    }
    if (activeCluster !== "all") list = list.filter((e) => e.cluster === activeCluster)
    if (typeFilter !== "all") list = list.filter((e) => e.type === typeFilter)
    if (query.trim()) {
      const q = query.toLowerCase()
      list = list.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.bio.toLowerCase().includes(q) ||
          e.positions.some((p) => p.toLowerCase().includes(q)) ||
          e.affiliations.some((a) => a.label.toLowerCase().includes(q))
      )
    }
    const sorted = [...list].sort((a, b) => {
      let cmp = 0
      if (sortKey === "name") cmp = a.name.localeCompare(b.name)
      else if (sortKey === "type") cmp = a.type.localeCompare(b.type)
      else if (sortKey === "cluster") cmp = a.cluster.localeCompare(b.cluster)
      else if (sortKey === "connections") cmp = a.connections.length - b.connections.length
      else if (sortKey === "funding") cmp = a.funding.length - b.funding.length
      return sortDir === "asc" ? cmp : -cmp
    })
    return sorted
  }, [activeCluster, typeFilter, query, sortKey, sortDir, amplifierFilter])

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) setSortDir(sortDir === "asc" ? "desc" : "asc")
    else {
      setSortKey(k)
      setSortDir("asc")
    }
  }

  const types: (EntityType | "all")[] = [
    "all",
    "individual",
    "outlet",
    "podcast",
    "institute",
    "advocacy",
    "union",
  ]

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 pt-4 pb-3 border-b border-[#1f2125] flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#808389]" />
          <input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="grep name / position / affiliation…"
            className="w-full bg-[#131518] border border-[#1f2125] rounded pl-8 pr-2.5 py-1.5 font-mono text-[12px] text-[#e8e6e0] placeholder:text-[#808389] focus:outline-none focus:border-[#2a2d33]"
          />
        </div>
        <div className="flex items-center gap-1">
          <span className="font-mono text-[11px] text-[#808389] mr-1">TYPE</span>
          {types.map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={cn(
                "font-mono text-[11px] tracking-wider px-2 py-1 rounded border transition-colors",
                typeFilter === t
                  ? "bg-[#1f2125] border-[#2a2d33] text-[#e8e6e0]"
                  : "border-transparent text-[#808389] hover:text-[#a8abb3]"
              )}
            >
              {t === "all" ? "*" : TYPE_LABELS[t].toUpperCase()}
            </button>
          ))}
        </div>
        <div className="ml-auto font-mono text-[11px] text-[#808389]">
          {rows.length} / {ENTITIES.length} rows
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-[#0d0e10] border-b border-[#1f2125] z-10">
            <tr className="text-left">
              <th className="px-6 py-2.5 font-mono text-[10px] tracking-[0.15em] text-[#808389] font-normal w-12">#</th>
              <SortHeader label="NAME" active={sortKey === "name"} dir={sortDir} onClick={() => toggleSort("name")} />
              <SortHeader label="TYPE" active={sortKey === "type"} dir={sortDir} onClick={() => toggleSort("type")} />
              <SortHeader
                label="CLUSTER"
                active={sortKey === "cluster"}
                dir={sortDir}
                onClick={() => toggleSort("cluster")}
              />
              <th className="px-3 py-2.5 font-mono text-[10px] tracking-[0.15em] text-[#808389] font-normal">
                POSITION (EXCERPT)
              </th>
              <th className="px-3 py-2.5 font-mono text-[10px] tracking-[0.15em] text-[#808389] font-normal">
                STAKES
              </th>
              <SortHeader
                label="EDGES"
                active={sortKey === "connections"}
                dir={sortDir}
                onClick={() => toggleSort("connections")}
                align="right"
              />
              <SortHeader
                label="FUND.SRC"
                active={sortKey === "funding"}
                dir={sortDir}
                onClick={() => toggleSort("funding")}
                align="right"
              />
              <th className="px-6 py-2.5 font-mono text-[10px] tracking-[0.15em] text-[#808389] font-normal text-right">
                CITES
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e, i) => {
              const c = clusterById(e.cluster)!
              return (
                <tr
                  key={e.id}
                  onClick={() => onOpenEntity(e)}
                  className="border-b border-[#1f2125] hover:bg-[#131518] cursor-pointer transition-colors"
                >
                  <td className="px-6 py-3 font-mono text-[11px] text-[#808389]">
                    {String(i + 1).padStart(3, "0")}
                  </td>
                  <td className="py-3 pr-3 text-[#e8e6e0] text-[13px]">
                    <div className="font-medium">{e.name}</div>
                    <div className="text-[#a8abb3] text-[12px] mt-0.5 line-clamp-1">{e.bio}</div>
                  </td>
                  <td className="px-3 py-3 text-[#a8abb3] text-[12px]">{TYPE_LABELS[e.type]}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.color }} />
                      <span className="font-mono text-[11px] text-[#a8abb3] uppercase tracking-wider">
                        {c.label.split(" / ")[0]}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-[#a8abb3] text-[12px] max-w-md">
                    <span className="line-clamp-1 italic">
                      "{e.positions[0] || "—"}"
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1">
                      {stakesFor(e.id).map((s, si) => {
                        const meta = STAKE_META[s.kind]
                        const Icon = meta.icon
                        return (
                          <span
                            key={si}
                            className="h-5 w-5 rounded flex items-center justify-center"
                            style={{ background: `${meta.tone}22`, color: meta.tone }}
                            title={`${meta.label}: ${s.note}`}
                          >
                            <Icon className="h-3 w-3" />
                          </span>
                        )
                      })}
                    </div>
                  </td>
                  <td className="px-3 py-3 font-mono text-[12px] text-[#e8e6e0] text-right">
                    {e.connections.length}
                  </td>
                  <td className="px-3 py-3 font-mono text-[12px] text-[#e8e6e0] text-right">
                    {e.funding.length}
                  </td>
                  <td className="px-6 py-3 font-mono text-[12px] text-[#f59e0b] text-right">
                    {e.sources.length}
                  </td>
                </tr>
              )
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={9} className="py-16 text-center font-mono text-[12px] text-[#808389]">
                  no rows match filters
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

interface SortHeaderProps {
  label: string
  active: boolean
  dir: "asc" | "desc"
  onClick: () => void
  align?: "left" | "right"
}
function SortHeader({ label, active, dir, onClick, align = "left" }: SortHeaderProps) {
  void CLUSTERS // retain import
  return (
    <th className={cn("px-3 py-2.5 font-normal", align === "right" && "text-right")}>
      <button
        onClick={onClick}
        className={cn(
          "font-mono text-[10px] tracking-[0.15em] inline-flex items-center gap-1 transition-colors",
          active ? "text-[#f59e0b]" : "text-[#808389] hover:text-[#a8abb3]"
        )}
      >
        {label}
        <ArrowUpDown
          className={cn("h-3 w-3", active && dir === "desc" && "rotate-180 transition-transform")}
        />
      </button>
    </th>
  )
}
