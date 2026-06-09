// Rich, believable seed data for the Periscope demo.
//
// Niche: Commercial HVAC & building-mechanical service contractors operating
// across the Edmonton–Calgary corridor (the Alberta "QEII" market). One self
// company plus three competitors. All URLs are illustrative demo references for
// the seeded experience; in LIVE mode real collectors replace this content.

import type { CompanyInput, SignalSeverity, ThreatLevel } from "@periscope/shared";

export interface SeedCompany extends CompanyInput {
  // demo-only extras consumed by the seeder
  seedSignals: {
    source: import("@periscope/shared").SignalSource;
    title: string;
    summary: string;
    url: string | null;
    severity: SignalSeverity;
    daysAgo: number;
  }[];
  seedJobs: {
    title: string;
    location: string;
    department: string;
    url: string;
    daysAgo: number;
  }[];
  seedSnapshots: {
    url: string;
    title: string;
    older: string;
    newer: string;
    olderDaysAgo: number;
    newerDaysAgo: number;
  }[];
  seedAssessment: {
    headline: string;
    threatLevel: ThreatLevel;
    confidence: number;
    summary: string;
    movements: string[];
    implications: string[];
    recommendedActions: { title: string; rationale: string; priority: "now" | "soon" | "watch" }[];
  };
}

export const SELF: SeedCompany = {
  name: "Northwind Mechanical",
  kind: "self",
  website: "https://northwindmechanical.example.ca",
  domain: "northwindmechanical.example.ca",
  hq: "Edmonton, AB",
  niche: "Commercial HVAC & building-mechanical service",
  description:
    "Northwind Mechanical is a 38-person commercial HVAC and building-mechanical service contractor serving Edmonton and the QEII corridor. Focus on preventive maintenance contracts, retrofit/decarbonization, and 24/7 emergency service for property managers, schools, and light industrial sites.",
  rssFeeds: ["https://northwindmechanical.example.ca/blog/rss.xml"],
  atsBoards: ["https://boards.greenhouse.io/northwindmechanical"],
  subreddits: ["Edmonton", "HVAC"],
  sitemap: "https://northwindmechanical.example.ca/sitemap.xml",
  logoColor: "#C9A96E",
  seedSignals: [
    {
      source: "website",
      title: "Added a 'Heat-Pump Retrofit' service page",
      summary:
        "New landing page targeting decarbonization grants for commercial buildings — aligns with our retrofit push.",
      url: "https://northwindmechanical.example.ca/services/heat-pump-retrofit",
      severity: "info",
      daysAgo: 3,
    },
    {
      source: "ats",
      title: "Opened: Senior Refrigeration Technician (Edmonton)",
      summary: "Backfill plus growth; signals capacity expansion in refrigeration line.",
      url: "https://boards.greenhouse.io/northwindmechanical/jobs/1001",
      severity: "low",
      daysAgo: 6,
    },
  ],
  seedJobs: [
    {
      title: "Senior Refrigeration Technician",
      location: "Edmonton, AB",
      department: "Field Service",
      url: "https://boards.greenhouse.io/northwindmechanical/jobs/1001",
      daysAgo: 6,
    },
    {
      title: "Preventive Maintenance Coordinator",
      location: "Edmonton, AB",
      department: "Operations",
      url: "https://boards.greenhouse.io/northwindmechanical/jobs/1002",
      daysAgo: 12,
    },
  ],
  seedSnapshots: [
    {
      url: "https://northwindmechanical.example.ca/services",
      title: "Services — Northwind Mechanical",
      older:
        "Northwind Mechanical provides commercial HVAC installation, preventive maintenance contracts, and 24/7 emergency service across Edmonton. We service rooftop units, boilers, chillers, and building automation systems.",
      newer:
        "Northwind Mechanical provides commercial HVAC installation, preventive maintenance contracts, heat-pump retrofit and decarbonization, and 24/7 emergency service across Edmonton and the QEII corridor. We service rooftop units, boilers, chillers, heat pumps, and building automation systems.",
      olderDaysAgo: 21,
      newerDaysAgo: 3,
    },
  ],
  seedAssessment: {
    headline: "Northwind positioning strengthens on retrofit; watch labor market tightening",
    threatLevel: "calm",
    confidence: 0.74,
    summary:
      "Our own moves this period — a new heat-pump retrofit page and a senior refrigeration hire — are consistent with the decarbonization demand trend. The main external pressure is a tightening technician labor market across the corridor.",
    movements: [
      "Published heat-pump retrofit / decarbonization service page",
      "Opened senior refrigeration technician role",
    ],
    implications: [
      "Retrofit messaging now matches where the corridor market is heading",
      "Technician hiring will compete directly with Frost Peak's posted wages",
    ],
    recommendedActions: [
      {
        title: "Publish 2 retrofit case studies within 3 weeks",
        rationale:
          "Frost Peak and Chinook are both leaning into rebates; proof beats claims with property managers.",
        priority: "soon",
      },
    ],
  },
};

