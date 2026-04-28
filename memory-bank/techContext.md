# Tech Context

## Open-source preference (load-bearing)

When picking **new infrastructure** for this project, prefer free / open-source / lean options. SQLite > Postgres > Express-on-a-server is a useful "leaner / easier" ladder when a backend is genuinely needed. Avoid lock-in to closed-source SaaS for ancillary infrastructure (response caches, ephemeral state) when an in-memory or SQLite-shaped equivalent works.

**Explicit acceptances** (closed-source paid SaaS that this project keeps for FEAT-001 — confirmed by the maintainer):
- **Anthropic `claude-haiku-4-5`** via Requesty router — LLM. Trade: best cost/quality for citation-grounded generation; OSS-faithful alternatives exist but quality + tooling lag.
- **Voyage AI `voyage-3-lite`** — embedding provider. Trade: best dim-vs-quality at the price; passes the project trust policy (multi-maintainer, MongoDB-backed since Q1 2025).

**Avoided** (no current dependency, do not introduce):
- **Supabase** — the prior `src/lib/supabase.ts` template scaffold has been deleted; `@supabase/supabase-js` removed from `package.json`. If a backend storage layer is ever genuinely needed, prefer the leaner ladder above.
- **Vercel KV / Upstash Redis** — closed-source paid SaaS for what's effectively an LRU cache. The architecture decision for FEAT-001 has been amended: response cache is an **in-memory LRU inside the Edge Function** for v1; if cross-instance cache is ever needed, graduate to **SQLite via libSQL/Turso** (multi-maintainer, MIT-licensed core, has a free tier, edge-compatible). See `memory-bank/creative/TASK-001-graphrag-architecture.md` for the updated choice.

## Technology Stack

### Runtime & language
- **Bun** 1.3.6+ (MIT) — package manager. The app does not use Bun-specific runtime APIs; tooling is `vite` and `tsc`.
- **TypeScript** 5.9.3 (Apache 2.0). Strict mode, `noUnusedLocals` + `noUnusedParameters`, `noFallthroughCasesInSwitch`.
- **React** 18.3.1 (MIT) with `react-jsx` automatic runtime.

### Build & dev tooling
- **Vite** 6.4.1 (MIT) — dev server and production bundler.
- `@vitejs/plugin-react` 5.1.4 (MIT).
- `baku-inspector-plugin.mjs` — element inspector + console-capture Vite plugin (from the Claude Ship project template; do not modify).

### Styling
- **Tailwind CSS** 3.4.17 (MIT) with `tailwindcss-animate` plugin.
- `tailwind-merge` + `clsx` (both MIT) — combined via `cn()` helper at `src/lib/utils.ts`.
- shadcn/ui components in `src/components/ui/` (MIT) — Radix primitives (`@radix-ui/react-*`, MIT) underneath.
- `lucide-react` (ISC) for icons.
- `next-themes` 0.4.6 (MIT) — installed but unused (the app force-locks dark mode in `App.tsx`).

### State / data
- **TanStack React Query** 5.91 (MIT) — provider mounted in `main.tsx` but **no queries currently issued**; the app reads static data only.
- `react-hook-form` (MIT) + `@hookform/resolvers` (MIT) + `zod` 4.x (MIT) — forms infrastructure; not used by any current feature.
- `react-router-dom` 6.28 (MIT) — installed but unused (single-page tab UI, no routing).
- `recharts` (MIT) — installed for future charting; current visualizations are hand-rolled SVG/divs.
- `cmdk` (MIT) — drives the Cmd+K command palette via `@/components/ui/command`.

### Backend / persistence
- **None.** The app is a static SPA with all data in `src/data/*.ts`.
- The leftover `src/lib/supabase.ts` and `@supabase/supabase-js` from the Claude Ship template have been removed (2026-04-28). If a backend ever becomes necessary, the preference is **SQLite-flavored** (libSQL/Turso for edge-compatible, or local SQLite for build-time) before reaching for Postgres or a hosted DB.

### Optional / unused
- `sonner` (MIT) — toast notifications, not currently mounted.
- `react-resizable-panels` (MIT) — installed, unused.

## Development Commands

```bash
bun install          # install dependencies
bun run dev          # vite dev server, port 3000
bun run build        # tsc -b && vite build — the only type-check
bun run preview      # serve the production build locally
bun run test         # vitest run (one-shot)
bun run test:watch   # vitest (watch mode)
bun run build:index  # build the graph artifact at dist/index/graph.json
```

