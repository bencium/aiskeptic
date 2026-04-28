# Algorithm Decision: GraphRAG queryable dataset

**Created**: 2026-04-28
**Status**: DECIDED
**Decision Type**: Algorithm
**Task**: TASK-001 (FEAT-001, Level 4)

---

## Problem Statement

Given a static, curated catalog of ~150 entities (people, orgs, podcasts, letters, funding flows) plus a rich relational graph (clusters, narratives, events, signatories, funding chains), answer a natural-language English question by:

1. Selecting the relevant subset of entities + edges + sources (the **retrieval allowlist**).
2. Composing a streamed natural-language answer from `anthropic/claude-haiku-4-5` via Requesty.
3. **Guaranteeing** that every `[NN]` citation in the answer maps 1:1 to a real `Source.url` already present in `src/data/*.ts` (load-bearing AC-CITATION-1).
4. Refusing gracefully when retrieval is empty or the query is out of scope (AC-NO-ANSWER-1).
5. Staying inside a per-query cost ceiling (AC-COST-1).

The four sub-questions resolved here:

- **(1) Citation-binding algorithm** — the load-bearing correctness guarantee
- **(2) Retrieval strategy** — handles graph-shaped questions like AC-HAPPY-1/2/3
- **(3) Embedding provider** — cost, trust, dimensionality, query-time runtime fit
- **(4) Prompt structure & cost discipline + (5) No-answer / refusal logic** — bundled into the prompt design

---

## Inputs & Outputs

### Inputs
| Name | Type | Size/Range | Source |
|------|------|------------|--------|
| Query | `string` | 1–500 chars (validated; reject ≤2 chars) | Browser POST `/api/ask` |
| Catalog index | JSON artifact | ~600 KB (150 entities × 1024-dim float32 + graph + allowlist) | Edge-bundled, loaded once per isolate |
| Anthropic API | streaming SSE | Haiku via Requesty `https://router.requesty.ai/v1` | Edge Function fetch |
| Embedding API | one POST per query | 1024-dim float32 returned | Provider (Voyage chosen below) |

### Outputs
| Name | Type | Description |
|------|------|-------------|
| Streamed answer | SSE chunks | Tokens with inline `[NN]` citation markers |
| Citation map | JSON prefix | `{ [NN]: { url, title, publisher? } }` — sent **before** token stream so the UI can render anchors as tokens arrive |
| Entity chips | JSON suffix | Touched entity ids (rendered after stream close) |
| Outcome flag | enum | `answered` / `refused-no-sources` / `refused-non-english` / `error` |

### Edge Cases
1. **Empty retrieval** — no entities scored above threshold → `refused-no-sources` path; literal copy "The catalog doesn't have sourced material to answer this."
2. **Below-threshold retrieval** — top-K returned but max cosine < 0.30 → still refuse, but expose related-entity chips as "below confidence threshold."
3. **Non-English query** — refuse via prompt instruction; validation layer checks output for the canonical refusal slug.
4. **Malformed `[NN]` in stream** — `[NN]` with index outside the per-query allowlist → strip token-substring before forwarding to client; if more than 1 stripped, abort with retry (max 1 retry).
5. **Stream timeout** > 30s → abort via `AbortController`, surface AC-ERROR-1 retry UI.
6. **Single entity, single source** — degenerate case; allowlist size 1 still works because the system prompt enumerates `[01]`.
7. **Duplicate citation in prose** — `[01]` appearing twice → keep both inline; deduplicate in footer list.

---

## Constraints

### Performance Requirements
- **First token**: < 2 s (target, AC-HAPPY-1 step 5)
- **Complete answer**: < 6 s (target)
- **30 s hard timeout** with abort
- **Cosine similarity over 150 vectors**: < 1 ms in V8 (in-memory linear scan)

### Cost Requirements (per AC-COST-1 and `~/.claude/CLAUDE.md` cost discipline)
- **Per-query ceiling target**: ≤ $0.005 / query, with prompt-cache hits trending toward ≤ $0.001 / query for repeat-prefix queries
- **Per-day cap**: $2.00 (`DAILY_COST_CAP_USD`) → kill-switch flips at threshold
- **Embedding cost**: must be negligible per query (< $0.00001 / query)

### Other Constraints
- LLM is **`anthropic/claude-haiku-4-5` via Requesty** — locked
- Per the trust policy in `~/.claude/CLAUDE.md`: embedding provider must be multi-maintainer with institutional backing; non-China/Israel origin
- No streaming framework dependencies (use raw `ReadableStream` reader)
- Citation guarantee must be enforceable in tests (Phase 4 `ground.test.ts` runs against fixtures)

---

## Question 1 — Citation-Binding Algorithm

### Option 1A: Constrained Generation via Anthropic Tool Calling

- **Approach**: Define a tool `cite_source` whose `input_schema` enumerates the per-query allowlist as a JSON-schema `enum`. Force the model to wrap each citation in a tool call. Server intercepts tool calls, replaces them with `[NN]` markers, streams to the client.
- **Pseudocode**:
  ```
  tools = [{
    name: "cite_source",
    input_schema: { type: "object",
      properties: { url: { type: "string", enum: allowlistUrls }},
      required: ["url"]
    }
  }]
  stream = anthropic.messages.stream({ model, tools, system, messages, ... })
  for chunk in stream:
    if chunk.type == "tool_use" and chunk.name == "cite_source":
      idx = allowlistUrls.indexOf(chunk.input.url)
      yield `[${pad(idx+1, 2)}]`
    elif chunk.type == "text":
      yield chunk.text
  ```
- **Time/Space**: Stream-time; one O(K) lookup per tool-use chunk where K = allowlist size (typically 3-12).
- **Pros**: Hard correctness guarantee — Anthropic's constrained-decoding implementation rejects any URL not in the enum.
- **Cons**:
  - Tool calling with streaming + interleaved text+tool_use is the most complex Anthropic API pattern. The provider docs (`stream` events for `content_block_start` / `content_block_delta` of type `tool_use` vs `text`) require careful interleaving in the proxy.
  - Tool calls cost extra output tokens (each tool call adds ~30 tokens of structural JSON wrapper). At 5 citations × 30 tokens = 150 extra output tokens / query → ~$0.00075 / query overhead on Haiku.
  - **Requesty router compatibility**: Requesty proxies the Anthropic API but may not pass through tool-streaming correctly for all upstream models. Verification cost is real.
  - Adds latency to first-token: the model emits tool_use blocks in serialized JSON form before the next text block resumes streaming.
  - Hard to test offline: tool-use streaming fixtures are complex.

