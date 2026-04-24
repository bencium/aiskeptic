import type { ClusterMeta } from "@/types"

export const CLUSTERS: ClusterMeta[] = [
  {
    id: "bubble-econ",
    label: "Bubble / Economics",
    color: "#f59e0b",
    description:
      "Argues AI is overhyped, unprofitable, or a speculative bubble. Critiques of valuations, capex, and commercial viability of generative AI.",
  },
  {
    id: "harm-ethics",
    label: "Harm / Ethics",
    color: "#3b82f6",
    description:
      "Focus on documented harms of deployed AI systems: bias, surveillance, environmental cost, exploited data workers, data provenance.",
  },
  {
    id: "tech-skeptic",
    label: "Technical Skeptic",
    color: "#10b981",
    description:
      "Argues current deep-learning / LLM approaches will not reach AGI or general reasoning. Methodological critiques of benchmarks and capability claims.",
  },
  {
    id: "x-risk",
    label: "Existential Risk",
    color: "#8b5cf6",
    description:
      "Argues advanced AI poses catastrophic or extinction-level risk to humanity. Calls for pauses, moratoriums, or compute governance.",
  },
  {
    id: "labor",
    label: "Labor / Creative",
    color: "#ef4444",
    description:
      "Worker and creative-industry organizing against AI displacement and unconsented training data. Strikes, collective bargaining, policy advocacy.",
  },
  {
    id: "copyright",
    label: "Copyright / IP",
    color: "#06b6d4",
    description:
      "Legal challenges and advocacy around training data, fair use, and author/artist/publisher rights over generative AI outputs.",
  },
]

export function clusterById(id: string): ClusterMeta | undefined {
  return CLUSTERS.find((c) => c.id === id)
}
