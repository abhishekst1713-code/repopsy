// Influencing Tactics — report analysis engine.
//
// This module derives everything the redesigned middle pages of the report show.
// It is deterministic and rule-based: no model calls, no randomness, no stored
// narrative. Given the same 66 ratings it always produces the same report.
//
// It deliberately does NOT touch ./scoring.ts. That module is what the submit
// route writes to the database and what scripts/check-scoring.ts pins, so its
// raw sums, highest/lowest picks and flexI/flexII stay exactly as they were.
// Everything here is computed alongside it, from the stored answers.
//
// Why a second layer exists at all is documented in SCORING_NOTES below and
// surfaced to the reader on the score-analysis page: the stored sums are not
// comparable across tactics, because the seven tactics are measured by
// different numbers of statements (2 to 7).
import "server-only";
import {
  TACTIC_ORDER,
  TACTIC_GROUPS,
  TACTIC_LABELS,
  type TacticKey,
} from "./groups";
import { INFLUENCING_STATEMENTS, RATING_LABELS } from "./questions";
import { PROFILE_TICKS } from "./profileTicks";
import { buildInterpretation, type Interpretation } from "./interpretation";
import {
  TACTIC_PROFILES,
  PAIR_TENSIONS,
  DEVELOPMENT_ACTIONS,
  SCENARIO_LIBRARY,
} from "./tacticContent";

export type Band = "high" | "moderate" | "low";
export type Level = "very high" | "high" | "moderate" | "low" | "very low";
export type Magnitude = "marked" | "moderate" | "slight" | "none";
export type Direction = "up" | "down" | "flat";

/** Tactics that work by giving the other person a reason to agree. */
export const PERSUASION_TACTICS: TacticKey[] = ["Friendliness", "Bargaining", "Reason", "Coalition"];
/** Tactics that work by raising the cost of refusing. */
export const PRESSURE_TACTICS: TacticKey[] = ["Assertiveness", "Sanctions", "HigherAuthority"];
/** Tactics whose leverage is a consequence the other person did not agree to. */
export const COERCIVE_TACTICS: TacticKey[] = ["Sanctions"];

export interface ItemEvidence {
  /** 1-based statement number, as printed on the answer sheet. */
  q: number;
  text: string;
  rI: number;
  rII: number;
  /** rII - rI */
  delta: number;
  labelI: string;
  labelII: string;
}

export interface TacticAnalysis {
  key: TacticKey;
  label: string;
  items: number[];
  itemCount: number;
  /** Raw sum, exactly as scoring.ts computes it. */
  rawI: number;
  rawII: number;
  maxRaw: number;
  /** Raw sum divided by the number of statements: a mean rating on the same
   *  1-5 scale the respondent answered on. This is the figure that is safe
   *  to compare across tactics. */
  meanI: number;
  meanII: number;
  deltaMean: number;
  /** 1 = highest mean rating. Competition ranking, so ties share a rank. */
  rankI: number;
  rankII: number;
  tiedI: boolean;
  tiedII: boolean;
  /** rankI - rankII. Positive = moved up the order under resistance. */
  rankShift: number;
  bandI: Band;
  bandII: Band;
  levelI: Level;
  levelII: Level;
  magnitude: Magnitude;
  direction: Direction;
  evidence: ItemEvidence[];
  /** Highest-rated statement in column I (ties broken by statement number). */
  topI: ItemEvidence;
  topII: ItemEvidence;
  lowI: ItemEvidence;
  /** Largest absolute I -> II change within this tactic, if any item moved. */
  biggestShift: ItemEvidence | null;
  /** Highest minus lowest rating inside the tactic. */
  withinSpreadI: number;
  withinSpreadII: number;
  /** Smallest mean change one rating point can produce: 1 / itemCount. */
  resolution: number;
  isPressure: boolean;
  isCoercive: boolean;
}

export interface Finding {
  id: string;
  title: string;
  /** What the ratings show, in behavioural terms. */
  observation: string;
  /** The figures behind the observation, rendered small and separately so the
   *  reading above is about behaviour rather than arithmetic. */
  metrics: string;
  /** Statements that support it, quoted on the page. */
  evidence: ItemEvidence[];
  /** A reading of the observation, offered as one possibility. */
  interpretation: string;
  /** What it could mean at work. */
  implication: string;
  /** What this evidence cannot settle. */
  uncertainty: string;
  /** Something to try. */
  application: string;
}

export interface ExecutiveSummary {
  profileLine: string;
  leadILine: string;
  leadIMetric: string;
  leadIILine: string;
  leadIIMetric: string;
  keyDifference: string;
  keyDifferenceMetric: string;
  strength: string;
  tradeOff: string;
  implication: string;
  developmentPriority: string;
}

export interface RoadmapWeek {
  week: string;
  focus: string;
  action: string;
  indicator: string;
}

export interface DevelopmentPlan {
  priorityTactic: TacticAnalysis;
  priorityRationale: string;
  /** Behaviours the ratings suggest are already available to lean on. */
  leanOn: string[];
  /** Behaviours to watch, phrased as trade-offs rather than faults. */
  watchFor: string[];
  roadmap: RoadmapWeek[];
  reflection: string[];
}

export interface Scenario {
  title: string;
  situation: string;
  likelyMove: string;
  evidenceNote: string;
  alternative: string;
}

export interface DataQuality {
  complete: boolean;
  missingI: number[];
  missingII: number[];
  /** Every statement given the same rating in a column. */
  flatI: boolean;
  flatII: boolean;
  /** No statement changed at all between the two columns. */
  identicalColumns: boolean;
  cautions: string[];
  /** True when the profile is too flat for rank talk to carry weight. */
  weakDifferentiationI: boolean;
  weakDifferentiationII: boolean;
}

