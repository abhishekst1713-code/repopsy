import "server-only";
import { detectTheme, pickVariant, THEME_CLAUSES } from "./narrativeEngine";

// Report-only interpretive layer, built exclusively from data this tool
// actually captures in an attempt (phase times, per-number found-timestamps,
// case choices + justification text, learning reflection text). No
// population norms or external benchmarks — the only numeric comparison
// point is the exercise's own 10%-or-10-seconds band, reused verbatim from
// lib/coaching/scoring.ts.

export interface PhasePaceMetrics {
  avgIntervalMs: number | null;
  consistencyRatio: number | null; // stdDev/avg of inter-find intervals; lower = steadier
  firstFindLatencyMs: number | null;
  trend: "accelerating" | "decelerating" | "steady" | "insufficient-data";
}

export function computePaceMetrics(foundTimes: number[] | null | undefined): PhasePaceMetrics {
  const times = Array.isArray(foundTimes) ? foundTimes : [];

  if (times.length < 4) {
    return {
      avgIntervalMs: null,
      consistencyRatio: null,
      firstFindLatencyMs: times.length > 0 ? times[0] : null,
      trend: "insufficient-data",
    };
  }

  const intervals: number[] = times.map((t, i) => (i === 0 ? t - 0 : t - times[i - 1]));

  const avg = intervals.reduce((sum, v) => sum + v, 0) / intervals.length;
  const variance = intervals.reduce((sum, v) => sum + (v - avg) ** 2, 0) / intervals.length;
  const stdDev = Math.sqrt(variance);
  const consistencyRatio = avg > 0 ? stdDev / avg : null;

  const halfSize = Math.floor(intervals.length / 2);
  const firstHalf = intervals.slice(0, halfSize);
  const secondHalf = intervals.slice(intervals.length - halfSize);
  const firstHalfAvg = firstHalf.reduce((sum, v) => sum + v, 0) / firstHalf.length;
  const secondHalfAvg = secondHalf.reduce((sum, v) => sum + v, 0) / secondHalf.length;

  let trend: PhasePaceMetrics["trend"];
  if (secondHalfAvg <= firstHalfAvg * 0.85) {
    trend = "accelerating";
  } else if (secondHalfAvg >= firstHalfAvg * 1.15) {
    trend = "decelerating";
  } else {
    trend = "steady";
  }

  return {
    avgIntervalMs: avg,
    consistencyRatio,
    firstFindLatencyMs: times[0],
    trend,
  };
}

export type GuidanceProfile =
  | "guidance-accelerated"
  | "high-independence"
  | "independent-preferring"
  | "incomplete";

export interface GuidanceResponseResult {
  profile: GuidanceProfile;
  speedImprovementPct: number | null; // positive = phase 2 faster
  consistencyDeltaPct: number | null; // positive = phase 2 steadier
}

export function computeGuidanceResponse(
  p1Secs: number,
  p2Secs: number,
  p1Complete: boolean,
  p2Complete: boolean,
  p1Pace: PhasePaceMetrics,
  p2Pace: PhasePaceMetrics
): GuidanceResponseResult {
  if (!p1Complete || !p2Complete) {
    return { profile: "incomplete", speedImprovementPct: null, consistencyDeltaPct: null };
  }

  const band = Math.max(10, Math.round(p1Secs * 0.1));
  const diffSecs = p1Secs - p2Secs;
  const speedImprovementPct = p1Secs > 0 ? Math.round((diffSecs / p1Secs) * 100) : null;

  let profile: GuidanceProfile;
  if (Math.abs(diffSecs) <= band) {
    profile = "high-independence";
  } else if (diffSecs > band) {
    profile = "guidance-accelerated";
  } else {
    profile = "independent-preferring";
  }

  let consistencyDeltaPct: number | null = null;
  if (
    p1Pace.consistencyRatio !== null &&
    p2Pace.consistencyRatio !== null &&
    p1Pace.consistencyRatio > 0
  ) {
    consistencyDeltaPct = Math.round(
      ((p1Pace.consistencyRatio - p2Pace.consistencyRatio) / p1Pace.consistencyRatio) * 100
    );
  }

  return { profile, speedImprovementPct, consistencyDeltaPct };
}

