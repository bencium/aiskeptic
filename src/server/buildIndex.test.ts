import { describe, expect, it } from 'vitest'
import { ENTITIES } from '@/data/entities'
import { CLUSTERS } from '@/data/clusters'
import { NARRATIVES } from '@/data/narratives'
import { TIMELINE_EVENTS, ACTIVITY_SPANS } from '@/data/timeline'
import { OPEN_LETTERS } from '@/data/openLetters'
import { FUNDING_FLOWS, FUNDING_NODES } from '@/data/fundingFlows'

// ---------------------------------------------------------------------------
// Import the not-yet-implemented buildGraph from the Phase 1 deliverable.
// These imports WILL fail with "Cannot find module" until the Coding Agent
// implements src/server/schema.ts — that is the expected RED state.
// ---------------------------------------------------------------------------
import { buildGraph } from '@/server/schema'
import type { CatalogGraph } from '@/server/schema'

// ---------------------------------------------------------------------------
// Helpers — assembled at module scope so both tests share the same input
// snapshot without re-reading data files.
// ---------------------------------------------------------------------------
const catalogData = {
  entities: ENTITIES,
  clusters: CLUSTERS,
  narratives: NARRATIVES,
  timelineEvents: TIMELINE_EVENTS,
  activitySpans: ACTIVITY_SPANS,
  openLetters: OPEN_LETTERS,
  fundingFlows: FUNDING_FLOWS,
  fundingNodes: FUNDING_NODES,
}

// The full set of entity ids that every edge source/target must resolve to.
// Includes ENTITIES (54) and FUNDING_NODES that are NOT already ENTITIES.
// We also include Cluster nodes that buildGraph may emit. The edge-check below
// is liberal: any id that appears in any node is valid as an edge endpoint.
function nodeIdSet(graph: CatalogGraph): Set<string> {
  return new Set(graph.nodes.map((n) => n.id))
}

// ---------------------------------------------------------------------------
// Phase 1 verification gate
// ---------------------------------------------------------------------------

describe('buildGraph() — graph schema invariants', () => {
  it('returns a graph with the expected node counts and every edge endpoint resolves to a node', () => {
    const graph = buildGraph(catalogData)

    // Node count assertion:
    // 54 ENTITIES + 6 CLUSTERS + 15 NARRATIVES + 4 OPEN_LETTERS
    // + FUNDING_NODES that are NOT already ENTITIES
    // (open-phil, fli, miri, cais, dair, ai-now already in ENTITIES;
    //  non-entity nodes: moskovitz-tuna, macarthur, ford-fdn, rockefeller-fdn,
    //  osf, kapor-center, buterin, musk, fli-grants-pool = 9 extra)
    // Total expected: 54 + 6 + 15 + 4 + 9 = 88
    //
    // The exact count here will need to match whatever buildGraph emits.
    // It is baked in at the values computed from the data files above
    // so any phantom addition or omission from the Coding Agent breaks this test.
    const EXPECTED_ENTITY_NODES = ENTITIES.length            // 54
    const EXPECTED_CLUSTER_NODES = CLUSTERS.length          // 6
    const EXPECTED_NARRATIVE_NODES = NARRATIVES.length      // 15
    const EXPECTED_LETTER_NODES = OPEN_LETTERS.length       // 4
    // FUNDING_NODES whose entityId maps them to an existing ENTITY are already
    // counted above; only the pure-funding-graph nodes add new ids:
    const entityIdSet = new Set(ENTITIES.map((e) => e.id))
    const extraFundingNodes = FUNDING_NODES.filter(
      (fn) => !fn.entityId || !entityIdSet.has(fn.entityId),
    ).length
    const EXPECTED_TOTAL_NODES =
      EXPECTED_ENTITY_NODES +
      EXPECTED_CLUSTER_NODES +
      EXPECTED_NARRATIVE_NODES +
      EXPECTED_LETTER_NODES +
      extraFundingNodes

    expect(graph.nodes.length).toBe(EXPECTED_TOTAL_NODES)

    // Every edge source and target must resolve to a node in graph.nodes.
    const ids = nodeIdSet(graph)
    const badEdges = graph.edges.filter((e) => !ids.has(e.source) || !ids.has(e.target))
    expect(
      badEdges,
      `Edges with unresolved endpoints: ${JSON.stringify(badEdges)}`,
    ).toHaveLength(0)

    // Every Source URL referenced in nodes ends up in graph.sources (the
    // per-query allowlist root — every URL must be traceable).
    const sourceUrlsInNodes = new Set<string>()
    for (const entity of ENTITIES) {
      entity.sources.forEach((s) => sourceUrlsInNodes.add(s.url))
      entity.affiliations.forEach((a) => { if (a.source) sourceUrlsInNodes.add(a.source.url) })
      entity.funding.forEach((f) => { if (f.citation) sourceUrlsInNodes.add(f.citation.url) })
      entity.reach.forEach((r) => { if (r.source) sourceUrlsInNodes.add(r.source.url) })
    }
    OPEN_LETTERS.forEach((l) => sourceUrlsInNodes.add(l.url))
    FUNDING_FLOWS.forEach((ff) => sourceUrlsInNodes.add(ff.citation.url))

    const missingFromAllowlist = [...sourceUrlsInNodes].filter(
      (url) => !graph.sources.has(url),
    )
    expect(
      missingFromAllowlist,
      `Source URLs present in catalog data but absent from graph.sources: ${JSON.stringify(missingFromAllowlist)}`,
    ).toHaveLength(0)
  })

  it('buildGraph() output is deterministic — calling it twice with identical input produces byte-identical JSON', () => {
    // This is the Phase 1 verification gate: "running twice produces byte-identical output".
    // Uses JSON.stringify rather than deep equality — byte-identical serialization
    // is what matters for the content-hash cache and reproducibility guarantee.
    const first = JSON.stringify(buildGraph(catalogData))
    const second = JSON.stringify(buildGraph(catalogData))

    expect(first).toBe(second)
  })
})
