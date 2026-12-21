// Yojana Mitra: central government schemes that suit Indian artisans, with simple eligibility rules.
// Figures come from the official scheme pages (myscheme.gov.in and each scheme's portal).
// Schemes change: the UI always sends people to the official portal to confirm.

export const SCHEMES_CHECKED = "December 2026";

/** The 18 family-based trades covered by PM Vishwakarma. */
export const VISHWAKARMA_TRADES = [
  "Carpenter (Suthar)",
  "Boat maker",
  "Armourer",
  "Blacksmith (Lohar)",
  "Hammer and tool kit maker",
  "Locksmith",
  "Goldsmith (Sunar)",
  "Potter (Kumhar)",
  "Sculptor or stone carver",
  "Cobbler (Charmkar) or shoesmith",
  "Mason (Rajmistri)",
  "Basket, mat, coir or broom maker",
  "Traditional doll and toy maker",
  "Barber (Naai)",
  "Garland maker (Malakaar)",
  "Washerman (Dhobi)",
  "Tailor (Darzi)",
  "Fishing net maker",
] as const;

export const OTHER_CRAFTS = ["Handloom weaver", "Other handicraft (embroidery, painting, jewellery, etc.)"] as const;

export type Profile = {
  age: number;
  trade: string;
  gender: "female" | "male" | "other";
  social: "general" | "sc" | "st" | "obc" | "minority";
  area: "rural" | "urban";
  stage: "new" | "existing";
  govtJobInFamily: boolean;
  recentGovtLoan: boolean; // a government self-employment loan (PMEGP, Mudra, SVANidhi…) in the last 5 years
  loanNeed: number; // rupees, 0 if none
};

export const defaultProfile: Profile = {
  age: 30,
  trade: VISHWAKARMA_TRADES[7],
  gender: "female",
  social: "general",
  area: "rural",
  stage: "existing",
  govtJobInFamily: false,
  recentGovtLoan: false,
  loanNeed: 100000,
};

export type Verdict = { status: "match" | "check" | "no"; reason: string };

export type Scheme = {
  id: string;
  name: string;
  nameHi: string;
  by: string;
  summary: string;
  benefits: string[];
  documents: string[];
  apply: { url: string; how: string };
  /** The scheme's page on myScheme, the government's scheme directory. */
  infoUrl?: string;
  check: (p: Profile) => Verdict;
};

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const special = (p: Profile) => p.social !== "general" || p.gender === "female";

function mudraTier(amount: number) {
  if (amount <= 50000) return "Shishu (up to ₹50,000)";
  if (amount <= 500000) return "Kishor (₹50,000 to ₹5 lakh)";
  if (amount <= 1000000) return "Tarun (₹5 lakh to ₹10 lakh)";
  return "Tarun Plus (₹10 lakh to ₹20 lakh, only after repaying a Tarun loan)";
}

