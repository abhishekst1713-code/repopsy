// Evidence-based analysis for the Exercise on Decision Making.
//
// Everything in this module is derived from what the participant actually did:
// the pages they reached, the actions they selected, the reasoning they typed,
// the branches they abandoned, the ending they accepted, and the reflections
// they recorded. There are no scores, percentages, norms or rankings, and no
// claims about personality, motive or ability.
//
// Where the recorded path does not support a conclusion, the analysis says so
// rather than inventing one.

import { DECISION_PAGES } from "./pages";
import { PAGE_META, pageLabel, pageSituation } from "./pageMeta";
import {
  CHOICE_EVIDENCE,
  YN_EVIDENCE,
  THEME_META,
  THEME_ORDER,
  TAG_FAMILY,
  FAMILY_META,
  choiceEvidenceKey,
  type ApproachFamily,
  type ApproachTag,
  type ThemeKey,
  type ThemeSignal,
} from "./evidenceMap";
import type {
  DecisionAnswers,
  DecisionEnding,
  DecisionLearning,
  DecisionStep,
} from "./engine";

/* ────────────────────────────────────────────────────────────────────────────
   Types
   ──────────────────────────────────────────────────────────────────────────── */

export type Tone = "good" | "warn" | "severe" | "mixed" | "neutral";

export interface FlowNode {
  /** Position in the recorded sequence. */
  index: number;
  /** Index of the originating step in DecisionAnswers.steps; -1 for the synthetic ending node. */
  stepIndex: number;
  page: number;
  label: string;
  situation: string;
  kind: DecisionStep["kind"];
  letter?: string;
  answer?: "yes" | "no";
  /** Short label of the action selected here, where one applies. */
  actionLabel?: string;
  reason?: string;
  /** This page was left by going back, so the branch below it was abandoned. */
  abandoned: boolean;
  /** This page was re-entered after a return. */
  reEntry: boolean;
  /** Page the participant returned to from here. */
  returnedTo?: number;
  /** Page this step led to. */
  next?: number;
  /** A decision with material consequences for the rest of the path. */
  pivotal: boolean;
  isEnding: boolean;
  tone: Tone;
}

export interface EvidenceItem {
  stepIndex: number;
  page: number;
  pageLabel: string;
  situation: string;
  letter?: string;
  answer?: "yes" | "no";
  actionLabel: string;
  observation: string;
  implication: string;
  alternative?: string;
  tags: ApproachTag[];
  signals: ThemeSignal[];
  reason?: string;
  /** True for a recorded yes/no judgement rather than an action choice. */
  isJudgement: boolean;
  pivotal: boolean;
}

export interface ThemeFinding {
  key: ThemeKey;
  title: string;
  lens: string;
  status:
    | "Consistently evidenced"
    | "Evidenced"
    | "Mixed evidence"
    | "Development area"
    | "Not evidenced in this path";
  statusTone: Tone;
  /** One-sentence reading of this theme for this participant. */
  summary: string;
  strengthNotes: { page: number; note: string }[];
  gapNotes: { page: number; note: string }[];
  mixedNotes: { page: number; note: string }[];
  /** Count of decisions in the path that spoke to this theme at all. */
  observations: number;
}

export interface Finding {
  title: string;
  body: string;
  /** Pages in the path that support this finding. */
  pages: number[];
  /** Verbatim fragment of the participant's own reasoning, where one supports it. */
  quote?: { page: number; text: string };
}

export interface Priority {
  title: string;
  rationale: string;
  actions: string[];
  /** Theme or outcome the priority answers to. */
  source: string;
}

export interface RoadmapWeek {
  week: string;
  focus: string;
  actions: string[];
  indicators: string[];
}

export interface OutcomeProfile {
  page: number;
  answer: "yes" | "no" | null;
  title: string;
  tone: Tone;
  /** What the exercise says happened. */
  statement: string;
  /** What reaching this ending, by this route, indicates. */
  reading: string;
}

export interface ReasoningProfile {
  recorded: number;
  expected: number;
  averageWords: number;
  depth: "developed" | "mixed" | "brief" | "none";
  depthNote: string;
  /** Keyword families detected across the written reasons, most frequent first. */
  emphases: { key: string; label: string; count: number; pages: number[] }[];
  quotes: { page: number; actionLabel: string; text: string }[];
  /** Reasons that state a rationale ("because", "so that", "in order to"…). */
  explicitRationale: number;
}

export interface PeopleFinding {
  key: string;
  title: string;
  /** Evidence-based commentary, or an explicit statement of insufficiency. */
  body: string;
  pages: number[];
  evidenced: boolean;
}

export interface RouteNotTaken {
  page: number;
  pageLabel: string;
  chosen: string;
  alternatives: {
    letter: string;
    label: string;
    goesTo: number;
    goesToLabel: string;
  }[];
}

export interface TurningPoint {
  page: number;
  pageLabel: string;
  actionLabel: string;
  consequence: string;
}

export interface ReflectionLink {
  source: "action" | "page22" | "lp" | "kd" | "sd";
  sourceLabel: string;
  text: string;
  /** How the participant's own note sits against the recorded path. */
  connection: string;
  /** "corroborated" where the path shows the same thing; "extends" where it goes beyond it. */
  relation: "corroborated" | "extends" | "counterpoint";
  pages: number[];
}

export interface DecisionAnalysis {
  journey: {
    nodes: FlowNode[];
    pagesVisited: number[];
    uniquePages: number;
    decisionCount: number;
    backCount: number;
    judgementCount: number;
    abandonedBranches: number;
  };
  outcome: OutcomeProfile;
  profile: {
    primary: ApproachFamily;
    secondary: ApproachFamily | null;
    isMixed: boolean;
    mix: { family: ApproachFamily; title: string; count: number }[];
    headline: string;
    subline: string;
    interpretation: string[];
    tendencies: { label: string; detail: string }[];
    managerialSummary: string;
  };
  themes: ThemeFinding[];
  strengths: Finding[];
  reflections: Finding[];
  priorities: Priority[];
  roadmap: RoadmapWeek[];
  evidence: EvidenceItem[];
  patterns: { title: string; body: string; pages: number[] }[];
  turningPoints: TurningPoint[];
  routesNotTaken: RouteNotTaken[];
  reasoning: ReasoningProfile;
  people: PeopleFinding[];
  peopleSynthesis: string;
  reflectionLinks: ReflectionLink[];
  reflectionSynthesis: string;
  coverage: {
    sufficient: boolean;
    notes: string[];
  };
  approachNarrative: {
    problems: string;
    interpreting: string;
    tendencyTable: {
      label: string;
      observed: "Evidenced" | "Partly evidenced" | "Not evidenced";
      note: string;
      pages: number[];
    }[];
  };
}

/* ────────────────────────────────────────────────────────────────────────────
   Small helpers
   ──────────────────────────────────────────────────────────────────────────── */

function unique<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

