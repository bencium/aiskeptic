import { useMemo, useState } from "react"
import {
  TIMELINE_EVENTS,
  TIMELINE_START,
  TIMELINE_END,
  enumerateMonths,
  getIntensity,
  amplifiersActive,
  eventsInMonth,
  type TLEvent,
} from "@/data/timeline"
import { NARRATIVES } from "@/data/narratives"
import { CLUSTERS, clusterById } from "@/data/clusters"
import { ENTITIES } from "@/data/entities"
import type { Cluster, Entity } from "@/types"
import { ExternalLink, X, Filter } from "lucide-react"
import { cn } from "@/lib/utils"

interface Props {
  activeCluster: Cluster | "all"
  onOpenEntity: (e: Entity) => void
  onSetAmplifierFilter?: (label: string, entityIds: string[]) => void
}

const CELL_W = 14
const CELL_H = 22
const ROW_GAP = 4
const LABEL_W = 260
const TOP_PAD = 70
const BOT_PAD = 24

export default function TimelineView({
  activeCluster,
  onOpenEntity,
  onSetAmplifierFilter,
}: Props) {
  const [selectedEvent, setSelectedEvent] = useState<TLEvent | null>(null)
  const [hover, setHover] = useState<{ narrativeId: string; month: string } | null>(null)

  const months = useMemo(() => enumerateMonths(TIMELINE_START, TIMELINE_END), [])
  const visibleNarratives = useMemo(() => {
    const list =
      activeCluster === "all"
        ? NARRATIVES
        : NARRATIVES.filter((n) => n.cluster === activeCluster)
    // Order narratives by cluster (preserves grouping)
    const clusterOrder = new Map(CLUSTERS.map((c, i) => [c.id, i]))
    return [...list].sort((a, b) => {
      const d = (clusterOrder.get(a.cluster) ?? 0) - (clusterOrder.get(b.cluster) ?? 0)
      if (d !== 0) return d
      return a.claim.localeCompare(b.claim)
    })
  }, [activeCluster])

  const totalW = LABEL_W + months.length * CELL_W + 40
  const totalH = TOP_PAD + visibleNarratives.length * (CELL_H + ROW_GAP) + BOT_PAD

  // Unique year ticks at the first month of each year visible
  const yearTicks = useMemo(() => {
    const years: Array<{ year: number; x: number; endX: number }> = []
    months.forEach((m, i) => {
      const [y] = m.split("-").map(Number)
      const last = years[years.length - 1]
      const x = LABEL_W + i * CELL_W
      if (!last || last.year !== y) years.push({ year: y, x, endX: x + CELL_W })
      else last.endX = x + CELL_W
    })
    return years
  }, [months])

  const hoverData = useMemo(() => {
    if (!hover) return null
    const n = NARRATIVES.find((x) => x.id === hover.narrativeId)!
    const evs = eventsInMonth(n.id, hover.month)
    const amps = amplifiersActive(n.id, hover.month)
      .map((id) => ENTITIES.find((e) => e.id === id))
      .filter(Boolean) as Entity[]
    const intensity = getIntensity(n.id, hover.month)
    return { narrative: n, events: evs, amplifiers: amps, intensity, month: hover.month }
  }, [hover])

  return (
    <div className="flex-1 bg-[#0d0e10] flex flex-col">
      <div className="px-6 py-4 border-b border-[#1f2125] flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="font-mono text-[11px] tracking-[0.15em] text-[#f59e0b]">// TIMELINE</div>
          <div className="text-[14px] text-[#e8e6e0] mt-1">
            Monthly narrative intensity — landmark events pinned in amber
          </div>
        </div>
        <div className="flex items-center gap-4 font-mono text-[11px] text-[#a8abb3]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-[#f59e0b]" />
            landmark event
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="h-2 w-8 rounded-sm"
              style={{ background: "linear-gradient(90deg, #1f2125, #f59e0b)" }}
            />
            low → peak
          </span>
          <span>
            {months.length} months · {TIMELINE_EVENTS.length} events
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-auto relative">
        <svg
          viewBox={`0 0 ${totalW} ${totalH}`}
          width={totalW}
          height={totalH}
          className="block"
          style={{ minWidth: totalW }}
        >
          {/* Year labels */}
          <g>
            {yearTicks.map((t) => (
              <g key={t.year}>
                <text
                  x={t.x + 4}
                  y={28}
                  fontSize={13}
                  fontFamily="Inter, sans-serif"
                  fontWeight={600}
                  fill="#e8e6e0"
                >
                  {t.year}
                </text>
                <line
                  x1={t.x}
                  y1={36}
                  x2={t.x}
                  y2={totalH - BOT_PAD + 6}
                  stroke="#1f2125"
                  strokeWidth={1}
                />
              </g>
            ))}
          </g>

          {/* Month ticks — every 3 months, small */}
          <g>
            {months.map((m, i) => {
              const x = LABEL_W + i * CELL_W
              const mm = m.split("-")[1]
              const isQuarter = ["01", "04", "07", "10"].includes(mm)
              if (!isQuarter) return null
              return (
                <text
                  key={m}
                  x={x + CELL_W / 2}
                  y={52}
                  fontSize={9}
                  fontFamily="'JetBrains Mono', monospace"
                  fill="#808389"
                  textAnchor="middle"
                >
                  {mm}
                </text>
              )
            })}
          </g>

          {/* Narrative rows */}
          <g>
            {visibleNarratives.map((n, rowIdx) => {
              const c = clusterById(n.cluster)!
              const y = TOP_PAD + rowIdx * (CELL_H + ROW_GAP)
              return (
                <g key={n.id}>
                  {/* Row label */}
                  <g>
                    <rect
                      x={0}
                      y={y - 1}
                      width={LABEL_W - 8}
                      height={CELL_H + 2}
                      fill="transparent"
                    />
                    <circle cx={12} cy={y + CELL_H / 2} r={3} fill={c.color} />
                    <text
                      x={22}
                      y={y + CELL_H / 2 + 4}
                      fontSize={12}
                      fontFamily="Inter, sans-serif"
                      fill="#e8e6e0"
                    >
                      {truncate(n.claim, 34)}
                    </text>
                  </g>

                  {/* Intensity cells */}
                  {months.map((m, i) => {
                    const intensity = getIntensity(n.id, m)
                    const x = LABEL_W + i * CELL_W
                    const opacity = intensity === 0 ? 0.06 : 0.12 + (intensity / 5) * 0.88
                    const isHovered = hover?.narrativeId === n.id && hover.month === m
                    return (
                      <rect
                        key={m}
                        x={x + 1}
                        y={y + 1}
                        width={CELL_W - 2}
                        height={CELL_H - 2}
                        fill={intensity > 0 ? c.color : "#151619"}
                        opacity={opacity}
                        stroke={isHovered ? "#ffffff" : "none"}
                        strokeWidth={isHovered ? 1 : 0}
                        onMouseEnter={() => setHover({ narrativeId: n.id, month: m })}
                        onMouseLeave={() => setHover(null)}
                        style={{ cursor: "pointer" }}
                      />
                    )
                  })}
                </g>
              )
            })}
          </g>

          {/* Event pins */}
          <g>
            {TIMELINE_EVENTS.filter((e) =>
              visibleNarratives.some((n) => n.id === e.narrativeId)
            ).map((e) => {
              const rowIdx = visibleNarratives.findIndex((n) => n.id === e.narrativeId)
              if (rowIdx < 0) return null
              const monthIdx = months.indexOf(e.date.slice(0, 7))
              if (monthIdx < 0) return null
              const cx = LABEL_W + monthIdx * CELL_W + CELL_W / 2
              const cy = TOP_PAD + rowIdx * (CELL_H + ROW_GAP) + CELL_H / 2
              const isSelected = selectedEvent?.id === e.id
              return (
                <g
                  key={e.id}
                  onClick={() => setSelectedEvent(e)}
                  style={{ cursor: "pointer" }}
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 7 : 5}
                    fill="#f59e0b"
                    stroke="#0d0e10"
                    strokeWidth={1.5}
                  />
                  {isSelected && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={11}
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth={1}
                      opacity={0.6}
                    />
                  )}
                </g>
              )
            })}
          </g>
        </svg>

        {/* Hover tooltip */}
        {hoverData && !selectedEvent && (
          <div className="absolute bottom-4 left-4 bg-[#131518] border border-[#2a2d33] rounded px-3 py-2.5 max-w-sm pointer-events-none shadow-xl">
            <div className="flex items-center gap-2 mb-1">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: clusterById(hoverData.narrative.cluster)!.color }}
              />
              <span className="font-mono text-[10px] text-[#a8abb3] uppercase tracking-wider">
                {clusterById(hoverData.narrative.cluster)!.label}
              </span>
              <span className="font-mono text-[10px] text-[#808389] ml-auto">
                {formatMonth(hoverData.month)}
              </span>
            </div>
            <div className="text-[13px] text-[#e8e6e0] font-medium leading-snug">
              {hoverData.narrative.claim}
            </div>
            <div className="text-[11px] text-[#a8abb3] mt-1.5">
              intensity{" "}
              <span className="text-[#f59e0b]">{hoverData.intensity.toFixed(1)}</span> /
              5
              {hoverData.amplifiers.length > 0 && (
                <span className="ml-2">
                  · {hoverData.amplifiers.length} active
                </span>
              )}
            </div>
            {hoverData.amplifiers.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {hoverData.amplifiers.slice(0, 6).map((a) => (
                  <span
                    key={a.id}
                    className="text-[10px] text-[#d4d2cc] bg-[#0d0e10] border border-[#1f2125] rounded px-1.5 py-0.5"
                  >
                    {a.name}
                  </span>
                ))}
                {hoverData.amplifiers.length > 6 && (
                  <span className="text-[10px] text-[#808389] px-1">
                    +{hoverData.amplifiers.length - 6}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Event detail popover */}
        {selectedEvent && (
          <EventDetail
            event={selectedEvent}
            onClose={() => setSelectedEvent(null)}
            onOpenEntity={onOpenEntity}
            onSetAmplifierFilter={onSetAmplifierFilter}
          />
        )}
      </div>

      <div className="px-6 py-3 border-t border-[#1f2125] font-mono text-[11px] text-[#808389]">
        Cell shade = reconstructed monthly narrative intensity (0–5) from documented events +
        sustained-coverage spans. Amber pins are landmark events — click one for date, amplifiers,
        and citation. Not a scientometric claim; a curated chronology.
      </div>
    </div>
  )
}

function EventDetail({
  event,
  onClose,
  onOpenEntity,
  onSetAmplifierFilter,
}: {
  event: TLEvent
  onClose: () => void
  onOpenEntity: (e: Entity) => void
  onSetAmplifierFilter?: (label: string, entityIds: string[]) => void
}) {
  const n = NARRATIVES.find((x) => x.id === event.narrativeId)!
  const c = clusterById(n.cluster)!
  const amps = event.amplifierIds
    .map((id) => ENTITIES.find((e) => e.id === id))
    .filter(Boolean) as Entity[]

  return (
    <div className="absolute top-4 right-4 w-[380px] bg-[#131518] border border-[#2a2d33] rounded shadow-2xl">
      <div className="flex items-start justify-between px-4 pt-3 pb-2 border-b border-[#1f2125]">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.color }} />
            <span className="font-mono text-[10px] tracking-wider uppercase text-[#a8abb3]">
              {c.label}
            </span>
          </div>
          <div className="font-mono text-[11px] text-[#f59e0b]">{formatDate(event.date)}</div>
        </div>
        <button
          onClick={onClose}
          className="h-6 w-6 rounded flex items-center justify-center text-[#808389] hover:text-[#e8e6e0] hover:bg-[#1f2125]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="px-4 py-3">
        <h3 className="text-[16px] font-semibold tracking-tight text-[#e8e6e0] leading-snug mb-1.5">
          {event.label}
        </h3>
        <div className="text-[12px] text-[#a8abb3] italic leading-snug mb-3">
          narrative: <span className="not-italic text-[#d4d2cc]">"{n.claim}"</span>
        </div>
        <p className="text-[13px] text-[#d4d2cc] leading-relaxed mb-3">{event.summary}</p>
      </div>

      {amps.length > 0 && (
        <div className="px-4 py-3 border-t border-[#1f2125]">
          <div className="font-mono text-[10px] tracking-[0.15em] text-[#808389] uppercase mb-2">
            Amplifiers at event
          </div>
          <div className="flex flex-wrap gap-1.5">
            {amps.map((a) => {
              const ac = clusterById(a.cluster)!
              return (
                <button
                  key={a.id}
                  onClick={() => onOpenEntity(a)}
                  className={cn(
                    "flex items-center gap-1.5 bg-[#0d0e10] border border-[#1f2125] rounded px-2 py-1",
                    "hover:border-[#2a2d33] hover:bg-[#1a1c1f] transition-colors"
                  )}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: ac.color }} />
                  <span className="text-[12px] text-[#e8e6e0]">{a.name}</span>
                  <ExternalLink className="h-3 w-3 text-[#808389]" />
                </button>
              )
            })}
          </div>
        </div>
      )}

      {onSetAmplifierFilter && amps.length > 0 && (
        <div className="px-4 py-3 border-t border-[#1f2125]">
          <button
            onClick={() => {
              onSetAmplifierFilter(event.label, event.amplifierIds)
              onClose()
            }}
            className="w-full flex items-center justify-center gap-2 bg-[#f59e0b]/10 hover:bg-[#f59e0b]/20 border border-[#f59e0b]/40 rounded px-3 py-2 text-[12px] font-medium text-[#f59e0b] transition-colors"
          >
            <Filter className="h-3.5 w-3.5" />
            Filter atlas by these {amps.length} amplifiers
          </button>
          <div className="font-mono text-[10px] text-[#808389] mt-1.5 text-center">
            updates graph, table, narratives, map, signatories
          </div>
        </div>
      )}
    </div>
  )
}

function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n - 1) + "…" : s
}

function formatMonth(ym: string): string {
  const [y, m] = ym.split("-")
  const name = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][
    +m - 1
  ]
  return `${name} ${y}`
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-")
  const name = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][
    +m - 1
  ]
  return `${name} ${+d}, ${y}`
}
