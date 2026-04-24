import { useEffect, useMemo, useRef, useState } from "react"
import { ENTITIES } from "@/data/entities"
import { CLUSTERS, clusterById } from "@/data/clusters"
import { stakesFor } from "@/data/stakes"
import type { Entity, Cluster } from "@/types"

interface Props {
  activeCluster: Cluster | "all"
  query: string
  onOpenEntity: (e: Entity) => void
  hoveredEntityId: string | null
  onHover: (id: string | null) => void
  amplifierFilter?: string[] | null
}

interface Node {
  id: string
  x: number
  y: number
  vx: number
  vy: number
  cluster: Cluster
  radius: number
  entity: Entity
}

interface Edge {
  source: string
  target: string
}

const WIDTH = 1200
const HEIGHT = 720
const CENTER_X = WIDTH / 2
const CENTER_Y = HEIGHT / 2

function showLabel(
  n: Node,
  emphasize: boolean,
  dimmed: boolean,
  k: number,
  clusterFiltered: boolean
): boolean {
  if (emphasize) return true
  if (dimmed) return false
  // When filtered to a single cluster: show all labels in the cluster
  if (clusterFiltered) return true
  // At low zoom: only hub nodes (3+ connections)
  if (k < 1) return n.entity.connections.length >= 3
  // At default zoom: hub nodes + moderately connected (2+)
  if (k < 1.4) return n.entity.connections.length >= 2
  // Zoomed in: everyone
  return true
}

function clusterAnchor(cluster: Cluster): { x: number; y: number } {
  const i = CLUSTERS.findIndex((c) => c.id === cluster)
  const angle = (i / CLUSTERS.length) * Math.PI * 2 - Math.PI / 2
  const r = 240
  return { x: CENTER_X + Math.cos(angle) * r, y: CENTER_Y + Math.sin(angle) * r }
}

