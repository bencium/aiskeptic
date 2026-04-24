import { useEffect, useState } from "react"
import Header from "@/components/Header"
import ClusterLegend from "@/components/ClusterLegend"
import EntityTable from "@/components/EntityTable"
import EntityDetail from "@/components/EntityDetail"
import NetworkGraph from "@/components/NetworkGraph"
import FundingFlowView from "@/components/FundingFlow"
import NarrativeView from "@/components/NarrativeView"
import ExplainerView from "@/components/ExplainerView"
import GlobalMapView from "@/components/GlobalMap"
import TimelineView from "@/components/TimelineView"
import SignatoriesView from "@/components/SignatoriesView"
import CommandPalette from "@/components/CommandPalette"
import { ENTITIES } from "@/data/entities"
import { CLUSTERS } from "@/data/clusters"
import { FUNDING_FLOWS } from "@/data/fundingFlows"
import { NARRATIVES } from "@/data/narratives"
import { TIMELINE_EVENTS } from "@/data/timeline"
import { OPEN_LETTERS } from "@/data/openLetters"
import type { Cluster, Entity } from "@/types"
import { cn } from "@/lib/utils"
import {
  Network,
  List,
  Info,
  GitBranch,
  Quote,
  BookOpen,
  Globe,
  Clock,
  FileText,
} from "lucide-react"

