// Every line comes from the CV (src/content/cv.html), except the retrieval experiment, which comes from its repo README.
// Copy approved by Ketan, Dec 2026.

const RAG_REPO = "https://github.com/Ketanbhangale21/hybrid-vs-vector-retrieval";

export type CaseStudy = {
  slug: string;
  /** Two or three words, for places where the full title doesn't fit. */
  short: string;
  /** What sort of work it is: the label on the work filter, which also sets the site's theme. */
  kind: string;
  title: string;
  org: string;
  period: string;
  oneLiner: string;
  problem: string;
  built: string[];
  results: { value?: string; label: string }[];
  stack: string[];
  link?: { href: string; label: string };
};

export type Role = { org: string; title: string; start: string; end: string; note?: string };

export const profile = {
  name: "Ketan Bhangale",
  title: "Principal AI Engineer",
  location: "Mumbai, India",
  headline: "I build LLM systems that hold up in production: RAG with real evaluation, agents, and the operations around them.",
  intro:
    "Principal AI Engineer with 3 years of production software experience. I build LLM and RAG pipelines with retrieval evaluation, agentic chat with role-based access, and the Azure stack around them. Before AI, I shipped React Native and React apps to the Play Store and App Store, which shapes how I build the user end of AI systems as much as the model end.",
  links: {
    email: "ketanbhangale21@gmail.com",
    linkedin: "https://www.linkedin.com/in/ketan-bhangale21/",
    github: "https://github.com/Ketanbhangale21",
    cv: "/Ketan_Bhangale_CV.pdf",
    ragRepo: RAG_REPO as string | undefined,
  },
};