function words(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function sentenceList(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Theme titles are written with an ampersand; prose wants the word. */
function themeName(title: string): string {
  return title.toLowerCase().replace(/ & /g, " and ");
}

/** Evidence labels open with a past-tense verb ("Asked colleagues…"). */
function asClause(label: string): string {
  return `${label.charAt(0).toLowerCase()}${label.slice(1)}`;
}

function pageList(pages: number[]): string {
  const uniq = unique(pages).sort((a, b) => a - b);
  if (uniq.length === 0) return "";
  if (uniq.length === 1) return `Page ${uniq[0]}`;
  return `Pages ${sentenceList(uniq.map(String))}`;
}

/**
 * Collapses the artefacts that template interpolation leaves behind when a
 * conditional clause resolves to an empty string: doubled spaces, a space
 * before punctuation, and repeated sentence terminators.
 */
function tidy(text: string): string {
  return text
    .replace(/[ \t]+/g, " ")
    .replace(/ +([.,;:!?])/g, "$1")
    .replace(/([.,;:])\1+/g, "$1")
    .replace(/\.\s*\./g, ".")
    .replace(/,\s*\./g, ".")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .trim();
}

/** Keys holding text the participant typed; these are never rewritten. */
const VERBATIM_KEYS = new Set(["reason", "text"]);

function deepTidy<T>(value: T, key?: string): T {
  if (typeof value === "string") {
    return (key && VERBATIM_KEYS.has(key) ? value : tidy(value)) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((v) => deepTidy(v, key)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    Object.entries(value as Record<string, unknown>).forEach(([k, v]) => {
      out[k] = deepTidy(v, k);
    });
    return out as unknown as T;
  }
  return value;
}

function trimQuote(text: string, max = 190): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 60 ? lastSpace : max)}…`;
}

/* ────────────────────────────────────────────────────────────────────────────
   Written-reasoning keyword families
   ──────────────────────────────────────────────────────────────────────────── */

const REASON_FAMILIES: {
  key: string;
  label: string;
  theme: ThemeKey;
  patterns: RegExp;
}[] = [
  {
    key: "cause",
    label: "understanding the cause",
    theme: "analysis",
    patterns:
      /\b(understand|understood|find out|reason|reasons|why|cause|causes|root|behind|underlying|problem|diagnos|clarif|investigat)/i,
  },
  {
    key: "people",
    label: "the employee's situation",
    theme: "balance",
    patterns:
      /\b(help|helping|support|motivat|care|empath|wellbeing|well-being|personal|trust|relationship|morale|respect|dignity|human)/i,
  },
  {
    key: "discipline",
    label: "discipline and standards",
    theme: "performance",
    patterns:
      /\b(disciplin|rule|rules|policy|punctual|late|lateness|warn|strict|toleran|tolerat|firm|dock|deduct|penal|example|authority|standard)/i,
  },
  {
    key: "development",
    label: "performance and development",
    theme: "performance",
    patterns:
      /\b(performance|develop|potential|growth|promot|career|train|assign|goal|target|skill|progress|opportunit)/i,
  },
  {
    key: "team",
    label: "the team and the organisation",
    theme: "balance",
    patterns:
      /\b(team|others|colleague|peers|department|company|organi|business|productiv|deadline|fair|fairness|precedent|everyone)/i,
  },
  {
    key: "risk",
    label: "risk and consequence",
    theme: "risk",
    patterns:
      /\b(risk|lose|losing|loss|attrition|resign|quit|leave|escalat|consequence|impact|damage|backfire|worse)/i,
  },
  {
    key: "communication",
    label: "talking it through",
    theme: "consultation",
    patterns:
      /\b(talk|talking|discuss|conversation|communicat|meeting|feedback|explain|listen|ask|asking|one-on-one|1:1)/i,
  },
  {
    key: "evidence",
    label: "facts and evidence",
    theme: "analysis",
    patterns:
      /\b(evidence|fact|facts|data|record|records|verify|confirm|check|observ|proof|assum)/i,
  },
  {
    key: "followup",
    label: "following it up",
    theme: "followThrough",
    patterns:
      /\b(follow|follow-up|followup|review|monitor|track|next step|deadline|date|again|revisit|check in|check-in)/i,
  },
];

const RATIONALE_MARKERS =
  /\b(because|since|so that|in order to|as it|this way|therefore|so i|so he|that way|otherwise|rather than)\b/i;

/* ────────────────────────────────────────────────────────────────────────────
   Journey construction
   ──────────────────────────────────────────────────────────────────────────── */

function isBackStep(s: DecisionStep): boolean {
  return (
    s.kind === "back" ||
    (s.page === 15 && s.kind === "yn" && s.answer === "yes")
  );
}

const PIVOTAL_TAGS: ApproachTag[] = [
  "escalate",
  "joint_plan",
  "displace",
  "sanction",
  "develop",
];

function buildJourney(
  answers: DecisionAnswers,
  ending: DecisionEnding
): { nodes: FlowNode[]; backCount: number; abandonedBranches: number } {
  const steps = answers.steps || [];
  const nodes: FlowNode[] = [];
  let backCount = 0;
  let abandonedBranches = 0;
  let pendingReEntry = false;

  steps.forEach((s, stepIndex) => {
    if (isBackStep(s)) {
      backCount += 1;
      // The page we are leaving, and the branch taken from it, are abandoned.
      const last = nodes[nodes.length - 1];
      if (last) {
        last.abandoned = true;
        last.returnedTo = s.goto;
        abandonedBranches += 1;
      }
      pendingReEntry = true;
      return;
    }

    const cfg = DECISION_PAGES[s.page];
    const evKey =
      s.kind === "choice" ? choiceEvidenceKey(s.page, s.letter, s.goto) : null;
    const ynKey = s.kind === "yn" && s.answer ? `${s.page}${s.answer}` : null;
    const actionLabel =
      (evKey ? CHOICE_EVIDENCE[evKey].label : undefined) ||
      (ynKey && YN_EVIDENCE[ynKey] ? YN_EVIDENCE[ynKey].label : undefined);

    const tags = evKey ? CHOICE_EVIDENCE[evKey].tags : [];
    const role = PAGE_META[s.page]?.role;

    nodes.push({
      index: nodes.length,
      stepIndex,
      page: s.page,
      label: pageLabel(s.page),
      situation: pageSituation(s.page),
      kind: s.kind,
      letter: s.letter && s.letter !== "→" ? s.letter : undefined,
      answer: s.answer,
      actionLabel,
      reason: s.reason,
      abandoned: false,
      reEntry: pendingReEntry,
      next: s.goto,
      pivotal:
        tags.some((t) => PIVOTAL_TAGS.includes(t)) ||
        role === "escalation" ||
        s.kind === "yn",
      isEnding: false,
      tone:
        role === "outcome"
          ? s.page === 13
            ? "good"
            : "warn"
          : role === "escalation" || role === "consequence"
            ? "warn"
            : cfg?.type === "reflection"
              ? "mixed"
              : "neutral",
    });
    pendingReEntry = false;
  });

  // Ending node — the page the participant stopped on.
  const lastNode = nodes[nodes.length - 1];
  if (!lastNode || lastNode.page !== ending.page) {
    nodes.push({
      index: nodes.length,
      stepIndex: -1,
      page: ending.page,
      label: pageLabel(ending.page),
      situation: pageSituation(ending.page),
      kind: "finish",
      answer: ending.answer || undefined,
      abandoned: false,
      reEntry: pendingReEntry,
      pivotal: true,
      isEnding: true,
      tone: ending.page === 13 ? "good" : ending.page === 22 ? "mixed" : "warn",
    });
  } else {
    lastNode.isEnding = true;
    lastNode.pivotal = true;
  }

  return { nodes, backCount, abandonedBranches };
}

/* ────────────────────────────────────────────────────────────────────────────
   Evidence collection
   ──────────────────────────────────────────────────────────────────────────── */

function collectEvidence(answers: DecisionAnswers): EvidenceItem[] {
  const steps = answers.steps || [];
  const items: EvidenceItem[] = [];

  steps.forEach((s, idx) => {
    if (isBackStep(s)) return;

    if (s.kind === "choice") {
      const key = choiceEvidenceKey(s.page, s.letter, s.goto);
      if (!key) return;
      const ev = CHOICE_EVIDENCE[key];
      items.push({
        stepIndex: idx,
        page: s.page,
        pageLabel: pageLabel(s.page),
        situation: pageSituation(s.page),
        letter: s.letter && s.letter !== "→" ? s.letter : undefined,
        actionLabel: ev.label,
        observation: ev.observation,
        implication: ev.implication,
        alternative: ev.alternative,
        tags: ev.tags,
        signals: ev.signals,
        reason: s.reason?.trim() || undefined,
        isJudgement: false,
        pivotal: ev.tags.some((t) => PIVOTAL_TAGS.includes(t)),
      });
      return;
    }

    if (s.kind === "yn" && s.answer) {
      const ev = YN_EVIDENCE[`${s.page}${s.answer}`];
      if (!ev) return;
      items.push({
        stepIndex: idx,
        page: s.page,
        pageLabel: pageLabel(s.page),
        situation: pageSituation(s.page),
        answer: s.answer,
        actionLabel: ev.label,
        observation: ev.observation,
        implication: ev.implication,
        tags: [],
        signals: ev.signals,
        isJudgement: true,
        pivotal: true,
      });
    }
  });

  return items;
}

/* ────────────────────────────────────────────────────────────────────────────
   Approach profile
   ──────────────────────────────────────────────────────────────────────────── */

const FAMILY_ORDER: ApproachFamily[] = [
  "developmental",
  "inquiring",
  "directive",
  "indirect",
  "passive",
];

function buildFamilyMix(evidence: EvidenceItem[]) {
  const counts = new Map<ApproachFamily, number>();
  FAMILY_ORDER.forEach((f) => counts.set(f, 0));
  evidence.forEach((item) => {
    item.tags.forEach((tag) => {
      const fam = TAG_FAMILY[tag];
      counts.set(fam, (counts.get(fam) || 0) + 1);
    });
  });

  const mix = FAMILY_ORDER.map((family) => ({
    family,
    title: FAMILY_META[family].title,
    count: counts.get(family) || 0,
  }))
    .filter((m) => m.count > 0)
    .sort((a, b) => b.count - a.count);

  return mix;
}

const HEADLINES: Record<ApproachFamily, string> = {
  developmental:
    "A development-led approach to what first appeared as a discipline problem",
  inquiring:
    "An enquiry-led approach that tested explanations before responding to them",
  directive:
    "A standards-first approach that led with expectations and consequences",
  indirect:
    "An information-first approach conducted largely around the employee",
  passive:
    "A patient approach that allowed time and the benefit of the doubt",
};

const OUTCOME_PROFILES: Record<
  number,
  (answer: "yes" | "no" | null) => OutcomeProfile
> = {
  13: () => ({
    page: 13,
    answer: null,
    title: "A joint development plan, and the situation resolved",
    tone: "good",
    statement:
      "You and Prakash developed a work plan together. He was enthusiastic about the additional challenge, apologised for the lateness, and committed to Monday punctuality. The exercise notes that follow-up on his progress is still required.",
    reading:
      "This is the constructive ending in the exercise, and it is reached only by treating the conduct as a signal about motivation and career rather than as a breach to be punished. It is worth noting what the ending does not settle: the plan exists, the follow-through does not yet.",
  }),
  15: (answer) => ({
    page: 15,
    answer,
    title: "He resigned for a Manager role with a competitor",
    tone: "warn",
    statement:
      "Prakash resigned the following week. He was not bitter, but said that in your company one does not know where one is going, whereas with the competitor he could see a clear career path.",
    reading:
      answer === "no"
        ? "You judged that nothing could have been done and that the loss was not serious. His stated reason — the absence of a visible path — points back at the decisions taken rather than at him, and that is the part of the ending left unexamined."
        : "You judged the departure preventable and the loss serious, which is the reading his stated reason supports. The route to this page runs through decisions that deferred or declined to open the career question.",
  }),
  9: (answer) => ({
    page: 9,
    answer,
    title: "Morale declined, two people resigned, and your management was reviewed",
    tone: "warn",
    statement:
      "Two of your people resigned separately, citing low morale and the loss of any sense of being part of a team doing worthwhile work. Your Manager was critical of your team's discipline and motivation and imposed tough goals and daily progress reporting.",
    reading:
      answer === "yes"
        ? "You judged the criticism unjust and the outcome outside your control. The exercise only arrives at this page after a run of decisions not to intervene, which is the part of the chain this answer does not account for."
        : "You accepted that there was something here to learn about managing people, which is the answer the exercise treats as the opening to learning.",
  }),
  18: (answer) => ({
    page: 18,
    answer,
    title: "An angry resignation and a public complaint about your management",
    tone: "severe",
    statement:
      "Prakash resigned in anger, walked out, and wrote an open letter setting out his reasons for the lateness, claiming you had been totally unreasonable and acted like a dictator. Your handling of personnel then came under examination by your own Manager.",
    reading:
      answer === "yes"
        ? "You judged that you had acted correctly and would do the same again. Consistency has value; an outcome of this severity is also evidence about the approach, and that evidence is set aside by the answer given."
        : "You accepted that a different approach was needed, which is what the exercise is designed to surface at this page.",
  }),
  22: (answer) => ({
    page: 22,
    answer,
    title: "He transferred to Marketing, and the Monday lateness went with him",
    tone: "mixed",
    statement:
      "Prakash obtained his transfer to the Marketing Division. A few months later his new Manager complained to you that he was coming to work late on Mondays.",
    reading:
      answer === "yes"
        ? "You judged that the situation had been improved. He is in work he wanted, which is a real gain. The lateness reported in the new department is evidence that the pattern was relocated rather than resolved."
        : "The ending shows the pattern following him into the new department, which is the exercise's demonstration that a transfer does not resolve an unexamined problem.",
  }),
};

function buildOutcome(ending: DecisionEnding): OutcomeProfile {
  const builder = OUTCOME_PROFILES[ending.page];
  if (builder) return builder(ending.answer);
  const cfg = DECISION_PAGES[ending.page];
  return {
    page: ending.page,
    answer: ending.answer,
    title: `The exercise closed at Page ${ending.page}`,
    tone: "neutral",
    statement: cfg && "intro" in cfg ? String(cfg.intro).split("\n\n")[0] : "",
    reading:
      "This ending is recorded as the close of the exercise. The analysis that follows rests on the decisions taken on the way to it.",
  };
}

/* ────────────────────────────────────────────────────────────────────────────
   Themes
   ──────────────────────────────────────────────────────────────────────────── */

function buildThemes(evidence: EvidenceItem[]): ThemeFinding[] {
  return THEME_ORDER.map((key) => {
    const meta = THEME_META[key];
    const strengthNotes: { page: number; note: string }[] = [];
    const gapNotes: { page: number; note: string }[] = [];
    const mixedNotes: { page: number; note: string }[] = [];

    evidence.forEach((item) => {
      item.signals
        .filter((sig) => sig.theme === key)
        .forEach((sig) => {
          const row = { page: item.page, note: sig.note };
          if (sig.direction === "strength") strengthNotes.push(row);
          else if (sig.direction === "gap") gapNotes.push(row);
          else mixedNotes.push(row);
        });
    });

    const observations =
      strengthNotes.length + gapNotes.length + mixedNotes.length;

    let status: ThemeFinding["status"];
    let statusTone: Tone;

    if (observations === 0) {
      status = "Not evidenced in this path";
      statusTone = "neutral";
    } else if (strengthNotes.length >= 2 && gapNotes.length === 0) {
      status = "Consistently evidenced";
      statusTone = "good";
    } else if (strengthNotes.length > gapNotes.length) {
      status = "Evidenced";
      statusTone = "good";
    } else if (gapNotes.length > strengthNotes.length) {
      status = "Development area";
      statusTone = "warn";
    } else {
      status = "Mixed evidence";
      statusTone = "mixed";
    }

    let summary: string;
    if (observations === 0) {
      summary = `The path you took did not require a decision that would show this. The assessment does not provide enough information to comment on it.`;
    } else if (status === "Consistently evidenced") {
      summary = `Evidenced at ${pageList(strengthNotes.map((n) => n.page))}, and not contradicted anywhere else on your path: ${strengthNotes[0].note.charAt(0).toLowerCase()}${strengthNotes[0].note.slice(1, -1)}.`;
    } else if (status === "Evidenced") {
      summary = `Mostly present in the path: ${strengthNotes[0].note.charAt(0).toLowerCase()}${strengthNotes[0].note.slice(1, -1)} (${pageList(strengthNotes.map((n) => n.page))}).${gapNotes.length ? ` It did not hold at ${pageList(gapNotes.map((n) => n.page))}.` : ""}`;
    } else if (status === "Development area") {
      summary = `This is where the path is thinnest: ${gapNotes[0].note.charAt(0).toLowerCase()}${gapNotes[0].note.slice(1, -1)} (${pageList(gapNotes.map((n) => n.page))}).${strengthNotes.length ? ` It was present at ${pageList(strengthNotes.map((n) => n.page))}.` : ""}`;
    } else {
      const first = mixedNotes[0] || strengthNotes[0] || gapNotes[0];
      summary = `The evidence pulls both ways: ${first.note.charAt(0).toLowerCase()}${first.note.slice(1, -1)} (${pageList([...strengthNotes, ...gapNotes, ...mixedNotes].map((n) => n.page))}).`;
    }

    return {
      key,
      title: meta.title,
      lens: meta.lens,
      status,
      statusTone,
      summary,
      strengthNotes,
      gapNotes,
      mixedNotes,
      observations,
    };
  });
}

/* ────────────────────────────────────────────────────────────────────────────
   Written reasoning
   ──────────────────────────────────────────────────────────────────────────── */

function buildReasoning(evidence: EvidenceItem[]): ReasoningProfile {
  const withReason = evidence.filter((e) => e.reason && e.reason.length > 0);
  const expected = evidence.filter((e) => !e.isJudgement).length;
  const totalWords = withReason.reduce((sum, e) => sum + words(e.reason!), 0);
  const averageWords =
    withReason.length > 0 ? Math.round(totalWords / withReason.length) : 0;

  const famCounts = new Map<string, { count: number; pages: number[] }>();
  withReason.forEach((e) => {
    REASON_FAMILIES.forEach((fam) => {
      if (fam.patterns.test(e.reason!)) {
        const cur = famCounts.get(fam.key) || { count: 0, pages: [] };
        cur.count += 1;
        cur.pages.push(e.page);
        famCounts.set(fam.key, cur);
      }
    });
  });

  const emphases = REASON_FAMILIES.filter((f) => famCounts.has(f.key))
    .map((f) => ({
      key: f.key,
      label: f.label,
      count: famCounts.get(f.key)!.count,
      pages: unique(famCounts.get(f.key)!.pages),
    }))
    .sort((a, b) => b.count - a.count);

  const explicitRationale = withReason.filter((e) =>
    RATIONALE_MARKERS.test(e.reason!)
  ).length;

  let depth: ReasoningProfile["depth"];
  let depthNote: string;
  if (withReason.length === 0) {
    depth = "none";
    depthNote =
      "No written reasoning was recorded, so this report rests on the actions selected and the route taken rather than on stated intent.";
  } else if (averageWords >= 22 && explicitRationale >= withReason.length / 2) {
    depth = "developed";
    depthNote = `Your notes are substantive — an average of about ${averageWords} words per decision, with a stated rationale in ${explicitRationale} of ${withReason.length}. That makes it possible to distinguish what you did from why you did it.`;
  } else if (averageWords >= 12) {
    depth = "mixed";
    depthNote = `Your notes are serviceable but uneven — around ${averageWords} words per decision, with an explicit rationale in ${explicitRationale} of ${withReason.length}. Where a note is short, this report draws on the action rather than the stated reason.`;
  } else {
    depth = "brief";
    depthNote = `Your notes are brief — around ${averageWords} words per decision. Brief notes are enough to record a choice but not enough to show the weighing behind it, so most of what follows is inferred from the actions themselves.`;
  }

  const quotes = withReason
    .map((e) => {
      const matched = REASON_FAMILIES.filter((f) =>
        f.patterns.test(e.reason!)
      ).length;
      const hasRationale = RATIONALE_MARKERS.test(e.reason!) ? 1 : 0;
      return {
        score: matched * 2 + hasRationale + Math.min(words(e.reason!) / 10, 4),
        page: e.page,
        actionLabel: e.actionLabel,
        text: trimQuote(e.reason!),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ page, actionLabel, text }) => ({ page, actionLabel, text }));

  return {
    recorded: withReason.length,
    expected,
    averageWords,
    depth,
    depthNote,
    emphases,
    quotes,
    explicitRationale,
  };
}

/* ────────────────────────────────────────────────────────────────────────────
   Tendencies and interpretation
   ──────────────────────────────────────────────────────────────────────────── */

function tagCount(evidence: EvidenceItem[], tag: ApproachTag): number {
  return evidence.filter((e) => e.tags.includes(tag)).length;
}

function tagPages(evidence: EvidenceItem[], tags: ApproachTag[]): number[] {
  return unique(
    evidence.filter((e) => e.tags.some((t) => tags.includes(t))).map((e) => e.page)
  );
}

function buildTendencies(
  evidence: EvidenceItem[],
  backCount: number,
  reasoning: ReasoningProfile
): { label: string; detail: string }[] {
  const out: { label: string; detail: string }[] = [];
  const add = (label: string, detail: string) => out.push({ label, detail });

  const standards = tagCount(evidence, "standards") + tagCount(evidence, "sanction");
  const inquire = tagCount(evidence, "inquire") + tagCount(evidence, "evidence_review");
  const third = tagCount(evidence, "third_party");
  const dev =
    tagCount(evidence, "develop") +
    tagCount(evidence, "joint_plan") +
    tagCount(evidence, "link_performance");
  const passive =
    tagCount(evidence, "avoid") + tagCount(evidence, "accommodate") + tagCount(evidence, "defer");
  const escalate = tagCount(evidence, "escalate");
  const displace = tagCount(evidence, "displace");
  const confront = tagCount(evidence, "confront");

  if (standards >= 2)
    add(
      "Explicit about standards",
      `Expectations and consequences were stated plainly rather than implied (${pageList(tagPages(evidence, ["standards", "sanction"]))}).`
    );
  if (inquire >= 2)
    add(
      "Tests before acting",
      `More than one decision was used to establish what was actually happening before responding to it (${pageList(tagPages(evidence, ["inquire", "evidence_review"]))}).`
    );
  else if (inquire === 1)
    add(
      "Some testing of explanations",
      `One decision in the path was used to check the position before acting (${pageList(tagPages(evidence, ["inquire", "evidence_review"]))}).`
    );
  if (dev >= 2)
    add(
      "Works on the cause",
      `The path repeatedly moved the matter from conduct onto performance, motivation or career (${pageList(tagPages(evidence, ["develop", "joint_plan", "link_performance"]))}).`
    );
  else if (dev === 1)
    add(
      "One move onto the underlying issue",
      `The conduct question was connected to the larger performance picture once (${pageList(tagPages(evidence, ["develop", "joint_plan", "link_performance"]))}).`
    );
  if (third >= 1)
    add(
      "Gathers information through colleagues",
      `${third === 1 ? "One decision" : `${third} decisions`} sought an explanation from third parties rather than from the employee (${pageList(tagPages(evidence, ["third_party"]))}).`
    );
  if (confront >= 2)
    add(
      "Comfortable raising things directly",
      `The harder conversation was taken on face to face more than once (${pageList(tagPages(evidence, ["confront"]))}).`
    );
  if (passive >= 2)
    add(
      "Allows time before intervening",
      `Several decisions deferred action or accepted the explanation as it stood (${pageList(tagPages(evidence, ["avoid", "accommodate", "defer"]))}).`
    );
  if (escalate >= 1)
    add(
      "Holds position under challenge",
      `The path includes a decision to maintain a position after it was contested (${pageList(tagPages(evidence, ["escalate"]))}).`
    );
  if (displace >= 1)
    add(
      "Open to relocating the problem",
      `A move to another department was treated as part of the answer (${pageList(tagPages(evidence, ["displace"]))}).`
    );
  if (backCount >= 1)
    add(
      "Revisits a decision",
      `You returned to an earlier decision point ${backCount === 1 ? "once" : `${backCount} times`} rather than accepting the first outcome reached.`
    );
  if (reasoning.depth === "developed")
    add(
      "Records reasoning in full",
      `Written rationale accompanied your choices at around ${reasoning.averageWords} words per decision, which makes the thinking behind the path visible.`
    );

  return out.slice(0, 6);
}

function buildInterpretation(
  evidence: EvidenceItem[],
  mix: { family: ApproachFamily; title: string; count: number }[],
  themes: ThemeFinding[],
  outcome: OutcomeProfile,
  reasoning: ReasoningProfile,
  journey: { decisionCount: number; backCount: number; pagesVisited: number[] }
): string[] {
  const paras: string[] = [];
  const primary = mix[0]?.family;
  const secondary = mix[1]?.family;

  const topStrength = themes.find(
    (t) => t.status === "Consistently evidenced" || t.status === "Evidenced"
  );
  const topGap = themes.find((t) => t.status === "Development area");

  if (!primary) {
    paras.push(
      `The recorded path contains ${journey.decisionCount === 0 ? "no" : journey.decisionCount} managerial decision${journey.decisionCount === 1 ? "" : "s"}, which is not enough to describe an approach. What follows is limited to what the path does show.`
    );
    return paras;
  }

  const mixPhrase =
    secondary && mix[1].count >= mix[0].count * 0.6
      ? `your decisions divide between two modes: ${FAMILY_META[primary].summary}, and ${FAMILY_META[secondary].summary}.`
      : `your decisions cluster around one mode: ${FAMILY_META[primary].summary}.`;

  paras.push(
    `Across ${journey.decisionCount} decision${journey.decisionCount === 1 ? "" : "s"} and ${journey.pagesVisited.length} page${journey.pagesVisited.length === 1 ? "" : "s"} of the scenario, ${mixPhrase} The exercise closed at Page ${outcome.page} — ${outcome.title.toLowerCase()}.`
  );

  const firstDecision = evidence.find((e) => !e.isJudgement);
  const lastDecision = [...evidence].reverse().find((e) => !e.isJudgement);
  if (firstDecision && lastDecision && firstDecision !== lastDecision) {
    paras.push(
      `Your opening move, at Page ${firstDecision.page}, was this: you ${asClause(firstDecision.actionLabel)}. The last decision before the exercise closed, at Page ${lastDecision.page}, was that you ${asClause(lastDecision.actionLabel)}. ${
        firstDecision.tags.some((t) => TAG_FAMILY[t] === TAG_FAMILY[lastDecision.tags[0] || "inquire"])
          ? "The two sit in the same register, which suggests a settled way of working rather than a reaction to the particular situation."
          : "The shift between them is itself informative: the approach moved as the scenario escalated rather than holding one line throughout."
      }`
    );
  } else if (firstDecision) {
    paras.push(
      `The path turns on a single recorded decision, at Page ${firstDecision.page}: you ${asClause(firstDecision.actionLabel)}. One decision can be read, but it cannot establish a pattern, and this report is correspondingly limited.`
    );
  }

  if (topStrength) {
    paras.push(
      `The firmest ground in your path is ${themeName(topStrength.title)}. ${topStrength.summary}${
        topGap
          ? ` The thinnest is ${themeName(topGap.title)}: ${topGap.gapNotes[0] ? `${topGap.gapNotes[0].note.charAt(0).toLowerCase()}${topGap.gapNotes[0].note.slice(1, -1)}` : "the path does not show it holding"} (${pageList(topGap.gapNotes.map((n) => n.page))}).`
          : ""
      }`
    );
  } else if (topGap) {
    paras.push(
      `No theme in your path shows a consistent strength. The clearest development area is ${themeName(topGap.title)}: ${topGap.summary}`
    );
  }

  if (reasoning.recorded > 0 && reasoning.emphases.length > 0) {
    const top = reasoning.emphases.slice(0, 3).map((e) => e.label);
    paras.push(
      `Your written reasoning returns most often to ${sentenceList(top)}. ${reasoning.depthNote}`
    );
  } else if (reasoning.recorded === 0) {
    paras.push(reasoning.depthNote);
  }

  return paras;
}

/* ────────────────────────────────────────────────────────────────────────────
   Strengths, reflection areas, patterns, turning points
   ──────────────────────────────────────────────────────────────────────────── */

/**
 * Picks a line of the participant's own reasoning that supports a finding.
 * `used` carries across findings so the same sentence is never quoted twice.
 */
function bestQuoteFor(
  evidence: EvidenceItem[],
  pages: number[],
  used: Set<string>
): { page: number; text: string } | undefined {
  const candidates = evidence
    .filter((e) => pages.includes(e.page) && e.reason && words(e.reason) >= 6)
    .sort((a, b) => words(b.reason!) - words(a.reason!));

  for (const candidate of candidates) {
    const text = trimQuote(candidate.reason!, 150);
    if (used.has(text)) continue;
    used.add(text);
    return { page: candidate.page, text };
  }
  return undefined;
}

function buildStrengths(
  evidence: EvidenceItem[],
  themes: ThemeFinding[],
  reasoning: ReasoningProfile,
  backCount: number,
  outcome: OutcomeProfile,
  usedQuotes: Set<string>
): Finding[] {
  const out: Finding[] = [];

  themes
    .filter(
      (t) => t.status === "Consistently evidenced" || t.status === "Evidenced"
    )
    .slice(0, 3)
    .forEach((t) => {
      const pages = unique(t.strengthNotes.map((n) => n.page));
      out.push({
        title: t.title,
        body: `${t.strengthNotes.map((n) => n.note).slice(0, 2).join(" ")} On the evidence of ${pageList(pages)}, this is an effective part of how you handled the situation — though the exercise shows it in one scenario only.`,
        pages,
        quote: bestQuoteFor(evidence, pages, usedQuotes),
      });
    });

  if (outcome.page === 13) {
    const devPages = tagPages(evidence, ["develop", "joint_plan", "link_performance"]);
    out.push({
      title: "Reached the constructive ending by working on the cause",
      body: `The exercise reaches its satisfactory outcome only through decisions that treat the lateness as a signal about motivation and career. Your path did that${devPages.length ? ` at ${pageList(devPages)}` : ""}, and ended with a jointly developed work plan rather than an imposed sanction.`,
      pages: devPages.length ? devPages : [13],
    });
  }

  if (backCount >= 1) {
    out.push({
      title: "Willing to reconsider rather than defend a position",
      body: `You went back to an earlier decision point ${backCount === 1 ? "once" : `${backCount} times`} instead of accepting the first outcome you reached. In a live situation that is the same behaviour as reopening a decision when it is not working, which is harder than holding to it.`,
      pages: [],
    });
  }

  if (reasoning.depth === "developed") {
    out.push({
      title: "Reasoning is articulated, not just acted on",
      body: `You recorded a rationale for ${reasoning.recorded} of ${reasoning.expected} decisions, averaging about ${reasoning.averageWords} words, with an explicit justification in ${reasoning.explicitRationale}. Managers who can say why they decided something are considerably easier to coach, to challenge, and to follow.`,
      pages: [],
      quote: reasoning.quotes.find((q) => !usedQuotes.has(q.text))
        ? (() => {
            const q = reasoning.quotes.find((qq) => !usedQuotes.has(qq.text))!;
            usedQuotes.add(q.text);
            return { page: q.page, text: q.text };
          })()
        : undefined,
    });
  }

  if (out.length === 0) {
    out.push({
      title: "The path does not yet show a settled strength",
      body: `Across the decisions recorded, no theme holds consistently enough to be presented as a demonstrated strength. This is a statement about the sample, not about your management: a single run through one scenario, especially a short one, often will not surface it.`,
      pages: [],
    });
  }

  return out.slice(0, 4);
}

function buildReflections(
  evidence: EvidenceItem[],
  themes: ThemeFinding[],
  outcome: OutcomeProfile,
  usedQuotes: Set<string>
): Finding[] {
  const out: Finding[] = [];

  themes
    .filter((t) => t.status === "Development area")
    .slice(0, 3)
    .forEach((t) => {
      const pages = unique(t.gapNotes.map((n) => n.page));
      const supporting = evidence.find(
        (e) => pages.includes(e.page) && e.alternative
      );
      out.push({
        title: t.title,
        body: `${t.gapNotes.map((n) => n.note).slice(0, 2).join(" ")} ${supporting?.alternative ? `Worth considering: ${supporting.alternative}` : `This is a reading of ${pageList(pages)}, not a conclusion about your judgement generally.`}`,
        pages,
        quote: bestQuoteFor(evidence, pages, usedQuotes),
      });
    });

  themes
    .filter((t) => t.status === "Mixed evidence")
    .slice(0, 1)
    .forEach((t) => {
      const pages = unique(
        [...t.mixedNotes, ...t.gapNotes, ...t.strengthNotes].map((n) => n.page)
      );
      out.push({
        title: `${t.title} — held inconsistently`,
        body: `${t.summary} An approach applied in some situations and not others is harder for a team to read than one applied consistently, even where the consistent version is stricter.`,
        pages,
      });
    });

  if (outcome.tone === "warn" || outcome.tone === "severe") {
    const pivotal = [...evidence].reverse().find((e) => e.pivotal && e.alternative);
    out.push({
      title: `The route to Page ${outcome.page} is worth re-walking`,
      body: `${outcome.reading}${pivotal ? ` The decision most open to an alternative is at Page ${pivotal.page}: ${pivotal.alternative}` : ""}`,
      pages: pivotal ? [pivotal.page, outcome.page] : [outcome.page],
    });
  }

  if (outcome.page === 22) {
    out.push({
      title: "A resolved problem and a relocated one are not the same",
      body: `The ending shows the Monday lateness reappearing under a different manager. Where a move is part of the answer, the question to test beforehand is what would have to change for the pattern not to travel with the person.`,
      pages: [21, 22],
    });
  }

  if (out.length < 2) {
    const untested = themes.filter(
      (t) => t.status === "Not evidenced in this path"
    );
    if (untested.length > 0) {
      out.push({
        title: `Untested by the route you took: ${themeName(untested[0].title)}`,
        body: `${untested.length === 1 ? "One area" : `${untested.length} areas`} of managerial behaviour — ${sentenceList(untested.map((t) => themeName(t.title)))} — were never put to the test on your path, because the decisions you took did not lead to a page that would show them. That is not a finding against you; it is a limit on what this report can claim, and a reason to be careful about reading the absence of a gap as evidence of a strength.`,
        pages: [],
      });
    }
  }

  if (out.length === 0) {
    out.push({
      title: "Follow-through is the untested part of your path",
      body: `Your decisions did not produce a clear gap in this exercise. The one thing a single scenario cannot show is whether agreed plans are actually carried out — which, in this case, is where the outcome would ultimately be decided.`,
      pages: [],
    });
  }

  return out.slice(0, 4);
}

function buildPatterns(
  evidence: EvidenceItem[],
  journey: { backCount: number; abandonedBranches: number }
): { title: string; body: string; pages: number[] }[] {
  const out: { title: string; body: string; pages: number[] }[] = [];

  const repeated = new Map<ApproachTag, number[]>();
  evidence.forEach((e) =>
    e.tags.forEach((t) => {
      const list = repeated.get(t) || [];
      list.push(e.page);
      repeated.set(t, list);
    })
  );

  const PATTERN_TEXT: Partial<Record<ApproachTag, { title: string; body: string }>> = {
    sanction: {
      title: "Consequence as the primary lever",
      body: "A stated or applied penalty appears more than once in your path. It is a legitimate lever and it is unambiguous; used repeatedly on the same issue it also tends to stop producing new information, because each application narrows what the other person is willing to say.",
    },
    standards: {
      title: "The standard is restated at each stage",
      body: "Expectations were made explicit at several points rather than assumed. Over a sequence this reads as consistency, which is what makes a standard enforceable; the test is whether the reason for the standard was given as often as the standard itself.",
    },
    third_party: {
      title: "Information sought around the person",
      body: "More than one decision went to colleagues rather than to the employee for an explanation. It is quick, and in this scenario it produces an account that he later disputes — which is the structural weakness of indirect enquiry.",
    },
    avoid: {
      title: "Deferral as a repeated response",
      body: "Several points in the path were resolved by waiting. Each individual deferral is defensible; in sequence they accumulate into a position, and in this scenario the team begins to read that position before you state one.",
    },
    develop: {
      title: "Conduct consistently treated as a symptom",
      body: "Across more than one decision you moved the conversation from the lateness to performance, motivation or career. That is the reading the brief supports, and it is the route the exercise rewards.",
    },
    inquire: {
      title: "Explanations tested before being acted on",
      body: "You repeatedly established the position before responding to it. The discipline this shows is in sequencing: information first, decision second, which keeps a decision defensible if it is later challenged.",
    },
    joint_plan: {
      title: "Decisions converted into dated commitments",
      body: "More than one decision ended in a specific meeting or plan rather than a general expectation. A date is what distinguishes a decision from an intention.",
    },
    accommodate: {
      title: "The employee's account given the benefit of the doubt",
      body: "Several decisions accepted his position as stated. Trust of this kind is valuable and often correct; applied to a repeating pattern it also removes the point at which a standard would be restated.",
    },
  };

  (Object.keys(PATTERN_TEXT) as ApproachTag[]).forEach((tag) => {
    const pages = repeated.get(tag);
    if (pages && pages.length >= 2) {
      out.push({
        title: PATTERN_TEXT[tag]!.title,
        body: PATTERN_TEXT[tag]!.body,
        pages: unique(pages),
      });
    }
  });

  if (journey.backCount >= 1) {
    out.push({
      title: "Branches opened and then abandoned",
      body: `You left ${journey.abandonedBranches === 1 ? "one line of action" : `${journey.abandonedBranches} lines of action`} and returned to an earlier decision point. The exercise is designed to make that possible; in a workplace the same move has a cost, because the person on the other side of the conversation has already heard the first version.`,
      pages: [],
    });
  }

  if (out.length === 0) {
    out.push({
      title: "No repeated pattern established",
      body: "Each decision in your path draws on a different approach, and none recurs often enough to be described as a pattern. A longer or a second run through the exercise would be needed to distinguish range from inconsistency.",
      pages: [],
    });
  }

  return out.slice(0, 4);
}

function buildTurningPoints(
  evidence: EvidenceItem[],
  nodes: FlowNode[],
  outcome: OutcomeProfile
): TurningPoint[] {
  const out: TurningPoint[] = [];

  const first = evidence.find((e) => !e.isJudgement);
  if (first) {
    out.push({
      page: first.page,
      pageLabel: first.pageLabel,
      actionLabel: first.actionLabel,
      consequence:
        "The opening decision sets the register for everything that follows: it determines whether the conversation starts from a question or from a conclusion.",
    });
  }

  const escalation = evidence.find((e) =>
    e.tags.some((t) => t === "escalate" || t === "sanction")
  );
  if (escalation && escalation !== first) {
    out.push({
      page: escalation.page,
      pageLabel: escalation.pageLabel,
      actionLabel: escalation.actionLabel,
      consequence:
        "Applying a consequence changes the nature of the relationship for the rest of the scenario — from a problem being examined to a position being defended on both sides.",
    });
  }

  const developmental = evidence.find((e) =>
    e.tags.some((t) => t === "joint_plan" || t === "develop")
  );
  if (developmental && developmental !== first) {
    out.push({
      page: developmental.page,
      pageLabel: developmental.pageLabel,
      actionLabel: developmental.actionLabel,
      consequence:
        "This is the point at which the scenario stops being about attendance and starts being about the work — the shift that makes a resolution available.",
    });
  }

  const abandoned = nodes.filter((n) => n.abandoned);
  abandoned.slice(0, 1).forEach((n) => {
    out.push({
      page: n.page,
      pageLabel: n.label,
      actionLabel: n.actionLabel || `Returned to Page ${n.returnedTo ?? ""}`,
      consequence: `You reached this point and chose to go back to Page ${n.returnedTo ?? "an earlier decision"} rather than continue. The branch you declined is part of the record, and the reason for declining it is worth being able to state.`,
    });
  });

  const last = [...evidence].reverse().find((e) => !e.isJudgement);
  if (last && last !== first && !out.some((o) => o.page === last.page)) {
    out.push({
      page: last.page,
      pageLabel: last.pageLabel,
      actionLabel: last.actionLabel,
      consequence: `This was the last decision before the exercise closed at Page ${outcome.page}. ${outcome.title}.`,
    });
  }

  return out.slice(0, 4);
}

function buildRoutesNotTaken(
  answers: DecisionAnswers,
  evidence: EvidenceItem[]
): RouteNotTaken[] {
  const out: RouteNotTaken[] = [];

  evidence
    .filter((e) => !e.isJudgement && e.letter)
    .forEach((item) => {
      const cfg = DECISION_PAGES[item.page];
      if (!cfg || !("choices" in cfg)) return;

      const alternatives = cfg.choices
        .filter((c) => c.letter.toLowerCase() !== item.letter!.toLowerCase())
        .map((c) => {
          const key = choiceEvidenceKey(item.page, c.letter, c.goto);
          return {
            letter: c.letter.toUpperCase(),
            label: key ? CHOICE_EVIDENCE[key].label : c.text.split(".")[0],
            goesTo: c.goto,
            goesToLabel: pageLabel(c.goto),
          };
        });

      if (alternatives.length === 0) return;
      out.push({
        page: item.page,
        pageLabel: item.pageLabel,
        chosen: item.actionLabel,
        alternatives,
      });
    });

  // Keep the list readable: the first decisions set the direction of the path.
  void answers;
  return out.slice(0, 5);
}

function buildPeopleSynthesis(
  people: PeopleFinding[],
  outcome: OutcomeProfile,
  themes: ThemeFinding[]
): string {
  const evidenced = people.filter((p) => p.evidenced);
  const absent = people.filter((p) => !p.evidenced);

  const parts: string[] = [];

  if (evidenced.length === people.length) {
    parts.push(
      `Your path engaged all five demands the scenario puts in front of a manager, which is unusual: most routes through this exercise reach an ending without ever touching one or two of them.`
    );
  } else if (evidenced.length === 0) {
    parts.push(
      `None of the five demands was engaged on the route you took. That is itself the finding: the exercise offered each of them, and the path closed at Page ${outcome.page} before any was taken up.`
    );
  } else {
    parts.push(
      `Of the five demands, your path engaged ${evidenced.length} — ${sentenceList(evidenced.map((p) => p.title.toLowerCase()))} — and left ${sentenceList(absent.map((p) => p.title.toLowerCase()))} untouched.`
    );
  }

  const balance = themes.find((t) => t.key === "balance");
  const difficult = themes.find((t) => t.key === "difficult");

  if (difficult && difficult.status !== "Not evidenced in this path") {
    parts.push(
      `Taken together, the people-facing part of your path turns on ${difficult.status === "Development area" ? "how late the direct conversation came" : "how the direct conversation was framed"}: ${difficult.summary}`
    );
  }

  if (balance && balance.status !== "Not evidenced in this path") {
    parts.push(
      `Where the individual's interest met the organisation's, ${balance.summary.charAt(0).toLowerCase()}${balance.summary.slice(1)}`
    );
  }

  parts.push(
    `The scenario is constructed so that managing the person and managing the problem are the same task. The ending at Page ${outcome.page} is the exercise's answer to how far your path kept them together.`
  );

  return parts.join(" ");
}