export interface InfluencingAnalysis {
  tactics: TacticAnalysis[];
  byKey: Record<TacticKey, TacticAnalysis>;
  byMeanI: TacticAnalysis[];
  byMeanII: TacticAnalysis[];
  leadI: TacticAnalysis[];
  leadII: TacticAnalysis[];
  trailI: TacticAnalysis[];
  trailII: TacticAnalysis[];
  leadChanged: boolean;
  overallMeanI: number;
  overallMeanII: number;
  rangeI: number;
  rangeII: number;
  breadthI: number;
  breadthII: number;
  pressureI: number;
  pressureII: number;
  pressureDelta: number;
  persuasionI: number;
  persuasionII: number;
  persuasionDelta: number;
  movers: TacticAnalysis[];
  risers: TacticAnalysis[];
  fallers: TacticAnalysis[];
  steady: TacticAnalysis[];
  findings: Finding[];
  summary: ExecutiveSummary;
  /** Constructs read on top of the descriptive figures: profile shape, tactic
   *  families, influence style, escalation pattern and per-tactic precision. */
  interpretation: Interpretation;
  scenarios: Scenario[];
  development: DevelopmentPlan;
  dataQuality: DataQuality;
  /** The figures the stored scoring produced, kept so the report can show them. */
  legacy: {
    highestI: TacticKey | null;
    highestII: TacticKey | null;
    lowestI: TacticKey | null;
    lowestII: TacticKey | null;
    flexI: number;
    flexII: number;
  };
}

// ---------------------------------------------------------------------------
// Reference bands
// ---------------------------------------------------------------------------

/**
 * The paper profile sheet this instrument ships with (reproduced in
 * profileTicks.ts) prints two dotted reference lines in every tactic column.
 * They are the instrument's own cut-points between a high, middle and low
 * result for that tactic — and they sit at different raw values per tactic
 * precisely because the raw sums are not on a common scale. Deriving them
 * from the tick data rather than retyping them keeps the two in step.
 */
export function deriveReferenceBands(tactic: string): { high: number; low: number } {
  const ticks = PROFILE_TICKS[tactic] || [];
  const cuts: number[] = [];
  for (let i = 0; i < ticks.length; i++) {
    const label = ticks[i].label || "";
    if (!label.includes("..")) continue;
    if (ticks[i].val !== null) {
      cuts.push(ticks[i].val as number);
      continue;
    }
    // Dotted line drawn between two numbered rows: the cut sits midway.
    let above: number | null = null;
    let below: number | null = null;
    for (let j = i - 1; j >= 0; j--) {
      if (ticks[j].val !== null) { above = ticks[j].val as number; break; }
    }
    for (let j = i + 1; j < ticks.length; j++) {
      if (ticks[j].val !== null) { below = ticks[j].val as number; break; }
    }
    if (above !== null && below !== null) cuts.push((above + below) / 2);
  }
  // Ticks run high to low, so the first dotted line is the upper cut.
  return { high: cuts[0] ?? Infinity, low: cuts[1] ?? -Infinity };
}

export const REFERENCE_BANDS: Record<TacticKey, { high: number; low: number }> =
  TACTIC_ORDER.reduce((acc, k) => {
    acc[k] = deriveReferenceBands(k);
    return acc;
  }, {} as Record<TacticKey, { high: number; low: number }>);

function bandFor(key: TacticKey, raw: number): Band {
  const { high, low } = REFERENCE_BANDS[key];
  if (raw >= high) return "high";
  if (raw >= low) return "moderate";
  return "low";
}

/** Scale-anchored level, read straight off the rating labels the respondent saw. */
function levelFor(m: number): Level {
  if (m >= 4.25) return "very high";
  if (m >= 3.5) return "high";
  if (m >= 2.5) return "moderate";
  if (m >= 1.75) return "low";
  return "very low";
}

/** Plain-language gloss for a mean rating, tied to the scale's own anchors. */
export function anchorFor(m: number): string {
  if (m >= 4.5) return "almost always";
  if (m >= 3.5) return "frequently";
  if (m >= 2.5) return "occasionally";
  if (m >= 1.5) return "seldom";
  return "never or almost never";
}

function magnitudeFor(delta: number): Magnitude {
  const d = Math.abs(delta);
  if (d >= 0.8) return "marked";
  if (d >= 0.4) return "moderate";
  if (d >= 0.2) return "slight";
  return "none";
}

const round2 = (n: number) => Math.round(n * 100) / 100;
export const fmt = (n: number) => n.toFixed(2);
export const signed = (n: number) => (n > 0 ? `+${n.toFixed(2)}` : n.toFixed(2));

// ---------------------------------------------------------------------------
// Scoring audit — the findings below are shown to the reader on the score page.
// ---------------------------------------------------------------------------

export interface ScoringNote {
  title: string;
  kind: "defect" | "limitation";
  text: string;
}

export const SCORING_NOTES: ScoringNote[] = [
  {
    title: "Raw tactic totals are not comparable with one another",
    kind: "limitation",
    text:
      "The seven tactics are measured by different numbers of statements: Assertiveness by 7, Friendliness by 6, Bargaining and Sanctions by 5 each, Reason and Higher Authority by 4 each, and Coalition by only 2. A total out of 35 and a total out of 10 cannot be ranked against each other. Every cross-tactic comparison in this report therefore uses the mean rating per statement, on the same 1–5 scale you answered on. Raw totals are shown in full and unchanged.",
  },
  {
    title: "Coalition, Reason and Higher Authority are measured thinly",
    kind: "limitation",
    text:
      "Coalition rests on 2 statements, and Reason and Higher Authority on 4 each. One rating point moves the Coalition mean by 0.50 and the Reason mean by 0.25, against 0.14 for Assertiveness. Small differences involving these tactics are less dependable than the same difference elsewhere, and this report flags them where they affect a conclusion.",
  },
  {
    title: "The stored ‘flexibility’ figure measures spread, not flexibility",
    kind: "defect",
    text:
      "The flexibility percentage held in your record is the standard deviation of the seven raw totals divided by the largest of them. That measures how uneven the totals are — and because the totals carry different maximums, it stays above zero even for someone who rates every statement identically (it returns 21% for an all-1s and an all-5s answer sheet alike). Across 20,000 simulated response sets it never rose above 34%, so its own thresholds for ‘moderately flexible’ (above 40%) and ‘highly flexible’ (above 70%) are unreachable and every respondent is labelled ‘relatively rigid’. This report does not use it to judge adaptability; it reports the breadth of your repertoire directly instead.",
  },
  {
    title: "The highest and lowest tactic in the stored record follow statement counts",
    kind: "defect",
    text:
      "Because the stored record picks the highest and lowest tactic by raw total, Assertiveness came out highest for 62% of 20,000 simulated response sets and Coalition came out lowest for 88% of them — before any respondent's answers were taken into account. Coalition can never be the highest-scoring tactic at all unless almost every other answer is near the floor. The leading and trailing tactics named in this report are ranked on mean rating per statement instead, so they follow your answers rather than the length of each statement group.",
  },
];