export const COMPETITORS: SeedCompany[] = [
  {
    name: "Frost Peak HVAC Solutions",
    kind: "competitor",
    website: "https://frostpeakhvac.example.ca",
    domain: "frostpeakhvac.example.ca",
    hq: "Calgary, AB",
    niche: "Commercial HVAC & refrigeration",
    description:
      "Aggressive, well-capitalized Calgary contractor expanding north into Edmonton. Strong on refrigeration and recently chasing decarbonization rebate work. The closest direct threat to Northwind.",
    rssFeeds: ["https://frostpeakhvac.example.ca/news/feed"],
    atsBoards: ["https://frostpeakhvac.example.ca/careers"],
    subreddits: ["Calgary"],
    sitemap: "https://frostpeakhvac.example.ca/sitemap.xml",
    logoColor: "#5BA3C9",
    seedSignals: [
      {
        source: "website",
        title: "Launched 'Edmonton Service Area' page",
        summary:
          "Frost Peak now explicitly advertises Edmonton coverage with a local phone number — direct expansion into our home market.",
        url: "https://frostpeakhvac.example.ca/locations/edmonton",
        severity: "high",
        daysAgo: 2,
      },
      {
        source: "ats",
        title: "Hiring blitz: 4 Edmonton field roles posted in one week",
        summary:
          "Two HVAC techs, one refrigeration tech, one service dispatcher — all Edmonton-based. Building a local crew.",
        url: "https://frostpeakhvac.example.ca/careers#edmonton",
        severity: "high",
        daysAgo: 4,
      },
      {
        source: "news",
        title: "Frost Peak named on regional 'fast-growth contractors' list",
        summary: "Trade-press coverage cites 40% YoY revenue growth and new private-equity backing.",
        url: "https://news.example.ca/frost-peak-fast-growth",
        severity: "medium",
        daysAgo: 9,
      },
      {
        source: "reddit",
        title: "r/Calgary thread: mixed reviews on Frost Peak response times",
        summary:
          "Several commenters praise pricing but flag slow emergency callbacks during the cold snap — a wedge we can exploit on SLAs.",
        url: "https://www.reddit.com/r/Calgary/comments/example-frostpeak",
        severity: "low",
        daysAgo: 11,
      },
    ],
    seedJobs: [
      {
        title: "HVAC Service Technician",
        location: "Edmonton, AB",
        department: "Field Service",
        url: "https://frostpeakhvac.example.ca/careers/edm-hvac-tech",
        daysAgo: 4,
      },
      {
        title: "Refrigeration Technician",
        location: "Edmonton, AB",
        department: "Field Service",
        url: "https://frostpeakhvac.example.ca/careers/edm-refrig",
        daysAgo: 4,
      },
      {
        title: "Service Dispatcher",
        location: "Edmonton, AB",
        department: "Operations",
        url: "https://frostpeakhvac.example.ca/careers/edm-dispatch",
        daysAgo: 4,
      },
    ],
    seedSnapshots: [
      {
        url: "https://frostpeakhvac.example.ca/locations",
        title: "Service Areas — Frost Peak HVAC",
        older:
          "Frost Peak proudly serves Calgary, Airdrie, and Okotoks with commercial HVAC and refrigeration service.",
        newer:
          "Frost Peak proudly serves Calgary, Airdrie, Okotoks, Red Deer, and now Edmonton with commercial HVAC and refrigeration service. Call our new Edmonton line for same-week onboarding.",
        olderDaysAgo: 18,
        newerDaysAgo: 2,
      },
    ],
    seedAssessment: {
      headline: "Frost Peak has formally entered Edmonton — treat as active encroachment",
      threatLevel: "elevated",
      confidence: 0.82,
      summary:
        "Frost Peak moved from 'considering' to 'committed' in Edmonton this period: a dedicated service-area page, a local number, and four simultaneous Edmonton field-role postings. PE backing and 40% growth give them runway. Their soft spot is emergency response reliability, repeatedly criticized online.",
      movements: [
        "Published Edmonton service-area page with local phone number",
        "Posted 4 Edmonton field roles in a single week",
        "Trade press confirms PE backing and 40% YoY growth",
      ],
      implications: [
        "Direct competition for Edmonton technicians will push wages up",
        "They will undercut on price; we should compete on SLA and reliability",
        "Property managers may field aggressive switching offers within 1–2 quarters",
      ],
      recommendedActions: [
        {
          title: "Lock in top-20 maintenance accounts with renewal incentives now",
          rationale:
            "Frost Peak's local crew is not yet staffed; the next 60 days are the defensible window.",
          priority: "now",
        },
        {
          title: "Publish an SLA / guaranteed-response comparison page",
          rationale: "Their public weakness is callback speed during cold snaps.",
          priority: "soon",
        },
      ],
    },
  },
  {
    name: "Chinook Climate Services",
    kind: "competitor",
    website: "https://chinookclimate.example.ca",
    domain: "chinookclimate.example.ca",
    hq: "Edmonton, AB",
    niche: "Building automation & energy retrofit",
    description:
      "Established Edmonton incumbent pivoting from straight HVAC into building-automation and energy-retrofit consulting. Less of a price threat, more of a premium / advisory threat on larger institutional accounts.",
    rssFeeds: ["https://chinookclimate.example.ca/insights/rss"],
    atsBoards: ["https://boards.greenhouse.io/chinookclimate"],
    subreddits: ["Edmonton"],
    sitemap: "https://chinookclimate.example.ca/sitemap.xml",
    logoColor: "#7FB069",
    seedSignals: [
      {
        source: "rss",
        title: "Blog: 'How Alberta's building-decarbonization rebates actually work'",
        summary:
          "Detailed thought-leadership post positioning Chinook as the rebate-navigation expert for institutional clients.",
        url: "https://chinookclimate.example.ca/insights/alberta-decarb-rebates",
        severity: "medium",
        daysAgo: 5,
      },
      {
        source: "ats",
        title: "Opened: Energy Modeling Engineer",
        summary: "Signals a real move up-market into consulting/advisory rather than wrench-turning.",
        url: "https://boards.greenhouse.io/chinookclimate/jobs/2201",
        severity: "low",
        daysAgo: 8,
      },
      {
        source: "website",
        title: "Rebranded homepage tagline to 'Climate & Energy Partners'",
        summary: "Dropped 'HVAC contractor' language entirely — repositioning as advisory.",
        url: "https://chinookclimate.example.ca",
        severity: "medium",
        daysAgo: 7,
      },
    ],
    seedJobs: [
      {
        title: "Energy Modeling Engineer",
        location: "Edmonton, AB",
        department: "Advisory",
        url: "https://boards.greenhouse.io/chinookclimate/jobs/2201",
        daysAgo: 8,
      },
      {
        title: "Building Automation Specialist",
        location: "Edmonton, AB",
        department: "Controls",
        url: "https://boards.greenhouse.io/chinookclimate/jobs/2202",
        daysAgo: 15,
      },
    ],
    seedSnapshots: [
      {
        url: "https://chinookclimate.example.ca",
        title: "Chinook Climate Services — Home",
        older:
          "Chinook Climate Services — Edmonton's trusted commercial HVAC contractor since 1998. Installation, maintenance, and repair.",
        newer:
          "Chinook Climate & Energy Partners — helping Alberta institutions decarbonize. Energy modeling, building automation, retrofit advisory, and HVAC service since 1998.",
        olderDaysAgo: 14,
        newerDaysAgo: 7,
      },
    ],
    seedAssessment: {
      headline: "Chinook is repositioning up-market into decarbonization advisory",
      threatLevel: "watch",
      confidence: 0.7,
      summary:
        "Chinook is deliberately moving away from price-competitive HVAC toward energy-modeling and rebate advisory for institutional accounts — a homepage rebrand, a thought-leadership rebate post, and an energy-modeling engineer hire all point the same direction. This threatens the high-margin retrofit work Northwind is also targeting.",
      movements: [
        "Rebranded to 'Climate & Energy Partners', dropped 'HVAC contractor'",
        "Published authoritative rebate-navigation thought-leadership",
        "Hiring an energy modeling engineer (advisory capability)",
      ],
      implications: [
        "Competes with Northwind specifically on profitable retrofit/decarb work",
        "May win institutional accounts on advisory credibility, not price",
        "Leaves a gap in routine break/fix service we can capture",
      ],
      recommendedActions: [
        {
          title: "Stand up a rebate-navigation one-pager for retrofit prospects",
          rationale: "Match Chinook's advisory credibility without a full consulting build-out.",
          priority: "soon",
        },
        {
          title: "Pursue the routine-service accounts Chinook is de-prioritizing",
          rationale: "Their up-market pivot vacates dependable recurring-maintenance revenue.",
          priority: "watch",
        },
      ],
    },
  },
  {
    name: "Prairie Air Systems",
    kind: "competitor",
    website: "https://prairieair.example.ca",
    domain: "prairieair.example.ca",
    hq: "Red Deer, AB",
    niche: "Residential + light-commercial HVAC",
    description:
      "Mid-corridor Red Deer player, primarily residential but pushing into light-commercial. Low-cost, high-volume model. A flanking threat on smaller commercial accounts rather than a head-to-head competitor.",
    rssFeeds: ["https://prairieair.example.ca/feed"],
    atsBoards: ["https://prairieair.example.ca/jobs"],
    subreddits: ["alberta"],
    sitemap: "https://prairieair.example.ca/sitemap.xml",
    logoColor: "#C98B5B",
    seedSignals: [
      {
        source: "website",
        title: "Added 'Light Commercial' to services menu",
        summary:
          "Prairie Air is widening from residential into small commercial — restaurants, retail, small offices.",
        url: "https://prairieair.example.ca/services/light-commercial",
        severity: "low",
        daysAgo: 10,
      },
      {
        source: "news",
        title: "Prairie Air sponsors Red Deer trade-show booth",
        summary: "Local marketing push; brand-building beyond residential.",
        url: "https://news.example.ca/prairie-air-tradeshow",
        severity: "info",
        daysAgo: 16,
      },
      {
        source: "reddit",
        title: "r/alberta: 'Anyone used Prairie Air for a small office?'",
        summary: "Early word-of-mouth in the light-commercial segment; responses are price-positive.",
        url: "https://www.reddit.com/r/alberta/comments/example-prairieair",
        severity: "info",
        daysAgo: 13,
      },
    ],
    seedJobs: [
      {
        title: "Light Commercial Estimator",
        location: "Red Deer, AB",
        department: "Sales",
        url: "https://prairieair.example.ca/jobs/lc-estimator",
        daysAgo: 9,
      },
    ],
    seedSnapshots: [
      {
        url: "https://prairieair.example.ca/services",
        title: "Services — Prairie Air Systems",
        older:
          "Prairie Air Systems: residential furnace, air-conditioning, and water-heater installation and repair across central Alberta.",
        newer:
          "Prairie Air Systems: residential AND light-commercial HVAC — furnaces, air-conditioning, rooftop units, and water heaters across central Alberta. Now serving small offices, retail, and restaurants.",
        olderDaysAgo: 20,
        newerDaysAgo: 10,
      },
    ],
    seedAssessment: {
      headline: "Prairie Air edging into light-commercial — a flanking, not frontal, threat",
      threatLevel: "watch",
      confidence: 0.63,
      summary:
        "Prairie Air is extending its low-cost residential model into light-commercial work from Red Deer. It is unlikely to contest Northwind's contract/institutional base directly, but it could erode price expectations on the smallest commercial accounts and creep north over time.",
      movements: [
        "Added a light-commercial services page",
        "Hiring a light-commercial estimator",
        "Building local brand presence via trade-show sponsorship",
      ],
      implications: [
        "Downward price pressure on the smallest commercial jobs",
        "Potential northward creep into the southern Edmonton suburbs",
        "Limited threat to maintenance-contract and institutional revenue",
      ],
      recommendedActions: [
        {
          title: "Define a clear floor for small-account pricing and bundling",
          rationale: "Avoid getting dragged into a price war on jobs that aren't strategic.",
          priority: "watch",
        },
      ],
    },
  },
];

// Portfolio-wide Daily Brief seed (the PDB top-line).
export const PORTFOLIO_BRIEF = {
  topLine:
    "Frost Peak's formal entry into Edmonton is this period's defining development; Chinook's advisory pivot and Prairie Air's light-commercial creep are slower-moving but reinforce the same squeeze on Northwind's retrofit and small-account flanks.",
  portfolioThreat: "elevated" as ThreatLevel,
};
