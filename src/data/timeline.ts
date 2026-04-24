// Timeline model:
//   - TIMELINE_EVENTS: discrete landmark moments with date + attributed amplifiers.
//   - ACTIVITY_SPANS: periods of sustained coverage / campaign activity.
//   - Per-month intensity per narrative is computed from both (see getIntensity).
//
// Scale: intensity is 0–5.
//   0 = inactive; 1 = background; 2 = regular mentions;
//   3 = active coverage; 4 = campaign phase; 5 = peak / landmark.

export interface TLEvent {
  id: string
  narrativeId: string
  date: string // yyyy-mm-dd
  label: string
  summary: string
  amplifierIds: string[]
  intensity: 3 | 4 | 5
}

export interface ActivitySpan {
  id: string
  narrativeId: string
  start: string // yyyy-mm
  end: string // yyyy-mm
  intensity: number // baseline floor for this window
  amplifierIds: string[]
  note?: string
}

export const TIMELINE_START = "2020-01"
export const TIMELINE_END = "2026-04"

export const TIMELINE_EVENTS: TLEvent[] = [
  {
    id: "ev-gebru-fired",
    narrativeId: "n-stochastic-parrots",
    date: "2020-12-02",
    label: "Gebru fired from Google",
    summary:
      "Timnit Gebru announces she has been fired from Google over internal review of the 'Stochastic Parrots' paper. Ignites the LLM-criticism field as its own public conversation.",
    amplifierIds: ["timnit-gebru", "emily-bender"],
    intensity: 5,
  },
  {
    id: "ev-stochastic-parrots",
    narrativeId: "n-stochastic-parrots",
    date: "2021-03-01",
    label: "'Stochastic Parrots' paper presented at FAccT",
    summary:
      "Bender, Gebru, McMillan-Major & Mitchell publish 'On the Dangers of Stochastic Parrots' at ACM FAccT 2021 — the canonical academic critique of scaling LLMs.",
    amplifierIds: ["timnit-gebru", "emily-bender"],
    intensity: 5,
  },
  {
    id: "ev-dair-launch",
    narrativeId: "n-bias-marginalized",
    date: "2021-12-01",
    label: "DAIR Institute launches",
    summary:
      "Gebru founds the Distributed AI Research Institute with backing from MacArthur, Ford, Rockefeller, Open Society, and Kapor Center.",
    amplifierIds: ["dair", "timnit-gebru"],
    intensity: 4,
  },
  {
    id: "ev-copilot-suit",
    narrativeId: "n-training-infringement",
    date: "2022-11-03",
    label: "GitHub Copilot class action filed",
    summary:
      "Matthew Butterick + Joseph Saveri LLP file the first major class action against an LLM for copyright infringement — targeting GitHub Copilot's training on open-source code.",
    amplifierIds: ["matthew-butterick"],
    intensity: 4,
  },
  {
    id: "ev-chatgpt-launch",
    narrativeId: "n-llm-reasoning",
    date: "2022-11-30",
    label: "ChatGPT launches",
    summary:
      "Not a critic event per se — but the public release of ChatGPT is the point after which every narrative in this atlas accelerates. Included for calibration.",
    amplifierIds: ["gary-marcus", "emily-bender"],
    intensity: 3,
  },
  {
    id: "ev-getty-stability",
    narrativeId: "n-training-infringement",
    date: "2023-01-17",
    label: "Getty v. Stability AI filed",
    summary:
      "Getty Images files lawsuit in the UK High Court (and later US District of Delaware) alleging Stability AI trained on Getty's copyrighted imagery without license.",
    amplifierIds: ["getty", "matthew-butterick"],
    intensity: 4,
  },
  {
    id: "ev-ai-dilemma",
    narrativeId: "n-extinction-risk",
    date: "2023-03-09",
    label: "'The AI Dilemma' talk (Harris / Raskin)",
    summary:
      "Tristan Harris and Aza Raskin deliver 'The AI Dilemma' to an invited audience; video hits YouTube shortly after and goes viral. Establishes the public template for AI-risk discourse that the FLI Pause letter builds on three weeks later.",
    amplifierIds: ["tristan-harris", "aza-raskin", "cht", "your-undivided-attention"],
    intensity: 5,
  },
  {
    id: "ev-hinton-leaves-google",
    narrativeId: "n-extinction-risk",
    date: "2023-05-01",
    label: "Hinton leaves Google to warn about AI",
    summary:
      "Geoffrey Hinton — 'godfather of deep learning' and Turing Award winner — announces via the New York Times that he has resigned from Google expressly to speak publicly about the risks of the AI technology he helped create.",
    amplifierIds: ["geoffrey-hinton"],
    intensity: 5,
  },
  {
    id: "ev-toner-altman",
    narrativeId: "n-extinction-risk",
    date: "2023-11-17",
    label: "OpenAI board ousts Altman (Toner was a voting member)",
    summary:
      "The OpenAI board — including Helen Toner — votes to fire Sam Altman over governance concerns. Altman is reinstated within five days, but the episode exposes how little public visibility the x-risk wing of OpenAI's leadership had. Toner later gave public interviews on the board's rationale.",
    amplifierIds: ["helen-toner", "ed-zitron", "karen-hao"],
    intensity: 5,
  },
  {
    id: "ev-harari-nyt",
    narrativeId: "n-pause-moratorium",
    date: "2023-03-24",
    label: "Harari/Harris/Raskin NYT op-ed",
    summary:
      "'You Can Have the Blue Pill or the Red Pill, and We're Out of Blue Pills' — Yuval Harari, Tristan Harris, and Aza Raskin co-author NYT op-ed arguing AI is hijacking the operating system of civilization.",
    amplifierIds: ["yuval-harari", "tristan-harris", "aza-raskin", "cht"],
    intensity: 4,
  },
  {
    id: "ev-fli-pause",
    narrativeId: "n-pause-moratorium",
    date: "2023-03-29",
    label: "FLI 'Pause Giant AI Experiments' open letter",
    summary:
      "Future of Life Institute publishes widely-signed open letter calling for a 6-month pause on training of AI models more powerful than GPT-4. Signatories include Harris, Raskin, Harari, Musk, Wozniak, Bengio.",
    amplifierIds: ["fli", "eliezer-yudkowsky", "cht", "tristan-harris", "yuval-harari", "stuart-russell", "yoshua-bengio"],
    intensity: 5,
  },
  {
    id: "ev-yudkowsky-time",
    narrativeId: "n-extinction-risk",
    date: "2023-03-29",
    label: "Yudkowsky TIME op-ed",
    summary:
      "Eliezer Yudkowsky publishes 'Pausing AI Developments Isn't Enough' in TIME, calling for an international moratorium enforceable — in his framing — by airstrikes on rogue data centers.",
    amplifierIds: ["eliezer-yudkowsky", "miri"],
    intensity: 5,
  },
  {
    id: "ev-wga-strike",
    narrativeId: "n-no-ai-writing",
    date: "2023-05-02",
    label: "WGA strike begins",
    summary:
      "Writers Guild of America begins strike. AI restrictions are one of the central issues from day one.",
    amplifierIds: ["wga"],
    intensity: 5,
  },
  {
    id: "ev-cais-statement",
    narrativeId: "n-extinction-risk",
    date: "2023-05-30",
    label: "CAIS extinction-risk statement",
    summary:
      "Center for AI Safety publishes a one-sentence statement: 'Mitigating the risk of extinction from AI should be a global priority alongside other societal-scale risks.' Signed by major AI-lab CEOs.",
    amplifierIds: ["cais", "eliezer-yudkowsky", "fli", "geoffrey-hinton", "yoshua-bengio", "stuart-russell"],
    intensity: 5,
  },
  {
    id: "ev-sag-strike",
    narrativeId: "n-performer-consent",
    date: "2023-07-14",
    label: "SAG-AFTRA strike begins",
    summary:
      "160,000 performers strike. AI protections (likeness / voice / digital replicas) are central to bargaining.",
    amplifierIds: ["sag-aftra"],
    intensity: 5,
  },
  {
    id: "ev-wga-deal",
    narrativeId: "n-no-ai-writing",
    date: "2023-09-27",
    label: "WGA deal includes AI protections",
    summary:
      "WGA MBA 2023 contract secures: AI cannot write or rewrite covered material; AI output is not 'source material'; writer's work cannot be used to train models without consent.",
    amplifierIds: ["wga"],
    intensity: 5,
  },
  {
    id: "ev-authors-guild-openai",
    narrativeId: "n-training-infringement",
    date: "2023-09-19",
    label: "Authors Guild v. OpenAI filed",
    summary:
      "Authors Guild leads class action with John Grisham, Jodi Picoult, George R.R. Martin & others. SDNY.",
    amplifierIds: ["authors-guild", "matthew-butterick"],
    intensity: 5,
  },
  {
    id: "ev-sag-deal",
    narrativeId: "n-performer-consent",
    date: "2023-11-08",
    label: "SAG-AFTRA film/TV deal ratified",
    summary:
      "Contract requires consent + compensation for any AI use of a performer's likeness or voice.",
    amplifierIds: ["sag-aftra"],
    intensity: 5,
  },
  {
    id: "ev-openai-board",
    narrativeId: "n-openai-unsustainable",
    date: "2023-11-17",
    label: "OpenAI board crisis (Altman fired & rehired)",
    summary:
      "Five-day governance crisis at OpenAI. Triggers sustained critical coverage of OpenAI's business model, governance, and financial trajectory.",
    amplifierIds: ["ed-zitron", "karen-hao", "bloomberg", "ft"],
    intensity: 4,
  },
  {
    id: "ev-nyt-openai",
    narrativeId: "n-training-infringement",
    date: "2023-12-27",
    label: "NYT v. Microsoft / OpenAI filed",
    summary:
      "The New York Times Company files in SDNY alleging OpenAI trained GPT on millions of Times articles without license and that ChatGPT substitutes for Times content.",
    amplifierIds: ["nyt"],
    intensity: 5,
  },
  {
    id: "ev-zitron-subprime",
    narrativeId: "n-ai-bubble",
    date: "2024-03-20",
    label: "Ed Zitron's 'Subprime AI Crisis'",
    summary:
      "Landmark Zitron essay comparing AI industry to subprime mortgages. Widely shared; sets the bubble-economics narrative template for 2024.",
    amplifierIds: ["ed-zitron"],
    intensity: 4,
  },
  {
    id: "ev-better-offline",
    narrativeId: "n-ai-bubble",
    date: "2024-04-16",
    label: "'Better Offline' launches on iHeart",
    summary:
      "Ed Zitron's iHeartMedia-distributed podcast launches. Gives the bubble-economics critique weekly mainstream-podcast distribution.",
    amplifierIds: ["ed-zitron", "better-offline", "iheart"],
    intensity: 4,
  },
  {
    id: "ev-sequoia-600b",
    narrativeId: "n-ai-bubble",
    date: "2024-06-20",
    label: "Sequoia's 'AI's $600B Question'",
    summary:
      "David Cahn (Sequoia partner) quantifies the revenue gap between AI capex and end-customer spending. Gives Wall Street the bubble math.",
    amplifierIds: ["sequoia"],
    intensity: 4,
  },
  {
    id: "ev-goldman-report",
    narrativeId: "n-ai-bubble",
    date: "2024-06-25",
    label: "Goldman Sachs 'Too Much Spend, Too Little Benefit?'",
    summary:
      "Goldman Global Equity Research publishes Jim Covello's bearish AI outlook. Signals institutional-money skepticism.",
    amplifierIds: ["goldman-sachs"],
    intensity: 5,
  },
  {
    id: "ev-sag-game-strike",
    narrativeId: "n-performer-consent",
    date: "2024-07-26",
    label: "SAG-AFTRA video-game strike",
    summary:
      "SAG-AFTRA's interactive-media unit strikes over AI protections for voice performers in video games. Runs into 2025.",
    amplifierIds: ["sag-aftra"],
    intensity: 5,
  },
  {
    id: "ev-empire-ai",
    narrativeId: "n-data-labor",
    date: "2025-05-20",
    label: "Karen Hao's 'Empire of AI' published",
    summary:
      "Penguin Press book documenting AI's data labor, resource footprint, and OpenAI's governance history. Sets the harm-ethics reference work.",
    amplifierIds: ["karen-hao", "mit-tech-review"],
    intensity: 5,
  },
  {
    id: "ev-bartz-anthropic",
    narrativeId: "n-training-infringement",
    date: "2025-06-24",
    label: "Bartz v. Anthropic ruling",
    summary:
      "Judge Alsup issues a split ruling: training on purchased books = fair use, but pirated training corpus = infringement. Reshapes the legal landscape for LLM-training copyright.",
    amplifierIds: ["authors-guild", "matthew-butterick"],
    intensity: 5,
  },
  {
    id: "ev-pauseai-protests",
    narrativeId: "n-pause-moratorium",
    date: "2025-10-15",
    label: "PauseAI global coordinated protests",
    summary:
      "PauseAI organizes synchronized protests across multiple cities calling for frontier AI moratorium.",
    amplifierIds: ["pause-ai", "fli"],
    intensity: 4,
  },
]