export const caseStudies: CaseStudy[] = [
  {
    slug: "logistics-ai-platform",
    short: "Logistics AI",
    kind: "AI platform",
    title: "Rebuilding RAG behind a golden-set evaluation",
    org: "Logistics AI Platform · Itomata",
    period: "Aug 2026 – Present",
    oneLiner:
      "A production LLM system for a freight-forwarding company: inbound email is classified and extracted by LLMs, and staff search everything through an agentic chat with citations.",
    problem:
      "Freight desks run on email. The platform has to read every inbound mail, pull out shipment, quotation and invoice details, and let staff ask questions across all of it, while showing each person only the mail they're allowed to see.",
    built: [
      "Built a real-data golden set and retrieval evaluation to baseline grounding first, then re-architected the RAG layer behind a facade with ports and enforced package boundaries.",
      "Fixed mail-chain visibility rules (forwards, removals, drop-offs) so chat and dashboards show each user only the mail they're allowed to see, and cut desk users' Inbox load time.",
      "Handled Azure OpenAI content-filter blocks so blocked mails no longer loop or dead-letter, named every LLM call so Langfuse splits cost by pipeline step, and added a watchdog that restarts hung queue consumers.",
      "Built a license kill switch with a backend gate and a suspended-state UI.",
      "Ran production operations: Azure releases, Alembic migrations, a dead-letter-queue inspector and recovery runbook, a SQLite-to-Azure PostgreSQL migration, and a hardened Microsoft Graph client for reconciliation.",
      "Reviewed and merged teammates' features, including the role-grant and audit-log access model.",
    ],
    results: [
      { value: "150+ s → ~12 s", label: "Inbox load for desk users, with identical visibility" },
      { label: "Rebuilt RAG chat shipped to production in Nov 2026" },
      { label: "LLM cost visible per pipeline step in Langfuse" },
    ],
    stack: ["Python", "FastAPI", "PostgreSQL / pgvector", "LangChain", "LangGraph", "Azure OpenAI", "Azure Service Bus", "Microsoft Graph", "Langfuse", "React"],
  },
  {
    slug: "hybrid-vs-vector-retrieval",
    short: "Retrieval experiment",
    kind: "Search research",
    title: "Does adding BM25 to vector search help? A measured answer",
    org: "Open-source experiment",
    period: "Dec 2026",
    oneLiner:
      "A reproducible experiment on three public benchmarks that tests whether fusing keyword search (BM25) with vector search beats vector search alone, with a confidence interval on every comparison.",
    problem:
      "Every RAG team ends up debating whether to add keyword search to vector search, usually on intuition. I wanted a measured answer across different kinds of text, with every option given the same documents, queries and settings.",
    built: [
      "Compared BM25, dense retrieval (bge-small-en-v1.5) and reciprocal rank fusion on SciFact, FiQA-2018 and CQADupStack-unix: 2,020 test queries over about 110k documents.",
      "Scored nDCG@10, Recall@100 and MRR@10 with a standard library and paired bootstrap 95% intervals; a difference whose interval crosses zero is reported as no clear difference, not a win.",
      "Fixed the fusion setting (RRF, k = 60) before seeing any results, and showed weighted fusion only as a sensitivity curve, never as a tuned winner.",
      "Checked BM25 against the published BEIR baselines (within about 0.01 nDCG@10) and made the whole run reproducible from a clean clone with one command: pinned dataset checksums and model revision, no API keys.",
    ],
    results: [
      { value: "0 of 3", label: "Datasets where equal-weight hybrid clearly beat vector search alone" },
      { label: "Hybrid scored clearly below dense on financial Q&A (−0.038 nDCG@10) and Unix questions (−0.043), with no clear difference on science claims" },
      { label: "Takeaway: measure BM25 and dense separately on your own golden set before fusing them" },
    ],
    stack: ["Python", "bm25s", "sentence-transformers", "PyTorch", "ir-measures", "NumPy", "Matplotlib", "pytest", "GitHub Actions"],
    link: { href: RAG_REPO, label: "github.com/Ketanbhangale21/hybrid-vs-vector-retrieval" },
  },
  {
    slug: "remedi-ecg",
    short: "ReMeDi ECG",
    kind: "Mobile health",
    title: "A multi-tenant telecardiology platform with offline ECG capture",
    org: "ReMeDi ECG (CardiVU PRO)",
    period: "Oct 2025 – Present",
    oneLiner:
      "A React Native app and Next.js dashboards that capture live 12-lead ECGs, including in low-connectivity areas, and keep patient data separated across hospitals and roles.",
    problem:
      "Hospitals and clinics need to capture ECGs from a hardware device, often with poor connectivity, and share them with remote cardiologists, while keeping patient data strictly separated by hospital and role.",
    built: [
      "Architected a full-stack monorepo: the CardiVU PRO React Native app plus Next.js dashboards, on a multi-tenant Firestore model with five roles (Super Admin, Hospital Admin, Doctor, Nurse, Cardiologist) secured by Firebase Auth custom claims and strict security rules.",
      "Integrated the iCare ECG hardware SDK through an Android native bridge (Intents / FileProvider) to capture live 12-lead readings, with phone OTP login, TPIN verification and subscription management.",
      "Built an offline-first sync engine with local caching and write queues, so staff can capture ECGs in low-connectivity areas and data syncs when the network returns.",
      "Wrote Cloud Functions for automated PDF reports, encrypted TPIN management (bcrypt) and server-side Razorpay signature verification, and integrated ABHA APIs for provider registration.",
    ],
    results: [
      { value: "5 roles", label: "Isolated across tenants with custom claims and security rules" },
      { label: "ECG capture keeps working offline and syncs when the network returns" },
    ],
    stack: ["React Native", "TypeScript", "Next.js 15", "Firebase (Auth, Firestore, Functions, Storage)", "Razorpay", "Reanimated", "Tailwind CSS", "ECharts", "ABHA APIs"],
  },
  {
    slug: "vastuprad",
    short: "Vastuprad",
    kind: "Multilingual web",
    title: "A trilingual business site with tested calculation tools",
    org: "Vastuprad · Freelance",
    period: "Nov 2026",
    oneLiner:
      "A live website in Hindi, English and Marathi for a Vastu and astrology consultancy, with bookings, orders, calculation tools and a one-click-translate admin.",
    problem:
      "A consultancy needed one site that serves clients in three languages, takes consultation bookings and puja orders, and lets the owner publish daily content without a developer.",
    built: [
      "Built and deployed the site on Next.js 16 and React 19 with next-intl, Firestore and Firebase App Hosting.",
      "Added consultation bookings, puja orders, astrology calculation tools, and an admin for daily content with one-click translation into Hindi and Marathi (Google Cloud Translation).",
      "Hardened it for production: security headers, Firestore rules, localized SEO (hreflang, sitemap) and live Google reviews.",
      "Covered the calculation tools with golden-reference tests in Vitest.",
    ],
    results: [
      { value: "3 languages", label: "Hindi, English and Marathi from one codebase" },
      { label: "Live in production" },
    ],
    stack: ["Next.js 16", "React 19", "next-intl", "Firebase (App Hosting, Firestore)", "Google Places API", "Google Cloud Translation", "Vitest"],
    link: { href: "https://vastuprad.com", label: "vastuprad.com" },
  },
];

export const experience: Role[] = [
  { org: "Itomata", title: "Principal AI Engineer", start: "Aug 2026", end: "Present" },
  { org: "ReMeDi", title: "Full-stack developer", start: "Oct 2025", end: "Present", note: "Part-time" },
  { org: "Mphasis", title: "Associate Software Engineer (Mobile)", start: "Nov 2023", end: "Aug 2026" },
];

export const education = [
  { degree: "Master of Computer Applications (MCA)", school: "Sandip University, Nashik", period: "2020 – 2022" },
  { degree: "Bachelor of Computer Applications (BCA)", school: "Devi Ahilya Vishwavidyalaya, Indore", period: "2017 – 2020" },
];