// ---------------------------------------------------------------------------
// Core computation
// ---------------------------------------------------------------------------

function readColumn(raw: unknown): { values: (number | null)[]; missing: number[] } {
  const values: (number | null)[] = [];
  const missing: number[] = [];
  const src = raw as number[] | Record<string, unknown> | undefined;
  for (let i = 0; i < 33; i++) {
    let v: unknown;
    if (Array.isArray(src)) v = src[i];
    else if (src && typeof src === "object") {
      const o = src as Record<string, unknown>;
      v = o[i] ?? o[String(i)] ?? o[i + 1] ?? o[String(i + 1)];
    }
    const n = Number(v);
    if (Number.isInteger(n) && n >= 1 && n <= 5) values.push(n);
    else { values.push(null); missing.push(i + 1); }
  }
  return { values, missing };
}

/** Competition ranking on a descending key, so equal values share a rank. */
function rankDesc<T>(rows: T[], key: (r: T) => number): Map<T, { rank: number; tied: boolean }> {
  const sorted = rows.slice().sort((a, b) => key(b) - key(a));
  const out = new Map<T, { rank: number; tied: boolean }>();
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && key(sorted[j + 1]) === key(sorted[i])) j++;
    const tied = j > i;
    for (let k = i; k <= j; k++) out.set(sorted[k], { rank: i + 1, tied });
    i = j + 1;
  }
  return out;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

const list = (xs: string[]) =>
  xs.length <= 1 ? xs[0] ?? "" : xs.length === 2 ? `${xs[0]} and ${xs[1]}` : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

const names = (ts: TacticAnalysis[]) => list(ts.map((t) => t.label));

/** A short quotation of a statement, trimmed to fit a report line. */
export function quote(e: ItemEvidence, max = 120): string {
  const t = (e.text || "").replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
}

type Base = Omit<
  InfluencingAnalysis,
  "findings" | "summary" | "scenarios" | "development" | "interpretation"
>;