export type JudgmentTendency =
  | "coaching-leaning"
  | "counseling-leaning"
  | "integrative"
  | "balanced";

export interface JudgmentProfile {
  nCoach: number;
  nCounsel: number;
  nBoth: number;
  tendency: JudgmentTendency;
}

export function computeJudgmentProfile(choices: ("c" | "s" | "b")[]): JudgmentProfile {
  let nCoach = 0;
  let nCounsel = 0;
  let nBoth = 0;

  for (const choice of choices) {
    if (choice === "c") nCoach++;
    else if (choice === "s") nCounsel++;
    else if (choice === "b") nBoth++;
  }

  let tendency: JudgmentTendency;
  if (nCoach >= 3) {
    tendency = "coaching-leaning";
  } else if (nCounsel >= 3) {
    tendency = "counseling-leaning";
  } else if (nBoth >= 2) {
    tendency = "integrative";
  } else {
    tendency = "balanced";
  }

  return { nCoach, nCounsel, nBoth, tendency };
}

export interface DimensionScore {
  key:
    | "independent-execution"
    | "guidance-responsiveness"
    | "pace-consistency"
    | "diagnostic-clarity"
    | "reflective-capacity";
  label: string;
  score: number | null; // null = insufficient data
  band: "Strong" | "Moderate" | "Developing" | null; // Strong >=75, Moderate 50-74, Developing <50
  insufficientReason?: string | null; // why score is null, when it's due to a data-quality issue rather than missing input
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function bandFor(score: number | null): "Strong" | "Moderate" | "Developing" | null {
  if (score === null) return null;
  if (score >= 75) return "Strong";
  if (score >= 50) return "Moderate";
  return "Developing";
}

export function computeDimensionScores(input: {
  p1Secs: number;
  p2Secs: number;
  p1Complete: boolean;
  p2Complete: boolean;
  p1Found: number;
  p1Pace: PhasePaceMetrics;
  p2Pace: PhasePaceMetrics;
  guidance: GuidanceResponseResult;
  avgJustificationWords: number;
  avgLearningWords: number;
  justificationIssue?: string | null;
  learningIssue?: string | null;
}): DimensionScore[] {
  const {
    p1Secs,
    p1Complete,
    p1Found,
    p1Pace,
    p2Pace,
    guidance,
    avgJustificationWords,
    avgLearningWords,
    justificationIssue,
    learningIssue,
  } = input;

  const independentExecution = p1Complete
    ? clamp(Math.round(100 - (p1Secs / 600) * 60), 40, 100)
    : Math.round((p1Found / 60) * 40);

  const guidanceResponsiveness =
    guidance.speedImprovementPct === null
      ? null
      : clamp(Math.round(50 + guidance.speedImprovementPct * 1.5), 0, 100);

  const consistencyValues = [p1Pace.consistencyRatio, p2Pace.consistencyRatio].filter(
    (v): v is number => v !== null
  );
  const paceConsistency =
    consistencyValues.length === 0
      ? null
      : clamp(
          Math.round(
            (1 - consistencyValues.reduce((sum, v) => sum + v, 0) / consistencyValues.length) * 100
          ),
          0,
          100
        );

  // Word count is only a meaningful proxy for reasoning/reflection depth when
  // the responses are actually distinct from one another. When the same text
  // was reused across fields (see justificationIssue/learningIssue), scoring
  // by word count would reward repetition rather than penalize it — so the
  // score is withheld instead of manufactured.
  const diagnosticClarity = justificationIssue ? null : clamp(Math.round(avgJustificationWords * 4), 20, 100);
  const reflectiveCapacity = learningIssue ? null : clamp(Math.round(avgLearningWords * 4), 20, 100);

  return [
    {
      key: "independent-execution",
      label: "Independent Execution",
      score: independentExecution,
      band: bandFor(independentExecution),
    },
    {
      key: "guidance-responsiveness",
      label: "Guidance Responsiveness",
      score: guidanceResponsiveness,
      band: bandFor(guidanceResponsiveness),
    },
    {
      key: "pace-consistency",
      label: "Pace Consistency",
      score: paceConsistency,
      band: bandFor(paceConsistency),
    },
    {
      key: "diagnostic-clarity",
      label: "Diagnostic Clarity",
      score: diagnosticClarity,
      band: bandFor(diagnosticClarity),
      insufficientReason: diagnosticClarity === null ? justificationIssue : null,
    },
    {
      key: "reflective-capacity",
      label: "Reflective Capacity",
      score: reflectiveCapacity,
      band: bandFor(reflectiveCapacity),
      insufficientReason: reflectiveCapacity === null ? learningIssue : null,
    },
  ];
}

export interface ArchetypeResult {
  name: string;
  description: string; // 1-2 sentences, composed from guidanceProfile + judgmentTendency
}

const ARCHETYPE_BASE: Record<GuidanceProfile, { name: string; base: string }> = {
  "guidance-accelerated": {
    name: "The Guided Accelerator",
    base: "You perform markedly faster once direction is given — clear guidance measurably changes your output.",
  },
  "high-independence": {
    name: "The Self-Directed Operator",
    base: "You perform nearly as fast on your own as you do with guidance — your need for external direction on this kind of task is low.",
  },
  "independent-preferring": {
    name: "The Independent Closer",
    base: "Unusually, you moved faster without guidance than with it — worth treating as a prompt for reflection rather than a fixed trait.",
  },
  incomplete: {
    name: "Incomplete Attempt",
    base: "One or both phases weren't completed, so a guidance-response pattern can't be established from this attempt.",
  },
};

export const JUDGMENT_TENDENCY_NARRATIVE: Record<JudgmentTendency, string> = {
  "coaching-leaning":
    " You also tend to default toward developmental, capability-building responses in ambiguous people situations.",
  "counseling-leaning":
    " You also tend to default toward direct, corrective responses in ambiguous people situations.",
  integrative:
    " You also show comfort holding both developmental and corrective responses at once, rather than reducing situations to a single lever.",
  balanced: " You also show a fairly even mix of developmental and corrective responses across situations.",
};

export function computeArchetype(
  guidanceProfile: GuidanceProfile,
  tendency: JudgmentTendency
): ArchetypeResult {
  const base = ARCHETYPE_BASE[guidanceProfile];
  const description =
    guidanceProfile === "incomplete"
      ? base.base
      : base.base + JUDGMENT_TENDENCY_NARRATIVE[tendency];
  return { name: base.name, description };
}

function truncateToWordBoundary(text: string, maxLen: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxLen) return trimmed;
  const sliced = trimmed.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(" ");
  const base = lastSpace > 0 ? sliced.slice(0, lastSpace) : sliced;
  return `${base}…`;
}

