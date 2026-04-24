import { useEffect, useMemo } from "react"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { ENTITIES } from "@/data/entities"
import { NARRATIVES } from "@/data/narratives"
import { TIMELINE_EVENTS } from "@/data/timeline"
import { OPEN_LETTERS } from "@/data/openLetters"
import { clusterById } from "@/data/clusters"
import type { Entity } from "@/types"
import {
  Users,
  Quote,
  Clock,
  FileText,
} from "lucide-react"

export type AtlasTab =
  | "graph"
  | "index"
  | "funding"
  | "narratives"
  | "explainer"
  | "map"
  | "timeline"
  | "signatories"

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  onOpenEntity: (e: Entity) => void
  onNavigate: (tab: AtlasTab) => void
}

export default function CommandPalette({
  open,
  onOpenChange,
  onOpenEntity,
  onNavigate,
}: Props) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        onOpenChange(!open)
      } else if (e.key === "Escape" && open) {
        onOpenChange(false)
      }
    }
    document.addEventListener("keydown", h)
    return () => document.removeEventListener("keydown", h)
  }, [open, onOpenChange])

  const entities = useMemo(
    () => [...ENTITIES].sort((a, b) => a.name.localeCompare(b.name)),
    []
  )

  const run = (fn: () => void) => {
    fn()
    onOpenChange(false)
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <div className="bg-[#131518] border-[#2a2d33] rounded-md overflow-hidden">
        <CommandInput
          placeholder="Search entities, narratives, events, letters…"
          className="text-[13px] text-[#e8e6e0] placeholder:text-[#808389]"
        />
        <CommandList className="max-h-[60vh] bg-[#131518] text-[#e8e6e0]">
          <CommandEmpty className="py-8 text-center font-mono text-[11px] text-[#808389]">
            no matches
          </CommandEmpty>

          <CommandGroup heading="Entities">
            {entities.map((e) => {
              const c = clusterById(e.cluster)!
              return (
                <CommandItem
                  key={`e-${e.id}`}
                  value={`entity ${e.name} ${e.bio}`}
                  onSelect={() => run(() => onOpenEntity(e))}
                  className="flex items-center gap-2 data-[selected=true]:bg-[#1f2125]"
                >
                  <Users className="h-3.5 w-3.5 text-[#808389]" />
                  <span className="text-[13px] text-[#e8e6e0]">{e.name}</span>
                  <span
                    className="ml-auto flex items-center gap-1 font-mono text-[10px] text-[#a8abb3]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.color }} />
                    {c.label}
                  </span>
                </CommandItem>
              )
            })}
          </CommandGroup>

          <CommandSeparator className="bg-[#1f2125]" />

          <CommandGroup heading="Narratives">
            {NARRATIVES.map((n) => {
              const c = clusterById(n.cluster)!
              return (
                <CommandItem
                  key={`n-${n.id}`}
                  value={`narrative ${n.claim} ${n.summary}`}
                  onSelect={() => run(() => onNavigate("narratives"))}
                  className="flex items-center gap-2 data-[selected=true]:bg-[#1f2125]"
                >
                  <Quote className="h-3.5 w-3.5 text-[#808389]" />
                  <span className="text-[13px] text-[#e8e6e0] truncate">{n.claim}</span>
                  <span
                    className="ml-auto flex items-center gap-1 font-mono text-[10px] text-[#a8abb3] shrink-0"
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.color }} />
                    {c.label}
                  </span>
                </CommandItem>
              )
            })}
          </CommandGroup>

          <CommandSeparator className="bg-[#1f2125]" />

          <CommandGroup heading="Timeline events">
            {TIMELINE_EVENTS.map((ev) => {
              return (
                <CommandItem
                  key={`t-${ev.id}`}
                  value={`event ${ev.label} ${ev.summary} ${ev.date}`}
                  onSelect={() => run(() => onNavigate("timeline"))}
                  className="flex items-center gap-2 data-[selected=true]:bg-[#1f2125]"
                >
                  <Clock className="h-3.5 w-3.5 text-[#808389]" />
                  <span className="text-[13px] text-[#e8e6e0] truncate">{ev.label}</span>
                  <span className="ml-auto font-mono text-[10px] text-[#a8abb3] shrink-0">
                    {ev.date.slice(0, 7)}
                  </span>
                </CommandItem>
              )
            })}
          </CommandGroup>

          <CommandSeparator className="bg-[#1f2125]" />

          <CommandGroup heading="Open letters">
            {OPEN_LETTERS.map((l) => (
              <CommandItem
                key={`l-${l.id}`}
                value={`letter ${l.title} ${l.shortLabel} ${l.summary}`}
                onSelect={() => run(() => onNavigate("signatories"))}
                className="flex items-center gap-2 data-[selected=true]:bg-[#1f2125]"
              >
                <FileText className="h-3.5 w-3.5 text-[#808389]" />
                <span className="text-[13px] text-[#e8e6e0] truncate">{l.shortLabel}</span>
                <span className="ml-auto font-mono text-[10px] text-[#a8abb3] shrink-0">
                  {l.signatoryCount.toLocaleString()} signers
                </span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator className="bg-[#1f2125]" />

          <CommandGroup heading="Jump to tab">
            {(
              [
                ["graph", "Network Graph"],
                ["index", "Index Table"],
                ["funding", "Funding Flow"],
                ["narratives", "Narratives"],
                ["explainer", "Why / Explainer"],
                ["map", "Global Map"],
                ["timeline", "Timeline"],
                ["signatories", "Signatories"],
              ] as Array<[AtlasTab, string]>
            ).map(([tab, label]) => (
              <CommandItem
                key={`tab-${tab}`}
                value={`tab ${label}`}
                onSelect={() => run(() => onNavigate(tab))}
                className="data-[selected=true]:bg-[#1f2125]"
              >
                <span className="text-[13px] text-[#e8e6e0]">{label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </div>
    </CommandDialog>
  )
}
