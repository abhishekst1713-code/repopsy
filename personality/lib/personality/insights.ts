// Rule-based (no LLM) personality interpretation engine for
// "How Do Others Perceive You?".
//
// WHAT THIS IS. Everything the redesigned middle pages print is a
// deterministic function of the respondent's own 73 Agree/Disagree answers and
// the fixed scoring key. There is no AI call, so there is nothing to fabricate
// a fact, miscalculate a score, or fail at render time — this file IS the
// fallback. Scoring is NOT recomputed here: lib/personality/scoring.ts remains
// the only thing that turns answers into totals and percentages, and its
// output is passed through untouched.
//
// WHAT IT WILL NOT DO. The questionnaire is a self-report of workplace
// behaviour and social attitudes. It is not a clinical instrument, it does not
// establish a validated type, and it does not measure emotional intelligence,
// ability or mental health. So:
//
//   * Every claim is traceable to specific answers, carried on the finding as
//     `ids`, and rendered on the page next to the claim.
//   * `confidence` is derived from the KIND of statement the claim rests on —
//     "direct" where every supporting item is the respondent describing their
//     own behaviour, "interpretive" where behaviour and opinion items are
//     mixed, "hypothesis" where it rests only on opinion or recollection
//     items. The report prints this label. An opinion about prison sentences
//     is never allowed to masquerade as a behavioural finding.
//   * Every finding carries an `alternative` — a different, equally available
//     reading of the same answers — so no single interpretation is presented
//     as the only one.
//   * Contradictions are not manufactured. A "tension" fires only when the
//     respondent has endorsed BOTH sides of it in their own words.
//
// WHY TWO PEOPLE WITH THE SAME SCORES GET DIFFERENT REPORTS. Almost nothing
// here is driven by the three totals. The domain readings, the findings, the
// tensions, the distinctive characteristics, the development priorities and
// the 30-day plan all fire off named individual items and combinations of
// items. Two respondents can land on identical percentages through quite
// different answers and share almost no page content.
import "server-only";

import { PERSONALITY_STATEMENTS } from "./questions";
import { CAT_NAMES, PART_II_MAP, type Cat } from "./scoringConfig";
import {
  STATEMENT_EVIDENCE,
  DOMAIN_LABELS,
  idsInDomain,
  ALL_STATEMENT_IDS,
  type Domain,
  type EvidenceKind,
} from "./evidenceMap";

/* ------------------------------------------------------------------ types */

export type Confidence = "direct" | "interpretive" | "hypothesis";

export const CONFIDENCE_LABELS: Record<Confidence, string> = {
  direct: "Direct response evidence",
  interpretive: "Behavioural interpretation",
  hypothesis: "Hypothesis — worth checking",
};

export interface AnsweredItem {
  id: number;
  text: string;
  agreed: boolean;
  answered: boolean;
  cat: Cat;
  facet: string;
  kind: EvidenceKind;
  domains: Domain[];
  /** Second-person clause matching the answer given, without the leading "you ". */
  clause: string;
}

export type TraitLevel = "pronounced" | "clear" | "moderate" | "slight" | "minimal";

export interface TraitProfile {
  cat: Cat;
  name: string;
  raw: number;
  max: number;
  pct: number;
  rank: number;
  level: TraitLevel;
  inNeutralZone: boolean;
  /** raw / max — what share of this trait's items were endorsed. */
  share: number;
  /** Share of this trait's SELF-REPORT items endorsed. Honest behavioural read. */
  behaviouralShare: number;
  behaviouralCount: number;
  behaviouralTotal: number;
  endorsed: AnsweredItem[];
  declined: AnsweredItem[];
}

export interface DomainSignal {
  text: string;
  ids: number[];
  confidence: Confidence;
}

export interface DomainReading {
  domain: Domain;
  title: string;
  lede: string;
  signals: DomainSignal[];
  /** endorsed self-report items in this domain / self-report items in it */
  intensity: number;
}

export type FindingKind = "strength" | "blindspot" | "tension";

export interface Finding {
  key: string;
  kind: FindingKind;
  title: string;
  /** Literally what was answered. Generated from the answers, never written by hand. */
  evidence: string;
  interpretation: string;
  alternative: string;
  implication: string;
  reflection: string;
  ids: number[];
  confidence: Confidence;
  /** Where this shows up, for the strengths page. */
  whereItHelps?: string;
}

/**
 * A risk pattern the engine looked for and did not find. This is reported
 * because the absence is itself a result, and it is what keeps the blind-spot
 * page honest for a respondent who simply has few: the alternative would be
 * to manufacture a concern, which this engine will not do. The wording never
 * claims the opposite trait is present — only that this particular
 * combination of answers is not.
 */
export interface ClearedRisk {
  title: string;
  ids: number[];
  evidence: string;
}

/** A behaviour in the strengths bank that this respondent did NOT endorse. */
export interface UntappedStrength {
  id: number;
  title: string;
  text: string;
}

export interface Priority {
  key: string;
  title: string;
  rationale: string;
  practices: string[];
  indicator: string;
  ids: number[];
  confidence: Confidence;
}

export interface RoadmapWeek {
  week: number;
  focus: string;
  actions: string[];
  indicator: string;
}

export interface Scenario {
  title: string;
  setup: string;
  likely: string;
  tryInstead: string;
  ids: number[];
}

/**
 * A full reading of one of the three dimensions, for its own report page.
 *
 * Everything here is built from that dimension's own items and the
 * respondent's answers to them. `covers` is named from the actual statements
 * rather than a generic trait definition, so the page describes what this
 * questionnaire measured rather than what the word "Dominant" means in
 * general.
 */
export interface DimensionAnalysis {
  cat: Cat;
  name: string;
  /** The facets this dimension's statements actually probe, in plain words. */
  covers: string[];
  /** How this dimension's items spread across the behavioural areas. */
  areas: { title: string; endorsed: number; total: number }[];
  /** Reads drawn from the items endorsed and declined in this dimension. */
  reads: DomainSignal[];
  /** Findings elsewhere in the report that rest mainly on this dimension. */
  strengths: Finding[];
  tradeoffs: Finding[];
  /** Where this pattern tends to pay off, and where it costs. */
  worksWhen: string;
  costsWhen: string;
  /** The statements endorsed in this dimension, for the evidence strip. */
  endorsedItems: AnsweredItem[];
  declinedItems: AnsweredItem[];
}

/**
 * A behavioural continuum, for the profile charts.
 *
 * `position` is 0-100 and is NOT a score from the band table: it is simply
 * where the respondent's own endorsements fall between two named poles. Both
 * poles are legitimate ways to work — neither end is "better" — and the
 * midpoint means the answers pulled both ways, not that something is average.
 */
export interface SpectrumReading {
  key: string;
  /** Pole at 0. */ left: string;
  /** Pole at 100. */ right: string;
  position: number;
  /** How many of the continuum's statements were endorsed either way. */
  evidenceCount: number;
  /** One short line, naming what the position means. */
  caption: string;
}

export interface ValuesTheme {
  key: string;
  label: string;
  /** Every statement in the theme, so the outlook items are all accounted for. */
  ids: number[];
  endorsed: number[];
  declined: number[];
  reading: string;
}

export interface DistinctiveTrait {
  id: number;
  text: string;
  agreed: boolean;
  claim: string;
  cat: Cat;
}

export interface DataQuality {
  totalAgreed: number;
  agreeRate: number;
  /** True when the pattern is so uniform that style differences cannot be read from it. */
  uniform: boolean;
  /** True when the three percentages sit within 20 points of one another. */
  adaptive: boolean;
  caution: string | null;
  /** How many of the 73 statements carried a usable answer. */
  answered: number;
}

export interface ExecutiveSummary {
  headline: string;
  overview: string;
  interaction: string;
  distinctive: DistinctiveTrait[];
  strengths: { title: string; text: string; ids: number[] }[];
  tradeoffs: { title: string; text: string; ids: number[] }[];
  interpersonal: string;
  priority: string;
}

export interface PersonalityAnalysis {
  items: Record<number, AnsweredItem>;
  orderedItems: AnsweredItem[];
  traits: Record<Cat, TraitProfile>;
  ranked: TraitProfile[];
  top: TraitProfile;
  bottom: TraitProfile;
  spread: number;
  shape: "single-peak" | "two-way" | "even";
  shapeText: string;
  dataQuality: DataQuality;
  summary: ExecutiveSummary;
  domains: DomainReading[];
  dimensions: Record<Cat, DimensionAnalysis>;
  spectra: SpectrumReading[];
  values: ValuesTheme[];
  strengths: Finding[];
  blindSpots: Finding[];
  clearedRisks: ClearedRisk[];
  untappedStrengths: UntappedStrength[];
  tensions: Finding[];
  priorities: Priority[];
  roadmap: RoadmapWeek[];
  scenarios: Scenario[];
  reflections: string[];
  /** Every statement id that is cited somewhere in the report. */
  citedIds: number[];
}

/* -------------------------------------------------------------- utilities */

const STATEMENT_TEXT: Record<number, string> = Object.fromEntries(
  PERSONALITY_STATEMENTS.map((s) => [s.id, s.text])
);

/** Statement text, trimmed of its trailing full stop, for use inside a sentence. */
export function quoteOf(id: number): string {
  return (STATEMENT_TEXT[id] || "").replace(/\.$/, "");
}

function listify(parts: string[], conj = "and"): string {
  const p = parts.filter(Boolean);
  if (p.length === 0) return "";
  if (p.length === 1) return p[0];
  if (p.length === 2) return `${p[0]} ${conj} ${p[1]}`;
  return `${p.slice(0, -1).join(", ")} ${conj} ${p[p.length - 1]}`;
}

/** Reads naturally at a spread of 0, 1 and many. */
function spreadPhrase(spread: number): string {
  const n = Math.round(spread);
  if (n === 0) return "at exactly the same level as one another";
  if (n === 1) return "within a single point of one another";
  return `within ${n} points of one another`;
}

