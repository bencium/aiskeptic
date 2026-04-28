# Product Roadmap

## Summary

- **Total Features**: 1
- **Active Version**: next (planning)
- **Released Versions**: 0

## Versions

### next (Planning)

- **Status**: planning
- **Description**: Backlog for future features
- **Features**:
  - FEAT-001: GraphRAG queryable dataset [Level 4] — planned, high priority

## Features

### FEAT-001: GraphRAG queryable dataset

- **Version**: next
- **Status**: planned
- **Priority**: high
- **Complexity**: Level 4
- **Description**: Turn the static catalog (`src/data/*.ts`) into a knowledge graph + vector index that answers natural-language queries grounded in the existing `Source` citations. Example queries: "which x-risk signatories are also funded by FLI?", "show me the funding chain from Open Philanthropy to MIRI", "who appears in both the FLI Pause letter and the CAIS statement, and what's their primary cluster?". Architecture intent: full GraphRAG — graph store + vector DB + Edge Function for LLM composition (per project policy: Haiku-first via Requesty router, prompt caching, no API keys in browser bundle). Storage-stack preference: free / SQLite-leaning (final choice — e.g., libSQL/Turso, Cloudflare D1 + sqlite-vec, Supabase + pgvector, Kuzu — to be made in `/banyan-creative`). Every answer must surface the underlying `Source` citations from the catalog; the sourcing rule is non-negotiable.
- **Linked Tasks**: TASK-001 (PLAN / PLANNING)
- **Branch**: feature/FEAT-001-graphrag-queryable-dataset
- **Created**: 2026-04-28

#### Open architectural questions for `/banyan-creative`

- **Storage / index**: libSQL/Turso (multi-maintainer, US, VC-backed) vs Cloudflare D1 + sqlite-vec (sqlite-vec is single-maintainer — flag per project trust policy) vs Supabase + pgvector (pgvector is single-maintainer — same flag) vs Kuzu (embedded graph DB, multi-maintainer, Canada). Project policy requires multi-maintainer / institutional backing — pgvector and sqlite-vec deserve explicit risk acceptance if chosen.
- **Indexing pipeline**: build-time precompute vs on-demand vs hybrid (graph precomputed, embeddings recomputed only on data changes).
- **Embeddings**: provider choice (Voyage, Cohere, OpenAI `text-embedding-3-small`, or open-weights via local script); license / cost / dimensionality.
- **Edge Function host**: Vercel / Cloudflare Workers / Supabase Edge Functions / Fly.io.
- **Retrieval strategy**: pure vector vs graph-traversal-augmented vs query-router (LLM picks).
- **Grounding / citation layer**: how to guarantee every claim in an answer maps back to a `Source` from the catalog (no hallucinated citations).
- **Auth posture**: public-facing query endpoint without login spends Anthropic credits — gate behind login or rate-limit per IP / per session.
- **Query UI**: extend `CommandPalette` (current Cmd+K) vs new dedicated tab vs slide-over result panel.
- **Cost discipline**: per `~/.claude/CLAUDE.md` — Haiku-first, prompt caching with `cache_control`, response cache with TTL, conservative `max_tokens`, log inputs/outputs for iteration.