export function buildInfluencingAnalysis(
  answers: unknown,
  legacy: InfluencingAnalysis["legacy"]
): InfluencingAnalysis {
  const a = (answers || {}) as { I?: unknown; II?: unknown };
  const colI = readColumn(a.I);
  const colII = readColumn(a.II);

  // A missing rating is treated as absent, not as zero: a tactic's mean is
  // taken over the statements that were actually answered, and the gap is
  // reported on the page rather than silently filled in.
  const tactics: TacticAnalysis[] = TACTIC_ORDER.map((key) => {
    const items = TACTIC_GROUPS[key];
    const evidence: ItemEvidence[] = items.map((q) => {
      const rI = colI.values[q - 1];
      const rII = colII.values[q - 1];
      return {
        q,
        text: INFLUENCING_STATEMENTS[q - 1] ?? `Statement ${q}`,
        rI: rI ?? 0,
        rII: rII ?? 0,
        delta: (rII ?? 0) - (rI ?? 0),
        labelI: rI ? RATING_LABELS[rI as 1 | 2 | 3 | 4 | 5] : "Not rated",
        labelII: rII ? RATING_LABELS[rII as 1 | 2 | 3 | 4 | 5] : "Not rated",
      };
    });

    const vI = items.map((q) => colI.values[q - 1]).filter((v): v is number => v !== null);
    const vII = items.map((q) => colII.values[q - 1]).filter((v): v is number => v !== null);
    const rawI = vI.reduce((s, v) => s + v, 0);
    const rawII = vII.reduce((s, v) => s + v, 0);
    const meanI = round2(avg(vI));
    const meanII = round2(avg(vII));

    const answeredI = evidence.filter((e) => e.rI > 0);
    const answeredII = evidence.filter((e) => e.rII > 0);
    const topI = answeredI.slice().sort((x, y) => y.rI - x.rI || x.q - y.q)[0] ?? evidence[0];
    const topII = answeredII.slice().sort((x, y) => y.rII - x.rII || x.q - y.q)[0] ?? evidence[0];
    const lowI = answeredI.slice().sort((x, y) => x.rI - y.rI || x.q - y.q)[0] ?? evidence[0];
    const moved = evidence
      .filter((e) => e.rI > 0 && e.rII > 0 && e.delta !== 0)
      .sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta) || x.q - y.q);

    const deltaMean = round2(meanII - meanI);
    const t: TacticAnalysis = {
      key,
      label: TACTIC_LABELS[key],
      items,
      itemCount: items.length,
      rawI,
      rawII,
      maxRaw: items.length * 5,
      meanI,
      meanII,
      deltaMean,
      rankI: 0,
      rankII: 0,
      tiedI: false,
      tiedII: false,
      rankShift: 0,
      bandI: bandFor(key, rawI),
      bandII: bandFor(key, rawII),
      levelI: levelFor(meanI),
      levelII: levelFor(meanII),
      magnitude: magnitudeFor(deltaMean),
      direction: deltaMean > 0.05 ? "up" : deltaMean < -0.05 ? "down" : "flat",
      evidence,
      topI,
      topII,
      lowI,
      biggestShift: moved[0] ?? null,
      withinSpreadI: answeredI.length ? Math.max(...answeredI.map((e) => e.rI)) - Math.min(...answeredI.map((e) => e.rI)) : 0,
      withinSpreadII: answeredII.length ? Math.max(...answeredII.map((e) => e.rII)) - Math.min(...answeredII.map((e) => e.rII)) : 0,
      resolution: round2(1 / items.length),
      isPressure: PRESSURE_TACTICS.includes(key),
      isCoercive: COERCIVE_TACTICS.includes(key),
    };
    return t;
  });

  const rkI = rankDesc(tactics, (t) => t.meanI);
  const rkII = rankDesc(tactics, (t) => t.meanII);
  for (const t of tactics) {
    const x = rkI.get(t)!;
    const y = rkII.get(t)!;
    t.rankI = x.rank;
    t.tiedI = x.tied;
    t.rankII = y.rank;
    t.tiedII = y.tied;
    t.rankShift = x.rank - y.rank;
  }

  const byKey = tactics.reduce((acc, t) => { acc[t.key] = t; return acc; }, {} as Record<TacticKey, TacticAnalysis>);
  const ord = (t: TacticAnalysis) => TACTIC_ORDER.indexOf(t.key);
  const byMeanI = tactics.slice().sort((x, y) => y.meanI - x.meanI || ord(x) - ord(y));
  const byMeanII = tactics.slice().sort((x, y) => y.meanII - x.meanII || ord(x) - ord(y));
  const leadI = tactics.filter((t) => t.rankI === 1).sort((x, y) => ord(x) - ord(y));
  const leadII = tactics.filter((t) => t.rankII === 1).sort((x, y) => ord(x) - ord(y));
  const worstI = Math.max(...tactics.map((t) => t.rankI));
  const worstII = Math.max(...tactics.map((t) => t.rankII));
  const trailI = tactics.filter((t) => t.rankI === worstI).sort((x, y) => ord(x) - ord(y));
  const trailII = tactics.filter((t) => t.rankII === worstII).sort((x, y) => ord(x) - ord(y));

  const meansI = tactics.map((t) => t.meanI);
  const meansII = tactics.map((t) => t.meanII);
  const rangeI = round2(Math.max(...meansI) - Math.min(...meansI));
  const rangeII = round2(Math.max(...meansII) - Math.min(...meansII));

  const sub = (keys: TacticKey[], col: "meanI" | "meanII") => round2(avg(keys.map((k) => byKey[k][col])));
  const pressureI = sub(PRESSURE_TACTICS, "meanI");
  const pressureII = sub(PRESSURE_TACTICS, "meanII");
  const persuasionI = sub(PERSUASION_TACTICS, "meanI");
  const persuasionII = sub(PERSUASION_TACTICS, "meanII");

  const movers = tactics.slice().sort((x, y) => Math.abs(y.deltaMean) - Math.abs(x.deltaMean) || ord(x) - ord(y));

  const allI = colI.values.filter((v): v is number => v !== null);
  const allII = colII.values.filter((v): v is number => v !== null);
  const flatI = allI.length > 1 && new Set(allI).size === 1;
  const flatII = allII.length > 1 && new Set(allII).size === 1;
  const identicalColumns = colI.values.every((v, i) => v === colII.values[i]);

  const missingCount = colI.missing.length + colII.missing.length;
  const cautions: string[] = [];
  if (missingCount > 0) {
    cautions.push(
      `${missingCount} rating${missingCount === 1 ? " was" : "s were"} missing or outside the 1–5 range and ${missingCount === 1 ? "has" : "have"} been excluded. Means for the affected tactics are taken over the statements that were answered, so those figures rest on less evidence than the rest.`
    );
  }
  if (flatI) cautions.push("Every statement in Column I carries the same rating, so Column I cannot distinguish between tactics at all. The initial-approach ranking in this report should not be read as a preference.");
  if (flatII) cautions.push("Every statement in Column II carries the same rating, so Column II cannot distinguish between tactics.");
  if (identicalColumns && !flatI) cautions.push("Column II repeats Column I statement for statement. No change under resistance can be observed from these answers, and the resistance analysis is correspondingly limited.");
  if (rangeI < 0.5 && !flatI) cautions.push(`Your seven Column I means span only ${fmt(rangeI)} of a rating point. At that spread the order of tactics is not a meaningful ranking: read the leading tactic as marginally ahead, not as a dominant style.`);
  if (rangeII < 0.5 && !flatII) cautions.push(`Your seven Column II means span only ${fmt(rangeII)} of a rating point, so the resistance ranking is similarly weakly differentiated.`);

  const dataQuality: DataQuality = {
    complete: missingCount === 0,
    missingI: colI.missing,
    missingII: colII.missing,
    flatI,
    flatII,
    identicalColumns,
    cautions,
    weakDifferentiationI: rangeI < 0.5,
    weakDifferentiationII: rangeII < 0.5,
  };

  const base: Base = {
    tactics,
    byKey,
    byMeanI,
    byMeanII,
    leadI,
    leadII,
    trailI,
    trailII,
    leadChanged: leadI[0].key !== leadII[0].key,
    overallMeanI: round2(avg(allI)),
    overallMeanII: round2(avg(allII)),
    rangeI,
    rangeII,
    breadthI: tactics.filter((t) => t.meanI >= 3).length,
    breadthII: tactics.filter((t) => t.meanII >= 3).length,
    pressureI,
    pressureII,
    pressureDelta: round2(pressureII - pressureI),
    persuasionI,
    persuasionII,
    persuasionDelta: round2(persuasionII - persuasionI),
    movers,
    risers: movers.filter((t) => t.deltaMean >= 0.2),
    fallers: movers.filter((t) => t.deltaMean <= -0.2),
    steady: movers.filter((t) => Math.abs(t.deltaMean) < 0.2),
    dataQuality,
    legacy,
  };

  const findings = buildFindings(base);
  const core = {
    ...base,
    findings,
    summary: buildSummary(base, findings),
    scenarios: buildScenarios(base),
    development: buildDevelopment(base),
  };
  // The interpretation layer reads the finished descriptive analysis, so it is
  // built last and folded in.
  return { ...core, interpretation: buildInterpretation(core) };
}

// ---------------------------------------------------------------------------
// Narrative. Every sentence below is assembled from the numbers above. Nothing
// is asserted that the ratings do not show, and interpretations are kept
// explicitly tentative.
// ---------------------------------------------------------------------------

