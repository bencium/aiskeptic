import { describe, expect, it } from 'vitest'
import { ENTITIES } from '@/data/entities'
import { CLUSTERS } from '@/data/clusters'
import { NARRATIVES } from '@/data/narratives'
import { TIMELINE_EVENTS, ACTIVITY_SPANS } from '@/data/timeline'
import { OPEN_LETTERS } from '@/data/openLetters'

// ---------------------------------------------------------------------------
// Data integrity baseline — every cross-reference id in src/data/*.ts must
// resolve to a real Entity.id or a real Cluster.id. These tests are the
// highest-value baseline from systemPatterns.md Testing Patterns.
// ---------------------------------------------------------------------------

describe('Cross-reference integrity across src/data/', () => {
  const entityIds = new Set(ENTITIES.map((e) => e.id))
  const clusterIds = new Set(CLUSTERS.map((c) => c.id))

  it('every Entity.connections[] id refers to a real Entity', () => {
    const dangling: Array<{ entityId: string; badRef: string }> = []

    for (const entity of ENTITIES) {
      for (const ref of entity.connections) {
        if (!entityIds.has(ref)) {
          dangling.push({ entityId: entity.id, badRef: ref })
        }
      }
    }

    expect(
      dangling,
      `Dangling connection refs: ${JSON.stringify(dangling)}`,
    ).toHaveLength(0)
  })

  it(
    'every Narrative.elevatedBy id, TLEvent.amplifierIds, ActivitySpan.amplifierIds, ' +
      'and OpenLetter.atlasSignatories + endorsers id refers to a real Entity',
    () => {
      const dangling: Array<{ source: string; badRef: string }> = []

      for (const narrative of NARRATIVES) {
        for (const ref of narrative.elevatedBy) {
          if (!entityIds.has(ref)) {
            dangling.push({ source: `narrative:${narrative.id}.elevatedBy`, badRef: ref })
          }
        }
      }

      for (const event of TIMELINE_EVENTS) {
        for (const ref of event.amplifierIds) {
          if (!entityIds.has(ref)) {
            dangling.push({ source: `event:${event.id}.amplifierIds`, badRef: ref })
          }
        }
      }

      for (const span of ACTIVITY_SPANS) {
        for (const ref of span.amplifierIds) {
          if (!entityIds.has(ref)) {
            dangling.push({ source: `span:${span.id}.amplifierIds`, badRef: ref })
          }
        }
      }

      for (const letter of OPEN_LETTERS) {
        for (const ref of letter.atlasSignatories) {
          if (!entityIds.has(ref)) {
            dangling.push({ source: `letter:${letter.id}.atlasSignatories`, badRef: ref })
          }
        }
        for (const ref of letter.endorsers ?? []) {
          if (!entityIds.has(ref)) {
            dangling.push({ source: `letter:${letter.id}.endorsers`, badRef: ref })
          }
        }
      }

      expect(
        dangling,
        `Dangling cross-ref ids: ${JSON.stringify(dangling, null, 2)}`,
      ).toHaveLength(0)
    },
  )

  it('every Entity.cluster value is a real Cluster id from CLUSTERS', () => {
    const badClusterEntities: Array<{ entityId: string; cluster: string }> = []

    for (const entity of ENTITIES) {
      if (!clusterIds.has(entity.cluster)) {
        badClusterEntities.push({ entityId: entity.id, cluster: entity.cluster })
      }
    }

    expect(
      badClusterEntities,
      `Entities with unknown cluster: ${JSON.stringify(badClusterEntities)}`,
    ).toHaveLength(0)
  })
})