export const earlierWork = [
  {
    title: "Walaa Digital Insurance app",
    line: "React Native app on MVVM: onboarding, premium estimation, policies and claims; load failures cut by 20% before launch.",
    figure: "−20%",
    figureLabel: "load failures before launch",
    parts: ["Onboarding", "Premium estimation", "Policies", "Claims"],
  },
  {
    title: "Estimator Web App",
    line: "An AI scoping tool (Flutter Web, Langflow, LLMs) that turns plain-language requests into specs, timelines and effort breakdowns.",
    figure: "1 request",
    figureLabel: "in plain language becomes",
    parts: ["Spec", "Timeline", "Effort breakdown"],
  },
  {
    title: "Sales summit app",
    line: "A social event app for an internal sales summit, used by 300+ attendees: live photo feed, schedules, maps and access control.",
    figure: "300+",
    figureLabel: "attendees",
    parts: ["Live photo feed", "Schedules", "Maps", "Access control"],
  },
];

// From the retrieval repo's README: nDCG@10, with the paired bootstrap 95% interval for hybrid minus dense.
export const experiment = [
  { dataset: "SciFact", about: "science claims", queries: 300, bm25: 0.676, dense: 0.713, hybrid: 0.72, diff: 0.007, low: -0.014, high: 0.028, verdict: "no clear difference" },
  { dataset: "FiQA-2018", about: "financial Q&A", queries: 648, bm25: 0.238, dense: 0.404, hybrid: 0.365, diff: -0.038, low: -0.056, high: -0.02, verdict: "hybrid worse" },
  { dataset: "CQADupStack unix", about: "Unix questions", queries: 1072, bm25: 0.27, dense: 0.388, hybrid: 0.345, diff: -0.043, low: -0.058, high: -0.027, verdict: "hybrid worse" },
];

export const numbers = [
  { value: "~12 s", label: "Inbox load for desk users, down from 150+ s" },
  { value: "2,020", label: "Test queries measured in an open retrieval experiment" },
  { value: "5 roles", label: "Kept apart across hospitals on a telecardiology platform" },
  { value: "300+", label: "Attendees on an internal sales summit app" },
];

export const searchQuestions = [
  "How do you know the RAG answers are right?",
  "What happens when the network drops?",
  "Who is allowed to see which data?",
  "Does hybrid search beat vector search?",
  "Have you shipped mobile apps?",
  "How do you keep production running?",
];

// Each skill is listed only where the case study above describes using it.
export const skills: { name: string; slugs: string[] }[] = [
  { name: "RAG and retrieval", slugs: ["logistics-ai-platform", "hybrid-vs-vector-retrieval"] },
  { name: "Evaluation against known answers", slugs: ["logistics-ai-platform", "hybrid-vs-vector-retrieval", "vastuprad"] },
  { name: "Agents and LLM pipelines", slugs: ["logistics-ai-platform"] },
  { name: "Role-based access", slugs: ["logistics-ai-platform", "remedi-ecg"] },
  { name: "React Native and device SDKs", slugs: ["remedi-ecg"] },
  { name: "React and Next.js", slugs: ["logistics-ai-platform", "remedi-ecg", "vastuprad"] },
  { name: "Cloud releases and operations", slugs: ["logistics-ai-platform", "remedi-ecg", "vastuprad"] },
  { name: "Python", slugs: ["logistics-ai-platform", "hybrid-vs-vector-retrieval"] },
];

export const commonQuestions: { q: string; a: string; slug: string }[] = [
  {
    q: "How do you know a RAG answer is right?",
    a: "I measure retrieval before changing it. On the logistics platform that meant a golden set built from real data, and a baseline to compare against, before re-architecting the RAG layer.",
    slug: "logistics-ai-platform",
  },
  {
    q: "Should I add keyword search to vector search?",
    a: "Test both on your own data first. Over three public benchmarks and 2,020 queries, equal-weight hybrid never clearly beat vector search alone.",
    slug: "hybrid-vs-vector-retrieval",
  },
  {
    q: "What happens when the network drops?",
    a: "On the ECG app, staff keep capturing. Readings wait in a local queue and sync when the network returns.",
    slug: "remedi-ecg",
  },
  {
    q: "How do you keep people out of each other's data?",
    a: "With rules on the server as well as the screen. The ECG platform keeps five roles apart across hospitals with custom claims and strict security rules.",
    slug: "remedi-ecg",
  },
  {
    q: "What does running it in production involve?",
    a: "Releases, migrations, a watchdog that restarts hung queue consumers, a recovery runbook for dead letters, and LLM cost split by pipeline step.",
    slug: "logistics-ai-platform",
  },
  {
    q: "Can an owner run a three-language site alone?",
    a: "Vastuprad's owner publishes daily content without a developer, and one click translates it into Hindi and Marathi.",
    slug: "vastuprad",
  },
];