/* ────────────────────────────────────────────────────────────────────────────
   Priorities and roadmap
   ──────────────────────────────────────────────────────────────────────────── */

const PRIORITY_TEMPLATES: Record<
  ThemeKey,
  { title: string; actions: string[] }
> = {
  analysis: {
    title: "Separate the symptom from the problem before you respond",
    actions: [
      "Before acting on a conduct issue, write one line on what else has changed for that person in the last six months.",
      "Open with an observation and a question, not a conclusion: what you have seen, then what sits behind it.",
      "Decide on the consequence after the explanation, not before it.",
    ],
  },
  difficult: {
    title: "Hold the harder conversation sooner, and hold it directly",
    actions: [
      "Where a pattern repeats twice, raise it with the person concerned within the week — before anyone else is consulted.",
      "Script the first two sentences in advance: the observation, its effect, then the question.",
      "Keep the first conversation private and factual, so that a second one can be formal if it has to be.",
    ],
  },
  performance: {
    title: "Make the expectation, the review point and the consequence explicit",
    actions: [
      "State the standard, when you will review it, and what happens if it is not met — in the same conversation.",
      "Write two lines of record the same day, and give the person a copy.",
      "Address conduct and performance as connected items rather than using one as a proxy for the other.",
    ],
  },
  balance: {
    title: "Weigh the individual case against what it establishes for everyone",
    actions: [
      "For each decision about one person, name what it sets as the norm for the rest of the team.",
      "Where you make an exception, say out loud that it is one, and why.",
      "Answer the substantive point someone raises even when you are holding your position.",
    ],
  },
  ownership: {
    title: "Decide inside your own control, and own the outcome",
    actions: [
      "Where a pattern has repeated twice, set yourself a one-week deadline to decide and record the decision.",
      "When an outcome goes badly, list the decisions that preceded it before you look at the circumstances.",
      "Stop allowing elapsed time to stand in for a decision.",
    ],
  },
  consultation: {
    title: "Go to the person before you go around them",
    actions: [
      "Make the employee the first source of information about their own conduct.",
      "Use colleagues for context on work patterns, never on an individual's private life.",
      "Where you have second-hand information, put the observation to the person rather than the explanation.",
    ],
  },
  risk: {
    title: "Test the second-order effects before you commit",
    actions: [
      "Before applying a sanction, name the two most likely reactions and how you would handle each.",
      "Ask what precedent the decision sets for the rest of the team, and whether you would defend it.",
      "Treat the risk of losing a capable person as a cost in the decision, not an afterthought.",
    ],
  },
  followThrough: {
    title: "Attach a next step and a date to every decision",
    actions: [
      "End each conversation with one action, one owner and one date.",
      "Put the review in the diary at the moment you agree it, not afterwards.",
      "Treat an undertaking as the start of a review period rather than the end of a matter.",
    ],
  },
};

