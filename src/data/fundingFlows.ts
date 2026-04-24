import type { Source } from "@/types"

export type FundingColumn = 1 | 2 | 3

export interface FundingNode {
  id: string
  label: string
  column: FundingColumn
  entityId?: string
  kind: "individual" | "foundation" | "vehicle" | "institute" | "pool"
  note?: string
  clusterColor?: string
}

export interface FundingFlow {
  id: string
  source: string
  target: string
  weight: number
  amountLabel: string
  note: string
  citation: Source
}

// Colors used to shade recipient cluster membership
const PURPLE = "#8b5cf6" // existential-risk
const BLUE = "#3b82f6" // harm-ethics

export const FUNDING_NODES: FundingNode[] = [
  // Column 1 — ultimate funders
  {
    id: "moskovitz-tuna",
    label: "Dustin Moskovitz & Cari Tuna",
    column: 1,
    kind: "individual",
    note: "Facebook co-founder + journalist; give via Good Ventures / Open Philanthropy.",
  },
  { id: "macarthur", label: "MacArthur Foundation", column: 1, kind: "foundation" },
  { id: "ford-fdn", label: "Ford Foundation", column: 1, kind: "foundation" },
  { id: "rockefeller-fdn", label: "Rockefeller Foundation", column: 1, kind: "foundation" },
  { id: "osf", label: "Open Society Foundations", column: 1, kind: "foundation" },
  { id: "kapor-center", label: "Kapor Center", column: 1, kind: "foundation" },
  { id: "buterin", label: "Vitalik Buterin", column: 1, kind: "individual" },
  {
    id: "musk",
    label: "Elon Musk (historical, 2015)",
    column: 1,
    kind: "individual",
    note: "Pre-xAI grant to FLI's AI-safety research program.",
  },

  // Column 2 — intermediaries (both receive and give)
  {
    id: "open-phil",
    label: "Open Philanthropy",
    column: 2,
    kind: "vehicle",
    entityId: "open-phil",
  },
  {
    id: "fli",
    label: "Future of Life Institute",
    column: 2,
    kind: "institute",
    entityId: "fli",
  },

  // Column 3 — end recipients
  { id: "miri", label: "MIRI", column: 3, kind: "institute", entityId: "miri", clusterColor: PURPLE },
  {
    id: "cais",
    label: "Center for AI Safety",
    column: 3,
    kind: "institute",
    entityId: "cais",
    clusterColor: PURPLE,
  },
  {
    id: "dair",
    label: "DAIR Institute",
    column: 3,
    kind: "institute",
    entityId: "dair",
    clusterColor: BLUE,
  },
  {
    id: "ai-now",
    label: "AI Now Institute",
    column: 3,
    kind: "institute",
    entityId: "ai-now",
    clusterColor: BLUE,
  },
  {
    id: "fli-grants-pool",
    label: "AI-safety research grants (FLI pool)",
    column: 3,
    kind: "pool",
    clusterColor: PURPLE,
    note: "FLI redistributes donations as grants to AI-safety researchers worldwide.",
  },
]

