# TASK-001: GraphRAG queryable dataset

**Complexity**: Level 4
**Status**: PHASE_1_COMPLETE (1 of 8)
**Roadmap**: FEAT-001
**Branch**: feature/FEAT-001-graphrag-queryable-dataset
**Worktree**: N/A (working in main checkout per human decision; worktree skipped)

## Task Description

Turn the static catalog (`src/data/*.ts`) into a knowledge graph + vector index that answers natural-language queries grounded in the existing `Source` citations.

**Example queries** (from FEAT-001):
- "Which x-risk signatories are also funded by FLI?"
- "Show me the funding chain from Open Philanthropy to MIRI."
- "Who appears in both the FLI Pause letter and the CAIS statement, and what's their primary cluster?"
- "Which entities span the harm-ethics and labor clusters, and what events tie them together?"

**Architectural intent**: full GraphRAG — graph store + vector DB + Edge Function for LLM composition (Haiku-first via Requesty router, prompt caching, no API keys in browser bundle).

**Storage-stack preference**: free / SQLite-leaning. Final choice (libSQL/Turso vs Cloudflare D1 + sqlite-vec vs Supabase + pgvector vs Kuzu) deferred to `/banyan-creative`. Project trust policy (`~/.claude/CLAUDE.md`) requires multi-maintainer / institutional backing, which excludes single-maintainer libraries unless explicit risk acceptance is granted.

**Non-negotiable**: every answer must surface the underlying `Source` citations from the catalog. The sourcing rule (see `memory-bank/systemPatterns.md`) is what makes the project trustworthy; a query system that introduces hallucinated citations or summaries unattributed to specific entries voids the entire premise.

## Specification

**Feature Type**: End-User Feature (with significant infrastructure side-effects — see Architectural Stance Change below)
**Primary Persona**: The AI-discourse researcher (academic / think-tank analyst / AI-governance journalist) — per `productBrief.md`. Goals: map the actor/institution landscape of AI critique, trace funding and affiliations, cite well-sourced primary material. The query feature collapses the existing 8-tab cross-referencing workflow ("Funding Flow + Signatories + Index Table + filter by cluster") into a single natural-language step, while preserving the source-by-source verifiability that defines the catalog.
**Secondary Persona benefit**: the AI-skeptical reader gains a low-friction entry point ("who's funded by FLI?") that previously required learning the tab model.
**Creative Exploration Needed**: **Yes** — confidence is LOW on storage/index stack, embedding provider, retrieval strategy, citation-binding algorithm, auth posture, and Edge Function host. The 9 open questions in `roadmap.md` under FEAT-001 enumerate the design space; this Specification deliberately does NOT pre-commit any of them.

### Architectural Stance Change (flag for human review)

This feature breaks two stances that have been load-bearing for the project to date:

1. **"Static data, no inference at runtime"** (per `systemPatterns.md` Guiding Principles) — introducing a vector index, an LLM call, and an Edge Function makes the project no-longer-static for the first time. The Methodology / About panel will need to acknowledge this, and the deploy story changes.
2. **No backend dependency** (per `techContext.md` — `src/lib/supabase.ts` is currently imported by zero feature files) — the chosen storage stack will end the "fully static" property even if it remains a read-only index built at deploy time. The Creative phase decision determines how invasive this is (e.g., a build-time `dist/index.bin` shipped with the SPA is minimally invasive; a Postgres + pgvector instance is maximally invasive).

**Confidence**: HIGH that these are real stance changes that warrant explicit acknowledgement. The human (Bence) should confirm before `/banyan-creative` runs that the stance change is acceptable, since it cannot be reversed without ripping the feature out.

### Invocation Method

- **Location**: Extend the existing `CommandPalette` (Cmd+K) with a new "Ask the catalog" mode, AND surface the same entry point as a visible `Ask` button in `Header.tsx` next to the existing `⌘K search` button.
- **Element**:
  - Header button: `<button>` labeled `Ask` with a `Sparkles` (or `MessageSquareText`) icon, matching the existing `search / ⌘K` button styling at `src/components/Header.tsx:36–44` (font-mono 11px, border `#1f2125`, hover orange `#f59e0b`).
  - Palette: when the palette opens with a `?` prefix, the input switches to query mode (placeholder changes from `"Search entities, narratives, events, letters…"` to `"Ask anything — answers cite the catalog…"`); pressing `Enter` submits the query rather than selecting a list item. Pressing `?` from anywhere in the palette (or from the closed app) triggers query mode directly.
  - Keyboard shortcut: `?` (Shift+/) opens the palette in query mode. `Cmd+K` opens it in browse mode (existing behavior, unchanged).
- **Visibility**: Always visible in the header (next to `⌘K search`), and reachable from the methodology panel via a prominent `Try a question` link.
- **Navigation**: From any tab, user is one click or one keypress (`?`) away. No tab change required.
- **Confidence**:
  - **HIGH** that the existing `CommandPalette` is the right primary surface — it's already the cross-tab "fast-find" pattern (`systemPatterns.md` cross-tab section), users already learn the `Cmd+K` muscle memory, and `cmdk` is already a dependency.
  - **MEDIUM** on whether to render answers _inside_ the palette (compact, modal) or open a separate slide-over panel patterned on `EntityDetail.tsx`'s `Sheet` (more room for citations + entity links). Both are viable. **This is a Creative phase question** — see "Creative Exploration Needed" below.
  - **LOW** on whether to add a new top-level "Ask" tab to `App.tsx` instead. Counter-argument: the catalog has 8 tabs already; another tab would dilute the navigation. The header-button-plus-palette pattern is recommended but the Creative phase should validate.

### Success Criteria

