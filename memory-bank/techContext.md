# Tech Context

## Technology Stack

### Runtime & language
- **Bun** 1.3.6+ (package manager, declared in `package.json` `packageManager` field; tooling actually invokes `vite` and `tsc`, not Bun-specific runtime APIs)
- **TypeScript** 5.9.3, strict mode, `noUnusedLocals` + `noUnusedParameters` enabled
- **React** 18.3.1 with `react-jsx` automatic runtime

### Build & dev tooling
- **Vite** 6.4.1 — dev server and production bundler
- `@vitejs/plugin-react` 5.1.4
- `baku-inspector-plugin.mjs` — element inspector + console-capture Vite plugin (from the Claude Ship project template; do not modify)

### Styling
- **Tailwind CSS** 3.4.17 with `tailwindcss-animate` plugin
- `tailwind-merge` + `clsx` (via `cn()` helper in `src/lib/utils.ts`)
- shadcn/ui components in `src/components/ui/` (Radix primitives — `@radix-ui/react-*`)
- `lucide-react` for icons
- `next-themes` is installed but unused (the app force-locks dark mode in `App.tsx`)

### State / data
- **TanStack React Query** 5.91 — provider mounted in `main.tsx` but no queries currently issued; the app reads static data only
- `react-hook-form` + `@hookform/resolvers` + `zod` 4.x — forms infrastructure; not used by any current feature
- `react-router-dom` 6.28 — installed but unused (single-page tab UI, no routing)
- `recharts` — for future charting; current visualizations are hand-rolled SVG/divs
- `cmdk` — drives the Cmd+K command palette via `@/components/ui/command`

### Backend / persistence
- **None.** `@supabase/supabase-js` 2.99 is installed and `src/lib/supabase.ts` exists, but no application code imports the Supabase client. All data lives in `src/data/*.ts`.

### Optional infrastructure (unused)
- `sonner` (toast notifications) — not currently mounted
- `react-resizable-panels` — installed, unused

## Development Commands

```bash
bun install          # install dependencies
bun run dev          # vite dev server, port 3000 (falls forward if taken)
bun run build        # tsc -b && vite build — the only type-check
bun run preview      # serve the production build locally
```

There is no test runner, no lint script, no formatter config, and no CI.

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
    ├── supabase.ts        # UNUSED
    └── feeds.ts
```

## Environment

- No `.env` file required for dev. Supabase env vars (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) are read in `src/lib/supabase.ts` but the client is never invoked; missing values produce a console warning at startup only.
- Path alias: `@/` → `./src/`.

## Build artifacts

`vite build` outputs to `dist/`. There is no deploy script in this repo; deployment configuration (if any) lives outside the repo.

## TypeScript configuration

- `target: ES2020`, `module: ESNext`, `moduleResolution: bundler`
- `jsx: react-jsx`
- Strict mode + `noUnusedLocals` + `noUnusedParameters` + `noFallthroughCasesInSwitch`
- `tsconfig.node.json` referenced for the Vite/Node config files
