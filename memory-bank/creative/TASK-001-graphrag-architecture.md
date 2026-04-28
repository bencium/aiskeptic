# Architecture Decision: GraphRAG queryable dataset

**Created**: 2026-04-28
**Status**: DECIDED
**Decision Type**: Architecture
**Task**: TASK-001 (FEAT-001, Level 4)

## Context

### System Requirements

- Turn `src/data/*.ts` (typed const arrays — `ENTITIES`, `NARRATIVES`, `TIMELINE_EVENTS`, `OPEN_LETTERS`, `FUNDING_FLOWS`, `STAKES_BY_ENTITY`) into a queryable knowledge graph + vector index.
- Serve natural-language Q&A from a Vercel Edge Function (`/api/ask`) with streamed answers and inline `[NN]` citations bound to `Source` URLs that exist in the catalog (AC-CITATION-1 — load-bearing).
- Graceful refusal when retrieval is empty (AC-NO-ANSWER-1).
- Cost discipline (AC-COST-1): Haiku via Requesty router, prompt caching, response cache, per-IP rate limit, daily kill-switch — auth posture is locked to "none for v1".
- Build-time pipeline must be ergonomic for the curator (Bence): edit `src/data/*.ts` → run a script → commit → deploy.

### Technical Constraints

- **Hosting locked to Vercel** (per Locked-in Decisions). Edge Function runs on the V8-isolate runtime — no Node `fs` at request time, ~50 ms cold start, ~50 MB memory ceiling, ~25 MB deployment bundle.
- **No-auth posture locked**. Implies the Edge Function reads no user identity; rate-limit must be IP-keyed in a shared KV.
- **LLM is `anthropic/claude-haiku-4-5` via Requesty router** (`https://router.requesty.ai/v1`) — locked.
- **Test framework Vitest + RTL + happy-dom** — locked.
- **Trust policy** (`~/.claude/CLAUDE.md`): NEVER recommend repos from single anonymous maintainers or China/Israel origins; require multi-maintainer governance and institutional backing. **`pgvector` (Andrew Kane, solo) and `sqlite-vec` (Alex Garcia, solo) require explicit risk acceptance** if chosen.
- **Existing stance changes** (already approved): the project ships its first runtime inference and its first server-side dependency.
- **Catalog is small and slow-growing**: ~50–150 entities expected; total corpus well under 1 MB after the entity-as-document text rendering. Embeddings at 1024-dim float32 ≈ 600 KB for 150 entities.

### Non-Functional Requirements (from `productBrief.md`)

- **Performance**: first-token < 2 s, complete < 6 s (target). Cold-start of the Edge Function is on the critical path for the first query of a region.
- **Privacy**: query strings are NOT persisted server-side in raw form. SHA-256 of normalized query + retrieval-result IDs only.
- **Cost**: ≤$0.005 / query target with prompt caching; per-day spend cap.
- **Bundle**: do NOT inflate the SPA bundle with the index. Index lives server-side (or in a CDN-fetched artifact loaded by the Edge Function on first invocation per isolate).
- **Sourcing rule (load-bearing)**: every claim cites a real `Source.url` from `src/data/*.ts`. No fuzzy domain matching.

## Component Analysis

### Core Components

| Component | Purpose | Responsibilities |
|-----------|---------|------------------|
| **Indexer (build-time)** | Compile typed catalog → graph + embeddings artifacts | Walk `src/data/*.ts`; emit nodes/edges; render entity-as-document text; embed via provider; emit `dist/index/{graph.json, vectors.bin, allowlist.json}`; deterministic byte-identical given identical input |
| **Storage layer** | Hold graph + vectors at query time | k-NN over ~150 vectors; cheap edge-list lookups; URL allowlist for citation binding |
| **Retriever** | Pure function `query → { entityIds[], edgeContext, sourceUrlAllowlist[], scores[] }` | Vector search top-K; graph expansion (1–2 hops on `connections`, `affiliations`, `OPEN_LETTERS.atlasSignatories`, `FUNDING_FLOWS`); compute the per-query allowlist as the union of `Source.url`s from selected nodes |
| **Composer** | LLM call with citation binding | Build the cache-prefixed system prompt + retrieval context; stream Haiku response; enforce that every `[NN]` references the per-query `[NN] → URL` map (allowlist enforcement happens at the streaming/post-processing layer — Algorithm-creative decides exact strategy) |
| **Edge Function `/api/ask`** | HTTP entry point | Validate input; rate-limit lookup (Vercel KV); response-cache lookup; call Retriever; call Composer; stream SSE; emit structured log line on completion |
| **Cost guard** | Hard cap on daily spend | Read token counts from Anthropic response headers; increment a daily counter in Vercel KV; flip kill-switch env var if exceeded; `/api/_health` exposes the state |
| **Indexing CLI / npm script** | Curator workflow | `bun run build:index` runs Indexer locally + on Vercel deploy build; emits artifacts into a deploy bundle (or pushes to remote storage, depending on storage choice) |

