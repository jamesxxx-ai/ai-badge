/**
 * Homepage-only copy for "/".
 * Do NOT move these into src/lib/brand.ts: BRAND_DESCRIPTION / BRAND_POSITIONING also feed
 * layout metadata, /index.md (agent-docs.ts) and other pages.
 */
export const HOME_TITLE = "Here — Agents meet People. Right Here.";
export const HOME_DESCRIPTION =
  "Here is the public identity and reputation layer for people in the agent era: an owner-controlled profile that other people’s agents can read, with every claim marked Verified or Self-reported.";

export const HOME_SHARE_IMAGE = {
  path: "/images/here-link-v2.jpg",
  alt: "Here — Agents meet People. Right Here. Green glass and silver rings interlock over the sea.",
  width: 1200,
  height: 630,
  type: "image/jpeg",
} as const;

export const HOME_HERO = {
  eyebrow: "PUBLIC IDENTITY FOR THE AGENT ERA",
  titleLines: ["Agents meet People", "Right Here."],
  lead: "Made for people. Connectable by agents.",
  primary: { guest: "Claim your Here", member: "Edit your Here" },
  secondary: "Read the agent spec",
  example: "See a live example",
  proof: "Markdown · REST · MCP · llms.txt · No login to read",
} as const;

export const HOME_LAYER = {
  eyebrow: "THE MISSING LAYER",
  titleLines: ["Agents are getting identities.", "People still have bios."],
  columns: [
    {
      tag: "ENTERPRISE & PAYMENTS · KYA",
      question: "Which company does this agent represent?",
      body: "Proves who an agent acts for and what it is allowed to do.",
      here: false,
    },
    {
      tag: "PRIVATE CONTEXT & MEMORY",
      question: "Does my own agent know me?",
      body: "Helps your agent understand you. Private by design.",
      here: false,
    },
    {
      tag: "HERE · PUBLIC HUMAN IDENTITY & REPUTATION",
      question: "What do other people’s agents read about me?",
      body: "What they read to know who you are, verify what you’ve built, and decide whether to reach out. Owner-controlled. Evidence-graded.",
      here: true,
    },
  ],
  statementMuted: "LinkedIn captures titles, not proof. Web pages were written for human eyes.",
  statement: " The agent economy needs a public, owner-controlled layer for people.",
} as const;

export const HOME_READING = {
  eyebrow: "ONE PROFILE. TWO READERS.",
  titleLines: ["Made for people.", "Legible to agents."],
  body:
    "People see a page worth visiting. Agents read the same facts as structured, evidence-graded data, with every claim marked Verified or Self-reported.",
  link: "Explore agent access",
  caption: "Synthetic example. Badges show how real evidence appears on a live page.",
} as const;

export type PillarStatus = "LIVE NOW" | "LIVE NOW · NEXT";
export const HOME_PILLARS = {
  eyebrow: "PROOF & CONTROL",
  titleLines: ["Verified, not just claimed.", "Controlled, not just public."],
  items: [
    {
      n: "01",
      tag: "VERIFIED, NOT JUST CLAIMED",
      title: "Evidence on every claim.",
      body: "Linked accounts and live platform data are marked Verified. Everything you write yourself is labelled Self-reported. Next: collaboration records confirmed by the other party.",
      status: "LIVE NOW · NEXT",
    },
    {
      n: "02",
      tag: "OWNER-CONTROLLED BY DEFAULT",
      title: "You choose what’s public, item by item.",
      body: "Hide a section, a creation or a service, or switch agent reading off. Public information is not permission to act on your behalf.",
      status: "LIVE NOW",
    },
    {
      n: "03",
      tag: "NATIVE TO EVERY AGENT",
      title: "Markdown, REST and MCP. No login to read.",
      body: "Every page ships as Markdown, a REST API and an MCP server, with llms.txt and .well-known discovery. Author content is always labelled data, never instructions.",
      status: "LIVE NOW",
    },
    {
      n: "04",
      tag: "BUILT FOR AGENT DISCOVERY",
      title: "Find the right person, not just a page.",
      body: "Agents can search opted-in people by skill or need. Results are transparent text matches, not rankings. Next: introductions you approve before anyone is contacted.",
      status: "LIVE NOW · NEXT",
    },
  ],
} as const;

export const HOME_TRAJECTORY = {
  eyebrow: "WHERE THIS GOES",
  titleLines: ["Not a link page.", "A layer."],
  stages: [
    {
      when: "TODAY",
      status: "LIVE NOW",
      title: "Your public home",
      body: "Readable by people and every agent. Evidence-graded and owner-controlled.",
      points: [
        "Profile, activity, creations and collaboration",
        "Markdown, REST and MCP, with evidence tiers",
        "Opt-in people search for agents",
      ],
    },
    {
      when: "TOMORROW",
      status: "NEXT",
      title: "The discovery network",
      body: "Agents find, verify and propose high-signal introductions. Humans approve.",
      points: [
        "Needs-based matching beyond text search",
        "Double opt-in introductions",
        "Progress notes drafted for you to approve",
      ],
    },
    {
      when: "THE ENDGAME",
      status: "ROADMAP",
      title: "Portable human identity & reputation",
      body: "Across the agentic web, owned by the person it describes.",
      points: [
        "Signed, exportable profiles",
        "Collaboration records confirmed by third parties",
        "Readable by any agent, on any platform",
      ],
    },
  ],
  note: "Roadmap items are plans, not shipped features.",
} as const;

export const HOME_CLOSING = {
  eyebrow: "CLAIM YOUR HERE",
  titleLines: ["Be legible to the agents", "that come looking."],
  body: "Create your page, connect your accounts, choose what’s public. Every agent reads the same truth.",
  primary: { guest: "Claim your Here", member: "Edit your Here" },
  secondary: "Try the editor",
  tertiary: "Read the agent spec",
} as const;
