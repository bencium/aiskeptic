import { useMemo } from "react"
import { OPEN_LETTERS, atlasMultisigners, type OpenLetter } from "@/data/openLetters"
import { ENTITIES } from "@/data/entities"
import { clusterById } from "@/data/clusters"
import type { Entity } from "@/types"
import { ExternalLink, FileText, Users, Network } from "lucide-react"

interface Props {
  onOpenEntity: (e: Entity) => void
  amplifierFilter?: string[] | null
}

export default function SignatoriesView({ onOpenEntity, amplifierFilter }: Props) {
  const ampSet = amplifierFilter ? new Set(amplifierFilter) : null
  const overlaps = useMemo(() => atlasMultisigners(), [])
  const filteredLetters = useMemo(() => {
    if (!ampSet) return OPEN_LETTERS
    return OPEN_LETTERS.filter(
      (l) =>
        l.atlasSignatories.some((id) => ampSet.has(id)) ||
        (l.endorsers ?? []).some((id) => ampSet.has(id))
    )
  }, [ampSet])

  return (
    <div className="flex-1 bg-[#0d0e10] flex flex-col">
      <div className="px-6 py-4 border-b border-[#1f2125] flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="font-mono text-[11px] tracking-[0.15em] text-[#f59e0b]">
            // SIGNATORIES
          </div>
          <div className="text-[14px] text-[#e8e6e0] mt-1">
            Who signed which AI open letter — and who signed more than one
          </div>
        </div>
        <div className="font-mono text-[11px] text-[#a8abb3] flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-[#f59e0b]" />
            {OPEN_LETTERS.length} letters
          </span>
          <span>{overlaps.length} multi-signers</span>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <div className="max-w-[1200px] mx-auto px-6 py-6 space-y-6">
          {filteredLetters.map((letter) => (
            <LetterCard key={letter.id} letter={letter} onOpenEntity={onOpenEntity} />
          ))}
          {filteredLetters.length === 0 && (
            <div className="font-mono text-[12px] text-[#808389] py-8 text-center">
              No letters include the filtered amplifiers.
            </div>
          )}

          {overlaps.length > 0 && (
            <section className="mt-8">
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[#1f2125]">
                <Network className="h-4 w-4 text-[#f59e0b]" />
                <h2 className="font-mono text-[12px] tracking-[0.15em] uppercase text-[#e8e6e0]">
                  The Overlap
                </h2>
                <span className="font-mono text-[11px] text-[#808389] ml-1">
                  atlas entities that signed / endorsed multiple letters
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {overlaps.map((o) => {
                  const entity = ENTITIES.find((e) => e.id === o.entityId)
                  if (!entity) return null
                  const c = clusterById(entity.cluster)!
                  return (
                    <button
                      key={o.entityId}
                      onClick={() => onOpenEntity(entity)}
                      className="text-left bg-[#131518] border border-[#1f2125] rounded p-3 hover:border-[#2a2d33] transition-colors"
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
                        <span className="text-[13px] text-[#e8e6e0] font-medium">
                          {entity.name}
                        </span>
                        <span className="font-mono text-[10px] text-[#f59e0b] ml-auto">
                          ×{o.letters.length}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {o.letters.map((l) => (
                          <span
                            key={l}
                            className="font-mono text-[10px] bg-[#0d0e10] border border-[#1f2125] rounded px-1.5 py-0.5 text-[#a8abb3]"
                          >
                            {l}
                          </span>
                        ))}
                      </div>
                    </button>
                  )
                })}
              </div>
            </section>
          )}
        </div>
      </div>

      <div className="px-6 py-3 border-t border-[#1f2125] font-mono text-[11px] text-[#808389]">
        Signatories drawn from the published letter pages. 'Atlas' signers link into the
        catalog; 'external' are listed as text chips. Many letters have thousands more
        signers — the chips show notable names, not totals.
      </div>
    </div>
  )
}

function LetterCard({
  letter,
  onOpenEntity,
}: {
  letter: OpenLetter
  onOpenEntity: (e: Entity) => void
}) {
  const atlasEntities = letter.atlasSignatories
    .map((id) => ENTITIES.find((e) => e.id === id))
    .filter(Boolean) as Entity[]
  const endorserEntities = (letter.endorsers ?? [])
    .map((id) => ENTITIES.find((e) => e.id === id))
    .filter(Boolean) as Entity[]

  return (
    <article className="bg-[#131518] border border-[#1f2125] rounded p-5">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex-1 min-w-0">
          <div className="font-mono text-[10px] tracking-[0.15em] text-[#f59e0b] uppercase mb-1.5">
            {formatDate(letter.date)} · {letter.publisher}
          </div>
          <h3 className="text-[18px] font-semibold tracking-tight text-[#e8e6e0] leading-snug">
            {letter.title}
          </h3>
        </div>
        <a
          href={letter.url}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 font-mono text-[11px] text-[#a8abb3] hover:text-[#f59e0b] border border-[#1f2125] hover:border-[#2a2d33] rounded px-2.5 py-1.5 flex items-center gap-1.5"
        >
          <ExternalLink className="h-3 w-3" />
          source
        </a>
      </div>

      <p className="text-[13px] text-[#d4d2cc] leading-relaxed mb-4">{letter.summary}</p>

      <div className="flex items-center gap-4 mb-3 font-mono text-[10px] text-[#808389] uppercase tracking-wider">
        <span className="flex items-center gap-1.5">
          <Users className="h-3 w-3" />
          {letter.signatoryCount.toLocaleString()} total signers
        </span>
        <span>·</span>
        <span>
          {atlasEntities.length} from atlas
          {endorserEntities.length > 0 && (
            <span className="text-[#a8abb3]"> + {endorserEntities.length} endorsed</span>
          )}
        </span>
        <span>·</span>
        <span>{letter.notableExternal.length} notable external</span>
      </div>

      {atlasEntities.length > 0 && (
        <div className="mb-3">
          <div className="font-mono text-[10px] tracking-[0.15em] text-[#a8abb3] uppercase mb-2">
            Atlas signatories
          </div>
          <div className="flex flex-wrap gap-1.5">
            {atlasEntities.map((e) => {
              const c = clusterById(e.cluster)!
              return (
                <button
                  key={e.id}
                  onClick={() => onOpenEntity(e)}
                  className="flex items-center gap-1.5 bg-[#0d0e10] border border-[#1f2125] hover:border-[#2a2d33] rounded px-2 py-1 transition-colors"
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.color }} />
                  <span className="text-[12px] text-[#e8e6e0]">{e.name}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {endorserEntities.length > 0 && (
        <div className="mb-3">
          <div className="font-mono text-[10px] tracking-[0.15em] text-[#a8abb3] uppercase mb-2">
            Atlas endorsers (public support, not direct signatories)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {endorserEntities.map((e) => {
              const c = clusterById(e.cluster)!
              return (
                <button
                  key={e.id}
                  onClick={() => onOpenEntity(e)}
                  className="flex items-center gap-1.5 bg-[#0d0e10] border border-dashed border-[#1f2125] hover:border-[#2a2d33] rounded px-2 py-1 transition-colors"
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.color }} />
                  <span className="text-[12px] text-[#a8abb3] italic">{e.name}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {letter.notableExternal.length > 0 && (
        <div>
          <div className="font-mono text-[10px] tracking-[0.15em] text-[#a8abb3] uppercase mb-2">
            Notable external signatories
          </div>
          <div className="flex flex-wrap gap-1.5">
            {letter.notableExternal.map((n) => (
              <span
                key={n.name}
                className="flex items-center gap-1.5 bg-[#0d0e10] border border-[#1f2125] rounded px-2 py-1"
                title={n.affiliation}
              >
                <span className="text-[12px] text-[#d4d2cc]">{n.name}</span>
                {n.affiliation && (
                  <span className="font-mono text-[10px] text-[#808389]">· {n.affiliation}</span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}
    </article>
  )
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-")
  const name = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][
    +m - 1
  ]
  return `${name} ${+d}, ${y}`
}
