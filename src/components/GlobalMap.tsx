import { useMemo, useState } from "react"
import { ENTITIES } from "@/data/entities"
import { LOCATIONS, locationFor } from "@/data/locations"
import { clusterById } from "@/data/clusters"
import { stakesFor } from "@/data/stakes"
import type { Cluster, Entity } from "@/types"
import { MapPin } from "lucide-react"

interface Props {
  activeCluster: Cluster | "all"
  onOpenEntity: (e: Entity) => void
  amplifierFilter?: string[] | null
}

// Equirectangular map: simple and accurate for a sparse dataset like this.
// We crop out the poles and far-right (empty) regions to give the populated
// regions more screen real estate.
const MAP_W = 1440
const MAP_H = 720
// Crop: longitudes -140..40 (= 180deg), latitudes 20..65 (= 45deg)
const LON_MIN = -140
const LON_MAX = 60
const LAT_MIN = 20
const LAT_MAX = 65
const LON_RANGE = LON_MAX - LON_MIN
const LAT_RANGE = LAT_MAX - LAT_MIN

function project(lat: number, lon: number): { x: number; y: number } {
  const x = ((lon - LON_MIN) / LON_RANGE) * MAP_W
  const y = ((LAT_MAX - lat) / LAT_RANGE) * MAP_H
  return { x, y }
}

