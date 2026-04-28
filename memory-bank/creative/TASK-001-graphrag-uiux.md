# UI/UX Decision: GraphRAG Answer Surface

**Created**: 2026-04-28
**Status**: DECIDED
**Decision Type**: UI/UX

---

## User Context

### Target Users

- **Primary**: AI-discourse researcher — academic, think-tank analyst, AI-governance journalist. Uses the catalog for sourced claims, cross-cluster actor mapping, and citation-ready research. Fluent with Cmd+K; will learn a new keybinding if it is discoverable. Needs: long-form readable answers, verifiable citation links, entity-chip navigation that drops them straight into the existing detail drawer.
- **Secondary**: AI-skeptical general reader. Uses the app episodically; needs a single visible affordance ("Ask") and a clean, non-intimidating answer surface. Will not memorise `?` shortcut on first visit; the header button is their entry.

### User Goals

1. Ask a natural-language question and receive a grounded, citable answer without switching tabs or correlating four views mentally.
2. Verify every factual claim by clicking a citation link that opens the underlying source URL in a new tab.
3. Navigate to a named entity's full detail drawer directly from the answer, without going back to the main tab.
4. Know immediately whether the system has enough catalog material to answer the question — or not.

### Use Cases

| Use Case | User | Goal | Frequency |
|----------|------|------|-----------|
| Graph-traversal query ("who funded FLI signatories?") | Researcher | Map institutional networks | High |
| Funding chain query ("OP to MIRI path") | Researcher | Trace multi-hop funding | Medium |
| Cross-letter overlap query | Researcher | See actor intersections | Medium |
| Quick fact check ("is X in cluster Y?") | Reader | Verify a claim | High |
| Out-of-scope probe ("Sam Altman net worth") | Both | Tests trust / boundary | Low |

### Constraints

- **Devices**: Desktop-primary (≥768px is the "normal" experience); mobile must be functional, not optimized.
- **Accessibility**: WCAG 2.1 AA aspirational. `aria-live="polite"` on streamed content mandated by AC-A11Y. Keyboard navigation through citations and entity chips required.
- **Existing Patterns**: Force-dark hex palette, `Sheet` slide-over from `EntityDetail.tsx`, `CommandDialog` from `CommandPalette.tsx`, `[NN]` citation style at `EntityDetail.tsx:214–215`, monospace slugs throughout. All must be matched, not diverged from.
- **Contrast**: All palette colors pass WCAG AA on their backgrounds. `#a8abb3` on `#0d0e10` = 8.41:1 (passes). No color change needed.

---

## User Flow

### Flow Diagram

```
[Any tab] → [Press ? or click header Ask button]
                  |
                  v
         [CommandPalette opens in query mode]
         [Input: placeholder "Ask anything — answers cite the catalog…"]
                  |
                  v (user types query and presses Enter)
                  |
              [Palette closes]
                  |
                  v
         [QuerySheet slides in from right]
         [Loading state: "// retrieving…" dots]
                  |
                  v (first stream token arrives < 2s)
         [Answer streams token-by-token, cursor ▌ at end]
                  |
                  v (stream closes)
         [Cursor disappears, "// done" flashes briefly]
         [Entity chips render below answer]
         [Citation footer list renders below chips]
                  |
              +---------+
              |         |
      [User clicks     [User clicks entity chip]
       [NN] citation]         |
              |        [setSelectedEntity() called]
              v        [EntityDetail drawer opens]
      [window.open source URL]
              |
         [User presses Esc OR clicks X]
              |
         [Sheet closes, returns to previous tab state]
```

### Flow Description

1. **Entry**: `?` keypress (from anywhere) or header "Ask" button click opens the palette in query mode.
2. **Query**: User types a full question; `Cmd+K` still works for browse mode (unchanged).
3. **Submit**: `Enter` closes the palette and opens the `QuerySheet`; the retrieval + LLM call starts immediately.
4. **Loading**: Sheet is visible with a "retrieving" state before the first token arrives.
5. **Streaming**: Answer text flows in; cursor `▌` marks the live position; `[NN]` citations appear inline as the LLM emits them.
6. **Completion**: Cursor gone; entity chips and full citation footer appear.
7. **Verification**: User clicks `[NN]` to open source, or clicks entity chip to open `EntityDetail` drawer alongside the sheet.
8. **Exit**: `Esc` or `X` button closes the sheet.

### Error States

| Error | Cause | User Recovery |
|-------|-------|---------------|
| "I don't know" response | Retrieval returns below-threshold results | Read the canonical refusal copy; see the "what the catalog covers" link |
| Stream timeout >30s | LLM/network stall | Auto-abort, show `// query failed — retry?` with Retry button |
| 429 rate-limit | Per-IP limit exceeded | Copy: `// rate limit reached — try again in N minutes` |
| 503 kill-switch | Daily cost cap hit | Copy: `// service paused for today` with contact link |
| Malformed / empty query | Validation failure | No network call, input shake, hint copy |
| Non-English query | LLM refusal | Graceful copy: `// the catalog is English-only — try your question in English` |

