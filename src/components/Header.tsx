import { ENTITIES } from "@/data/entities"
import { CLUSTERS } from "@/data/clusters"

interface Props {
  onOpenPalette?: () => void
}

export default function Header({ onOpenPalette }: Props) {
  const edges = ENTITIES.reduce((acc, e) => acc + e.connections.length, 0) / 2
  return (
    <div className="border-b border-[#1f2125] bg-[#0d0e10] sticky top-0 z-30">
      <div className="px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="h-2 w-2 rounded-full bg-[#f59e0b]" />
            <div className="absolute inset-0 h-2 w-2 rounded-full bg-[#f59e0b] animate-ping opacity-60" />
          </div>
          <div className="font-mono text-[11px] tracking-wider text-[#e8e6e0]">
            ATLAS<span className="text-[#808389]">.</span>AI-SKEPTIC
            <span className="text-[#808389] ml-2">/ v0.1</span>
          </div>
        </div>
        <div className="font-mono text-[11px] text-[#808389] flex items-center gap-5">
          <span>
            <span className="text-[#a8abb3]">{ENTITIES.length}</span> nodes
          </span>
          <span>
            <span className="text-[#a8abb3]">{Math.round(edges)}</span> edges
          </span>
          <span>
            <span className="text-[#a8abb3]">{CLUSTERS.length}</span> clusters
          </span>
          <span className="hidden md:inline">
            last updated <span className="text-[#a8abb3]">2026-04-24</span>
          </span>
          {onOpenPalette && (
            <button
              onClick={onOpenPalette}
              className="ml-2 flex items-center gap-1.5 border border-[#1f2125] hover:border-[#2a2d33] rounded px-2 py-1 text-[#a8abb3] hover:text-[#e8e6e0] transition-colors"
            >
              <span>search</span>
              <kbd className="bg-[#1f2125] rounded px-1 text-[10px] text-[#e8e6e0]">⌘K</kbd>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