const OUTCOME_PRIORITY: Record<number, { title: string; rationale: string; actions: string[] }> = {
  13: {
    title: "Protect the plan you agreed — the exercise ends before the hard part",
    rationale:
      "You reached the constructive ending: a work plan agreed jointly and a commitment to punctuality. The exercise explicitly notes that follow-up on progress is still required, and a plan that is agreed and not reviewed is indistinguishable, three months later, from one never made.",
    actions: [
      "Diarise the first review of the assignment before the meeting ends, and hold it even if nothing appears to be wrong.",
      "Agree with the person what visible evidence of progress will look like at 30 and 90 days.",
      "Say plainly what happens to the promotion discussion if the plan delivers — and if it does not.",
    ],
  },
  15: {
    title: "Make the career route visible before disengagement hardens",
    rationale:
      "He left saying he could not see where he was going. Nothing in the scenario suggests he was looking to leave six months earlier; the path he describes is one that was never drawn for him.",
    actions: [
      "For each capable report, be able to state in one sentence what their next step is and what it depends on.",
      "Where you cannot promise a promotion, name the assignment that would make the case for one.",
      "Treat a six-month drop in a previously strong performer as a retention conversation, not a performance warning.",
    ],
  },
  9: {
    title: "State the norm to the team, not only to the individual",
    rationale:
      "The ending you reached is a team-level outcome: morale, two resignations, and a critical review of your own management. By that point the issue had stopped being about one person's Mondays.",
    actions: [
      "When a pattern spreads beyond one person, restate the working expectation to the whole group in plain terms.",
      "Separate the individual conversation from the team message, and hold both.",
      "Watch for the second instance of a behaviour, not the fifth — the second is where the norm is set.",
    ],
  },
  18: {
    title: "Separate holding a standard from winning a contest of wills",
    rationale:
      "The path ended in an angry resignation and a public letter. The standard being enforced was defensible; what escalated was the way the disagreement about it was handled.",
    actions: [
      "Where someone contests a sanction with new facts, acknowledge the facts explicitly before you restate the decision.",
      "Deal with the substance separately from the challenge to your authority — conflating them is what produces escalation.",
      "Where a conversation is heating, agree to continue it the next day rather than concluding it in the moment.",
    ],
  },
  22: {
    title: "Resolve the problem before you relocate the person",
    rationale:
      "The transfer went through and the same Monday lateness reappeared under a different manager. The move solved the immediate friction and carried the pattern with it.",
    actions: [
      "Before supporting a move, state what is unresolved and what the receiving manager needs to know.",
      "Ask what would have to change for the pattern not to follow the person, and test it before the move.",
      "Retain a check-in after a transfer you supported — the handover is not the end of your involvement.",
    ],
  },
};