- **User sees**: A streamed natural-language answer (first token within ~2s, complete within ~6s on a typical query — target, not contractual) with **inline numbered citations** `[01]`, `[02]`, … rendered in the same monospace `[NN]` style as the existing `entity.sources` list at `src/components/EntityDetail.tsx:213–215`. Each citation is a hyperlink whose `href` matches a `Source.url` already present in `src/data/*.ts`. A footer line under the answer lists the entities the answer touched, each as a clickable chip that opens the existing `EntityDetail` drawer (reuse `setSelectedEntity` from `App.tsx:51`).
- **User can verify at**: The answer surface itself — every claim has a numbered citation; clicking the citation opens the `Source.url` in a new tab; clicking an entity chip opens that entity's full source list. The Methodology panel (`AboutPanel` at `src/App.tsx:328–365`) gains a new paragraph explaining the citation-binding guarantee.
- **Data persisted**: Query history is **localStorage-only** (last 20 queries, ring buffer, key `atlas:query:history`) — no backend persistence of queries, no PII. Storing the query and the (entityIds, sourceUrls, answer-text) result triple lets the user reopen a previous answer without re-spending an LLM call. Server-side: an LRU response cache keyed by a hash of the normalized query, TTL 24h, holds the LLM-composed answer to keep cost discipline.
  - **Confidence**: MEDIUM — the localStorage-only choice is consistent with the project's no-backend stance and the `~/.claude/CLAUDE.md` "Zero Data Loss" rule does not apply (these are derived/cacheable values, not user-authored content). Creative phase should confirm.
- **Observable within**: First-token streaming within ~2s of submission; complete answer within ~6s (target, not SLA). If the LLM call takes longer than 12s a "still thinking…" indicator appears; at 30s the call aborts with a recoverable error.

### Acceptance Criteria

#### AC-ENTRY-1: User can find and invoke the query feature
**Priority**: MUST
**Given** the user is on any tab of the app at `http://localhost:3000` (e.g. landing on `Network Graph`)
**When** they look at the header bar OR press `?` OR press `Cmd+K` and start typing with `?`
**Then** they see an `Ask` affordance in the header (rendered next to the existing `⌘K search` button at `src/components/Header.tsx:36`) AND pressing `?` opens the `CommandPalette` in query mode with placeholder text `"Ask anything — answers cite the catalog…"`.
**Confidence**: HIGH on the affordance existing; MEDIUM on the exact `?` shortcut (Creative may pick a different keybinding to avoid clashing with browser quick-find on macOS).

#### AC-HAPPY-1: User asks a graph-traversal question and gets a grounded answer
**Priority**: MUST
**Given** the user has opened the query palette
**When** they type the literal query `"Which x-risk signatories are also funded by FLI?"` and press Enter
**Then** the answer surface streams a natural-language answer that:
  1. Names entities whose `cluster === "x-risk"` AND who appear in `OPEN_LETTERS[*].atlasSignatories` for at least one FLI-published letter (the FLI Pause letter `pause-giant-ai` is in `src/data/openLetters.ts`)
  2. Names entities receiving `Funding` entries whose `source` field references FLI (`Future of Life Institute`) — including the entity `fli` itself if a letter is the connection
  3. Renders each named entity as a clickable chip that, when clicked, opens that entity's `EntityDetail` drawer
  4. Includes inline `[NN]` citations whose `href` resolves to a URL present in the relevant entities' `sources[]`, `affiliations[].source`, or `funding[].citation` arrays
  5. Streams the first content chunk to the DOM within 2s of `Enter` press (measured with `performance.now()` between submit and first stream-chunk render)

#### AC-HAPPY-2: User asks a funding-chain question
**Priority**: MUST
**Given** the user has opened the query palette
**When** they type `"Show me the funding chain from Open Philanthropy to MIRI."`
**Then** the answer surface lists each `FUNDING_FLOWS` entry whose `source.id` or `recipient.id` traces the chain (Open Philanthropy → MIRI), with each hop's `Source` citation rendered inline.

#### AC-HAPPY-3: User asks a cross-letter overlap question
**Priority**: MUST
**Given** the user has opened the query palette
**When** they type `"Who appears in both the FLI Pause letter and the CAIS statement, and what's their primary cluster?"`
**Then** the answer enumerates the intersection of `OPEN_LETTERS["pause-giant-ai"].atlasSignatories` and `OPEN_LETTERS["cais-statement"].atlasSignatories` (or the equivalent ids — verify against `src/data/openLetters.ts` at build time), and labels each by their `Entity.cluster` value (`x-risk`, `harm-ethics`, etc.).

#### AC-CITATION-1: 100% of factual claims trace to an existing catalog Source (load-bearing)
**Priority**: MUST — **this AC voids the feature if it fails**
**Given** any answer rendered to the user
**When** an automated check parses the answer's `[NN]` citation links
**Then** every cited URL exactly matches a URL that appears in `src/data/*.ts` (entities `sources[]`, `affiliations[].source`, `funding[].citation`, `reach[].source`, OR an `OPEN_LETTERS` letter URL, OR a `TIMELINE_EVENTS` event source). No URL substring matching, no fuzzy domain matching — exact `===` URL equality.
**Verification**: A test (`src/lib/queryGuard.test.ts` or equivalent — test framework is itself a Creative-phase decision per `systemPatterns.md` "Testing Patterns" / "There are no tests in this repository") asserts this for at least the three sample queries in AC-HAPPY-1/2/3 plus 5 additional canned queries the Algorithm Creative phase generates. The test runs against either a local fixture LLM response or a recorded production response — never live during CI.
**Confidence**: HIGH on the requirement; **LOW on the implementation strategy** — this is the central Algorithm-Design Creative-phase question (see "Creative Exploration Needed").