function buildFindings(b: Base): Finding[] {
  const out: Finding[] = [];
  const topI = b.leadI[0];
  const topII = b.leadII[0];

  // 1 — the leading initial tactic, with its own strongest statement as evidence.
  {
    const second = b.byMeanI.find((t) => t.rankI > 1);
    const tiedNote =
      b.leadI.length > 1
        ? ` · ${names(b.leadI)} level at ${fmt(topI.meanI)}`
        : second
        ? ` · next ${second.label} ${fmt(second.meanI)}, a gap of ${fmt(round2(topI.meanI - second.meanI))}`
        : "";
    out.push({
      id: "lead-I",
      title: b.leadI.length > 1 ? "No single leading tactic in your opening approach" : `${topI.label} leads your opening approach`,
      observation:
        b.leadI.length > 1
          ? `When you first put a request to someone, no single approach stands out: you report reaching for ${names(b.leadI)} equally often. Your opening move is not fixed to one tactic.`
          : `When you first put a request to someone, ${topI.label} is where you start. You report reaching for it more often than any of the other six approaches${
              second ? `, with ${second.label} the nearest alternative` : ""
            } — it reads as your characteristic opening rather than one option among several.`,
      metrics: `${topI.label} ${fmt(topI.meanI)}/5 across ${topI.itemCount} statements · raw ${topI.rawI}/${topI.maxRaw} · ${anchorFor(topI.meanI)} on the scale${tiedNote}`,
      evidence: [topI.topI, ...(b.leadI.length > 1 ? [b.leadI[1].topI] : [])],
      interpretation: TACTIC_PROFILES[topI.key].leadInterpretation,
      implication: TACTIC_PROFILES[topI.key].implication,
      uncertainty: b.dataQuality.weakDifferentiationI
        ? `Your seven Column I means span only ${fmt(b.rangeI)} of a rating point, so this lead is narrow. Treat it as a slight preference, not a defining style.`
        : "These ratings describe what you report doing, not what colleagues experience. A self-report cannot show how the behaviour lands, or whether it works.",
      application: TACTIC_PROFILES[topI.key].application,
    });
  }

  // 2 — what happens when the colleague resists.
  {
    const changed = topII.key !== topI.key;
    const biggest = b.movers[0];
    const ev: ItemEvidence[] = [];
    if (biggest.biggestShift) ev.push(biggest.biggestShift);
    if (changed && topII.biggestShift && topII.key !== biggest.key) ev.push(topII.biggestShift);
    if (ev.length === 0) ev.push(topII.topII);
    out.push({
      id: "lead-II",
      title: changed ? `Under resistance your lead moves to ${topII.label}` : `${topII.label} stays in front under resistance`,
      observation: changed
        ? `Resistance changes your footing. The approach you lead with once a colleague pushes back is ${topII.label} — not the ${topI.label} you opened with. The two situations call different behaviour out of you, which is the central thing this instrument is built to detect.`
        : `${topII.label} stays in front when a colleague pushes back. You report meeting resistance with more of the approach you opened with rather than changing register, so the person on the other side gets a consistent — and repeated — experience of you.`,
      metrics: changed
        ? `${topII.label} ${fmt(topII.meanI)} → ${fmt(topII.meanII)} (${signed(topII.deltaMean)}) · ${topI.label} falls from rank ${topI.rankI} to ${topI.rankII} · largest mover ${biggest.label} ${signed(biggest.deltaMean)}`
        : `${topII.label} ${fmt(topII.meanI)} → ${fmt(topII.meanII)} (${signed(topII.deltaMean)}) · largest mover anywhere ${biggest.label} ${signed(biggest.deltaMean)}`,
      evidence: ev,
      interpretation: changed
        ? `One reading is that resistance moves you from ${TACTIC_PROFILES[topI.key].shortMode} to ${TACTIC_PROFILES[topII.key].shortMode}. On this report's thresholds the size of that shift is ${topII.magnitude === "none" ? "below the 0.20 mark that would make it worth reading" : topII.magnitude}.`
        : `One reading is that you stay with ${TACTIC_PROFILES[topII.key].shortMode} rather than changing register when the first attempt does not land.`,
      implication: changed
        ? "Colleagues may experience two fairly different versions of you inside a single conversation. That can read as responsiveness, or as a change of footing they did not see coming, depending on how visible the switch is."
        : "Consistency of this kind is easy for colleagues to predict. The cost is that a colleague who did not respond the first time is being offered more of the same.",
      uncertainty:
        "A general rating of how you respond to resistance cannot capture who is resisting or why. The same person may answer differently for a peer, a senior stakeholder and a direct report.",
      application: changed
        ? "Before changing approach, name the shift out loud: ‘I've put the case; let me ask what's actually in the way.’ A stated change of footing is easier to follow than an unannounced one."
        : "Try one deliberate change of register on your next stalled request, and note whether the obstacle that surfaces is the one you had assumed.",
    });
  }

  // 3 — the pressure / persuasion balance across the two situations.
  {
    const pd = b.pressureDelta;
    const sd = b.persuasionDelta;
    const movedPressure = PRESSURE_TACTICS.map((k) => b.byKey[k])
      .slice()
      .sort((x, y) => Math.abs(y.deltaMean) - Math.abs(x.deltaMean))[0];
    out.push({
      id: "balance",
      title:
        pd >= 0.2
          ? "Resistance moves you towards leverage"
          : pd <= -0.2
          ? "Resistance moves you towards reasons, not leverage"
          : "Your balance of pressure and persuasion holds steady",
      observation:
        pd >= 0.2
          ? `Three of the seven approaches work by raising the cost of saying no; the other four work by giving someone a reason to say yes. When a colleague resists, you shift towards the first group — meeting refusal with more leverage rather than with more of a case.`
          : pd <= -0.2
          ? `Three of the seven approaches work by raising the cost of saying no; the other four work by giving someone a reason to say yes. When a colleague resists, you move away from leverage and further into reasons and relationship — the less common of the two responses.`
          : `Three of the seven approaches work by raising the cost of saying no; the other four work by giving someone a reason to say yes. Your balance between them barely changes when a colleague resists: whatever you open with is broadly what they get the second time.`,
      metrics: `Pressure (Assertiveness, Sanctions, Higher Authority) ${fmt(b.pressureI)} → ${fmt(b.pressureII)}, ${signed(pd)} · reason & relationship (Friendliness, Bargaining, Reason, Coalition) ${fmt(b.persuasionI)} → ${fmt(b.persuasionII)}, ${signed(sd)}`,
      evidence: movedPressure.biggestShift ? [movedPressure.biggestShift] : [movedPressure.topII],
      interpretation:
        pd >= 0.4
          ? "This is the pattern of someone who meets refusal by raising the cost of refusing. It is common, it often works, and it is also the part of an exchange people tend to remember after the issue itself is settled."
          : pd <= -0.4
          ? "This is the less common pattern: resistance leads you further into reasons and relationship rather than leverage. It tends to protect working relationships, and it can leave genuinely blocked requests unresolved."
          : "Your mix of pressure and persuasion stays broadly similar in both situations, so these ratings do not show a characteristic escalation or de-escalation.",
      implication:
        pd >= 0.4
          ? "Where you hold formal authority this will usually produce compliance. Where you do not — or where you need the same colleague again next quarter — the cost tends to appear later rather than in the moment."
          : pd <= -0.4
          ? "Colleagues are unlikely to feel pushed, which helps on long-running collaborative work. Watch for requests that simply stay open because nothing ever followed the refusal."
          : "A stable mix is easy to work with. It also means that whatever is not working in your first approach is unlikely to be corrected by your second.",
      uncertainty:
        "Grouping seven tactics into two families is a simplification made for this report, not a scale the instrument validates. The per-tactic figures are the dependable ones.",
      application:
        pd >= 0.4
          ? "On your next stalled request, insert one step before escalating: ask the colleague to state the cost to them of saying yes. Escalate afterwards if the answer changes nothing."
          : "Decide in advance what you will do if a request is refused outright, so that the decision is made before the conversation rather than inside it.",
    });
  }

  // 4 — an internal inconsistency if there is one, otherwise the thinnest tactic.
  {
    const inconsistent = b.tactics
      .filter((t) => t.itemCount >= 4 && t.withinSpreadI >= 3)
      .sort((x, y) => y.withinSpreadI - x.withinSpreadI || TACTIC_ORDER.indexOf(x.key) - TACTIC_ORDER.indexOf(y.key))[0];
    if (inconsistent) {
      const hi = inconsistent.topI;
      const lo = inconsistent.lowI;
      out.push({
        id: "within",
        title: `Your ${inconsistent.label} ratings pull in two directions`,
        observation: `${inconsistent.label} is not one habit for you but two. Within the same group of statements you report doing one thing readily and another barely at all, so the tactic as a whole describes you less accurately than its individual parts do.`,
        metrics: `Ratings span ${inconsistent.withinSpreadI} points: Q${hi.q} rated ${hi.rI}, Q${lo.q} rated ${lo.rI} · group mean ${fmt(inconsistent.meanI)}/5`,
        evidence: [hi, lo],
        interpretation: `A single tactic score hides this. One reading is that you use a specific part of ${inconsistent.label} readily and avoid another part of it, rather than using the tactic evenly.`,
        implication: "Advice pitched at the tactic as a whole will miss. The useful conversation is about the two specific behaviours, not the label above them.",
        uncertainty: "The two statements may simply read differently to you, or one may describe something your role rarely calls for. A spread is not in itself a contradiction.",
        application: `Look again at statement ${lo.q} and ask whether the low rating reflects a considered choice or an option you have never tried.`,
      });
    } else {
      const low = b.trailI[0];
      out.push({
        id: "trail",
        title: `${low.label} is the least-used part of your repertoire`,
        observation: `${low.label} is the approach you report using least. Whatever situation would call for it, you are unlikely to reach for it — which matters less for what you do well and more for what you have to fall back on when your usual approach does not land.`,
        metrics: `${low.label} ${fmt(low.meanI)}/5 · raw ${low.rawI}/${low.maxRaw} · ${anchorFor(low.meanI)} on the scale${low.itemCount <= 2 ? ` · only ${low.itemCount} statements, so indicative` : ""}`,
        evidence: [low.lowI],
        interpretation: TACTIC_PROFILES[low.key].absenceInterpretation,
        implication: TACTIC_PROFILES[low.key].absenceImplication,
        uncertainty:
          "A low rating can mean the behaviour is unavailable to you, that you have judged it inappropriate, or that your role rarely presents the situation. These answers cannot tell the three apart.",
        application: `Decide which of those three it is for ${low.label}. Only the first is a development gap.`,
      });
    }
  }

  return out;
}

