# System Patterns

## Guiding Principles

| Principle | Description |
|-----------|-------------|
| **Sourcing rule (load-bearing)** | Every affiliation, funding entry, and reach figure must link to a public-record `Source` (URL + title). No inferences without citation. The catalog's value depends on this — see `entities.ts` header comment and the `AboutPanel` in `App.tsx`. |
| **Stakes ≠ bad faith** | The `stakes.ts` annotation system surfaces publicly-documented financial/institutional interests as **transparency** flags, not character judgments. Every journalist, academic, union, and nonprofit has stakes — we surface only the ones already visible in the entity's own funding/affiliations/public record. |
| **Don't characterize beyond sources** | Entity bios and `positions[]` summarize documented public statements; they do not psychoanalyze, assign motive, or label "propagandists." |
| **Static data, no inference at runtime** | Everything user-visible is precomputed in `src/data/*.ts`. There is no API, no LLM call, no scraping. Add facts by editing the data files. |
| **Force-dark, dossier aesthetic** | The visual system uses hardcoded hex colors (`#0d0e10` bg, `#f59e0b` accent, `#1f2125` borders) rather than shadcn semantic tokens. Cluster colors come from `CLUSTERS[].color` and must stay consistent across graph, map, table swatches, and timeline heatmap. |
| **Cross-references are by ID, not by name** | `Entity.connections`, `Narrative.elevatedBy`, `TLEvent.amplifierIds`, `OpenLetter.atlasSignatories`, and `STAKES_BY_ENTITY` all reference entities by string `id`. Typos produce silent dangling refs — there is no runtime validation. |

## Architecture Overview

This is a **single-page React app over a static, typed dataset**. There is no client/server split, no async data layer, no state-management library beyond React's own hooks.

```
┌─────────────────────────────────────────────────────────────┐
│  App.tsx — owns cross-tab state, renders layout chrome      │
│    ├── activeCluster, selectedEntity, query                 │
│    ├── hoveredEntityId  ← graph ↔ legend hover sync         │
│    ├── amplifierFilter  ← cross-tab "amplifiers of X"       │
│    └── paletteOpen      ← Cmd+K                             │
└─────────────────────────────────────────────────────────────┘
         │               │              │              │
         ▼               ▼              ▼              ▼
   NetworkGraph      EntityTable    NarrativeView   TimelineView
   FundingFlow       GlobalMap      SignatoriesView ExplainerView
         │               │              │              │
         └─────── all read from ───────┴──────────────┘
                        │
                ┌───────▼─────────────────────────┐
                │  src/data/*.ts  (typed const)   │
                │   ENTITIES, CLUSTERS, NARRATIVES│
                │   TIMELINE_EVENTS, OPEN_LETTERS │
                │   FUNDING_FLOWS, STAKES_BY_…    │
                │   LOCATIONS                     │
                └─────────────────────────────────┘
                        │
                ┌───────▼──────────────┐
                │  src/types.ts        │  ← all shape definitions
                └──────────────────────┘

    EntityDetail (slide-over drawer) — opens on selectedEntity
    CommandPalette  — fuzzy search across entities/narratives/events/letters/tabs
```

### Data graph (the cross-references that matter)

```
Entity { id, cluster, connections: id[],     ← peer entities
          affiliations[].entityId?: id,      ← optional org link
          sources[]: Source }
   │
   ├──◄── Narrative.elevatedBy: id[]
   ├──◄── TLEvent.amplifierIds: id[]
   ├──◄── ActivitySpan.amplifierIds: id[]
   ├──◄── OpenLetter.atlasSignatories: id[]
   ├──◄── OpenLetter.endorsers?: id[]
   ├──◄── FundingFlow {source, recipient}: id refs
   └──◄── stakesFor(id): Stake[]   (in stakes.ts)

Cluster ◄── Entity.cluster, Narrative.cluster
Source  ◄── embedded inside Entity.sources / affiliations / funding / reach
```

### Cross-tab interaction patterns

- **Cluster filter** (`activeCluster`) — set from `ClusterLegend`, consumed by every view.
- **Entity selection** (`selectedEntity`) — opens `EntityDetail` drawer; views call `onOpenEntity(entity)` from a click handler.
- **Hover sync** (`hoveredEntityId`) — currently piped only between `NetworkGraph` and itself, but the prop is plumbed through `App.tsx` so other views can hook in later.
- **Amplifier filter** (`amplifierFilter: { label, entityIds[] }`) — set from `TimelineView` when the user clicks a landmark event, consumed by Graph / Table / Narratives / Map / Signatories. The orange banner under the tab strip displays it. **This is the canonical "see everyone who amplified narrative X" mechanism.**
- **Command palette** (`Cmd+K`) — `CommandPalette.tsx` opens entities, narratives, events, letters, and navigates tabs.
- **Methodology panel** — toggled from the title block; keep updates to the visible sourcing rule synchronized with the README of `entities.ts`.

## Directory Convention