/** Deterministic seed from the answer pattern — never random, never the clock. */
function seedFrom(responses: Record<number, number>): number {
  let h = 2166136261;
  for (const id of ALL_STATEMENT_IDS) {
    h ^= (responses[id] === 1 ? 1 : 0) + id * 7;
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pick<T>(options: T[], seed: number, salt: number): T {
  return options[(seed + salt * 31) % options.length];
}

/**
 * Confidence is a property of the EVIDENCE, not of how sure the sentence
 * sounds. All self-report items -> direct. No self-report items -> hypothesis.
 * Anything mixed -> interpretive.
 */
function confidenceOf(ids: number[]): Confidence {
  const kinds = ids.map((id) => STATEMENT_EVIDENCE[id]?.kind).filter(Boolean) as EvidenceKind[];
  if (kinds.length === 0) return "hypothesis";
  const selfReports = kinds.filter((k) => k === "self-report").length;
  if (selfReports === kinds.length) return "direct";
  if (selfReports === 0) return "hypothesis";
  return "interpretive";
}

/* ----------------------------------------------------- answer normalisation */

function normaliseResponses(answers: unknown): Record<number, number> {
  const out: Record<number, number> = {};
  if (!answers || typeof answers !== "object") return out;

  const root = answers as Record<string, unknown>;
  const src =
    root.responses && typeof root.responses === "object"
      ? (root.responses as Record<string, unknown>)
      : root;

  for (const id of ALL_STATEMENT_IDS) {
    const raw = src[id] ?? src[String(id)] ?? src[`q${id}`];
    if (raw === undefined || raw === null || raw === "") continue;
    const n = Number(raw);
    if (n === 0 || n === 1) out[id] = n;
  }
  return out;
}

/* ------------------------------------------------------------ trait levels */

function levelOf(pct: number): TraitLevel {
  if (pct >= 71) return "pronounced";
  if (pct >= 51) return "clear";
  if (pct >= 31) return "moderate";
  if (pct >= 11) return "slight";
  return "minimal";
}

const LEVEL_PHRASE: Record<TraitLevel, string> = {
  pronounced: "runs strongly through your answers",
  clear: "shows up clearly in your answers",
  moderate: "is present in your answers without dominating them",
  slight: "appears only lightly in your answers",
  minimal: "is barely present in your answers",
};

/* -------------------------------------------------------- rule definitions */

type Ans = (id: number) => boolean;

interface DomainRule {
  key: string;
  domain: Domain;
  ids: number[];
  when: (a: Ans) => boolean;
  text: string | string[];
  /** Lower sorts first. */
  weight: number;
}

const A_ = (a: Ans) => a;

const DOMAIN_RULES: DomainRule[] = [
  /* ---------------------------------------------------- communication */
  {
    key: "comm-blunt-combative",
    domain: "communication",
    ids: [22, 1],
    when: (a) => a(22) && a(1),
    weight: 1,
    text: [
      "Directness is something you claim outright rather than something that happens to you: you like telling people the truth straight to their face, and you describe your own approach as combative and straightforward when you want to bring someone round.",
      "You put your candour on the record twice over — once as a liking for saying the hard thing to someone's face, and once as a combative, straightforward way of making your case.",
    ],
  },
  {
    key: "comm-blunt-only",
    domain: "communication",
    ids: [22, 1],
    when: (a) => a(22) && !a(1),
    weight: 1,
    text: "You like telling people the truth straight to their face, but you stop short of calling your approach combative. That pairing reads as candour meant to be plain rather than adversarial — the aim is that nothing goes unsaid, not that someone is beaten.",
  },
  {
    key: "comm-no-blunt",
    domain: "communication",
    ids: [22, 1, 5],
    when: (a) => !a(22) && !a(1) && !a(5),
    weight: 1,
    text: "None of the three statements about forceful speaking drew an Agree: you do not go out of your way to tell people the truth to their face, you do not describe your approach as combative, and you do not call your manner aggressive. Whatever force your position carries, your answers say it does not come from the delivery.",
  },
  {
    key: "comm-soften",
    domain: "communication",
    ids: [5],
    when: (a) => a(5),
    weight: 2,
    text: "You describe your manner as aggressive while still trying to please the person across from you — pressure applied, and then immediately softened.",
  },
  {
    key: "comm-facts-takeover",
    domain: "communication",
    ids: [38, 3],
    when: (a) => a(38) && a(3),
    weight: 2,
    text: "Your own account of how you talk is logical, factual and self-assured, and you say you take over a conversation as early as you can to hold it on the facts. Control of the agenda and a preference for evidence arrive together.",
  },
  {
    key: "comm-facts-only",
    domain: "communication",
    ids: [38, 3],
    when: (a) => a(38) && !a(3),
    weight: 2,
    text: "You describe your manner as logical, factual and pragmatic, but you do not move to take the conversation over. The preference is for the argument to carry itself rather than for you to carry the room.",
  },
  {
    key: "comm-exhaustive",
    domain: "communication",
    ids: [32, 34],
    when: (a) => a(32) && a(34),
    weight: 3,
    text: "You give long presentations because you want every possibility covered, and you will go back over the important points again at the end. Completeness is the standard you are working to.",
  },
  {
    key: "comm-exhaustive-vague",
    domain: "communication",
    ids: [32, 55],
    when: (a) => a(32) && a(55),
    weight: 2,
    text: "Two answers sit awkwardly together here: you cover every possibility when you present, and you also recognise that you can be vague and slow to reach the point. Thoroughness and clarity are not the same thing, and on your own account the first is costing the second.",
  },
  {
    key: "comm-vague-only",
    domain: "communication",
    ids: [55],
    when: (a) => a(55) && !a(32),
    weight: 4,
    text: "You acknowledge that you sometimes struggle to get to the point and can be a little vague — a candid thing to record about yourself, and a useful place to start.",
  },
  {
    key: "comm-sharp",
    domain: "communication",
    ids: [8],
    when: (a) => a(8),
    weight: 3,
    text: "You like to challenge people, put sharp questions and dig into what you are told rather than take it at face value.",
  },
  {
    key: "comm-no-brake",
    domain: "communication",
    ids: [73, 22],
    when: (a) => !a(73) && a(22),
    weight: 3,
    text: "You never catch yourself mid-conversation thinking you are talking too much — and you like saying the hard thing to someone's face. There is no internal brake reported on either count, so whatever moderation happens is likely to have to come from outside.",
  },
  {
    key: "comm-brake",
    domain: "communication",
    ids: [73],
    when: (a) => a(73),
    weight: 4,
    text: "You catch yourself part-way through a conversation thinking you are saying too much. That running self-check is a real asset — the risk is that it arrives as self-criticism after the fact rather than as a decision in the moment.",
  },
  {
    key: "comm-patient",
    domain: "communication",
    ids: [59, 46],
    when: (a) => a(59) && a(46),
    weight: 4,
    text: "You will go through something again when people miss your meaning first time, and you are comfortable staying quiet while others talk. Both answers point to a conversational patience that is not always paired with a clear point of view.",
  },
  {
    key: "comm-impatient",
    domain: "communication",
    ids: [4, 59],
    when: (a) => a(4) && !a(59),
    weight: 2,
    text: "Your patience runs short when objections come up, especially emotional ones, and you do not care to repeat yourself when your meaning is missed. Under pressure, the explaining is likely to stop before the other person has caught up.",
  },
  {
    key: "comm-personal-open",
    domain: "communication",
    ids: [37],
    when: (a) => a(37),
    weight: 5,
    text: "You think it healthy to speak openly about sex, the body and intimacy — a marker of comfort with subjects many people route around.",
  },
  {
    key: "comm-candour-rare",
    domain: "communication",
    ids: [26, 22],
    when: (a) => a(26) && a(22),
    weight: 5,
    text: "You think very few people dare say what they actually think, and you place yourself among the ones who do. Worth noticing: this makes candour feel like a scarce virtue, which can make it harder to hear when someone says your version of it landed badly.",
  },

  /* --------------------------------------------------------- decision */
  {
    key: "dec-fast",
    domain: "decision",
    ids: [9, 70],
    when: (a) => a(9) && !a(70),
    weight: 1,
    text: "You dislike hesitating, and you do not find it hard to take an important decision at short notice. Speed and comfort with speed line up, which is the straightforward version of a decisive profile.",
  },
  {
    key: "dec-fast-but-hard",
    domain: "decision",
    ids: [9, 70],
    when: (a) => a(9) && a(70),
    weight: 1,
    text: "This is the most interesting pairing in your decision answers: you dislike hesitating, and you also find it very hard to take an important decision at short notice. The preference is for speed; the capacity, on your own account, is for deliberation. Deadlines are where that gap will show.",
  },
  {
    key: "dec-deliberate",
    domain: "decision",
    ids: [49, 9],
    when: (a) => a(49) && !a(9),
    weight: 1,
    text: "You work a question through thoroughly before deciding because decisions carry consequences, and you are not troubled by hesitating. The pace is chosen, not imposed.",
  },
  {
    key: "dec-slow-under-pressure",
    domain: "decision",
    ids: [70, 49],
    when: (a) => a(70) && a(49) && !a(9),
    weight: 2,
    text: "Thorough preparation and difficulty deciding at short notice travel together in your answers. In a well-run process that is simply care; in a compressed one it reads to others as a hold-up.",
  },
  {
    key: "dec-instinct-and-analysis",
    domain: "decision",
    ids: [58, 49],
    when: (a) => a(58) && a(49),
    weight: 2,
    text: "You hold that the important decisions in life are made instinctively, and you also say you sort things out thoroughly before deciding. These are not incompatible — the usual shape is a gut call that analysis is then used to test, or to justify — but it is worth knowing which of the two is actually doing the work when you decide.",
  },
  {
    key: "dec-instinct-only",
    domain: "decision",
    ids: [58, 49],
    when: (a) => a(58) && !a(49),
    weight: 2,
    text: "You hold that important decisions are made instinctively, and you do not claim to work every question through first. That is a consistent position; its weakness is that an instinctive call is hard to explain to someone who needs to be persuaded.",
  },
  {
    key: "dec-alternatives",
    domain: "decision",
    ids: [40],
    when: (a) => a(40),
    weight: 3,
    text: "You look for alternatives beyond the standard method when you are working towards a solution — problem-solving that does not stop at the first workable answer.",
  },
  {
    key: "dec-standard",
    domain: "decision",
    ids: [40, 49],
    when: (a) => !a(40) && a(49),
    weight: 3,
    text: "You work towards solutions by the established method rather than casting around for alternatives, and you do it thoroughly. Reliable, and most exposed when the established method is the thing that has stopped working.",
  },
  {
    key: "dec-revisable",
    domain: "decision",
    ids: [53, 52],
    when: (a) => a(53) && a(52),
    weight: 2,
    text: "You have often changed your mind after hearing someone else out, and you think experience should be checked against new facts as a matter of course. Both answers describe a view that stays open to being corrected.",
  },
  {
    key: "dec-revisable-only",
    domain: "decision",
    ids: [53],
    when: (a) => a(53) && !a(52),
    weight: 3,
    text: "You have often changed your point of view after hearing someone else's. Whatever force you bring to an argument, your answers say it is not immovable.",
  },
  {
    key: "dec-fixed",
    domain: "decision",
    ids: [53, 30],
    when: (a) => !a(53) && a(30),
    weight: 2,
    text: "You have not often changed your mind on hearing someone else's view, and you find it important that others come round to yours. Taken together, these describe conversations that are more about transmission than exchange.",
  },
  {
    key: "dec-static-belief",
    domain: "decision",
    ids: [29],
    when: (a) => a(29),
    weight: 5,
    text: "You hold that human behaviour cannot really be changed. That is an opinion rather than a description of your conduct, but it is worth flagging here, because it sets a ceiling on what any development plan — including the one later in this report — can be expected to achieve.",
  },

  /* ---------------------------------------------------- assertiveness */
  {
    key: "ass-lead-early",
    domain: "assertiveness",
    ids: [2, 3],
    when: (a) => a(2) && a(3),
    weight: 1,
    text: "You take hold of a meeting from its opening minutes, and you take over the conversation as soon as you can. Where you are in the room, the shape of the discussion is likely to be yours.",
  },
  {
    key: "ass-lead-only",
    domain: "assertiveness",
    ids: [2],
    when: (a) => a(2) && !a(3),
    weight: 1,
    text: "You start steering a meeting from its opening minutes, without needing to take the conversation over once it is running — direction set early, then left to run.",
  },
  {
    key: "ass-no-lead",
    domain: "assertiveness",
    ids: [2, 3],
    when: (a) => !a(2) && !a(3),
    weight: 1,
    text: "You neither steer a meeting from the start nor move to take the conversation over. Whatever you contribute arrives inside someone else's structure, which means your influence depends on how good that structure is.",
  },
  {
    key: "ass-will-close",
    domain: "assertiveness",
    ids: [33],
    when: (a) => !a(33),
    weight: 2,
    text: "You are willing to ask for the decision or the commitment once you have made your case, rather than leaving it to speak for itself. That last step is where a good argument becomes an outcome.",
  },
  {
    key: "ass-wont-close",
    domain: "assertiveness",
    ids: [33, 32],
    when: (a) => a(33),
    weight: 1,
    text: "You would rather let a thorough case speak for itself than ask for a decision or a commitment at the end. This is the single most actionable item in your assertiveness answers: the work of persuading gets done, and the ask that would convert it does not.",
  },
  {
    key: "ass-comply-and-blunt",
    domain: "assertiveness",
    ids: [71, 22],
    when: (a) => a(71) && a(22),
    weight: 2,
    text: "You do what your manager asks even when you disagree, and you like telling people the truth straight to their face. Your candour, on these answers, has a direction to it: it runs sideways and downwards more readily than upwards.",
  },
  {
    key: "ass-comply-only",
    domain: "assertiveness",
    ids: [71],
    when: (a) => a(71) && !a(22),
    weight: 3,
    text: "You do what your manager asks even when you disagree with it. Read generously that is organisational discipline; read less generously it is disagreement that never reaches the person who could act on it.",
  },
  {
    key: "ass-no-comply",
    domain: "assertiveness",
    ids: [71],
    when: (a) => !a(71),
    weight: 3,
    text: "You do not simply comply with your manager when you disagree. Expect that to be experienced as either integrity or friction depending almost entirely on how the disagreement is delivered.",
  },
  {
    key: "ass-steps-in",
    domain: "assertiveness",
    ids: [63],
    when: (a) => a(63),
    weight: 2,
    text: "When a situation turns tense you feel obliged to do something about it. Tension is a call to act rather than a reason to wait, which makes you useful in rooms where nobody else moves.",
  },
  {
    key: "ass-waits-out",
    domain: "assertiveness",
    ids: [63, 57],
    when: (a) => !a(63) && a(57),
    weight: 2,
    text: "You do not feel obliged to step in when a situation turns tense, and you sometimes want out of a situation that has become discouraging. The pull under pressure is away from the room rather than into it.",
  },
  {
    key: "ass-deference-irritant",
    domain: "assertiveness",
    ids: [12],
    when: (a) => a(12),
    weight: 4,
    text: "Excessive submissiveness genuinely annoys you — someone who gives in without a fight gets under your skin. You are looking for people to hold a position, not to agree with you quickly.",
  },

  /* ---------------------------------------------------- interpersonal */
  {
    key: "int-follow-through",
    domain: "interpersonal",
    ids: [54, 61],
    when: (a) => a(54) && a(61),
    weight: 1,
    text: "Both follow-up statements drew an Agree: you take the time to confirm the other person is satisfied once you have done your part, and you check back after doing something for someone. Reliability of this kind is quiet, and it is noticed.",
  },
  {
    key: "int-follow-partial",
    domain: "interpersonal",
    ids: [54, 61],
    when: (a) => (a(54) || a(61)) && !(a(54) && a(61)),
    weight: 2,
    text: "Your follow-up is uneven across the two statements that ask about it — you close the loop in one form and not the other. In practice that tends to mean obligations are completed reliably but not always confirmed as completed.",
  },
  {
    key: "int-no-follow",
    domain: "interpersonal",
    ids: [54, 61],
    when: (a) => !a(54) && !a(61),
    weight: 1,
    text: "Neither follow-up statement drew an Agree: you do not make a point of confirming the other person is satisfied once your part is done. Work that is finished and work that is seen to be finished are two different things, and the second is the one that builds a reputation.",
  },
  {
    key: "int-warm-open",
    domain: "interpersonal",
    ids: [56],
    when: (a) => a(56) && !a(1),
    weight: 2,
    text: "You open meetings warmly and treat that as the groundwork everything else rests on. The relationship is built before it is used.",
  },
  {
    key: "int-warm-and-combative",
    domain: "interpersonal",
    ids: [56, 1],
    when: (a) => a(56) && a(1),
    weight: 1,
    text: "You open warmly, and you describe your approach as combative. Both can be true in the same meeting — a friendly start and then a hard argument — but people who only see the second half will find the first hard to credit.",
  },
  {
    key: "int-impatient",
    domain: "interpersonal",
    ids: [4],
    when: (a) => a(4),
    weight: 2,
    text: "Your patience runs short when objections come up, particularly emotional ones. Note the word you agreed with: it is the emotional objections specifically that cost you patience, not objections as such.",
  },
  {
    key: "int-needs-agreement",
    domain: "interpersonal",
    ids: [30, 7],
    when: (a) => a(30) && a(7),
    weight: 2,
    text: "You find it important that others agree with you, and important that they speak well of you. Agreement and approval are doing two jobs at once here, which can make it hard to tell a good argument from a well-received one.",
  },
  {
    key: "int-reputation-only",
    domain: "interpersonal",
    ids: [7, 30],
    when: (a) => a(7) && !a(30),
    weight: 3,
    text: "You care that people speak well of you, but you do not need them to agree with you. That is a workable combination: it leaves room for disagreement without putting the relationship at risk.",
  },
  {
    key: "int-neither",
    domain: "interpersonal",
    ids: [7, 30],
    when: (a) => !a(7) && !a(30),
    weight: 3,
    text: "You neither need others to agree with you nor place much weight on whether they speak well of you. That independence is useful in an unpopular call and costly if it shades into not noticing how you are landing.",
  },
  {
    key: "int-charitable",
    domain: "interpersonal",
    ids: [51],
    when: (a) => a(51),
    weight: 4,
    text: "You put mistakes down to misunderstanding more often than to carelessness — an attribution that tends to keep conversations about errors productive rather than defensive.",
  },
  {
    key: "int-carelessness",
    domain: "interpersonal",
    ids: [51],
    when: (a) => !a(51),
    weight: 4,
    text: "You put mistakes down to carelessness more often than to misunderstanding. Where that is right it is bracing; where it is wrong it skips the question of whether the brief was clear in the first place.",
  },
  {
    key: "int-trusting",
    domain: "interpersonal",
    ids: [42, 45],
    when: (a) => a(42) && a(45),
    weight: 3,
    text: "You take it that people at work can generally manage themselves, and that complete openness with people is genuinely achievable. Both are beliefs rather than behaviours, but together they describe someone inclined to extend trust before it has been earned.",
  },
  {
    key: "int-guarded",
    domain: "interpersonal",
    ids: [45, 18],
    when: (a) => !a(45) && a(18),
    weight: 3,
    text: "You do not hold complete openness to be achievable, and you hold that the word of commercial people should never be trusted. These are opinions, not conduct — but they suggest trust is something you expect to see demonstrated rather than assume.",
  },

  /* ------------------------------------------------------------ social */
  {
    key: "soc-ease-warm",
    domain: "social",
    ids: [47, 56],
    when: (a) => a(47) && a(56),
    weight: 1,
    text: "You seldom feel bored, impatient or alone with people you have not met, and you open meetings warmly. New rooms are not a cost to you — they are closer to a resource.",
  },
  {
    key: "soc-ease-only",
    domain: "social",
    ids: [47],
    when: (a) => a(47) && !a(56),
    weight: 2,
    text: "Meeting people you do not know seldom leaves you bored, impatient or alone. You are at ease among strangers without making a particular project of the welcome.",
  },
  {
    key: "soc-strain",
    domain: "social",
    ids: [47],
    when: (a) => !a(47),
    weight: 1,
    text: "Meeting people you do not know does leave you bored, impatient or lonely. That is a specific and useful thing to know about yourself: the cost of unfamiliar company is real, so it is worth spending where it counts rather than everywhere.",
  },
  {
    key: "soc-task-shelter",
    domain: "social",
    ids: [35, 47],
    when: (a) => a(35) && !a(47),
    weight: 1,
    text: "At informal gatherings you find yourself talking business or reading — and unfamiliar company is not comfortable for you. One plausible reading is that the task is serving as shelter from the small talk. It is only a reading: the same answers fit someone who simply finds the work more interesting than the party.",
  },
  {
    key: "soc-task-only",
    domain: "social",
    ids: [35],
    when: (a) => a(35) && a(47),
    weight: 3,
    text: "You drift towards business talk or a book at informal gatherings, even though unfamiliar company does not trouble you. The pull looks like one towards substance rather than away from people.",
  },
  {
    key: "soc-quiet-ok",
    domain: "social",
    ids: [46],
    when: (a) => a(46),
    weight: 3,
    text: "You are comfortable staying quiet while others speak — silence is not something you feel obliged to fill.",
  },
  {
    key: "soc-quiet-uneasy",
    domain: "social",
    ids: [46, 73],
    when: (a) => !a(46) && a(73),
    weight: 2,
    text: "You are not at ease staying quiet while others talk, and you catch yourself thinking you are saying too much. Those two answers describe the same loop from both ends.",
  },
  {
    key: "soc-balance",
    domain: "social",
    ids: [50, 64],
    when: (a) => a(50) && a(64),
    weight: 4,
    text: "You are clear that you do not want a life that is all work, and you draw real energy from being physically active. The recovery side of your week is something you have thought about.",
  },
  {
    key: "soc-no-balance",
    domain: "social",
    ids: [50],
    when: (a) => !a(50),
    weight: 4,
    text: "You did not agree that you want more than work out of life. Taken at face value that is an appetite for the job; it is also the answer most likely to look different after a hard year.",
  },

  /* -------------------------------------------------------- selfregard */
  {
    key: "sr-approval-pair",
    domain: "selfregard",
    ids: [7, 30],
    when: (a) => a(7) && a(30),
    weight: 1,
    text: "You want to be well spoken of and you want to be agreed with. Both answers point to a self-regard that is partly held in other people's hands — which makes you attentive to how you land, and makes dissent more expensive to hear than it should be.",
  },
  {
    key: "sr-reputation-only",
    domain: "selfregard",
    ids: [7, 30],
    when: (a) => a(7) && !a(30),
    weight: 1,
    text: "You care how you are spoken of without needing to be agreed with. That is the more durable of the two positions: it keeps you attentive to the relationship while leaving the argument free to go either way.",
  },
  {
    key: "sr-agreement-only",
    domain: "selfregard",
    ids: [30, 7],
    when: (a) => !a(7) && a(30),
    weight: 1,
    text: "You want others to come round to your view, but you do not much mind how they speak of you. The stake is in being right rather than in being liked — a clean position to argue from, and an easy one to misread as indifference.",
  },
  {
    key: "sr-self-contained",
    domain: "selfregard",
    ids: [7, 30],
    when: (a) => !a(7) && !a(30),
    weight: 1,
    text: "Neither statement about wanting approval or agreement drew an Agree. On your own account your sense of yourself does not depend much on the room — useful when a call is unpopular, and worth checking against whether you still notice how you are landing.",
  },
  {
    key: "sr-airtime-watch",
    domain: "selfregard",
    ids: [73],
    when: (a) => a(73),
    weight: 2,
    text: "You catch yourself mid-conversation thinking you are saying too much. That is a live self-monitor, and rarer than it sounds; the question is whether it changes what you do next, or only how you feel about it afterwards.",
  },
  {
    key: "sr-no-airtime-watch",
    domain: "selfregard",
    ids: [73, 46],
    when: (a) => !a(73),
    weight: 2,
    text: "You do not catch yourself thinking you are talking too much. That is consistent with being well calibrated, and equally consistent with not having looked — the questionnaire cannot tell which, and neither, from the inside, can you.",
  },
  {
    key: "sr-humility",
    domain: "selfregard",
    ids: [72],
    when: (a) => a(72),
    weight: 3,
    text: "You count humility among the greatest of the virtues. That is a value rather than a behaviour, but it is the value most likely to govern how you handle being right in front of someone who was wrong.",
  },
  {
    key: "sr-no-humility",
    domain: "selfregard",
    ids: [72],
    when: (a) => !a(72),
    weight: 3,
    text: "You do not place humility among the first virtues. Nothing follows from that about arrogance — many people rate candour, competence or fairness above it — but it is worth knowing which of those you would put in its place.",
  },
  {
    key: "sr-taken-seriously",
    domain: "selfregard",
    ids: [68],
    when: (a) => a(68),
    weight: 4,
    text: "You disliked not being taken seriously as a child. This is a recollection rather than a description of how you work now, and carries the least weight of anything in this report — but where being talked over still stings, it is the only line in the questionnaire that touches it.",
  },

  /* ---------------------------------------------------------- planning */
  {
    key: "plan-overinvest",
    domain: "planning",
    ids: [31],
    when: (a) => a(31),
    weight: 1,
    text: "You plan all of your activities, and you say outright that you end up spending too long on it. The statement you agreed with contains its own criticism — the planning is not in question, the proportion is.",
  },
  {
    key: "plan-light",
    domain: "planning",
    ids: [31, 9],
    when: (a) => !a(31) && a(9),
    weight: 1,
    text: "You do not plan everything in advance, and you dislike hesitating. Momentum is the governing preference; the exposure is to the problem that would have been caught by thinking it through.",
  },
  {
    key: "plan-upkeep",
    domain: "planning",
    ids: [36],
    when: (a) => a(36),
    weight: 3,
    text: "You keep your knowledge current deliberately, through courses, conferences and seminars. Development is already a habit rather than something that needs starting from scratch.",
  },
  {
    key: "plan-no-upkeep",
    domain: "planning",
    ids: [36],
    when: (a) => !a(36),
    weight: 3,
    text: "You do not keep your knowledge current through courses, conferences or seminars. Whatever learning you do is happening on the job, which works until the job stops teaching you anything new.",
  },
  {
    key: "plan-surprise-and-speed",
    domain: "planning",
    ids: [66, 70],
    when: (a) => a(66) && a(70),
    weight: 1,
    text: "Unexpected events leave you uneasy, and decisions at short notice are hard. Both of your answers about uncertainty point the same way, which makes this the most consistent signal in this part of your profile.",
  },
  {
    key: "plan-surprise-only",
    domain: "planning",
    ids: [66, 70],
    when: (a) => a(66) && !a(70),
    weight: 2,
    text: "Something happening out of the blue leaves you uneasy, but you can still take an important decision at short notice. The discomfort is real and it does not stop you acting.",
  },
  {
    key: "plan-steady",
    domain: "planning",
    ids: [66, 70],
    when: (a) => !a(66) && !a(70),
    weight: 1,
    text: "Neither uncertainty statement drew an Agree: surprises do not unsettle you, and you can take an important decision at short notice. On your own account, disruption is something you absorb rather than something you brace for.",
  },
  {
    key: "plan-withdraw",
    domain: "planning",
    ids: [57],
    when: (a) => a(57),
    weight: 2,
    text: "When you feel discouraged or badly let down, you sometimes want out of the situation. Nearly everyone does; the thing worth knowing is whether anyone around you can tell when it is happening.",
  },
  {
    key: "plan-security",
    domain: "planning",
    ids: [62, 66],
    when: (a) => a(62) && a(66),
    weight: 2,
    text: "You would rather be on a payroll than run your own venture, and unexpected events leave you uneasy. Your answers consistently prefer a known structure to an open one.",
  },
  {
    key: "plan-venture",
    domain: "planning",
    ids: [62, 65],
    when: (a) => !a(62) && a(65),
    weight: 2,
    text: "You do not rule out running your own venture, and you envy people who leave a career behind to start again. There is an appetite for a different arrangement somewhere in these answers.",
  },

  /* --------------------------------------------------------- composure */
  {
    key: "comp-contained",
    domain: "composure",
    ids: [48, 41],
    when: (a) => a(48) && a(41),
    weight: 1,
    text: "You can look calm while you are genuinely angry, and you never let real sadness show in public. Strong feeling, on both of your answers, stays off your face.",
  },
  {
    key: "comp-anger-only",
    domain: "composure",
    ids: [48, 41],
    when: (a) => a(48) && !a(41),
    weight: 2,
    text: "You can appear calm while you are angry, but you do not keep sadness out of sight. The composure is selective — it is held for the feelings that would cost you something to show.",
  },
  {
    key: "comp-open",
    domain: "composure",
    ids: [48, 41],
    when: (a) => !a(48) && !a(41),
    weight: 1,
    text: "Neither composure statement drew an Agree: anger shows, and so does sadness. Little guesswork is needed about where you stand, which is a real advantage in a team that trusts you and a liability in a room that does not.",
  },
  {
    key: "comp-blush",
    domain: "composure",
    ids: [39],
    when: (a) => !a(39),
    weight: 3,
    text: "You do blush. It is a small physical fact rather than a character trait, but it means your discomfort is more visible than you may intend.",
  },
  {
    key: "comp-no-blush",
    domain: "composure",
    ids: [39],
    when: (a) => a(39),
    weight: 4,
    text: "You hardly ever blush — your face gives little away under scrutiny.",
  },

  /* ------------------------------------------------------------- drive */
  {
    key: "drive-physical",
    domain: "drive",
    ids: [64],
    when: (a) => a(64),
    weight: 2,
    text: "Physical activity — gardening, swimming and the like — makes you feel good. There is a working recovery mechanism already in place here.",
  },
  {
    key: "drive-habit-gap",
    domain: "drive",
    ids: [67, 69],
    when: (a) => a(67) && a(69),
    weight: 1,
    text: "You know you should eat and drink less than you do, and you find habits genuinely hard to break. Both halves of that are worth carrying into the development plan: knowing what to change and being able to change it are separate problems, and you have reported the second one.",
  },
  {
    key: "drive-habit-aware",
    domain: "drive",
    ids: [67, 69],
    when: (a) => a(67) && !a(69),
    weight: 2,
    text: "You know you should eat and drink less than you do — but you do not find habits hard to break. The gap here is attention rather than willpower.",
  },
  {
    key: "drive-speed",
    domain: "drive",
    ids: [60],
    when: (a) => a(60),
    weight: 3,
    text: "You enjoy driving fast. On its own it says little; alongside your other answers about pace it is one more vote for momentum over caution.",
  },
  {
    key: "drive-restless",
    domain: "drive",
    ids: [65, 50],
    when: (a) => a(65) && a(50),
    weight: 2,
    text: "You envy people who give up a career to start again, and you are clear you want more from life than work. There is a restlessness in these two answers that is worth taking seriously rather than filing away.",
  },
];

/* ----------------------------------------------------------- finding rules */

interface FindingRule {
  key: string;
  kind: FindingKind;
  ids: number[];
  when: (a: Ans) => boolean;
  title: string;
  interpretation: string;
  alternative: string;
  implication: string;
  reflection: string;
  whereItHelps?: string;
  weight: number;
}

const FINDING_RULES: FindingRule[] = [
  /* ---------------------------------------------------------- strengths */
  {
    key: "s-plain-dealing",
    kind: "strength",
    ids: [22, 38],
    when: (a) => a(22) && a(38),
    title: "People know where they stand with you",
    interpretation:
      "Candour and a factual manner reinforce each other. What you say is both plain and checkable, which is an unusual combination — plenty of direct people are not precise, and plenty of precise people are not direct.",
    alternative:
      "It is also possible that you value this manner more than you consistently manage it; both statements ask how you see yourself, not how a colleague would describe a hard conversation with you.",
    implication:
      "In disagreements, briefings and feedback, your position is legible. People do not have to interpret you, which removes a whole category of workplace friction.",
    whereItHelps:
      "Most valuable where ambiguity is expensive: handovers, escalations, giving difficult feedback, and any decision that will be reviewed later.",
    reflection:
      "When was the last time someone was genuinely surprised by something you thought you had made obvious?",
    weight: 1,
  },
  {
    key: "s-decisions-hold",
    kind: "strength",
    ids: [49, 40],
    when: (a) => a(49) && a(40),
    title: "Your decisions tend to hold up",
    interpretation:
      "You work a question through before deciding, and you look past the standard method for alternatives. Thoroughness paired with a search for options is what produces decisions that survive their first contact with reality.",
    alternative:
      "The same two answers would be given by someone who finds it hard to stop examining a problem. Thoroughness and avoidance can look identical from the inside.",
    implication:
      "You are a good person to hand an ambiguous or high-consequence problem to — provided the deadline leaves room for the way you work.",
    whereItHelps:
      "Strongest on problems with real downside and no obvious precedent: new processes, supplier choices, structural changes, anything that will be hard to reverse.",
    reflection:
      "On your last significant decision, what would have been lost if you had made it in half the time?",
    weight: 1,
  },
  {
    key: "s-closes-loop",
    kind: "strength",
    ids: [54, 61],
    when: (a) => a(54) && a(61),
    title: "You close the loop",
    interpretation:
      "Both statements about follow-up drew an Agree. You treat an obligation as finished when the other person says so, not when the work leaves your desk. That is the ordinary mechanism by which people come to be seen as reliable.",
    alternative:
      "Checking back can also be a way of seeking reassurance. The answers alone cannot tell the two apart — the difference is whether you are confirming the outcome or your standing.",
    implication:
      "Commitments you take on are unlikely to go quietly missing, which makes you a safe pair of hands for work that crosses team boundaries.",
    whereItHelps:
      "Particularly valuable on cross-functional work and client-facing commitments, where nobody owns the gap between 'done' and 'accepted'.",
    reflection:
      "Who currently has to chase you, and who never does?",
    weight: 2,
  },
  {
    key: "s-builds-room",
    kind: "strength",
    ids: [56, 47],
    when: (a) => a(56) && a(47),
    title: "You build the room before you use it",
    interpretation:
      "A warm opening that you consider necessary groundwork, plus genuine ease with people you have not met. You are establishing the conditions for a conversation before you start making demands of it.",
    alternative:
      "Warmth at the start is also a technique, and a well-practised one is hard to distinguish from the real thing — including for the person using it.",
    implication:
      "You are likely to get further with a reluctant stakeholder than someone who opens with the agenda, because the relationship is in place before the ask arrives.",
    whereItHelps:
      "Most useful in first meetings, negotiations, and any room where you have no formal authority and have to work through goodwill instead.",
    reflection:
      "Do you open warmly with the people you find difficult, or only with the ones you like?",
    weight: 2,
  },
  {
    key: "s-movable",
    kind: "strength",
    ids: [53, 52],
    when: (a) => a(53) && a(52),
    title: "A better argument can move you",
    interpretation:
      "You have often changed your view after hearing someone out, and you think experience should be regularly checked against new information. Whatever force you bring to a position, your answers say it is held provisionally.",
    alternative:
      "Changing your mind often can also mean positions were not firmly held to begin with. The answers record the movement, not what preceded it.",
    implication:
      "People will keep bringing you information, including information you will not like — which is the single most useful thing a team can do for someone making decisions.",
    whereItHelps:
      "Pays off most in fast-changing situations and in teams where juniors need to feel it is worth speaking up.",
    reflection:
      "What is a view you have changed in the last year, and who changed it?",
    weight: 2,
  },
  {
    key: "s-composed",
    kind: "strength",
    ids: [48, 39],
    when: (a) => a(48) && a(39),
    title: "You hold your shape under pressure",
    interpretation:
      "You can look calm while genuinely angry, and you hardly ever blush. Under scrutiny, your face is not doing the negotiating for you.",
    alternative:
      "Composure of this kind is also a cost: feeling that does not show still has to go somewhere, and colleagues cannot respond to pressure they cannot see.",
    implication:
      "You are usable in confrontations, escalations and difficult client conversations where a visible reaction would make the situation worse.",
    whereItHelps:
      "Valuable in escalations, hostile meetings, and moments where a team is watching you to decide how worried to be.",
    reflection:
      "Who in your working life can tell when you are angry, and how do they know?",
    weight: 3,
  },
  {
    key: "s-patient-explainer",
    kind: "strength",
    ids: [59, 46],
    when: (a) => a(59) && a(46),
    title: "You give people room to catch up",
    interpretation:
      "You will go through something again when it has not landed, and you are comfortable letting a silence sit. Both are conditions under which other people think out loud rather than nod along.",
    alternative:
      "Repeating yourself readily can also mean the first explanation is not doing enough work. The answers do not distinguish patience from imprecision.",
    implication:
      "People who are not following you are more likely to say so, which is where the expensive misunderstandings get caught.",
    whereItHelps:
      "Strongest in onboarding, coaching, and any technical explanation given to a non-technical audience.",
    reflection:
      "When you explain something twice, do you change the explanation or just repeat it?",
    weight: 3,
  },
  {
    key: "s-steps-in",
    kind: "strength",
    ids: [63, 2],
    when: (a) => a(63) && a(2),
    title: "You move first when a room stalls",
    interpretation:
      "Tension obliges you to do something, and you take hold of meetings from the opening minutes. In situations where everyone is waiting for someone else to act, you are the one who acts.",
    alternative:
      "Moving first can also crowd out the person who would have moved second. The answers show the intervention, not whether it was needed.",
    implication:
      "Stalled discussions, unspoken conflicts and leaderless meetings tend to resolve faster when you are in them.",
    whereItHelps:
      "Most valuable in cross-team meetings without a clear chair, and in the early stages of a conflict, before positions harden.",
    reflection:
      "In the last tense meeting you stepped into, would anyone else have stepped in if you had waited two more minutes?",
    weight: 3,
  },
  {
    key: "s-keeps-current",
    kind: "strength",
    ids: [36, 52],
    when: (a) => a(36) && a(52),
    title: "You keep your own expertise honest",
    interpretation:
      "You maintain your knowledge deliberately through courses and seminars, and you hold that experience should be tested against new facts. Expertise is treated as something that depreciates.",
    alternative:
      "Attending is not the same as absorbing; the statement asks about the habit, not what came of it.",
    implication:
      "You are less likely than most to be running on a model of your field that stopped being accurate some years ago.",
    whereItHelps:
      "Matters most in fast-moving specialisms and in any role where your judgement is trusted because of your experience.",
    reflection:
      "What did you change about how you work as a result of the last course you attended?",
    weight: 4,
  },
  {
    key: "s-tests-what-told",
    kind: "strength",
    ids: [8, 40],
    when: (a) => a(8) && a(40),
    title: "You test what you are handed",
    interpretation:
      "Sharp questions and an investigative habit, combined with a search for alternatives to the standard method. Proposals that reach you are examined rather than processed.",
    alternative:
      "A challenging style can also read as scepticism about the person rather than the proposal, particularly to someone more junior.",
    implication:
      "Weak assumptions are more likely to be caught before they become commitments — provided people still bring you their early thinking.",
    whereItHelps:
      "Most useful in review, assurance and planning work, and wherever an unexamined assumption would be expensive later.",
    reflection:
      "Does anyone bring you a half-formed idea, or do they wait until it is defensible?",
    weight: 4,
  },

  {
    key: "s-measured",
    kind: "strength",
    ids: [1, 5, 4],
    when: (a) => !a(1) && !a(5) && !a(4),
    title: "You do not put pressure on a conversation",
    interpretation:
      "You decline all three statements about forceful conversation: not combative, not aggressive, and not short of patience when objections arrive. Whatever carries your argument, it is not the heat of the delivery.",
    alternative:
      "A measured manner can also mean a position that is never pressed hard enough to be tested — the answers show the absence of force, not the presence of conviction.",
    implication:
      "People are unlikely to feel steamrollered by you, which means objections get raised to you that would not be raised elsewhere.",
    whereItHelps:
      "Most valuable in facilitation, in sensitive negotiations, and with people who shut down under pressure.",
    reflection:
      "When you have been genuinely certain and the room disagreed, how hard did you press?",
    weight: 4,
  },
  {
    key: "s-unflappable",
    kind: "strength",
    ids: [66, 70],
    when: (a) => !a(66) && !a(70),
    title: "Disruption does not unsettle you",
    interpretation:
      "Neither uncertainty statement drew an Agree: unexpected events do not leave you uneasy, and you can take an important decision at short notice. On your own account, a changed plan is something you absorb rather than something you brace for.",
    alternative:
      "Comfort with short-notice decisions is not the same as accuracy in them. These answers describe how it feels, not how it turns out.",
    implication:
      "You are usable in incidents, escalations and anything where the plan has just stopped applying — situations where most people need recovery time you do not.",
    whereItHelps:
      "Strongest in incident response, in turnarounds, and in the first hours after something has gone wrong.",
    reflection:
      "Of your last three snap decisions, how many would you make the same way again?",
    weight: 4,
  },
  /* --------------------------------------------------------- blind spots */
  {
    key: "b-no-upkeep",
    kind: "blindspot",
    ids: [36, 52],
    when: (a) => !a(36) && !a(52),
    title: "Nothing is refreshing your expertise",
    interpretation:
      "You do not keep your knowledge current through courses, conferences or seminars, and you do not hold that experience needs regular checking against new facts. Both of the questionnaire's routes to updating what you know are declined.",
    alternative:
      "Plenty of people learn constantly on the job and would decline both statements honestly. The questionnaire only asks about the formal routes.",
    implication:
      "Expertise that is not deliberately refreshed tends to stay accurate for years and then be wrong all at once, usually without warning.",
    reflection:
      "What do you believe about your field that you last checked more than three years ago?",
    weight: 4,
  },
  {
    key: "b-little-self-description",
    kind: "blindspot",
    ids: [22, 38, 49, 54, 56, 63],
    when: (a) => !a(22) && !a(38) && !a(49) && !a(54) && !a(56) && !a(63),
    title: "Your answers describe very little that you do",
    interpretation:
      "Across six statements covering candour, factual manner, deliberation, follow-up, warm openings and stepping into tension, none drew an Agree. This is a profile defined almost entirely by what it is not.",
    alternative:
      "A uniformly cautious answering style produces the same pattern as a genuinely low-key one. The questionnaire cannot tell them apart.",
    implication:
      "Little here can be built on, and the report that follows is correspondingly thin. A conversation with someone who works alongside you would add more than another questionnaire.",
    reflection:
      "Which of those six statements came closest to being an Agree, and what stopped it?",
    weight: 5,
  },
  {
    key: "b-candour-no-brake",
    kind: "blindspot",
    ids: [22, 73],
    when: (a) => a(22) && !a(73),
    title: "Candour with no brake on it",
    interpretation:
      "You like telling people the truth to their face, and you never catch yourself mid-conversation thinking you are saying too much. Nothing in your answers reports an internal check on the delivery.",
    alternative:
      "It may equally be that you are well calibrated and have no need of the check. Not catching yourself is consistent both with good judgement and with not looking.",
    implication:
      "The people who experience your candour as too much are unlikely to tell you so, which means the feedback that would correct it is exactly the feedback you will not get.",
    reflection:
      "Ask one person who has worked with you for over a year: when have I said something that landed harder than I meant it to?",
    weight: 1,
  },
  {
    key: "b-objections-as-delay",
    kind: "blindspot",
    ids: [4, 9],
    when: (a) => a(4) && a(9),
    title: "Objections treated as delay",
    interpretation:
      "Your patience runs short when objections arrive, especially emotional ones, and you dislike hesitating. Together these make resistance feel like an obstacle to get past rather than information to take in.",
    alternative:
      "Impatience with emotional objections can also come from taking the problem seriously — wanting to fix the thing rather than discuss the feeling about it.",
    implication:
      "Objections that get shut down early tend to come back later as quiet non-compliance, which is slower and harder to address than the original argument.",
    reflection:
      "When someone pushes back emotionally, what are they usually right about?",
    weight: 1,
  },
  {
    key: "b-thorough-not-clear",
    kind: "blindspot",
    ids: [32, 55],
    when: (a) => a(32) && a(55),
    title: "Thoroughness bought at the cost of the point",
    interpretation:
      "You present at length to cover every possibility, and you recognise that you can be vague and slow to reach the point. On your own evidence the completeness is competing with the clarity.",
    alternative:
      "You may be judging yourself harshly on item 55; people who worry about being vague are often clearer than they think.",
    implication:
      "An audience that cannot find your conclusion will supply its own, and it will usually be more cautious than the one you intended.",
    reflection:
      "If you had sixty seconds instead of twenty minutes for your last presentation, what would you have said?",
    weight: 1,
  },
  {
    key: "b-never-asks",
    kind: "blindspot",
    ids: [33],
    when: (a) => a(33),
    title: "A case that never asks for a decision",
    interpretation:
      "You would rather let a thorough proposal speak for itself than ask for the order or the commitment. The persuading gets done and the converting does not.",
    alternative:
      "Not asking can be a deliberate courtesy — leaving someone room to decide rather than pressing them — rather than reluctance.",
    implication:
      "Good proposals of yours are likely to stall at the point of decision, and the stall will look like a problem with the proposal rather than with the close.",
    reflection:
      "What is currently sitting unanswered because nobody has been asked to answer it?",
    weight: 1,
  },
  {
    key: "b-planning-becomes-work",
    kind: "blindspot",
    ids: [31, 70],
    when: (a) => a(31) && a(70),
    title: "Planning that becomes the work",
    interpretation:
      "You plan all your activities and spend too long doing it, and you find decisions at short notice very hard. The planning is partly serving to postpone the decision.",
    alternative:
      "In a role where errors are costly, extensive planning is simply correct, and difficulty with snap decisions is a reasonable response to real consequences.",
    implication:
      "Under time pressure you are likely to be squeezed twice — once by the compressed deadline and once by a preparation habit that does not compress.",
    reflection:
      "What is the smallest amount of planning that would have been enough last time?",
    weight: 1,
  },
  {
    key: "b-short-notice",
    kind: "blindspot",
    ids: [66, 70],
    when: (a) => a(66) && a(70),
    title: "Short notice is a pressure point",
    interpretation:
      "Unexpected events leave you uneasy and important decisions at short notice are hard. Both of your answers about uncertainty point the same way.",
    alternative:
      "Discomfort is not the same as poor performance. Nothing in these answers says the decisions you make under pressure are worse — only that making them costs you more.",
    implication:
      "In a fast-moving situation others may read your deliberation as reluctance, and start routing urgent decisions around you.",
    reflection:
      "What would have to be prepared in advance for a surprise to feel manageable?",
    weight: 2,
  },
  {
    key: "b-discouragement-unseen",
    kind: "blindspot",
    ids: [57, 41],
    when: (a) => a(57) && a(41),
    title: "Discouragement that nobody sees",
    interpretation:
      "You sometimes want out of a situation that has left you discouraged, and you never let sadness show in public. The wish to withdraw is real and invisible at the same time.",
    alternative:
      "Keeping it private may be a deliberate professional choice rather than a cost — many people would rather manage it themselves than make it the team's problem.",
    implication:
      "Support tends to arrive only after a withdrawal becomes visible, by which point it is usually a decision rather than a difficulty.",
    reflection:
      "Who would you tell if a piece of work had stopped being worth doing?",
    weight: 2,
  },
  {
    key: "b-agreement-double-duty",
    kind: "blindspot",
    ids: [30, 7],
    when: (a) => a(30) && a(7),
    title: "Agreement doing double duty",
    interpretation:
      "You find it important that others agree with you, and important that they speak well of you. When both matter, agreement starts to serve as evidence of standing as well as evidence of being right.",
    alternative:
      "Caring about both is ordinary and often constructive — it is what makes someone attend to how an argument lands rather than only whether it is correct.",
    implication:
      "The risk is a room that agrees with you quickly and does not mean it, which is the most expensive kind of consensus.",
    reflection:
      "When did someone last tell you that you were wrong, and what happened next?",
    weight: 2,
  },
  {
    key: "b-candour-stops-upward",
    kind: "blindspot",
    ids: [71, 22],
    when: (a) => a(71) && a(22),
    title: "Candour that stops at your manager's door",
    interpretation:
      "You do what your manager asks even when you disagree, and you like telling people the truth to their face. Your directness, on these two answers, has a direction: it travels sideways and down more easily than up.",
    alternative:
      "Complying with a decision you argued against is not the same as staying silent; the statement does not ask whether you registered the disagreement first.",
    implication:
      "Decisions above you lose the one input most likely to improve them, and colleagues who receive your candour may notice where it is not applied.",
    reflection:
      "What is the last thing you disagreed with upwards, and did you say it before you complied?",
    weight: 2,
  },
  {
    key: "b-pushback-asymmetry",
    kind: "blindspot",
    ids: [12, 1],
    when: (a) => a(12) && a(1),
    title: "You want pushback you do not always invite",
    interpretation:
      "Excessive submissiveness genuinely irritates you, and you describe your own approach as combative. You want people to hold their ground against an approach specifically designed to move them off it.",
    alternative:
      "A combative style can be exactly what draws good pushback out of the right people — some colleagues engage more, not less, when the argument is live.",
    implication:
      "You may end up surrounded by the two groups who cope with that style: people who will fight, and people who have stopped trying. The useful middle goes quiet.",
    reflection:
      "Which of your colleagues has stopped arguing with you, and when did that happen?",
    weight: 2,
  },
  {
    key: "b-view-does-not-move",
    kind: "blindspot",
    ids: [53, 30],
    when: (a) => !a(53) && a(30),
    title: "A view that does not move",
    interpretation:
      "You have not often changed your mind on hearing someone else out, and you find it important that others agree with you. The traffic in your conversations runs mostly one way.",
    alternative:
      "It is also possible your positions are simply well-founded, and have not needed revising as often as other people's.",
    implication:
      "Over time, people adjust what they bring you — not the conclusion they disagree with, but whether they raise it at all.",
    reflection:
      "What is the strongest argument against the position you hold most firmly at work?",
    weight: 1,
  },
  {
    key: "b-change-is-impossible",
    kind: "blindspot",
    ids: [29],
    when: (a) => a(29),
    title: "A belief that works against this plan",
    interpretation:
      "You hold that human behaviour cannot really be changed. That is an opinion about people in general rather than a description of you, but it bears directly on what follows in this report.",
    alternative:
      "The belief may be about others rather than yourself, and plenty of people who hold it still change their own habits deliberately.",
    implication:
      "A development plan held by someone who expects behaviour to be fixed tends to be abandoned early and read as confirmation of the original view.",
    reflection:
      "What is one thing about how you work that is different from five years ago?",
    weight: 3,
  },
  {
    key: "b-habit-gap",
    kind: "blindspot",
    ids: [67, 69],
    when: (a) => a(67) && a(69),
    title: "Knowing and doing are separate problems",
    interpretation:
      "You know you should eat and drink less than you do, and you find it hard to stop a habit or hold to a diet. You have reported both halves of the gap: the awareness is in place, the mechanism is not.",
    alternative:
      "These statements are about personal habits, not work. Someone can be weak on the first and disciplined on the second, and nothing here says otherwise.",
    implication:
      "Any behavioural plan — including this one — will need a structure outside your own intention, because intention is the part you have already reported as insufficient.",
    reflection:
      "What change have you successfully made and kept? What made that one different?",
    weight: 3,
  },
  {
    key: "b-retreat-into-task",
    kind: "blindspot",
    ids: [47, 35],
    when: (a) => !a(47) && a(35),
    title: "The task as a place to retreat to",
    interpretation:
      "Unfamiliar company leaves you bored, impatient or lonely, and at informal gatherings you find yourself talking business or reading. The work is available as an exit from the room.",
    alternative:
      "You may simply find the subject matter more interesting than the small talk, which is a preference rather than an avoidance.",
    implication:
      "The informal half of working life is where sponsorship, early warnings and opportunities get distributed, and it is the half these answers describe you leaving.",
    reflection:
      "Who did you last have a useful conversation with that was not about a specific piece of work?",
    weight: 2,
  },
  {
    key: "b-done-not-closed",
    kind: "blindspot",
    ids: [54, 61],
    when: (a) => !a(54) && !a(61),
    title: "Finished is not the same as closed",
    interpretation:
      "Neither follow-up statement drew an Agree. You complete what you take on, but you do not go back to confirm the other person is satisfied with it.",
    alternative:
      "In a role with clear handover points, checking back is redundant, and not doing it is efficiency rather than neglect.",
    implication:
      "Your reliability is likely to be systematically underestimated, because the people you deliver to never receive the signal that closes the matter.",
    reflection:
      "Of the last five things you finished, how many did you confirm as finished with the person who asked?",
    weight: 2,
  },
  {
    key: "b-filling-the-room",
    kind: "blindspot",
    ids: [46, 73],
    when: (a) => !a(46) && a(73),
    title: "Talking to fill the room",
    interpretation:
      "You are not at ease staying quiet while others speak, and you catch yourself thinking you are saying too much. These are the two ends of the same loop: discomfort with silence, then regret about the volume.",
    alternative:
      "Noticing it mid-conversation is itself a strength; most people who talk too much do not report catching themselves at it.",
    implication:
      "The quietest person in the meeting is often the one with the information you most need, and they are the first to be crowded out.",
    reflection:
      "In your next meeting, count how long you let a silence run before filling it.",
    weight: 3,
  },

  /* ------------------------------------------------------------ tensions */
  {
    key: "t-instinct-vs-analysis",
    kind: "tension",
    ids: [58, 49],
    when: (a) => a(58) && a(49),
    title: "Instinct and analysis both claimed",
    interpretation:
      "You hold that important decisions are made instinctively, and that you sort things out thoroughly before deciding. Both can be true in sequence — a gut call that analysis then tests — but they are different accounts of what is actually deciding.",
    alternative:
      "Many people deliberate thoroughly on work decisions and decide the big personal ones on instinct. Item 58 asks about life, not the office.",
    implication:
      "When the two disagree, there is no rule in your answers for which one wins. That is usually discovered under pressure, which is the worst time to find out.",
    reflection:
      "Think of a decision where the analysis pointed one way and your instinct the other. Which did you follow, and were you right?",
    weight: 1,
  },
  {
    key: "t-warm-vs-combative",
    kind: "tension",
    ids: [56, 1],
    when: (a) => a(56) && a(1),
    title: "A warm opening and a combative case",
    interpretation:
      "You open meetings warmly as necessary groundwork, and you describe your approach as combative and straightforward. Both styles are yours; they belong to different parts of the same meeting.",
    alternative:
      "This is a coherent and common pattern: establish goodwill, then use it to have a real argument. It only reads as inconsistent from outside.",
    implication:
      "Someone who meets you first in the second half will not believe the first half, and someone who meets you only in the first will be surprised later.",
    reflection:
      "Does the warm opening survive the moment the argument starts, or does it disappear?",
    weight: 1,
  },
  {
    key: "t-speed-vs-capacity",
    kind: "tension",
    ids: [9, 70],
    when: (a) => a(9) && a(70),
    title: "A preference for speed, a capacity for deliberation",
    interpretation:
      "You dislike hesitating, and you find an important decision at short notice very hard. The temperament wants to move; the process needs time.",
    alternative:
      "Disliking hesitation does not mean preferring haste — it can mean disliking the feeling of being stuck, which thorough preparation resolves rather than causes.",
    implication:
      "This gap is where rushed decisions get made to escape the discomfort of an open one. The decision is made quickly, but to end the waiting rather than because it is ready.",
    reflection:
      "When you last decided quickly, were you ready, or were you tired of not having decided?",
    weight: 1,
  },
  {
    key: "t-direct-vs-compliant",
    kind: "tension",
    ids: [22, 71],
    when: (a) => a(22) && a(71),
    title: "Direct with peers, compliant upward",
    interpretation:
      "You like telling people the truth to their face, and you do what your manager asks even when you disagree. Your candour is real and it is selective about its audience.",
    alternative:
      "Complying after arguing is a perfectly professional position — the statement does not ask whether the disagreement was voiced first.",
    implication:
      "Colleagues who see both will draw conclusions about where your frankness is safe to spend, and will calibrate their own accordingly.",
    reflection:
      "If your manager's decision were your peer's, would you have said the same thing to them?",
    weight: 2,
  },
  {
    key: "t-open-vs-contained",
    kind: "tension",
    ids: [45, 41],
    when: (a) => a(45) && a(41),
    title: "Openness believed in, not practised with feeling",
    interpretation:
      "You hold that complete openness and sincerity with people is genuinely possible, and you never let real sadness show in public. The principle and the practice point in different directions on at least one subject.",
    alternative:
      "Openness about facts, views and intentions is a different thing from displaying distress at work, and keeping the second private is a reasonable professional boundary.",
    implication:
      "People take their cue from what you do rather than what you believe, so the openness you are inviting may not be the openness you get.",
    reflection:
      "What is something true about your working life that you have not said to anyone there?",
    weight: 2,
  },
  {
    key: "t-leads-but-wont-close",
    kind: "tension",
    ids: [2, 33],
    when: (a) => a(2) && a(33),
    title: "You take the room and then leave it open",
    interpretation:
      "You steer a meeting from its opening minutes, and you would rather not ask for a decision or a commitment at the end. You take responsibility for the discussion but not for its conclusion.",
    alternative:
      "Chairing well and closing hard are genuinely different skills, and some roles reward the first while leaving the second to someone else.",
    implication:
      "Meetings you lead are likely to be well run and to end without a decision anyone can name afterwards.",
    reflection:
      "What was decided in the last meeting you ran, and who would be able to state it?",
    weight: 2,
  },
  {
    key: "t-restless-but-safe",
    kind: "tension",
    ids: [65, 62],
    when: (a) => a(65) && a(62),
    title: "Restless, and committed to the safe option",
    interpretation:
      "You envy people who give up a career to start again, and you would rather be on a payroll than run your own venture. The appetite and the choice are pulling in opposite directions.",
    alternative:
      "Envy is not intent. Admiring a path is entirely compatible with having chosen a different one for good reasons.",
    implication:
      "Unexamined, this usually surfaces as low-grade restlessness in a job that is objectively fine — the hardest kind to act on, because nothing is wrong.",
    reflection:
      "What specifically do you envy about it — the freedom, the risk, or the fresh start?",
    weight: 2,
  },
  {
    key: "t-challenges-wants-agreement",
    kind: "tension",
    ids: [8, 30],
    when: (a) => a(8) && a(30),
    title: "You challenge others and want to be agreed with",
    interpretation:
      "You like putting sharp questions and digging into what you are told, and you find it important that others come round to your view. You apply a standard of scrutiny that you also want to be exempt from.",
    alternative:
      "Wanting agreement can mean wanting to have persuaded people properly, rather than wanting to be spared the argument.",
    implication:
      "People learn quickly which way the questioning runs, and stop sending it back the other way.",
    reflection:
      "When did someone last put your own kind of sharp question to you, and how did you take it?",
    weight: 2,
  },
];

/* ------------------------------------------------- per-item strength bank */

// The finding rules above fire on COMBINATIONS, which is what makes them
// worth reading — but a respondent can endorse several genuinely useful
// behaviours without hitting any pair. This bank lets a single endorsed
// self-report item stand on its own as a strength, so the strengths section
// is never thin for someone whose answers simply do not pair up. Keys are
// statement ids; every one of these is a "self-report" item, so anything drawn
// from here is direct evidence.
const ITEM_STRENGTHS: Record<number, { title: string; text: string; where: string }> = {
  2: {
    title: "You give a meeting a direction",
    text: "You take hold of a meeting from its opening minutes rather than waiting to see where it goes.",
    where: "Useful wherever a discussion would otherwise wander: standing meetings, workshops, anything without a strong chair.",
  },
  8: {
    title: "You ask the sharp question",
    text: "You like challenging people and digging into what you are told rather than accepting it.",
    where: "Valuable in review and assurance work, and before any decision that rests on someone else's figures.",
  },
  22: {
    title: "You say the difficult thing",
    text: "You like telling people the truth to their face rather than letting it go unsaid.",
    where: "Matters most in feedback, in escalations, and in teams where bad news travels slowly.",
  },
  34: {
    title: "You make sure the point lands",
    text: "You will go back over the important points at the end of a conversation rather than assume they were heard.",
    where: "Pays off in handovers, briefings and any instruction that will be acted on without you there.",
  },
  36: {
    title: "You keep your knowledge current",
    text: "You maintain your expertise deliberately through courses, conferences and seminars.",
    where: "Compounds in fast-moving specialisms and in any role where people rely on your judgement.",
  },
  38: {
    title: "You argue from the facts",
    text: "You describe your manner in conversation as logical, factual, pragmatic and self-assured.",
    where: "Strongest where a decision has to be defensible later: budgets, risk, anything audited.",
  },
  40: {
    title: "You look past the obvious answer",
    text: "You search for alternatives beyond the standard method when you are working towards a solution.",
    where: "Most valuable when the usual approach has stopped working and nobody has said so yet.",
  },
  46: {
    title: "You can let a silence run",
    text: "You are comfortable staying quiet while others speak, rather than filling the gap.",
    where: "Useful in interviews, one-to-ones and any conversation where the other person needs room to arrive at something.",
  },
  47: {
    title: "You are easy with people you have not met",
    text: "Meeting people you do not know seldom leaves you bored, impatient or alone.",
    where: "An advantage in client work, in new teams, and anywhere a network has to be built from nothing.",
  },
  48: {
    title: "You keep your temper off your face",
    text: "You can appear calm while you are genuinely angry.",
    where: "Valuable in confrontations and escalations, where a visible reaction would make things worse.",
  },
  49: {
    title: "You think a decision through",
    text: "You work a question through thoroughly before deciding, because decisions carry consequences.",
    where: "Worth the time on anything hard to reverse: hires, suppliers, structures, commitments.",
  },
  53: {
    title: "You can be persuaded",
    text: "You have often changed your point of view after hearing someone else's.",
    where: "Keeps information flowing towards you, particularly from people junior to you.",
  },
  54: {
    title: "You confirm the job is done",
    text: "You take the time to make sure the other person is satisfied once you have fulfilled an obligation.",
    where: "Builds standing fastest on cross-team work, where nobody owns the gap between delivered and accepted.",
  },
  56: {
    title: "You set the tone before the agenda",
    text: "You open meetings warmly and treat that as the groundwork everything else rests on.",
    where: "Makes the difference in first meetings and in any room where you have no formal authority.",
  },
  59: {
    title: "You are patient with people catching up",
    text: "You will happily go through something again when your meaning has not landed.",
    where: "Valuable in onboarding, coaching and technical explanations to a non-technical audience.",
  },
  61: {
    title: "You check back",
    text: "After doing something for someone you make sure they are satisfied with it.",
    where: "Quietly compounds: it is most of what being thought of as reliable actually consists of.",
  },
  63: {
    title: "You act when the room goes tense",
    text: "When a situation turns tense you feel obliged to do something about it.",
    where: "Most useful early in a conflict, before positions harden and people commit to them publicly.",
  },
  64: {
    title: "You have a working way to recover",
    text: "You feel good for being physically active, which gives the demands of work somewhere to go.",
    where: "Protects judgement over a long stretch far more than most people credit.",
  },
  73: {
    title: "You notice your own airtime",
    text: "You catch yourself mid-conversation thinking you are talking too much — most people who do never notice.",
    where: "The raw material for better meetings, once the noticing turns into stopping.",
  },
};

/* ------------------------------------------------------ dimension reading */

// What each of the three dimensions actually covers IN THIS INSTRUMENT, named
// from the statements the scoring key assigns to it rather than from the
// general meaning of the label. The second entry in each pair is what the
// dimension does NOT cover, which matters because the labels invite
// assumptions the questionnaire does not support.
const DIMENSION_COVERS: Record<Cat, string[]> = {
  A: [
    "Forceful, straightforward persuasion",
    "Decisiveness and a dislike of hesitating",
    "Ease with new people and with silence",
    "Views on firmness, order and authority",
    "Pace, appetite for risk and self-regulation",
  ],
  B: [
    "Taking and holding the floor in conversation",
    "Thoroughness, repetition and re-explaining",
    "Keeping strong feeling off your face",
    "Wanting to be agreed with and spoken well of",
    "Independence of judgement",
  ],
  C: [
    "Opening warmly and following work through",
    "Challenging questions and investigative habits",
    "Planning, and the time it takes",
    "Interest in people beyond the task",
    "Views on standards, restraint and leadership",
  ],
};

const DIMENSION_WORKS: Record<Cat, { high: string; low: string }> = {
  A: {
    high: "Rooms that have stalled, decisions nobody wants to own, and situations where being unmistakable matters more than being liked.",
    low: "Work that rewards patience over push: facilitation, sensitive negotiations, and colleagues who close down when pressed.",
  },
  B: {
    high: "Anything that has to hold up to scrutiny later, and any conversation where being misread would be expensive.",
    low: "Fast-moving work where a decision made now beats a better one made next week, and teams that need to see what you think.",
  },
  C: {
    high: "First meetings, cross-team work, and any room where you have no authority and must work through goodwill instead.",
    low: "Deep individual work, and situations where the relationship is already secure and the task is what needs attention.",
  },
};

const DIMENSION_COSTS: Record<Cat, { high: string; low: string }> = {
  A: {
    high: "When force is applied to a problem that needed listening, or when people stop bringing you the objection that would have helped.",
    low: "When a decision drifts because nobody pressed for it, or when your position is never stated firmly enough to be weighed.",
  },
  B: {
    high: "When thoroughness becomes delay, or when composure is read as detachment by people who needed a reaction.",
    low: "When a decision is made before it was understood, or when what you feel arrives in the room ahead of what you think.",
  },
  C: {
    high: "When the relationship is protected at the cost of the hard message, or when warmth is spent evenly rather than where it counts.",
    low: "When good work goes unnoticed because nobody was told, or when a colleague needed a conversation and got an email.",
  },
};

function buildDimensionAnalysis(
  cat: Cat,
  items: Record<number, AnsweredItem>,
  trait: TraitProfile,
  domains: DomainReading[],
  strengths: Finding[],
  blindSpots: Finding[],
  tensions: Finding[]
): DimensionAnalysis {
  const ids = PART_II_MAP[cat];
  const own = ids.map((id) => items[id]).filter(Boolean);
  const endorsedItems = own.filter((i) => i.agreed);
  const declinedItems = own.filter((i) => !i.agreed);

  // How this dimension's own statements spread across the behavioural areas,
  // so the page can show where its weight actually sits.
  const areaMap = new Map<Domain, { endorsed: number; total: number }>();
  for (const it of own) {
    const d = it.domains[0];
    const cur = areaMap.get(d) ?? { endorsed: 0, total: 0 };
    cur.total += 1;
    if (it.agreed) cur.endorsed += 1;
    areaMap.set(d, cur);
  }
  const areas = [...areaMap.entries()]
    .map(([d, v]) => ({ title: DOMAIN_LABELS[d], ...v }))
    .sort((x, y) => y.total - x.total || y.endorsed - x.endorsed);

  // Reads: take the signals from the areas this dimension leans on most, so
  // the page says something specific rather than restating the total.
  const leadDomains = areas.slice(0, 4).map((x) => x.title);
  const reads = domains
    .filter((d) => leadDomains.includes(d.title))
    .flatMap((d) => d.signals)
    // Keep only the signals that actually cite one of this dimension's items.
    .filter((sig) => sig.ids.some((id) => items[id]?.cat === cat))
    .slice(0, 8);

  const mine = (f: Finding) => f.ids.some((id) => items[id]?.cat === cat);
  const high = trait.behaviouralShare >= 0.5;

  return {
    cat,
    name: trait.name,
    covers: DIMENSION_COVERS[cat],
    areas,
    reads,
    strengths: strengths.filter(mine).slice(0, 2),
    tradeoffs: [...blindSpots, ...tensions].filter(mine).slice(0, 2),
    worksWhen: high ? DIMENSION_WORKS[cat].high : DIMENSION_WORKS[cat].low,
    costsWhen: high ? DIMENSION_COSTS[cat].high : DIMENSION_COSTS[cat].low,
    endorsedItems,
    declinedItems,
  };
}

/* --------------------------------------------------------------- spectra */

// Eight behavioural continua, each defined by the statements that push toward
// one pole or the other. The position is the share of the respondent's own
// endorsements that fall on the right-hand side, so it is read entirely off
// their answers and owes nothing to the band tables. Both poles are workable
// ways to operate; the charts are deliberately drawn without a "good" end.
interface SpectrumDef {
  key: string;
  left: string;
  right: string;
  leftIds: number[];
  rightIds: number[];
  /** Captions for a position that is left / balanced / right. */
  leftText: string;
  midText: string;
  rightText: string;
}

const SPECTRA: SpectrumDef[] = [
  {
    key: "directness",
    left: "Plain-spoken",
    right: "Diplomatic",
    leftIds: [1, 3, 8, 22, 12],
    rightIds: [5, 51, 56, 59, 72],
    leftText: "You say the thing. People rarely have to interpret you.",
    midText: "You can be blunt or tactful; which one shows up is situational.",
    rightText: "You work around the edges of a point rather than straight at it.",
  },
  {
    key: "pace",
    left: "Decisive",
    right: "Deliberate",
    leftIds: [9, 58, 60],
    rightIds: [31, 49, 70],
    leftText: "You would rather move than wait. Speed is the default setting.",
    midText: "You move fast on some things and take your time on others.",
    rightText: "You work a question through first. Thoroughness beats speed.",
  },
  {
    key: "steering",
    left: "Takes the lead",
    right: "Works within",
    leftIds: [2, 3, 63],
    rightIds: [33, 46, 71],
    leftText: "You tend to set the direction of a room rather than join it.",
    midText: "You lead where it is needed and follow where it is not.",
    rightText: "You contribute inside a structure someone else has set.",
  },
  {
    key: "focus",
    left: "Task-first",
    right: "People-first",
    leftIds: [3, 35, 38],
    rightIds: [45, 54, 56, 61],
    leftText: "The work leads. Relationships follow from doing it well.",
    midText: "You give the task and the relationship roughly equal weight.",
    rightText: "The relationship comes first; it is what makes the work possible.",
  },
  {
    key: "expression",
    left: "Expressive",
    right: "Contained",
    leftIds: [37, 73, 50],
    rightIds: [39, 41, 48],
    leftText: "What you feel tends to be visible. There is little guesswork.",
    midText: "Some feeling shows and some does not, depending on what it is.",
    rightText: "Strong feeling stays off your face. Composure is the default.",
  },
  {
    key: "certainty",
    left: "Wants certainty",
    right: "Easy with ambiguity",
    leftIds: [31, 62, 66, 70],
    rightIds: [9, 40, 65],
    leftText: "You prefer the ground mapped before you walk on it.",
    midText: "You can work with an open situation, though you would rather not.",
    rightText: "An unsettled situation does not cost you much to work in.",
  },
  {
    key: "openness",
    left: "Open to influence",
    right: "Holds position",
    leftIds: [52, 53, 59],
    rightIds: [23, 29, 30],
    leftText: "A better argument moves you, and people know it.",
    midText: "You will move on some things and not on others.",
    rightText: "Your position tends to survive the conversation.",
  },
  {
    key: "sociability",
    left: "Outgoing",
    right: "Self-contained",
    leftIds: [2, 47, 56],
    rightIds: [35, 46, 57],
    leftText: "New rooms and new people are closer to a resource than a cost.",
    midText: "You engage readily enough, and you do not seek it out.",
    rightText: "You keep your own counsel and spend social energy carefully.",
  },
];

function buildSpectra(a: Ans): SpectrumReading[] {
  return SPECTRA.map((d) => {
    const l = d.leftIds.filter((id) => a(id)).length;
    const r = d.rightIds.filter((id) => a(id)).length;
    const n = l + r;
    // With nothing endorsed either way there is no signal; sit at the middle
    // and say so through the low evidence count rather than inventing a lean.
    const position = n === 0 ? 50 : Math.round((r / n) * 100);
    const caption = position <= 35 ? d.leftText : position >= 65 ? d.rightText : d.midText;
    return {
      key: d.key,
      left: d.left,
      right: d.right,
      position,
      evidenceCount: n,
      caption,
    };
  });
}

/* ------------------------------------------------------- values / outlook */

// Roughly a third of the 73 statements are opinions about society, authority,
// trust and belief rather than descriptions of conduct. They score toward the
// three traits exactly as the original key says, and they are reported here —
// but as outlook, grouped by subject, and never converted into a claim about
// how the respondent behaves. Every one of these ids appears in a theme, so no
// statement goes unread.
interface ValuesThemeDef {
  key: string;
  label: string;
  ids: number[];
  /** reading for high / mixed / low endorsement within the theme */
  high: string;
  mixed: string;
  low: string;
}

const VALUES_THEMES: ValuesThemeDef[] = [
  {
    key: "order",
    label: "Order, rules and authority",
    ids: [10, 14, 17, 19, 20, 24, 25, 27, 28],
    high: "You consistently favour firmer rules and firmer enforcement — in sentencing, in policing, in what may be broadcast, and in how children and households are run. In a working context this usually shows up as a preference for clear standards consistently applied, and as low tolerance for exceptions made quietly.",
    mixed: "Your views on rules and authority are selective rather than uniform: you want firmness in some areas and not in others. That is worth knowing about yourself, because it means your reaction to a lapse will depend on which kind of lapse it is.",
    low: "You decline most of the statements calling for firmer rules, stricter sentencing or more censorship. Your instinct runs towards latitude rather than control — which tends to make you easier to work for and slower to intervene when a standard slips.",
  },
  {
    key: "tradition",
    label: "Tradition, belief and restraint",
    ids: [6, 11, 15, 16, 72],
    high: "You hold to traditional positions on deference, observance, humility and the limits of personal choice. These are convictions rather than behaviours, but they shape what you are likely to find reasonable in someone else's conduct.",
    mixed: "On tradition and belief you are mixed — holding to some conventional positions and setting others aside. That combination is common in people who have thought about these questions rather than inherited answers to them.",
    low: "You decline most of the traditional positions this questionnaire offers on deference, observance and restraint. Your frame of reference is the particular case rather than the general rule.",
  },
  {
    key: "trust",
    label: "Trust in other people",
    ids: [18, 21, 42, 44, 45, 51],
    high: "Your answers extend trust readily: you take it that people can manage themselves, that full openness is achievable, and that errors are more often misunderstanding than carelessness. This is an outlook rather than a practice, but it is the outlook that makes delegation possible.",
    mixed: "Your answers about trusting others are balanced — trust extended in some respects and withheld in others. In practice this usually means trust that is given by default and reviewed on evidence.",
    low: "Your answers are guarded about other people: you do not assume they manage themselves, you doubt that complete openness is achievable, or you treat certain claims as unreliable by default. Caution of this kind protects against being taken in, and it makes delegation harder.",
  },
  {
    key: "independence",
    label: "Independence of judgement",
    ids: [13, 23, 26, 29, 52, 58],
    high: "You hold that people take too much of their opinion from others, that few dare say what they think, and that presence is standing in for substance. You see independent judgement as scarce, which usually means you prize it in yourself.",
    mixed: "Your views on independent judgement are mixed — sceptical about how people form opinions in some respects, untroubled in others.",
    low: "You decline most of the statements suggesting people think for themselves too little. You do not treat independent judgement as in short supply, which makes you less likely to discount a view simply because it is widely held.",
  },
  {
    key: "formative",
    label: "What shaped you",
    ids: [43, 68],
    high: "Both of the questionnaire's backward-looking statements drew an Agree: you were encouraged to find things out for yourself, and you minded not being taken seriously as a child. These are recollections rather than current behaviour and should carry the least weight of anything in this report — but they are the only context it has for where the rest came from.",
    mixed: "One of the two backward-looking statements drew an Agree. These are recollections rather than descriptions of how you work now, and carry the least weight of anything in this report.",
    low: "Neither of the questionnaire's backward-looking statements drew an Agree. Nothing here is being read into your upbringing — the rest of this report rests on how you describe yourself now.",
  },
];

function buildValues(a: Ans): ValuesTheme[] {
  return VALUES_THEMES.map((t) => {
    const endorsed = t.ids.filter((id) => a(id));
    const declined = t.ids.filter((id) => !a(id));
    const ratio = endorsed.length / t.ids.length;
    const reading = ratio >= 0.6 ? t.high : ratio >= 0.3 ? t.mixed : t.low;
    return {
      key: t.key,
      label: t.label,
      ids: t.ids,
      endorsed,
      declined,
      reading,
    };
  });
}

/* ----------------------------------------------------- priority templates */

interface PriorityRule {
  key: string;
  ids: number[];
  when: (a: Ans) => boolean;
  title: string;
  rationale: string;
  practices: string[];
  indicator: string;
  weight: number;
}

const PRIORITY_RULES: PriorityRule[] = [
  {
    key: "p-close-the-ask",
    ids: [33],
    when: (a) => a(33),
    title: "Ask for the decision",
    rationale:
      "You said you would rather let a thorough case speak for itself than ask for a commitment at the end. Of everything in your answers, this is the change with the shortest distance between effort and result.",
    practices: [
      "End every proposal with one sentence that names what you want and by when: \"I'd like a decision on this by Thursday.\"",
      "Write that sentence before you write the rest of the document, so the case is built towards it rather than stopping short of it.",
      "If a decision cannot be given, ask what would have to be true for it to be given, and agree a date to return.",
    ],
    indicator:
      "Count the proposals you make this month that end with an explicit ask. The target is all of them.",
    weight: 1,
  },
  {
    key: "p-invite-objection",
    ids: [4, 9, 30],
    when: (a) => a(4) || (a(9) && a(30)),
    title: "Make objections cheap to raise",
    rationale:
      "Your answers show impatience with objections, a dislike of hesitation, or a wish to be agreed with. Each of these quietly raises the price of disagreeing with you, and the people who pay it are the ones with the information you lack.",
    practices: [
      "Ask \"what's the strongest case against this?\" before you present a conclusion, not after.",
      "When an objection arrives, respond first with a question rather than an answer — one question, before you say anything about the merits.",
      "Pick the most senior person in the room and the most junior, and make sure you have heard from both before the meeting ends.",
    ],
    indicator:
      "In four weeks, can you name three specific objections raised to you and what you did with each? If not, they are not reaching you.",
    weight: 1,
  },
  {
    key: "p-calibrate-candour",
    ids: [22, 1, 73],
    when: (a) => a(22) && !a(73),
    title: "Calibrate the candour you already have",
    rationale:
      "You like saying the hard thing to someone's face, and you never catch yourself thinking you have said too much. The content is probably right; the question is what it costs to deliver it the way you do.",
    practices: [
      "Before a hard message, decide the one sentence that must land. Say that, then stop talking.",
      "Separate the observation from the judgement: say what happened before you say what it means.",
      "Ask the person afterwards how it landed. The answer to that question is the data you are currently missing.",
    ],
    indicator:
      "Someone tells you, unprompted, that a difficult conversation with you was useful. That is the signal that the delivery is working, not just the content.",
    weight: 1,
  },
  {
    key: "p-speak-upward",
    ids: [71, 22],
    when: (a) => a(71),
    title: "Spend your candour upward",
    rationale:
      "You comply with your manager even when you disagree. The disagreement is real — your other answers show you are not short of a view — but on this evidence it is not reaching the person who could act on it.",
    practices: [
      "Separate the two acts: register the disagreement once, clearly, then commit to the decision either way.",
      "Lead with the risk rather than the objection — \"here's what I think breaks\" rather than \"I don't agree\".",
      "Put it in writing after the conversation. One paragraph, no hedging, so the position exists on the record.",
    ],
    indicator:
      "By the end of the month, one decision above you has been made with an input from you that it would not otherwise have had.",
    weight: 2,
  },
  {
    key: "p-decide-sooner",
    ids: [70, 31, 66],
    when: (a) => a(70) || a(31),
    title: "Make a smaller decision faster",
    rationale:
      "You find decisions at short notice hard, or you plan beyond the point of usefulness. The aim is not to become hasty: it is to find the point at which more preparation stops improving the decision.",
    practices: [
      "Before you start, write down what you need to know in order to decide. Decide when you have it, not when you run out of questions.",
      "Set a timebox for low-reversibility decisions: an hour, a day, a week — chosen in advance and in proportion to the cost of being wrong.",
      "Keep a short log of quick decisions and revisit it after a month. Most people find far fewer went wrong than they expected.",
    ],
    indicator:
      "A decision log of ten quick calls with the outcome of each. Fewer than two bad ones means your preparation threshold is set too high.",
    weight: 2,
  },
  {
    key: "p-close-the-loop",
    ids: [54, 61],
    when: (a) => !a(54) && !a(61),
    title: "Confirm what you finish",
    rationale:
      "Neither follow-up statement drew an Agree. The work gets done; the confirmation that closes it in the other person's mind does not happen, and that confirmation is most of what reputation is made of.",
    practices: [
      "When you finish something for someone, send one line: what you did, and a question asking whether it does the job.",
      "Keep a list of open commitments to other people and clear it weekly.",
      "On anything that crossed a team boundary, check back once a week later rather than once at handover.",
    ],
    indicator:
      "Nobody chases you for an update this month — because the update arrived first.",
    weight: 2,
  },
  {
    key: "p-be-visible",
    ids: [2, 3, 33, 46],
    when: (a) => !a(2) && !a(3) && a(46),
    title: "Take a position earlier",
    rationale:
      "You neither steer a meeting from the start nor move to take a conversation over, and you are comfortable staying quiet. Your contribution is real; on these answers it tends to arrive after the shape of the discussion is already set.",
    practices: [
      "Say something in the first five minutes of a meeting, even if it is only framing the question.",
      "Write your view down before the meeting so the hard part is done before the room makes it harder.",
      "Where you disagree, say so once, plainly, early — when it is still cheap for everyone to change course.",
    ],
    indicator:
      "In four weeks, you have spoken in the opening five minutes of every meeting you attended.",
    weight: 2,
  },
  {
    key: "p-sharpen-the-point",
    ids: [32, 55],
    when: (a) => a(55) || a(32),
    title: "Lead with the conclusion",
    rationale:
      "You aim to cover every possibility when you present, or you recognise that you can be vague. Either way the point has to be found rather than received.",
    practices: [
      "Open with the conclusion and the ask in two sentences. Put the completeness in an appendix.",
      "Give yourself a sentence limit for the summary — three — and hold to it.",
      "Afterwards, ask one person to tell you what they took away. The gap between that and what you meant is the work.",
    ],
    indicator:
      "Someone repeats your conclusion back to you accurately without having read the detail.",
    weight: 3,
  },
  {
    key: "p-make-strain-visible",
    ids: [57, 41, 48],
    when: (a) => a(57) && (a(41) || a(48)),
    title: "Let someone see the strain",
    rationale:
      "You sometimes want out of a discouraging situation, and you keep strong feeling off your face. The composure is a genuine asset; the cost is that difficulty becomes visible only once it has become a decision.",
    practices: [
      "Pick one person — a manager, a peer, a mentor — and tell them one thing that is not going well this month.",
      "Separate the feeling from the decision: name the discouragement, then decide about the work as a different act, later.",
      "Notice the point at which you start thinking about leaving a situation. That point is the signal, not the leaving.",
    ],
    indicator:
      "One person could accurately describe what is currently hardest about your work.",
    weight: 3,
  },
  {
    key: "p-build-informal",
    ids: [35, 47],
    when: (a) => !a(47) || a(35),
    title: "Spend some time off-task with people",
    rationale:
      "You drift towards business talk at informal gatherings, or you find unfamiliar company tiring. The informal half of working life is where context, warnings and opportunities travel, and your answers describe you spending little time in it.",
    practices: [
      "Two conversations a week that are not about a deliverable. Fifteen minutes each is enough.",
      "Choose depth over breadth: three people you know well will serve you better than thirty you have met.",
      "Arrive five minutes early to meetings and use the gap rather than the inbox.",
    ],
    indicator:
      "Three people outside your immediate team whom you could call without an agenda.",
    weight: 3,
  },
  {
    key: "p-structure-the-change",
    ids: [67, 69, 29],
    when: (a) => (a(67) && a(69)) || a(29),
    title: "Put the change outside your own intention",
    rationale:
      "Your answers report either difficulty holding to a change of habit, or a belief that behaviour does not really change. Both point the same way: intention alone is not the mechanism to rely on here.",
    practices: [
      "Attach each new behaviour to something already in your week — a standing meeting, a Friday review — rather than to a resolution.",
      "Tell one other person what you are changing and ask them to ask you about it in a month.",
      "Track the behaviour, not the outcome. Whether you did it is a fact; whether it worked is an opinion.",
    ],
    indicator:
      "Four weeks on, the new behaviour has a place in your calendar and a person who asks about it.",
    weight: 4,
  },
  {
    key: "p-use-the-range",
    ids: [],
    when: () => true,
    title: "Use the range you already have deliberately",
    rationale:
      "Your three trait scores sit close together, which the instrument reads as a situational profile: you have access to direct, reflective and sociable behaviour rather than being anchored in one. The risk of range is drift — using whichever mode the room pulls out of you.",
    practices: [
      "Before a significant meeting, decide which mode the situation needs: drive it, think it through, or build the relationship.",
      "Name the mode afterwards and ask whether it was the right one. Two minutes of review, not a journal.",
      "Watch for the mode you default to when tired. That one is a habit rather than a choice.",
    ],
    indicator:
      "You can name, for three recent meetings, which approach you chose and why.",
    weight: 6,
  },
];

/* --------------------------------------------------------- scenario bank */

interface ScenarioRule {
  key: string;
  ids: number[];
  when: (a: Ans) => boolean;
  title: string;
  setup: string;
  likely: string;
  tryInstead: string;
  weight: number;
}

const SCENARIO_RULES: ScenarioRule[] = [
  {
    key: "sc-stalled-proposal",
    ids: [33, 32],
    when: (a) => a(33),
    title: "The proposal that goes quiet",
    setup:
      "You have spent two weeks on a recommendation. You present it well, the room nods, and three weeks later nothing has happened.",
    likely:
      "On your answers, you presented the case thoroughly and did not ask for a decision at the end. Everyone agreed it was good work; nobody was asked to own the next step.",
    tryInstead:
      "Close with a named person, a named action and a date. \"Priya, can you confirm by Friday whether we proceed?\" Say it, then let the silence sit until it is answered.",
    weight: 1,
  },
  {
    key: "sc-emotional-pushback",
    ids: [4, 22],
    when: (a) => a(4),
    title: "The colleague who gets upset",
    setup:
      "Mid-review, a colleague objects to your conclusion and it is clearly not a dispassionate objection. There is frustration behind it.",
    likely:
      "You said your patience is limited with objections, especially emotional ones. The likely move is to restate the logic more firmly, which treats the feeling as noise around the argument.",
    tryInstead:
      "Deal with the feeling first and briefly: \"You've clearly got a concern here I haven't understood — tell me that part.\" Then return to the substance. It costs ninety seconds and usually surfaces the actual objection.",
    weight: 1,
  },
  {
    key: "sc-urgent-decision",
    ids: [70, 66],
    when: (a) => a(70) || a(66),
    title: "The decision that cannot wait",
    setup:
      "A supplier pulls out on a Thursday afternoon. A decision is needed before Monday and the information is incomplete.",
    likely:
      "You said decisions at short notice are hard, or that unexpected events leave you uneasy. The likely move is to spend the time gathering more information and to decide late, under more pressure than necessary.",
    tryInstead:
      "Write down the two or three things that would actually change the decision. Chase only those. Decide on Friday with what you have and keep a note of what you would revisit — a decision you can revise beats one you make at midnight.",
    weight: 1,
  },
  {
    key: "sc-quiet-room",
    ids: [2, 46, 33],
    when: (a) => !a(2) && a(46),
    title: "The meeting that decides without you",
    setup:
      "A cross-team meeting on something you know more about than anyone there. The discussion moves fast and settles on an approach you have reservations about.",
    likely:
      "You said you do not steer a meeting from the start and are comfortable staying quiet. The likely outcome is that your reservation is raised afterwards, one-to-one, once the decision has momentum.",
    tryInstead:
      "Say the reservation in the first five minutes, in one sentence, without the supporting argument. The argument can follow if anyone asks; what matters is that the objection is on the table while it is still cheap.",
    weight: 1,
  },
  {
    key: "sc-direct-feedback",
    ids: [22, 1, 73],
    when: (a) => a(22) && !a(73),
    title: "The feedback that lands harder than you meant",
    setup:
      "You tell a team member plainly that their work is not good enough. You are right, and you say so clearly. Over the next fortnight they go quiet.",
    likely:
      "You said you like telling people the truth to their face and never catch yourself saying too much. The content was accurate; nothing in your answers reports a check on the delivery.",
    tryInstead:
      "Say the thing once, then ask what they make of it and genuinely wait. Separate what you observed from what you concluded. Follow up two days later — that second conversation does most of the repair work.",
    weight: 2,
  },
  {
    key: "sc-new-stakeholders",
    ids: [47, 35],
    when: (a) => !a(47),
    title: "The room full of people you do not know",
    setup:
      "An industry event, or a new client's offices. Twenty people, none of whom you have met, and an hour before the formal session starts.",
    likely:
      "You said unfamiliar company leaves you bored, impatient or lonely. The likely move is to find a seat, open the laptop and wait for the agenda to start.",
    tryInstead:
      "Set a target of two conversations, not twenty, and give yourself permission to leave after. Lead with a question about their work. Depth with two people is worth more than a lap of the room.",
    weight: 2,
  },
  {
    key: "sc-tense-meeting",
    ids: [63, 48],
    when: (a) => a(63) && a(48),
    title: "The meeting that turns",
    setup:
      "Two senior colleagues start disagreeing sharply in front of a junior team. The temperature in the room rises and nobody is addressing it.",
    likely:
      "You said you feel obliged to act when things turn tense, and that you can look calm while angry. You will step in, and you will do it without visible heat — which is usually the right combination.",
    tryInstead:
      "Keep doing it, with one addition: name what is happening before you redirect it. \"We're arguing about two different things here\" works better than moving straight to the next agenda item, which leaves the disagreement live and underground.",
    weight: 2,
  },
  {
    key: "sc-handover",
    ids: [54, 61],
    when: (a) => !a(54) && !a(61),
    title: "The work nobody knows you did",
    setup:
      "You complete a difficult piece of work for another team, on time and well. Two months later someone describes that team as under-supported.",
    likely:
      "Neither follow-up statement drew an Agree. The work was delivered and never confirmed as landed, so the only people who know it happened are you and your inbox.",
    tryInstead:
      "One line on delivery — what you did and whether it does the job — and one line a week later. It takes a minute and it is the difference between work being done and work being known about.",
    weight: 2,
  },
];

/* ----------------------------------------------------------------- engine */

function buildTraits(
  responses: Record<number, number>,
  items: Record<number, AnsweredItem>,
  percentages: Record<Cat, number>
): Record<Cat, TraitProfile> {
  const cats: Cat[] = ["A", "B", "C"];
  const draft = cats.map((cat) => {
    const ids = PART_II_MAP[cat];
    const its = ids.map((id) => items[id]).filter(Boolean);
    const endorsed = its.filter((i) => i.agreed);
    const declined = its.filter((i) => !i.agreed);
    const selfReports = its.filter((i) => i.kind === "self-report");
    const selfEndorsed = selfReports.filter((i) => i.agreed);
    const raw = ids.reduce((n, id) => n + (responses[id] === 1 ? 1 : 0), 0);
    const pct = percentages[cat] ?? 0;
    return {
      cat,
      name: CAT_NAMES[cat],
      raw,
      max: ids.length,
      pct,
      rank: 0,
      level: levelOf(pct),
      inNeutralZone: pct >= 60 && pct <= 70,
      share: ids.length ? raw / ids.length : 0,
      behaviouralShare: selfReports.length ? selfEndorsed.length / selfReports.length : 0,
      behaviouralCount: selfEndorsed.length,
      behaviouralTotal: selfReports.length,
      endorsed,
      declined,
    } as TraitProfile;
  });

  // Stable descending sort: ties keep A, B, C order, matching scoring.ts.
  const ordered = [...draft].sort((x, y) => y.pct - x.pct);
  ordered.forEach((t, i) => {
    t.rank = i + 1;
  });

  return { A: draft[0], B: draft[1], C: draft[2] };
}

function buildDomainReading(
  domain: Domain,
  a: Ans,
  items: Record<number, AnsweredItem>,
  seed: number
): DomainReading {
  const ids = idsInDomain(domain);
  const selfIds = ids.filter((id) => STATEMENT_EVIDENCE[id].kind === "self-report");
  const endorsedSelf = selfIds.filter((id) => a(id));
  const intensity = selfIds.length ? endorsedSelf.length / selfIds.length : 0;

  const fired = DOMAIN_RULES.filter((r) => r.domain === domain && r.when(a)).sort(
    (x, y) => x.weight - y.weight
  );

  const signals: DomainSignal[] = fired.slice(0, 6).map((r, i) => ({
    text: Array.isArray(r.text) ? pick(r.text, seed, i + 1) : r.text,
    ids: r.ids,
    confidence: confidenceOf(r.ids),
  }));

  // Guarantee material: if no rule fires, speak from the answers directly.
  if (signals.length === 0) {
    const sample = ids
      .map((id) => items[id])
      .filter((it) => it && it.kind === "self-report")
      .slice(0, 3);
    if (sample.length) {
      signals.push({
        text: `On this subject your answers say ${listify(
          sample.map((it) => `you ${it.clause}`)
        )}.`,
        ids: sample.map((it) => it.id),
        confidence: "direct",
      });
    }
  }

  const n = endorsedSelf.length;
  const total = selfIds.length;
  const ledeOptions =
    intensity >= 0.66
      ? [
          `You endorsed ${n} of the ${total} behavioural statements in this area — this is one of the more active parts of your profile.`,
          `Most of what this questionnaire asks about ${DOMAIN_LABELS[domain].toLowerCase()} drew an Agree from you: ${n} of ${total}.`,
        ]
      : intensity >= 0.34
        ? [
            `You endorsed ${n} of the ${total} behavioural statements here, so this reads as a mixed rather than a defining area.`,
            `Your answers in this area are split — ${n} of ${total} drew an Agree — which usually means the behaviour is situational rather than habitual.`,
          ]
        : [
            `Only ${n} of the ${total} behavioural statements in this area drew an Agree, so what follows is as much about what you do not do as what you do.`,
            `This is a quiet part of your profile: ${n} of ${total} behavioural statements endorsed.`,
          ];

  return {
    domain,
    title: DOMAIN_LABELS[domain],
    lede: pick(ledeOptions, seed, ids.length),
    signals,
    intensity,
  };
}

/** Evidence sentence built from the answers themselves — never hand-written. */
function evidenceSentence(ids: number[], items: Record<number, AnsweredItem>): string {
  const agreed = ids.filter((id) => items[id]?.agreed);
  const disagreed = ids.filter((id) => items[id] && !items[id].agreed);
  const parts: string[] = [];
  if (agreed.length) {
    parts.push(
      `You agreed that ${listify(agreed.map((id) => `"${quoteOf(id)}" (${id})`))}`
    );
  }
  if (disagreed.length) {
    parts.push(
      `${agreed.length ? "y" : "Y"}ou disagreed that ${listify(
        disagreed.map((id) => `"${quoteOf(id)}" (${id})`)
      )}`
    );
  }
  return `${parts.join("; ")}.`;
}

function buildFindings(
  a: Ans,
  items: Record<number, AnsweredItem>,
  kind: FindingKind
): Finding[] {
  const fromRules = FINDING_RULES.filter((r) => r.kind === kind && r.when(a))
    .sort((x, y) => x.weight - y.weight)
    .map((r) => ({
      key: r.key,
      kind: r.kind,
      title: r.title,
      evidence: evidenceSentence(r.ids, items),
      interpretation: r.interpretation,
      alternative: r.alternative,
      implication: r.implication,
      reflection: r.reflection,
      whereItHelps: r.whereItHelps,
      ids: r.ids,
      confidence: confidenceOf(r.ids),
    }));

  if (kind !== "strength" || fromRules.length >= 6) return fromRules;

  // Top up from the single-item bank so the strengths section is never thin
  // for someone whose endorsements simply do not pair into a combination rule.
  const alreadyCited = new Set(fromRules.flatMap((f) => f.ids));
  const singles: Finding[] = Object.entries(ITEM_STRENGTHS)
    .map(([k, v]) => ({ id: Number(k), ...v }))
    .filter((s) => a(s.id) && !alreadyCited.has(s.id))
    .map((s) => ({
      key: `s-item-${s.id}`,
      kind: "strength" as FindingKind,
      title: s.title,
      evidence: evidenceSentence([s.id], items),
      interpretation: s.text,
      alternative:
        "This rests on a single statement about yourself, so it is a narrower observation than the findings above — one answer, not a pattern across several.",
      implication:
        "Treat it as something to confirm against how colleagues actually experience you rather than as a settled conclusion.",
      reflection: `Where did this show up most clearly in the last month — and where did it not?`,
      whereItHelps: s.where,
      ids: [s.id],
      confidence: "direct" as Confidence,
    }));

  return [...fromRules, ...singles].slice(0, Math.max(6, fromRules.length));
}

/**
 * Blind-spot rules that did NOT fire. Reported as checks that came back
 * clear, with the actual answers that ruled each one out, so a respondent
 * with few blind spots gets a true result rather than an invented concern.
 */
function buildClearedRisks(
  a: Ans,
  items: Record<number, AnsweredItem>
): ClearedRisk[] {
  return FINDING_RULES.filter((r) => r.kind === "blindspot" && !r.when(a))
    .sort((x, y) => x.weight - y.weight)
    .map((r) => ({
      title: r.title,
      ids: r.ids,
      evidence: evidenceSentence(r.ids, items),
    }));
}

/**
 * Behaviours in the single-item strength bank that this respondent declined.
 * Not a deficiency — the questionnaire asks about a narrow set of habits —
 * but it is the honest material for a strengths page that would otherwise be
 * short, and it points at where there is room to grow.
 */
function buildUntappedStrengths(a: Ans): UntappedStrength[] {
  return Object.entries(ITEM_STRENGTHS)
    .map(([k, v]) => ({ id: Number(k), ...v }))
    .filter((x) => !a(x.id))
    .sort((x, y) => x.id - y.id)
    .map((x) => ({ id: x.id, title: x.title, text: x.text }));
}

function buildPriorities(a: Ans, items: Record<number, AnsweredItem>, adaptive: boolean): Priority[] {
  const fired = PRIORITY_RULES.filter((r) => {
    if (r.key === "p-use-the-range") return adaptive;
    return r.when(a);
  }).sort((x, y) => x.weight - y.weight);

  const chosen = fired.slice(0, 3);

  // Never return an empty plan: if nothing fired, the range priority always can.
  if (chosen.length === 0) {
    const fallback = PRIORITY_RULES.find((r) => r.key === "p-use-the-range")!;
    chosen.push(fallback);
  }

  return chosen.map((r) => ({
    key: r.key,
    title: r.title,
    rationale: r.rationale,
    practices: r.practices,
    indicator: r.indicator,
    ids: r.ids,
    confidence: r.ids.length ? confidenceOf(r.ids) : "interpretive",
  }));
}

function buildRoadmap(priorities: Priority[]): RoadmapWeek[] {
  const p1 = priorities[0];
  const p2 = priorities[1] ?? priorities[0];
  const p3 = priorities[2] ?? priorities[0];

  return [
    {
      week: 1,
      focus: "Observe before you change anything",
      actions: [
        `Keep a one-line note after each significant conversation: what you wanted from it, and what you actually did.`,
        `Watch specifically for "${p1.title.toLowerCase()}" — count the occasions, do not correct them yet.`,
        "Ask one trusted colleague the reflection question from the page before this one, and write down the answer verbatim.",
      ],
      indicator:
        "By Friday you have between five and ten entries and can name the situation where the pattern shows up most.",
    },
    {
      week: 2,
      focus: p1.title,
      actions: [
        p1.practices[0],
        p1.practices[1] ?? p1.practices[0],
        "Review the week's notes on Friday: where did the new behaviour happen, and what made it possible?",
      ],
      indicator: p1.indicator,
    },
    {
      week: 3,
      focus: p2.title,
      actions: [
        p2.practices[0],
        p2.practices[p2.practices.length - 1],
        `Keep week 2's change running. If it has lapsed, the problem is the trigger, not the intention — attach it to a fixed point in your week.`,
      ],
      indicator: p2.indicator,
    },
    {
      week: 4,
      focus: `${p3.title}, and making it stick`,
      actions: [
        p3.practices[0],
        "Go back to the colleague you asked in week 1 and ask whether they have noticed any difference. Their answer matters more than yours.",
        "Pick the one change of the three that produced the clearest result and decide where it lives permanently — a recurring calendar entry, a meeting template, a standing question.",
      ],
      indicator:
        "One of the three changes is now happening without you deciding to do it, and one other person has noticed.",
    },
  ];
}

function buildScenarios(a: Ans, seed: number): Scenario[] {
  const fired = SCENARIO_RULES.filter((r) => r.when(a)).sort((x, y) => x.weight - y.weight);
  const chosen = fired.slice(0, 3);
  if (chosen.length < 3) {
    const filler = SCENARIO_RULES.filter((r) => !chosen.includes(r));
    while (chosen.length < 3 && filler.length) {
      chosen.push(filler[(seed + chosen.length) % filler.length]);
      filler.splice(filler.indexOf(chosen[chosen.length - 1]), 1);
    }
  }
  return chosen.map((r) => ({
    title: r.title,
    setup: r.setup,
    likely: r.likely,
    tryInstead: r.tryInstead,
    ids: r.ids,
  }));
}

/**
 * The characteristics that most distinguish this respondent from the rest of
 * their own profile: self-report items answered AGAINST the prevailing
 * direction of the trait they belong to. This is what makes two people with
 * the same three percentages read differently.
 */
function buildDistinctive(
  items: Record<number, AnsweredItem>,
  traits: Record<Cat, TraitProfile>
): DistinctiveTrait[] {
  const scored = Object.values(items)
    .filter((it) => it.kind === "self-report")
    .map((it) => {
      const trait = traits[it.cat];
      const expected = trait.behaviouralShare;
      const actual = it.agreed ? 1 : 0;
      return { it, distance: Math.abs(actual - expected) };
    })
    .sort((x, y) => y.distance - x.distance || x.it.id - y.it.id);

  // Take the most distinctive endorsements AND the most distinctive declines,
  // so the list reads as a characterisation rather than a run of negatives.
  const out: DistinctiveTrait[] = [];
  const seenFacets = new Set<string>();
  const CAP = 6;
  const take = (wantAgreed: boolean, limit: number) => {
    let n = 0;
    for (const { it } of scored) {
      if (n >= limit || out.length >= CAP) break;
      if (it.agreed !== wantAgreed) continue;
      if (seenFacets.has(it.facet)) continue;
      seenFacets.add(it.facet);
      out.push({
        id: it.id,
        text: it.text,
        agreed: it.agreed,
        claim: `You ${it.clause}.`,
        cat: it.cat,
      });
      n++;
    }
  };
  take(true, 3);
  take(false, 3);
  // If one side had nothing to give, fill from whatever is left.
  if (out.length < 6) {
    for (const { it } of scored) {
      if (out.length >= 6) break;
      if (seenFacets.has(it.facet)) continue;
      seenFacets.add(it.facet);
      out.push({ id: it.id, text: it.text, agreed: it.agreed, claim: `You ${it.clause}.`, cat: it.cat });
    }
  }
  return out.sort((x, y) => Number(y.agreed) - Number(x.agreed) || x.id - y.id);
}

function buildSummary(
  a: Ans,
  items: Record<number, AnsweredItem>,
  traits: Record<Cat, TraitProfile>,
  ranked: TraitProfile[],
  shape: PersonalityAnalysis["shape"],
  strengths: Finding[],
  blindSpots: Finding[],
  tensions: Finding[],
  priorities: Priority[],
  domains: DomainReading[],
  dq: DataQuality,
  seed: number
): ExecutiveSummary {
  const top = ranked[0];
  const mid = ranked[1];
  const low = ranked[2];

  const headlineOptions =
    shape === "even"
      ? [
          "A profile that changes with the situation rather than settling into one mode",
          "Three tendencies held in rough balance, and used situationally",
        ]
      : shape === "two-way"
        ? [
            `${top.name} and ${mid.name} tendencies working together, with ${low.name} well behind`,
            `A profile led by ${top.name}, with ${mid.name} close enough to matter`,
          ]
        : [
            `A profile led clearly by your ${top.name} tendencies`,
            `${top.name} behaviour sets the tone, and the other two follow it`,
          ];

  const topDomain = [...domains].sort((x, y) => y.intensity - x.intensity)[0];
  const quietDomain = [...domains].sort((x, y) => x.intensity - y.intensity)[0];

  const overview = [
    shape === "even"
      ? `Across 73 statements your three tendencies came out ${spreadPhrase(
          top.pct - low.pct
        )}, which this instrument reads as a situational profile: you have working access to direct, reflective and sociable behaviour rather than being anchored in one of them.`
      : `Across 73 statements your ${top.name} tendencies came out ahead, and the pattern of individual answers behind that score is more informative than the score itself.`,
    `Your answers are most active around ${topDomain.title.toLowerCase()} and quietest around ${quietDomain.title.toLowerCase()}.`,
    strengths[0]
      ? `The most consistent thing your answers describe is this: ${strengths[0].title.toLowerCase()}.`
      : "",
    dq.caution ? dq.caution : "",
  ]
    .filter(Boolean)
    .join(" ");

  const interaction =
    shape === "even"
      ? `${top.name}, ${mid.name} and ${low.name} are not competing in your profile so much as taking turns. The practical question is not which one you are, but which one you reach for when you are tired or under pressure — that is the one operating as a default rather than a choice.`
      : shape === "two-way"
        ? `Your ${top.name} and ${mid.name} tendencies reinforce each other: ${
            top.behaviouralShare > mid.behaviouralShare
              ? `the ${top.name} answers set the direction and the ${mid.name} answers supply the method.`
              : `the ${mid.name} answers do the groundwork and the ${top.name} answers decide what to do with it.`
          } Your ${low.name} answers are sparse enough that behaviour in that register is likely to feel deliberate rather than natural.`
        : `Your ${top.name} answers dominate, with ${mid.name} some way behind and ${low.name} further still. A profile this concentrated is efficient in situations that suit it and costly in those that do not, because there is less to fall back on.`;

  const strengthBlocks = strengths.slice(0, 3).map((s) => ({
    title: s.title,
    text: s.interpretation.split(". ")[0] + ".",
    ids: s.ids,
  }));

  const tradeoffSource = [...blindSpots, ...tensions].slice(0, 2);
  const tradeoffs = tradeoffSource.map((b) => ({
    title: b.title,
    text: b.implication,
    ids: b.ids,
  }));

  const interpersonalDomain =
    domains.find((d) => d.domain === "interpersonal") ?? domains[0];
  const commDomain = domains.find((d) => d.domain === "communication") ?? domains[0];
  const interpersonal = [
    commDomain.signals[0]?.text ?? "",
    interpersonalDomain.signals[0]?.text ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const priority = priorities[0]
    ? `${priorities[0].title}. ${priorities[0].rationale}`
    : "";

  return {
    headline: pick(headlineOptions, seed, 3),
    overview,
    interaction,
    distinctive: buildDistinctive(items, traits),
    strengths: strengthBlocks,
    tradeoffs,
    interpersonal,
    priority,
  };
}

/* --------------------------------------------------------------- main API */

export function buildPersonalityAnalysis(
  answers: unknown,
  percentagesIn?: Partial<Record<Cat, number>>
): PersonalityAnalysis {
  const responses = normaliseResponses(answers);
  const answeredCount = Object.keys(responses).length;

  const items: Record<number, AnsweredItem> = {};
  for (const id of ALL_STATEMENT_IDS) {
    const ev = STATEMENT_EVIDENCE[id];
    const answered = responses[id] !== undefined;
    const agreed = responses[id] === 1;
    items[id] = {
      id,
      text: STATEMENT_TEXT[id] || "",
      agreed,
      answered,
      cat: ev.cat,
      facet: ev.facet,
      kind: ev.kind,
      domains: ev.domains,
      clause: agreed ? ev.agree : ev.disagree,
    };
  }
  const orderedItems = ALL_STATEMENT_IDS.map((id) => items[id]);
  const a: Ans = (id) => responses[id] === 1;
  const seed = seedFrom(responses);

  const percentages: Record<Cat, number> = {
    A: percentagesIn?.A ?? 0,
    B: percentagesIn?.B ?? 0,
    C: percentagesIn?.C ?? 0,
  };

  const traits = buildTraits(responses, items, percentages);
  const ranked = (["A", "B", "C"] as Cat[])
    .map((c) => traits[c])
    .sort((x, y) => y.pct - x.pct);
  const top = ranked[0];
  const bottom = ranked[2];
  const spread = top.pct - bottom.pct;

  const shape: PersonalityAnalysis["shape"] =
    spread < 20 ? "even" : ranked[0].pct - ranked[1].pct < 12 ? "two-way" : "single-peak";

  const totalAgreed = ALL_STATEMENT_IDS.reduce((n, id) => n + (responses[id] === 1 ? 1 : 0), 0);
  const agreeRate = answeredCount ? totalAgreed / answeredCount : 0;
  const uniform = agreeRate >= 0.88 || agreeRate <= 0.12;

  const dq: DataQuality = {
    totalAgreed,
    agreeRate,
    uniform,
    adaptive: spread < 20,
    answered: answeredCount,
    caution: uniform
      ? `One thing to note before reading on: you agreed with ${totalAgreed} of the ${answeredCount} statements you answered. When answers run this uniformly in one direction, the differences between the three tendencies carry less information than usual, and the specific observations below are a safer guide than the overall pattern.`
      : answeredCount < 73
        ? `${73 - answeredCount} of the 73 statements were not answered, and nothing in this report is drawn from them.`
        : null,
  };

  const DOMAIN_ORDER: Domain[] = [
    "communication",
    "decision",
    "assertiveness",
    "interpersonal",
    "social",
    "selfregard",
    "planning",
    "composure",
    "drive",
  ];
  const domains = DOMAIN_ORDER.map((d) => buildDomainReading(d, a, items, seed));
  const values = buildValues(a);
  const spectra = buildSpectra(a);

  const strengths = buildFindings(a, items, "strength");
  const blindSpots = buildFindings(a, items, "blindspot");
  const tensions = buildFindings(a, items, "tension");
  const clearedRisks = buildClearedRisks(a, items);
  const untappedStrengths = buildUntappedStrengths(a);
  const dimensions = {
    A: buildDimensionAnalysis("A", items, traits.A, domains, strengths, blindSpots, tensions),
    B: buildDimensionAnalysis("B", items, traits.B, domains, strengths, blindSpots, tensions),
    C: buildDimensionAnalysis("C", items, traits.C, domains, strengths, blindSpots, tensions),
  } as Record<Cat, DimensionAnalysis>;
  const priorities = buildPriorities(a, items, dq.adaptive);
  const roadmap = buildRoadmap(priorities);
  const scenarios = buildScenarios(a, seed);

  const summary = buildSummary(
    a,
    items,
    traits,
    ranked,
    shape,
    strengths,
    blindSpots,
    tensions,
    priorities,
    domains,
    dq,
    seed
  );

  const reflections = [
    ...blindSpots.slice(0, 3).map((b) => b.reflection),
    ...tensions.slice(0, 2).map((t) => t.reflection),
    ...strengths.slice(0, 2).map((s) => s.reflection),
  ].slice(0, 6);

  const citedIds = Array.from(
    new Set<number>([
      ...domains.flatMap((d) => d.signals.flatMap((s) => s.ids)),
      ...values.flatMap((v) => v.ids),
      ...strengths.flatMap((f) => f.ids),
      ...blindSpots.flatMap((f) => f.ids),
      ...tensions.flatMap((f) => f.ids),
      ...priorities.flatMap((p) => p.ids),
      ...scenarios.flatMap((s) => s.ids),
      ...summary.distinctive.map((d) => d.id),
    ])
  ).sort((x, y) => x - y);

  const shapeText =
    shape === "even"
      ? `Situational — the three tendencies came out ${spreadPhrase(spread)}.`
      : shape === "two-way"
        ? `Two-handed — ${ranked[0].name} and ${ranked[1].name} lead together, ${Math.round(
            spread
          )} points clear of ${bottom.name}.`
        : `Single-peaked — ${top.name} leads by ${Math.round(spread)} points over ${bottom.name}.`;

  return {
    items,
    orderedItems,
    traits,
    ranked,
    top,
    bottom,
    spread,
    shape,
    shapeText,
    dataQuality: dq,
    summary,
    domains,
    dimensions,
    spectra,
    values,
    strengths,
    blindSpots,
    clearedRisks,
    untappedStrengths,
    tensions,
    priorities,
    roadmap,
    scenarios,
    reflections,
    citedIds,
  };
}

export { LEVEL_PHRASE, A_ };
