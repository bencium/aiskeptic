import { useMemo, useState } from "react"
import {
  FUNDING_NODES,
  FUNDING_FLOWS,
  fundingNodeById,
  type FundingFlow,
  type FundingNode,
} from "@/data/fundingFlows"
import { ENTITIES } from "@/data/entities"
import type { Entity } from "@/types"
import { ExternalLink } from "lucide-react"

interface Props {
  onOpenEntity: (e: Entity) => void
}

const WIDTH = 1280
const HEIGHT = 660
const COL_X = [170, 640, 1110]
const NODE_W = 14
const TOP_PAD = 32
const BOT_PAD = 32
const NODE_GAP = 14

interface NodeLayout {
  node: FundingNode
  inTotal: number
  outTotal: number
  size: number
  y: number
  height: number
  color: string
}

interface FlowLayout {
  flow: FundingFlow
  path: string
  color: string
  thickness: number
}

function computeLayout() {
  const states: Record<string, NodeLayout> = {}
  FUNDING_NODES.forEach((n) => {
    states[n.id] = {
      node: n,
      inTotal: 0,
      outTotal: 0,
      size: 0,
      y: 0,
      height: 0,
      color: nodeFill(n),
    }
  })
  FUNDING_FLOWS.forEach((f) => {
    states[f.source].outTotal += f.weight
    states[f.target].inTotal += f.weight
  })
  FUNDING_NODES.forEach((n) => {
    const s = states[n.id]
    s.size = Math.max(s.inTotal, s.outTotal)
  })

  // Per column bucket
  const cols: Record<number, FundingNode[]> = { 1: [], 2: [], 3: [] }
  FUNDING_NODES.forEach((n) => cols[n.column].push(n))

  // Scale to fit tallest column
  let maxColHeight = 0
  Object.values(cols).forEach((ids) => {
    const total = ids.reduce((a, n) => a + states[n.id].size, 0)
    if (total > maxColHeight) maxColHeight = total
  })
  const mostNodes = Math.max(...Object.values(cols).map((c) => c.length))
  const availHeight = HEIGHT - TOP_PAD - BOT_PAD - (mostNodes - 1) * NODE_GAP
  const scale = availHeight / maxColHeight

  // Sort each column by size desc, then place
  ;([1, 2, 3] as const).forEach((col) => {
    const nodes = cols[col]
    nodes.sort((a, b) => states[b.id].size - states[a.id].size)
    const colTotal = nodes.reduce((a, n) => a + states[n.id].size, 0)
    const colHeight = colTotal * scale + (nodes.length - 1) * NODE_GAP
    let y = TOP_PAD + (availHeight + (mostNodes - 1) * NODE_GAP - colHeight) / 2
    nodes.forEach((n) => {
      const s = states[n.id]
      s.height = Math.max(8, s.size * scale)
      s.y = y
      y += s.height + NODE_GAP
    })
  })

  // Decide flow order at each node so ribbons don't cross within a node
  const outgoing: Record<string, FundingFlow[]> = {}
  const incoming: Record<string, FundingFlow[]> = {}
  FUNDING_NODES.forEach((n) => {
    outgoing[n.id] = FUNDING_FLOWS.filter((f) => f.source === n.id).sort(
      (a, b) => states[a.target].y - states[b.target].y
    )
    incoming[n.id] = FUNDING_FLOWS.filter((f) => f.target === n.id).sort(
      (a, b) => states[a.source].y - states[b.source].y
    )
  })

  const srcCursor: Record<string, number> = {}
  const tgtCursor: Record<string, number> = {}
  FUNDING_NODES.forEach((n) => {
    srcCursor[n.id] = 0
    tgtCursor[n.id] = 0
  })

  const flowLayouts: FlowLayout[] = []
  // Process in node-by-node order to honor the sort above
  FUNDING_NODES.forEach((n) => {
    outgoing[n.id].forEach((f) => {
      const src = states[f.source]
      const tgt = states[f.target]
      const h = Math.max(1, f.weight * scale)

      const sy1 = src.y + srcCursor[src.node.id]
      const sy2 = sy1 + h
      srcCursor[src.node.id] += h

      // Target cursor — where does this flow land among incoming?
      const idx = incoming[f.target].indexOf(f)
      const prior = incoming[f.target]
        .slice(0, idx)
        .reduce((a, other) => a + Math.max(1, other.weight * scale), 0)
      const ty1 = tgt.y + prior
      const ty2 = ty1 + h

      const sx = COL_X[src.node.column - 1] + NODE_W
      const ex = COL_X[tgt.node.column - 1]
      const cx1 = sx + (ex - sx) * 0.45
      const cx2 = ex - (ex - sx) * 0.45

      const path =
        `M ${sx} ${sy1} ` +
        `C ${cx1} ${sy1}, ${cx2} ${ty1}, ${ex} ${ty1} ` +
        `L ${ex} ${ty2} ` +
        `C ${cx2} ${ty2}, ${cx1} ${sy2}, ${sx} ${sy2} Z`

      const color = tgt.node.clusterColor || "#a8abb3"
      flowLayouts.push({ flow: f, path, color, thickness: h })
      tgtCursor[tgt.node.id] += h
    })
  })

  return { states, flowLayouts, scale }
}