- `src/components/<View>.tsx` — one file per top-level tab. Several are 250–450 lines; ~500 is the soft ceiling, split before adding more.
- `src/components/ui/*` — shadcn primitives, generally untouched.
- `src/data/*.ts` — typed constants. **Adding an entity touches multiple files** (entities, narratives, timeline, openLetters, stakes, locations as relevant).
- `src/types.ts` — single source for all shape definitions.
- `src/lib/*.ts` — small utilities only.
- `src/hooks/` — currently just `use-mobile`.

## Visual system

- Force dark mode: `document.documentElement.classList.add("dark")` in `App.tsx`'s mount effect.
- Palette uses hardcoded hex literals throughout components — *not* `bg-background`/`text-foreground`. The dossier/terminal aesthetic depends on this. Refactoring to semantic tokens would visually break the app.
- Cluster colors are the one thing that does come from data (`CLUSTERS[].color`). Use `clusterById(id)?.color` everywhere a cluster needs to be colored.
- Typography: Inter (sans) for body, monospace for the `// SECTION` slugs and metadata.

## Testing Patterns

**There are no tests in this repository.** No `*.test.ts`, `*.spec.ts`, `__tests__/`, `vitest.config.*`, or `jest.config.*`. The project ships without an automated test layer.

If tests are added later, recommended scope (not yet enforced):

- **a. Test location**: co-located (`src/components/Foo.test.tsx`) per current React/Vite convention.
- **b. File mapping**: per source file.
- **c. Naming**: `*.test.ts` / `*.test.tsx`.
- **d. Within-file grouping**: by behavior/scenario.
- **e. Nesting**: shallow.
- **f. Setup**: factory functions for `Entity` / `Narrative` fixtures from `src/data/*.ts`.
- **g. Framework**: Vitest (matches Vite ecosystem) with `@testing-library/react`.
- **h. Mocking**: minimal — the data is static, mocking should be unnecessary.
- **i. Scope emphasis**: data-shape integrity tests and pure-function tests (e.g., `getIntensity()`, `stakesFor()`, `clusterById()`) are the highest-value early targets.
- **j. Test-to-source ratio**: low to start; data integrity asserts can cover broad surface area.
- **k. What is deliberately not tested today**: rendering, interaction, visual.

The most useful first test would be a **data-integrity check** — assert that every `id` referenced in `connections`, `elevatedBy`, `amplifierIds`, `atlasSignatories`, `FUNDING_FLOWS`, `LOCATIONS`, and `STAKES_BY_ENTITY` resolves to an existing `Entity.id`. This would catch the typo class of bug that the codebase is currently exposed to.

## Conventions

- Strict TypeScript, `noUnusedLocals` + `noUnusedParameters`. Prefix unused params with `_`.
- `@/` import alias → `src/`.
- `cn()` from `@/lib/utils` for conditional Tailwind classes.
- Function components only, hooks only.
- Props typed inline or via local `interface`. Use `type` for unions (e.g., `Cluster`, `EntityType`).
- Keyboard shortcuts via `useEffect` + `document.addEventListener("keydown", …)` — see `CommandPalette.tsx` for the pattern.

## Things not to do

- Don't reintroduce a router or split into multiple HTML entry points; the tab UI is the navigation model.
- Don't import `src/lib/supabase.ts` to "wire it up" without an explicit decision — the data model assumes static, append-only authorship.
- Don't refactor inline hex colors to semantic tokens without a deliberate UI pass.
- Don't add unsourced facts — the sourcing rule is the product.
- Don't modify `baku-inspector-plugin.mjs` or its plugin entry in `vite.config.ts`.
- Don't modify `src/main.tsx` or `src/index.css` unless adding a top-level provider or theme migration.

## GraphRAG architecture (FEAT-001 in progress)

- **Build-time indexing**: The knowledge graph is computed at build time by `scripts/build-index.ts` from `src/data/*.ts` and emitted to `dist/index/graph.json`. No runtime graph database or inference. `buildGraph()` in `src/server/schema.ts` is the single entry point.
- **Deterministic output**: `buildGraph()` is deterministic — same input produces byte-identical `JSON.stringify` output. Every iteration sorts on string ids to anchor reproducibility.
- **Funding edge direction**: `funded-by` edges flow recipient → funder. The field names in `FundingFlow` are misleading (`source`=funder, `target`=recipient); the edge direction inverts this semantic. Phase 3+ retrieval and any future graph traversal must respect: "X is funded by Y" means edge X → Y.
- **Funding-org nodes**: Organizations referenced only in `FUNDING_FLOWS` (named foundations, VC firms not yet in `ENTITIES`) become `funding-org` nodes, de-duplicated by name. Node count is data-driven, not hardcoded.
- **Amplified-by edges deferred**: `TLEvent` and `ActivitySpan` are not graph nodes in Phase 1. The `EdgeKind` union reserves `'amplified-by'` for later phases if AC-HAPPY-N retrieval queries surface a need for event-overlap.
- **Sources allowlist**: `CatalogGraph.sources: Set<string>` is the per-build allowlist of `Source.url` values appearing anywhere in the catalog. This is load-bearing for AC-CITATION-1 (Phase 4): the LLM never sees URLs in prose; the server maps the model's `[NN]` indices only to URLs in this allowlist.
