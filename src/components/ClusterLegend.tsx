import { CLUSTERS } from "@/data/clusters"
import { ENTITIES } from "@/data/entities"
import type { Cluster } from "@/types"
import { cn } from "@/lib/utils"

interface Props {
  activeCluster: Cluster | "all"
  onSelect: (c: Cluster | "all") => void
}

export default function ClusterLegend({ activeCluster, onSelect }: Props) {
  const counts = CLUSTERS.map((c) => ({
    ...c,
    count: ENTITIES.filter((e) => e.cluster === c.id).length,
  }))

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        onClick={() => onSelect("all")}
        className={cn(
          "font-mono text-[10px] tracking-wider px-2.5 py-1.5 rounded border transition-colors",
          activeCluster === "all"
            ? "bg-[#1f2125] border-[#2a2d33] text-[#e8e6e0]"
            : "bg-transparent border-[#1f2125] text-[#5a5d65] hover:text-[#8a8d96] hover:border-[#2a2d33]"
        )}
      >
        ALL <span className="text-[#5a5d65] ml-1">{ENTITIES.length}</span>
      </button>
      {counts.map((c) => {
        const active = activeCluster === c.id
        return (
          <button
            key={c.id}
            onClick={() => onSelect(c.id)}
            className={cn(
              "font-mono text-[10px] tracking-wider px-2.5 py-1.5 rounded border flex items-center gap-1.5 transition-colors",
              active
                ? "bg-[#1f2125] border-[#2a2d33] text-[#e8e6e0]"
                : "bg-transparent border-[#1f2125] text-[#5a5d65] hover:text-[#8a8d96] hover:border-[#2a2d33]"
            )}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: c.color, boxShadow: active ? `0 0 6px ${c.color}` : "none" }}
            />
            {c.label.toUpperCase()}
            <span className="text-[#5a5d65] ml-1">{c.count}</span>
          </button>
        )
      })}
    </div>
  )
}