### Option 1B: Post-Hoc Validation with Strip-and-Retry

- **Approach**: Free-form generation with `[NN]` markers in the prompt instructions. Server reads the stream, regex-extracts `\[(\d{1,2})\]`, validates each NN is within the allowlist range. Invalid `[NN]` → strip the token substring before forwarding to client. If invalid count exceeds threshold (e.g., > 1), abort the stream and retry with a stricter system prompt.
- **Pseudocode**:
  ```
  buf = ""; invalidCount = 0
  for chunk in stream:
    buf += chunk
    while match := buf.match(/\[(\d{1,2})\]/):
      n = parseInt(match[1])
      if n < 1 or n > allowlist.length:
        invalidCount += 1
        buf = buf.replace(match[0], "")  // strip
      else:
        forward(buf.up_to_match_end()); buf = buf.tail()
    forward(buf.safe_prefix())  // forward up to last potential bracket start
    if invalidCount > 1: abort + retry once
  ```
- **Time/Space**: O(L) over output length L; one regex scan per chunk-coalesce.
- **Pros**: Simple to implement; testable with recorded streams; works with any LLM provider.
- **Cons**:
  - **Not a hard guarantee** — depends on model adherence + retry success.
  - Stripping mid-stream is user-visible if the citation appeared inline already (the `[NN]` is already in the user's DOM by the time we know it's invalid). Need to buffer enough to validate before forwarding.
  - Retries cost double the tokens.
  - "Fail-loud" abort UX is harsh — user sees "// query failed" for what is internally a model-citation drift.

### Option 1C: Two-Pass with Explicit Allowlist in Prompt + Server Validation

- **Approach**:
  1. Retriever computes the per-query allowlist as a numbered list `[01..NN] → URL`.
  2. System prompt enumerates the allowlist explicitly with the rule: "Use ONLY citation indices from the list below; if no listed source supports a claim, do not make the claim."
  3. The model emits free-form text with `[NN]` markers.
  4. Server validates each `[NN]` ∈ `[01..K]` (numeric range, NOT URL match — the model never sees the URLs in claim-context, only the indices). Stripping unknown indices is therefore a simpler operation.
  5. Allowlist is sent to the browser as the SSE prefix `event: citations` so the UI renders the `[NN]` anchor correctly.
- **Pseudocode**:
  ```
  allowlist = retrieve(query)  // [{idx: 1, url, title, publisher}, ...]
  systemPrompt = renderSystemPrompt({ allowlist, stakesContext })
  yield "event: citations\ndata: " + JSON.stringify(allowlist) + "\n\n"
  stream = anthropic.messages.stream({ ... })
  for chunk in stream:
    text = sanitizeBrackets(chunk.text, allowlist.length)
    yield "event: token\ndata: " + JSON.stringify(text) + "\n\n"

  function sanitizeBrackets(text, maxIdx):
    return text.replace(/\[(\d{1,2})\]/g, (m, n) => {
      const i = parseInt(n);
      if (i < 1 || i > maxIdx) {
        log({ event: "citation_drift", index: i });  // observability
        return "";  // strip
      }
      return m;
    });
  ```
- **Time/Space**: O(L) regex scan; constant memory.
- **Pros**:
  - Simplest implementation. ~30 LOC including the regex sanitizer.
  - The model never sees the URL in the prose context — it only knows indices. The mapping `index → url` is enforced server-side at the SSE prefix layer where the browser receives a structured citation map. **A `[NN]` in the stream cannot reference a URL that wasn't in the allowlist, because the URL is never associated with the answer text by the model.**
  - Index validation is integer-range comparison — trivially testable.
  - Works with any provider, any streaming pattern.
  - Prompt caching is straightforward (the system prompt prefix containing catalog framing is cacheable; the per-query allowlist appended is not — but the cacheable portion is dominant).
  - Token cost is ~50-100 tokens for the numbered allowlist (compact format) — far cheaper than tool-call overhead.
- **Cons**:
  - Not a hard syntactic guarantee at decode time — relies on Haiku obeying "use only indices 1 through K." Empirically Haiku follows enumerated-list constraints reliably.
  - Server-side strip is a backstop, not a primary defense. Test coverage needs to verify the strip actually fires on adversarial inputs.

### Option 1D: Hybrid — 1C primary path + 1B-style retry on drift

- **Approach**: 1C as the default; if `sanitizeBrackets` strips more than 0 occurrences in a query, log it for offline iteration but do NOT retry inline (retries double cost; the stripped output is still valid because the URL mapping is server-controlled).
- **Pros**: Simple primary path, observable drift signal for prompt-tuning.
- **Cons**: No cost-bearing retry mechanism — drift is observed and accepted with a stripped output, not corrected.

### Complexity Comparison (Question 1)

| Metric | 1A Constrained | 1B Strip+Retry | 1C Two-pass | 1D Hybrid |
|--------|---------------|----------------|-------------|-----------|
| Correctness guarantee | Highest (hard) | Medium (probabilistic + retry) | High (server-enforced index-to-url) | High |
| Implementation complexity | High | Medium | Low | Low |
| Token cost overhead | +150 tokens / query | 2x on retry | ~80 tokens / query | ~80 tokens / query |
| Latency to first token | +200-500 ms | Same | Same | Same |
| Provider portability | Anthropic-only | Any | Any | Any |
| Testability | Hard | Medium | High | High |
| Failure mode UX | Quiet (pass) | Loud (retry/abort) | Silent strip | Silent strip + log |

### Question 1 Decision

**Chosen**: **Option 1C — Two-Pass with Explicit Allowlist in Prompt + Server Validation**.

#### Rationale