export default function NetworkGraph({
  activeCluster,
  query,
  onOpenEntity,
  hoveredEntityId,
  onHover,
  amplifierFilter,
}: Props) {
  const ampSet = amplifierFilter ? new Set(amplifierFilter) : null
  const svgRef = useRef<SVGSVGElement>(null)
  const [nodes, setNodes] = useState<Node[]>([])
  const [edges, setEdges] = useState<Edge[]>([])
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 })
  const dragState = useRef<{ dragging: boolean; lastX: number; lastY: number }>({
    dragging: false,
    lastX: 0,
    lastY: 0,
  })

  // Build graph once
  const initialGraph = useMemo(() => {
    const nodeList: Node[] = ENTITIES.map((e) => {
      const anchor = clusterAnchor(e.cluster)
      return {
        id: e.id,
        x: anchor.x + (Math.random() - 0.5) * 120,
        y: anchor.y + (Math.random() - 0.5) * 120,
        vx: 0,
        vy: 0,
        cluster: e.cluster,
        radius: 6 + Math.min(12, e.connections.length * 1.2),
        entity: e,
      }
    })
    const edgeSet = new Set<string>()
    const edgeList: Edge[] = []
    ENTITIES.forEach((e) => {
      e.connections.forEach((targetId) => {
        const a = e.id < targetId ? e.id : targetId
        const b = e.id < targetId ? targetId : e.id
        const key = `${a}->${b}`
        if (!edgeSet.has(key) && ENTITIES.some((x) => x.id === targetId)) {
          edgeSet.add(key)
          edgeList.push({ source: a, target: b })
        }
      })
    })
    return { nodes: nodeList, edges: edgeList }
  }, [])

  // Run simulation
  useEffect(() => {
    const nodeList = initialGraph.nodes.map((n) => ({ ...n }))
    const edgeList = initialGraph.edges
    const nodeMap = new Map(nodeList.map((n) => [n.id, n]))

    const LINK_DIST = 100
    const REPULSION = 3600
    const CENTER_PULL = 0.012
    const CLUSTER_PULL = 0.032
    const DAMPING = 0.82
    const STEPS = 500
    const MIN_NODE_DIST = 34

    for (let step = 0; step < STEPS; step++) {
      for (const n of nodeList) {
        n.vx *= DAMPING
        n.vy *= DAMPING
      }
      // Repulsion
      for (let i = 0; i < nodeList.length; i++) {
        for (let j = i + 1; j < nodeList.length; j++) {
          const a = nodeList[i]
          const b = nodeList[j]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const d2 = dx * dx + dy * dy + 0.01
          const d = Math.sqrt(d2)
          const f = REPULSION / d2
          const fx = (f * dx) / d
          const fy = (f * dy) / d
          a.vx -= fx
          a.vy -= fy
          b.vx += fx
          b.vy += fy
        }
      }
      // Link spring
      for (const e of edgeList) {
        const a = nodeMap.get(e.source)
        const b = nodeMap.get(e.target)
        if (!a || !b) continue
        const dx = b.x - a.x
        const dy = b.y - a.y
        const d = Math.sqrt(dx * dx + dy * dy) + 0.01
        const diff = d - LINK_DIST
        const fx = (diff * dx) / d * 0.12
        const fy = (diff * dy) / d * 0.12
        a.vx += fx
        a.vy += fy
        b.vx -= fx
        b.vy -= fy
      }
      // Cluster anchor pull
      for (const n of nodeList) {
        const anchor = clusterAnchor(n.cluster)
        n.vx += (anchor.x - n.x) * CLUSTER_PULL
        n.vy += (anchor.y - n.y) * CLUSTER_PULL
      }
      // Center gravity
      for (const n of nodeList) {
        n.vx += (CENTER_X - n.x) * CENTER_PULL
        n.vy += (CENTER_Y - n.y) * CENTER_PULL
      }
      // Integrate
      for (const n of nodeList) {
        n.x += n.vx
        n.y += n.vy
      }
      // Hard separation pass — push any pair closer than MIN_NODE_DIST apart
      for (let i = 0; i < nodeList.length; i++) {
        for (let j = i + 1; j < nodeList.length; j++) {
          const a = nodeList[i]
          const b = nodeList[j]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const d = Math.sqrt(dx * dx + dy * dy) + 0.01
          const minDist = MIN_NODE_DIST + a.radius + b.radius
          if (d < minDist) {
            const overlap = (minDist - d) / 2
            const ux = dx / d
            const uy = dy / d
            a.x -= ux * overlap
            a.y -= uy * overlap
            b.x += ux * overlap
            b.y += uy * overlap
          }
        }
      }
    }

    setNodes(nodeList)
    setEdges(edgeList)
  }, [initialGraph])

  // Pan + zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const delta = -e.deltaY * 0.001
    const nextK = Math.max(0.4, Math.min(2.5, transform.k * (1 + delta)))
    setTransform((t) => ({ ...t, k: nextK }))
  }
  const handleMouseDown = (e: React.MouseEvent) => {
    dragState.current = { dragging: true, lastX: e.clientX, lastY: e.clientY }
  }
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragState.current.dragging) return
    const dx = e.clientX - dragState.current.lastX
    const dy = e.clientY - dragState.current.lastY
    dragState.current.lastX = e.clientX
    dragState.current.lastY = e.clientY
    setTransform((t) => ({ ...t, x: t.x + dx, y: t.y + dy }))
  }
  const handleMouseUp = () => {
    dragState.current.dragging = false
  }

  const resetView = () => setTransform({ x: 0, y: 0, k: 1 })

  const q = query.trim().toLowerCase()
  const isDimmed = (n: Node) => {
    if (activeCluster !== "all" && n.cluster !== activeCluster) return true
    if (q && !n.entity.name.toLowerCase().includes(q) && !n.entity.bio.toLowerCase().includes(q))
      return true
    if (ampSet && !ampSet.has(n.entity.id)) return true
    return false
  }

  const hoveredNode = hoveredEntityId ? nodes.find((n) => n.id === hoveredEntityId) : null
  const connectedIds = new Set<string>()
  if (hoveredNode) {
    for (const e of edges) {
      if (e.source === hoveredNode.id) connectedIds.add(e.target)
      if (e.target === hoveredNode.id) connectedIds.add(e.source)
    }
  }

  return (
    <div className="relative flex-1 bg-[#0d0e10] overflow-hidden">
      {/* Grid background */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage:
            "linear-gradient(#1f2125 1px, transparent 1px), linear-gradient(90deg, #1f2125 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full h-full cursor-grab active:cursor-grabbing relative"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <g transform={`translate(${transform.x} ${transform.y}) scale(${transform.k})`}>
          {/* Edges */}
          <g>
            {edges.map((e, i) => {
              const a = nodes.find((n) => n.id === e.source)
              const b = nodes.find((n) => n.id === e.target)
              if (!a || !b) return null
              const isConnected =
                hoveredNode && (e.source === hoveredNode.id || e.target === hoveredNode.id)
              const bothVisible = !isDimmed(a) && !isDimmed(b)
              return (
                <line
                  key={i}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={isConnected ? "#f59e0b" : "#2a2d33"}
                  strokeWidth={isConnected ? 1.2 : 0.6}
                  opacity={bothVisible ? (isConnected ? 0.9 : 0.5) : 0.08}
                />
              )
            })}
          </g>
          {/* Nodes */}
          <g>
            {nodes.map((n) => {
              const c = clusterById(n.cluster)!
              const dimmed = isDimmed(n)
              const isHovered = n.id === hoveredEntityId
              const isLinked = connectedIds.has(n.id)
              const emphasize = isHovered || isLinked
              return (
                <g
                  key={n.id}
                  transform={`translate(${n.x} ${n.y})`}
                  className="cursor-pointer"
                  onMouseEnter={() => onHover(n.id)}
                  onMouseLeave={() => onHover(null)}
                  onClick={() => onOpenEntity(n.entity)}
                >
                  {emphasize && (
                    <circle r={n.radius + 6} fill={c.color} opacity={0.18} />
                  )}
                  {stakesFor(n.entity.id).length > 0 && !dimmed && (
                    <circle
                      r={n.radius + 3}
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth={1.2}
                      strokeDasharray="2 3"
                      opacity={0.85}
                    />
                  )}
                  <circle
                    r={n.radius}
                    fill={c.color}
                    opacity={dimmed ? 0.12 : emphasize ? 1 : 0.88}
                    stroke={emphasize ? "#fff" : "none"}
                    strokeWidth={emphasize ? 1.5 : 0}
                  />
                  {showLabel(n, emphasize, dimmed, transform.k, activeCluster !== "all") && (
                    <text
                      x={n.radius + 4}
                      y={3}
                      fontSize={emphasize ? 13 : 11}
                      fontFamily="Inter, sans-serif"
                      fontWeight={emphasize ? 600 : 400}
                      fill={emphasize ? "#e8e6e0" : "#a8abb3"}
                      opacity={dimmed ? 0 : 1}
                      style={{ paintOrder: "stroke", stroke: "#0d0e10", strokeWidth: 3 }}
                    >
                      {n.entity.name}
                    </text>
                  )}
                </g>
              )
            })}
          </g>
        </g>
      </svg>

      {/* Controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-1.5">
        <button
          onClick={() => setTransform((t) => ({ ...t, k: Math.min(2.5, t.k * 1.2) }))}
          className="h-8 w-8 rounded bg-[#131518] border border-[#1f2125] text-[#a8abb3] hover:text-[#e8e6e0] hover:border-[#2a2d33] font-mono text-sm"
        >
          +
        </button>
        <button
          onClick={() => setTransform((t) => ({ ...t, k: Math.max(0.4, t.k / 1.2) }))}
          className="h-8 w-8 rounded bg-[#131518] border border-[#1f2125] text-[#a8abb3] hover:text-[#e8e6e0] hover:border-[#2a2d33] font-mono text-sm"
        >
          −
        </button>
        <button
          onClick={resetView}
          className="h-8 w-8 rounded bg-[#131518] border border-[#1f2125] text-[#808389] hover:text-[#e8e6e0] hover:border-[#2a2d33] font-mono text-[9px]"
          title="Reset view"
        >
          RST
        </button>
      </div>

      {/* Help overlay */}
      <div className="absolute bottom-4 left-4 font-mono text-[11px] text-[#808389] pointer-events-none">
        drag to pan · scroll to zoom · click node for detail
      </div>

      {/* Hovered entity tooltip */}
      {hoveredNode && (
        <div className="absolute top-4 left-4 bg-[#131518] border border-[#1f2125] rounded px-3 py-2 max-w-xs pointer-events-none">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: clusterById(hoveredNode.cluster)!.color }}
            />
            <span className="font-mono text-[9px] tracking-wider uppercase text-[#808389]">
              {clusterById(hoveredNode.cluster)!.label}
            </span>
          </div>
          <div className="text-[13px] text-[#e8e6e0] font-medium">{hoveredNode.entity.name}</div>
          <div className="text-[11px] text-[#a8abb3] mt-1 line-clamp-2">
            {hoveredNode.entity.bio}
          </div>
          <div className="font-mono text-[9px] text-[#808389] mt-2">
            {hoveredNode.entity.connections.length} edges · click for detail
          </div>
        </div>
      )}
    </div>
  )
}