---

## Options Explored

### Option A: In-Palette Answer (modal stays open, answer below input)

- **Approach**: The `CommandDialog` expands downward below the `CommandInput` to render the streaming answer. The palette never closes on submit; instead the results list hides and an answer region appears.
- **Wireframe (desktop)**:
  ```
  ┌──────────────────────────────────────────────────────┐
  │  ? Ask anything — answers cite the catalog…         │
  ├──────────────────────────────────────────────────────┤
  │  Answer text streams here. Entities named inline      │
  │  as [01] citations appear as the LLM emits them.     │
  │  Long answers scroll inside a max-h region.          │
  │                                                      │
  │  [FLI][MIRI][Open Philanthropy]      entity chips    │
  ├──────────────────────────────────────────────────────┤
  │  [01] Pause Letter — FLI  [02] 990 Filing — MIRI    │
  └──────────────────────────────────────────────────────┘
  ```
- **Wireframe (mobile)**:
  ```
  ┌────────────────────────────┐
  │  ? Ask anything…          │
  ├────────────────────────────┤
  │  Answer streams (scrolls) │
  │  [FLI][MIRI]              │
  ├────────────────────────────┤
  │  [01] Pause Letter        │
  └────────────────────────────┘
  ```
- **User Flow**: User stays in the modal; the input is locked during streaming; Esc aborts. The modal is dismissed after the user reads.
- **Pros**:
  - No additional component needed; `CommandDialog` already exists.
  - "Stay in the box" keeps cognitive overhead low for short answers.
  - Matches the interaction model of chat UIs users have seen.
- **Cons**:
  - `CommandDialog` (`cmdk`) is not designed to hold a long scrollable text region — it requires non-trivial hacks to disable the default item-list scrolling behavior and expand vertically.
  - Citation list + entity chips below the answer in a fixed-width modal is cramped: the modal is ~560px wide and the dialog is capped at ~60vh. Long answers overflow awkwardly.
  - The modal blocks the underlying catalog view entirely. User cannot see the entity graph while reading the answer — losing the spatial context that makes the catalog useful.
  - Closing the palette to return to browse mode is a state reset — if the user wants to re-read the answer, they re-submit.
  - Keyboard: Tab through citations inside a modal that was designed for arrow-key list navigation is ambiguous UX.