function buildPriorities(
  themes: ThemeFinding[],
  outcome: OutcomeProfile,
  reasoning: ReasoningProfile
): Priority[] {
  const out: Priority[] = [];

  const outcomePriority = OUTCOME_PRIORITY[outcome.page];
  if (outcomePriority) {
    out.push({
      title: outcomePriority.title,
      rationale: outcomePriority.rationale,
      actions: outcomePriority.actions,
      source: `Ending reached — Page ${outcome.page}`,
    });
  }

  const gaps = themes.filter((t) => t.status === "Development area");
  const mixed = themes.filter((t) => t.status === "Mixed evidence");

  [...gaps, ...mixed].slice(0, 3).forEach((t) => {
    const tpl = PRIORITY_TEMPLATES[t.key];
    out.push({
      title: tpl.title,
      rationale: `${t.gapNotes[0]?.note || t.mixedNotes[0]?.note || t.summary} ${t.gapNotes.length || t.mixedNotes.length ? `Observed at ${pageList([...t.gapNotes, ...t.mixedNotes].map((n) => n.page))}.` : ""}`,
      actions: tpl.actions,
      source: t.title,
    });
  });

  if (out.length < 3) {
    const untested = themes.filter(
      (t) => t.status === "Not evidenced in this path"
    );
    untested.slice(0, 3 - out.length).forEach((t) => {
      const tpl = PRIORITY_TEMPLATES[t.key];
      out.push({
        title: tpl.title,
        rationale: `Your path did not require a decision that would show ${themeName(t.title)}, so the assessment cannot say whether this is a strength or a gap. It is listed here as untested rather than as a weakness.`,
        actions: tpl.actions,
        source: `${t.title} — untested`,
      });
    });
  }

  if (out.length < 3) {
    // Where the path shows no gaps at all, the remaining priorities are about
    // holding a working approach in situations this exercise did not test.
    const working = themes.filter(
      (t) => t.status === "Evidenced" || t.status === "Consistently evidenced"
    );
    working.forEach((t) => {
      if (out.length >= 3) return;
      if (out.some((p) => p.source.startsWith(t.title))) return;
      const tpl = PRIORITY_TEMPLATES[t.key];
      const pages = unique(t.strengthNotes.map((n) => n.page));
      out.push({
        title: tpl.title,
        rationale: `${t.title} already works in your path${pages.length ? ` (${pageList(pages)})` : ""}, so this is a priority for consolidation rather than correction: holding the same approach where the situation is less clear-cut than this one, and where the cost of the easier option is higher.`,
        actions: tpl.actions,
        source: `${t.title} — consolidate`,
      });
    });
  }

  if (reasoning.depth === "brief" || reasoning.depth === "none") {
    out.push({
      title: "Record the reasoning, not just the decision",
      rationale:
        reasoning.depth === "none"
          ? "No written rationale was recorded during the exercise. A decision whose reasoning is not stated cannot be reviewed later — by you or by anyone else."
          : `Your notes averaged around ${reasoning.averageWords} words. That records the choice but not the weighing behind it, which is the part that is useful to revisit when an outcome surprises you.`,
      actions: [
        "For each significant people decision, write two lines: what you decided, and the one factor that decided it.",
        "Name the alternative you rejected and why — that is what makes a decision reviewable.",
        "Revisit the note when the outcome is known, and mark whether the deciding factor turned out to be the right one.",
      ],
      source: "Written reasoning",
    });
  }

  return out.slice(0, 5);
}

