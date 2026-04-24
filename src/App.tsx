import { useEffect, useState } from "react"
import Header from "@/components/Header"
import ClusterLegend from "@/components/ClusterLegend"
import EntityTable from "@/components/EntityTable"
import EntityDetail from "@/components/EntityDetail"
import NetworkGraph from "@/components/NetworkGraph"
import { ENTITIES } from "@/data/entities"
import { CLUSTERS } from "@/data/clusters"
import type { Cluster, Entity } from "@/types"
import { cn } from "@/lib/utils"
import { Network, List, Info } from "lucide-react"

function App() {
  // Force dark mode
  useEffect(() => {
    document.documentElement.classList.add("dark")
  }, [])

  const [tab, setTab] = useState<"graph" | "index">("graph")
  const [activeCluster, setActiveCluster] = useState<Cluster | "all">("all")
  const [selectedEntity, setSelectedEntity] = useState<Entity | null>(null)
  const [query, setQuery] = useState("")
  const [hoveredEntityId, setHoveredEntityId] = useState<string | null>(null)
  const [showAbout, setShowAbout] = useState(false)

  const filteredCount = ENTITIES.filter(
    (e) => activeCluster === "all" || e.cluster === activeCluster
  ).length

  const totalEdges = Math.round(
    ENTITIES.reduce((acc, e) => acc + e.connections.length, 0) / 2
  )

  return (
    <div className="min-h-screen bg-[#0d0e10] text-[#e8e6e0] font-[Inter,sans-serif] flex flex-col">
      <Header />

      {/* Title block */}
      <div className="border-b border-[#1f2125] px-6 py-6">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div className="max-w-2xl">
            <div className="font-mono text-[10px] tracking-[0.2em] text-[#f59e0b] mb-2">
              // OPEN RESEARCH CATALOG
            </div>
            <h1 className="text-[28px] font-semibold tracking-tight leading-tight">
              AI-skeptic network
            </h1>
            <p className="text-[13px] text-[#8a8d96] mt-2 leading-relaxed">
              Individuals, outlets, institutes, and unions publishing or organizing critical
              positions on AI — catalogued by narrative cluster with documented affiliations,
              funding sources, and citations.
            </p>
          </div>
          <button
            onClick={() => setShowAbout((v) => !v)}
            className="font-mono text-[10px] tracking-wider text-[#8a8d96] hover:text-[#f59e0b] border border-[#1f2125] hover:border-[#2a2d33] rounded px-3 py-1.5 flex items-center gap-1.5"
          >
            <Info className="h-3 w-3" />
            {showAbout ? "HIDE METHODOLOGY" : "METHODOLOGY"}
          </button>
        </div>

        {showAbout && <AboutPanel />}
      </div>

      {/* Stats strip */}
      <div className="border-b border-[#1f2125] px-6 py-3 flex items-center gap-8 text-[11px] font-mono">
        <Stat label="entities" value={ENTITIES.length} accent />
        <Stat label="edges mapped" value={totalEdges} />
        <Stat label="clusters" value={CLUSTERS.length} />
        <Stat label="in view" value={filteredCount} />
        <Stat
          label="citations"
          value={ENTITIES.reduce((a, e) => a + e.sources.length, 0)}
        />
      </div>

      {/* Filter row */}
      <div className="border-b border-[#1f2125] px-6 py-3 flex items-center gap-3 flex-wrap">
        <div className="font-mono text-[10px] tracking-wider text-[#5a5d65] mr-1">
          FILTER BY CLUSTER
        </div>
        <ClusterLegend activeCluster={activeCluster} onSelect={setActiveCluster} />
      </div>

      {/* Tab switcher */}
      <div className="border-b border-[#1f2125] px-6 flex items-stretch">
        <TabButton
          active={tab === "graph"}
          onClick={() => setTab("graph")}
          icon={<Network className="h-3.5 w-3.5" />}
        >
          Network Graph
        </TabButton>
        <TabButton
          active={tab === "index"}
          onClick={() => setTab("index")}
          icon={<List className="h-3.5 w-3.5" />}
        >
          Index Table
        </TabButton>
        <div className="flex-1" />
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col min-h-[720px]">
        {tab === "graph" ? (
          <NetworkGraph
            activeCluster={activeCluster}
            query={query}
            onOpenEntity={setSelectedEntity}
            hoveredEntityId={hoveredEntityId}
            onHover={setHoveredEntityId}
          />
        ) : (
          <EntityTable
            activeCluster={activeCluster}
            onOpenEntity={setSelectedEntity}
            query={query}
            onQueryChange={setQuery}
          />
        )}
      </div>

      <EntityDetail
        entity={selectedEntity}
        onClose={() => setSelectedEntity(null)}
        onOpenEntity={(e) => setSelectedEntity(e)}
      />

      {/* Footer */}
      <div className="border-t border-[#1f2125] px-6 py-3 font-mono text-[9px] text-[#5a5d65] flex items-center justify-between">
        <span>
          All entries drawn from public sources. No inference without citation. Contributions,
          corrections, and additional sourcing welcome.
        </span>
        <span>
          Build: atlas.ai-skeptic / v0.1 / 2026-04-24
        </span>
      </div>
    </div>
  )
}

function Stat({ label, value, accent }: { label: string; value: number | string; accent?: boolean }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className={cn("text-[14px]", accent ? "text-[#f59e0b]" : "text-[#e8e6e0]")}>{value}</span>
      <span className="text-[#5a5d65] tracking-wider">{label}</span>
    </div>
  )
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-4 py-3 text-[12px] font-medium tracking-tight transition-colors relative",
        active ? "text-[#e8e6e0]" : "text-[#5a5d65] hover:text-[#8a8d96]"
      )}
    >
      {icon}
      {children}
      {active && <div className="absolute bottom-0 inset-x-0 h-[2px] bg-[#f59e0b]" />}
    </button>
  )
}

function AboutPanel() {
  return (
    <div className="mt-5 p-5 bg-[#131518] border border-[#1f2125] rounded max-w-3xl">
      <div className="font-mono text-[10px] tracking-[0.15em] text-[#f59e0b] mb-3">// ABOUT</div>
      <div className="space-y-3 text-[12px] text-[#d4d2cc] leading-relaxed">
        <p>
          This catalog maps prominent public voices critical of AI — not to label anyone a
          "propagandist," but to let researchers see the structure of the criticism space:
          who argues what, from what institutional position, with whose funding.
        </p>
        <p>
          Entries are grouped into six narrative clusters (bubble/economics, harm/ethics, technical
          skepticism, existential risk, labor/creative, copyright). Many individuals span clusters;
          primary cluster is assigned by their most-frequent public framing.
        </p>
        <p>
          <span className="text-[#f59e0b]">Sourcing rule:</span> every affiliation, funding claim, and
          reach figure must link to a public-record source — official websites, 990 filings, published
          journalism, or the entity's own statements. No inferences without citation.
        </p>
        <p>
          <span className="text-[#f59e0b]">What this tool does not do:</span> it does not score
          "credibility," does not claim coordination, and does not collapse legitimate academic
          critique with commercial bubble-calling. Cluster the data yourself and draw your own
          conclusions.
        </p>
      </div>
    </div>
  )
}

export default App