export default function GlobalMapView({ activeCluster, onOpenEntity, amplifierFilter }: Props) {
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const ampSet = amplifierFilter ? new Set(amplifierFilter) : null

  // Group entities by city (same lat/lon) and offset markers in a stack
  const markers = useMemo(() => {
    const cityKey = (lat: number, lon: number) => `${lat.toFixed(2)}:${lon.toFixed(2)}`
    const groups: Record<string, Entity[]> = {}
    ENTITIES.forEach((e) => {
      const loc = locationFor(e.id)
      if (!loc) return
      const k = cityKey(loc.lat, loc.lon)
      groups[k] ??= []
      groups[k].push(e)
    })

    const placed: Array<{
      entity: Entity
      x: number
      y: number
      loc: ReturnType<typeof locationFor>
      idx: number
      total: number
    }> = []
    Object.values(groups).forEach((entities) => {
      entities.forEach((entity, idx) => {
        const loc = locationFor(entity.id)!
        const base = project(loc.lat, loc.lon)
        // Arrange multi-entity cities in a tight cluster: spiral out
        const angle = (idx / Math.max(1, entities.length)) * Math.PI * 2
        const radius = entities.length === 1 ? 0 : 12 + (idx > 5 ? 10 : 0)
        const x = base.x + Math.cos(angle) * radius
        const y = base.y + Math.sin(angle) * radius
        placed.push({ entity, x, y, loc, idx, total: entities.length })
      })
    })
    return placed
  }, [])

  // Build connection edges between placed markers (using entity.connections)
  const edges = useMemo(() => {
    const byId = new Map(markers.map((m) => [m.entity.id, m] as const))
    const edgeSet = new Set<string>()
    const list: Array<{ ax: number; ay: number; bx: number; by: number; a: string; b: string; color: string }> = []
    markers.forEach((m) => {
      m.entity.connections.forEach((otherId) => {
        const o = byId.get(otherId)
        if (!o) return
        const key = [m.entity.id, otherId].sort().join("|")
        if (edgeSet.has(key)) return
        edgeSet.add(key)
        const color = clusterById(m.entity.cluster)!.color
        list.push({ ax: m.x, ay: m.y, bx: o.x, by: o.y, a: m.entity.id, b: otherId, color })
      })
    })
    return list
  }, [markers])

  // Unique city labels
  const cityLabels = useMemo(() => {
    const seen = new Set<string>()
    const labels: Array<{ x: number; y: number; city: string; country: string; count: number }> = []
    const counts: Record<string, number> = {}
    ENTITIES.forEach((e) => {
      const loc = LOCATIONS[e.id]
      if (!loc) return
      const k = `${loc.city}|${loc.country}`
      counts[k] = (counts[k] || 0) + 1
    })
    markers.forEach((m) => {
      const k = `${m.loc!.city}|${m.loc!.country}`
      if (seen.has(k)) return
      seen.add(k)
      const base = project(m.loc!.lat, m.loc!.lon)
      labels.push({
        x: base.x,
        y: base.y,
        city: m.loc!.city,
        country: m.loc!.country,
        count: counts[k],
      })
    })
    return labels
  }, [markers])

  const relatedIds = useMemo(() => {
    if (!hoveredId) return null
    const set = new Set<string>([hoveredId])
    edges.forEach((e) => {
      if (e.a === hoveredId) set.add(e.b)
      if (e.b === hoveredId) set.add(e.a)
    })
    return set
  }, [hoveredId, edges])

  const isDimmed = (id: string, cluster: Cluster) => {
    if (activeCluster !== "all" && cluster !== activeCluster) return true
    if (ampSet && !ampSet.has(id)) return true
    if (hoveredId && !relatedIds!.has(id)) return true
    return false
  }

  const hoveredMarker = hoveredId ? markers.find((m) => m.entity.id === hoveredId) : null

  return (
    <div className="flex-1 bg-[#0d0e10] flex flex-col">
      <div className="px-6 py-4 border-b border-[#1f2125] flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div className="font-mono text-[11px] tracking-[0.15em] text-[#f59e0b]">
            // GLOBAL MAP
          </div>
          <div className="text-[14px] text-[#e8e6e0] mt-1">
            Where each entity is based — and the edges between them
          </div>
        </div>
        <div className="font-mono text-[11px] text-[#a8abb3] flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-[#f59e0b]" />
          {cityLabels.length} cities · {markers.length} located entities
        </div>
      </div>

      <div className="flex-1 overflow-auto relative">
        <svg
          viewBox={`0 0 ${MAP_W} ${MAP_H}`}
          className="w-full h-auto"
          preserveAspectRatio="xMidYMid meet"
          style={{ minHeight: 520 }}
        >
          {/* Background + graticule */}
          <rect x={0} y={0} width={MAP_W} height={MAP_H} fill="#0a0b0d" />
          <g>
            {/* Meridians every 10° */}
            {Array.from({ length: Math.ceil(LON_RANGE / 10) + 1 }, (_, i) => {
              const lon = LON_MIN + i * 10
              const { x } = project(0, lon)
              const isMajor = lon % 30 === 0
              return (
                <g key={`m${lon}`}>
                  <line
                    x1={x}
                    y1={0}
                    x2={x}
                    y2={MAP_H}
                    stroke={isMajor ? "#1f2125" : "#141518"}
                    strokeWidth={isMajor ? 0.8 : 0.4}
                  />
                  {isMajor && (
                    <text
                      x={x + 4}
                      y={14}
                      fontSize={10}
                      fill="#3a3c42"
                      fontFamily="'JetBrains Mono', monospace"
                    >
                      {lon}°
                    </text>
                  )}
                </g>
              )
            })}
            {/* Parallels every 10° */}
            {Array.from({ length: Math.ceil(LAT_RANGE / 10) + 1 }, (_, i) => {
              const lat = LAT_MIN + i * 10
              const { y } = project(lat, 0)
              const isMajor = lat % 30 === 0
              return (
                <g key={`p${lat}`}>
                  <line
                    x1={0}
                    y1={y}
                    x2={MAP_W}
                    y2={y}
                    stroke={isMajor ? "#1f2125" : "#141518"}
                    strokeWidth={isMajor ? 0.8 : 0.4}
                  />
                  {isMajor && (
                    <text
                      x={6}
                      y={y - 4}
                      fontSize={10}
                      fill="#3a3c42"
                      fontFamily="'JetBrains Mono', monospace"
                    >
                      {lat}°N
                    </text>
                  )}
                </g>
              )
            })}
          </g>

          {/* Rough continent hint strokes (very simplified for orientation only) */}
          <g stroke="#2a2d33" strokeWidth={1.2} fill="none" opacity={0.7}>
            {/* North America rough outline */}
            <path d={northAmericaPath()} />
            {/* Europe + UK */}
            <path d={europePath()} />
          </g>

          {/* City labels — subtle background hint */}
          <g>
            {cityLabels.map((c) => (
              <g key={`${c.city}-${c.country}`}>
                <text
                  x={c.x - 10}
                  y={c.y + 5}
                  fontSize={11}
                  fontFamily="'JetBrains Mono', monospace"
                  fill="#55575e"
                  textAnchor="end"
                >
                  {c.city}
                  {c.count > 1 && <tspan fill="#808389"> · {c.count}</tspan>}
                </text>
              </g>
            ))}
          </g>

          {/* Connection edges */}
          <g>
            {edges.map((e, i) => {
              const isRelated =
                hoveredId && (e.a === hoveredId || e.b === hoveredId)
              const dimmed = hoveredId && !isRelated
              // Draw a curve (simple quadratic) above/below for visual interest
              const mx = (e.ax + e.bx) / 2
              const my = (e.ay + e.by) / 2 - Math.min(40, Math.abs(e.bx - e.ax) / 6)
              const d = `M ${e.ax} ${e.ay} Q ${mx} ${my}, ${e.bx} ${e.by}`
              return (
                <path
                  key={i}
                  d={d}
                  fill="none"
                  stroke={isRelated ? "#f59e0b" : e.color}
                  strokeWidth={isRelated ? 1.2 : 0.6}
                  opacity={dimmed ? 0.05 : isRelated ? 0.85 : 0.3}
                />
              )
            })}
          </g>

          {/* Entity markers */}
          <g>
            {markers.map((m) => {
              const c = clusterById(m.entity.cluster)!
              const dimmed = isDimmed(m.entity.id, m.entity.cluster)
              const isHovered = hoveredId === m.entity.id
              const isRelated = relatedIds?.has(m.entity.id) ?? false
              return (
                <g
                  key={m.entity.id}
                  transform={`translate(${m.x} ${m.y})`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredId(m.entity.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onOpenEntity(m.entity)}
                >
                  {(isHovered || isRelated) && (
                    <circle r={11} fill={c.color} opacity={0.25} />
                  )}
                  {stakesFor(m.entity.id).length > 0 && !dimmed && (
                    <circle
                      r={7}
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth={1}
                      strokeDasharray="2 2"
                      opacity={0.9}
                    />
                  )}
                  <circle
                    r={isHovered ? 6 : 4.5}
                    fill={c.color}
                    opacity={dimmed ? 0.15 : 1}
                    stroke={isHovered ? "#ffffff" : "#0a0b0d"}
                    strokeWidth={isHovered ? 1.5 : 1}
                  />
                </g>
              )
            })}
          </g>
        </svg>

        {/* Hover tooltip */}
        {hoveredMarker && (
          <div className="absolute top-4 right-4 bg-[#131518] border border-[#2a2d33] rounded px-4 py-3 max-w-xs pointer-events-none shadow-xl">
            <div className="flex items-center gap-1.5 mb-1">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: clusterById(hoveredMarker.entity.cluster)!.color }}
              />
              <span className="font-mono text-[10px] text-[#a8abb3] uppercase tracking-wider">
                {clusterById(hoveredMarker.entity.cluster)!.label}
              </span>
            </div>
            <div className="text-[14px] text-[#e8e6e0] font-medium">
              {hoveredMarker.entity.name}
            </div>
            <div className="text-[12px] text-[#a8abb3] mt-0.5">
              {hoveredMarker.loc!.city}, {hoveredMarker.loc!.country}
            </div>
            <div className="text-[12px] text-[#d4d2cc] mt-2 leading-snug line-clamp-3">
              {hoveredMarker.entity.bio}
            </div>
            <div className="font-mono text-[10px] text-[#808389] mt-2">
              {hoveredMarker.entity.connections.length} connections · click for detail
            </div>
          </div>
        )}
      </div>

      <div className="px-6 py-3 border-t border-[#1f2125] font-mono text-[11px] text-[#808389]">
        Markers pulled from each entity's publicly-listed headquarters or primary base.
        Curved arcs are the same affiliation/co-authorship/funder edges used in the
        network graph, projected onto geography.
      </div>
    </div>
  )
}

// Very simplified continent outlines for orientation context only.
// Not accurate, not intended for any geographic claim — just rough shape hints.
function northAmericaPath(): string {
  // Rough path tracing approximate outline in our projected coordinate space
  const pts: Array<[number, number]> = [
    [-135, 60], [-120, 50], [-100, 49], [-85, 45], [-67, 45], [-55, 52],
    [-65, 44], [-75, 40], [-80, 32], [-90, 30], [-100, 28], [-110, 24],
    [-120, 32], [-125, 40], [-130, 50], [-135, 60],
  ]
  return pts
    .map(([lon, lat], i) => {
      const { x, y } = project(lat, lon)
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(" ")
}

function europePath(): string {
  const pts: Array<[number, number]> = [
    [-10, 58], [-5, 60], [5, 60], [15, 62], [25, 60], [30, 55],
    [30, 50], [20, 45], [10, 42], [0, 42], [-8, 44], [-10, 50], [-10, 58],
  ]
  return pts
    .map(([lon, lat], i) => {
      const { x, y } = project(lat, lon)
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(" ")
}