function buildRoadmap(priorities: Priority[], outcome: OutcomeProfile): RoadmapWeek[] {
  const p = (i: number) => priorities[Math.min(i, priorities.length - 1)];

  return [
    {
      week: "Week 1",
      focus: "Observe and record, without intervening",
      actions: [
        "Pick one live situation in your own team that resembles this scenario: a capable person whose output or attendance has slipped.",
        `Write down what you have actually observed, separately from what you have concluded. ${p(0)?.actions[0] || ""}`,
        "Note who else has told you something about it, and mark which of it you have verified.",
      ],
      indicators: [
        "A written page that distinguishes observation from interpretation for one named situation.",
        "You can state what you do not yet know about the case.",
      ],
    },
    {
      week: "Week 2",
      focus: "Hold the conversation you would previously have deferred",
      actions: [
        `Hold the first conversation with the person concerned. ${p(1)?.actions[1] || p(0)?.actions[1] || ""}`,
        "Open with the observation and a question. Do not bring a consequence to the first conversation unless the standard has already been stated once.",
        "Record, the same day, what they said that you did not expect.",
      ],
      indicators: [
        "The conversation happened within the week, with the person rather than about them.",
        "At least one piece of information emerged that you did not have beforehand.",
      ],
    },
    {
      week: "Week 3",
      focus: "Convert it into something dated and testable",
      actions: [
        `Agree one concrete commitment with a date attached. ${p(2)?.actions[0] || p(0)?.actions[2] || ""}`,
        "State the expectation and what happens if it is not met, in the same conversation, and write two lines of record.",
        "Diarise the review before you leave the room.",
      ],
      indicators: [
        "A commitment exists in writing, with an owner and a date.",
        "Both of you could state the expectation in the same words.",
      ],
    },
    {
      week: "Week 4",
      focus: "Review, and check the pattern rather than the incident",
      actions: [
        "Hold the review you diarised, whether or not anything appears to have gone wrong.",
        `Compare the outcome against what you expected in Week 1, and mark what your opening interpretation got wrong. ${outcome.page === 13 ? "The exercise ended before this step; your own case should not." : ""}`,
        "Decide what you will do differently at the next second instance of a pattern.",
      ],
      indicators: [
        "The review happened on the date agreed.",
        "You can name one interpretation you revised in the light of what you found.",
        "A decision is recorded about the next step, rather than the matter being left open.",
      ],
    },
  ];
}

/* ────────────────────────────────────────────────────────────────────────────
   People-management analysis
   ──────────────────────────────────────────────────────────────────────────── */

