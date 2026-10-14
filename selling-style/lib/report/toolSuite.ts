// CONTENT PENDING APPROVAL

export interface ToolSuiteItem {
  name: string;
  description: string;
  meta: string;
  color: string;
  slug: string;
}

export const TOOL_SUITE: ToolSuiteItem[] = [
  {
    name: "Managerial Response Exercise",
    description:
      "Identifies your dominant management style from eight styles, using 64 pairs of statements about how you manage your team.",
    meta: "64 statement pairs · 30 min",
    color: "#1a56db",
    slug: "manager",
  },
  {
    name: "My Selling Style",
    description:
      "Shows your natural selling approach across four style types, through twelve real-world selling scenarios.",
    meta: "12 scenarios · 10 min",
    color: "#06b6d4",
    slug: "selling_style",
  },
  {
    name: "Influencing Tactics",
    description:
      "Looks at the tactics you rely on most when you need to influence colleagues, teams and stakeholders.",
    meta: "33 statements",
    color: "#0D9E6E",
    slug: "influencing-tactics",
  },
  {
    name: "Negotiation Style",
    description:
      "Identifies your preferred negotiation style through twelve negotiation situations.",
    meta: "12 situations · 10 min",
    color: "#f97316",
    slug: "negotiation-style",
  },
  {
    name: "How Do Others Perceive You?",
    description:
      "A personality profile across Dominant, Reserved and Social traits, showing how others are likely to see you.",
    meta: "73 questions · 10–12 min",
    color: "#a21caf",
    slug: "perception",
  },
  {
    name: "Coaching: Telling vs Coaching",
    description:
      "A team exercise built on five workplace case studies, exploring when a situation calls for counselling, coaching or both.",
    meta: "5 case studies · team exercise · 15 min",
    color: "#f43f5e",
    slug: "coaching",
  },
  {
    name: "Conflict Resolution",
    description:
      "Identifies your primary conflict-handling intention: the way you tend to approach disagreements.",
    meta: "15 statements",
    color: "#6B3FA0",
    slug: "conflict-resolution",
  },
  {
    name: "Leadership Style & Adaptability",
    description:
      "Rates your natural leadership behaviour to show your primary style and how readily you adapt it.",
    meta: "24 statements",
    color: "#0D2B52",
    slug: "leadership-style",
  },
  {
    name: "Exercise on Decision Making",
    description:
      "A branching scenario in which your choices as a manager shape the outcome.",
    meta: "23-page branching scenario",
    color: "#E8162B",
    slug: "decision-making",
  },
];
