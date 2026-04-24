// Open letters and multi-signatory statements on AI. Designed to reveal the
// overlap network: same names, different constituencies.
//
// Each letter lists atlas-member signatories (via entity id) and notable
// external signatories as plain-text chips. `signatoryCount` is the approximate
// total including everyone (public record).

export interface LetterNote {
  name: string
  affiliation?: string
}

export interface OpenLetter {
  id: string
  title: string
  shortLabel: string
  date: string // yyyy-mm-dd
  url: string
  publisher: string
  summary: string
  signatoryCount: number
  atlasSignatories: string[]
  notableExternal: LetterNote[]
  endorsers?: string[] // entityIds who publicly endorsed without signing
}

export const OPEN_LETTERS: OpenLetter[] = [
  {
    id: "letter-fli-pause",
    title: "Pause Giant AI Experiments: An Open Letter",
    shortLabel: "FLI Pause Letter",
    date: "2023-03-29",
    url: "https://futureoflife.org/open-letter/pause-giant-ai-experiments/",
    publisher: "Future of Life Institute",
    summary:
      "Called for an immediate 6-month pause on training AI systems more powerful than GPT-4. Framed around 'loss of control' risks and race dynamics between labs. Triggered a month of front-page news cycles and the CAIS statement that followed.",
    signatoryCount: 33700,
    atlasSignatories: [
      "fli",
      "cht",
      "tristan-harris",
      "aza-raskin",
      "yuval-harari",
      "stuart-russell",
      "yoshua-bengio",
      "gary-marcus",
    ],
    notableExternal: [
      { name: "Elon Musk", affiliation: "Tesla / SpaceX (pre-xAI)" },
      { name: "Steve Wozniak", affiliation: "Apple co-founder" },
      { name: "Max Tegmark", affiliation: "MIT / FLI president" },
      { name: "Jaan Tallinn", affiliation: "Skype co-founder" },
      { name: "Emad Mostaque", affiliation: "Stability AI CEO (at time)" },
      { name: "Connor Leahy", affiliation: "Conjecture" },
      { name: "Andrew Yang", affiliation: "Forward Party" },
      { name: "Rachel Bronson", affiliation: "Bulletin of the Atomic Scientists" },
    ],
  },
  {
    id: "letter-cais",
    title: "Statement on AI Risk",
    shortLabel: "CAIS Extinction Statement",
    date: "2023-05-30",
    url: "https://www.safe.ai/work/statement-on-ai-risk",
    publisher: "Center for AI Safety (CAIS)",
    summary:
      "One-sentence statement: 'Mitigating the risk of extinction from AI should be a global priority alongside other societal-scale risks such as pandemics and nuclear war.' Most-striking feature: CEOs and founders of the major frontier labs signed alongside academic critics.",
    signatoryCount: 350,
    atlasSignatories: [
      "cais",
      "geoffrey-hinton",
      "yoshua-bengio",
      "stuart-russell",
    ],
    notableExternal: [
      { name: "Dan Hendrycks", affiliation: "CAIS director" },
      { name: "Sam Altman", affiliation: "OpenAI CEO" },
      { name: "Demis Hassabis", affiliation: "Google DeepMind CEO" },
      { name: "Dario Amodei", affiliation: "Anthropic CEO" },
      { name: "Ilya Sutskever", affiliation: "OpenAI co-founder (at time)" },
      { name: "Shane Legg", affiliation: "DeepMind co-founder" },
      { name: "Bill Gates", affiliation: "Microsoft co-founder" },
      { name: "Jeff Dean", affiliation: "Google head of AI" },
      { name: "Ray Kurzweil", affiliation: "Google" },
      { name: "Daniela Amodei", affiliation: "Anthropic president" },
    ],
  },
  {
    id: "letter-right-to-warn",
    title: "A Right to Warn about Advanced Artificial Intelligence",
    shortLabel: "Right to Warn",
    date: "2024-06-04",
    url: "https://righttowarn.ai/",
    publisher: "Current + former frontier-lab employees",
    summary:
      "Signed by current and former employees of OpenAI, Google DeepMind, and Anthropic. Demands AI labs commit to (1) no disparagement agreements covering safety critique, (2) anonymous channels for raising concerns, (3) culture of open criticism, (4) no retaliation. The insider-dissent letter.",
    signatoryCount: 13,
    atlasSignatories: [],
    notableExternal: [
      { name: "Daniel Kokotajlo", affiliation: "ex-OpenAI governance" },
      { name: "Jan Leike", affiliation: "ex-OpenAI superalignment co-lead → Anthropic" },
      { name: "William Saunders", affiliation: "ex-OpenAI superalignment" },
      { name: "Carroll Wainwright", affiliation: "ex-OpenAI" },
      { name: "Jacob Hilton", affiliation: "ex-OpenAI" },
      { name: "Ramana Kumar", affiliation: "ex-Google DeepMind" },
      { name: "Neel Nanda", affiliation: "Google DeepMind (anonymous in original)" },
    ],
    endorsers: ["yoshua-bengio", "stuart-russell", "geoffrey-hinton"],
  },
  {
    id: "letter-seoul-declaration",
    title: "Seoul Declaration for safe, innovative and inclusive AI",
    shortLabel: "Seoul Declaration",
    date: "2024-05-21",
    url: "https://www.gov.uk/government/publications/seoul-declaration-for-safe-innovative-and-inclusive-ai-ai-seoul-summit-2024",
    publisher: "AI Seoul Summit 2024",
    summary:
      "Government-signed declaration from the Seoul AI Summit. Follow-on to the November 2023 Bletchley Declaration. Signed by 10 governments committing to network of AI Safety Institutes. Distinct from the above in that this is *states*, not individuals — included to contextualise the policy layer.",
    signatoryCount: 10,
    atlasSignatories: [],
    notableExternal: [
      { name: "United Kingdom" },
      { name: "United States" },
      { name: "European Union" },
      { name: "Republic of Korea" },
      { name: "Japan" },
      { name: "Canada" },
      { name: "Germany" },
      { name: "France" },
      { name: "Italy" },
      { name: "Singapore" },
    ],
  },
]

// Build an overlap index: which atlas entities signed ≥ 2 letters?
export function atlasMultisigners(): Array<{ entityId: string; letters: string[] }> {
  const counts: Record<string, string[]> = {}
  OPEN_LETTERS.forEach((l) => {
    const members = [...l.atlasSignatories, ...(l.endorsers ?? [])]
    members.forEach((id) => {
      counts[id] ??= []
      counts[id].push(l.shortLabel)
    })
  })
  return Object.entries(counts)
    .filter(([, ls]) => ls.length >= 2)
    .map(([entityId, letters]) => ({ entityId, letters }))
    .sort((a, b) => b.letters.length - a.letters.length)
}