export const SCHEMES: Scheme[] = [
  {
    id: "pm-vishwakarma",
    name: "PM Vishwakarma",
    nameHi: "पीएम विश्वकर्मा योजना",
    by: "Ministry of MSME",
    summary: "Recognition, training, a toolkit grant and cheap collateral-free loans for traditional artisans in 18 trades.",
    benefits: [
      "PM Vishwakarma certificate and ID card",
      "5 to 7 days of basic training with ₹500 a day stipend",
      "₹15,000 toolkit incentive",
      "Collateral-free loan of ₹1 lakh, then ₹2 lakh, at 5% interest",
      "₹1 for each digital transaction (up to 100 a month) and help with marketing",
    ],
    documents: ["Aadhaar", "Mobile number linked to Aadhaar", "Bank account details", "Ration card (or Aadhaar of all family members)"],
    apply: { url: "https://www.pmvishwakarma.gov.in", how: "Register at a Common Service Centre (CSC) or on the portal." },
    infoUrl: "https://www.myscheme.gov.in/schemes/pmv",
    check: (p) => {
      if (p.age < 18) return { status: "no", reason: "You must be at least 18." };
      if (!(VISHWAKARMA_TRADES as readonly string[]).includes(p.trade))
        return { status: "no", reason: "Only the 18 listed trades qualify, and yours isn't one of them." };
      if (p.govtJobInFamily) return { status: "no", reason: "Families with a government employee can't apply." };
      if (p.recentGovtLoan)
        return { status: "no", reason: "You took a government self-employment loan (like PMEGP or Mudra) in the last 5 years." };
      return { status: "match", reason: `Your trade (${p.trade}) is covered. Only one person per family can register.` };
    },
  },
  {
    id: "mudra",
    name: "PM MUDRA Yojana",
    nameHi: "प्रधानमंत्री मुद्रा योजना",
    by: "Ministry of Finance",
    summary: "Collateral-free business loans up to ₹20 lakh from banks, small finance banks and MFIs.",
    benefits: [
      "Shishu: up to ₹50,000",
      "Kishor: ₹50,000 to ₹5 lakh",
      "Tarun: ₹5 lakh to ₹10 lakh",
      "Tarun Plus: up to ₹20 lakh after repaying a Tarun loan",
      "No collateral needed",
    ],
    documents: ["Aadhaar and PAN", "Bank statements", "Simple business plan or quotation", "Proof of business (Udyam registration helps)"],
    apply: { url: "https://www.jansamarth.in", how: "Apply at any bank branch, or online on JanSamarth or Udyamimitra." },
    infoUrl: "https://www.myscheme.gov.in/schemes/pmmy",
    check: (p) => {
      if (p.age < 18) return { status: "no", reason: "You must be at least 18." };
      if (p.loanNeed <= 0) return { status: "check", reason: "Useful when you need a loan. Set the amount you need to see the right tier." };
      if (p.loanNeed > 2000000) return { status: "no", reason: "MUDRA loans go up to ₹20 lakh." };
      return { status: "match", reason: `For ${rupees(p.loanNeed)} you'd apply under ${mudraTier(p.loanNeed)}.` };
    },
  },
  {
    id: "pmegp",
    name: "PMEGP",
    nameHi: "प्रधानमंत्री रोजगार सृजन कार्यक्रम",
    by: "Ministry of MSME, through KVIC",
    summary: "A bank loan for a new unit where the government pays 15% to 35% of the project cost as subsidy.",
    benefits: [
      "Subsidy of 15% (urban) or 25% (rural) for general category",
      "Subsidy of 25% (urban) or 35% (rural) for SC, ST, OBC, minorities, women and other special categories",
      "Projects up to ₹50 lakh (manufacturing) or ₹20 lakh (service)",
      "You put in 5% to 10%; the bank lends the rest",
    ],
    documents: ["Aadhaar and PAN", "Project report", "Caste or special-category certificate, if any", "Class 8 pass certificate for bigger projects"],
    apply: {
      url: "https://www.kviconline.gov.in/pmegpeportal/pmegphome/index.jsp",
      how: "Apply online on the KVIC PMEGP portal, or at the District Industries Centre.",
    },
    infoUrl: "https://www.myscheme.gov.in/schemes/pmegp",
    check: (p) => {
      if (p.age < 18) return { status: "no", reason: "You must be over 18." };
      if (p.stage === "existing") return { status: "no", reason: "PMEGP is only for setting up a new unit." };
      if (p.recentGovtLoan) return { status: "check", reason: "Units that already got a government subsidy can't apply. Check your earlier loan." };
      const rate = special(p) ? (p.area === "rural" ? 35 : 25) : p.area === "rural" ? 25 : 15;
      const example = p.loanNeed > 0 ? ` On a ${rupees(p.loanNeed)} project that's about ${rupees(Math.round((p.loanNeed * rate) / 100))}.` : "";
      return { status: "match", reason: `You'd likely get ${rate}% of the project cost as subsidy.${example}` };
    },
  },
  {
    id: "stand-up-india",
    name: "Stand-Up India",
    nameHi: "स्टैंड-अप इंडिया",
    by: "Department of Financial Services",
    summary: "Bank loans of ₹10 lakh to ₹1 crore for SC, ST and women entrepreneurs starting a new business.",
    benefits: ["Loan of ₹10 lakh to ₹1 crore", "For a first (greenfield) enterprise", "Handholding support through Stand-Up Mitra"],
    documents: ["Aadhaar and PAN", "Caste certificate (for SC/ST)", "Project report", "Address proof of the business"],
    apply: { url: "https://www.standupmitra.in/Login/Register", how: "Apply on the Stand-Up Mitra portal or at a bank branch." },
    infoUrl: "https://www.myscheme.gov.in/schemes/sui",
    check: (p) => {
      if (p.social !== "sc" && p.social !== "st" && p.gender !== "female")
        return { status: "no", reason: "Only for SC or ST entrepreneurs and women." };
      if (p.stage === "existing") return { status: "no", reason: "Only for a new (first) enterprise." };
      if (p.loanNeed > 0 && p.loanNeed < 1000000)
        return { status: "check", reason: "Loans start at ₹10 lakh. For smaller amounts MUDRA fits better." };
      return { status: "match", reason: "You're in the groups this scheme is for." };
    },
  },
  {
    id: "udyam",
    name: "Udyam Registration",
    nameHi: "उद्यम पंजीकरण",
    by: "Ministry of MSME",
    summary: "Free, online MSME registration that gives your business an official identity. Banks and many schemes ask for it.",
    benefits: ["Free, paperless, with just Aadhaar", "Udyam certificate for your business", "Makes loans, tenders and other schemes easier"],
    documents: ["Aadhaar", "PAN (needed for some businesses)", "Bank account details"],
    apply: { url: "https://udyamregistration.gov.in/", how: "Register yourself online. It's free, so don't pay an agent." },
    check: () => ({ status: "match", reason: "Every working artisan can register. Do this first." }),
  },
];