export const ACTIVITY_SPANS: ActivitySpan[] = [
  {
    id: "sp-bubble-2024-25",
    narrativeId: "n-ai-bubble",
    start: "2024-05",
    end: "2026-04",
    intensity: 3,
    amplifierIds: ["ed-zitron", "better-offline", "bloomberg", "ft", "futurism", "paris-marx"],
    note: "Sustained bubble-economics coverage.",
  },
  {
    id: "sp-openai-fin-2024",
    narrativeId: "n-openai-unsustainable",
    start: "2024-06",
    end: "2026-04",
    intensity: 3,
    amplifierIds: ["ed-zitron", "bloomberg", "ft", "karen-hao"],
    note: "OpenAI financials under ongoing critical coverage.",
  },
  {
    id: "sp-parrots-ongoing",
    narrativeId: "n-stochastic-parrots",
    start: "2021-04",
    end: "2026-04",
    intensity: 2,
    amplifierIds: ["emily-bender", "alex-hanna", "mahht", "dair"],
    note: "Academic and podcast discourse sustains.",
  },
  {
    id: "sp-xrisk-ongoing",
    narrativeId: "n-extinction-risk",
    start: "2023-04",
    end: "2026-04",
    intensity: 2,
    amplifierIds: ["eliezer-yudkowsky", "miri", "fli", "cais", "pause-ai", "cht", "tristan-harris", "your-undivided-attention", "mo-gawdat", "geoffrey-hinton", "stuart-russell", "yoshua-bengio", "helen-toner", "daniel-schmachtenberger"],
    note: "X-risk advocacy sustained after 2023 peak.",
  },
  {
    id: "sp-pause-ongoing",
    narrativeId: "n-pause-moratorium",
    start: "2023-04",
    end: "2026-04",
    intensity: 2,
    amplifierIds: ["pause-ai", "fli", "cht", "tristan-harris"],
    note: "PauseAI protests continue; CHT sustains humane-tech framing.",
  },
  {
    id: "sp-harm-baseline",
    narrativeId: "n-bias-marginalized",
    start: "2021-01",
    end: "2026-04",
    intensity: 2,
    amplifierIds: ["dair", "ai-now", "safiya-noble", "guardian", "wired", "mit-tech-review"],
    note: "Harms journalism and research ongoing.",
  },
  {
    id: "sp-training-ongoing",
    narrativeId: "n-training-infringement",
    start: "2023-01",
    end: "2026-04",
    intensity: 2,
    amplifierIds: ["authors-guild", "matthew-butterick", "nyt", "getty"],
    note: "Active litigation calendar.",
  },
  {
    id: "sp-data-labor-2024",
    narrativeId: "n-data-labor",
    start: "2024-01",
    end: "2026-04",
    intensity: 2,
    amplifierIds: ["karen-hao", "alex-hanna", "guardian", "wired"],
    note: "Data-labor reporting sustained.",
  },
  {
    id: "sp-surveillance",
    narrativeId: "n-surveillance-power",
    start: "2023-01",
    end: "2026-04",
    intensity: 2,
    amplifierIds: ["meredith-whittaker", "signal", "ai-now"],
    note: "Privacy-first framing ongoing.",
  },
  {
    id: "sp-enshit",
    narrativeId: "n-enshittification",
    start: "2023-06",
    end: "2026-04",
    intensity: 2,
    amplifierIds: ["cory-doctorow", "eff"],
    note: "Doctorow's 'enshittification' framing spreads.",
  },
  {
    id: "sp-sv-political",
    narrativeId: "n-silicon-valley-political",
    start: "2022-01",
    end: "2026-04",
    intensity: 2,
    amplifierIds: ["paris-marx", "tech-wont-save-us", "brian-merchant"],
    note: "Political-economy framing ongoing.",
  },
  {
    id: "sp-reasoning-ongoing",
    narrativeId: "n-llm-reasoning",
    start: "2023-01",
    end: "2026-04",
    intensity: 2,
    amplifierIds: ["gary-marcus", "melanie-mitchell", "erik-hoel", "emily-bender"],
    note: "Capability-skepticism ongoing; spikes with each new model release.",
  },
  {
    id: "sp-agi-distracts",
    narrativeId: "n-agi-distracts",
    start: "2023-05",
    end: "2026-04",
    intensity: 2,
    amplifierIds: ["timnit-gebru", "dair", "emily-bender", "alex-hanna", "meredith-whittaker"],
    note: "Counter-frame vs. x-risk discourse.",
  },
]

