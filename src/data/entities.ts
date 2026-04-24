import type { Entity } from "@/types"

// All entries are drawn from publicly available sources: official websites,
// published articles, author bios, and reported coverage. Positions summarize
// these individuals' documented public statements — they are not characterizations
// beyond what the sources show. Funding entries appear only where publicly
// disclosed (official donor pages, 990 filings, published reporting).
//
// This dataset is intentionally seeded to be representative, not exhaustive.
// Add, correct, or annotate as your research develops.

export const ENTITIES: Entity[] = [
  // -------- BUBBLE / ECONOMICS --------
  {
    id: "ed-zitron",
    name: "Ed Zitron",
    type: "individual",
    cluster: "bubble-econ",
    bio: "PR CEO and tech journalist. Argues generative AI is commercially unviable and a financial bubble.",
    positions: [
      "OpenAI and the generative AI industry are unprofitable and structurally unsustainable",
      "Large-language-model products are a 'rot-economy' phenomenon inflating tech valuations",
      "AI coverage in mainstream tech press is credulous and compromised",
    ],
    affiliations: [
      { label: "EZPR (CEO/Founder)", source: { url: "https://ezpr.com/", title: "EZPR", publisher: "ezpr.com" } },
      { label: "Where's Your Ed At (newsletter)", source: { url: "https://www.wheresyoured.at/", title: "Where's Your Ed At", publisher: "Substack/Ghost" } },
      { label: "Better Offline (podcast host)", entityId: "better-offline", source: { url: "https://www.iheart.com/podcast/139-better-offline-151336461/", title: "Better Offline", publisher: "iHeartMedia" } },
    ],
    funding: [
      { source: "Newsletter subscriptions + PR business (EZPR)", note: "No public grant or donor disclosures." },
      { source: "iHeartMedia podcast network (Better Offline)", citation: { url: "https://www.iheart.com/podcast/139-better-offline-151336461/", title: "Better Offline on iHeart", publisher: "iHeartMedia" } },
    ],
    reach: [
      { metric: "Newsletter", value: "70k+ subscribers (self-reported 2024)", source: { url: "https://www.wheresyoured.at/", title: "Where's Your Ed At", publisher: "wheresyoured.at" } },
    ],
    connections: ["better-offline", "iheart", "paris-marx", "brian-merchant"],
    sources: [
      { url: "https://www.wheresyoured.at/subprimeai/", title: "The Subprime AI Crisis", publisher: "Where's Your Ed At" },
      { url: "https://www.wheresyoured.at/oai-business/", title: "OpenAI Is A Bad Business", publisher: "Where's Your Ed At" },
    ],
  },
  {
    id: "better-offline",
    name: "Better Offline",
    type: "podcast",
    cluster: "bubble-econ",
    bio: "Weekly podcast from iHeartMedia hosted by Ed Zitron, covering tech industry criticism with heavy AI focus.",
    positions: [
      "Generative AI is a financial bubble",
      "Platform decay ('rot economy') drives tech business models",
    ],
    affiliations: [
      { label: "Host: Ed Zitron", entityId: "ed-zitron" },
      { label: "Publisher: iHeartMedia", entityId: "iheart" },
    ],
    funding: [
      { source: "iHeartMedia (publisher / advertising)", citation: { url: "https://www.iheart.com/podcast/139-better-offline-151336461/", title: "Better Offline", publisher: "iHeartMedia" } },
    ],
    reach: [],
    connections: ["ed-zitron", "iheart"],
    sources: [{ url: "https://www.iheart.com/podcast/139-better-offline-151336461/", title: "Better Offline show page", publisher: "iHeartMedia" }],
  },
  {
    id: "paris-marx",
    name: "Paris Marx",
    type: "individual",
    cluster: "bubble-econ",
    bio: "Tech journalist and critic. Hosts 'Tech Won't Save Us'; writes on Silicon Valley's political economy.",
    positions: [
      "Silicon Valley tech sector, including AI, advances a political project that harms workers and the public",
      "Coverage should center labor, environment, and material harms of AI infrastructure",
    ],
    affiliations: [
      { label: "Tech Won't Save Us (host)", entityId: "tech-wont-save-us", source: { url: "https://techwontsave.us/", title: "Tech Won't Save Us", publisher: "techwontsave.us" } },
      { label: "Disconnect (newsletter)", source: { url: "https://disconnect.blog/", title: "Disconnect", publisher: "disconnect.blog" } },
    ],
    funding: [
      { source: "Listener support via Patreon", citation: { url: "https://www.patreon.com/techwontsaveus", title: "Tech Won't Save Us on Patreon", publisher: "Patreon" } },
    ],
    reach: [],
    connections: ["tech-wont-save-us", "brian-merchant", "ed-zitron"],
    sources: [{ url: "https://techwontsave.us/", title: "Tech Won't Save Us", publisher: "techwontsave.us" }],
  },
  {
    id: "tech-wont-save-us",
    name: "Tech Won't Save Us",
    type: "podcast",
    cluster: "bubble-econ",
    bio: "Weekly interview podcast hosted by Paris Marx. Long-running critical tech podcast; frequent AI focus.",
    positions: ["Tech industry critique; labor-centered lens on AI"],
    affiliations: [
      { label: "Host: Paris Marx", entityId: "paris-marx" },
    ],
    funding: [
      { source: "Patreon (listener-supported)", citation: { url: "https://www.patreon.com/techwontsaveus", title: "TWSU Patreon", publisher: "Patreon" } },
    ],
    reach: [],
    connections: ["paris-marx"],
    sources: [{ url: "https://techwontsave.us/", title: "Tech Won't Save Us", publisher: "techwontsave.us" }],
  },
  {
    id: "brian-merchant",
    name: "Brian Merchant",
    type: "individual",
    cluster: "bubble-econ",
    bio: "Journalist and author of 'Blood in the Machine'. Writes on AI, labor, and the history of Luddism.",
    positions: [
      "AI rollout is fundamentally a labor story — displacement and wage compression",
      "Modern anti-AI organizing is a legitimate heir to historical Luddism",
    ],
    affiliations: [
      { label: "Blood in the Machine (newsletter)", source: { url: "https://www.bloodinthemachine.com/", title: "Blood in the Machine", publisher: "Substack" } },
      { label: "Former LA Times tech columnist", source: { url: "https://www.latimes.com/", title: "LA Times", publisher: "LA Times" } },
      { label: "AI Now Institute (fellow, reported 2024)", entityId: "ai-now" },
    ],
    funding: [
      { source: "Newsletter subscriptions + book sales + fellowship support" },
    ],
    reach: [],
    connections: ["ai-now", "ed-zitron", "paris-marx"],
    sources: [
      { url: "https://www.bloodinthemachine.com/", title: "Blood in the Machine", publisher: "bloodinthemachine.com" },
    ],
  },
  {
    id: "cory-doctorow",
    name: "Cory Doctorow",
    type: "individual",
    cluster: "bubble-econ",
    bio: "Author and activist. Special adviser to the EFF. Coined 'enshittification'; writes extensively on AI, platforms, and antitrust.",
    positions: [
      "Generative AI is an 'enshittification' vector for incumbent platforms",
      "AI hype serves to lock in monopoly control over data and compute",
    ],
    affiliations: [
      { label: "Electronic Frontier Foundation (special adviser)", entityId: "eff", source: { url: "https://www.eff.org/about/staff/cory-doctorow", title: "Cory Doctorow at EFF", publisher: "EFF" } },
      { label: "Pluralistic (newsletter)", source: { url: "https://pluralistic.net/", title: "Pluralistic", publisher: "pluralistic.net" } },
    ],
    funding: [
      { source: "Author royalties + EFF affiliation" },
    ],
    reach: [],
    connections: ["eff", "ed-zitron"],
    sources: [
      { url: "https://pluralistic.net/2024/04/04/teach-me-how-to-shruggie/", title: "Enshittification and AI", publisher: "Pluralistic" },
    ],
  },
  {
    id: "404-media",
    name: "404 Media",
    type: "outlet",
    cluster: "bubble-econ",
    bio: "Journalist-owned tech news outlet. Heavy reporting on AI industry, training data, and deepfakes.",
    positions: [
      "Investigative skepticism of AI industry claims and training-data practices",
    ],
    affiliations: [
      { label: "Founders: Jason Koebler, Sam Cole, Emanuel Maiberg, Joseph Cox (ex-Motherboard/VICE)", source: { url: "https://www.404media.co/about/", title: "About 404 Media", publisher: "404 Media" } },
    ],
    funding: [
      { source: "Reader subscriptions (journalist-owned)", citation: { url: "https://www.404media.co/about/", title: "About 404 Media", publisher: "404 Media" } },
    ],
    reach: [],
    connections: [],
    sources: [{ url: "https://www.404media.co/about/", title: "About 404 Media", publisher: "404 Media" }],
  },
  {
    id: "iheart",
    name: "iHeartMedia",
    type: "outlet",
    cluster: "bubble-econ",
    bio: "Major US audio/podcast publisher. Distributes Better Offline and other tech-critical shows.",
    positions: ["Publisher — no editorial position per se, but hosts bubble-econ content"],
    affiliations: [
      { label: "Publisher of Better Offline", entityId: "better-offline" },
    ],
    funding: [{ source: "Advertising, subscription (publicly traded)" }],
    reach: [],
    connections: ["better-offline"],
    sources: [{ url: "https://www.iheartmedia.com/", title: "iHeartMedia", publisher: "iHeartMedia" }],
  },

  // -------- HARM / ETHICS --------
  {
    id: "timnit-gebru",
    name: "Timnit Gebru",
    type: "individual",
    cluster: "harm-ethics",
    bio: "Computer scientist. Founder of DAIR Institute. Co-author of 'On the Dangers of Stochastic Parrots'.",
    positions: [
      "Current LLM trajectory amplifies bias, environmental cost, and harms to marginalized groups",
      "'AGI' discourse distracts from documented harms of deployed systems",
    ],
    affiliations: [
      { label: "DAIR Institute (founder)", entityId: "dair", source: { url: "https://www.dair-institute.org/team/", title: "DAIR Team", publisher: "DAIR" } },
      { label: "Former Google (fired 2020)", source: { url: "https://www.washingtonpost.com/technology/2020/12/03/timnit-gebru-google-fired/", title: "Google's AI Ethics Lead's Firing", publisher: "Washington Post" } },
      { label: "Co-author, 'Stochastic Parrots' (2021)", source: { url: "https://dl.acm.org/doi/10.1145/3442188.3445922", title: "On the Dangers of Stochastic Parrots", publisher: "ACM FAccT" } },
    ],
    funding: [
      { source: "Academic salary + DAIR grants (see DAIR)", citation: { url: "https://www.dair-institute.org/about/", title: "About DAIR", publisher: "DAIR" } },
    ],
    reach: [],
    connections: ["dair", "emily-bender", "ai-now", "meredith-whittaker"],
    sources: [
      { url: "https://www.dair-institute.org/team/", title: "Timnit Gebru — DAIR", publisher: "DAIR" },
      { url: "https://dl.acm.org/doi/10.1145/3442188.3445922", title: "Stochastic Parrots paper", publisher: "ACM FAccT" },
    ],
  },
  {
    id: "dair",
    name: "DAIR Institute",
    type: "institute",
    cluster: "harm-ethics",
    bio: "Distributed AI Research Institute. Independent research on algorithmic harm. Founded by Timnit Gebru in 2021.",
    positions: [
      "Research on AI harms centered on historically marginalized communities",
      "Critical of 'AI safety / existential risk' framing as diverting from present harms",
    ],
    affiliations: [
      { label: "Founder: Timnit Gebru", entityId: "timnit-gebru" },
    ],
    funding: [
      { source: "MacArthur Foundation", citation: { url: "https://www.macfound.org/grantee/distributed-ai-research-dair-institute/", title: "MacArthur DAIR grant page", publisher: "MacArthur Foundation" } },
      { source: "Ford Foundation", note: "Listed on DAIR's funders page.", citation: { url: "https://www.dair-institute.org/about/", title: "DAIR About", publisher: "DAIR" } },
      { source: "Rockefeller Foundation, Kapor Center, Open Society Foundations (per DAIR 'About')", citation: { url: "https://www.dair-institute.org/about/", title: "DAIR About", publisher: "DAIR" } },
    ],
    reach: [],
    connections: ["timnit-gebru", "emily-bender"],
    sources: [{ url: "https://www.dair-institute.org/about/", title: "DAIR About", publisher: "DAIR" }],
  },
  {
    id: "emily-bender",
    name: "Emily M. Bender",
    type: "individual",
    cluster: "harm-ethics",
    bio: "Linguistics professor, University of Washington. Co-author 'Stochastic Parrots'. Co-hosts 'Mystery AI Hype Theater 3000'.",
    positions: [
      "LLMs are 'stochastic parrots' — not understanding-engines, and marketing them as such causes harm",
      "AI hype cycle systematically misleads the public and policymakers",
    ],
    affiliations: [
      { label: "University of Washington (Professor of Linguistics)", source: { url: "https://faculty.washington.edu/ebender/", title: "Emily M. Bender faculty page", publisher: "UW" } },
      { label: "Mystery AI Hype Theater 3000 (co-host)", entityId: "mahht", source: { url: "https://www.dair-institute.org/maiht3k/", title: "Mystery AI Hype Theater 3000", publisher: "DAIR" } },
    ],
    funding: [{ source: "Academic salary + research grants" }],
    reach: [],
    connections: ["timnit-gebru", "dair", "mahht", "alex-hanna"],
    sources: [{ url: "https://faculty.washington.edu/ebender/", title: "Emily M. Bender", publisher: "UW" }],
  },
  {
    id: "alex-hanna",
    name: "Alex Hanna",
    type: "individual",
    cluster: "harm-ethics",
    bio: "Sociologist. Director of Research at DAIR Institute. Co-hosts Mystery AI Hype Theater 3000 with Emily Bender.",
    positions: ["AI harms research; critique of data labor practices"],
    affiliations: [
      { label: "DAIR Institute (Director of Research)", entityId: "dair" },
      { label: "Mystery AI Hype Theater 3000 (co-host)", entityId: "mahht" },
    ],
    funding: [{ source: "Via DAIR Institute" }],
    reach: [],
    connections: ["dair", "emily-bender", "mahht"],
    sources: [{ url: "https://www.dair-institute.org/team/", title: "DAIR Team", publisher: "DAIR" }],
  },
  {
    id: "mahht",
    name: "Mystery AI Hype Theater 3000",
    type: "podcast",
    cluster: "harm-ethics",
    bio: "Podcast by Emily Bender and Alex Hanna systematically debunking AI hype articles and corporate claims.",
    positions: ["AI hype is systematically misleading; academic / linguistic rebuttal"],
    affiliations: [
      { label: "Host: Emily Bender", entityId: "emily-bender" },
      { label: "Host: Alex Hanna", entityId: "alex-hanna" },
      { label: "Produced via DAIR", entityId: "dair" },
    ],
    funding: [{ source: "DAIR Institute" }],
    reach: [],
    connections: ["emily-bender", "alex-hanna", "dair"],
    sources: [{ url: "https://www.dair-institute.org/maiht3k/", title: "MAIHT3k on DAIR", publisher: "DAIR" }],
  },
  {
    id: "meredith-whittaker",
    name: "Meredith Whittaker",
    type: "individual",
    cluster: "harm-ethics",
    bio: "President of Signal Foundation. Co-founder of AI Now Institute. Former Google AI / open research lead.",
    positions: [
      "AI is fundamentally about surveillance and concentration of corporate power",
      "Privacy-preserving alternatives to data-extractive AI are possible and necessary",
    ],
    affiliations: [
      { label: "Signal Foundation (President)", source: { url: "https://signal.org/blog/meredith-whittaker-announce/", title: "Meredith Whittaker joins Signal", publisher: "Signal" } },
      { label: "AI Now Institute (co-founder)", entityId: "ai-now" },
    ],
    funding: [{ source: "Signal Foundation (nonprofit)" }],
    reach: [],
    connections: ["signal", "ai-now"],
    sources: [{ url: "https://signal.org/blog/meredith-whittaker-announce/", title: "Meredith Whittaker at Signal", publisher: "Signal" }],
  },
  {
    id: "signal",
    name: "Signal Foundation",
    type: "institute",
    cluster: "harm-ethics",
    bio: "Nonprofit backing Signal Messenger. Its president Meredith Whittaker is a prominent AI critic from the surveillance angle.",
    positions: ["AI/surveillance critique"],
    affiliations: [{ label: "President: Meredith Whittaker", entityId: "meredith-whittaker" }],
    funding: [{ source: "Donations (see signal.org)", citation: { url: "https://signal.org/donate/", title: "Signal donations", publisher: "Signal" } }],
    reach: [],
    connections: ["meredith-whittaker"],
    sources: [{ url: "https://signal.org/", title: "Signal", publisher: "Signal" }],
  },
  {
    id: "ai-now",
    name: "AI Now Institute",
    type: "institute",
    cluster: "harm-ethics",
    bio: "Research institute focused on the social implications of AI. Founded 2017, originally at NYU.",
    positions: [
      "AI concentrates corporate power; requires antitrust and labor lens",
      "Focus on deployed-system harms over speculative long-term risks",
    ],
    affiliations: [
      { label: "Co-founded by Meredith Whittaker + Kate Crawford", entityId: "meredith-whittaker" },
    ],
    funding: [
      { source: "Ford Foundation, MacArthur, Open Society (publicly disclosed)", citation: { url: "https://ainowinstitute.org/about", title: "AI Now About", publisher: "AI Now Institute" } },
    ],
    reach: [],
    connections: ["meredith-whittaker", "brian-merchant"],
    sources: [{ url: "https://ainowinstitute.org/about", title: "AI Now About", publisher: "AI Now Institute" }],
  },
  {
    id: "safiya-noble",
    name: "Safiya Umoja Noble",
    type: "individual",
    cluster: "harm-ethics",
    bio: "UCLA professor. Author, 'Algorithms of Oppression'. MacArthur fellow.",
    positions: [
      "Search and recommendation algorithms encode and amplify racism and sexism",
      "AI systems reproduce structural inequality",
    ],
    affiliations: [
      { label: "UCLA (Professor)", source: { url: "https://gseis.ucla.edu/directory/safiya-noble/", title: "Safiya Noble at UCLA", publisher: "UCLA" } },
      { label: "Center on Race & Digital Justice (co-founder)" },
    ],
    funding: [{ source: "Academic salary + MacArthur Fellowship (2021)", citation: { url: "https://www.macfound.org/fellows/class-of-2021/safiya-noble", title: "MacArthur 2021 fellows", publisher: "MacArthur Foundation" } }],
    reach: [],
    connections: [],
    sources: [{ url: "https://gseis.ucla.edu/directory/safiya-noble/", title: "Safiya Noble at UCLA", publisher: "UCLA" }],
  },
  {
    id: "karen-hao",
    name: "Karen Hao",
    type: "individual",
    cluster: "harm-ethics",
    bio: "Journalist. Author, 'Empire of AI' (2025). Extensive reporting on OpenAI, data labor, and AI's environmental impact.",
    positions: [
      "AI industry operates on exploited data labor (Kenya, Venezuela) and extractive resource use",
      "OpenAI's governance / mission shift warrants institutional scrutiny",
    ],
    affiliations: [
      { label: "Freelance; formerly MIT Tech Review, Wall Street Journal", source: { url: "https://www.karendhao.com/", title: "Karen Hao", publisher: "karendhao.com" } },
    ],
    funding: [{ source: "Journalism + book advance (Penguin Press)" }],
    reach: [],
    connections: [],
    sources: [{ url: "https://www.karendhao.com/", title: "Karen Hao", publisher: "karendhao.com" }],
  },

  // -------- TECHNICAL SKEPTIC --------
  {
    id: "gary-marcus",
    name: "Gary Marcus",
    type: "individual",
    cluster: "tech-skeptic",
    bio: "Cognitive scientist, author, entrepreneur. Long-standing critic of deep-learning maximalism; prominent AI commentator.",
    positions: [
      "Deep learning alone will not produce robust general intelligence — hybrid symbolic approaches required",
      "LLM capability claims are systematically overstated by industry",
      "Supports stronger AI regulation including US Senate testimony (2023)",
    ],
    affiliations: [
      { label: "NYU Professor Emeritus", source: { url: "https://garymarcus.substack.com/about", title: "About Gary Marcus", publisher: "Substack" } },
      { label: "Marcus on AI (Substack)", source: { url: "https://garymarcus.substack.com/", title: "Marcus on AI", publisher: "Substack" } },
      { label: "Founder, Geometric Intelligence (acquired by Uber, 2016)", source: { url: "https://techcrunch.com/2016/12/05/uber-acquires-geometric-intelligence/", title: "Uber acquires Geometric Intelligence", publisher: "TechCrunch" } },
    ],
    funding: [
      { source: "Substack subscriptions + book royalties + prior equity" },
    ],
    reach: [
      { metric: "Substack", value: "100k+ subscribers (self-reported)", source: { url: "https://garymarcus.substack.com/", title: "Marcus on AI", publisher: "Substack" } },
    ],
    connections: ["emily-bender", "melanie-mitchell"],
    sources: [
      { url: "https://garymarcus.substack.com/", title: "Marcus on AI", publisher: "Substack" },
      { url: "https://www.judiciary.senate.gov/imo/media/doc/2023-05-16%20-%20Testimony%20-%20Marcus.pdf", title: "US Senate testimony", publisher: "US Senate Judiciary" },
    ],
  },
  {
    id: "melanie-mitchell",
    name: "Melanie Mitchell",
    type: "individual",
    cluster: "tech-skeptic",
    bio: "Santa Fe Institute professor. AI researcher. Author, 'Artificial Intelligence: A Guide for Thinking Humans'.",
    positions: [
      "LLMs lack robust reasoning and abstraction; benchmark results overstate generalization",
      "Empirical, measured skepticism of AGI-imminence claims",
    ],
    affiliations: [
      { label: "Santa Fe Institute (Professor)", source: { url: "https://www.santafe.edu/people/profile/melanie-mitchell", title: "Melanie Mitchell at SFI", publisher: "Santa Fe Institute" } },
    ],
    funding: [{ source: "Academic salary + research grants" }],
    reach: [],
    connections: ["gary-marcus"],
    sources: [{ url: "https://www.santafe.edu/people/profile/melanie-mitchell", title: "Melanie Mitchell", publisher: "SFI" }],
  },
  {
    id: "erik-hoel",
    name: "Erik Hoel",
    type: "individual",
    cluster: "tech-skeptic",
    bio: "Neuroscientist and author. Writes 'The Intrinsic Perspective' newsletter; frequent measured critic of AGI timelines.",
    positions: [
      "Current LLM scaling is hitting plateau; timelines overstated",
      "Measured, scientific critique (not dismissive of AI progress)",
    ],
    affiliations: [
      { label: "The Intrinsic Perspective (Substack)", source: { url: "https://www.theintrinsicperspective.com/", title: "The Intrinsic Perspective", publisher: "Substack" } },
    ],
    funding: [{ source: "Substack subscriptions + book royalties" }],
    reach: [],
    connections: [],
    sources: [{ url: "https://www.theintrinsicperspective.com/", title: "The Intrinsic Perspective", publisher: "Substack" }],
  },

  // -------- X-RISK / SAFETY --------
  {
    id: "eliezer-yudkowsky",
    name: "Eliezer Yudkowsky",
    type: "individual",
    cluster: "x-risk",
    bio: "Co-founder, Machine Intelligence Research Institute. Leading voice for AI existential risk and moratorium advocacy.",
    positions: [
      "Advanced AI poses an extinction-level risk; alignment is currently unsolved",
      "Advocates indefinite global moratorium on frontier AI training (TIME, 2023)",
    ],
    affiliations: [
      { label: "MIRI (co-founder / research)", entityId: "miri", source: { url: "https://intelligence.org/team/", title: "MIRI Team", publisher: "MIRI" } },
    ],
    funding: [{ source: "MIRI salary / donations" }],
    reach: [],
    connections: ["miri", "fli"],
    sources: [
      { url: "https://time.com/6266923/ai-eliezer-yudkowsky-open-letter-not-enough/", title: "Pausing AI Developments Isn't Enough", publisher: "TIME" },
      { url: "https://intelligence.org/team/", title: "MIRI Team", publisher: "MIRI" },
    ],
  },
  {
    id: "miri",
    name: "Machine Intelligence Research Institute (MIRI)",
    type: "institute",
    cluster: "x-risk",
    bio: "Nonprofit research institute focused on AI alignment and existential risk. Based in Berkeley, CA.",
    positions: [
      "Focus on agent foundations / alignment theory for advanced AI",
      "Shifted toward public communication / policy advocacy (2024)",
    ],
    affiliations: [{ label: "Co-founder: Eliezer Yudkowsky", entityId: "eliezer-yudkowsky" }],
    funding: [
      { source: "Open Philanthropy (historical major donor)", citation: { url: "https://www.openphilanthropy.org/grants/?q=MIRI", title: "Open Phil grants to MIRI", publisher: "Open Philanthropy" } },
      { source: "Individual donors (see 990 filings)", citation: { url: "https://intelligence.org/transparency/", title: "MIRI Transparency", publisher: "MIRI" } },
    ],
    reach: [],
    connections: ["eliezer-yudkowsky", "open-phil"],
    sources: [{ url: "https://intelligence.org/transparency/", title: "MIRI Transparency", publisher: "MIRI" }],
  },
  {
    id: "fli",
    name: "Future of Life Institute",
    type: "institute",
    cluster: "x-risk",
    bio: "Nonprofit focused on existential risk, including AI. Published the March 2023 'Pause Giant AI Experiments' open letter.",
    positions: [
      "Advocates pausing training of AI models more powerful than GPT-4",
      "Funds AI-safety research and policy advocacy",
    ],
    affiliations: [
      { label: "President: Max Tegmark (MIT)", source: { url: "https://futureoflife.org/team/", title: "FLI Team", publisher: "Future of Life Institute" } },
    ],
    funding: [
      { source: "Vitalik Buterin (major donor, ~$665M in SHIB pledged 2021, much to FLI)", citation: { url: "https://www.bloomberg.com/news/articles/2021-05-12/vitalik-buterin-gives-away-1-billion-in-shiba-inu-tokens", title: "Vitalik Buterin donations", publisher: "Bloomberg" } },
      { source: "Elon Musk (historical donor, $10M 2015)", citation: { url: "https://futureoflife.org/open-letter/ai-open-letter/", title: "FLI 2015 research program", publisher: "FLI" } },
    ],
    reach: [],
    connections: ["eliezer-yudkowsky", "pause-ai"],
    sources: [
      { url: "https://futureoflife.org/open-letter/pause-giant-ai-experiments/", title: "Pause Giant AI Experiments (2023 open letter)", publisher: "FLI" },
      { url: "https://futureoflife.org/team/", title: "FLI Team", publisher: "FLI" },
    ],
  },
  {
    id: "pause-ai",
    name: "PauseAI",
    type: "advocacy",
    cluster: "x-risk",
    bio: "Grassroots advocacy movement calling for an international pause on frontier AI development. Organizes protests.",
    positions: [
      "International treaty-backed pause on training of AI models more capable than GPT-4",
    ],
    affiliations: [{ label: "Founded 2023 by Joep Meindertsma", source: { url: "https://pauseai.info/", title: "PauseAI", publisher: "PauseAI" } }],
    funding: [{ source: "Donations; limited major-donor disclosure", citation: { url: "https://pauseai.info/donate", title: "PauseAI donate", publisher: "PauseAI" } }],
    reach: [],
    connections: ["fli"],
    sources: [{ url: "https://pauseai.info/", title: "PauseAI", publisher: "PauseAI" }],
  },
  {
    id: "cais",
    name: "Center for AI Safety (CAIS)",
    type: "institute",
    cluster: "x-risk",
    bio: "Nonprofit research org. Published the May 2023 one-sentence statement on AI extinction risk signed by major AI lab CEOs.",
    positions: [
      "Mitigating the risk of extinction from AI should be a global priority",
    ],
    affiliations: [
      { label: "Director: Dan Hendrycks", source: { url: "https://www.safe.ai/", title: "CAIS", publisher: "Center for AI Safety" } },
    ],
    funding: [
      { source: "Open Philanthropy (disclosed grants)", citation: { url: "https://www.openphilanthropy.org/grants/?q=Center+for+AI+Safety", title: "Open Phil CAIS grants", publisher: "Open Philanthropy" } },
    ],
    reach: [],
    connections: ["open-phil"],
    sources: [
      { url: "https://www.safe.ai/work/statement-on-ai-risk", title: "Statement on AI Risk", publisher: "CAIS" },
    ],
  },
  {
    id: "open-phil",
    name: "Open Philanthropy",
    type: "institute",
    cluster: "x-risk",
    bio: "Grantmaking foundation. Major funder of AI-safety research and EA-aligned AI policy work. Funded by Dustin Moskovitz and Cari Tuna.",
    positions: ["Funder — primarily 'existential risk' and 'potential risks from advanced AI' portfolios"],
    affiliations: [
      { label: "Funded by Good Ventures (Moskovitz/Tuna)", source: { url: "https://www.openphilanthropy.org/our-progress-in-2023/", title: "Our progress", publisher: "Open Philanthropy" } },
    ],
    funding: [
      { source: "Dustin Moskovitz (Facebook co-founder) + Cari Tuna — Good Ventures", citation: { url: "https://www.openphilanthropy.org/about/", title: "About Open Phil", publisher: "Open Philanthropy" } },
    ],
    reach: [],
    connections: ["miri", "cais"],
    sources: [{ url: "https://www.openphilanthropy.org/focus/potential-risks-advanced-ai/", title: "Potential Risks from Advanced AI", publisher: "Open Philanthropy" }],
  },

  // -------- LABOR / CREATIVE --------
  {
    id: "sag-aftra",
    name: "SAG-AFTRA",
    type: "union",
    cluster: "labor",
    bio: "160k-member US actors/performers union. Struck in 2023 in part over AI/likeness use.",
    positions: [
      "Performer consent and compensation required for AI training on likenesses/voices",
      "Struck video-game industry (2024–2025) over AI/voice-acting protections",
    ],
    affiliations: [{ label: "Strikes: 2023 (film/TV), 2024–25 (video games)", source: { url: "https://www.sagaftra.org/", title: "SAG-AFTRA", publisher: "SAG-AFTRA" } }],
    funding: [{ source: "Member dues" }],
    reach: [
      { metric: "Members", value: "~160,000", source: { url: "https://www.sagaftra.org/contracts/about-sag-aftra", title: "About SAG-AFTRA", publisher: "SAG-AFTRA" } },
    ],
    connections: ["wga"],
    sources: [{ url: "https://www.sagaftra.org/", title: "SAG-AFTRA", publisher: "SAG-AFTRA" }],
  },
  {
    id: "wga",
    name: "Writers Guild of America",
    type: "union",
    cluster: "labor",
    bio: "US screenwriters' union. 2023 strike secured AI protections in the MBA.",
    positions: [
      "AI may not write or rewrite literary material; AI-generated material is not source material",
    ],
    affiliations: [{ label: "2023 strike contract (WGA MBA Appendix)", source: { url: "https://www.wgacontract2023.org/the-campaign/summary-of-the-2023-wga-mba", title: "Summary of 2023 WGA MBA", publisher: "WGA" } }],
    funding: [{ source: "Member dues" }],
    reach: [],
    connections: ["sag-aftra"],
    sources: [{ url: "https://www.wgacontract2023.org/", title: "WGA 2023 Contract", publisher: "WGA" }],
  },
  {
    id: "nwu",
    name: "National Writers Union",
    type: "union",
    cluster: "labor",
    bio: "US union for freelance writers. Filed lawsuits and amicus briefs regarding AI training on authors' work.",
    positions: [
      "Unconsented training on authors' work violates moral and economic rights",
    ],
    affiliations: [],
    funding: [{ source: "Member dues" }],
    reach: [],
    connections: [],
    sources: [{ url: "https://nwu.org/", title: "National Writers Union", publisher: "NWU" }],
  },
  {
    id: "authors-guild",
    name: "Authors Guild",
    type: "advocacy",
    cluster: "copyright",
    bio: "US authors' advocacy organization. Lead organizer of OpenAI copyright class action (Authors Guild v. OpenAI, 2023).",
    positions: [
      "Unconsented training on copyrighted books is infringement; authors are owed licensing",
    ],
    affiliations: [{ label: "Lawsuit: Authors Guild et al. v. OpenAI (SDNY, 2023)", source: { url: "https://authorsguild.org/news/the-authors-guild-john-grisham-jodi-picoult-david-baldacci-george-rr-martin-and-13-other-authors-file-class-action-suit-against-openai/", title: "AG v. OpenAI filing", publisher: "Authors Guild" } }],
    funding: [{ source: "Member dues + donations" }],
    reach: [],
    connections: ["nyt"],
    sources: [{ url: "https://authorsguild.org/", title: "Authors Guild", publisher: "Authors Guild" }],
  },

  // -------- COPYRIGHT --------
  {
    id: "matthew-butterick",
    name: "Matthew Butterick",
    type: "individual",
    cluster: "copyright",
    bio: "Designer and attorney. Lead plaintiffs' counsel in Andersen v. Stability AI and GitHub Copilot class actions.",
    positions: [
      "Image/code generators trained on unlicensed copyrighted material are infringing",
    ],
    affiliations: [
      { label: "llmlitigation.com (site tracking his cases)", source: { url: "https://llmlitigation.com/", title: "LLM Litigation", publisher: "Butterick/Joseph Saveri LLP" } },
      { label: "Joseph Saveri Law Firm (co-counsel)" },
    ],
    funding: [{ source: "Contingency-fee litigation" }],
    reach: [],
    connections: [],
    sources: [{ url: "https://llmlitigation.com/", title: "LLM Litigation", publisher: "Butterick" }],
  },
  {
    id: "nyt",
    name: "New York Times Company",
    type: "outlet",
    cluster: "copyright",
    bio: "Plaintiff in NYT v. Microsoft/OpenAI (SDNY, Dec 2023) — lawsuit over unauthorized training on Times articles.",
    positions: ["Copyright infringement claim against OpenAI / Microsoft over training data"],
    affiliations: [],
    funding: [{ source: "Publicly traded; subscription + advertising revenue" }],
    reach: [],
    connections: ["authors-guild"],
    sources: [
      { url: "https://nytco-assets.nytimes.com/2023/12/NYT_Complaint_Dec2023.pdf", title: "NYT v. Microsoft/OpenAI complaint", publisher: "The New York Times" },
    ],
  },
  {
    id: "getty",
    name: "Getty Images",
    type: "outlet",
    cluster: "copyright",
    bio: "Stock imagery firm. Plaintiff in Getty v. Stability AI (UK High Court, 2023 and US District of Delaware).",
    positions: ["Unconsented training on Getty imagery infringes copyright + trademark"],
    affiliations: [],
    funding: [{ source: "Publicly traded; image licensing revenue" }],
    reach: [],
    connections: [],
    sources: [
      { url: "https://newsroom.gettyimages.com/en/getty-images/getty-images-statement", title: "Getty statement on Stability AI", publisher: "Getty Images" },
    ],
  },
  {
    id: "eff",
    name: "Electronic Frontier Foundation",
    type: "advocacy",
    cluster: "copyright",
    bio: "Digital-rights nonprofit. Has taken nuanced, occasionally AI-skeptical positions; Cory Doctorow is special adviser.",
    positions: [
      "Generally supports fair-use for AI training, but critical of AI surveillance use and platform concentration",
    ],
    affiliations: [{ label: "Special adviser: Cory Doctorow", entityId: "cory-doctorow" }],
    funding: [{ source: "Member donations, grants (disclosed on eff.org)", citation: { url: "https://www.eff.org/about/annual-report-and-financials", title: "EFF annual reports", publisher: "EFF" } }],
    reach: [],
    connections: ["cory-doctorow"],
    sources: [{ url: "https://www.eff.org/", title: "EFF", publisher: "EFF" }],
  },
]