function App() {
  // Force dark mode
  useEffect(() => {
    document.documentElement.classList.add("dark")
  }, [])

  const [tab, setTab] = useState<
    | "graph"
    | "index"
    | "funding"
    | "narratives"
    | "explainer"
    | "map"
    | "timeline"
    | "signatories"
  >("graph")
  const [activeCluster, setActiveCluster] = useState<Cluster | "all">("all")
  const [selectedEntity, setSelectedEntity] = useState<Entity | null>(null)
  const [query, setQuery] = useState("")
  const [hoveredEntityId, setHoveredEntityId] = useState<string | null>(null)
  const [showAbout, setShowAbout] = useState(false)
  const [amplifierFilter, setAmplifierFilter] = useState<{
    label: string
    entityIds: string[]
  } | null>(null)
  const [paletteOpen, setPaletteOpen] = useState(false)

  const filteredCount = ENTITIES.filter(
    (e) => activeCluster === "all" || e.cluster === activeCluster
  ).length

  const totalEdges = Math.round(
    ENTITIES.reduce((acc, e) => acc + e.connections.length, 0) / 2
  )

  return (
    <div className="min-h-screen bg-[#0d0e10] text-[#e8e6e0] font-[Inter,sans-serif] flex flex-col">
      <Header onOpenPalette={() => setPaletteOpen(true)} />

      {/* Title block */}
      <div className="border-b border-[#1f2125] px-6 py-6">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div className="max-w-2xl">
            <div className="font-mono text-[11px] tracking-[0.2em] text-[#f59e0b] mb-2">
              // OPEN RESEARCH CATALOG
            </div>
            <h1 className="text-[28px] font-semibold tracking-tight leading-tight">
              AI-skeptic network
            </h1>
            <p className="text-[13px] text-[#a8abb3] mt-2 leading-relaxed">
              Individuals, outlets, institutes, and unions publishing or organizing critical
              positions on AI — catalogued by narrative cluster with documented affiliations,
              funding sources, and citations.
            </p>
          </div>
          <button
            onClick={() => setShowAbout((v) => !v)}
            className="font-mono text-[11px] tracking-wider text-[#a8abb3] hover:text-[#f59e0b] border border-[#1f2125] hover:border-[#2a2d33] rounded px-3 py-1.5 flex items-center gap-1.5"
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
        <Stat label="funding flows" value={FUNDING_FLOWS.length} />
        <Stat label="narratives" value={NARRATIVES.length} />
        <Stat label="timeline events" value={TIMELINE_EVENTS.length} />
        <Stat label="open letters" value={OPEN_LETTERS.length} />
      </div>

      {/* Filter row */}
      <div className="border-b border-[#1f2125] px-6 py-3 flex items-center gap-3 flex-wrap">
        <div className="font-mono text-[11px] tracking-wider text-[#808389] mr-1">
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
        <TabButton
          active={tab === "funding"}
          onClick={() => setTab("funding")}
          icon={<GitBranch className="h-3.5 w-3.5" />}
        >
          Funding Flow
        </TabButton>
        <TabButton
          active={tab === "narratives"}
          onClick={() => setTab("narratives")}
          icon={<Quote className="h-3.5 w-3.5" />}
        >
          Narratives
        </TabButton>
        <TabButton
          active={tab === "explainer"}
          onClick={() => setTab("explainer")}
          icon={<BookOpen className="h-3.5 w-3.5" />}
        >
          Why
        </TabButton>
        <TabButton
          active={tab === "map"}
          onClick={() => setTab("map")}
          icon={<Globe className="h-3.5 w-3.5" />}
        >
          Global Map
        </TabButton>
        <TabButton
          active={tab === "timeline"}
          onClick={() => setTab("timeline")}
          icon={<Clock className="h-3.5 w-3.5" />}
        >
          Timeline
        </TabButton>
        <TabButton
          active={tab === "signatories"}
          onClick={() => setTab("signatories")}
          icon={<FileText className="h-3.5 w-3.5" />}
        >
          Signatories
        </TabButton>
        <div className="flex-1" />
      </div>

      {/* Cross-tab amplifier filter banner */}
      {amplifierFilter && (
        <div className="border-b border-[#f59e0b]/40 bg-[#f59e0b]/[0.06] px-6 py-2.5 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-[10px] tracking-[0.15em] text-[#f59e0b]">
              // FILTER ACTIVE
            </span>
            <span className="text-[12px] text-[#e8e6e0] truncate">
              <span className="text-[#a8abb3]">amplifiers of</span>{" "}
              <span className="italic">"{amplifierFilter.label}"</span>{" "}
              <span className="text-[#808389]">
                ({amplifierFilter.entityIds.length} entities)
              </span>
            </span>
          </div>
          <button
            onClick={() => setAmplifierFilter(null)}
            className="font-mono text-[10px] tracking-wider text-[#f59e0b] border border-[#f59e0b]/40 hover:bg-[#f59e0b]/10 rounded px-2.5 py-1"
          >
            CLEAR FILTER ×
          </button>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 flex flex-col min-h-[720px]">
        {tab === "graph" && (
          <NetworkGraph
            activeCluster={activeCluster}
            query={query}
            onOpenEntity={setSelectedEntity}
            hoveredEntityId={hoveredEntityId}
            onHover={setHoveredEntityId}
            amplifierFilter={amplifierFilter?.entityIds ?? null}
          />
        )}
        {tab === "index" && (
          <EntityTable
            activeCluster={activeCluster}
            onOpenEntity={setSelectedEntity}
            query={query}
            onQueryChange={setQuery}
            amplifierFilter={amplifierFilter?.entityIds ?? null}
          />
        )}
        {tab === "funding" && <FundingFlowView onOpenEntity={setSelectedEntity} />}
        {tab === "narratives" && (
          <NarrativeView
            activeCluster={activeCluster}
            onOpenEntity={setSelectedEntity}
            amplifierFilter={amplifierFilter?.entityIds ?? null}
          />
        )}
        {tab === "explainer" && (
          <ExplainerView activeCluster={activeCluster} onOpenEntity={setSelectedEntity} />
        )}
        {tab === "map" && (
          <GlobalMapView
            activeCluster={activeCluster}
            onOpenEntity={setSelectedEntity}
            amplifierFilter={amplifierFilter?.entityIds ?? null}
          />
        )}
        {tab === "timeline" && (
          <TimelineView
            activeCluster={activeCluster}
            onOpenEntity={setSelectedEntity}
            onSetAmplifierFilter={(label, entityIds) =>
              setAmplifierFilter({ label, entityIds })
            }
          />
        )}
        {tab === "signatories" && (
          <SignatoriesView
            onOpenEntity={setSelectedEntity}
            amplifierFilter={amplifierFilter?.entityIds ?? null}
          />
        )}
      </div>

      <EntityDetail
        entity={selectedEntity}
        onClose={() => setSelectedEntity(null)}
        onOpenEntity={(e) => setSelectedEntity(e)}
      />

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        onOpenEntity={setSelectedEntity}
        onNavigate={setTab}
      />

      {/* Footer */}
      <div className="border-t border-[#1f2125] px-6 py-3 font-mono text-[10px] text-[#808389] flex items-center justify-between">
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
      <span className="text-[#808389] tracking-wider">{label}</span>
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
        active ? "text-[#e8e6e0]" : "text-[#808389] hover:text-[#a8abb3]"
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
      <div className="font-mono text-[11px] tracking-[0.15em] text-[#f59e0b] mb-3">// ABOUT</div>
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
          <span className="text-[#f59e0b]">Stakes annotations:</span> entities with documented
          financial or institutional interests in the position they elevate are tagged (dashed ring
          in the graph / map, icons in the table, a "Stakes" section in the detail panel). These
          are <span className="italic">transparency</span> flags, not "bad faith" flags — every
          journalist, academic, union, and nonprofit has some stake. We surface the ones that are
          publicly documented so you can weigh positions with context.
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