function pickTension(b: Base): { label: string; text: string } {
  for (const rule of PAIR_TENSIONS) {
    const high = b.byKey[rule.high];
    const low = b.byKey[rule.low];
    const hv = rule.column === "II" ? high.meanII : high.meanI;
    const lv = rule.column === "II" ? low.meanII : low.meanI;
    if (hv >= rule.highAtLeast && lv <= rule.lowAtMost) {
      return { label: rule.label, text: rule.text.replace("{hi}", fmt(hv)).replace("{lo}", fmt(lv)) };
    }
  }
  if (b.rangeI >= 1.5) {
    return {
      label: "A concentrated repertoire",
      text: `Your Column I means span ${fmt(b.rangeI)} rating points, from ${fmt(b.byMeanI[0].meanI)} on ${b.byMeanI[0].label} down to ${fmt(b.byMeanI[6].meanI)} on ${b.byMeanI[6].label}. A concentrated profile is efficient where it fits the situation, and offers little to fall back on where it does not.`,
    };
  }
  if (b.breadthI >= 6) {
    return {
      label: "Broad but undifferentiated",
      text: `${b.breadthI} of the seven tactics sit at 3.0 or above in Column I, with only ${fmt(b.rangeI)} of a rating point between your highest and lowest. Breadth gives you options; the trade-off is that no approach is clearly your strongest, which can make your opening move harder for colleagues to read.`,
    };
  }
  return {
    label: "Moderate and evenly used",
    text: `Your Column I means run from ${fmt(b.byMeanI[6].meanI)} to ${fmt(b.byMeanI[0].meanI)}, with ${b.breadthI} tactic${b.breadthI === 1 ? "" : "s"} at 3.0 or above. Nothing in this profile is extreme, which limits how much weight any single reading of it can carry.`,
  };
}