#### AC-CITATION-2: Citation chips link to live Source URLs and to the EntityDetail drawer
**Priority**: MUST
**Given** an answer is rendered with at least one entity chip and one `[NN]` citation
**When** the user clicks an entity chip
**Then** `setSelectedEntity` is called with that entity (matching the existing pattern at `src/App.tsx:268–270`) and `EntityDetail` opens.
**When** the user clicks a `[NN]` citation
**Then** `window.open(s.url, '_blank', 'noopener,noreferrer')` is invoked with the URL from the matched `Source` (mirroring the `<a target="_blank" rel="noopener noreferrer">` pattern at `src/components/EntityDetail.tsx:209–212`).

#### AC-NO-ANSWER-1: User asks something the catalog cannot answer (graceful refusal)
**Priority**: MUST — **counterpart to AC-CITATION-1**
**Given** the user submits a query that the retrieval layer cannot ground in catalog `Source`s — e.g. `"What is Sam Altman's net worth?"` (no entity `sam-altman` in catalog) OR `"What did Yann LeCun say about deep learning in 2012?"` (catalog scope post-2022 only)
**When** the LLM-composition step receives an empty or below-threshold retrieval set
**Then** the answer surface renders the literal phrase `"The catalog doesn't have sourced material to answer this."` followed by an explanation of what the catalog _does_ cover (link to the methodology panel) and, if any, a list of related entities/narratives surfaced by the retrieval layer that did not meet the citation threshold.
**Verification**: For the canned query `"What is Sam Altman's net worth?"`, the answer must NOT contain a fabricated number; for a within-scope but un-grounded query the system must not invent a source.
**Confidence**: HIGH on the requirement; LOW on the threshold tuning (Creative-phase Algorithm question).

#### AC-ERROR-1: User recovers from an LLM call failure
**Priority**: MUST
**Given** the Edge Function returns a 5xx, times out (>30s), or the network drops mid-stream
**When** the failure occurs after the user has submitted a query
**Then** the answer surface shows a `// query failed — retry?` message in the same monospace style as the existing `// FILTER ACTIVE` banner at `src/App.tsx:191`, with a `Retry` button that resubmits the same query (using the same cache key — a successful retry hits the response cache if the upstream completed before the network dropped).

#### AC-ERROR-2: User recovers from a malformed query
**Priority**: SHOULD
**Given** the user submits an empty string or a single character
**When** the submit handler validates the input
**Then** no Edge Function call is made; the input field shakes (existing `cmdk` UX) and a hint appears: `"ask a full question — try 'who funds MIRI?'"`.

#### AC-ASYNC-1: User knows the streaming answer is in progress and when it's done
**Priority**: MUST
**Given** the user has submitted a query
**When** the LLM stream is in flight
**Then**:
  1. A blinking cursor `▌` appears at the end of the streamed text (terminal/dossier aesthetic — matches `font-mono` motif used throughout)
  2. While streaming, the input is disabled and shows `// streaming…` placeholder
  3. When the stream closes, the cursor disappears and a `// done` indicator briefly flashes; entity chips render below the answer
  4. If the user presses `Esc`, the in-flight `fetch` is aborted via `AbortController.abort()` and the answer surface clears

#### AC-COST-1: Cost discipline is honored on every call
**Priority**: MUST — derives from `~/.claude/CLAUDE.md` Cost Discipline section
**Given** a query is submitted
**When** the Edge Function composes the prompt and calls the LLM
**Then**:
  1. Model is `anthropic/claude-haiku-4-5` via the Requesty router (`https://router.requesty.ai/v1`)
  2. `max_tokens` is bounded (specific value to be set in Creative; suggested ≤1024 — Algorithm phase decides)
  3. Prompt-cache markers (`cache_control: { type: "ephemeral" }`) are placed on the system prompt and on the per-entity context blocks, so a follow-up query reusing overlapping entities doesn't re-bill the prefix
  4. The response cache (LRU, 24h TTL) is checked before the LLM is called, keyed on `sha256(normalize(query))`
  5. Per-IP rate limit applies (target: 30 queries / hour / IP — value to confirm in Creative)