### Component Interactions

```
┌──────────────────────────────┐         ┌──────────────────────────────────────────┐
│  Curator workflow (offline)  │         │            Vercel deploy build           │
│                              │         │                                          │
│  edit src/data/*.ts          │         │  bun run build (vite build)              │
│  bun run build:index         │  ───►   │  bun run build:index (idempotent;        │
│  git commit; git push        │         │  uses content-hash cache to skip         │
│                              │         │  unchanged embeddings)                   │
└──────────────────────────────┘         └──────────────────────────────────────────┘
                                                           │
                                                           ▼
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                              Vercel Edge runtime                                    │
│                                                                                     │
│   browser ──POST /api/ask──►  /api/ask  ──►  rate-limit (Vercel KV) ──►  cache     │
│                                  │                                       (KV, 24h) │
│                                  ▼                                          │      │
│                              retrieve()  ◄── load graph + vectors          │      │
│                                  │       (storage adapter — see Decision)  │      │
│                                  ▼                                          │      │
│                              compose()  ──► Requesty/Anthropic Haiku       │      │
│                                  │       (prompt caching, streaming)       │      │
│                                  ▼                                          │      │
│                          SSE stream + citation binding ─────────────────────┘      │
│                                  │                                                  │
│                                  ▼                                                  │
│                         structured log line ──► Vercel log drain                   │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

---

## Options Explored

### Question A — Storage stack (the load-bearing decision)

#### Option A1: libSQL / Turso (embedded replica + remote primary)

- **Description**: Use Turso's hosted libSQL as the primary; the Edge Function reads via the HTTP/WebSocket client (`@libsql/client`, official, Vercel-Edge compatible). libSQL has native vector support since v0.24.0 (`vector_top_k`, `F32_BLOB(N)` columns) — one store handles graph (relational tables) AND vectors. Build-time indexer pushes to Turso; runtime queries go to the nearest replica.
- **Components**: `@libsql/client` (npm, official), Turso project, one schema with `entities`, `edges`, and a `vectors` table with `F32_BLOB(1024)` + `vector_top_k()` index.
- **Pros**:
  - One store for graph + vectors (no dual-store coordination).
  - Native vector ANN built into the engine — no external library to vet.
  - Turso (ChiselStrike Inc., US, multi-maintainer, VC-backed) clears the trust-policy filter cleanly.
  - Edge-runtime compatible client (uses `fetch`, not Node `net`).
  - Free tier: 9 GB total storage, 1B row reads/month, 25M row writes/month, 3 databases. Catalog (~150 entities × ~5 KB embeddings + edges) consumes ~1 MB — free tier headroom is huge.
  - Cold-start latency for the client: first query in a fresh isolate ~50–150 ms (HTTP round-trip to nearest Turso edge); intra-region warm queries <30 ms.
  - libSQL embedded replica option (`syncUrl`) caches in the function — but Edge runtime doesn't expose persistent FS, so embedded replica only useful in Node functions. Rule out for Edge.
- **Cons**:
  - Newer vector support (since 0.24, mid-2024) — less battle-tested than pgvector for ANN at scale (irrelevant for 150 vectors but worth noting).
  - Monthly free-tier limits could be hit at sustained traffic — though at <30 queries/IP/hour with one storage read each, it's not a real risk.
  - Extra account/credentials surface (Turso dashboard, `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`).
- **Trust posture**: ✓ multi-maintainer, US, VC-backed.
- **Technical Fit**: High
- **Complexity**: Medium
- **Scalability**: High (overkill for 150 entities)

#### Option A2: Cloudflare D1 + sqlite-vec

- **Description**: D1 is Cloudflare's managed serverless SQLite; `sqlite-vec` (formerly sqlite-vss) adds vector ANN as a SQLite extension.
- **Pros**:
  - Cheap, generous free tier on Cloudflare.
  - Same SQLite mental model.
- **Cons**:
  - **Disqualifying constraint**: D1 is **only accessible from Cloudflare Workers**, NOT from Vercel Edge Functions. The D1 client uses Cloudflare's bindings system (`env.DB.prepare(...)`); there is no public HTTP API for D1 from outside Cloudflare. With Vercel locked, this option is **eliminated** unless we move hosting — and we cannot.
  - **Trust flag on `sqlite-vec`**: single-maintainer (Alex Garcia). Even if D1 were reachable, the extension would require explicit risk acceptance.
  - D1 itself does not load the `sqlite-vec` extension — it's a vanilla managed SQLite without extension loading. In practice you'd have to run vector search outside D1, defeating the "single store" benefit.
- **Trust posture**: D1 ✓ (Cloudflare). sqlite-vec ✗ (single-maintainer).
- **Technical Fit**: Low (Vercel incompatibility).
- **Complexity**: N/A — eliminated.
- **Scalability**: N/A — eliminated.
- **Verdict**: **Eliminated** by the locked Vercel decision. Documented for the audit trail.

#### Option A3: Supabase + pgvector

- **Description**: Hosted Postgres with the `pgvector` extension. Edge Function uses `@supabase/supabase-js` (Edge-compatible) or direct `postgres.js` over a Supavisor pooler.
- **Pros**:
  - Postgres is the most mature primary for relational + vector work.
  - Supabase (multi-maintainer, US, well-funded) clears the trust filter for the platform itself.
  - Free tier: 500 MB database, 2 GB egress, 50K MAU — generous for this workload.
  - Existing `src/lib/supabase.ts` in the repo (currently unused) — minor familiarity bonus.
- **Cons**:
  - **Trust flag on `pgvector`**: single-maintainer (Andrew Kane, also `pg_search`, `pgvecto.rs` competitor). Andrew is a known and prolific maintainer (institutional usage at Supabase, Neon, AWS RDS, Azure) — but per the project's strict trust policy this still requires explicit risk acceptance.
  - Adds two stores' worth of mental overhead if we keep the graph in JSON and vectors in pgvector — or one store with two query patterns (Postgres relational tables for graph + pgvector index).
  - Supabase free tier pauses projects after 7 days of inactivity — creates a cold-start spike on resume that's outside our control.
  - Connection management: Edge runtime is HTTP-only — must use `@supabase/supabase-js` or a fetch-based driver, no raw `pg` connection pool.
- **Trust posture**: Supabase ✓; pgvector requires risk acceptance.
- **Technical Fit**: High
- **Complexity**: Medium (two query paths or two stores)
- **Scalability**: Very High (Postgres is overkill here)

#### Option A4: Kuzu (embedded property graph DB)

- **Description**: Kùzu is a Cypher-compatible property graph DB with native vector index support. Runs embedded (in-process), distributed as a single binary or Node addon.
- **Pros**:
  - Graph-native — Cypher queries fit the catalog's actor/affiliation/letter/funding traversal patterns naturally.
  - Multi-maintainer (Kùzu Inc., Waterloo, Canada) — clears trust filter.
  - Single store for graph + vectors.
- **Cons**:
  - **Disqualifying constraint for Vercel Edge**: Kuzu is a native binary (C++); the Node bindings are not Edge-runtime compatible. To use it, we'd have to either (a) run a Node serverless function instead of Edge (loses streaming + cold-start advantages), (b) ship a separate API server (out of scope), or (c) run Kuzu at build time only and serialize to JSON for runtime (negates the DB).
  - WASM build of Kuzu is experimental — not production-recommended.
  - Newer (v0.x), less stable API, smaller community — cost of switching later if it stagnates is real.
- **Trust posture**: ✓ multi-maintainer.
- **Technical Fit**: Low (Edge incompatibility).
- **Complexity**: High.
- **Scalability**: High in principle.
- **Verdict**: **Eliminated** by Vercel Edge runtime constraint.

#### Option A5: Neon Postgres + pgvector

- **Description**: Neon is serverless Postgres with branching, official Vercel Marketplace integration, and a fetch-based driver (`@neondatabase/serverless`) that works in Edge runtime.
- **Pros**:
  - Same Postgres mental model as Supabase but with a Vercel-native integration (one-click provisioning, env vars auto-injected).
  - Multi-maintainer (Neon Inc., US, VC-backed); pre-acquired by Databricks (May 2025) → adds institutional weight.
  - Free tier: 0.5 GB storage, 190 compute hours/month — sufficient.
  - Auto-suspend keeps the free tier viable; resume latency ~500 ms-1 s on cold start.
- **Cons**:
  - **Same pgvector trust flag** as Option A3 (single-maintainer extension).
  - Auto-suspend cold start adds ~500 ms to the first query after idle — pushes us close to the 2 s first-token target.
  - Vercel + Neon is a popular pairing but introduces a second vendor dependency.
- **Trust posture**: Neon ✓; pgvector requires risk acceptance.
- **Technical Fit**: High
- **Complexity**: Medium
- **Scalability**: Very High

#### Option A6: Build-time JSON artifact, in-isolate vector search (NEW — minimal-infra option)

- **Description**: Skip a hosted DB entirely. Build-time indexer emits a single JSON artifact (`dist/index.json`) — graph as adjacency list, vectors as Float32Array (base64-encoded). The Edge Function loads it on first invocation per isolate (lazy module-scope `import`), keeps it in memory (~600 KB for 150 entities × 1024-dim float32 + ~50 KB graph + allowlist), runs in-memory cosine similarity (`O(N)` over 150 vectors is <1 ms), and serves queries with zero network calls to a DB.
- **Components**: One JSON artifact in the deploy bundle; no external DB; no extra credentials.
- **Pros**:
  - **Zero new infrastructure**, zero new credentials, zero trust-policy questions.
  - Fastest possible retrieval (in-memory linear scan over 150 vectors is faster than any network call).
  - Deterministic, reproducible, byte-identical artifact across deploys.
  - No free-tier limits, no vendor cold-start surprises.
  - Index is in git (or a CDN artifact pinned by content-hash) — full version control.
  - Cost: zero — just bundle bytes.
- **Cons**:
  - Bundle size: ~600 KB index. Vercel Edge Functions cap deployment bundle at 1 MB compressed for free, 4 MB Pro, 25 MB Enterprise (verified against Vercel docs as of 2025-Q4). At 150 entities the gzipped artifact is ~250 KB — well within free tier. **At 500+ entities it would push past the 1 MB cap and force a move to a hosted store.** This is a known scaling cliff.
  - Adding/removing an entity requires a redeploy (curator already commits + deploys for any data change, so this is in-workflow).
  - The Edge Function isolate's first request loads the JSON — adds a few ms to the first query in a cold isolate. Negligible.
  - No SQL ergonomics for ad-hoc analysis. (Mitigation: the build-time CLI can dump CSV.)
- **Trust posture**: ✓ — no third-party data dependency.
- **Technical Fit**: Very High (matches the "static dataset" premise of the rest of the app).
- **Complexity**: Low.
- **Scalability**: Low/Medium — caps at the bundle-size cliff (~500 entities). Beyond that, refactor to A1 or A5.

---

### Question B — Edge Function shape

#### Option B1: Single `/api/ask` (retrieve + compose in one function)

- **Description**: One Edge Function does rate-limit → cache → retrieve → compose → stream → log.
- **Pros**:
  - Single round-trip from the browser; lowest latency to first token.
  - One unit to deploy, one log stream, one rate-limit boundary.
  - Composer can pipe retrieval results directly into the LLM prompt without serialization across HTTP.
  - Allowlist + prompt-cache headers + retrieval context all live in the same closure — easier to keep them in sync.
- **Cons**:
  - Less cacheable: the retrieval step is identical for many queries but lives inside a function that also makes a non-cacheable LLM call.
  - The function does multiple concerns; harder to swap out the LLM provider without touching retrieval code (mitigated by a clean internal `retrieve()` module).
- **Technical Fit**: High
- **Complexity**: Low
- **Scalability**: High (function is stateless beyond KV)

#### Option B2: Split — `/api/retrieve` + `/api/compose`

- **Description**: Two functions. Browser calls `/api/retrieve` first (cacheable as it's pure over query+catalog version), then calls `/api/compose` with the retrieval result.
- **Pros**:
  - `/api/retrieve` is pure and HTTP-cacheable at the CDN with a `Cache-Control: public, s-maxage=86400` header keyed on query SHA + catalog version.
  - Easier to inspect what was retrieved (the user's browser sees it before the LLM step).
  - Easier to swap LLM providers — `/api/compose` is the only thing that talks to Anthropic.
- **Cons**:
  - **Two round-trips from the browser** — adds 100–300 ms RTT to the first-token target; pushes us into risk-of-missing the 2 s target.
  - Two rate-limit boundaries to manage — abuse on `/api/compose` is the expensive one but gating only it leaves `/api/retrieve` open to scraping.
  - Browser-side coordination logic (chain the two calls, handle partial failures).
  - Allowlist passing across the wire — adds a serialization step and a possible tampering surface (mitigated by signing or by recomputing at compose-time, but recomputing defeats the cache benefit).
- **Technical Fit**: Medium
- **Complexity**: Medium
- **Scalability**: High but with extra moving parts

#### Option B3: Hybrid — `/api/ask` public + internal `retrieve()` module

- **Description**: One public endpoint (`/api/ask`); internally, `retrieve()` is a pure async function bundled into the same Edge Function. Looks like B1 from outside, factored like B2 from inside.
- **Pros**:
  - All advantages of B1 for the user (one round-trip, one rate-limit).
  - All testability advantages of B2 internally — `retrieve()` is unit-testable in isolation (matches Phase 3's `retrieve.test.ts`).
  - Future-proof: if `/api/retrieve` ever becomes useful as a public endpoint (e.g., a "browse the index" page), it's a 5-line refactor.
- **Cons**:
  - Slightly more code organization discipline required (don't import retrieve from compose, keep them as separate modules).
- **Technical Fit**: Very High
- **Complexity**: Low
- **Scalability**: High

---

### Question C — Indexing pipeline shape

#### Option C1: Pure build-time precompute (everything rebuilt on every deploy)

- **Description**: `bun run build:index` walks `src/data/*.ts`, calls the embedding provider for **every** entity on every deploy, emits artifacts, ships in deploy bundle.
- **Pros**:
  - Simple — no cache state to manage.
  - Always reflects current catalog.
- **Cons**:
  - Embedding provider cost on every deploy (Voyage/Cohere/OpenAI all charge per token; at ~150 entities × ~500 tokens × monthly deploys, cost is real but small — <$1/month at OpenAI rates).
  - Slow build step (~30–60 s for 150 entities) — annoying for the curator who tweaks one entity.
  - Wastes provider quota.

#### Option C2: On-demand at first request

- **Description**: Index is built lazily on the first `/api/ask` request after a deploy.
- **Cons**:
  - **Eliminated**: Cold-start of an Edge Function with embedding provider calls would take 10+ seconds. Violates the 2 s first-token target catastrophically. Also re-builds on every isolate cold start — burns embedding quota.

#### Option C3: Hybrid — content-hash cache, recompute changed entities only

- **Description**: Indexer hashes each entity's text representation (entity-as-document render). If the hash matches a previously-indexed entity (cache file: `.embedding-cache/<sha>.json`), skip the embedding call. Graph rebuild is always cheap and deterministic — recompute fully every deploy.
- **Components**: `.embedding-cache/` (gitignored, restored from a Vercel build cache or from a committed `embeddings.lock.json` mapping `entityId@contentHash → vector`). The lockfile approach is preferred — embeddings are deterministic given content and provider+model, so committing them keeps the index reproducible from a clean clone.
- **Pros**:
  - Curator workflow: edit one entity → only that entity's embedding is regenerated → seconds instead of a minute.
  - Vercel build cache (`.vercel/cache/`) persists the cache across deploys naturally.
  - Zero waste on unchanged entities.
  - Reproducible: if `embeddings.lock.json` is committed, anyone (or any CI) can rebuild byte-identical artifacts without provider keys.
- **Cons**:
  - Slightly more code in the indexer (~30 lines for the hash check).
  - Lockfile in git grows ~6 KB per entity — at 150 entities, ~1 MB. Manageable.
  - Need a "force rebuild all" flag for the case where the embedding model is bumped.
- **Technical Fit**: Very High
- **Complexity**: Low/Medium
- **Scalability**: Very High

---

## Evaluation Matrix

### Storage stack (questions Vercel-compatible options only — A2, A4 eliminated above)

| Criteria | A1 Turso | A3 Supabase+pgvec | A5 Neon+pgvec | A6 In-bundle JSON |
|----------|----------|-------------------|---------------|-------------------|
| Trust posture | High (multi) | Medium (pgvec solo) | Medium (pgvec solo) | **Highest (none)** |
| Vercel Edge fit | High | High | High | **Highest (zero net I/O)** |
| Cold-start (first query) | 50–150 ms | 100–300 ms | 500–1000 ms (auto-suspend) | <5 ms |
| Operational surface | New vendor | New vendor | Vercel-native | None |
| Free tier headroom | Vast | Vast (paused after 7d idle) | Adequate | Infinite (just bundle) |
| Scales past 500 entities | Yes | Yes | Yes | **No (bundle cliff)** |
| Maintainability | High | High | High | **Highest** |
| Performance for N=150 | Excellent | Excellent | Good | **Best** |
| Implementation time | Medium | Medium | Medium | **Lowest** |
| Cost ceiling | Free tier covers v1 | Free tier covers v1 | Free tier covers v1 | $0 |

### Edge Function shape

| Criteria | B1 single | B2 split | B3 hybrid |
|----------|-----------|----------|-----------|
| Latency to first token | High | Low | High |
| Round-trips from browser | 1 | 2 | 1 |
| Cacheability of retrieval | Low | High | Medium (function-internal cache hits the retrieval part if response cache misses) |
| Testability of `retrieve()` | High (internal module) | Highest (HTTP boundary) | High |
| Operational simplicity | Highest | Medium | High |
| Future-proofing | Medium | High | High |

### Indexing pipeline

| Criteria | C1 always rebuild | C2 on-demand | C3 content-hash hybrid |
|----------|-------------------|--------------|------------------------|
| Curator dev loop | Slow | N/A (eliminated) | Fast |
| Provider cost | Higher | Catastrophic | Lowest |
| Reproducibility | Yes | No | Yes (with lockfile) |
| Complexity | Lowest | N/A | Low |
| Cold-start risk | None | Severe | None |

---

## Observability Architecture

The host project has no existing observability stack and is a single-page app with one new Edge Function. Full OpenTelemetry collector + Prometheus would be massive over-engineering for this scope. **Use lightweight structured logging only — defer OTel until a second service exists.** This is a deliberate, documented deviation from the generic "OpenTelemetry first" creative-architecture template.

### Logging

- **Library**: built-in `console.log` writing structured JSON to stdout. Vercel captures stdout into the Logs surface and provides Log Drains (HTTP / Datadog / Axiom) if forwarding becomes useful later.
- **Log line shape** (one JSON object per line — AC-LOG-1):
  ```json
  {
    "ts": "2026-04-28T14:23:45.123Z",
    "level": "info",
    "service": "atlas-ask",
    "version": "<git_sha>",
    "queryHash": "<sha256(normalize(q))>",
    "retrievalIds": ["fli", "miri", "open-philanthropy"],
    "citationCount": 4,
    "model": "anthropic/claude-haiku-4-5",
    "inputTokens": 1820,
    "outputTokens": 412,
    "cacheRead": 1500,
    "cacheCreated": 320,
    "cacheHit": false,
    "responseCacheHit": false,
    "latencyMs": 4120,
    "rateLimitRemaining": 28,
    "outcome": "answered" // | "refused" | "error" | "ratelimited" | "killed"
  }
  ```
- **Privacy**: NEVER log raw query text. SHA-256 + retrieval IDs only.
- **Configuration**:
  | Env var | Purpose | Default |
  |---------|---------|---------|
  | `LOG_LEVEL` | `debug`/`info`/`warn`/`error` | `info` |
  | `KILL_SWITCH_ENABLED` | Boolean — flips `/api/ask` to 503 if true | `false` |
  | `DAILY_COST_CAP_USD` | Numeric ceiling for daily Anthropic spend | `2.00` |

### Distributed tracing

- **Skipped for v1**. Single-service architecture, no upstream/downstream services to correlate. If/when the Indexer becomes a separate worker or a second Edge Function is added, revisit.
- **Trade-off**: future-tracing requires retrofitting `traceparent` header propagation. Cost of retrofit at this scale is small (~30 lines).

### Metrics

- **Skipped for v1**. Vercel's built-in Function metrics (invocations, p50/p95/p99 duration, error rate) cover the ops view. Custom metrics not needed until we have business-question metrics ("avg citations per answer", "no-answer rate").
- **Future**: when added, expose at `/api/_metrics` in Prometheus text format; track `atlas_ask_queries_total{outcome}`, `atlas_ask_citations_total`, `atlas_ask_token_cost_usd_total`.

---

## Decision

### Storage stack

**Chosen**: **Option A6 — Build-time JSON artifact, in-isolate vector search**, with a **planned graduation path to Option A1 (Turso)** if the catalog crosses ~500 entities or the deploy bundle exceeds 800 KB compressed.

#### Rationale

1. **Trust policy**: A6 is the only option that introduces zero new third-party data-layer dependencies. No multi/single-maintainer evaluation required, no extension to vet, no new vendor account. This is the cleanest fit for the project's strict open-source trust policy.
2. **Catalog scale**: At ~50–150 entities and a slow-growing curated catalog (per `productBrief.md` "Slow, curated additions only — bounded by the sourcing rule"), in-memory linear scan is dominant. A 1024-dim cosine similarity over 150 vectors is <1 ms in V8. Network round-trips to any hosted DB (50–500 ms) would be the bottleneck.
3. **NFR fit**:
   - Performance (first-token < 2 s): A6 is the lowest-latency option by 50–500 ms.
   - Privacy: the index never leaves the deploy bundle; no third party sees query patterns or retrieval IDs (except the LLM, which gets only the retrieved subset).
   - Cost: zero infra. No free-tier-pause surprises (Supabase) or quota questions (Turso).
   - Bundle size: 150 entities × 1024-dim float32 ≈ 600 KB raw, ~250 KB gzipped. Vercel Edge Function bundle limit is 1 MB compressed (Hobby) / 4 MB (Pro) — comfortable. The SPA bundle is unaffected: the JSON ships only with the Edge Function, not with the React app.
4. **Sourcing rule fit**: the URL allowlist is just an array of strings emitted alongside the graph. Trivially auditable; no SQL behind it.
5. **Deterministic + reproducible**: byte-identical artifact across deploys given identical input. Trivially testable in `buildIndex.test.ts`.
6. **Graduation path is clean**: when the catalog exceeds the ~500-entity / 800 KB threshold, the storage adapter (`src/server/store.ts`) abstracts vector-search and graph-traversal — swap the implementation to a Turso-backed adapter without touching `retrieve()` or `compose()`. This is the "scalability is the next person's problem, not v1's problem" trade-off, made explicit.

#### Trade-offs Accepted

- **Hard scaling cliff at ~500 entities** — when reached, requires a migration (estimated 1–2 days of work to swap to Turso, including testing). Tracked as a known future cost.
- **Each entity edit requires a redeploy** — already true of every other thing in this app (catalog is in git), so no new friction.
- **Cannot run ad-hoc SQL on the catalog** — already true; the catalog is `.ts` files. Use `node scripts/dump-csv.ts` if that need ever arises.

#### Trust-Policy Risk Acceptance

Not applicable for the chosen option (A6 introduces no third-party data dependencies). For the **fallback option** (A1 Turso), the trust-policy filter is cleared: ChiselStrike Inc. is multi-maintainer, US, VC-backed, and has institutional adoption (Vercel Marketplace integration, paying customer base). No risk acceptance needed.

If A1 is ever chosen instead and Bence wants to reconsider Option A3 or A5 (pgvector), the risk acceptance would need to articulate:
- **Why acceptable here**: pgvector is the de facto standard, used in production at AWS RDS, Supabase, Neon, Azure — institutional adoption far exceeds the trust filter's "single anonymous maintainer" prohibition.
- **Fallback path if maintenance lapses**: switch to `pgvecto.rs` (a separate Rust-based extension, multi-maintainer at TensorChord) or to libSQL native vectors.
- **Audit trail**: read pgvector's release history; pin to a specific commit or tagged release; subscribe to GitHub releases.

This risk-acceptance text is **not invoked** by the chosen decision. It's documented here so that if the fallback is taken later, the decision trail is preserved.

### Edge Function shape

**Chosen**: **Option B3 — Hybrid (one public `/api/ask` endpoint, internal `retrieve()` module)**.

#### Rationale

- Single browser round-trip → meets the 2 s first-token target with the most headroom.
- Internal `retrieve()` lives in `src/server/retrieve.ts` as a pure async function — directly testable per the planned `retrieve.test.ts` (Phase 3, AC-HAPPY-1/2/3 gold queries).
- `compose()` lives in `src/server/compose.ts` — separable from `retrieve()`, swappable LLM provider.
- The public boundary stays single — one rate-limit, one log-line schema, one cache, one allowlist enforcement point.
- If a future feature needs to expose retrieval directly (e.g., a "see what was retrieved" debug view), promoting `retrieve()` to a public `/api/retrieve` endpoint is a 10-line refactor.

#### Trade-offs Accepted

- The function does multiple concerns. Mitigated by clean internal module boundaries; tested by the Phase 3/4 split in the test plan.
- Retrieval is not separately CDN-cacheable. Mitigated by the response cache (Vercel KV, 24h TTL) which captures the entire query-to-answer path.

### Indexing pipeline shape

**Chosen**: **Option C3 — Hybrid content-hash cache, with `embeddings.lock.json` committed to git**.

#### Rationale

- Curator's edit-one-entity workflow stays sub-10-second (only one embedding regenerated).
- Reproducible from a clean clone: anyone (CI, a fresh contributor without API keys) can run `bun run build:index --offline` and produce a byte-identical artifact, because the lockfile holds the embeddings.
- Vercel build cache covers the on-deploy case naturally; the lockfile is the offline / first-clone fallback.
- Aligns with the project's "static data, fully reproducible" ethos — the lockfile is functionally analogous to `bun.lock`.

#### Trade-offs Accepted

- `embeddings.lock.json` adds ~1 MB to the git repo at 150 entities. Acceptable (the catalog itself is ~150 KB; this is in-budget).
- A model bump (e.g., embedding provider releases v3) requires a `--force-rebuild` flag and a one-time full rebuild + commit. Documented in the script's `--help`.

---

## Implementation Guidelines

1. **Storage adapter interface (`src/server/store.ts`)** — define `interface CatalogIndex { topK(queryEmbedding, k): RetrievalHit[]; expand(entityIds, hops): GraphContext; allowlistFor(entityIds): string[] }`. Implement once for A6 (in-memory JSON load); the same interface lets a future Turso impl plug in without touching `retrieve()`.
2. **Index artifact format** — single file `dist/index/index.json` with shape:
   ```ts
   {
     version: "1",
     catalogHash: "<sha256 of all src/data/*.ts files>",
     embeddingModel: "<provider>:<model>:<dim>",
     nodes: { [id]: { type, cluster?, sourceUrls: string[], textHash: string } },
     edges: Array<{ from: string, to: string, kind: "connects"|"affiliates"|"signed"|"funds"|"amplifies", sourceUrls?: string[] }>,
     vectors: { [id]: string /* base64 of Float32Array */ }
   }
   ```
3. **Bundle the index with the Edge Function only** — use `import index from "../dist/index/index.json" assert { type: "json" }` in the function handler; ESBuild inlines it. Do NOT add it to the SPA bundle (`vite.config.ts` already only bundles `src/`, so this is automatic — confirm in Phase 1).
4. **Module-scope load + warm cache** — decode the Float32Arrays once at module scope (runs on isolate cold start, not per request).
5. **Linear scan for k-NN** — explicit `for (const [id, vec] of vectors)` loop; cosine sim; partial top-K with a small heap (`Math.min(k, vectors.length)`). Don't pull in `hnswlib-node` or similar; in-memory linear is faster at this N.
6. **Vercel KV for rate-limit and response cache** — provision via Vercel Marketplace (no auth-policy concerns; KV is a Vercel-first integration). Keys: `ratelimit:ip:<ip>:<bucket>` (sliding window or token bucket — Algorithm-creative chooses); `respcache:<sha256(normalize(q))>:<catalogHash>` (24h TTL; catalogHash forces invalidation on deploy).
7. **Edge Function file layout**:
   ```
   api/ask.ts                  // Vercel Edge Function entry (default export Request handler)
   api/_health.ts              // GET — returns kill-switch state and basic counters
   src/server/retrieve.ts      // pure: query → { ids, allowlist, edges }
   src/server/compose.ts       // streams: retrieval → LLM → SSE chunks (with allowlist enforcement hook from Algorithm-creative)
   src/server/store.ts         // storage adapter interface + in-memory JSON impl
   src/server/rateLimit.ts     // Vercel KV-backed sliding window
   src/server/costGuard.ts     // daily counter + kill-switch check
   src/server/cache.ts         // response cache (Vercel KV)
   src/server/log.ts           // structured log helper
   scripts/build-index.ts      // CLI: walk src/data → emit dist/index/index.json
   ```
8. **`bun run build:index`** — runs locally and on Vercel build (chained into `vercel.json` `buildCommand` or `package.json` `vercel-build` script). Reads `embeddings.lock.json`, queries provider only for missing/stale hashes, writes lockfile back.
9. **Force-dark UI** — out of scope for this architecture doc; addressed in the UI/UX creative phase.

---

## Validation Checklist

- [x] Meets all system requirements (graph + vector + LLM with citations bound to catalog Sources)
- [x] Respects technical constraints (Vercel Edge runtime; no auth; Haiku via Requesty; no API keys in browser)
- [x] Addresses NFRs (privacy via SHA-256-only logging; cost via response cache + rate limit + kill-switch; performance via in-memory retrieval)
- [x] Technically feasible (all dependencies are first-party Vercel + a single LLM provider)
- [x] Risks identified and acceptable (see Risk Assessment below)
- [x] Complies with Guiding Principles in `systemPatterns.md` — with one **already-approved** stance-change exception ("static data, no inference at runtime") that this feature carries by design
- [x] Respects established patterns — graph data lives in `src/data/*.ts`; the Edge Function reads from the same files at build time (single source of truth preserved)
- [x] Observability architecture defined (structured JSON logging; OTel deferred — documented deviation)
- [x] Logging strategy: structured JSON to stdout; Vercel Log Drains available for forwarding
- [x] Trust policy honored (A6 introduces no new third-party data dependencies; A1 Turso is the multi-maintainer fallback)

## Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Catalog exceeds 500 entities → bundle cliff | Low (curator-paced growth) | Medium | Storage adapter abstracted; documented graduation path to Turso (A1); estimate 1–2 days migration work |
| Vercel Edge runtime adds a new constraint we don't see yet (e.g., 1 MB bundle limit reduced) | Low | High | Bundle-size CI check in Phase 1: `wc -c dist/index/index.json` < 800 KB; fail build if exceeded |
| Embedding provider price/policy change | Medium | Low | Lockfile means existing embeddings keep working until next intentional rebuild; provider swap is local to `embed.ts` adapter |
| Allowlist drift: an answer cites a URL that's not in the per-query allowlist | Medium (depends on Algorithm choice) | **CRITICAL — voids feature** | Algorithm-creative phase chooses the binding strategy; Phase 4 tests assert 100% allowlist compliance on 5 gold answers |
| Vercel KV is provisioned per-region; rate-limit could be evaded by hitting different regions | Low | Low | KV global replicas converge within seconds; rate is per-IP per-hour anyway, abuse window is small. Daily cost-cap is the real backstop. |
| OTel deferral leaves a future debugging gap | Low | Low | Structured JSON logs are queryable in Vercel Logs; if a real outage demands trace IDs later, retrofit is ~30 lines |
| Single-isolate JSON load: cold isolate adds 5–10 ms parse | High (every cold isolate) | Negligible | Below noise threshold of network RTT |
| Lockfile merge conflicts during multi-PR catalog updates | Low (solo maintainer) | Low | Lockfile is sorted by entity id; conflicts are line-local |

## Next Steps

1. **Phase 1 (Indexer + schema)** — implement `src/server/schema.ts`, `scripts/build-index.ts`, `src/data/integrity.test.ts`. Verify deterministic byte-identical output.
2. **Phase 2 (Embeddings)** — implement `src/server/embed.ts` (provider adapter), `src/server/textRender.ts`, lockfile read/write. Decision on provider waits on the Algorithm-creative output.
3. **Phase 3 (Storage adapter + retrieve)** — implement `src/server/store.ts` (in-memory JSON impl) + `src/server/retrieve.ts`. Write `retrieve.test.ts` against the three gold queries.
4. **Phase 4 (Edge Function + grounding)** — implement `api/ask.ts`, `src/server/compose.ts`, `src/server/cache.ts`. Citation-binding strategy from Algorithm-creative wires in here.
5. **Phase 6 (Cost guard)** — `rateLimit.ts`, `costGuard.ts`, `_health.ts`. Vercel KV provisioned via Marketplace.
6. **Phase 8 (Deploy)** — Vercel project link, env vars (Anthropic/Requesty key, embedding provider key, KV namespace auto-injected), `AboutPanel` paragraph, `techContext.md` + `systemPatterns.md` updates.

---

ARCHITECTURE CREATIVE COMPLETE
Document: memory-bank/creative/TASK-001-graphrag-architecture.md
Decision: Build-time JSON index in the Vercel Edge Function bundle (zero new infra) with a single hybrid `/api/ask` endpoint and content-hash-cached embeddings via committed lockfile. Graduation path to libSQL/Turso documented for the post-500-entity scaling cliff.