- **Usability**: Medium
- **Accessibility**: Medium (focus trap inside dialog is correct; but `aria-live` inside a `CommandDialog` interacts poorly with `cmdk`'s own announcements)
- **Implementation Complexity**: High (cmdk internals fight the layout)

---

### Option B: Slide-Over Sheet (palette closes on submit, Sheet opens from right)

- **Approach**: On `Enter`, the `CommandPalette` closes and a new `QuerySheet` component (using the same `Sheet` / `SheetContent` primitive from `EntityDetail.tsx`) slides in from the right. The `QuerySheet` owns the full answer rendering: streaming text, `[NN]` inline citations, entity chip footer, citation footer list. The underlying tab content is still visible to the left.
- **Wireframe (desktop ≥768px)**:
  ```
  ┌──────────────────────────────────┬───────────────────────────┐
  │                                  │  // QUERY                 │
  │  [Existing tab content —         │  ─────────────────────    │
  │   Network Graph / Table / etc.   │  Who are FLI-funded       │
  │   still fully visible]           │  x-risk signatories?      │
  │                                  │  ─────────────────────    │
  │                                  │  Max Tegmark [01],        │
  │                                  │  Stuart Russell [02],     │
  │                                  │  and 4 others signed the  │
  │                                  │  FLI Pause Letter [03]    │
  │                                  │  and received FLI         │
  │                                  │  grants [04]. ▌           │
  │                                  │  ─────────────────────    │
  │                                  │  [Max Tegmark][S. Russell] │
  │                                  │  ─────────────────────    │
  │                                  │  [01] Pause Letter — FLI  │
  │                                  │  [02] 990 Filing 2022     │
  │                                  │  [03] ...                 │
  └──────────────────────────────────┴───────────────────────────┘
  ```
- **Wireframe (mobile <768px)**:
  ```
  ┌────────────────────────────┐
  │  // QUERY                  │
  │  Who are FLI-funded…      │
  │  ────────────────────      │
  │  Max Tegmark [01], …      │
  │  (full-width, scrollable) │
  │  ────────────────────      │
  │  [Max Tegmark]            │
  │  ────────────────────      │
  │  [01] Pause Letter        │
  └────────────────────────────┘
  ```
  On mobile the Sheet takes full width (`w-full`) matching the existing `EntityDetail` mobile behavior.
- **User Flow**: palette closes; sheet opens. User reads the answer on the right while the catalog tab is visible on the left. They can click entity chips to open `EntityDetail` (which stacks on top of the sheet on desktop, or replaces it on mobile). The sheet dismisses with `Esc` or the `X` button. A "New question" button re-opens the palette.
- **Pros**:
  - Exact same pattern as `EntityDetail.tsx` — zero new mental model; the app already trains users to expect a right-side slide-over.
  - Full vertical scroll room for long answers + citation footer list without any layout hacks.
  - Tab content remains visible; user sees the network graph while reading who "amplified" something — spatial context preserved.
  - `Sheet` already handles focus trap, `Esc` dismiss, and `aria-modal` correctly.
  - Component can be self-contained (`QuerySheet.tsx`, ~250 lines) with a clean props interface.
  - `EntityDetail` can layer on top of the query sheet on desktop (both sheets open simultaneously) — the catalog navigation continues to work.
- **Cons**:
  - User must re-open the palette to ask a follow-up (acceptable since v1 is single-shot Q&A only).
  - Sheet overlay partially obscures the underlying view on mobile.
  - One extra keypress compared to "stay in the modal."
- **Usability**: High
- **Accessibility**: High (Sheet provides correct focus trap + `aria-modal`; `aria-live` on the answer region is straightforward)
- **Implementation Complexity**: Low (identical pattern to `EntityDetail.tsx`, reuses same primitives)

---

### Option C: New "Ask" Tab in the Tab Bar

- **Approach**: A ninth tab "Ask" is added to the `App.tsx` tab strip. The answer surface renders as a full-page tab.
- **Wireframe (desktop)**:
  ```
  [Network Graph][Index][Funding][Narratives][Why][Map][Timeline][Signatories][Ask]
  ┌──────────────────────────────────────────────────────┐
  │  Ask the catalog                                     │
  │  [ input ] [Submit]                                  │
  │                                                      │
  │  Answer renders here ...                             │
  └──────────────────────────────────────────────────────┘
  ```
- **Pros**:
  - Persistent surface; query history visible without re-opening anything.
  - No overlay; full real estate.
- **Cons**:
  - Dilutes an already 8-tab navigation. Tab strip overflows on mobile and even on ~1024px desktop.
  - Breaks discoverability parity with `Cmd+K` — users who use the keyboard shortcut arrive somewhere different to users who click the tab.
  - Navigation to the Ask tab requires leaving the current tab — user loses spatial context.
  - The feature is "find things in the catalog" not "visit a different view"; a tab implies a persistent browsable view, which this is not.
  - The `?` shortcut and header button then navigate to a different tab — tripling the mental model of "how do I ask a question."
- **Usability**: Low
- **Accessibility**: Medium
- **Implementation Complexity**: Low (tab is easy to add, but the tradeoffs make it wrong)

---

### Option D: Inline Overlay Banner (answer expands below the tab strip)

- **Approach**: On submit, an answer panel slides down from below the tab strip, pushing content down. The answer occupies a fixed-height band across the full width. The underlying tab content collapses or scrolls below.
- **Pros**: Answer is always visible without a modal or side-panel; nothing is obscured.
- **Cons**: Catastrophically disruptive to the network graph SVG layout (force simulation recomputes on height change). Unusual interaction pattern for this type of tool. Citation footer list requires horizontal wrapping in a narrow band. `EntityDetail` drawer then overlaps the band awkwardly. Not a real design pattern for an LLM answer surface.
- **Verdict**: Eliminated immediately. Implementation cost is high and the UX regression on the NetworkGraph view alone disqualifies it.

---

## Evaluation Matrix

| Criteria | Option A: In-Palette | Option B: Slide-Over Sheet | Option C: New Tab | Option D: Inline Banner |
|----------|---------------------|---------------------------|-------------------|------------------------|
| Usability | Medium | High | Low | Low |
| Accessibility | Medium | High | Medium | Low |
| Consistency with existing patterns | Low | High | Medium | Low |
| Responsiveness | Medium | High | Medium | Low |
| Implementation Complexity | High (cmdk hacks) | Low (reuse Sheet) | Low | High |
| Spatial context preserved | No | Yes | No | Partial |

---

## Decision

**Chosen**: Option B — Slide-Over Sheet (`QuerySheet.tsx`), patterned identically on `EntityDetail.tsx`

### Rationale

The `EntityDetail` slide-over is the already-established pattern for "more detail about something in the catalog." A query answer is exactly that: more detail, assembled on demand. Users who have used `EntityDetail` already have the mental model. The Sheet primitive provides correct focus trapping, `aria-modal`, `Esc`-to-close, and full vertical scroll for free. Spatial context (seeing the network graph while reading the answer) is preserved on desktop. Implementation is a new `QuerySheet.tsx` file of ~250 lines reusing identical primitives — no framework contortion.

Option A fails because `cmdk` internals fight a scrollable text region, and blocking the catalog view removes the spatial context that makes the answer meaningful. Option C fails because adding a ninth tab dilutes navigation and changes the mental model of the `?` shortcut. Option D is disqualifying due to NetworkGraph layout disruption.

### Trade-offs Accepted

- Users must press `?` again to ask a follow-up question (acceptable: v1 is single-shot Q&A; multi-turn is explicitly out of scope).
- On mobile, the sheet takes full width and obscures the tab content. This is identical to the `EntityDetail` behavior, already accepted for the existing product.

---

## Design Specifications

### Layout

- **Desktop (≥768px)**: Sheet is `sm:max-w-xl` (matching `EntityDetail`). The tab content remains visible to the left. `EntityDetail` can stack on top if the user clicks an entity chip.
- **Mobile (<768px)**: Sheet is `w-full`, full-screen slide-over. Same as `EntityDetail` on mobile.

### Sheet Internal Layout

```
┌─────────────────────────────────────────────┐
│  [X close]                                  │
│  font-mono 11px tracking-[0.15em] #f59e0b   │
│  // QUERY                                   │
│  ─────────────────────────────────────────  │
│  [query text, 13px #808389]                 │
│  ─────────────────────────────────────────  │
│  // ANSWER                                  │
│  ─────────────────────────────────────────  │
│  [streamed answer body, 13px #d4d2cc,       │
│   leading-relaxed, [NN] inline citations]   │
│                      ▌  ← streaming cursor  │
│  ─────────────────────────────────────────  │
│  // ENTITIES MENTIONED (once stream done)   │
│  [chip][chip][chip]                         │
│  ─────────────────────────────────────────  │
│  // SOURCES                                 │
│  [01] Title — Publisher  [external icon]    │
│  [02] ...                                   │
│  ─────────────────────────────────────────  │
│  [Ask another question] button              │
└─────────────────────────────────────────────┘
```

### Key Components

| Component | Purpose | Behavior |
|-----------|---------|----------|
| `QuerySheet.tsx` | Slide-over answer surface | Controlled by `querySheetOpen` + `queryResult` state in `App.tsx` |
| `QuerySheet` header section | Shows the submitted query | Static text once submitted; `#808389` tertiary color |
| `StreamingAnswer` region | Renders tokens as they arrive | `aria-live="polite"`, `aria-atomic="false"` |
| Streaming cursor `▌` | Live position indicator | `aria-hidden="true"`, CSS `animate-pulse` |
| `[NN]` citation span | Inline citation links | `<a>` tag, opens source URL in new tab |
| Entity chip row | Footer list of touched entities | Rendered once stream closes; each calls `setSelectedEntity` |
| Citation footer | Full source list | Rendered once stream closes; mirrors `EntityDetail` sources section |
| "Ask another question" link | Re-entry point | Re-opens palette in query mode |

### Exact Tailwind Class Specifications

**Sheet container** (identical to `EntityDetail`):
```tsx
<SheetContent
  side="right"
  className="w-full sm:max-w-xl bg-[#0d0e10] border-l border-[#1f2125] text-[#e8e6e0] p-0 overflow-y-auto"
>
```

**Section dividers** (identical to `EntityDetail`'s `Section` component):
```tsx
<div className="px-6 py-5 border-b border-[#1f2125]">
  <div className="font-mono text-[11px] tracking-[0.15em] text-[#808389] uppercase mb-3">
    {label}
  </div>
  {children}
</div>
```

**Query display** (above the answer):
```tsx
<p className="text-[13px] text-[#808389] leading-relaxed italic">
  {submittedQuery}
</p>
```

**Answer body**:
```tsx
<div
  aria-live="polite"
  aria-atomic="false"
  className="text-[13px] text-[#d4d2cc] leading-relaxed"
>
  {/* rendered tokens + inline [NN] anchors */}
</div>
```

**Streaming cursor** (`aria-hidden`, decorative):
```tsx
<span
  aria-hidden="true"
  className="inline-block w-[7px] h-[14px] bg-[#f59e0b] opacity-80 animate-pulse align-middle ml-0.5"
/>
```
Note: Use a filled `<span>` block (not the `▌` Unicode glyph) so screen readers do not announce it as a character. The Unicode glyph must be wrapped in `aria-hidden="true"` if used.

**Inline `[NN]` citation links** (matches `EntityDetail.tsx:214–215`):
```tsx
<a
  href={source.url}
  target="_blank"
  rel="noopener noreferrer"
  aria-label={`Source ${index}: ${source.title}`}
  className="font-mono text-[10px] text-[#808389] hover:text-[#f59e0b] transition-colors tracking-wider"
>
  [{String(index).padStart(2, "0")}]
</a>
```

**Entity chips** (matched to `EntityDetail`'s connected-entities section):
```tsx
<button
  onClick={() => setSelectedEntity(entity)}
  className="flex items-center gap-1.5 bg-[#131518] border border-[#1f2125] rounded px-2 py-1 hover:border-[#2a2d33] transition-colors"
>
  <span className="h-1.5 w-1.5 rounded-full" style={{ background: cluster.color }} />
  <span className="text-[12px] text-[#e8e6e0]">{entity.name}</span>
  <ArrowUpRight className="h-3 w-3 text-[#808389]" />
</button>
```

**Citation footer list** (full citation row, matches `EntityDetail.tsx:208–226`):
```tsx
<a
  href={source.url}
  target="_blank"
  rel="noopener noreferrer"
  className="group flex items-start gap-2 text-[12px] text-[#a8abb3] hover:text-[#f59e0b] transition-colors"
>
  <span className="font-mono text-[10px] text-[#808389] mt-0.5 shrink-0 group-hover:text-[#f59e0b]/60">
    [{String(i + 1).padStart(2, "0")}]
  </span>
  <span className="leading-relaxed">
    {source.title}
    {source.publisher && <span className="text-[#808389]"> — {source.publisher}</span>}
    <ExternalLink className="inline h-3 w-3 ml-1 opacity-60" />
  </span>
</a>
```

**"Ask another question" re-entry button**:
```tsx
<button
  onClick={onReopenPalette}
  className="font-mono text-[11px] tracking-wider text-[#f59e0b] border border-[#f59e0b]/40 hover:bg-[#f59e0b]/10 rounded px-2.5 py-1 transition-colors"
>
  // ask another question
</button>
```

**Header "Ask" button** (next to existing `⌘K search` button in `Header.tsx`):
```tsx
<button
  onClick={onOpenAsk}
  className="ml-2 flex items-center gap-1.5 border border-[#1f2125] hover:border-[#2a2d33] rounded px-2 py-1 text-[#a8abb3] hover:text-[#f59e0b] transition-colors"
>
  <Sparkles className="h-3 w-3" />
  <span>Ask</span>
  <kbd className="bg-[#1f2125] rounded px-1 text-[10px] text-[#e8e6e0]">?</kbd>
</button>
```
Place immediately before the existing search button (or after it — after is preferred so the reading order is search → ask, matching general convention).

---

## Streaming UX Decisions

### Cursor

**Chosen**: A filled amber rectangle `<span>` with `animate-pulse`, not the `▌` Unicode glyph.

**Rationale**: The glyph is a real Unicode character that screen readers announce as "lower one eighth block" or similar noise. A styled `<span aria-hidden="true">` is purely visual; `aria-live` announces the actual answer text without cursor noise. The amber pulse is consistent with the `#f59e0b` accent used throughout.

**Class**: `inline-block w-[7px] h-[14px] bg-[#f59e0b] opacity-80 animate-pulse align-middle ml-0.5`
**Visibility**: Rendered only while streaming; removed from DOM when stream closes.

### Citation Insertion Order

**Chosen**: `[NN]` citations render inline as the LLM emits them; the full citation footer list renders only when the stream closes.

**Rationale**: The stream delivers citations as part of the prose — stripping them until the end would break the reading flow. However, expanding the full footer with title/publisher/URL for each citation mid-stream would cause layout jank as the answer scrolls. Inline `[NN]` anchors are visually lightweight; the footer list is a one-time render at completion.

**Implementation note**: The streaming parser must track which `[NN]` numbers have appeared so the footer list can be built in order. The footer list should sort by numeric order `[01]`, `[02]`, … even if the LLM emitted them out of order. Duplicates (same citation number appearing twice in prose) are deduplicated in the footer.

### Loading State Before First Token

**Chosen**: `// retrieving…` with a three-dot animated ellipsis in font-mono, displayed from the moment the sheet opens until the first token arrives.

```tsx
<div className="flex items-center gap-2 text-[#808389]">
  <span className="font-mono text-[11px] tracking-wider">// retrieving</span>
  <span className="font-mono text-[11px] text-[#808389] animate-pulse">...</span>
</div>
```

No skeleton/shimmer — skeletons imply a known layout shape. The answer length is unknown; a skeleton would lie about the shape. Dots are honest about "something is happening."

### Long-Running Indicator (>12s)

**Chosen**: After 12 seconds with no stream completion, the dot row changes to `// still thinking…` without any additional UI chrome. At 30s, the fetch is aborted and the error state renders.

```tsx
// After 12s, replace the retrieval dots with:
<span className="font-mono text-[11px] text-[#808389]">// still thinking…</span>
```

No progress bar, no countdown. A countdown increases anxiety; a progress bar implies knowable progress. "Still thinking" is honest and calm.

### Cancel Control

**Chosen**: `Esc` key aborts the in-flight fetch via `AbortController.abort()` and clears the answer surface, returning the sheet to an empty query state. A small `// cancelled` message displays for 1.5s then clears.

Additionally, show a `// stop` link while streaming:
```tsx
<button
  onClick={abort}
  className="font-mono text-[10px] text-[#808389] hover:text-[#f59e0b] transition-colors"
  aria-label="Stop generating answer"
>
  // stop
</button>
```

---

## Empty State & Error State Decisions

### "I Don't Know" / No-Answer State

**Chosen**: A visually distinct "refusal block" using a left-border accent to distinguish it from a normal answer.

```tsx
<div className="border-l-2 border-[#2a2d33] pl-4 text-[13px] text-[#808389] leading-relaxed">
  <span className="font-mono text-[11px] tracking-[0.15em] text-[#808389] block mb-2">
    // no sourced answer
  </span>
  The catalog doesn't have sourced material to answer this.{" "}
  <button onClick={onShowAbout} className="text-[#f59e0b] hover:underline">
    See what the catalog covers.
  </button>
</div>
```

The left-border + `// no sourced answer` slug distinguishes this from a normal answer without an alarming red color (which would imply an error, not a principled refusal). The `#2a2d33` border is the same as the card border color — understated. The user understands this is a deliberate "I don't know," not a broken call.

If the retrieval layer returned partial results below threshold, a sub-section lists them:
```tsx
<div className="mt-3 text-[12px] text-[#808389]">
  <span className="font-mono text-[10px] tracking-wider">// related entities (below confidence threshold)</span>
  <div className="flex flex-wrap gap-1.5 mt-2">{chips}</div>
</div>
```

### 429 Rate-Limit State

```tsx
<div className="border-l-2 border-[#f59e0b]/40 pl-4">
  <span className="font-mono text-[11px] tracking-[0.15em] text-[#f59e0b] block mb-1">
    // rate limit reached
  </span>
  <p className="text-[13px] text-[#a8abb3]">
    Too many queries from this device — try again in a few minutes.
  </p>
</div>
```

### 503 Kill-Switch State

```tsx
<div className="border-l-2 border-[#808389]/40 pl-4">
  <span className="font-mono text-[11px] tracking-[0.15em] text-[#808389] block mb-1">
    // service paused
  </span>
  <p className="text-[13px] text-[#a8abb3]">
    The query service is paused for today. Try again tomorrow or{" "}
    <a href="mailto:..." className="text-[#f59e0b] hover:underline">contact the maintainer</a>.
  </p>
</div>
```

### Network / 5xx Error State (AC-ERROR-1)

Matches the existing `// FILTER ACTIVE` banner style per AC-ERROR-1:
```tsx
<div className="border-l-2 border-[#808389]/40 pl-4">
  <span className="font-mono text-[11px] tracking-[0.15em] text-[#808389] block mb-1">
    // query failed — retry?
  </span>
  <button
    onClick={onRetry}
    className="font-mono text-[11px] tracking-wider text-[#f59e0b] border border-[#f59e0b]/40 hover:bg-[#f59e0b]/10 rounded px-2.5 py-1 mt-2"
  >
    RETRY
  </button>
</div>
```

### Non-English Query Refusal

This is a normal answer (not an error block) because the LLM responded successfully:
```
// The catalog is English-only. Try your question in English.
```
Rendered as the streaming answer text itself, in `#d4d2cc`, no special styling. The monospace slug prefix establishes the voice.

### Malformed / Empty Query (AC-ERROR-2)

No sheet opens. The `CommandPalette` input field shakes (`animate-shake` keyframe) and a hint line appears below the input:
```tsx
<p className="font-mono text-[10px] text-[#808389] px-3 pb-2">
  ask a full question — try "who funds MIRI?"
</p>
```
The shake must be implemented as a CSS animation, not via a `setTimeout` delay that could conflict with streaming state.

---

## Accessibility Requirements

### WCAG Contrast Verification (computed)

All palette colors pass WCAG 2.1 AA on their actual backgrounds:
- `#a8abb3` on `#0d0e10`: **8.41:1** — PASS AA (min 4.5:1 for normal text)
- `#e8e6e0` on `#0d0e10`: **15.47:1** — PASS AA
- `#808389` on `#0d0e10`: **5.08:1** — PASS AA
- `#a8abb3` on `#131518`: **7.96:1** — PASS AA
- `#a8abb3` on `#1f2125`: **7.02:1** — PASS AA

No color changes required. The `productBrief.md` concern about `#a8abb3 on #0d0e10` was based on an un-audited estimate; it passes with significant margin.

### aria-live Region

```tsx
<div
  role="region"
  aria-label="Query answer"
  aria-live="polite"
  aria-atomic="false"
>
  {/* streamed tokens rendered here */}
</div>
```

`aria-atomic="false"` is correct: the region accumulates; screen readers should announce additions, not re-read the whole region on each token. The streaming cursor `<span aria-hidden="true">` is excluded from the live region's text content.

Screen reader announcement strategy:
- Before first token: the `// retrieving…` span is inside a separate `aria-live="status"` region so it is announced without repeating on every token update.
- Citation additions: each `[NN]` anchor added to the live region is announced inline as the text flows. An additional `aria-live="polite"` count announcement is NOT used (it would be too noisy during streaming).
- On stream close: a visually-hidden `<span aria-live="polite">` announces "Answer complete. N citations added." once.

```tsx
<span className="sr-only" aria-live="polite">
  {streamDone ? `Answer complete. ${citationCount} citation${citationCount === 1 ? "" : "s"} added.` : ""}
</span>
```

### Keyboard Navigation

| Key | Action |
|-----|--------|
| `?` (Shift+/) | Opens palette in query mode (from anywhere in the app) |
| `Esc` (in palette) | Closes palette, no action |
| `Enter` (in palette query mode) | Submits query, closes palette, opens sheet |
| `Esc` (in sheet, streaming) | Aborts fetch, clears answer |
| `Esc` (in sheet, complete) | Closes sheet |
| `Tab` | Focus traversal: X button → answer region → entity chips → citation links → "Ask another" |
| `Enter` on entity chip | Opens `EntityDetail` drawer |
| `Enter` on citation link | Opens source URL in new tab |

Tab order within the sheet must be managed explicitly. The `SheetContent` from Radix already provides a focus trap; the internal tab order is determined by DOM order, which should match the visual order (header → query display → answer → chips → citations → "ask another").

### Focus Management

- When the sheet opens: focus moves to the `SheetContent` (Radix handles this automatically via `autoFocus`).
- When the sheet closes: focus returns to the element that triggered the query (the "Ask" header button if clicked, or a sentinel element if triggered by `?` shortcut).
- The `X` close button in the sheet header must be focusable and have `aria-label="Close query answer"`.

### Screen Reader Notes

- The streaming cursor `<span>` must carry `aria-hidden="true"` and must NOT contain the `▌` glyph as text content (use CSS `content` or a styled block instead of the character).
- Entity chips must have an accessible name: `aria-label={entity.name + " — open entity detail"}`.
- Citation links: `aria-label={`Source ${index}: ${source.title}`}` (the `[NN]` bracket text alone is meaningless to screen readers).

---

## Interactions Summary

| Trigger | Action | Feedback |
|---------|--------|----------|
| Press `?` from anywhere | Opens palette in query mode | Placeholder text changes to "Ask anything…" |
| Click header "Ask" button | Opens palette in query mode | Same |
| Press `Enter` in palette (valid query) | Submits; palette closes; sheet opens | Sheet slides in; `// retrieving…` appears |
| Press `Enter` (empty/single-char) | No submission | Input shake animation; hint copy |
| First token arrives | Answer starts streaming | Retrieval indicator replaced by streaming text |
| Stream in progress >12s | Indicator changes | `// still thinking…` |
| Press `Esc` during stream | AbortController.abort() | Sheet shows `// cancelled` for 1.5s |
| Stream closes | Completion state | Cursor disappears; entity chips + citation footer render; sr-only "complete" announcement |
| Click entity chip | Open EntityDetail drawer | Drawer slides in (both sheet + drawer visible on desktop) |
| Click `[NN]` citation | Open source URL | New tab (noopener noreferrer) |
| Click "Ask another question" | Re-open palette in query mode | Palette opens |
| Click X or press Esc (done) | Close sheet | Sheet slides out; focus returns |

---

## Responsive Behavior

| Breakpoint | Layout |
|------------|--------|
| < 640px | Sheet: `w-full`, covers tab content entirely. Entity chips wrap. Citation list is a single-column scroll. |
| 640px–767px | Sheet: `sm:max-w-xl` (same as EntityDetail). Tab content partially visible. |
| ≥ 768px | Sheet: `sm:max-w-xl`. Full tab content visible left of sheet. EntityDetail can stack on top if entity chip clicked. |

---

## Implementation Guidelines

### For Developers

1. Create `src/components/QuerySheet.tsx` (~250 lines). Props: `open: boolean`, `onOpenChange: (v: boolean) => void`, `query: string`, `onReopenPalette: () => void`, `setSelectedEntity: (e: Entity) => void`. The streaming state (`answer: string`, `status: "idle" | "loading" | "streaming" | "done" | "error"`, `citations: Source[]`, `entities: Entity[]`) lives inside `QuerySheet` using `useRef` for the `AbortController` and `useState` for display state.

2. Extend `CommandPalette.tsx` to accept a `mode: "browse" | "query"` prop and `onSubmitQuery: (q: string) => void` callback. When `mode === "query"`, pressing `Enter` calls `onSubmitQuery(inputValue)` instead of selecting a list item. The existing browse behavior is completely unchanged.

3. In `App.tsx`, add two new state variables: `querySheetOpen: boolean` and `pendingQuery: string`. The `?` keybind handler sets `mode` on the palette; on `onSubmitQuery`, set `pendingQuery` and `querySheetOpen(true)`.

4. The streaming fetch lives in `QuerySheet.tsx` via a `useEffect` triggered by the `query` prop changing (or a `key` prop reset). Use `AbortController` stored in a `useRef`. Cleanup the controller in the effect's teardown.

5. The streaming text parser must handle the `[NN]` pattern: whenever the accumulated text matches `\[(\d{1,2})\]`, replace it with a rendered `<a>` element pointing to the citation at that index from the citation list returned alongside the stream. The Edge Function must send citations as a structured JSON prefix before the text stream (SSE `event: citations` followed by `event: token` lines), OR send the citation map in the initial response headers/metadata.

6. The `// retrieving…` state must NOT use a `setTimeout`-based animation. Use a CSS keyframe or Tailwind `animate-pulse` — `setTimeout` inside a streaming effect is fragile and hard to cancel cleanly.

7. `QuerySheet` must be placed in `App.tsx` adjacent to `EntityDetail` in the render tree so both can be open simultaneously on desktop:
   ```tsx
   <EntityDetail ... />
   <QuerySheet ... />
   <CommandPalette ... />
   ```

8. The `?` keybind: `e.key === "?"` fires on Shift+/ on QWERTY keyboards. Add the handler in the same `useEffect` as the existing `Cmd+K` handler in `CommandPalette.tsx`. Guard against interfering with input fields: `if (document.activeElement?.tagName === "INPUT") return`.

### Component Structure

```
src/components/
├── CommandPalette.tsx        (extend: mode prop, onSubmitQuery callback, query-mode input)
├── Header.tsx                (extend: onOpenAsk prop, Ask button with Sparkles icon)
├── QuerySheet.tsx            (new: slide-over answer surface, ~250 lines)
└── EntityDetail.tsx          (unchanged)

src/lib/
└── queryHistory.ts           (new: localStorage ring buffer, key atlas:query:history, max 20)
```

### Recommended Libraries / Patterns

- `Sheet` / `SheetContent` from `@/components/ui/sheet` — already installed, used by `EntityDetail`.
- `AbortController` (native browser API) — for stream cancellation.
- `ReadableStream` reader pattern from `response.body.getReader()` — for SSE token parsing.
- Tailwind `animate-pulse` — for retrieval indicator and streaming cursor.
- `cn()` from `@/lib/utils` — for conditional class composition.

---

## Validation Checklist

- [x] Meets all user goals (grounded streaming answer, inline citations, entity chip navigation, no-answer refusal)
- [x] Accessible per requirements (`aria-live="polite"`, `aria-hidden` cursor, keyboard navigation, focus management, contrast ratios verified)
- [x] Consistent with existing patterns (`Sheet` reused from `EntityDetail`, `[NN]` style matched exactly from lines 214–215, hex palette preserved)
- [x] Respects Guiding Principles and component architecture (`systemPatterns.md`: no semantic tokens, force-dark hex, sourcing rule preserved)
- [x] Responsive across devices (mobile: full-width sheet, desktop: side-by-side with tab content)
- [x] Performance acceptable (sheet is lightweight; streaming is the dominant perceived latency; no layout reflows during streaming)
- [x] Implementation feasible (~250 line component, established Sheet pattern, no new dependencies)

---

## Next Steps

1. Build Phase 5: `QuerySheet.tsx` component + `CommandPalette.tsx` query mode extension + `Header.tsx` Ask button.
2. Wire `setSelectedEntity` prop from `App.tsx` into `QuerySheet` for entity chip interaction.
3. Implement `queryHistory.ts` localStorage ring buffer alongside the sheet.
4. Verify `aria-live` behavior in VoiceOver (macOS) and NVDA (Windows) with a mock streaming response before declaring AC-A11Y met.
5. Update `AboutPanel` in `App.tsx` (Phase 8) with the citation-binding guarantee paragraph, with a "Try a question" link that calls `onOpenAsk`.
