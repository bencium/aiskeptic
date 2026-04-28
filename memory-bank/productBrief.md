# Product Brief

> This document captures the business and product context for development teams.
> It ensures all agents understand the product's purpose, users, and constraints.

## Product Overview

- **Name**: atlas.ai-skeptic (build slug: `atlas.ai-skeptic / v0.1`)
- **Value Proposition**: An open research catalog that maps prominent public voices critical of AI — letting researchers, journalists, and policy analysts see the *structure* of the criticism space (who argues what, from what institutional position, with whose funding) without scoring credibility or claiming coordination.
- **Product Type**: Static single-page web application / open research tool
- **Stage**: Early MVP (v0.1, dossier-style prototype)

## Key Functionality

- Browse a catalog of AI-skeptic individuals, outlets, podcasts, institutes, advocacy groups, unions, and think-tanks.
- Filter by **narrative cluster** — six fixed clusters: Bubble/Economics, Harm/Ethics, Technical Skeptic, Existential Risk, Labor/Creative, Copyright/IP.
- Visualize the **network graph** of declared affiliations and connections (force-directed SVG).
- Read documented **funding flows** as a Sankey-style diagram (source organization → recipient).
- Read **narrative claims** with attributed amplifiers.
- View a **monthly timeline** of landmark events and activity spans, color-coded by intensity per narrative.
- Explore **open-letter overlap** — see which catalog members signed which multi-signatory statements.
- View a **global map** of entity locations.
- Open a **per-entity detail drawer** with bio, positions, affiliations, funding, reach, stakes annotations, and source citations.
- Use a **Cmd+K command palette** to jump to any entity, narrative, event, letter, or tab.
- Apply a cross-tab **"amplifiers of X" filter** from a timeline event → see those people in graph / table / narratives / map / signatories.

## Markets Serviced

- **Primary Market**: Independent researchers, academics, and journalists studying the AI discourse and the political economy of AI critique.
- **Secondary Markets**: Policy analysts, AI-governance organizations, AI literacy educators, civil-society groups.
- **Geographic Focus**: Global, with current entity coverage skewed to US/UK/EU public discourse (reflects English-language source availability, not editorial intent).
- **Market Size**: N/A — open research catalog, not a commercial product.

## Competitive Landscape

- **Direct Competitors**: None known with the same explicit "structure of the criticism space" framing. AI Now Institute reports, DAIR research, FLI signatory lists, the AI Incident Database, and Stanford CRFM publications cover overlapping subject matter through different formats.
- **Indirect Competitors**: Wikipedia entity articles, hand-curated lists in journalism (NYT, The Atlantic, Wired), academic AI-governance bibliographies.
- **Key Differentiators**:
  - Strict sourcing rule (every claim cites a public-record source).
  - **Stakes annotations** as transparency flags rather than credibility judgments.
  - Cross-cluster visibility (most existing maps focus on a single critique tradition; this one shows x-risk, harm/ethics, bubble economics, labor, and copyright together).
  - Cross-tab amplifier filter for seeing the same actors across multiple analytical lenses.

## Key Personas

### Primary Users

| Persona | Role | Goals | Pain Points | Success Metrics |
|---------|------|-------|-------------|-----------------|
| The AI-discourse researcher | Academic, think-tank analyst, AI-governance journalist | Map the actor / institution landscape of AI critique; trace funding and affiliations; cite well-sourced primary material | Existing lists are scattered, often unsourced, often partisan; hard to see actors across multiple critique frameworks at once | Time to find and cite a sourced fact about a given actor; ability to discover unexpected cross-cluster connections |
| The AI-skeptical reader | Engaged general reader following the AI debate | Understand who the public voices are and what's at stake for each (financial, institutional) | Hard to tell whether a critic has a documented stake; hard to compare positions across schools of thought | Time spent in the app; depth of detail-drawer reads |

### Secondary Users

| Persona | Role | Goals |
|---------|------|-------|
| AI-literacy educator | Teaches workshops on AI policy and ethics | Curated reference material grounded in real cited sources |
| Policy staffer | Government / NGO researcher | Quick orientation to who's saying what about AI regulation |

### Administrators/Operators

| Persona | Role | Responsibilities |
|---------|------|------------------|
| Bence Csernak | Sole maintainer | Curate `src/data/*.ts`; enforce sourcing rule; review additions; ship updates |

## User Flows

- **Primary Flow**: Land on Network Graph → identify a cluster of interest via the legend → click into an entity → read the detail drawer with sources → either follow a peer connection or jump to another tab (Funding / Timeline / Signatories) for the same entity.
- **Onboarding**: There is no auth / no signup. The methodology panel (toggled from the title block) explains the sourcing rule, the cluster taxonomy, and what the tool does *not* do.
- **Key Workflows**:
  - "Who amplified narrative X?" — open the Timeline tab → click a landmark event → cross-tab amplifier filter is applied → switch to Graph or Signatories to see that subset.
  - "Who funds whom?" — Funding Flow tab → click either side of a flow → land in the recipient or source's detail drawer.
  - "Find someone fast" — Cmd+K → fuzzy match across entities, narratives, events, letters.

## Success Metrics & KPIs

### Business Metrics
- N/A — non-commercial open research tool.

### Product Metrics
- Number of catalogued entities (currently visible in the stats strip).
- Number of edges mapped, citations, funding flows, narratives, timeline events, open letters.
- Cluster coverage balance (no single cluster should dominate without justification).