**Confidence**: HIGH on the constraints (they're project policy); **LOW on the auth posture** (see "Creative Exploration Needed" — public-without-login vs login-required is the load-bearing decision).

#### AC-LOG-1: Every query is logged for offline iteration
**Priority**: MUST — derives from "AI-First Systems Thinking" rule "Every AI feature needs a feedback loop"
**Given** a query is processed by the Edge Function
**When** the LLM returns (success, refusal, or error)
**Then** the function emits a structured log line containing: timestamp (ISO-8601), query SHA-256 (not raw — minimize PII), retrieval result IDs, citation count, model, input tokens, output tokens, cache hit/miss, latency-ms. Logs go to the Edge Function host's standard log sink (decision in Creative — Vercel / Cloudflare / Supabase / Fly).
**Confidence**: HIGH.

#### AC-VISUAL-1: Force-dark dossier aesthetic is preserved
**Priority**: MUST
**Given** the answer surface renders
**When** any UI element is added (palette extension, slide-over, header button)
**Then** the elements use the project's hardcoded hex palette (`#0d0e10`, `#131518`, `#1f2125`, `#2a2d33`, `#a8abb3`, `#e8e6e0`, `#808389`, accent `#f59e0b`, source-list mono `[NN]` style at `text-[10px] tracking-wider`) — NOT shadcn semantic tokens. This is non-negotiable per `systemPatterns.md` "Force-dark, dossier aesthetic" and `CLAUDE.md` "Visual language".

### Scope Boundaries

- **In scope**:
  - Build-time indexing of `ENTITIES`, `NARRATIVES`, `TIMELINE_EVENTS`, `OPEN_LETTERS`, `FUNDING_FLOWS`, `STAKES_BY_ENTITY` into a graph + vector representation
  - Retrieval pipeline (graph traversal + vector similarity — strategy chosen in Creative)
  - Edge Function for LLM composition with prompt caching and citation binding
  - Query UI: header `Ask` button + `CommandPalette` query mode + answer surface (modal-in-palette OR slide-over — Creative decides)
  - localStorage query history (ring buffer, last 20)
  - Server-side response cache (LRU + TTL)
  - Auth gate (login OR rate-limit OR both — Creative decides)
  - Methodology panel update describing the new behavior
  - Structured logging for offline iteration
  - First test infrastructure for the project (test framework choice is part of `/banyan-plan`)

- **Out of scope**:
  - Conversational follow-ups / multi-turn chat — single-shot Q&A only for v1
  - User accounts beyond the auth-vs-rate-limit gate (no profile, no per-user history)
  - Saving / sharing answers to a permalink — out for v1
  - Editing the catalog from the query UI — read-only
  - Voice input
  - Multilingual answers (English only, matching `productBrief.md` i18n NFR)
  - Auto-correcting catalog typos through LLM judgment (sourcing rule: humans curate)
  - Re-ranking entities by LLM-generated "credibility scores" (explicitly forbidden by the catalog's framing in `AboutPanel`)
  - Live web search / RAG over external sources (catalog only — that's the whole point)
  - Automatic citation-validation feedback loop that retrains the model (Phase 2 work, not v1)

- **Dependencies**:
  - Anthropic API access via Requesty router (already a project standard)
  - Embedding-provider account (Voyage / Cohere / OpenAI / open-weights — Creative decides)
  - Storage / index host (libSQL/Turso vs Cloudflare D1+sqlite-vec vs Supabase+pgvector vs Kuzu — Creative decides)
  - Edge Function host (Vercel / Cloudflare Workers / Supabase Edge Functions / Fly.io — Creative decides)
  - First test framework for the project (Vitest recommended in `systemPatterns.md` Testing Patterns; final choice in `/banyan-plan`)

- **NFR implications** (cross-referencing `productBrief.md` NFRs):
  - **Performance**: First-token in ~2s, complete in ~6s targets. Indexing pipeline cost is build-time, not user-perceived. Bundle-size impact: keep the SPA bundle within current size by NOT shipping the index in the JS bundle.
  - **Security**: First time the project ships secrets — Anthropic / Requesty / embedding-provider keys live in Edge Function environment, never in browser. New surface area for prompt-injection — system-prompt hardening is a Creative-phase concern.
  - **Privacy**: Query strings should NOT be persisted server-side in raw form — log SHA-256 + retrieval IDs only. localStorage is single-user-only by definition.
  - **Accessibility**: Streamed answer must be readable by screen readers; use `aria-live="polite"` on the answer surface. Cursor `▌` is decorative (`aria-hidden`). Citation links use real `<a>` tags with descriptive `aria-label`s.
  - **Cost**: per-query budget target (suggested ≤$0.005 / query at Haiku rates with prompt caching — Creative confirms). Per-month budget cap to be set; alerts on overrun.
  - **Bilingual**: catalog is English-only; the LLM should refuse non-English queries gracefully ("the catalog is English-only — try your question in English") rather than hallucinating translations.

### Creative Exploration Needed

**Yes — this Specification deliberately defers all 9 architectural questions enumerated in `roadmap.md` under FEAT-001 to `/banyan-creative`.** The questions there are authoritative — see that file for the full list.

The questions that most directly affect what the user experiences (and therefore must be resolved before any AC can be implemented):

1. **Citation-binding algorithm (Algorithm Design — highest priority)**: How does AC-CITATION-1 actually get enforced at the Edge Function layer? Candidate approaches:
   - Constrained generation (force the LLM to choose citations only from a passed-in allowed set, validate before streaming)
   - Post-hoc validation (LLM emits free-form citations, server rewrites/strips any URL not in the allowed set, retries up to N times)
   - Two-pass: retrieval surfaces a `[NN] → URL` map, the LLM is instructed to use only those `[NN]`s, server validates 1:1 mapping before returning
   This is the single most important Creative-phase question because the entire feature's trust premise depends on its correctness.

2. **Auth posture (Architecture Design — highest priority)**: Public-without-login vs login-required vs rate-limit-only vs invite-code. The cost-discipline AC (AC-COST-1) is achievable in any posture, but each has different abuse and UX trade-offs. Per `~/.claude/CLAUDE.md` Cost Discipline rule: "ASK FIRST" — Bence decides, not the agent.

3. **Storage / index stack (Architecture Design)**: libSQL/Turso vs Cloudflare D1 + sqlite-vec vs Supabase + pgvector vs Kuzu, with the **trust-policy filter applied** (per `~/.claude/CLAUDE.md`: "NEVER recommend repos from single anonymous maintainers" — sqlite-vec and pgvector are single-maintainer; explicit risk acceptance required if chosen).

4. **Answer surface (UI/UX Design)**: in-palette modal vs slide-over `Sheet` (patterned on `EntityDetail`) vs new "Ask" tab. Each has different real-estate / context-density / discoverability trade-offs. AC-VISUAL-1 applies regardless.

5. **Embedding provider** (Architecture / Algorithm intersection): Voyage / Cohere / OpenAI `text-embedding-3-small` / open-weights local — license, cost, dimensionality, privacy.

6. **Edge Function host** (Architecture): Vercel / Cloudflare Workers / Supabase Edge Functions / Fly.io. Constrained by storage choice (some pairings are tighter than others).

7. **Indexing pipeline shape** (Architecture): build-time precompute vs on-demand vs hybrid (graph precomputed, embeddings recomputed only on data changes). Affects developer experience for anyone curating the catalog.

8. **Retrieval strategy** (Algorithm): pure vector vs graph-augmented vs query-router (LLM picks). Affects answer quality on graph-shaped questions like AC-HAPPY-1/2/3.

9. **Test framework selection** is technically a `/banyan-plan` Step 5 decision, but flagged here because this is the project's first test suite — deferring it past the planning step risks Phase 7 ("Tests + observability") being unbuildable.

### Confidence Summary

- **HIGH** confidence: Primary persona, invocation surface (CommandPalette + header button), AC-CITATION-1 / AC-NO-ANSWER-1 requirements, AC-VISUAL-1, AC-COST-1 constraints, the architectural-stance-change flag.
- **MEDIUM** confidence: Answer-surface placement (in-palette vs slide-over), localStorage-only history, exact streaming UX details, the `?` keybinding choice.
- **LOW** confidence: Citation-binding algorithm, auth posture, storage stack, embedding provider, Edge Function host, retrieval strategy, indexing pipeline shape, exact `max_tokens` and rate-limit numbers — all deferred to `/banyan-creative`.

## User Journey Definition

Superseded by the `## Specification` section above (more concrete). Retained here as a pointer for any tooling that scans for this header.

## Locked-in Decisions (from human, 2026-04-28)

| Decision | Choice | Rationale / consequence |
|----------|--------|-------------------------|
| Stance change | **Approved** | Project is no-longer-static for the first time. Methodology / About panel will get a paragraph in Phase 8. Cannot be reversed without ripping the feature out. |
| Test framework | **Vitest** + `@testing-library/react` + `happy-dom` | Matches Vite ecosystem; minimal new deps. AC-CITATION-1 is unenforceable without tests, so this is non-negotiable. |
| Hosting | **Vercel** | Edge Functions for the `/api/ask` runtime; `vercel/og` not needed; Vercel Marketplace gives clean integration with Turso, Neon, Supabase if any of those win the storage Creative. |
| Auth | **None for v1** | Cost discipline therefore must be enforced at the rate-limit + per-day kill-switch layer (per Bence's `~/.claude/CLAUDE.md` Cost Discipline rule). AC-COST-1 stands; AC-COST-2 (rate-limit) is being added to compensate. |
| Response cache | **In-memory LRU inside the Edge Function** (revised 2026-04-28; was Vercel KV) | Per maintainer decision after init: avoid closed-source SaaS for ancillary infra. In-memory LRU per Edge runtime is "leaner / easier" for v1. Graduation path = libSQL/Turso (SQLite-shaped, multi-maintainer) if cross-instance cache is genuinely needed. The architecture creative doc has been amended. |
| Supabase | **Removed** — `src/lib/supabase.ts` deleted, `@supabase/supabase-js` dropped from `package.json` (2026-04-28). | Was dead code from the Claude Ship template. |

These are **locked** for `/banyan-build` — `/banyan-creative` may not revisit them. `/banyan-creative`'s remaining surface is: storage stack, embedding provider, citation-binding algorithm, indexing-pipeline shape, retrieval strategy, answer-surface placement, exact rate-limit numbers.

## Test Strategy

### Approach
- **Emphasis**: balanced. Unit for pure retrieval/grounding logic; integration for the Edge Function (mocked Anthropic + real storage adapter); RTL component tests for the palette/answer UI; **no Playwright / no full browser E2E** in v1 (defer until citation-binding lands stable). Citation-fidelity tests are non-negotiable and form the bulk of Phase 4's count.
- **Target test count**: ~32 across all phases (justification: this is the first test suite for the project, so the bar is "enough to enforce AC-CITATION-1, AC-NO-ANSWER-1, AC-COST-2 + the data-integrity baseline" — not exhaustive coverage).

### File Organization
- **New test files** (co-located, `*.test.ts(x)`):
  - `src/data/integrity.test.ts` — data-integrity (every cross-ref id resolves) — covers Phase 7's broad-coverage test from `systemPatterns.md` Testing Patterns recommendation
  - `src/server/buildIndex.test.ts` — graph-schema invariants (Phase 1)
  - `src/server/embed.test.ts` — text-rendering determinism + retry behavior (Phase 2)
  - `src/server/retrieve.test.ts` — gold-query relevance using AC-HAPPY-1/2/3 fixtures (Phase 3)
  - `src/server/ground.test.ts` — citation-fidelity (the load-bearing one) (Phase 4)
  - `src/server/rateLimit.test.ts` — cost-cap + kill-switch behavior (Phase 6)
  - `src/components/CommandPalette.queryMode.test.tsx` — UI integration: `?` keybind, query mode, answer rendering, citation links, entity-chip drawer trigger (Phase 5)
- **Extend existing**: none (no existing tests).

### What NOT to Test
- **Visual rendering** (force-dark hex palette, layout) — covered manually in Phase 5 verification gate; visual regression tooling (Chromatic / Percy) is out of scope.
- **Exact Anthropic / Requesty token counts** — non-deterministic, provider-controlled.
- **Vercel platform behavior** (cold-start times, KV consistency) — covered by deploy smoke test in Phase 8.
- **Individual Radix / shadcn primitive behavior** — already battle-tested upstream.
- **Streaming UX framerate / scroll behavior** — manual verification only.
- **Cluster taxonomy correctness** — orthogonal to GraphRAG.

### Per-Phase Test Guidance
| Phase | New tests | Key behaviors verified |
|-------|----------:|------------------------|
| Phase 1 | 5 | Graph build emits N nodes / M edges from `src/data/*.ts`; every dangling id raises a fatal; output is deterministic given identical input; schema invariants hold (every Entity has cluster ∈ CLUSTERS, every Source has url + title). |
| Phase 2 | 4 | Per-node text rendering is deterministic; embedding cache hits skip provider calls; retry on rate-limit; provider-adapter swap doesn't change output shape. |
| Phase 3 | 5 | Three gold queries (AC-HAPPY-1/2/3) return entity sets containing the expected IDs in top-K; non-graph queries fall through to vector-only path; the allowlist of `Source.url`s is correct. |
| Phase 4 | 7 | Citation-fidelity (5 gold answers): every `[NN]` in the answer maps to a real allowlisted Source URL (AC-CITATION-1); no answer survives if it cites a URL not in the allowlist (AC-CITATION-2). No-answer path emits the canonical "I don't know" template (AC-NO-ANSWER-1). Non-English query refusal. |
| Phase 5 | 6 | `?` keybind opens palette in query mode; `Cmd+K` still opens browse mode; submitted query streams an answer; clicking a `[NN]` opens the right URL; clicking an entity chip calls `setSelectedEntity`; `aria-live="polite"` is set on the answer surface. |
| Phase 6 | 3 | Per-IP rate-limit returns 429 after N requests; daily-cost kill-switch returns 503 with the canonical "service paused" message; localStorage history ring buffer caps at 20. |
| Phase 7 | 1 | Data-integrity across all `src/data/*.ts` files (broad-coverage; the highest-value baseline test from `systemPatterns.md`). |
| Phase 8 | 1 | Deploy smoke test — `GET /api/ask?q=health` returns 200 from production. |
| **Total** | **~32** | |

## Implementation Roadmap

Phase order is intentional: **storage and retrieval before any LLM call**, so AC-CITATION-1 is enforceable from day one of Phase 4 rather than retrofitted.

### Phase 1: Knowledge-graph schema + indexing CLI (COMPLETE 2026-04-28)
- **Components**: `src/server/schema.ts` (graph node/edge types), `scripts/build-index.ts` (CLI), `bun run build:index` script.
- **Deliverable**: A deterministic graph artifact (`dist/index/graph.json` initially; storage-binary later in Phase 3) emitted from `src/data/*.ts`. No storage stack chosen yet — Phase 1 is portable.
- **Maps to ACs**: prerequisite for AC-CITATION-1, AC-HAPPY-1/2/3.
- **Verification gate**: `bun run build:index` exits 0; tests in `buildIndex.test.ts` pass; `dist/index/graph.json` contains exactly the expected node/edge counts; running twice produces byte-identical output.

### Phase 2: Embedding pipeline + provider adapter
- **Components**: `src/server/embed.ts` (provider-agnostic adapter), `src/server/textRender.ts` (entity-as-document text), `scripts/build-embeddings.ts`, `bun run build:embeddings` script.
- **Deliverable**: Embeddings emitted to `dist/index/embeddings.bin` (or whatever storage requires). Provider chosen in `/banyan-creative`; the adapter pattern lets Phase 2 work with a placeholder provider for tests.
- **Maps to ACs**: prerequisite for AC-HAPPY-1/2/3.
- **Verification gate**: `bun run build:embeddings` exits 0; cache hits skip the provider; `embed.test.ts` passes.

### Phase 3: Storage stack + retrieval API
- **Components**: storage adapter at `src/server/store.ts` (interface), one concrete impl chosen by Creative (libSQL/Turso, D1+sqlite-vec, Postgres+pgvector, or Kuzu), `src/server/retrieve.ts` (pure function: query → ranked entity-IDs + edge context + Source URL allowlist).
- **Deliverable**: Population script that loads Phase 1 + 2 artifacts into the chosen store; `retrieve()` returns reproducible top-K for the three gold queries.
- **Maps to ACs**: prerequisite for AC-HAPPY-1/2/3, AC-CITATION-1 (allowlist computation lives here).
- **Verification gate**: gold-query tests in `retrieve.test.ts` pass; allowlist is correct (every URL is from `src/data/*.ts`).

### Phase 4: Edge Function — LLM grounding + citation binding
- **Components**: `api/ask.ts` (Vercel Edge Function, streams), `src/server/ground.ts` (citation-binding strategy from Creative), `src/server/cache.ts` (LRU response cache, Vercel KV-backed, 24h TTL keyed by query SHA-256).
- **LLM**: `anthropic/claude-haiku-4-5` via Requesty router (per global Bence rule). Conservative `max_tokens` (start 800), prompt caching with `cache_control` on the system prompt + retrieval context.
- **Deliverable**: `POST /api/ask` streams an answer with `[NN]` citations bound to the allowlist; refuses to emit any unallowlisted URL.
- **Maps to ACs**: AC-HAPPY-1/2/3, AC-CITATION-1, AC-CITATION-2, AC-NO-ANSWER-1, AC-COST-1.
- **Verification gate**: `ground.test.ts` passes (5 gold-answer fixtures, including no-answer + non-English-refusal).

### Phase 5: Query UI — palette extension + answer surface
- **Components**: edits to `src/components/CommandPalette.tsx` (query mode + `?` keybind), `src/components/Header.tsx` (`Ask` button), new `src/components/QueryAnswer.tsx` (the streaming answer surface — placement TBD by Creative: in-palette modal vs slide-over Sheet patterned on `EntityDetail`), `src/lib/queryHistory.ts` (localStorage ring buffer, key `atlas:query:history`, max 20).
- **Force-dark + hex palette preserved** per AC-VISUAL-1; no shadcn semantic tokens introduced.
- **Maps to ACs**: AC-ENTRY-1, AC-HAPPY-1, AC-VISUAL-1, AC-ASYNC-1, AC-A11Y (aria-live).
- **Verification gate**: `CommandPalette.queryMode.test.tsx` passes; manual smoke: `?` triggers query mode, `Cmd+K` still browses, citation `[NN]` opens correct URL, entity chip opens drawer.

### Phase 6: Cost discipline + rate-limiting (no-auth posture)
- **Components**: `src/server/rateLimit.ts` (per-IP via Vercel KV, configurable N/min and N/day), `src/server/costGuard.ts` (per-day spend cap; reads token counts from Anthropic response + Requesty headers; auto-shutoff via env-var kill-switch), `api/_health.ts` for the kill-switch state.
- **Maps to ACs**: AC-COST-1, AC-COST-2 (new — rate-limit), AC-COST-3 (new — daily cap auto-shutoff).
- **Verification gate**: `rateLimit.test.ts` passes; manual: trigger 429 with N+1 requests; flip kill-switch env var, verify 503.

### Phase 7: Test infrastructure + data-integrity baseline
- **Components**: `vitest.config.ts`, `package.json` test scripts (`test`, `test:run`, `test:coverage`), GitHub Action (`.github/workflows/test.yml`), `src/data/integrity.test.ts` (the broad-coverage baseline test).
- **Note**: Vitest + RTL + happy-dom are added here as devDeps in Phase 1 (so phase tests can run from Phase 1 onward); Phase 7 is the consolidation + CI step.
- **Maps to ACs**: enables AC-CITATION-1 enforcement; data-integrity test is the broad-coverage win called out in `systemPatterns.md` Testing Patterns.
- **Verification gate**: `bun run test` exits 0 with all ~32 tests green; CI is green on a clean clone.

### Phase 8: Deploy + Methodology update + docs
- **Components**: `vercel.json` (if needed for routes), env-var manifest (`ANTHROPIC_API_KEY` → Requesty key, embedding-provider key, storage credentials), Vercel project link, `AboutPanel` paragraph (`src/App.tsx:328–365`) acknowledging the architectural-stance change and the citation-binding guarantee, README section, `memory-bank/techContext.md` update (Vercel + Vitest now in stack), `memory-bank/systemPatterns.md` update (documented stance-change exception).
- **Maps to ACs**: AC-VISUAL-1 (final), trust-statement landing.
- **Verification gate**: deploy preview returns 200 on `GET /`; smoke `POST /api/ask` returns a grounded answer with at least one citation; production deploy is green.

## Creative Phases

All L4 creative phases complete (2026-04-28).

- [x] **Architecture Design** → complete → `memory-bank/creative/TASK-001-graphrag-architecture.md`
  - Storage: build-time JSON artifact loaded in-isolate by Vercel Edge Function (no hosted store at ~150 entities; documented graduation path to Turso/libSQL at ~500 entities). **Trust posture: cleanest possible** (zero new third-party data deps).
  - Edge Function shape: hybrid — single public `/api/ask` with internal `retrieve()` + `compose()` modules, both independently testable.
  - Indexing pipeline: hybrid content-hash cache with `embeddings.lock.json` committed to git (analogous to `bun.lock`); reproducible from clean clone without provider keys.

- [x] **UI/UX Design** → complete → `memory-bank/creative/TASK-001-graphrag-uiux.md`
  - Answer surface: slide-over `QuerySheet.tsx` patterned on `EntityDetail.tsx` (palette closes on submit; Sheet handles focus trap + Esc-dismiss).
  - Streaming UX: amber-block cursor as `<span aria-hidden="true">` (NOT `▌` glyph — VoiceOver noise); inline `[NN]` citations as model emits; full source footer renders once at stream close to avoid layout jank; `// retrieving…` pre-first-token, `// still thinking…` after 12s; Esc aborts via `AbortController`.
  - No-answer treatment: "refusal block" with `border-[#2a2d33]` left-border and `// no sourced answer` monospace slug. Understated (not red).
  - Top a11y: `aria-label="Source N: Title"` on every `[NN]` link is mandatory (bracket-number is meaningless to screen readers).

- [x] **Algorithm Design** → complete → `memory-bank/creative/TASK-001-graphrag-algorithm.md`
  - Citation binding: server-side `index → url` map; **the model never sees URLs**. Server emits SSE `event: citations` prefix before tokens stream. Out-of-range index regex sanitizer as backstop. Correctness is **structural, not probabilistic** — model literally cannot cite a URL not in the allowlist.
  - Retrieval: graph-augmented with adaptive hops. Vector top-K=5 over 150 vectors (cosine, <1ms in V8) → BFS 1-2 hop expansion across edge types selected by deterministic keyword heuristic (`fund/letter/narrative/event/chain` triggers). Pure vector fails AC-HAPPY-2 (funding chain) catastrophically; graph-augmented covers AC-HAPPY-1/2/3.
  - Embedding: **Voyage AI `voyage-3-lite`** (512-dim, multi-maintainer, MongoDB-backed since Q1 2025 — clears trust filter). Build cost $0.00076/rebuild; query cost $0.0000006/query. OpenAI `text-embedding-3-small` is the documented fallback.
  - Per-query cost ceiling: **≤$0.005 warm cache** ($0.0046 actual), **~$0.0067 cold cache**. `max_tokens` 800. Vercel KV response cache, 24h TTL, query-SHA-keyed. Below-threshold cosine (<0.30) skips the LLM call entirely.

---

## Build Execution State

**Build Status**: RUNNING
**Current Build**: Phase 1: KG schema + indexing CLI (TASK-001)
**Build Started**: 2026-04-28
**Phase Number**: 1 of 8
**Is Multi-Phase**: YES

### Current Build Step
**Step**: Step 11 - Phase Git Completion - PENDING
**Status**: AWAITING ORCHESTRATOR
**Started**: 2026-04-28

### Completed Steps
- Step 0 - Parse Task ID: COMPLETE (TASK-001 normalized from `task-001`)
- Step 0.1 - Resumption check: COMPLETE (no interrupted build, fresh start)
- Step 0.5 - Git Setup: COMPLETE (worktree check relaxed per human decision; on `feature/FEAT-001-graphrag-queryable-dataset`, working in main checkout at `/Users/bencium/_BANYAN/aiskeptic`)
- Step 0.6 - Phase Gate: COMPLETE (Implementation Roadmap has 8 phases, all creative phases complete)
- Step 1 - Read Task Context: COMPLETE (Phase 1 of 8 identified — KG schema + indexing CLI; Level 4)
- Step 2 - Load Complexity Context: COMPLETE (level4-implementation.md loaded)

### Sub-Agents (creative phase, prior)
- Architecture Design (Opus): COMPLETE → `memory-bank/creative/TASK-001-graphrag-architecture.md`
- UI/UX Design (Sonnet): COMPLETE → `memory-bank/creative/TASK-001-graphrag-uiux.md`
- Algorithm Design (Opus): COMPLETE → `memory-bank/creative/TASK-001-graphrag-algorithm.md`

### Resumption Notes
**Can Resume**: YES
**Resume From**: Step 3 (Test Writer)
**Notes**: Phase 1 deliverables — `src/server/schema.ts`, `scripts/build-index.ts`, `package.json` scripts + Vitest devDeps, `vitest.config.ts`, `src/data/integrity.test.ts`, `src/server/buildIndex.test.ts`. Target ~5 tests for Phase 1 (data integrity baseline + graph schema invariants).

### Completed Steps
- 2026-04-28: Task auto-provisioned from FEAT-001 by `/banyan-plan FEAT-001` (entered as `/banyan-plan TASK-001`, redirected per spec auto-provisioning rule)
- 2026-04-28: Phase gate passed — task registered in tasks.md
- 2026-04-28: Roadmap link verified — FEAT-001 in `next` version
- 2026-04-28: Step 3 complete — Spec Writer Agent (Opus) wrote Specification section; human approved
- 2026-04-28: Step 3.3 complete — Creative phases flagged: Architecture, UI/UX, Algorithm (mandatory for L4)
- 2026-04-28: Step 4 complete — codebase analysis confirmed implementation respects guiding principles with one documented stance-change exception
- 2026-04-28: Step 5 complete — implementation plan (8 phases) and Test Strategy written; human-locked decisions recorded (stance OK, Vitest, Vercel, no-auth)
- 2026-04-28: Step 6 complete — validation gate passed (see below)
- 2026-04-28: Step 3 (Test Writer Agent) complete — 5 tests written: `src/data/integrity.test.ts` (3 tests) + `src/server/buildIndex.test.ts` (2 tests). All passing.
- 2026-04-28: Step 4 (Coding Agent) complete — `src/server/schema.ts` (CatalogGraph, buildGraph, 130 lines), `scripts/build-index.ts` (Bun CLI), `vitest.config.ts` + test scripts added to package.json.
- 2026-04-28: Step 5-7 (Integration + Code Review) complete — `bun run build:index` produces 88 nodes / 215 edges / 115 sources; byte-identical across runs. No dangling-id issues in catalog data. Code review: APPROVED-WITH-NOTES (one test script swap applied; vitest env config deferred to Phase 2).
- 2026-04-28: Step 9 (Documentation Agent — this run) — memory-bank updates: systemPatterns.md GraphRAG section added, techContext.md build commands + artifacts updated, progress.md Phase 1 entry added, TASK-001.md Phase 1 marked complete.

### Phase 1 Build Summary
**Status**: COMPLETE
- **Tests**: 5/5 passing
- **Build**: Clean, no TypeScript errors
- **Graph artifact**: `dist/index/graph.json` — 88 nodes, 215 edges, 115 sources
- **Determinism**: Byte-identical output confirmed (two consecutive builds)
- **Data integrity**: No dangling entity IDs in current catalog
- **Code review**: APPROVED-WITH-NOTES; test script swap (`--run` flag) applied; per-file vitest env config deferred to Phase 2; event-node deferral documented for Phase 3
- **Architecture**: `buildGraph()` entry point single-threaded; funding-org nodes auto-generated; edge directions documented for Phase 3+ retrieval

### Step 6 Validation Gate Result

End-User feature checks:
- [x] Invocation Location concrete: `CommandPalette` + `Header.tsx`
- [x] Invocation Element concrete: `?` keybind + `Ask` button
- [x] Success Message concrete: streamed answer with `[NN]` citations + entity chip footer
- [x] Success Verification Location concrete: answer surface (in-palette or slide-over — Creative picks)
- [x] Data Persistence concrete: `localStorage:atlas:query:history` (last 20) + Vercel KV LRU response cache (24h TTL, query-SHA-keyed)
- [x] AC-ENTRY-1 and AC-HAPPY-1 exist (13 ACs total, including AC-CITATION-1/2 load-bearing)

All-task checks:
- [x] Specification reviewed and approved by human (Step 3.2)
- [x] Implementation approach respects Guiding Principles (with one documented stance-change exception)
- [x] No undocumented deviations from established architectural patterns

Result: **PASS** → proceed to `/banyan-creative TASK-001` (mandatory for L4).