function buildPeople(
  evidence: EvidenceItem[],
  themes: ThemeFinding[],
  outcome: OutcomeProfile
): PeopleFinding[] {
  const byTag = (tags: ApproachTag[]) =>
    evidence.filter((e) => e.tags.some((t) => tags.includes(t)));

  const area = (
    key: string,
    title: string,
    items: EvidenceItem[],
    evidencedBody: (items: EvidenceItem[]) => string,
    emptyBody: string
  ): PeopleFinding => {
    if (items.length === 0) {
      return { key, title, body: emptyBody, pages: [], evidenced: false };
    }
    return {
      key,
      title,
      body: evidencedBody(items),
      pages: unique(items.map((i) => i.page)),
      evidenced: true,
    };
  };

  const performanceItems = byTag(["link_performance", "evidence_review", "develop"]);
  const disciplineItems = byTag(["sanction", "standards", "escalate"]);
  const conversationItems = byTag(["confront", "inquire", "support"]);
  const supportItems = byTag(["support", "develop", "joint_plan"]);
  const orgItems = byTag(["displace", "accommodate", "avoid", "escalate"]);

  return [
    area(
      "performance",
      "Employee performance concerns",
      performanceItems,
      (items) =>
        `The brief puts a six-month decline in a previously strong performer in front of you. You connected the conduct to that decline at ${pageList(items.map((i) => i.page))} — ${asClause(items[0].actionLabel)}. ${
          themes.find((t) => t.key === "performance")?.status === "Development area"
            ? "The connection was made, but the expectation attached to it was not always explicit, which is what determines whether a performance conversation changes anything."
            : "Addressing performance and conduct as one matter rather than two is the more accurate reading of this scenario."
        }`,
      "No decision in your path took up the six-month fall in his performance, which the brief presents alongside the lateness. On this evidence the assessment cannot say how you handle a performance concern; it can only note that in this scenario the performance question was not the one you pursued."
    ),
    area(
      "discipline",
      "Workplace discipline and accountability",
      disciplineItems,
      (items) =>
        `You stated or applied a consequence at ${pageList(items.map((i) => i.page))}. ${
          disciplineItems.some((i) => i.tags.includes("escalate"))
            ? "At least one of those decisions held a position after it was contested, which is where discipline and a contest of wills become difficult to separate."
            : "Each was specific about what was expected, which is what makes a standard enforceable if it is tested."
        } ${
          evidence.some((e) => e.tags.includes("inquire"))
            ? "The sequence in your path puts explanation before consequence at least once, which is the order that holds up under challenge."
            : "What the path does not show is a consequence stated after an explanation had been heard; on this evidence the sequencing is the part worth examining."
        }`,
      "Your path contains no decision that set or applied a consequence. The scenario offered several, so this is a choice rather than an absence of opportunity: discipline was consistently not the lever you reached for."
    ),
    area(
      "conversations",
      "Difficult conversations",
      conversationItems,
      (items) =>
        `Direct conversations with Prakash occur at ${pageList(items.map((i) => i.page))}. ${
          conversationItems.some((i) => i.tags.includes("inquire"))
            ? "At least one opened with a question rather than a conclusion, which is what determines whether the other person supplies information or a defence."
            : "They were held directly, though framed to deliver a position rather than to invite an explanation — which tends to produce denial, as it does in this scenario."
        } ${
          evidence.some((e) => e.tags.includes("third_party"))
            ? `Against that, ${pageList(tagPages(evidence, ["third_party"]))} went to colleagues rather than to him, so the willingness to engage directly is not uniform across the path.`
            : "The path is consistent in going to the person concerned rather than around him."
        }`,
      "The path contains no direct conversation with Prakash about the pattern. Since the exercise offers one at almost every decision point, the assessment reads this as avoidance of the conversation rather than lack of opportunity."
    ),
    area(
      "support",
      "Employee support and motivation",
      supportItems,
      (items) =>
        `Support or development appears at ${pageList(items.map((i) => i.page))}: ${asClause(items[0].actionLabel)}. ${
          supportItems.some((i) => i.tags.includes("joint_plan"))
            ? "Where it took the form of a dated plan rather than an offer of help, it became something both parties could be held to — which is the distinction that matters in practice."
            : "What the path does not yet show is that support converted into a dated commitment; an offer of help without one is difficult to act on."
        }`,
      "No decision in your path offered support, development or a route forward. He states in the scenario that his motivation has fallen and that a promotion discussion went nowhere; on the path taken, neither point was answered."
    ),
    area(
      "conflict",
      "Conflict and organisational expectations",
      orgItems,
      (items) =>
        `Where the individual's interest and the organisation's diverged — ${pageList(items.map((i) => i.page))} — your decisions ${
          orgItems.filter((i) => i.tags.includes("escalate")).length
            ? "generally held the organisational line, including under direct challenge."
            : orgItems.filter((i) => i.tags.includes("displace")).length
              ? "tended towards accommodation, including a move that transferred the issue rather than closing it."
              : "tended to give the employee's account the benefit of the doubt."
        } ${outcome.tone === "severe" || outcome.tone === "warn" ? `The ending at Page ${outcome.page} is the clearest evidence about how that balance played out.` : `The ending at Page ${outcome.page} suggests the balance was workable in this instance.`}`,
      "Your path did not reach a decision where the employee's interest and the organisation's clearly conflicted, so the assessment does not have the evidence to comment on how you resolve that tension."
    ),
  ];
}

/* ────────────────────────────────────────────────────────────────────────────
   Approach narrative (report section 2)
   ──────────────────────────────────────────────────────────────────────────── */

function buildApproachNarrative(
  evidence: EvidenceItem[],
  mix: { family: ApproachFamily; title: string; count: number }[],
  reasoning: ReasoningProfile
): DecisionAnalysis["approachNarrative"] {
  const primary = mix[0]?.family;
  const first = evidence.find((e) => !e.isJudgement);

  const problems = primary
    ? `Faced with a repeating pattern in a capable employee, your first instinct in this exercise was to ${FAMILY_META[primary].short}. ${first ? `At Page ${first.page} you ${asClause(first.actionLabel)}.` : ""} ${
        reasoning.quotes[0]
          ? `Your own note on that kind of decision reads: “${reasoning.quotes[0].text}”`
          : "No written reasoning accompanies the opening decision, so the intent behind it is read from the action alone."
      }`
    : "Too few decisions were recorded to describe how you approach a workplace problem of this kind.";

  const emphasis = reasoning.emphases[0];
  const interpreting = emphasis
    ? `Before acting, your reasoning returns most often to ${emphasis.label} (${pageList(emphasis.pages)}). ${
        reasoning.emphases[1]
          ? `${emphasis.label.charAt(0).toUpperCase()}${emphasis.label.slice(1)} and ${reasoning.emphases[1].label} together account for most of what you wrote, while ${
              REASON_FAMILIES.filter((f) => !reasoning.emphases.some((e) => e.key === f.key))
                .slice(0, 2)
                .map((f) => f.label)
                .join(" and ") || "other considerations"
            } appear in none of your notes.`
          : ""
      } What a participant writes about is the nearest available evidence of what they weighed; it is not proof of it, and the absence of a consideration from a note does not establish that it was absent from the thinking.`
    : "Without written reasoning, how you interpret a situation before acting cannot be established from this exercise. The actions themselves show what was decided, not what was weighed.";

  const tendencyDefs: {
    label: string;
    tags: ApproachTag[];
    note: (pages: number[]) => string;
    absent: string;
  }[] = [
    {
      label: "Investigate",
      tags: ["inquire", "evidence_review"],
      note: (pages) => `You established the position before responding to it at ${pageList(pages)}.`,
      absent: "No decision in the path was used to establish the facts before acting on them.",
    },
    {
      label: "Consult",
      tags: ["third_party"],
      note: (pages) => `You sought an account from colleagues at ${pageList(pages)} rather than from the employee.`,
      absent: "You did not route the enquiry through colleagues at any point.",
    },
    {
      label: "Confront",
      tags: ["confront", "escalate"],
      note: (pages) => `You took the matter up directly, including where it was contested, at ${pageList(pages)}.`,
      absent: "No decision in the path took the matter up as a direct challenge.",
    },
    {
      label: "Support",
      tags: ["support", "develop", "joint_plan"],
      note: (pages) => `You offered help, development or a plan at ${pageList(pages)}.`,
      absent: "No decision in the path offered support, development or a route forward.",
    },
    {
      label: "Enforce",
      tags: ["sanction", "standards"],
      note: (pages) => `You stated or applied a consequence at ${pageList(pages)}.`,
      absent: "No decision in the path set or applied a consequence.",
    },
    {
      label: "Defer",
      tags: ["avoid", "accommodate", "defer", "displace"],
      note: (pages) => `You allowed time, accepted the account as given, or moved the matter on at ${pageList(pages)}.`,
      absent: "No decision in the path deferred, accommodated or relocated the issue.",
    },
  ];

  const tendencyTable = tendencyDefs.map((def) => {
    const pages = tagPages(evidence, def.tags);
    const count = evidence.filter((e) => e.tags.some((t) => def.tags.includes(t))).length;
    return {
      label: def.label,
      observed:
        count >= 2
          ? ("Evidenced" as const)
          : count === 1
            ? ("Partly evidenced" as const)
            : ("Not evidenced" as const),
      note: count > 0 ? def.note(pages) : def.absent,
      pages,
    };
  });

  return { problems, interpreting, tendencyTable };
}

/* ────────────────────────────────────────────────────────────────────────────
   Reflections
   ──────────────────────────────────────────────────────────────────────────── */

function classifyText(text: string): { themes: ThemeKey[]; labels: string[] } {
  const themes: ThemeKey[] = [];
  const labels: string[] = [];
  REASON_FAMILIES.forEach((fam) => {
    if (fam.patterns.test(text)) {
      themes.push(fam.theme);
      labels.push(fam.label);
    }
  });
  return { themes: unique(themes), labels };
}

function buildReflectionLinks(
  answers: DecisionAnswers,
  learning: DecisionLearning,
  themes: ThemeFinding[],
  evidence: EvidenceItem[]
): ReflectionLink[] {
  const out: ReflectionLink[] = [];

  const themeByKey = new Map(themes.map((t) => [t.key, t]));

  const link = (
    source: ReflectionLink["source"],
    sourceLabel: string,
    text: string
  ): ReflectionLink | null => {
    const trimmed = text.trim();
    if (!trimmed) return null;
    const { themes: matched, labels } = classifyText(trimmed);

    if (matched.length === 0) {
      return {
        source,
        sourceLabel,
        text: trimmed,
        relation: "extends",
        connection:
          "This note does not map onto any of the behaviours the exercise was able to observe, so it stands on its own: it is your own addition to the record rather than something the path corroborates.",
        pages: [],
      };
    }

    // Find the strongest-signal theme among the matches.
    const candidates = matched
      .map((k) => themeByKey.get(k))
      .filter((t): t is ThemeFinding => Boolean(t));

    const gapTheme = candidates.find((t) => t.status === "Development area");
    const strengthTheme = candidates.find(
      (t) => t.status === "Consistently evidenced" || t.status === "Evidenced"
    );
    const untested = candidates.find(
      (t) => t.status === "Not evidenced in this path"
    );

    // A stable per-note variant keeps repeated findings from reading identically.
    const variant = trimmed.length % 3;

    if (gapTheme) {
      const pages = unique(gapTheme.gapNotes.map((n) => n.page));
      const supporting = evidence.find((e) => pages.includes(e.page));
      const openings = [
        `This goes to ${themeName(gapTheme.title)}, which is the thinnest part of your recorded path.`,
        `What you have written here lands on ${themeName(gapTheme.title)} — the one thing the path most clearly left unaddressed.`,
        `Read against the decisions you took, this note answers ${themeName(gapTheme.title)}, where the evidence is weakest.`,
      ];
      return {
        source,
        sourceLabel,
        text: trimmed,
        relation: "corroborated",
        connection: `${openings[variant]} ${supporting ? `At Page ${supporting.page} you ${asClause(supporting.actionLabel)}; the note is, in effect, the correction to that decision.` : `The note and the analysis of ${pageList(pages)} point the same way.`}`,
        pages,
      };
    }

    if (strengthTheme) {
      const pages = unique(strengthTheme.strengthNotes.map((n) => n.page));
      const openings = [
        `The path already shows this at ${pageList(pages)}, under ${themeName(strengthTheme.title)}.`,
        `This is not a new behaviour for you: ${themeName(strengthTheme.title)} is evidenced at ${pageList(pages)}.`,
        `Your decisions at ${pageList(pages)} already carry this, which is why it reads as consolidation rather than change.`,
      ];
      return {
        source,
        sourceLabel,
        text: trimmed,
        relation: "corroborated",
        connection: `${openings[variant]} Keeping it is less about acquiring the behaviour than about holding it in the situations where the path shows it lapsed.`,
        pages,
      };
    }

    if (untested) {
      const openings = [
        `This concerns ${themeName(untested.title)}, which your route never put to the test.`,
        `Nothing on your path reached a decision that would show ${themeName(untested.title)}, so this note goes beyond what the exercise observed.`,
        `${themeName(untested.title).charAt(0).toUpperCase()}${themeName(untested.title).slice(1)} was not exercised by the route you took, so this intention stands outside the evidence.`,
      ];
      return {
        source,
        sourceLabel,
        text: trimmed,
        relation: "extends",
        connection: `${openings[variant]} It is worth carrying forward and checking against your own work, rather than treating it as a finding of this assessment.`,
        pages: [],
      };
    }

    return {
      source,
      sourceLabel,
      text: trimmed,
      relation: "extends",
      connection: `Your note concerns ${labels[0]}. The path shows mixed evidence on it, so the note is best read as a commitment to consistency rather than to a new behaviour.`,
      pages: [],
    };
  };

  (answers.actionPoints || []).forEach((t, i) => {
    const l = link("action", `Action point ${i + 1} (Page 13)`, t || "");
    if (l) out.push(l);
  });

  if (answers.page22Text && answers.page22Text.trim()) {
    const trimmed = answers.page22Text.trim();
    const { labels } = classifyText(trimmed);
    out.push({
      source: "page22",
      sourceLabel: "What you told Prakash's Manager (Page 22)",
      text: trimmed,
      relation: "counterpoint",
      connection: `This is the only point in the exercise where you had to account for the situation to another manager. ${labels.length ? `What you chose to say centres on ${labels[0]}.` : "What you chose to say is the record of how you framed the handover."} It is worth setting against the fact that the lateness reappeared in the new department: the account given to a receiving manager is what determines whether the pattern is understood or inherited.`,
      pages: [21, 22],
    });
  }

  const sections: { key: "lp" | "kd" | "sd"; label: string }[] = [
    { key: "lp", label: "Learning point" },
    { key: "kd", label: "Keep doing" },
    { key: "sd", label: "Stop doing" },
  ];

  sections.forEach((sec) => {
    (learning[sec.key] || []).forEach((t, i) => {
      const l = link(sec.key, `${sec.label} ${i + 1}`, t || "");
      if (l) out.push(l);
    });
  });

  return out;
}