export type SchemeResult = { scheme: Scheme; verdict: Verdict };

const order: Record<Verdict["status"], number> = { match: 0, check: 1, no: 2 };

export function matchSchemes(profile: Profile): SchemeResult[] {
  return SCHEMES.map((scheme) => ({ scheme, verdict: scheme.check(profile) })).sort(
    (a, b) => order[a.verdict.status] - order[b.verdict.status],
  );
}

/** Plain-text facts about every scheme, given to the AI so its answers stay grounded. */
export function schemeFacts(): string {
  return SCHEMES.map((s) =>
    [
      `## ${s.name} (${s.nameHi}), by ${s.by}`,
      s.summary,
      `Benefits: ${s.benefits.join("; ")}`,
      `Documents: ${s.documents.join("; ")}`,
      `How to apply: ${s.apply.how} ${s.apply.url}`,
    ].join("\n"),
  ).join("\n\n");
}

export function describeProfile(p: Profile): string {
  return [
    `Age ${p.age}`,
    `trade: ${p.trade}`,
    `gender: ${p.gender}`,
    `social category: ${p.social.toUpperCase()}`,
    `${p.area} area`,
    p.stage === "new" ? "starting a new business" : "already running a business",
    p.govtJobInFamily ? "has a government employee in the family" : "no government employee in the family",
    p.recentGovtLoan ? "took a government self-employment loan in the last 5 years" : "no government self-employment loan in the last 5 years",
    p.loanNeed > 0 ? `needs about ${rupees(p.loanNeed)}` : "doesn't need a loan right now",
  ].join(", ");
}

export function parseProfile(v: unknown): Profile {
  const b = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const pick = <T extends string>(x: unknown, allowed: readonly T[], d: T) => (allowed.includes(x as T) ? (x as T) : d);
  const trades = [...VISHWAKARMA_TRADES, ...OTHER_CRAFTS] as readonly string[];
  return {
    age: Math.min(100, Math.max(0, Math.round(Number(b.age) || defaultProfile.age))),
    trade: trades.includes(b.trade as string) ? (b.trade as string) : defaultProfile.trade,
    gender: pick(b.gender, ["female", "male", "other"] as const, defaultProfile.gender),
    social: pick(b.social, ["general", "sc", "st", "obc", "minority"] as const, defaultProfile.social),
    area: pick(b.area, ["rural", "urban"] as const, defaultProfile.area),
    stage: pick(b.stage, ["new", "existing"] as const, defaultProfile.stage),
    govtJobInFamily: b.govtJobInFamily === true,
    recentGovtLoan: b.recentGovtLoan === true,
    loanNeed: Math.min(100_000_000, Math.max(0, Math.round(Number(b.loanNeed) || 0))),
  };
}
