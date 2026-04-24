import type { Cluster, Narrative } from "@/types"

// Narratives are specific claims distilled from entities' documented public
// positions. An entity appears under a narrative only where it has explicitly
// voiced that claim (see the entity's "Documented positions" for the record).
export const NARRATIVES: Narrative[] = [
  {
    id: "n-ai-bubble",
    claim: "Generative AI is a financial bubble",
    cluster: "bubble-econ",
    summary:
      "The commercial viability of frontier AI — training costs, inference costs, user willingness-to-pay, enterprise adoption — does not support current valuations. Expect a correction.",
    elevatedBy: [
      "ed-zitron",
      "better-offline",
      "brian-merchant",
      "cory-doctorow",
      "404-media",
      "tech-wont-save-us",
      "paris-marx",
      "futurism",
      "bloomberg",
      "ft",
      "goldman-sachs",
      "sequoia",
    ],
  },
  {
    id: "n-openai-unsustainable",
    claim: "OpenAI and the LLM industry are structurally unprofitable",
    cluster: "bubble-econ",
    summary:
      "Unit economics don't work: models cost too much to train and serve, revenue per user is too low, and the product has no moat against open-weight competition. Extended focus on OpenAI's finances.",
    elevatedBy: ["ed-zitron", "better-offline", "karen-hao", "bloomberg", "ft", "goldman-sachs", "sequoia"],
  },
  {
    id: "n-enshittification",
    claim: "AI is an 'enshittification' vector for incumbent platforms",
    cluster: "bubble-econ",
    summary:
      "Generative AI is being deployed to extract more rent from platform users and lock in monopoly control over data and compute — not to create genuine consumer value.",
    elevatedBy: ["cory-doctorow", "eff"],
  },
  {
    id: "n-silicon-valley-political",
    claim: "Silicon Valley tech (incl. AI) is a political project harming workers",
    cluster: "bubble-econ",
    summary:
      "AI rollout is downstream of a larger Silicon Valley agenda that concentrates wealth, undermines labor, and should be analyzed through political economy rather than neutral 'innovation' framing.",
    elevatedBy: ["paris-marx", "tech-wont-save-us", "brian-merchant"],
  },
  {
    id: "n-stochastic-parrots",
    claim: "LLMs are 'stochastic parrots', not understanding engines",
    cluster: "harm-ethics",
    summary:
      "Large language models are sophisticated pattern-matchers over linguistic form with no access to meaning; marketing them as 'reasoning' or 'understanding' systems is technically wrong and causes policy harm.",
    elevatedBy: ["emily-bender", "timnit-gebru", "alex-hanna", "mahht", "dair"],
  },
  {
    id: "n-bias-marginalized",
    claim: "Deployed AI amplifies bias and harms marginalized groups",
    cluster: "harm-ethics",
    summary:
      "Documented harms of commercial AI systems — facial recognition, hiring, healthcare triage, generative outputs — disproportionately fall on Black, Brown, and low-income people. Treat this as the primary AI-policy issue, not speculative long-term risk.",
    elevatedBy: ["timnit-gebru", "dair", "emily-bender", "safiya-noble", "ai-now", "karen-hao", "guardian", "wired", "mit-tech-review"],
  },
  {
    id: "n-surveillance-power",
    claim: "AI is fundamentally about surveillance and corporate power concentration",
    cluster: "harm-ethics",
    summary:
      "'AI' is best understood as an outgrowth of the surveillance-data economy; the policy response is antitrust, privacy law, and refusal — not 'alignment research'.",
    elevatedBy: ["meredith-whittaker", "signal", "ai-now"],
  },
  {
    id: "n-data-labor",
    claim: "The AI industry runs on exploited global data labor",
    cluster: "harm-ethics",
    summary:
      "Data-labeling, RLHF-rating, and content-moderation workers — largely in Kenya, Venezuela, the Philippines — are paid poverty wages to render toxic content and train models they will never benefit from.",
    elevatedBy: ["karen-hao", "alex-hanna", "dair", "wired", "guardian", "mit-tech-review"],
  },
  {
    id: "n-agi-distracts",
    claim: "AGI / extinction-risk discourse distracts from documented present harms",
    cluster: "harm-ethics",
    summary:
      "Focusing public attention on speculative future catastrophes lets the AI industry avoid accountability for real, current harms — and aligns conveniently with the same labs building the systems.",
    elevatedBy: ["timnit-gebru", "dair", "emily-bender", "alex-hanna", "meredith-whittaker"],
  },
  {
    id: "n-llm-reasoning",
    claim: "LLMs lack robust reasoning — benchmarks overstate generalization",
    cluster: "tech-skeptic",
    summary:
      "Published capability claims rely on benchmarks that leak into training data or reward surface pattern-matching; measured tests of abstraction and out-of-distribution reasoning show much weaker performance. Deep learning alone will not reach AGI.",
    elevatedBy: ["gary-marcus", "melanie-mitchell", "erik-hoel", "emily-bender"],
  },
  {
    id: "n-extinction-risk",
    claim: "Advanced AI poses an extinction-level risk to humanity",
    cluster: "x-risk",
    summary:
      "Sufficiently capable AI systems may pursue goals misaligned with human values, resist correction, and cause catastrophic or irreversible harm. Alignment is currently unsolved. Treat this as a top global priority.",
    elevatedBy: ["eliezer-yudkowsky", "miri", "fli", "cais", "pause-ai", "tristan-harris", "aza-raskin", "cht", "your-undivided-attention", "yuval-harari", "mo-gawdat", "geoffrey-hinton", "stuart-russell", "yoshua-bengio", "helen-toner", "daniel-schmachtenberger"],
  },
  {
    id: "n-pause-moratorium",
    claim: "A moratorium on frontier AI training is needed",
    cluster: "x-risk",
    summary:
      "An international pause or treaty should halt training of models more capable than current frontier systems until alignment and governance catch up.",
    elevatedBy: ["fli", "pause-ai", "eliezer-yudkowsky", "cht", "tristan-harris", "aza-raskin", "yuval-harari", "stuart-russell", "yoshua-bengio"],
  },
  {
    id: "n-performer-consent",
    claim: "Performer consent required for AI training on likenesses/voices",
    cluster: "labor",
    summary:
      "AI-generated performances without actor/voice-artist consent and compensation are a theft of likeness and a collective-bargaining violation. Codified in recent SAG-AFTRA and WGA contracts.",
    elevatedBy: ["sag-aftra", "wga"],
  },
  {
    id: "n-no-ai-writing",
    claim: "AI may not write or rewrite literary/creative material without consent",
    cluster: "labor",
    summary:
      "Covered writing must be done by human writers; AI-generated text is not 'source material'. Generative models cannot train on writers' work without licensing.",
    elevatedBy: ["wga", "nwu", "brian-merchant"],
  },
  {
    id: "n-training-infringement",
    claim: "Unconsented training on copyrighted work is infringement",
    cluster: "copyright",
    summary:
      "Scraping text, images, audio, or code to train commercial AI models — without license or authorial consent — infringes copyright and trademark. Courts are now being asked to decide.",
    elevatedBy: ["authors-guild", "nyt", "getty", "matthew-butterick", "nwu"],
  },
]

export function narrativesByCluster(cluster: Cluster): Narrative[] {
  return NARRATIVES.filter((n) => n.cluster === cluster)
}

export function narrativesForEntity(entityId: string): Narrative[] {
  return NARRATIVES.filter((n) => n.elevatedBy.includes(entityId))
}