### Technical Metrics
- `bun run build` succeeds with zero TypeScript errors.
- Network graph renders without dropped frames at the current dataset size.
- Time-to-first-paint for the SPA on a cold load (target: <2s on broadband; not currently measured).

## Non-Functional Requirements

### Performance
- **Page Load Time**: SPA ships as a single JS bundle; aim < 2s on broadband. Currently un-measured.
- **Render**: NetworkGraph is the heaviest view — force simulation runs in-component; performance ceiling is the entity count.
- **Concurrent Users**: N/A (static hosting).

### Scalability
- **Entities**: Designed to scale comfortably to a few hundred entities. Beyond that, NetworkGraph layout and `cmdk` search may need indexing/virtualization.
- **Data Volume**: All data is in-bundle. As `src/data/*.ts` grows, monitor bundle size and consider lazy-loading data per tab.
- **Growth Rate**: Slow, curated additions only — bounded by the sourcing rule.

### Security
- **Authentication**: None. Public read-only application.
- **Authorization**: None.
- **Compliance**: N/A.
- **Data Classification**: All catalog data is drawn from public-record sources; nothing confidential.
- **Encryption**: TLS at the hosting layer (deployment-dependent).

### Availability & Reliability
- **Uptime Target**: Best-effort. Static hosting; no SLA.
- **RTO/RPO**: N/A (data is in git).
- **Backup Strategy**: Git history is the backup.

### Data & Privacy
- **Data Residency**: N/A (no user data collected).
- **Data Retention**: N/A.
- **Privacy Requirements**: The catalog covers public figures making public statements. All entries are based on public-record sources; the sourcing rule prevents private/inferred information from being added.
- **PII Handling**: Names and public affiliations are by definition public. No private personal data is collected from users (no auth, no analytics yet wired up).
- **Take-down**: Maintainer responds to factual-correction requests; corrections are tracked via the GitHub repo.

### Accessibility
- **Target Compliance**: WCAG 2.1 AA aspirational. Not yet audited.
- **Key Requirements**:
  - [ ] Screen reader compatibility — needs review (heavy SVG-based visualizations).
  - [x] Keyboard navigation — Cmd+K palette, Esc to close drawers.
  - [ ] Color contrast — dossier dark theme uses `#a8abb3` on `#0d0e10` for body copy; needs contrast audit.
  - [ ] Focus indicators — currently relying on browser defaults inside force-dark theme.
  - [ ] Alt text — entity photos are not used; iconography uses `lucide-react` (semantic in markup but unlabelled visually).

### Internationalization (i18n)
- **Supported Languages**: English only. No i18n framework. Source titles preserve original-language characters where they appear in citations.
- **Localization Needs**: Out of scope at this stage.

### Browser/Platform Support
- **Browsers**: Modern Chromium / Firefox / Safari (recent two versions). No IE / no legacy.
- **Mobile**: Layout is desktop-first; mobile is functional but not optimized for the network graph.
- **Desktop**: Browser-only.

## Integration Points

### External Systems

| System | Purpose | Protocol | Direction |
|--------|---------|----------|-----------|
| (none) | | | |

### APIs Consumed

| API | Provider | Purpose |
|-----|----------|---------|
| (none) | | |

### APIs Provided

| API | Purpose | Consumers |
|-----|---------|-----------|
| (none) | | |

### Data Sources

| Source | Type | Frequency |
|--------|------|-----------|
| `src/data/*.ts` | Static typed constants checked into git | On each commit (manual curation) |
| Public-record citations linked from each entity | External URLs (visited from the detail drawer) | On user click — no automated fetching |

## Constraints & Assumptions

### Business Constraints

- Solo maintainer; sourcing-rule enforcement is manual.
- Non-commercial; no funding for paid data sources or hosted infrastructure beyond static hosting.

### Technical Constraints

- Static-data architecture. Adding a backend would require new infrastructure decisions (auth, persistence, moderation). Not currently on the roadmap.
- Bundle size grows linearly with entity count.
- Network graph performance is force-simulation bound.

### Assumptions

- Researchers reading the tool can evaluate sources for themselves — the tool deliberately surfaces sources rather than scoring them.
- The cluster taxonomy is sufficient for the current entity universe; entities that span clusters are assigned by their most-frequent public framing.
- Git is an acceptable contribution mechanism (no UI for community contributions yet).

## Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Catalog perceived as biased / a "blacklist" | Medium | High | Methodology panel + AboutPanel make the framing explicit; stakes annotations are presented as transparency, not character; no credibility scores |
| Source link rot | High | Medium | Each source carries `title` + `publisher` so future-you can search archive.org if a URL dies |
| Dangling-id typos in cross-references | Medium | Medium | Add a data-integrity test (highest-value first test target — see `systemPatterns.md` Testing Patterns) |
| Single-maintainer keymanship | Medium | Medium | Repo is public; sourcing rule + types make additions reproducible |
| Cluster taxonomy becomes inadequate | Low | Medium | Clusters are a typed enum; expansion is a refactor, not a redesign |

## Open Questions

- [ ] Do we want a data-integrity test in CI before adding more entities?
- [ ] Is mobile worth investing in, or stay desktop-first as a research tool?
- [ ] Public contribution flow — accept GitHub PRs only, or build a UI?
- [ ] Should reach figures (followers, downloads) auto-refresh, or stay snapshotted with a date stamp?

## Document History

| Date | Author | Changes |
|------|--------|---------|
| 2026-04-28 | /banyan-init | Initial creation from brownfield exploration |

## Last Refreshed

2026-04-28
