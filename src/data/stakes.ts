import type { Stake, StakeKind } from "@/types"
import {
  DollarSign,
  Megaphone,
  Scale,
  UserMinus,
  Swords,
  HandCoins,
  Rocket,
  Gavel,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"

// Stakes are publicly-documented financial or institutional interests an entity
// has in the position it elevates. They are NOT "bad faith" flags. Every
// journalist, academic, litigant, and nonprofit has stakes — transparency about
// them lets a reader weigh the position on its merits, with full context.
//
// An entry here requires a factual basis visible in the entity's own funding,
// affiliations, or public record (already citable from the entity's sources).

export const STAKE_META: Record<
  StakeKind,
  { label: string; shortLabel: string; icon: LucideIcon; tone: string; description: string }
> = {
  "publishes-for-revenue": {
    label: "Publishes for revenue",
    shortLabel: "pub",
    icon: DollarSign,
    tone: "#f59e0b",
    description:
      "Primary income depends on a newsletter, book, podcast, or Substack whose audience is built around this position. Reach and revenue scale with the position's prominence.",
  },
  "ad-driven": {
    label: "Ad-driven reach",
    shortLabel: "ads",
    icon: Megaphone,
    tone: "#fbbf24",
    description:
      "Audience model relies on advertising or engagement-driven media economics (podcast networks, etc.). Controversy and novelty are commercially rewarded.",
  },
  "donor-dependent": {
    label: "Heavy donor concentration",
    shortLabel: "donor",
    icon: HandCoins,
    tone: "#a78bfa",
    description:
      "One or two donors account for a majority of the organization's funding. Editorial independence from donors is a live question worth scrutiny.",
  },
  litigant: {
    label: "Active litigant",
    shortLabel: "suit",
    icon: Scale,
    tone: "#60a5fa",
    description:
      "Plaintiff or plaintiffs' counsel in active litigation tied to this position. Outcome of litigation creates direct financial or legal interest.",
  },
  "ex-ai-employer": {
    label: "Ex-AI-employer dispute",
    shortLabel: "ex-emp",
    icon: UserMinus,
    tone: "#f472b6",
    description:
      "Has a public grievance or departure dispute with a former employer that is itself a major AI company. Not disqualifying — often the origin of legitimate whistleblowing — but material context.",
  },
  "competing-product": {
    label: "Competing product or venture",
    shortLabel: "comp",
    icon: Swords,
    tone: "#34d399",
    description:
      "Runs or ran a commercial product, venture, or platform that competes with (or positions itself against) the AI systems being critiqued. Commercial success depends on the critique landing.",
  },
  "vc-backed-founder": {
    label: "VC-backed AI founder",
    shortLabel: "vc",
    icon: Rocket,
    tone: "#22d3ee",
    description:
      "Founded or co-founded a VC-backed AI venture while publicly critiquing rival AI approaches. The venture's commercial premise is often the critique itself (e.g., 'pure deep learning won't work, therefore buy my hybrid approach').",
  },
  "former-employer-party": {
    label: "Former employer is a named party",
    shortLabel: "ex-party",
    icon: Gavel,
    tone: "#fdba74",
    description:
      "A previous employer is currently a named plaintiff or defendant in AI-related litigation or regulatory action. Relevant to weighing positions that bear on the former employer's legal exposure or brand.",
  },
}

export const STAKES_BY_ENTITY: Record<string, Stake[]> = {
  "ed-zitron": [
    {
      kind: "publishes-for-revenue",
      note: "Paid newsletter 'Where's Your Ed At' and iHeart podcast 'Better Offline' are the main distribution of his AI-skeptic position.",
    },
  ],
  "better-offline": [
    {
      kind: "ad-driven",
      note: "Podcast is published by iHeartMedia, a publicly-traded ad-supported audio network.",
    },
  ],
  "paris-marx": [
    {
      kind: "publishes-for-revenue",
      note: "Patreon-supported podcast and newsletter ('Disconnect') are his primary income from this work.",
    },
  ],
  "brian-merchant": [
    {
      kind: "publishes-for-revenue",
      note: "'Blood in the Machine' book + newsletter form a commercial pipeline around his AI/labor critique.",
    },
  ],
  "cory-doctorow": [
    {
      kind: "publishes-for-revenue",
      note: "Novels and nonfiction book sales (plus paid newsletter) are his primary revenue model; EFF affiliation is non-salaried adviser.",
    },
  ],
  iheart: [
    {
      kind: "ad-driven",
      note: "Publicly-traded US audio company; revenue is advertising and subscription.",
    },
  ],
  "timnit-gebru": [
    {
      kind: "ex-ai-employer",
      note: "Fired from Google in Dec 2020 over the Stochastic Parrots paper; DAIR Institute was founded in part in response.",
    },
    {
      kind: "former-employer-party",
      note: "Google / Alphabet is a named defendant in multiple AI-training-data and AI-overviews cases, and subject of active US DOJ and EU AI/antitrust actions — giving her advocacy a layered relationship to her former employer's legal exposure.",
    },
  ],
  "alex-hanna": [
    {
      kind: "ex-ai-employer",
      note: "Left Google to join DAIR in 2022 after the Gebru firing; a specific institutional rupture informs the work.",
    },
    {
      kind: "former-employer-party",
      note: "Google / Alphabet is a named party in AI-training-data litigation and AI-related regulatory action.",
    },
  ],
  "meredith-whittaker": [
    {
      kind: "ex-ai-employer",
      note: "Left Google in 2019 after organizing Google Walkout and Project Maven protests. Signal presidency is a direct alternative-model stance.",
    },
    {
      kind: "competing-product",
      note: "Signal Foundation positions itself as a privacy-preserving alternative to the surveillance-data economy she critiques.",
    },
    {
      kind: "former-employer-party",
      note: "Google / Alphabet is a named party in multiple AI-related legal and regulatory actions post-dating her departure.",
    },
  ],
  signal: [
    {
      kind: "competing-product",
      note: "Signal Messenger competes on a fundamentally different business model from the ad/AI-driven platforms it critiques.",
    },
  ],
  "karen-hao": [
    {
      kind: "publishes-for-revenue",
      note: "'Empire of AI' book advance (Penguin Press) plus freelance journalism are her revenue model.",
    },
  ],
  "gary-marcus": [
    {
      kind: "publishes-for-revenue",
      note: "Paid Substack ('Marcus on AI'), books, and paid speaking engagements form his revenue stream.",
    },
    {
      kind: "competing-product",
      note: "Founded Geometric Intelligence (acquired by Uber, 2016), a symbolic-AI startup positioned against pure deep learning.",
    },
    {
      kind: "vc-backed-founder",
      note: "Co-founded Robust.AI (2019), a VC-backed AI robotics company (~$22.5M raised per Crunchbase/TechCrunch). Commercial thesis rests on hybrid / non-LLM approaches to intelligence — the same position he argues publicly.",
    },
  ],
  "erik-hoel": [
    {
      kind: "publishes-for-revenue",
      note: "Paid Substack ('The Intrinsic Perspective') and book sales are the main revenue.",
    },
  ],
  "eliezer-yudkowsky": [
    {
      kind: "donor-dependent",
      note: "Income + platform are via MIRI, which itself depends heavily on Open Philanthropy and aligned donors.",
    },
  ],
  miri: [
    {
      kind: "donor-dependent",
      note: "Open Philanthropy (Moskovitz/Tuna funds) has historically been the single largest MIRI donor.",
    },
  ],
  fli: [
    {
      kind: "donor-dependent",
      note: "Vitalik Buterin's 2021 cryptocurrency donation made him dominant single donor; Elon Musk funded the 2015 research program.",
    },
  ],
  cais: [
    {
      kind: "donor-dependent",
      note: "Open Philanthropy's disclosed grants are a principal funding source.",
    },
  ],
  "open-phil": [
    {
      kind: "donor-dependent",
      note: "Effectively single-source-dependent: Good Ventures (Moskovitz/Tuna) supplies the endowment. Open Phil's priorities reflect its founder-funders.",
    },
  ],
  "authors-guild": [
    {
      kind: "litigant",
      note: "Lead plaintiff in Authors Guild et al. v. OpenAI (SDNY, 2023). A favorable ruling creates licensing revenue for members.",
    },
  ],
  "matthew-butterick": [
    {
      kind: "litigant",
      note: "Plaintiffs' counsel in Andersen v. Stability AI and GitHub Copilot cases; contingency-fee practice.",
    },
  ],
  nyt: [
    {
      kind: "litigant",
      note: "Plaintiff in NYT v. Microsoft/OpenAI (SDNY 2023). Licensing settlements create subscription-revenue protection.",
    },
    {
      kind: "competing-product",
      note: "AI-generated summaries and answers compete directly with the NYT's subscription content.",
    },
  ],
  getty: [
    {
      kind: "litigant",
      note: "Plaintiff in Getty v. Stability AI (UK and US). Licensing settlements create image-library revenue protection.",
    },
    {
      kind: "competing-product",
      note: "Generative image models compete directly with the Getty Images stock-photo license business.",
    },
  ],
  nwu: [
    {
      kind: "litigant",
      note: "Filed or joined multiple AI-training-data lawsuits on behalf of members.",
    },
  ],
  "tristan-harris": [
    {
      kind: "ex-ai-employer",
      note: "Former Google Design Ethicist; departure is central to his 'insider warning' framing.",
    },
    {
      kind: "publishes-for-revenue",
      note: "Paid speaking + book/media deals + CHT salary are the economic surface of his public position.",
    },
  ],
  cht: [
    {
      kind: "donor-dependent",
      note: "Nonprofit funded by foundation grants + individual donors. Specific donor concentration disclosed on humanetech.com/finances.",
    },
  ],
  "aza-raskin": [
    { kind: "publishes-for-revenue", note: "Via CHT salary + speaking." },
  ],
  "yuval-harari": [
    {
      kind: "publishes-for-revenue",
      note: "'Sapiens' author. Book royalties and speaking fees are substantial. AI-risk positioning sells books.",
    },
  ],
  "mo-gawdat": [
    {
      kind: "ex-ai-employer",
      note: "Former Chief Business Officer at Google X; ex-Google framing is central to his credibility pitch.",
    },
    {
      kind: "publishes-for-revenue",
      note: "'Scary Smart' book, 'Slo Mo' podcast, paid speaking, 'Diary of a CEO' appearances. AI-alarm positioning drives book + speaking revenue in a dedicated way.",
    },
  ],
  "geoffrey-hinton": [
    {
      kind: "ex-ai-employer",
      note: "Departure from Google (May 2023) was explicitly motivated by his need to speak about AI risks without his employer's imprimatur. Not a grievance departure — a stated conscience departure.",
    },
  ],
  "stuart-russell": [
    {
      kind: "publishes-for-revenue",
      note: "'Human Compatible' book + standard AI textbook royalties + CHAI grants are all commercially aligned with his x-risk framing.",
    },
  ],
  "yoshua-bengio": [
    {
      kind: "donor-dependent",
      note: "Mila / FLI / government AI-safety commissioning are intertwined sources. His chair of the International AI Safety Report is government-funded; FLI is an advisory relationship.",
    },
  ],
  "helen-toner": [
    {
      kind: "ex-ai-employer",
      note: "Former OpenAI board member; the November 2023 Altman removal she participated in is one of the defining governance disputes at a named party in AI-training litigation.",
    },
    {
      kind: "former-employer-party",
      note: "OpenAI is a named defendant in NYT v. Microsoft/OpenAI and Authors Guild v. OpenAI; her insider perspective on governance has layered context.",
    },
    {
      kind: "donor-dependent",
      note: "CSET is itself publicly-documented as Open Philanthropy-funded — so she sits inside the same broader x-risk-adjacent philanthropic ecosystem as MIRI and CAIS.",
    },
  ],
  "daniel-schmachtenberger": [
    {
      kind: "publishes-for-revenue",
      note: "Consilience Project + paid speaking + podcast appearances are the revenue surface around his civilizational-critique positioning.",
    },
  ],
}

export function stakesFor(entityId: string): Stake[] {
  return STAKES_BY_ENTITY[entityId] ?? []
}
