import type { Entity, Narrative } from '@/types'
import type { TLEvent, ActivitySpan } from '@/data/timeline'
import type { OpenLetter } from '@/data/openLetters'
import type { FundingFlow, FundingNode } from '@/data/fundingFlows'
import type { ClusterMeta } from '@/types'

export type NodeKind =
  | 'entity'
  | 'cluster'
  | 'narrative'
  | 'event'
  | 'letter'
  | 'funding-org'

export type EdgeKind =
  | 'connection'
  | 'cluster-of'
  | 'elevated-by'
  | 'amplified-by'
  | 'signed-by'
  | 'endorsed-by'
  | 'funded-by'

export interface GraphNode {
  id: string
  kind: NodeKind
}

export interface GraphEdge {
  source: string
  target: string
  kind: EdgeKind
  weight?: number
}

export interface CatalogGraph {
  nodes: GraphNode[]
  edges: GraphEdge[]
  sources: Set<string>
}

interface BuildGraphInput {
  entities: Entity[]
  clusters: ClusterMeta[]
  narratives: Narrative[]
  timelineEvents: TLEvent[]
  activitySpans: ActivitySpan[]
  openLetters: OpenLetter[]
  fundingFlows: FundingFlow[]
  fundingNodes: FundingNode[]
}

export function buildGraph(data: BuildGraphInput): CatalogGraph {
  const nodes: GraphNode[] = []
  const edges: GraphEdge[] = []
  const sources = new Set<string>()

  const entityIdSet = new Set(data.entities.map((e) => e.id))

  // --- Nodes ---

  for (const entity of [...data.entities].sort((a, b) => a.id.localeCompare(b.id))) {
    nodes.push({ id: entity.id, kind: 'entity' })
  }

  for (const cluster of [...data.clusters].sort((a, b) => a.id.localeCompare(b.id))) {
    nodes.push({ id: cluster.id, kind: 'cluster' })
  }

  for (const narrative of [...data.narratives].sort((a, b) => a.id.localeCompare(b.id))) {
    nodes.push({ id: narrative.id, kind: 'narrative' })
  }

  for (const letter of [...data.openLetters].sort((a, b) => a.id.localeCompare(b.id))) {
    nodes.push({ id: letter.id, kind: 'letter' })
  }

  for (const fn of [...data.fundingNodes].sort((a, b) => a.id.localeCompare(b.id))) {
    if (!fn.entityId || !entityIdSet.has(fn.entityId)) {
      nodes.push({ id: fn.id, kind: 'funding-org' })
    }
  }

  // --- Edges ---

  for (const entity of [...data.entities].sort((a, b) => a.id.localeCompare(b.id))) {
    edges.push({ source: entity.id, target: entity.cluster, kind: 'cluster-of' })

    for (const connId of [...entity.connections].sort()) {
      if (entity.id < connId) {
        edges.push({ source: entity.id, target: connId, kind: 'connection' })
      }
    }
  }

  for (const narrative of [...data.narratives].sort((a, b) => a.id.localeCompare(b.id))) {
    for (const entityId of [...narrative.elevatedBy].sort()) {
      edges.push({ source: narrative.id, target: entityId, kind: 'elevated-by' })
    }
  }

  for (const letter of [...data.openLetters].sort((a, b) => a.id.localeCompare(b.id))) {
    for (const entityId of [...letter.atlasSignatories].sort()) {
      edges.push({ source: letter.id, target: entityId, kind: 'signed-by' })
    }
    for (const entityId of [...(letter.endorsers ?? [])].sort()) {
      edges.push({ source: letter.id, target: entityId, kind: 'endorsed-by' })
    }
  }

  const allNodeIds = new Set(nodes.map((n) => n.id))

  for (const flow of [...data.fundingFlows].sort((a, b) => a.id.localeCompare(b.id))) {
    if (allNodeIds.has(flow.source) && allNodeIds.has(flow.target)) {
      edges.push({ source: flow.target, target: flow.source, kind: 'funded-by', weight: flow.weight })
    }
  }

  // --- Sources allowlist ---

  for (const entity of data.entities) {
    for (const s of entity.sources) sources.add(s.url)
    for (const a of entity.affiliations) {
      if (a.source) sources.add(a.source.url)
    }
    for (const f of entity.funding) {
      if (f.citation) sources.add(f.citation.url)
    }
    for (const r of entity.reach) {
      if (r.source) sources.add(r.source.url)
    }
  }

  for (const letter of data.openLetters) {
    sources.add(letter.url)
  }

  for (const flow of data.fundingFlows) {
    sources.add(flow.citation.url)
  }

  return { nodes, edges, sources }
}
