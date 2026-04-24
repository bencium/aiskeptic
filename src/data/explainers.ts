import type { Cluster } from "@/types"

export interface Explainer {
  entityId: string
  headline: string // one-line "why they're skeptic" in plain language
  body: string // 2-3 paragraphs, plain language
}

// Plain-language summaries for top voices per cluster. Written to explain
// WHAT the entity does and WHY they say they do it, drawing on their public
// statements and documented position — not speculation about hidden motives.
// Cluster grouping follows the atlas.
export const EXPLAINERS_BY_CLUSTER: Record<Cluster, Explainer[]> = {
  "bubble-econ": [
    {
      entityId: "ed-zitron",
      headline: "The journalist who does the math on OpenAI's P&L",
      body:
        "Ed Zitron runs a tech PR firm by day and writes 'Where's Your Ed At' and hosts the iHeart podcast 'Better Offline' by night. His stated motivation is that tech journalists kept repeating AI companies' press releases without checking the numbers — so he started checking them.\n\nHis core argument: OpenAI and most of the generative AI industry burn cash on every customer, and scaling up makes the loss bigger, not smaller. He reads the leaked financials, does the unit-economics math, and publishes what he sees.\n\nStakes: his newsletter subscriptions and podcast depend on a clear anti-hype position. He is commercially rewarded for being right AND for being loud. Both are possible at the same time.",
    },
    {
      entityId: "paris-marx",
      headline: "A leftist journalist reframing tech as political economy",
      body:
        "Paris Marx hosts 'Tech Won't Save Us' and writes the 'Disconnect' newsletter. Their stated view is that Silicon Valley — and AI as its current face — should be analyzed the way we analyze any powerful industry: through labor, capital, and political economy, not through the 'disruption' framing tech companies prefer.\n\nMarx interviews academics, journalists, and workers on the human costs of the AI buildout: data labor, power, water, compute lock-in, and labor displacement. The critique is consistent and ideological, and they don't pretend otherwise.\n\nStakes: listener-supported via Patreon; audience size is tied to the consistency of the critique.",
    },
    {
      entityId: "brian-merchant",
      headline: "The labor-history reporter who says Luddism was right",
      body:
        "Brian Merchant wrote 'Blood in the Machine', a history of the original Luddites that treats the current AI backlash as a legitimate continuation. He was formerly the LA Times tech columnist; now writes the 'Blood in the Machine' newsletter.\n\nHis stated view: when a new technology is introduced without worker consent and used primarily to cut labor costs, opposition to it is not reactionary — it is rational self-defense. He applies this frame to AI-driven layoffs, unconsented creative-work training, and voice-actor displacement.\n\nStakes: book royalties + newsletter subs; his visibility is tied to the labor-critique frame.",
    },
    {
      entityId: "goldman-sachs",
      headline: "Wall Street's own bubble-skepticism",
      body:
        "In June 2024 Goldman Sachs' Global Equity Research published 'Gen AI: Too Much Spend, Too Little Benefit?' — featuring Jim Covello, Head of Global Equity Research, arguing that the hundreds of billions being spent on AI infrastructure don't have visible return, and that the problems AI is being sold to solve aren't worth the cost.\n\nWhy a bank would publish this: institutional equity clients pay for skeptical, hedged analysis on whether to keep buying the Nvidia / hyperscaler trade. Covello's job is to help those clients avoid buying the top of a hype cycle.\n\nStakes: Goldman is a research vendor. Being wrong in either direction costs clients. Skepticism sells to cautious institutional money.",
    },
  ],
  "harm-ethics": [
    {
      entityId: "timnit-gebru",
      headline: "Former Google ethics lead who started her own institute",
      body:
        "Timnit Gebru was co-lead of Google's Ethical AI team until she was fired in December 2020 over the 'Stochastic Parrots' paper (co-authored with Emily Bender), which argued that large language models encode bias, carry environmental cost, and shouldn't be deployed as 'understanding' systems.\n\nShe then founded DAIR, an independent institute funded by the MacArthur, Ford, and Open Society foundations. Her stated motivation is that corporate AI labs can't do honest harms research because their business depends on the systems they're researching.\n\nStakes: founded her own org after a specific institutional rupture. Funding comes from diversified foundations, not AI companies. The grievance is documented and material.",
    },
    {
      entityId: "emily-bender",
      headline: "A linguist who keeps pointing out that language ≠ understanding",
      body:
        "Emily Bender is a computational linguist at the University of Washington. She co-authored the 'Stochastic Parrots' paper and co-hosts 'Mystery AI Hype Theater 3000' — a long-running podcast that debunks inflated AI-capability claims from a technical-linguistic angle.\n\nHer stated view: LLMs produce text that looks like meaning but is not meaning. Treating them as if they understood leads to bad product design, bad policy, and real harm — especially when deployed on vulnerable populations.\n\nStakes: academic salary. No commercial incentive; if anything, her position is costly in Silicon Valley.",
    },
    {
      entityId: "meredith-whittaker",
      headline: "Now runs Signal because she doesn't trust the alternative",
      body:
        "Meredith Whittaker co-founded the AI Now Institute while at Google, then left Google in 2019 after leading the Google Walkout and Project Maven protests. She is now President of the Signal Foundation.\n\nHer stated view: 'AI' is best understood as an outgrowth of the surveillance-data economy, and the policy response should be antitrust and privacy law — not 'alignment research' about future superintelligence. Signal, in her framing, is a proof-of-concept for an alternative model.\n\nStakes: runs a direct alternative to AI-surveillance business models. Ex-Google grievance is public. Position and role are tightly aligned.",
    },
    {
      entityId: "karen-hao",
      headline: "The journalist who documented the workers AI depends on",
      body:
        "Karen Hao was a senior editor at MIT Technology Review and now writes long-form journalism independently. Her 2025 book 'Empire of AI' traces the data labor (Kenya, Venezuela, the Philippines), the compute footprint, and OpenAI's governance history.\n\nHer stated motivation: mainstream coverage of AI treats it as a feat of engineering. She thinks the whole supply chain — cheap global labor, resource extraction, opaque governance — belongs in the story.\n\nStakes: book-advance and journalism revenue; her position is the product.",
    },
  ],
  "tech-skeptic": [
    {
      entityId: "gary-marcus",
      headline: "A cognitive scientist who's been saying 'LLMs aren't AGI' since 2012",
      body:
        "Gary Marcus is a cognitive scientist, NYU professor emeritus, and entrepreneur. He founded Geometric Intelligence (acquired by Uber, 2016), which was a symbolic-AI startup positioned explicitly against pure deep learning.\n\nHe's been arguing for over a decade that deep learning alone won't reach robust general intelligence, and that hybrid approaches combining symbolic reasoning with neural nets are necessary. On Substack and in Senate testimony, he now frames this as a warning against overclaiming to the public and policymakers.\n\nStakes: his Substack is a top-revenue AI newsletter. He has founded and sold companies positioned on his technical thesis. The position has made him commercially successful as a critic — both things are true.",
    },
    {
      entityId: "melanie-mitchell",
      headline: "A measured complex-systems researcher, not a doomer",
      body:
        "Melanie Mitchell is a professor at the Santa Fe Institute and the author of 'Artificial Intelligence: A Guide for Thinking Humans'. She runs careful, empirical tests on whether LLMs can really reason — or whether benchmark scores overstate generalization.\n\nHer position is quieter than most in this atlas: yes LLMs are impressive, yes they're overhyped, yes benchmarks contaminate the evidence, no the sky is not falling. She writes as a scientist, not as an advocate.\n\nStakes: academic salary. Extremely low commercial incentive to hold this position.",
    },
  ],
  "x-risk": [
    {
      entityId: "eliezer-yudkowsky",
      headline: "Has spent 20+ years arguing AI will kill everyone",
      body:
        "Eliezer Yudkowsky co-founded MIRI in 2000 and has been writing about the risk that sufficiently capable AI will kill all humans for longer than 'AI safety' has been a recognized field. His 2023 TIME op-ed called for an international moratorium on frontier AI training — enforced by airstrikes on rogue data centers if necessary.\n\nHis argument: alignment — making sure a superhuman AI pursues human-compatible goals — is an unsolved technical problem. Racing to more capable systems without solving it is civilizationally suicidal.\n\nStakes: MIRI is his livelihood. MIRI is primarily donor-funded by Open Philanthropy and aligned donors who share the x-risk priors. The cause and the institutional dependency are fully intertwined.",
    },
    {
      entityId: "fli",
      headline: "Published the 'Pause AI' open letter — and took Buterin's SHIB",
      body:
        "Future of Life Institute is led by MIT physicist Max Tegmark. In March 2023 it published the widely-signed 'Pause Giant AI Experiments' open letter; it also runs a significant AI-safety research grantmaking program.\n\nIt received a major portion of Vitalik Buterin's 2021 SHIB-token donation (nominally ~$665M) and Elon Musk's 2015 grant for the original AI-safety program. That makes FLI structurally dependent on a small number of x-risk-sympathetic megadonors.\n\nStakes: heavy single-donor concentration. The organization's agenda and its funders' views are, by design, aligned.",
    },
    {
      entityId: "open-phil",
      headline: "The single biggest donor to the AI-safety ecosystem",
      body:
        "Open Philanthropy is the grantmaking vehicle primarily funded by Dustin Moskovitz (Facebook co-founder) and Cari Tuna via Good Ventures. Its 'potential risks from advanced AI' program has funded MIRI, CAIS, and many aligned researchers — making it the structural center of x-risk-focused AI-safety work.\n\nStated mission: maximize impact-per-dollar on important problems. Founders and staff hold strong priors about AI risk; the grantmaking reflects those priors.\n\nStakes: the organization's priorities are effectively set by one donor family. If you want to understand why x-risk-focused research is so well-resourced compared to harms research, Open Phil is a large part of the answer.",
    },
    {
      entityId: "tristan-harris",
      headline: "The ex-Googler who made 'humane technology' a movement",
      body:
        "Tristan Harris was Google's Design Ethicist until he left around 2015 to argue publicly that the attention economy was an intentional design choice, not a neutral outcome. He co-founded the Center for Humane Technology in 2018. In March 2023 he and Aza Raskin gave a talk called 'The AI Dilemma' that went viral on YouTube days before FLI published its Pause letter — it's arguably where the modern public AI-risk discourse starts.\n\nHis framing is distinctive: not quite Yudkowsky's 'superintelligence will kill us' and not quite Gebru's 'current harms to marginalized people are the issue.' It's closer to: 'social media's rollout was the training run; we saw what unchecked optimization did; AI will do that a hundred times over if we don't govern it now.' He testified at Schumer's AI Insight Forum in September 2023.\n\nStakes: ex-Google credential is central to how he gets a hearing. CHT is his income and his platform. The position and the paycheck are fully aligned — not as a criticism, just as a fact.",
    },
    {
      entityId: "mo-gawdat",
      headline: "Ex-Google X executive selling 'Scary Smart' to general audiences",
      body:
        "Mo Gawdat was Chief Business Officer at Google X (the moonshot lab) until 2018. His 2021 book 'Scary Smart' argues that AI is inevitable and imminent, and that humanity should 'raise' it well — framed partly in spiritual/humanist terms after his son's death. He hosts the 'Slo Mo' podcast and has become a fixture on Steven Bartlett's 'Diary of a CEO', which reaches tens of millions.\n\nWhat he represents in this atlas: the mainstream-podcast channel of AI-skepticism. The Gebru/Bender audience is academic; the Yudkowsky audience is rationalist-internet. Gawdat reaches general audiences who don't follow AI news and wouldn't read a FLI open letter — often the first time they encounter the idea that AI is a civilizational question.\n\nStakes: ex-Google credential is the platform. 'Scary Smart' book sales + paid speaking + podcast revenue are the economic structure around the position. His reception is mixed — some see him as important awareness-raising, others see him as theatrical and sensationalist. Both can be true.",
    },
  ],
  labor: [
    {
      entityId: "sag-aftra",
      headline: "160,000 performers struck over their voices and faces",
      body:
        "SAG-AFTRA is the US union for film, TV, and voice performers. The 2023 film-TV strike and the 2024–25 video-game strike both had AI protections at the center: studios cannot scan a performer's likeness, use a 'digital replica' of their voice, or train models on their work without consent and compensation.\n\nMotivation is not speculative. Voice actors were already losing gigs to AI clones; background actors were being scanned and asked to sign away their likeness rights in perpetuity. The union bargained to stop it.\n\nStakes: institutional survival. AI without performer protections dilutes the collective-bargaining unit. The position is the union's fiduciary obligation to its members.",
    },
    {
      entityId: "wga",
      headline: "Secured the first AI clauses in a major US labor contract",
      body:
        "The Writers Guild of America's 2023 strike produced contract language that (a) AI-generated material is not 'source material' and cannot replace writer credits; (b) studios cannot require writers to use AI; (c) writers' work cannot be used to train models without consent.\n\nThis language is now the template most other creative unions are benchmarking against.\n\nStakes: same as SAG-AFTRA — institutional survival of collective bargaining against an employer practice (generative AI for writing) that directly displaces members.",
    },
  ],
  copyright: [
    {
      entityId: "nyt",
      headline: "Suing OpenAI while also competing with it",
      body:
        "In December 2023 The New York Times Company filed NYT v. Microsoft/OpenAI in SDNY, alleging that OpenAI trained GPT models on millions of Times articles without license and that the resulting chatbot substitutes for Times content.\n\nTwo true things at once: the legal claim is a real copyright question the courts are deciding, AND the Times has a direct commercial interest — a licensing settlement preserves its subscription business against free AI-generated summaries.\n\nStakes: active plaintiff. Competing product (AI-generated answers) directly threatens subscription revenue. Both create motivation; neither makes the underlying claim wrong.",
    },
    {
      entityId: "authors-guild",
      headline: "Lead plaintiff in the biggest book-training lawsuit",
      body:
        "The Authors Guild organized a class-action suit with John Grisham, Jodi Picoult, George R.R. Martin, and others against OpenAI in 2023. Claim: OpenAI ingested pirated book corpora to train GPT, which constitutes infringement and deprives authors of licensing revenue.\n\nThe Guild's stated position: authors are the original labor being uncompensated, and collective litigation is the only way to force a licensing market.\n\nStakes: member-funded nonprofit; a win creates a member-benefit licensing scheme. Active litigant.",
    },
    {
      entityId: "matthew-butterick",
      headline: "The designer-lawyer suing every major generative model",
      body:
        "Matthew Butterick is an attorney (and noted typography-book author) who partnered with the Joseph Saveri law firm to bring a series of class-action copyright suits: GitHub Copilot (code), Stability AI / Midjourney / DeviantArt (images), OpenAI (text). His site llmlitigation.com tracks all of them.\n\nStated motivation: the creators who made the training corpus are entitled to something. Consent, credit, or compensation — pick at least one.\n\nStakes: contingency-fee litigation. He gets paid if and when a suit wins or settles.",
    },
  ],
}