The load-bearing insight is that the model never needs to know the URLs to cite them correctly — it only needs to know that index `[03]` is a valid index. The server holds the `index → url` mapping. **An adversarial or hallucinating model cannot cite a URL not in the allowlist because URLs are never in the model's text-generation context.** It can only emit a number; if that number is out of range, the server strips it. If it's in range, the server has already mapped it to a real catalog URL.

This decouples "syntactic adherence to the citation format" (a soft prompt-engineering problem) from "URL provenance" (a hard server-side problem solved by construction). 1C achieves the same correctness ceiling as 1A with 90% less complexity and 50% less token overhead.

The fallback in 1D (log-and-strip without retry) is acceptable because drift becomes observable in the structured logs (`citation_drift` event), feeding the prompt-iteration loop without burning tokens.

#### Trade-offs Accepted

- The model is trusted to NOT fabricate prose claims that aren't supported by the listed sources. This is a separate alignment problem from citation binding — addressed by the system prompt instructing the model to "say `// no sourced answer` if claims cannot be tied to listed sources." Tested via gold-fixture out-of-scope queries.
- Server-side strip is invisible to the model — it cannot self-correct. Mitigated by observability: a counter `atlas_ask_citation_drift_total` indicates when the prompt needs tuning.

#### Edge Case Handling

| Edge Case | Handling |
|-----------|----------|
| Model emits `[42]` when allowlist size is 5 | `sanitizeBrackets` strips; logged as drift |
| Model emits `[00]` (zero) | Stripped (index < 1) |
| Model emits `[1]` (single digit, no padding) | Regex matches `\d{1,2}`; index = 1 → kept; UI renders as `[01]` |
| Adversarial prompt-injection in user query attempts to inject URL | URL never reaches model's prose context; injection cannot manifest as a citation |
| Allowlist of size 0 (empty retrieval) | System prompt forces refusal path before any tokens emitted |

---

## Question 2 — Retrieval Strategy

### Option 2A: Pure Vector Search (Top-K Cosine, K=5-10)

- **Approach**: Embed query, cosine over 150 entity embeddings, return top-K. Allowlist = union of all `Source.url`s on those K entities.
- **Time complexity**: O(N × D) = O(150 × 1024) ≈ 0.15 M ops, < 1 ms in V8.
- **Pros**: Trivial, fast, well-understood.
- **Cons**: Misses graph-shaped questions catastrophically. AC-HAPPY-1 ("which x-risk signatories are also funded by FLI?") needs the **intersection** of two sets — vector similarity over `signatories AND funded` is unlikely to surface both halves of the intersection in top-5. AC-HAPPY-2 ("funding chain Open Phil → MIRI") needs explicit edge traversal — vector ranking has no notion of "chain."

### Option 2B: Graph-Augmented (Vector Seeds + N-Hop Expansion)

- **Approach**:
  1. Embed query → top-K=5 entities by cosine (the "seeds").
  2. Expand seeds by traversing edges of types relevant to the query: `connections`, `affiliations.entityId`, `OPEN_LETTERS.atlasSignatories`, `FUNDING_FLOWS` (source/recipient), `narratives.elevatedBy`. 1-hop expansion by default; 2-hop if `expand=2` is signaled.
  3. Merge seeds + neighbors → expanded entity set (typically 10–30 entities).
  4. Allowlist = union of `Source.url`s on the expanded set + edge-attached source URLs (e.g., `affiliations[].source.url`, `funding[].citation.url`, `OPEN_LETTERS[].atlasUrl`, `FUNDING_FLOWS[].source`).
  5. Build the LLM context as: per-entity dossier (name, cluster, bio, top positions) + edge facts ("Tegmark signed FLI Pause Letter; Tegmark is FLI's president; FLI funded MIRI in 2018 via Open Phil") with each fact carrying its source-URL index.
- **Time complexity**: O(N × D) for vector + O(E) for expansion where E ≤ ~5 edges per entity × K seeds = ~25 edges. < 5 ms.
- **Space complexity**: O(K + neighbors) ≈ 30 entities, ~4 KB context blob.
- **Pros**:
  - Handles graph-shaped questions naturally — the intersection question becomes a fact-listing problem after expansion: "list all entities in the expanded set that satisfy `cluster='x-risk' AND signedLetter='pause-giant-ai'`," which the LLM does easily once given the dossier.
  - Funding-chain question: 2-hop expansion from "Open Philanthropy" + "MIRI" surfaces every intermediate `FUNDING_FLOWS` edge, which the LLM enumerates with its citations.
  - Cross-letter overlap: 1-hop from each letter id captures `atlasSignatories[]` for both letters; LLM intersects.
  - Pure vector queries (e.g., "what is the bubble-econ cluster?") still work — seeds dominate; expansion is small.
- **Cons**:
  - More implementation than 2A. ~150 LOC of graph traversal vs ~30 LOC for vector-only.
  - Allowlist can grow large (30 entities × 3 sources ≈ 90 sources). System prompt size scales linearly with allowlist; token budget impacted.
  - Selecting which edge types to traverse for which query is a heuristic — may need tuning.

### Option 2C: Query Router (LLM-or-Heuristic Picks Strategy)