// Month utilities
export function monthsBetween(aYm: string, bYm: string): number {
  const [ay, am] = aYm.split("-").map(Number)
  const [by, bm] = bYm.split("-").map(Number)
  return (by - ay) * 12 + (bm - am)
}

export function enumerateMonths(start: string, end: string): string[] {
  const out: string[] = []
  let [y, m] = start.split("-").map(Number)
  const [ey, em] = end.split("-").map(Number)
  while (y < ey || (y === ey && m <= em)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`)
    m++
    if (m > 12) {
      m = 1
      y++
    }
  }
  return out
}

// Compute intensity (0–5) for narrative at a given month
export function getIntensity(narrativeId: string, month: string): number {
  let intensity = 0

  // Activity spans provide a floor
  for (const s of ACTIVITY_SPANS) {
    if (s.narrativeId !== narrativeId) continue
    if (month >= s.start && month <= s.end) {
      intensity = Math.max(intensity, s.intensity)
    }
  }

  // Events add a peak + decay (peak at event month, linear fade over 6 months forward,
  // small pre-spike 1 month back)
  for (const e of TIMELINE_EVENTS) {
    if (e.narrativeId !== narrativeId) continue
    const evMonth = e.date.slice(0, 7)
    const diff = monthsBetween(evMonth, month)
    if (diff < -1 || diff > 6) continue
    let contribution: number
    if (diff < 0) contribution = e.intensity - 2 // slight build-up
    else if (diff === 0) contribution = e.intensity
    else contribution = Math.max(0, e.intensity - diff * 0.8)
    intensity = Math.max(intensity, contribution)
  }

  return Math.min(5, intensity)
}

// Who is the active amplifier set for (narrative, month)?
export function amplifiersActive(narrativeId: string, month: string): string[] {
  const set = new Set<string>()
  for (const s of ACTIVITY_SPANS) {
    if (s.narrativeId !== narrativeId) continue
    if (month >= s.start && month <= s.end) s.amplifierIds.forEach((id) => set.add(id))
  }
  for (const e of TIMELINE_EVENTS) {
    if (e.narrativeId !== narrativeId) continue
    const evMonth = e.date.slice(0, 7)
    const diff = monthsBetween(evMonth, month)
    if (diff >= 0 && diff <= 3) e.amplifierIds.forEach((id) => set.add(id))
  }
  return Array.from(set)
}

export function eventsInMonth(narrativeId: string, month: string): TLEvent[] {
  return TIMELINE_EVENTS.filter(
    (e) => e.narrativeId === narrativeId && e.date.slice(0, 7) === month
  )
}