function pickDevelopmentTarget(b: Base): { tactic: TacticAnalysis; rationale: string } {
  // Never recommend doing more of a coercive tactic, and never recommend more
  // pressure to someone already leading with it. Where a pressure tactic is
  // the issue, the priority is the tactic that would give an alternative.
  const sanctions = b.byKey.Sanctions;
  const assertive = b.byKey.Assertiveness;
  const reason = b.byKey.Reason;
  const friendliness = b.byKey.Friendliness;

  if (sanctions.meanII >= 3 || sanctions.meanI >= 3) {
    return {
      tactic: reason,
      rationale: `consequences feature in how you influence more than the case for the request does${sanctions.meanII > sanctions.meanI ? ", and most of all once someone resists" : ""}. Those statements describe withholding benefits, unsatisfactory reports and termination — things a colleague did not agree to be subject to. Strengthening the argument is what makes reaching for them unnecessary more often.`,
    };
  }
  if (b.pressureDelta >= 0.6 && reason.deltaMean <= 0.2) {
    return {
      tactic: reason,
      rationale: `when a colleague pushes back, you reach for leverage faster than you reach for the argument. Building the case at the point of resistance — rather than only before it — is the change your own answers point to most directly.`,
    };
  }
  if (assertive.meanI >= 3.5 && friendliness.meanI <= 2.5) {
    return {
      tactic: friendliness,
      rationale: `you are clear about what you want and spend little time preparing the ground before asking for it. Groundwork is the cheapest thing to add to an influencing repertoire and the hardest to retrofit once a request has already stalled.`,
    };
  }
  const developable = b.byMeanI.filter((t) => !t.isCoercive);
  const lowest = developable[developable.length - 1];
  const secondLowest = developable[developable.length - 2];
  const target =
    lowest.itemCount <= 2 && secondLowest && secondLowest.meanI - lowest.meanI <= 0.5 ? secondLowest : lowest;
  return {
    tactic: target,
    rationale: `of the approaches worth building, this is the one you reach for least — so it is where a small amount of deliberate practice would add the most range.${
      lowest !== target ? ` (${lowest.label} rates lower still, but rests on only ${lowest.itemCount} statements, which makes it a less dependable target.)` : ""
    } ${DEVELOPMENT_ACTIONS[target.key].why}`,
  };
}

function buildSummary(b: Base, findings: Finding[]): ExecutiveSummary {
  const topI = b.leadI[0];
  const topII = b.leadII[0];
  const biggest = b.movers[0];
  const tension = pickTension(b);
  const dev = pickDevelopmentTarget(b);

  // A high Sanctions score is reported, never presented as a strength.
  const strength =
    b.byMeanI.find((t) => !t.isCoercive && t.meanI >= 3) ??
    b.byMeanI.find((t) => !t.isCoercive) ??
    b.byMeanI[0];

  const profileLine = b.dataQuality.flatI
    ? "Every statement carries the same rating, so no profile shape can be described from these answers."
    : b.rangeI >= 1.5
    ? `You influence from a narrow, strongly preferred set of approaches rather than drawing evenly on all seven: ${b.breadthI} of the seven are in regular use, and the rest you report barely touching.`
    : b.rangeI >= 0.8
    ? `You have clear preferences without being locked into them: ${b.breadthI} of the seven approaches are in regular use, with the others available but less often reached for.`
    : `You draw on the seven approaches fairly evenly, with no strong preference between them — which means the ranking that follows should be read lightly.`;

  return {
    profileLine,
    leadILine:
      b.leadI.length > 1
        ? `No single approach leads your opening: you report reaching for ${names(b.leadI)} equally often.`
        : `The approach you reach for first, more often than any other, when you want someone to agree to something.`,
    leadIMetric:
      b.leadI.length > 1
        ? `level at ${fmt(topI.meanI)}/5 per statement`
        : `${fmt(topI.meanI)}/5 per statement · raw ${topI.rawI}/${topI.maxRaw} · ${anchorFor(topI.meanI)}`,
    leadIILine:
      b.leadII.length > 1
        ? `No single approach leads once you meet resistance either.`
        : topII.key === topI.key
        ? `You meet resistance with more of the same approach rather than changing register.`
        : `Once someone pushes back your footing changes, and this becomes the approach you lead with.`,
    leadIIMetric:
      b.leadII.length > 1
        ? `level at ${fmt(topII.meanII)}/5 per statement`
        : `${fmt(topII.meanII)}/5 per statement · raw ${topII.rawII}/${topII.maxRaw}${
            topII.key === topI.key ? " · unchanged lead" : ` · up from rank ${topII.rankI}`
          }`,
    keyDifference:
      biggest.magnitude === "none"
        ? "Almost nothing about your approach changes when a colleague resists. You report behaving much the same way whether a request lands first time or not — consistent, and offering the other person little that is new on the second attempt."
        : `${biggest.label} is where your behaviour changes most between the two situations. It ${
            biggest.direction === "up" ? "becomes markedly more prominent" : "falls away"
          } once a colleague pushes back, which makes it the clearest signal in your profile of what resistance brings out in you.`,
    keyDifferenceMetric:
      biggest.magnitude === "none"
        ? `largest movement anywhere: ${biggest.label} ${signed(biggest.deltaMean)}, below the 0.20 threshold`
        : `${biggest.label} ${fmt(biggest.meanI)} → ${fmt(biggest.meanII)} (${signed(biggest.deltaMean)} per statement, a ${biggest.magnitude} change)${
            biggest.itemCount <= 2 ? ` · only ${biggest.itemCount} statements, so one point moves it ${fmt(biggest.resolution)}` : ""
          }`,
    strength: `${TACTIC_PROFILES[strength.key].strength} This is the strongest thing your answers point to, and it rests on ${strength.label} being among the approaches you use most (${fmt(strength.meanI)}/5).`,
    tradeOff: `${tension.label}. ${tension.text}`,
    implication: findings[2].implication,
    developmentPriority: `${dev.tactic.label} — ${dev.rationale}`,
  };
}