// Keyword-reactive case commentary (Rule 3): scans the justification for theme
// keywords first, and when found, works the actual matched snippet into the
// sentence — so it reads like someone looked at what was written, not just
// the multiple-choice selection. Falls back to a "beyond a quick label" read
// for longer untagged justifications, or the plain choice-framing sentence
// for short ones. `seed`/`caseId` pick a deterministic-per-person theme-clause
// variant (see narrativeEngine.ts).
export function caseCommentary(
  choice: "c" | "s" | "b",
  name: string,
  justification: string,
  seed: number,
  caseId: number
): string {
  const quote = truncateToWordBoundary(justification, 150);

  const choiceFraming = (() => {
    if (choice === "c") {
      return `For ${name}, you chose Coaching. In your own words: "${quote}" — this reads as treating the situation as a capability- or confidence-building moment rather than a problem needing correction.`;
    }
    if (choice === "s") {
      return `For ${name}, you chose Counseling. In your own words: "${quote}" — this reads as treating the situation as one needing direct support or correction rather than skill development.`;
    }
    return `For ${name}, you chose Both. In your own words: "${quote}" — this reads as holding the situation's complexity rather than reducing it to a single lever — seeing room for both support and correction at once.`;
  })();

  const match = detectTheme(justification);
  if (match) {
    const clauseTemplate = pickVariant(THEME_CLAUSES[match.theme], seed, 10 + caseId);
    const clause = clauseTemplate.replace("{snippet}", match.snippet);
    return `${choiceFraming} ${clause}`;
  }

  const words = justification.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 20) {
    const lead = words.slice(0, 15).join(" ");
    return `Your reasoning here went beyond a quick label — "${lead}…" shows you were weighing specifics, not just picking a category.`;
  }

  return choiceFraming;
}