Vitest + `@testing-library/react` + `happy-dom` (all MIT, all multi-maintainer) are installed as devDeps (FEAT-001 Phase 1).

`bun run build` is the only thing that catches TypeScript errors — `vite dev` does not run `tsc`. Run `bun run build` before any commit that touches non-trivial TS.

### Notes on the lockfile

`bun.lock` was previously regenerated against `registry.npmjs.org` because the original was poisoned with `https://artifactory.infra.ant.dev` URLs from the Claude Ship sandbox where the project was scaffolded. If `bun install` ever fails with 401s against artifactory: delete `bun.lock` and re-install.

## Component & directory structure

```
src/
├── App.tsx                # Root: tab switcher, cross-tab state, layout chrome
├── main.tsx               # Mounts QueryClientProvider; do not modify
├── index.css              # Tailwind base + theme tokens; do not modify
├── types.ts               # Entity, Cluster, Narrative, Stake, etc.
├── components/            # Feature views (one .tsx per top-level tab)
│   ├── Header.tsx
│   ├── ClusterLegend.tsx
│   ├── EntityTable.tsx
│   ├── EntityDetail.tsx       # Slide-over drawer
│   ├── NetworkGraph.tsx       # Force-directed SVG graph
│   ├── FundingFlow.tsx        # Sankey-style flow
│   ├── NarrativeView.tsx
│   ├── ExplainerView.tsx
│   ├── GlobalMap.tsx
│   ├── TimelineView.tsx       # Monthly intensity heatmap
│   ├── SignatoriesView.tsx
│   ├── CommandPalette.tsx     # Cmd+K
│   └── ui/                    # shadcn primitives
├── data/                  # Source of truth — static typed constants
│   ├── entities.ts        # ENTITIES: Entity[]
│   ├── clusters.ts        # CLUSTERS, clusterById()
│   ├── narratives.ts      # NARRATIVES
│   ├── timeline.ts        # TIMELINE_EVENTS, ACTIVITY_SPANS, getIntensity()
│   ├── openLetters.ts     # OPEN_LETTERS
│   ├── fundingFlows.ts    # FUNDING_FLOWS
│   ├── stakes.ts          # stakesFor(), STAKE_META
│   ├── locations.ts       # geo coords for GlobalMap
│   ├── explainers.ts      # Why-tab content
│   └── feeds.ts
├── hooks/                 # Custom hooks (currently only use-mobile)
└── lib/
    ├── utils.ts           # cn() — class merging
    ├── queryClient.ts     # React Query client
    └── feeds.ts
```

## Environment

- No `.env` file required for dev today. Once FEAT-001 Phase 4 lands, the Edge Function will read its own env vars (LLM provider key, embedding provider key, kill-switch flag) — the browser bundle will read **none**.
- Path alias: `@/` → `./src/`.

## Build artifacts

`vite build` outputs to `dist/`. `dist/` is gitignored. `dist/index/` holds the build-time GraphRAG artifacts: `graph.json` (deterministic knowledge graph), `embeddings.bin` (Phase 2+), produced by `bun run build:index` and `bun run build:embeddings`.

## TypeScript configuration

- `target: ES2020`, `module: ESNext`, `moduleResolution: bundler`
- `jsx: react-jsx`
- Strict mode + `noUnusedLocals` + `noUnusedParameters` + `noFallthroughCasesInSwitch`
- `tsconfig.node.json` referenced for the Vite/Node config files

## Open-source stance — settled state for FEAT-001

| Layer | Decision | OSS posture |
|-------|----------|-------------|
| Hosting | Vercel (kept — explicit acceptance) | Closed PaaS; documented exit path = any container host (Fly, Render, self-hosted Bun). |
| Edge Function runtime | Vercel Edge | Closed runtime built on OSS `workerd`; portable to Cloudflare Workers. |
| Response cache | **In-memory LRU inside the Edge Function** for v1 (was Vercel KV) | Pure OSS — no external service. Graduation path = libSQL/Turso (SQLite-shaped, multi-maintainer) when cross-instance cache is needed. |
| Embeddings | Voyage AI `voyage-3-lite` (kept — explicit acceptance) | Closed proprietary API; passes trust policy. |
| LLM | Anthropic `claude-haiku-4-5` via Requesty (kept — explicit acceptance) | Closed weights / API; passes trust policy. Documented exit path = open-weights via Together.ai or Groq if vendor risk materializes. |
| Storage | Build-time JSON artifact, in-isolate cosine | Already 100% OSS — JSON + V8. |
| Test framework | Vitest + `@testing-library/react` + `happy-dom` | All MIT, multi-maintainer. |