function buildScenarios(b: Base): Scenario[] {
  const topI = b.leadI[0];
  const topII = b.leadII[0];
  const secondII = b.byMeanII.find((t) => t.key !== topII.key) ?? topII;
  const s1 = SCENARIO_LIBRARY[topI.key];
  const alt = topII.key === topI.key ? secondII : topII;
  const s2 = SCENARIO_LIBRARY[alt.key];

  // A third scenario built on the least-used tactic that is not already
  // covered: the situation a profile is least equipped for is as informative
  // as the two it is built around. Walking up the order guarantees one exists.
  const thin =
    [...b.byMeanI].reverse().find((t) => t.key !== topI.key && t.key !== alt.key) ?? b.trailI[0];
  const third: Scenario | null =
    thin.key !== topI.key && thin.key !== alt.key
      ? {
          title: SCENARIO_LIBRARY[thin.key].title,
          situation: SCENARIO_LIBRARY[thin.key].situation,
          likelyMove: `This is the situation your ratings are least equipped for. ${thin.label} is your lowest-rated tactic at ${fmt(
            thin.meanI
          )} of 5 on first approach, so the move this scenario calls for is the one you report using least.`,
          evidenceNote: `Statement ${thin.lowI.q} — “${quote(thin.lowI, 76)}” — is rated ${thin.lowI.rI} of 5, your lowest in the ${thin.label} group.${
            thin.itemCount <= 2 ? ` Note that ${thin.label} rests on only ${thin.itemCount} statements.` : ""
          }`,
          alternative: SCENARIO_LIBRARY[thin.key].likelyMove,
        }
      : null;

  const out: Scenario[] = [
    {
      title: s1.title,
      situation: s1.situation,
      likelyMove: s1.likelyMove,
      evidenceNote: `Your ${topI.label} mean of ${fmt(topI.meanI)} on first approach is what points here. Statement ${topI.topI.q} — “${quote(topI.topI, 76)}” — is your strongest single rating in that group at ${topI.topI.rI} of 5.`,
      alternative: s1.alternative,
    },
    {
      title: s2.title,
      situation: s2.situation,
      likelyMove: s2.likelyMove,
      evidenceNote:
        topII.key === topI.key
          ? `With ${topII.label} leading both columns, your second-ranked resistance tactic ${alt.label} (${fmt(alt.meanII)} of 5) is the nearest alternative your own ratings already support.`
          : `Your ${alt.label} mean rises to ${fmt(alt.meanII)} under resistance (${signed(alt.deltaMean)}), which is what makes this your likely second move.`,
      alternative: s2.alternative,
    },
  ];
  if (third) out.push(third);
  return out;
}

function buildDevelopment(b: Base): DevelopmentPlan {
  const { tactic, rationale } = pickDevelopmentTarget(b);
  const actions = DEVELOPMENT_ACTIONS[tactic.key];
  const topI = b.leadI[0];
  const topII = b.leadII[0];

  const leanOn: string[] = [];
  for (const t of b.byMeanI.slice(0, 3)) {
    if (t.isCoercive) continue;
    leanOn.push(`${t.label} (${fmt(t.meanI)}/5) — ${TACTIC_PROFILES[t.key].leanOn}`);
  }
  if (leanOn.length === 0) {
    leanOn.push(`No tactic in your profile reaches a level these ratings would call a clear strength; the highest, ${b.byMeanI[0].label}, sits at ${fmt(b.byMeanI[0].meanI)} of 5.`);
  }

  const watchFor: string[] = [];
  const sanctions = b.byKey.Sanctions;
  const higher = b.byKey.HigherAuthority;
  if (sanctions.meanII >= 2.5) {
    watchFor.push(
      `Sanctions reaches ${fmt(sanctions.meanII)}/5 under resistance — statement ${sanctions.topII.q} (“${quote(sanctions.topII, 58)}”) is rated ${sanctions.topII.rII}. These are consequences the colleague did not agree to. The question worth asking each time is whether the outcome justifies what it costs the working relationship afterwards.`
    );
  }
  if (higher.deltaMean >= 0.4) {
    watchFor.push(
      `Higher Authority rises ${signed(higher.deltaMean)} under resistance. Going above a colleague's head settles the immediate issue and tends to be remembered; saying plainly that you are about to do it costs nothing and changes how it lands.`
    );
  }
  if (topI.key === topII.key && Math.abs(b.movers[0].deltaMean) < 0.4) {
    watchFor.push(
      `Your two columns are close throughout — the largest movement anywhere is ${signed(b.movers[0].deltaMean)}. Repeating an approach that has already failed once is the main risk in a profile shaped like this.`
    );
  }
  if (b.rangeI >= 1.8) {
    watchFor.push(
      `${fmt(b.rangeI)} rating points separate your most and least used opening tactic. Where the situation suits ${b.byMeanI[0].label} that is efficient; where it does not, ${b.byMeanI[6].label} at ${fmt(b.byMeanI[6].meanI)} is a thin fallback.`
    );
  }
  if (watchFor.length === 0) {
    watchFor.push(
      `Nothing in your ratings stands out as a behaviour to limit. The more useful focus is breadth: ${7 - b.breadthI} of the seven tactics sit below 3.0 on first approach.`
    );
  }
  // Keep the card substantive even where few rules fire: the thinnest tactic is
  // always worth naming, and so is a figure that rests on too little evidence.
  if (watchFor.length < 2) {
    const thin = b.trailI[0];
    watchFor.push(
      `${thin.label} is the thinnest part of your repertoire at ${fmt(thin.meanI)}/5 — statement ${thin.lowI.q} (“${quote(thin.lowI, 58)}”) is rated ${thin.lowI.rI}. Worth deciding whether that is a judgement you stand behind or an option you have never tested.`
    );
  }
  if (watchFor.length < 3) {
    const coarse = b.tactics.filter((t) => t.itemCount <= 4).sort((x, y) => x.itemCount - y.itemCount)[0];
    watchFor.push(
      `Read ${coarse.label} with more caution than the rest: it rests on ${coarse.itemCount} statements, so a single rating point shifts its mean by ${fmt(coarse.resolution)} — against 0.14 for Assertiveness. Its rank can move on very little evidence.`
    );
  }

  return {
    priorityTactic: tactic,
    priorityRationale: rationale,
    leanOn,
    watchFor: watchFor.slice(0, 3),
    roadmap: actions.roadmap.map((w, i) => ({
      week: `Week ${i + 1}`,
      focus: w.focus,
      action: w.action.replace(/\{lead\}/g, topI.label).replace(/\{leadII\}/g, topII.label),
      indicator: w.indicator,
    })),
    reflection: [
      `Of the ${7 - b.breadthI} tactic${7 - b.breadthI === 1 ? "" : "s"} you rated below 3.0 on first approach, which are a deliberate choice and which have you simply never tried?`,
      b.leadChanged
        ? `Your approach shifts from ${topI.label} to ${topII.label} when a colleague resists. What signal are you reading when you make that switch — and is it theirs, or your own?`
        : `You stay with ${topI.label} when a colleague resists. What would have to happen in a conversation for you to change approach rather than persist?`,
      "Pick one request that stalled in the last month. Which of the seven tactics did you actually use — and which never came to mind?",
    ],
  };
}

export { TACTIC_PROFILES, DEVELOPMENT_ACTIONS } from "./tacticContent";