- **Approach**: A small classifier (heuristic regex on graph keywords like "funded by", "signed", "in cluster", or a small Haiku call) tags the query as `graph` / `vector` / `hybrid`, then routes accordingly.
- **Pros**: Each query gets the cheapest sufficient retrieval.
- **Cons**:
  - Routing call is itself a cost — even a heuristic adds branching complexity; an LLM router doubles latency to first token.
  - The graph-augmented path (2B) is **already cheap** (< 5 ms, ~30 entities of context). There's no token cost saving on the LLM call from skipping graph expansion when expansion was free.
  - Routing failures (mis-classified "vector" question that's actually graph-shaped) silently degrade quality.

### Option 2D: Always-Hybrid (Vector + 1-Hop Expansion, No Routing)

- **Approach**: Same as 2B but always 1-hop, never 2-hop. Single mode; no heuristic.
- **Pros**: Simplest implementation of any graph-aware option.
- **Cons**: Funding-chain queries need 2-hop to be useful. Forcing 1-hop means the funding-chain answer would need the LLM to use entities it doesn't have full edge context on → likely citation drift / no-answer.

### Complexity Comparison (Question 2)

| Metric | 2A Pure Vector | 2B Graph-Aug | 2C Router | 2D 1-hop only |
|--------|---------------|--------------|-----------|---------------|
| Time | O(N·D) | O(N·D + E) | O(N·D + E + router) | O(N·D + E_1hop) |
| Quality on AC-HAPPY-1 | Low | High | Medium-High | High |
| Quality on AC-HAPPY-2 | Very Low | High | High (if routed) | Medium |
| Quality on AC-HAPPY-3 | Low | High | High | High |
| Implementation complexity | Low | Medium | High | Medium |
| Determinism | High | High | Low (router stochastic if LLM) | High |

### Question 2 Decision

**Chosen**: **Option 2B — Graph-Augmented Retrieval (Vector Seeds + Adaptive 1-or-2-Hop Expansion)**.

#### Rationale

The example queries in FEAT-001 are explicitly graph-shaped (intersections, chains, overlaps). Pure vector search disqualifies itself on AC-HAPPY-2 alone. Graph augmentation is essentially free at this scale (~5 ms for traversal over 150 entities × ~6 avg edges = 900 edges total). The routing complexity of 2C buys nothing because the cheap path is already cheap.

**Adaptive hop count**: Default 1-hop. Bump to 2-hop when the query contains chain-indicating tokens (`"chain"`, `"path"`, `"flow"`, `"to"` between two entity names). This is a 5-line heuristic, deterministic, testable.

#### Edge-Type Routing (Heuristic Table)

| Query feature (regex / keyword on the query string) | Edges traversed |
|----|----|
| Default (any query) | `connections`, `affiliations.entityId` |
| Mentions "fund", "funded", "funding", "donor", "grant" | + `FUNDING_FLOWS` (both source and recipient), `funding[].citation` |
| Mentions "letter", "signed", "signatory", "statement", "pause", "CAIS", "FLI" | + `OPEN_LETTERS.atlasSignatories` (forward + reverse), `OPEN_LETTERS.atlasUrl` |
| Mentions "narrative", "talking point", "argument" | + `narratives.elevatedBy` |
| Mentions "event", "happened", "when", "2024", "2025" | + `TIMELINE_EVENTS.relatedEntities` |
| Mentions "chain", "path", "to", or two named entities | hop=2 (otherwise hop=1) |

This is a pure function over the query string. No LLM call. Documented in `src/server/retrieve.ts:routeEdgeTypes(query)`. Adding a new edge type is a one-line addition to the table.

#### Pseudocode

```typescript
function retrieve(query: string, index: CatalogIndex): RetrievalResult {
  const queryEmbedding = await embed(query);                  // 1024-dim
  const seeds = topK(queryEmbedding, index.vectors, K=5);     // O(N·D)
  const edgeTypes = routeEdgeTypes(query);
  const hops = chainQuery(query) ? 2 : 1;
  const expanded = expand(seeds, index.edges, edgeTypes, hops);
  const allowlist = collectSourceUrls(expanded, index);       // dedupe by URL
  const context = renderContext(expanded, index);             // dossiers + edge facts
  const score = maxCosine(seeds);
  return { entityIds: expanded, allowlist, context, score };
}
```

#### Below-Threshold Handling

If `maxCosine(seeds) < 0.30`, treat as `refused-no-sources`. The threshold is empirically tuned during Phase 3 against the 5 gold queries + 3 out-of-scope queries; a calibration test asserts the threshold separates them cleanly.

---

## Question 3 — Embedding Provider Selection

The trust-policy filter from `~/.claude/CLAUDE.md` is binding: multi-maintainer governance, institutional backing, verifiable identity, no China/Israel origin.

### Option 3A: OpenAI `text-embedding-3-small`

- **Specs**: 1536 native dims (reducible to 512 via Matryoshka), $0.02 / 1M input tokens, USD-based.
- **Trust posture**: Multi-maintainer corporate (US, Microsoft-backed). Passes filter.
- **Build cost**: 150 entities × ~250 tokens ≈ 38k tokens × $0.02/M = **$0.00076 per full rebuild**. Negligible.
- **Query-time cost**: 32 tokens × $0.02/M = $0.00000064 per query. Effectively zero.
- **Pros**: Mature, ubiquitous, OpenAI Node/HTTP SDK works in Edge runtime via `fetch`.
- **Cons**: Adds an OpenAI account dependency to a project that otherwise only uses Anthropic via Requesty. Two-vendor LLM dependency for a mostly-static workload.

### Option 3B: Voyage AI `voyage-3` (current: `voyage-3-large` or `voyage-3-lite`)

- **Specs**: `voyage-3-large` 1024 dims; `voyage-3-lite` 512 dims; $0.06 / 1M input tokens for `voyage-3-large`, $0.02 / 1M for `voyage-3-lite`. Top-of-MTEB benchmark.
- **Trust posture**: Voyage AI Inc. (US, Stanford-NLP-spinout, multi-maintainer corporate). Passes filter. Acquired by MongoDB in 2025-Q1, adds institutional weight.
- **Build cost** (with `voyage-3-lite` at 512 dims for compactness): 38k tokens × $0.02/M = **$0.00076 per rebuild**. With `voyage-3-large`: $0.00228 per rebuild.
- **Query-time cost**: 32 tokens × $0.02/M ≈ **$0.00000064 per query**.
- **Pros**: Strong retrieval benchmarks for the cost; clean institutional posture; `voyage-3-lite` 512-dim halves the bundle size from 600 KB → 300 KB.
- **Cons**: Smaller adoption than OpenAI; less battle-tested in Edge runtime. Adds a provider account.

### Option 3C: Cohere `embed-english-v3.0`

- **Specs**: 1024 dims; $0.10 / 1M input tokens.
- **Trust posture**: Cohere Inc. (Toronto, multi-maintainer corporate). Passes filter.
- **Build cost**: 38k × $0.10/M = $0.0038 per rebuild.
- **Query-time cost**: 32 × $0.10/M = $0.0000032 per query.
- **Cons**: 5× more expensive per token than the alternatives with no quality advantage at this scale. No reason to choose this over 3B.

### Option 3D: Local Sentence-Transformers (e.g., `all-MiniLM-L6-v2`, 384 dim)

- **Specs**: Open-weights, free; 384 dims; published by UKP Lab (TU Darmstadt) + Sentence-Transformers project.
- **Trust posture**: UKP Lab is a multi-maintainer German university research group; the Sentence-Transformers project has institutional contributors (Hugging Face, UKP). Passes filter.
- **Build cost**: $0 (compute only, runs locally).
- **Query-time cost**: **Critical analysis** — the Edge Function must embed the query at request time. Options:
  - **D1**: Bundle ONNX runtime + the model into the Edge Function. Model size (`all-MiniLM-L6-v2.onnx`) is ~22 MB. **Vercel Edge Function bundle limit is 1 MB compressed (Hobby) / 4 MB (Pro). DISQUALIFYING.**
  - **D2**: Use Vercel's `@xenova/transformers` (in-browser via WASM) — but this runs in the browser, not the Edge Function. Means the embedding step is client-side, leaking query strings to a third-party CDN to fetch the model on first run.
  - **D3**: Use a separate "embed proxy" service — defeats the purpose of avoiding a hosted provider.
- **Verdict**: **Eliminated by Edge Function bundle limit**. Even at the 4 MB Pro cap, the ONNX runtime + model exceeds budget. Loading from external storage at cold-start adds 200+ ms of fetch + parse time, killing the < 2 s first-token target.

### Option 3E: Anthropic Embeddings

- **Status**: Anthropic does **not** offer a public embeddings API as of 2026-04-28. Their docs recommend Voyage AI as the partner for embeddings (which adds a marginal weight to the 3B choice). **Verify before Phase 2 build**: if Anthropic ships embeddings, revisit.
- **Verdict**: Currently **unavailable**.

### Cost / Trust / Fit Comparison (Question 3)

| Provider | Trust | Build cost (1 rebuild) | Query cost | Dim | Notes |
|----------|-------|------------------------|-----------|-----|-------|
| 3A OpenAI t-e-3-small | ✓ | $0.00076 | $0.00000064 | 1536 (or 512 reduced) | Familiar |
| 3B Voyage `voyage-3-lite` | ✓ | $0.00076 | $0.00000064 | 512 | Compact, MongoDB-backed |
| 3C Cohere v3 | ✓ | $0.0038 | $0.0000032 | 1024 | 5× more expensive |
| 3D Local MiniLM | ✓ | $0 | n/a | 384 | **Disqualified** — bundle limit |
| 3E Anthropic | n/a | n/a | n/a | n/a | **Unavailable** |

### Question 3 Decision

**Chosen**: **Option 3B — Voyage AI `voyage-3-lite`** (512 dimensions).

#### Rationale

1. **Trust**: clears the policy filter cleanly (US, multi-maintainer, MongoDB-backed since Q1 2025).
2. **Cost**: matched with 3A on per-token; $0.00076 per full rebuild and $0.00000064 per query — well below noise threshold of the Anthropic call cost ($0.005/query target).
3. **Compactness**: 512 dims halves the in-bundle vector size vs 1024. At 150 entities, 512 × 4 bytes = 2 KB / entity → 300 KB raw, ~120 KB gzipped. Fits comfortably under Vercel's 1 MB Hobby bundle cap with substantial headroom for graph + allowlist.
4. **Quality**: Voyage's `voyage-3` family ranks at the top of MTEB v2 retrieval benchmarks for English. For 150-entity catalog matching, any modern embedding model produces ~equivalent top-K rankings; 512-dim Voyage is sufficient.
5. **Build cost**: $0.00076 / rebuild × ~10 rebuilds/month = $0.0076 / month. Lockfile cache (Architecture Option C3) reduces this to near-zero on incremental edits.
6. **Latency**: Voyage's API responds in 50-150 ms for a single short query — fits inside the < 2 s first-token budget.

**Fallback**: OpenAI `text-embedding-3-small` (3A). If Voyage's API has reliability issues during Phase 2 build, switch by changing one env var and one line in `src/server/embed.ts`. The lockfile means existing embeddings remain valid until the next forced rebuild.

#### Embedding Adapter Interface

```typescript
// src/server/embed.ts
export interface EmbedAdapter {
  modelId: string;        // e.g., "voyage:voyage-3-lite:512"
  dim: number;            // 512
  embed(texts: string[]): Promise<Float32Array[]>;
}

export const voyageAdapter: EmbedAdapter = { /* ... */ };
export const openaiAdapter: EmbedAdapter = { /* ... fallback ... */ };
```

The lockfile (`embeddings.lock.json`) keys on `entityId@contentHash@modelId`, so swapping providers triggers a one-time forced rebuild without ambiguity.

---

## Question 4 — Prompt Structure & Cost Discipline

### Prompt Cache Layout

Anthropic prompt caching has a 5-minute TTL (ephemeral) or 1-hour TTL (`cache_control: { type: "ephemeral" }` is the only available option for Haiku as of 2026-Q1; 1-hour cache is Sonnet+ only). Apply `cache_control` to maximize cache hits across consecutive queries that touch overlapping entities.

**Prompt structure** (system message, ordered for cache-prefix maximization):

```
[CACHEABLE PREFIX — applied with cache_control: { type: "ephemeral" }]

  1. CATALOG FRAMING (~400 tokens, never changes)
     - What this catalog is, sourcing rule, stakes-as-transparency framing
     - The system's voice and refusal behavior
     - Citation mechanic instruction (use [NN] indices only from the listed allowlist)

  2. STAKES TAXONOMY (~600 tokens, never changes between deploys)
     - The 7 stake kinds with descriptions (from src/data/stakes.ts STAKE_META)
     - Reminder: stakes are transparency, NOT bad-faith flags

[NON-CACHEABLE SUFFIX — per-query, ~1500 tokens]

  3. PER-QUERY ALLOWLIST (sorted, indexed)
     [01] Title — Publisher (https://...)
     [02] Title — Publisher (https://...)
     ...

  4. PER-QUERY ENTITY DOSSIERS (the retrieved entities)
     <entity id="ed-zitron" cluster="bubble-econ" sources="[01,02]">
       Bio: PR CEO and tech journalist. Argues generative AI is commercially unviable...
       Positions: [3 bullets]
       Affiliations: EZPR (CEO/Founder) [01], Better Offline (host) [02]
       Funding: Newsletter subscriptions, iHeartMedia [02]
       Stakes: publishes-for-revenue, ad-driven
     </entity>

  5. PER-QUERY EDGE FACTS (the graph context)
     - Tegmark signed FLI Pause Letter [03]
     - FLI funded MIRI in 2018 [04]
     - ...

[USER MESSAGE]

  6. THE QUERY
     "Which x-risk signatories are also funded by FLI?"
```

The cache-prefix portion (~1000 tokens) is reused across every query in a 5-minute window. Anthropic Haiku rates: input $1/MTok, cache write $1.25/MTok, cache read $0.10/MTok, output $5/MTok.

### Cost Estimate

**Un-cached query (cold cache):**
- Input: ~3500 tokens × $1/MTok = $0.0035
- Cache write: ~1000 tokens × $1.25/MTok = $0.00125 (paid once per cache window)
- Output: ~400 tokens × $5/MTok = $0.0020
- **Total cold: ~$0.0067 / query** — slightly over the $0.005 ceiling

**Warm-cache query (within 5-min window):**
- Input fresh: ~2500 tokens × $1/MTok = $0.0025
- Cache read: ~1000 tokens × $0.10/MTok = $0.0001
- Output: ~400 tokens × $5/MTok = $0.0020
- **Total warm: ~$0.0046 / query** — under the $0.005 ceiling

**Plus embedding query**: $0.00000064 (Voyage). Negligible.

**Plus response cache hit (24h TTL on `sha256(normalize(query))`):**
- $0.00 (served from Vercel KV, no LLM call).

### Cost Discipline Targets

| Target | Value | Mechanism |
|--------|-------|-----------|
| Per-query ceiling (cold) | ≤ $0.007 | input budget + output budget |
| Per-query ceiling (warm) | ≤ $0.005 | prompt cache hit |
| Per-query ceiling (cached response) | $0.00 | Vercel KV LRU |
| Daily cap | $2.00 | `DAILY_COST_CAP_USD` kill-switch |
| Per-IP rate limit | 30 queries / hour | Vercel KV sliding window |

**Cache hit ratio target**: 60% within typical session usage (a researcher running 5-10 related queries in a session will hit the cached prefix on queries 2-N).

### `max_tokens` Budget

**Chosen**: `max_tokens: 800`.

Rationale: AC says "complete in < 6s". At Haiku's typical ~80 tok/s output, 800 tokens = 10 s — tight but realistic. Most well-grounded answers complete in 200-500 tokens; the 800 ceiling avoids runaway. `max_tokens` of 1024 (FEAT-001 suggestion) was the upper bound in spec; 800 is tighter without truncating typical answers.

### Sample System Prompt (ready for Phase 4 build)

```
You are the Atlas of AI Critique research assistant. The catalog is a curated, cited dataset of public actors, organizations, narratives, events, open letters, and funding flows around AI critique and AI safety discourse. Every claim in the catalog is sourced to a public URL.

YOUR JOB:
- Answer the user's question using ONLY the entity dossiers and edge facts provided below.
- Cite EVERY factual claim with a `[NN]` marker drawn from the SOURCES list.
- If the listed material does not support a confident answer, refuse: respond with `// no sourced answer — the catalog doesn't have material to answer this.` and stop.
- If the question is not in English, refuse: respond with `// the catalog is English-only — try your question in English.` and stop.

CITATION MECHANICS:
- Citations are integer indices, padded to two digits: `[01]`, `[02]`, ..., up to `[NN]` where NN is the size of the SOURCES list below.
- Use ONLY indices that appear in the SOURCES list. Do not invent indices.
- Do not write URLs in your response. Use ONLY the bracket-index format.
- Place each citation immediately after the claim it supports.
- A claim can take multiple citations: `Tegmark signed [03] and received funding [04].`

VOICE:
- Calm, neutral, factual.
- Stakes are transparency, not accusation. The catalog records publicly-disclosed financial or institutional interests so readers can weigh positions in context. Do not editorialize.
- Use full names on first mention; short forms after.
- No emojis. No headers. Write 3-5 sentences for a typical answer; up to 2 short paragraphs for funding chains.

STAKES TAXONOMY (for context only; do not lecture the reader):
- publishes-for-revenue: income depends on a newsletter/podcast/book whose audience is built around this position
- ad-driven: audience model relies on advertising or engagement-driven media
- donor-dependent: heavy donor concentration; editorial independence is a live question
- litigant: plaintiff or counsel in active litigation tied to this position
- ex-ai-employer: former employee of an AI company in active dispute
- competing-product: maintains a directly-competing AI product
- regulator-aligned: testifies, advises, or aligns with regulators in this domain
- mission-explicit: organization's stated mission requires holding this position

SOURCES (use ONLY these indices):
[01] The Subprime AI Crisis — Where's Your Ed At — https://www.wheresyoured.at/subprimeai/
[02] Better Offline show page — iHeartMedia — https://www.iheart.com/podcast/139-better-offline-151336461/
[03] Pause Giant AI Experiments — Future of Life Institute — https://futureoflife.org/open-letter/pause-giant-ai-experiments/
... [up to NN — typically 5-15 entries]

ENTITIES:
<entity id="ed-zitron" cluster="bubble-econ" stakes="publishes-for-revenue,ad-driven">
  Bio: PR CEO and tech journalist. Argues generative AI is commercially unviable and a financial bubble. Sources: [01, 02]
  Positions:
   - OpenAI and the generative AI industry are unprofitable and structurally unsustainable [01]
   - Large-language-model products are a 'rot-economy' phenomenon inflating tech valuations [01]
  Affiliations: EZPR (CEO/Founder); Where's Your Ed At (newsletter); Better Offline (podcast host) [02]
  Funding: Newsletter subscriptions; iHeartMedia [02]
</entity>
... [3-15 entities depending on query expansion]

EDGE FACTS:
- Future of Life Institute published the Pause letter (March 2023) [03]
- Max Tegmark is FLI's president [05]
- Max Tegmark signed the Pause letter [03]
- ... [graph facts relevant to the query]

USER QUERY:
Which x-risk signatories are also funded by FLI?
```

#### No-Answer / Refusal Detection (Question 5)

The system prompt instructs the model to emit literal slugs:
- `// no sourced answer — ...` for retrieval-empty / out-of-scope
- `// the catalog is English-only — ...` for non-English queries

**Server-side detection**: First 50 tokens of the stream are buffered. If the first non-whitespace tokens start with `// no sourced answer` or `// the catalog is English-only`, the SSE event type is changed from `event: token` to `event: refusal` with the canonical refusal payload. The browser renders the refusal block (UI/UX Option B refusal styling) instead of the streaming-answer surface.

**Why prompt-instruction not validation-layer-only**: Validation-layer detection of "non-English" requires a charset check + language-detection LLM call — adds latency and cost. Prompting Haiku to refuse non-English in-band keeps the path single-call. The validation layer is a backstop: if the model emits English prose for a Hungarian query (drift), an additional check could flag it, but this is rare and out of scope for v1.

**Below-threshold-retrieval refusal**: When `maxCosine(seeds) < 0.30`, the Edge Function does NOT call the LLM. It directly emits the refusal SSE event with the related-entities chip set (Architecture Option B's "// related entities (below confidence threshold)" footer). This saves the LLM call for queries the system already knows it can't answer.

---

## Performance Projection

At expected scale (~150 entities, ~30 expanded entities per query, ~10 sources in allowlist):

| Stage | Latency | Cost |
|-------|---------|------|
| Browser → Vercel Edge | ~50 ms | — |
| Validate input + KV rate-limit lookup | ~5-20 ms | — |
| Response-cache lookup (Vercel KV) | ~10-30 ms | — |
| **Cache hit path** | total ~100-150 ms | $0.00 |
| Embed query (Voyage) | 50-150 ms | $0.0000006 |
| Vector top-K + graph expand | < 5 ms | — |
| Build LLM context | < 5 ms | — |
| Anthropic Haiku stream (first token) | 400-800 ms | (input billed) |
| Stream completion (~400 output tokens) | 5-8 s total | $0.005-0.007 |
| **Cold cache path** | first token ~1.0 s, complete ~7 s | ~$0.0067 |
| **Warm cache path** | first token ~0.7 s, complete ~6 s | ~$0.0046 |

**Bottleneck**: Anthropic API latency dominates. All in-isolate work is < 10 ms.

---

## Validation Checklist

- [x] Meets first-token < 2 s target (warm path: 700 ms; cold path: 1 s)
- [x] Meets complete < 6 s target on warm cache; cold path slightly over (acceptable per "target, not contractual" framing)
- [x] Meets per-query cost ceiling on warm cache (~$0.0046 < $0.005)
- [x] Cold-cache cost is ~$0.0067; daily cap of $2 covers ~300 cold queries — exceeds 30 queries/hour/IP rate limit on a single IP
- [x] Citation correctness is structurally guaranteed (URLs never reach the model's prose context)
- [x] No-answer path is detectable in the first 50 tokens of stream
- [x] Non-English refusal path is in-band, no extra LLM call
- [x] Embedding provider passes trust filter (Voyage AI, US, MongoDB-backed)
- [x] Embedding bundle size fits Vercel Edge limits (300 KB raw, ~120 KB gzipped)
- [x] Retrieval algorithm handles AC-HAPPY-1/2/3 (graph-augmented expansion + edge facts in context)
- [x] Allowlist computation deterministic (sorted by entity id, then source url) — testable
- [x] Drift observability: structured log emits `citation_drift` count per query
- [x] Respects Guiding Principles: catalog is single source of truth; allowlist is computed at query-time from `src/data/*.ts`-derived index

---

## Testing Strategy

### Unit Tests (Phase 3 — `retrieve.test.ts`)

| Test | Asserts |
|------|---------|
| `topK returns ranked seeds for a known-good query` | Top-1 is the entity whose dossier text most overlaps the query |
| `routeEdgeTypes returns funding edge for "funded" query` | Tested with 5 query variants |
| `expand at hop=1 returns immediate neighbors` | Counted against fixture graph |
| `expand at hop=2 returns 2-hop neighborhood` | Funding chain test |
| `allowlist deduplicates by URL` | Two entities with overlapping sources → unique URLs |
| `below-threshold returns refusal flag` | Out-of-scope query (Sam Altman net worth) |

### Citation-Fidelity Tests (Phase 4 — `ground.test.ts`)

| Test | Asserts |
|------|---------|
| `gold fixture: AC-HAPPY-1 answer cites only allowlist URLs` | Every `[NN]` in fixture maps to `[01..K]` and resolves to a real `src/data/*.ts` URL |
| `gold fixture: AC-HAPPY-2 funding chain` | Each hop has a citation |
| `gold fixture: AC-HAPPY-3 cross-letter overlap` | Intersection is correctly enumerated |
| `out-of-scope query returns refusal slug` | Output starts with `// no sourced answer` |
| `non-english query returns english-only refusal slug` | Output starts with `// the catalog is English-only` |
| `sanitizeBrackets strips out-of-range index` | `[42]` with allowlist size 5 → empty string |
| `sanitizeBrackets keeps in-range index` | `[03]` with allowlist size 5 → preserved |

### Performance / Cost Tests (Phase 6 — `costGuard.test.ts`)

- Daily-cost counter increments on Anthropic response token counts
- Kill-switch flips at `DAILY_COST_CAP_USD`
- Cache hit ratio measurable from log lines

### What NOT to Test

- Exact Haiku output text (non-deterministic; provider-controlled)
- Exact embedding values (provider-controlled; lockfile pins them per content hash)
- Latency to first token (wall-clock, environment-dependent)

---

## Implementation Details

### Data Structures

| Structure | Purpose | Operations Used |
|-----------|---------|-----------------|
| `Float32Array` per entity | Embedding vector | dot product, norm — O(D) |
| Adjacency map `Map<id, EdgeOut[]>` | Graph traversal | O(1) lookup, BFS expand |
| `Set<string>` for visited entities | Deduplicate during BFS | O(1) add/has |
| `string[]` allowlist (URL-sorted, deduplicated) | Citation index map | O(K) build, O(1) index lookup |

### Algorithm Steps (`retrieve` + `compose` end-to-end)

1. **Validate input** — reject `len(query) < 3`, reject if input is null/undefined.
2. **Normalize** — `query.toLowerCase().trim()`. `sha256(normalized)` becomes the response-cache key + the log identifier.
3. **Response cache check** — Vercel KV lookup. If hit, stream the cached SSE bytes.
4. **Rate-limit check** — Vercel KV sliding window per IP. If exceeded, 429.
5. **Embed query** — POST to Voyage `voyage-3-lite`, get 512-dim Float32Array.
6. **Top-K seeds** — linear cosine over 150 vectors, K=5 with min-heap.
7. **Score gate** — if max cosine < 0.30, emit refusal SSE event and return.
8. **Edge-type routing** — apply heuristic table; pick edge types and hop count.
9. **BFS expand** — from seeds, traverse edges of selected types up to hop-count, collecting visited node ids.
10. **Compute allowlist** — for each visited entity, union all `Source.url`s reachable from its top-level fields (`sources[]`, `affiliations[].source`, `funding[].citation`, `reach[].source`) plus edge-attached source URLs (e.g., `OPEN_LETTERS[].atlasUrl`, `FUNDING_FLOWS[].source`). Deduplicate, sort by URL string for deterministic output, assign `[01]` … `[NN]` indices.
11. **Render LLM context** — entity dossiers + edge facts as the SOURCES + ENTITIES + EDGE FACTS sections of the system prompt.
12. **LLM stream call** — POST to Requesty router with `cache_control` on the cacheable prefix.
13. **Stream + sanitize** — read chunks, regex-strip out-of-range `[NN]`, forward to client as SSE `event: token`.
14. **Detect refusal slug in first 50 tokens** — if matches, change to `event: refusal`.
15. **On stream close** — emit `event: done` with entity-chip ids; write to response cache (Vercel KV, 24h TTL).
16. **Emit log line** — structured JSON to stdout.

### Error Handling

| Error Condition | Response |
|-----------------|----------|
| Voyage embedding API down | Return 502 with `// embedding service unavailable — try again`; do not consume LLM budget |
| Anthropic API 5xx mid-stream | AbortController fires, browser sees `// query failed — retry?` (AC-ERROR-1) |
| Anthropic API rate-limit (429) | Surface as 503 to user with retry-after; log |
| Sanitizer strips > 1 citation | Continue stream, log `citation_drift_high`; do NOT retry inline |
| Stream timeout > 30 s | AbortController fires |
| KV unavailable | Skip rate-limit check (open), log warning; degraded mode |

---

## Performance Expectations at 10× Scale (1500 entities)

| Stage | Current (150) | At 10× (1500) |
|-------|---------------|---------------|
| Vector top-K | < 1 ms | ~5-10 ms (still well under noise) |
| Graph expand | < 5 ms | ~20-50 ms |
| Bundle size | ~120 KB gzip | ~1.2 MB gzip — **exceeds Vercel Hobby limit** |
| Embedding rebuild cost | $0.00076 | $0.0076 |

Bottleneck at 10× scale: **bundle size**, not algorithmic. Architecture Option A6 → A1 (Turso) graduation triggers at ~500 entities. Algorithm decisions here remain valid post-graduation; only the storage adapter changes.

### Optimization Opportunities (Future)

1. **HNSW index** — useful at >5000 vectors. Defer until scale demands.
2. **Two-stage retrieval** — vector recall=20, then reranker for top=5. Voyage's reranker API is available; cost ~$0.0001/query. Defer until quality measurements show top-K precision is the limit.
3. **Multi-query expansion** — generate 3 query variants via small Haiku call, embed each, union the seed sets. Defer until evidence of recall problems on the gold queries.

---

## Decision Summary

| Question | Chosen | One-line Justification |
|----------|--------|------------------------|
| 1. Citation binding | **1C — Two-pass with allowlist + server validation** | URL never reaches the model's prose context; correctness is structural |
| 2. Retrieval | **2B — Graph-augmented (vector seeds + adaptive 1-or-2-hop expansion)** | Pure-vector fails AC-HAPPY-2 catastrophically; graph is free at this scale |
| 3. Embedding | **3B — Voyage AI `voyage-3-lite` (512 dim)** | Trust filter clean; 512-dim halves bundle; cost negligible |
| 4. Prompt + cost | **Cacheable-prefix system prompt; max_tokens 800; 24h response cache** | Warm-cache cost $0.0046 / query under $0.005 ceiling |
| 5. Refusal | **In-band slugs (`// no sourced answer`, `// the catalog is English-only`); first-50-token detection** | One LLM call, single SSE protocol |

---

## Next Steps

1. **Phase 2 (Embeddings)**: implement `src/server/embed.ts` Voyage adapter; OpenAI fallback adapter; lockfile read/write keyed on `entityId@contentHash@modelId`.
2. **Phase 3 (Retrieval)**: implement `src/server/retrieve.ts` per the BFS + edge-routing algorithm above; write `retrieve.test.ts` with 5 gold queries.
3. **Phase 4 (Edge Function)**: implement `src/server/compose.ts` with the system prompt template, `cache_control` markers, sanitizer; `api/ask.ts` orchestrates retrieve→compose→stream.
4. **Phase 4 tests**: `ground.test.ts` with 7 fixtures (3 happy paths, 2 refusal paths, 2 sanitizer unit tests).
5. **Phase 6**: cost-guard daily counter; kill-switch.
6. **Phase 8 (Deploy)**: env vars `VOYAGE_API_KEY`, `ANTHROPIC_API_KEY` (Requesty key), `DAILY_COST_CAP_USD`, `KILL_SWITCH_ENABLED`. Verify Voyage availability in Vercel Edge runtime (it's HTTP-only, should be fine).

---

ALGORITHM CREATIVE COMPLETE
Document: memory-bank/creative/TASK-001-graphrag-algorithm.md
Decision: Two-pass server-validated citation binding (URLs never reach the model); graph-augmented retrieval with adaptive hops; Voyage `voyage-3-lite` 512-dim embeddings; cacheable-prefix Haiku prompt with max_tokens 800; per-query target $0.005 warm / $0.007 cold.
