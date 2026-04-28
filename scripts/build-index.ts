import { mkdir, writeFile } from 'node:fs/promises'
import { ENTITIES } from '../src/data/entities'
import { CLUSTERS } from '../src/data/clusters'
import { NARRATIVES } from '../src/data/narratives'
import { TIMELINE_EVENTS, ACTIVITY_SPANS } from '../src/data/timeline'
import { OPEN_LETTERS } from '../src/data/openLetters'
import { FUNDING_FLOWS, FUNDING_NODES } from '../src/data/fundingFlows'
import { buildGraph } from '../src/server/schema'

const graph = buildGraph({
  entities: ENTITIES,
  clusters: CLUSTERS,
  narratives: NARRATIVES,
  timelineEvents: TIMELINE_EVENTS,
  activitySpans: ACTIVITY_SPANS,
  openLetters: OPEN_LETTERS,
  fundingFlows: FUNDING_FLOWS,
  fundingNodes: FUNDING_NODES,
})

function replacer(_key: string, value: unknown): unknown {
  if (value instanceof Set) {
    return [...value].sort()
  }
  return value
}

await mkdir('dist/index', { recursive: true })
await writeFile('dist/index/graph.json', JSON.stringify(graph, replacer, 2), 'utf-8')

console.log(
  `built graph: ${graph.nodes.length} nodes, ${graph.edges.length} edges, ${graph.sources.size} unique sources`,
)