export const FUNDING_FLOWS: FundingFlow[] = [
  {
    id: "f-moskovitz-openphil",
    source: "moskovitz-tuna",
    target: "open-phil",
    weight: 6,
    amountLabel: "Primary funder (multi-billion endowment commit)",
    note: "Good Ventures — the Moskovitz/Tuna philanthropic vehicle — is the primary funder of Open Philanthropy, with large endowment commitments.",
    citation: {
      url: "https://www.openphilanthropy.org/about/",
      title: "About Open Philanthropy",
      publisher: "Open Philanthropy",
    },
  },
  {
    id: "f-openphil-miri",
    source: "open-phil",
    target: "miri",
    weight: 4,
    amountLabel: "Multi-year grants (disclosed)",
    note: "Open Philanthropy has been a major ongoing funder of MIRI, with grants disclosed on their public grants database.",
    citation: {
      url: "https://www.openphilanthropy.org/grants/?q=MIRI",
      title: "Open Philanthropy grants to MIRI",
      publisher: "Open Philanthropy",
    },
  },
  {
    id: "f-openphil-cais",
    source: "open-phil",
    target: "cais",
    weight: 3,
    amountLabel: "Multi-year grants (disclosed)",
    note: "Open Philanthropy's 'potential risks from advanced AI' program funds CAIS.",
    citation: {
      url: "https://www.openphilanthropy.org/grants/?q=Center+for+AI+Safety",
      title: "Open Philanthropy grants to CAIS",
      publisher: "Open Philanthropy",
    },
  },
  {
    id: "f-macarthur-dair",
    source: "macarthur",
    target: "dair",
    weight: 3,
    amountLabel: "Disclosed grant",
    note: "MacArthur Foundation is a publicly-listed funder of DAIR Institute.",
    citation: {
      url: "https://www.macfound.org/grantee/distributed-ai-research-dair-institute/",
      title: "MacArthur DAIR grant page",
      publisher: "MacArthur Foundation",
    },
  },
  {
    id: "f-ford-dair",
    source: "ford-fdn",
    target: "dair",
    weight: 3,
    amountLabel: "Disclosed",
    note: "Ford Foundation is listed among DAIR's funders on their 'About' page.",
    citation: {
      url: "https://www.dair-institute.org/about/",
      title: "DAIR About — funders",
      publisher: "DAIR",
    },
  },
  {
    id: "f-ford-ainow",
    source: "ford-fdn",
    target: "ai-now",
    weight: 4,
    amountLabel: "Multi-year support",
    note: "Ford Foundation is a disclosed major funder of AI Now Institute.",
    citation: {
      url: "https://ainowinstitute.org/about",
      title: "AI Now About",
      publisher: "AI Now Institute",
    },
  },
  {
    id: "f-rockefeller-dair",
    source: "rockefeller-fdn",
    target: "dair",
    weight: 2,
    amountLabel: "Disclosed",
    note: "Rockefeller Foundation is listed among DAIR's funders.",
    citation: {
      url: "https://www.dair-institute.org/about/",
      title: "DAIR About — funders",
      publisher: "DAIR",
    },
  },
  {
    id: "f-osf-dair",
    source: "osf",
    target: "dair",
    weight: 2,
    amountLabel: "Disclosed",
    note: "Open Society Foundations is listed among DAIR's funders.",
    citation: {
      url: "https://www.dair-institute.org/about/",
      title: "DAIR About — funders",
      publisher: "DAIR",
    },
  },
  {
    id: "f-osf-ainow",
    source: "osf",
    target: "ai-now",
    weight: 3,
    amountLabel: "Multi-year support",
    note: "Open Society Foundations is a disclosed funder of AI Now Institute.",
    citation: {
      url: "https://ainowinstitute.org/about",
      title: "AI Now About",
      publisher: "AI Now Institute",
    },
  },
  {
    id: "f-kapor-dair",
    source: "kapor-center",
    target: "dair",
    weight: 2,
    amountLabel: "Disclosed",
    note: "Kapor Center is listed among DAIR's funders.",
    citation: {
      url: "https://www.dair-institute.org/about/",
      title: "DAIR About — funders",
      publisher: "DAIR",
    },
  },
  {
    id: "f-buterin-fli",
    source: "buterin",
    target: "fli",
    weight: 5,
    amountLabel: "Portion of ~$665M SHIB donation (2021)",
    note: "Vitalik Buterin's 2021 cryptocurrency donation included a major allocation earmarked for FLI's grant programs.",
    citation: {
      url: "https://www.bloomberg.com/news/articles/2021-05-12/vitalik-buterin-gives-away-1-billion-in-shiba-inu-tokens",
      title: "Vitalik Buterin's SHIB donations",
      publisher: "Bloomberg",
    },
  },
  {
    id: "f-musk-fli",
    source: "musk",
    target: "fli",
    weight: 2,
    amountLabel: "$10M (2015)",
    note: "Elon Musk's 2015 grant seeded FLI's first AI-safety research program. Predates his xAI venture.",
    citation: {
      url: "https://futureoflife.org/open-letter/ai-open-letter/",
      title: "FLI 2015 research program",
      publisher: "FLI",
    },
  },
  {
    id: "f-fli-pool",
    source: "fli",
    target: "fli-grants-pool",
    weight: 6,
    amountLabel: "Grantmaking portfolio",
    note: "FLI redistributes donations as grants to AI-safety researchers globally; individual researcher recipients are out of scope for this atlas.",
    citation: {
      url: "https://futureoflife.org/grants/",
      title: "FLI Grants Program",
      publisher: "FLI",
    },
  },
]

export function fundingNodeById(id: string): FundingNode | undefined {
  return FUNDING_NODES.find((n) => n.id === id)
}