function nodeFill(n: FundingNode): string {
  if (n.column === 1) return "#d4d2cc" // donors — neutral bright
  if (n.column === 2) return "#f59e0b" // intermediaries — amber highlight
  return n.clusterColor || "#a8abb3" // recipients — cluster color
}

export default function FundingFlowView({ onOpenEntity }: Props) {
  const [hoveredFlowId, setHoveredFlowId] = useState<string | null>(null)
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null)

  const layout = useMemo(() => computeLayout(), [])

  const relatedFlowIds = useMemo(() => {
    if (!hoveredNodeId) return null
    return new Set(
      FUNDING_FLOWS.filter(
        (f) => f.source === hoveredNodeId || f.target === hoveredNodeId
      ).map((f) => f.id)
    )
  }, [hoveredNodeId])

  const handleNodeClick = (node: FundingNode) => {
    if (!node.entityId) return
    const ent = ENTITIES.find((e) => e.id === node.entityId)
    if (ent) onOpenEntity(ent)
  }

  const hoveredFlow = hoveredFlowId
    ? FUNDING_FLOWS.find((f) => f.id === hoveredFlowId) ?? null
    : null

  return (
    <div className="flex-1 bg-[#0d0e10] flex flex-col">
      <div className="px-6 py-4 border-b border-[#1f2125] flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="font-mono text-[11px] tracking-[0.15em] text-[#f59e0b]">
            // FUNDING FLOW
          </div>
          <div className="text-[14px] text-[#e8e6e0] mt-1">
            Documented money flows from donors to AI-critical institutes
          </div>
        </div>
        <div className="flex items-center gap-4 font-mono text-[11px] text-[#a8abb3]">
          <LegendDot label="Donor" color="#d4d2cc" />
          <LegendDot label="Intermediary" color="#f59e0b" />
          <LegendDot label="x-risk recipient" color="#8b5cf6" />
          <LegendDot label="harm/ethics recipient" color="#3b82f6" />
        </div>
      </div>

      <div className="flex-1 overflow-auto relative">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full h-auto"
          style={{ minHeight: 520, maxHeight: 780 }}
          preserveAspectRatio="xMidYMid meet"
        >
          {/* Column headers */}
          <g>
            {(["DONORS", "INTERMEDIARIES", "RECIPIENTS"] as const).map((h, i) => (
              <text
                key={h}
                x={COL_X[i] + NODE_W / 2}
                y={16}
                fontSize={11}
                fontFamily="'JetBrains Mono', monospace"
                fill="#808389"
                textAnchor={i === 2 ? "end" : "start"}
                letterSpacing={2}
              >
                {h}
              </text>
            ))}
          </g>

          {/* Flow ribbons */}
          <g>
            {layout.flowLayouts.map(({ flow, path, color, thickness }) => {
              const isHovered = hoveredFlowId === flow.id
              const isRelated = relatedFlowIds?.has(flow.id) ?? false
              const dimmed =
                (hoveredFlowId !== null && !isHovered) ||
                (relatedFlowIds !== null && !isRelated)
              const opacity = isHovered ? 0.78 : isRelated ? 0.6 : dimmed ? 0.08 : 0.36
              void thickness
              return (
                <path
                  key={flow.id}
                  d={path}
                  fill={color}
                  stroke={isHovered ? "#ffffff" : "none"}
                  strokeWidth={isHovered ? 0.8 : 0}
                  opacity={opacity}
                  onMouseEnter={() => setHoveredFlowId(flow.id)}
                  onMouseLeave={() => setHoveredFlowId(null)}
                  style={{ cursor: "pointer", transition: "opacity 120ms" }}
                />
              )
            })}
          </g>

          {/* Nodes */}
          <g>
            {FUNDING_NODES.map((n) => {
              const s = layout.states[n.id]
              const colX = COL_X[n.column - 1]
              const isHovered = hoveredNodeId === n.id
              const dimmed = hoveredNodeId !== null && !isHovered
              const interactive = !!n.entityId
              const labelX = n.column === 3 ? colX - 10 : colX + NODE_W + 10
              const anchor: "start" | "end" = n.column === 3 ? "end" : "start"
              const sublabel = subLabelFor(n, s)
              return (
                <g
                  key={n.id}
                  onMouseEnter={() => setHoveredNodeId(n.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  onClick={() => handleNodeClick(n)}
                  style={{ cursor: interactive ? "pointer" : "default" }}
                >
                  <rect
                    x={colX}
                    y={s.y}
                    width={NODE_W}
                    height={s.height}
                    fill={s.color}
                    opacity={dimmed ? 0.35 : 1}
                    rx={2}
                  />
                  {isHovered && (
                    <rect
                      x={colX - 2}
                      y={s.y - 2}
                      width={NODE_W + 4}
                      height={s.height + 4}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth={1}
                      opacity={0.6}
                      rx={3}
                    />
                  )}
                  <text
                    x={labelX}
                    y={s.y + Math.max(14, s.height / 2 + 4)}
                    fontSize={13}
                    fontFamily="Inter, sans-serif"
                    fontWeight={500}
                    fill={dimmed ? "#808389" : "#e8e6e0"}
                    textAnchor={anchor}
                    style={{ paintOrder: "stroke", stroke: "#0d0e10", strokeWidth: 3 }}
                  >
                    {n.label}
                    {interactive && (
                      <tspan dx={4} fontSize={10} fill="#f59e0b">
                        ↗
                      </tspan>
                    )}
                  </text>
                  {sublabel && (
                    <text
                      x={labelX}
                      y={s.y + Math.max(14, s.height / 2 + 4) + 16}
                      fontSize={11}
                      fontFamily="'JetBrains Mono', monospace"
                      fill={dimmed ? "#808389" : "#a8abb3"}
                      textAnchor={anchor}
                      style={{ paintOrder: "stroke", stroke: "#0d0e10", strokeWidth: 3 }}
                    >
                      {sublabel}
                    </text>
                  )}
                </g>
              )
            })}
          </g>
        </svg>

        {/* Flow detail tooltip */}
        {hoveredFlow && <FlowTooltip flow={hoveredFlow} />}
      </div>

      {/* Footer / caveat */}
      <div className="px-6 py-3 border-t border-[#1f2125] font-mono text-[11px] text-[#808389] flex items-center justify-between gap-6 flex-wrap">
        <span>
          Flow thickness = weighted prominence (public record), not precise dollar amounts.
          Hover a ribbon for the disclosed amount + citation; click any recipient that's
          in the atlas to see its full profile.
        </span>
        <span className="shrink-0">
          {FUNDING_FLOWS.length} flows · {FUNDING_NODES.length} nodes
        </span>
      </div>
    </div>
  )
}

function subLabelFor(n: FundingNode, s: NodeLayout): string | null {
  if (n.column === 1) {
    if (s.outTotal >= 5) return "major funder"
    return "funder"
  }
  if (n.column === 2) {
    return `in ${s.inTotal} · out ${s.outTotal}`
  }
  return `funded by ${s.inTotal}`
}

function LegendDot({ label, color }: { label: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-sm" style={{ background: color }} />
      <span>{label}</span>
    </span>
  )
}

function FlowTooltip({ flow }: { flow: FundingFlow }) {
  const src = fundingNodeById(flow.source)
  const tgt = fundingNodeById(flow.target)
  return (
    <div className="absolute bottom-4 left-4 max-w-md bg-[#131518] border border-[#2a2d33] rounded px-4 py-3 pointer-events-auto shadow-xl">
      <div className="flex items-center gap-2 font-mono text-[11px] tracking-wider text-[#808389] mb-1.5">
        <span className="text-[#e8e6e0]">{src?.label}</span>
        <span className="text-[#f59e0b]">→</span>
        <span className="text-[#e8e6e0]">{tgt?.label}</span>
      </div>
      <div className="text-[13px] text-[#f59e0b] font-medium mb-1.5">{flow.amountLabel}</div>
      <div className="text-[12px] text-[#d4d2cc] leading-relaxed mb-2">{flow.note}</div>
      <a
        href={flow.citation.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#a8abb3] hover:text-[#f59e0b] transition-colors"
      >
        <ExternalLink className="h-3 w-3" />
        {flow.citation.title}
        {flow.citation.publisher && (
          <span className="text-[#808389]"> — {flow.citation.publisher}</span>
        )}
      </a>
    </div>
  )
}