function buildReflectionSynthesis(
  links: ReflectionLink[],
  themes: ThemeFinding[],
  outcome: OutcomeProfile
): string {
  const corroborated = links.filter((l) => l.relation === "corroborated").length;
  const extending = links.filter((l) => l.relation === "extends").length;
  const total = links.length;

  if (total === 0) {
    return "No reflections were recorded, so this section rests on the decision path alone. The value of the exercise is largely in the comparison between what a participant decided and what they afterwards say they would change; without the second half, that comparison is not available.";
  }

  const topGap = themes.find((t) => t.status === "Development area");

  const parts: string[] = [];
  parts.push(
    `You recorded ${total} reflection${total === 1 ? "" : "s"}. Of these, ${corroborated} point at behaviour the recorded path also shows, and ${extending} go beyond what this exercise was able to observe.`
  );

  if (corroborated > extending) {
    parts.push(
      `The weight of your own reflections falls on the same ground as the analysis${topGap ? `, and particularly on ${themeName(topGap.title)}` : ""}. That agreement matters: a development priority a participant has identified independently is far more likely to be acted on than one supplied to them.`
    );
  } else if (extending > 0) {
    parts.push(
      `Most of your reflections reach beyond what the exercise observed. They are not contradicted by the path — they simply were not tested by it, and are best treated as intentions to verify in your own work rather than as findings of this assessment.`
    );
  }

  parts.push(
    `Read against the ending at Page ${outcome.page}, the question your reflections leave open is the practical one: which of them survives contact with the next live situation, and what will make the difference between a note recorded here and a decision taken differently in three months' time.`
  );

  return parts.join(" ");
}

/* ────────────────────────────────────────────────────────────────────────────
   Entry point
   ──────────────────────────────────────────────────────────────────────────── */

export function normaliseLearning(raw: unknown): DecisionLearning {
  const r = (raw || {}) as Record<string, unknown>;
  const pick = (...keys: string[]): string[] => {
    for (const k of keys) {
      const v = r[k];
      if (Array.isArray(v)) return v as string[];
    }
    return [];
  };
  const lp = pick("lp", "learn", "learning_points", "learningPoints");
  const kd = pick("kd", "keep", "keep_doing", "keepDoing");
  const sd = pick("sd", "stop", "stop_doing", "stopDoing");
  const three = (a: string[]): [string, string, string] => [
    String(a[0] || ""),
    String(a[1] || ""),
    String(a[2] || ""),
  ];
  return { lp: three(lp), kd: three(kd), sd: three(sd) };
}

export function buildDecisionAnalysis(
  answers: DecisionAnswers,
  endingOverride?: DecisionEnding | null,
  learningRaw?: unknown
): DecisionAnalysis {
  const ending: DecisionEnding =
    endingOverride || answers.ending || { page: 13, answer: null };

  const steps = answers.steps || [];
  const { nodes, backCount, abandonedBranches } = buildJourney(answers, ending);
  const evidence = collectEvidence(answers);

  const pagesVisited = unique([
    ...nodes.map((n) => n.page),
  ]);
  const allVisits = [...(answers.history || []), answers.current || ending.page];

  const decisionCount = steps.filter((s) => s.kind === "choice").length;
  const judgementCount = steps.filter(
    (s) => s.kind === "yn" && !isBackStep(s)
  ).length;

  const outcome = buildOutcome(ending);
  const mix = buildFamilyMix(evidence);
  const themes = buildThemes(evidence);
  const reasoning = buildReasoning(evidence);

  const journeyFacts = {
    nodes,
    pagesVisited: allVisits.length ? allVisits : pagesVisited,
    uniquePages: pagesVisited.length,
    decisionCount,
    backCount,
    judgementCount,
    abandonedBranches,
  };

  const primary = mix[0]?.family || "inquiring";
  const secondary = mix[1]?.family || null;
  const isMixed = Boolean(secondary && mix[1].count >= mix[0].count * 0.6);

  const headline = isMixed && secondary
    ? `A mixed approach: ${FAMILY_META[primary].title.toLowerCase()} alongside ${FAMILY_META[secondary].title.toLowerCase()}`
    : HEADLINES[primary];

  const subline =
    mix.length === 0
      ? `The exercise closed at Page ${ending.page}. Too few decisions were recorded to characterise an approach.`
      : `${journeyFacts.decisionCount} decision${journeyFacts.decisionCount === 1 ? "" : "s"} across ${journeyFacts.pagesVisited.length} pages, closing at Page ${ending.page} — ${outcome.title.toLowerCase()}.`;

  const interpretation = buildInterpretation(
    evidence,
    mix,
    themes,
    outcome,
    reasoning,
    journeyFacts
  );
  const tendencies = buildTendencies(evidence, backCount, reasoning);
  const usedQuotes = new Set<string>();
  const strengths = buildStrengths(
    evidence,
    themes,
    reasoning,
    backCount,
    outcome,
    usedQuotes
  );
  const reflections = buildReflections(evidence, themes, outcome, usedQuotes);
  const priorities = buildPriorities(themes, outcome, reasoning);
  const roadmap = buildRoadmap(priorities, outcome);
  const patterns = buildPatterns(evidence, journeyFacts);
  const turningPoints = buildTurningPoints(evidence, nodes, outcome);
  const people = buildPeople(evidence, themes, outcome);
  const peopleSynthesis = buildPeopleSynthesis(people, outcome, themes);
  const routesNotTaken = buildRoutesNotTaken(answers, evidence);
  const approachNarrative = buildApproachNarrative(evidence, mix, reasoning);

  const learning = normaliseLearning(
    learningRaw !== undefined ? learningRaw : answers.learning
  );
  const reflectionLinks = buildReflectionLinks(
    answers,
    learning,
    themes,
    evidence
  );
  const reflectionSynthesis = buildReflectionSynthesis(
    reflectionLinks,
    themes,
    outcome
  );

  const coverageNotes: string[] = [];
  if (decisionCount < 3)
    coverageNotes.push(
      `Only ${decisionCount} action choice${decisionCount === 1 ? " was" : "s were"} recorded. Patterns cannot be established from this few, and every statement about recurrence in this report is withheld accordingly.`
    );
  if (reasoning.recorded === 0)
    coverageNotes.push(
      "No written reasoning was recorded, so the analysis distinguishes what was decided but cannot speak to how it was weighed."
    );
  const untestedThemes = themes.filter(
    (t) => t.status === "Not evidenced in this path"
  );
  if (untestedThemes.length > 0)
    coverageNotes.push(
      `${untestedThemes.length} of ${themes.length} behavioural themes were not tested by the route you took: ${sentenceList(untestedThemes.map((t) => themeName(t.title)))}. They are reported as untested rather than as findings.`
    );

  const bestTheme = themes.find(
    (t) => t.status === "Consistently evidenced" || t.status === "Evidenced"
  );
  const worstTheme = themes.find((t) => t.status === "Development area");

  const managerialSummary = mix.length
    ? `On the evidence of this exercise you manage a difficult people situation primarily by ${FAMILY_META[primary].short}${isMixed && secondary ? `, with a secondary habit of ${FAMILY_META[secondary].short}` : ""}. ${
        bestTheme
          ? `It is strongest on ${themeName(bestTheme.title)}`
          : "It is not yet consistent enough for a reliable strength to be named"
      }, and most exposed on ${
        worstTheme
          ? themeName(worstTheme.title)
          : "whatever has to carry a decision over time once the conversation is over"
      }. The exercise shows one scenario handled once: it is a sample of judgement, not a measure of it.`
    : `Too little of the exercise was completed to describe a managerial approach. What is recorded is the route taken to Page ${ending.page}.`;

  return deepTidy<DecisionAnalysis>({
    journey: journeyFacts,
    outcome,
    profile: {
      primary,
      secondary,
      isMixed,
      mix,
      headline,
      subline,
      interpretation,
      tendencies,
      managerialSummary,
    },
    themes,
    strengths,
    reflections,
    priorities,
    roadmap,
    evidence,
    patterns,
    turningPoints,
    routesNotTaken,
    reasoning,
    people,
    peopleSynthesis,
    reflectionLinks,
    reflectionSynthesis,
    coverage: {
      sufficient: decisionCount >= 3,
      notes: coverageNotes,
    },
    approachNarrative,
  });
}
