import "server-only";
// Rule-based (no LLM) interpretation engine for the Leadership Style &
// Adaptability report.
//
// WHAT THIS FILE MAY DO: read the participant's 24 ratings, the eight
// situation totals and the four style scores produced by lib/style/scoring.ts,
// and describe what those answers show. Every sentence it produces is a
// deterministic function of those answers plus the fixed reference data in
// styleMeta.ts / evidenceMap.ts.
//
// WHAT IT MAY NOT DO, and does not:
//   * change or re-derive the scoring (style scores and situation totals come
//     from computeStyleResult, the same function the submit route stores);
//   * add a new scored dimension (the theme means and the direction/support
//     emphasis figures are plain re-views of the same 24 ratings, always shown
//     with their formula and member statements);
//   * compare the participant to anyone else. There are no norms, percentiles,
//     benchmarks or population claims available here, so none can be printed.
//     Every comparison is internal: a style, theme or statement is described
//     relative to this participant's own average rating across all 24
//     statements, and that reference is stated in the report;
//   * assert a psychological trait, motive, diagnosis or employee outcome.
//     Interpretations are phrased as what the answers show and what it tends
//     to mean for the people being managed, and they are kept separate from
//     the observed numbers in the report layout.
//
// Where several equally true phrasings exist, a deterministic variant picker
// seeded from the participant's own ratings chooses between them, so two
// managers with different answers read differently and the same answers always
// produce the same report.
import { STYLE_PAIRS, SCALE, type StyleCode } from "./content";
import { computeStyleResult } from "./scoring";
import {
  STYLE_META,
  STYLE_ORDER,
  SITUATION_META,
  READINESS_BY_STYLE,
  type StyleMeta,
} from "./styleMeta";
import {
  STATEMENT_EVIDENCE,
  THEME_META,
  THEME_ORDER,
  type ThemeId,
  type ThemeMeta,
} from "./evidenceMap";
import {
  analyseReflections,
  reflectionThemeById,
  type ReflectionAnalysis,
  type ReflectionKey,
} from "./reflections";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ItemView {
  id: string;
  situation: number;
  index: number;
  style: StyleCode;
  rating: number;
  scaleLabel: string;
  label: string;
  behaviour: string;
  theme: ThemeId;
  text: string;
}

export interface SituationView {
  id: number;
  style: StyleCode;
  title: string;
  shortLabel: string;
  employeeCondition: string;
  demand: string;
  total: number;
  mean: number;
  items: ItemView[];
  /** Highest minus lowest rating inside this one situation. */
  range: number;
  /** 1 = highest total of the eight; ties share a rank. */
  rank: number;
  deltaOwn: number;
}

export interface StyleView {
  code: StyleCode;
  meta: StyleMeta;
  score: number;
  mean: number;
  rank: number;
  isTop: boolean;
  isLowest: boolean;
  items: ItemView[];
  situations: SituationView[];
  /** Difference between this style's two situation totals. */
  pairGap: number;
  highest: ItemView;
  lowest: ItemView;
  deltaOwn: number;
  presence: string;
}

export interface ThemeView {
  id: ThemeId;
  meta: ThemeMeta;
  mean: number;
  memberCount: number;
  items: ItemView[];
  deltaOwn: number;
  rank: number;
  highest: ItemView;
  lowest: ItemView;
  level: "above" | "level" | "below";
}

export interface EmphasisView {
  /** (S1 + S2) / 2 — the two styles whose statements carry task direction. */
  directive: number;
  /** (S2 + S3) / 2 — the two styles whose statements carry support. */
  supportive: number;
  /** (S3 + S4) / 2 — the two low-direction styles. */
  autonomyGranting: number;
  /** (S1 + S4) / 2 — the two low-support styles. */
  taskOnly: number;
  /** Position on the direction axis, -1 (hands off) .. +1 (directive). */
  x: number;
  /** Position on the support axis, -1 (task only) .. +1 (person focused). */
  y: number;
  /** Quadrant the position falls in. */
  quadrant: StyleCode;
}

export interface Insight {
  label: string;
  text: string;
}

export interface PatternEntry {
  title: string;
  observed: string;
  reading: string;
}

export interface FlagEntry {
  id: string;
  title: string;
  observed: string;
  reading: string;
  question: string;
  tone: "watch" | "note";
}

export interface StrengthEntry {
  title: string;
  observed: string;
  why: string;
}

export interface Priority {
  rank: number;
  title: string;
  why: string;
  actions: string[];
  indicator: string;
  /** Set when one of the participant's own reflections names the same thing. */
  reflectionLink: string | null;
}

export interface Exercise {
  title: string;
  how: string;
  cadence: string;
}

export interface RoadmapWeek {
  week: string;
  label: string;
  focus: string;
  actions: string[];
  indicator: string;
}

export interface ReflectionBridge {
  key: ReflectionKey;
  /** How this section lines up with the ratings. */
  alignment: "agrees" | "tension" | "new" | "none";
  text: string;
}

export interface StyleInsights {
  ownMean: number;
  totalRating: number;
  styles: StyleView[];
  ranked: StyleView[];
  top: StyleCode[];
  topGap: number;
  spread: number;
  flexibility: "even" | "broad" | "differentiated" | "concentrated";
  flexibilityLine: string;
  signal: "all tied" | "tied" | "near-tie" | "moderate" | "clear";
  situations: SituationView[];
  rankedSituations: SituationView[];
  themes: ThemeView[];
  rankedThemes: ThemeView[];
  emphasis: EmphasisView;
  headline: string;
  subhead: string;
  profileParagraph: string;
  keyInsights: Insight[];
  patterns: PatternEntry[];
  adaptabilityParagraph: string;
  consistencyNote: string;
  intendedVsObserved: { style: StyleCode; text: string }[];
  flags: FlagEntry[];
  strengths: StrengthEntry[];
  blindSpots: FlagEntry[];
  /** Watch patterns that did not make the top three — shown as secondary notes. */
  furtherFlags: FlagEntry[];
  tradeoffs: Insight[];
  implications: Insight[];
  reflectionPrompts: string[];
  reflections: ReflectionAnalysis;
  reflectionBridges: ReflectionBridge[];
  reflectionSynthesis: string;
  priorities: Priority[];
  exercises: Exercise[];
  roadmap: RoadmapWeek[];
  dataCaveat: string | null;
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const SCALE_LABEL = new Map<number, string>(SCALE.map((s) => [s.value, s.label]));

/** The instrument's own scale labels, used as adverbs so no new claim is made. */
const ADVERB: Record<number, string> = {
  1: "never",
  2: "almost never",
  3: "infrequently",
  4: "sometimes",
  5: "frequently",
  6: "almost always",
  7: "always",
};

function pick<T>(bank: T[], seed: number): T {
  const i = ((Math.round(seed) % bank.length) + bank.length) % bank.length;
  return bank[i];
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function fmt1(n: number): string {
  return round1(n).toFixed(1);
}

function joinList(parts: string[]): string {
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/** "you almost always spell out concrete steps" */
function clause(item: ItemView): string {
  return `${ADVERB[item.rating]} ${item.behaviour}`;
}

/**
 * The instrument's own verbal anchor for a 1-7 value, rounded to the nearest
 * point. The report leads with these rather than with arithmetic: "almost
 * always" tells a manager more about their behaviour than "6.3 out of 7"
 * does, and it is the same information.
 */
function anchor(value: number): string {
  const v = Math.max(1, Math.min(7, Math.round(value)));
  return ADVERB[v];
}

/** Evidence citation for a statement: situation + statement + rating. */
export function cite(item: ItemView): string {
  return `situation ${item.situation}, statement ${item.index + 1} — ${item.rating}/7`;
}

/** Same citation without the rating, for places that already printed it. */
export function citeShort(item: ItemView): string {
  return `situation ${item.situation}, statement ${item.index + 1}`;
}

/** Capitalises and terminates a fragment so it can stand as a sentence. */
export function sentence(text: string): string {
  const t = text.trim();
  if (!t) return t;
  const capped = t.charAt(0).toUpperCase() + t.slice(1);
  return /[.!?]$/.test(capped) ? capped : `${capped}.`;
}

/** Trims a participant's own words to a quotable length on a word boundary. */
export function quoteExcerpt(text: string, max = 90): string {
  const clean = text.trim().replace(/\s+/g, " ").replace(/[.;,\s]+$/, "");
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[.;,\s]+$/, "")}…`;
}

function deltaWord(delta: number): "above" | "level" | "below" {
  if (delta >= 0.25) return "above";
  if (delta <= -0.25) return "below";
  return "level";
}


// ---------------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------------

export interface BuildInput {
  ratings: Record<string, (number | null)[] | undefined>;
  /** Style scores as stored by the submit route (computeStyleResult output). */
  styles?: Record<StyleCode, number>;
  scenarioTotals?: Record<number, number>;
  top?: StyleCode[];
  learning?: { learn?: string[]; keep?: string[]; stop?: string[] };
}

export function buildStyleInsights(input: BuildInput): StyleInsights {
  // ---- scores: always the existing scoring engine -------------------------
  // computeStyleResult is the same pure function the submit route used to
  // produce the stored scores, so re-running it here cannot introduce a second
  // source of truth; stored values win if present, and a mismatch would mean
  // the stored row predates the current key, not that this file re-scored.
  const derived = computeStyleResult(input.ratings);
  const styleScores: Record<StyleCode, number> = {
    S1: input.styles?.S1 ?? derived.styles.S1,
    S2: input.styles?.S2 ?? derived.styles.S2,
    S3: input.styles?.S3 ?? derived.styles.S3,
    S4: input.styles?.S4 ?? derived.styles.S4,
  };
  const situationTotals: Record<number, number> = {};
  for (let s = 1; s <= 8; s++) {
    situationTotals[s] = input.scenarioTotals?.[s] ?? derived.scenarioTotals[s] ?? 0;
  }
  const top: StyleCode[] =
    input.top && input.top.length > 0 ? input.top : derived.top;

  // ---- item views ---------------------------------------------------------
  const statementText = new Map<string, string>();
  for (const pair of STYLE_PAIRS) {
    for (const scen of pair.scenarios) {
      scen.statements.forEach((text, i) => {
        statementText.set(`${scen.id}.${i + 1}`, text);
      });
    }
  }

  const allItems: ItemView[] = STATEMENT_EVIDENCE.map((ev) => {
    const triad = input.ratings[String(ev.situation)] || [];
    const raw = Number(triad[ev.index]);
    const rating = Number.isFinite(raw) && raw >= 1 && raw <= 7 ? Math.round(raw) : 1;
    return {
      id: ev.id,
      situation: ev.situation,
      index: ev.index,
      style: ev.style,
      rating,
      scaleLabel: SCALE_LABEL.get(rating) || "",
      label: ev.label,
      behaviour: ev.behaviour,
      theme: ev.theme,
      text: statementText.get(ev.id) || "",
    };
  });

  const totalRating = allItems.reduce((s, i) => s + i.rating, 0);
  const ownMean = totalRating / 24;
  const seed = allItems.reduce((s, i, idx) => s + i.rating * (idx + 1), 0);

  // ---- situations ---------------------------------------------------------
  const situationViews: SituationView[] = [];
  for (const pair of STYLE_PAIRS) {
    for (const scen of pair.scenarios) {
      const items = allItems.filter((i) => i.situation === scen.id);
      const total = situationTotals[scen.id];
      const mean = total / 3;
      const ratings = items.map((i) => i.rating);
      situationViews.push({
        id: scen.id,
        style: pair.style,
        title: scen.title,
        shortLabel: SITUATION_META[scen.id].shortLabel,
        employeeCondition: SITUATION_META[scen.id].employeeCondition,
        demand: SITUATION_META[scen.id].demand,
        total,
        mean,
        items,
        range: Math.max(...ratings) - Math.min(...ratings),
        rank: 1,
        deltaOwn: mean - ownMean,
      });
    }
  }
  situationViews.sort((a, b) => a.id - b.id);
  const rankedSituations = [...situationViews].sort((a, b) => b.total - a.total || a.id - b.id);
  for (const sv of situationViews) {
    sv.rank = rankedSituations.filter((o) => o.total > sv.total).length + 1;
  }

  // ---- styles -------------------------------------------------------------
  const sortedScores = [...STYLE_ORDER].map((c) => styleScores[c]).sort((a, b) => b - a);
  const maxScore = sortedScores[0];
  const minScore = sortedScores[sortedScores.length - 1];
  const distinct = Array.from(new Set(sortedScores));
  const topGap = distinct.length > 1 ? distinct[0] - distinct[1] : 0;
  const spread = maxScore - minScore;

  const styleViews: StyleView[] = STYLE_ORDER.map((code) => {
    const meta = STYLE_META[code];
    const items = allItems.filter((i) => i.style === code);
    const sits = situationViews.filter((s) => s.style === code);
    const score = styleScores[code];
    const mean = score / 6;
    const sortedItems = [...items].sort((a, b) => b.rating - a.rating || a.id.localeCompare(b.id));
    return {
      code,
      meta,
      score,
      mean,
      rank: STYLE_ORDER.filter((o) => styleScores[o] > score).length + 1,
      isTop: top.includes(code),
      isLowest: score === minScore && spread > 0,
      items,
      situations: sits,
      pairGap: Math.abs((sits[0]?.total || 0) - (sits[1]?.total || 0)),
      highest: sortedItems[0],
      lowest: sortedItems[sortedItems.length - 1],
      deltaOwn: mean - ownMean,
      presence: "",
    };
  });

  const ranked = [...styleViews].sort(
    (a, b) => b.score - a.score || STYLE_ORDER.indexOf(a.code) - STYLE_ORDER.indexOf(b.code)
  );

  const tiedAtTop = styleViews.filter((s) => s.score === maxScore).length;
  for (const sv of styleViews) {
    if (sv.score === maxScore && tiedAtTop === 4) sv.presence = "all four level";
    else if (sv.score === maxScore && tiedAtTop > 1) sv.presence = "joint highest";
    else if (sv.score === maxScore) sv.presence = "highest";
    else if (sv.rank === 2) sv.presence = "second";
    else if (sv.score === minScore) sv.presence = "lowest";
    else sv.presence = "third";
  }

  // ---- themes -------------------------------------------------------------
  const themeViews: ThemeView[] = THEME_ORDER.map((id) => {
    const meta = THEME_META[id];
    const items = allItems.filter((i) => i.theme === id);
    const mean = items.reduce((s, i) => s + i.rating, 0) / items.length;
    const sortedItems = [...items].sort((a, b) => b.rating - a.rating || a.id.localeCompare(b.id));
    return {
      id,
      meta,
      mean,
      memberCount: items.length,
      items,
      deltaOwn: mean - ownMean,
      rank: 1,
      highest: sortedItems[0],
      lowest: sortedItems[sortedItems.length - 1],
      level: deltaWord(mean - ownMean),
    };
  });
  const rankedThemes = [...themeViews].sort((a, b) => b.mean - a.mean);
  for (const tv of themeViews) {
    tv.rank = rankedThemes.filter((o) => o.mean > tv.mean).length + 1;
  }
  const themeBy = (id: ThemeId) => themeViews.find((t) => t.id === id)!;

  // ---- direction / support emphasis (a re-view, not a new score) ----------
  const s = styleScores;
  const directive = (s.S1 + s.S2) / 2;
  const supportive = (s.S2 + s.S3) / 2;
  const autonomyGranting = (s.S3 + s.S4) / 2;
  const taskOnly = (s.S1 + s.S4) / 2;
  const xRaw = s.S1 + s.S2 - (s.S3 + s.S4); // -72 .. +72
  const yRaw = s.S2 + s.S3 - (s.S1 + s.S4);
  const x = Math.max(-1, Math.min(1, xRaw / 72));
  const y = Math.max(-1, Math.min(1, yRaw / 72));
  const quadrant: StyleCode = x >= 0 ? (y >= 0 ? "S2" : "S1") : y >= 0 ? "S3" : "S4";
  const emphasis: EmphasisView = {
    directive,
    supportive,
    autonomyGranting,
    taskOnly,
    x,
    y,
    quadrant,
  };

  // ---- global descriptors -------------------------------------------------
  const flexibility: StyleInsights["flexibility"] =
    spread <= 3 ? "even" : spread <= 7 ? "broad" : spread <= 13 ? "differentiated" : "concentrated";

  const flexibilityLine = {
    even: `You report using all four approaches at close to the same rate, so no single one stands out as your default.`,
    broad: `You draw on all four approaches, with a mild preference rather than a single default.`,
    differentiated: `There is a visible preference in your profile without any approach dropping out of use.`,
    concentrated: `Your reported behaviour concentrates heavily in part of the model and thins out across the rest.`,
  }[flexibility];

  const signal: StyleInsights["signal"] =
    tiedAtTop === 4
      ? "all tied"
      : tiedAtTop > 1
        ? "tied"
        : topGap <= 2
          ? "near-tie"
          : topGap <= 6
            ? "moderate"
            : "clear";

  const first = ranked[0];
  const second = ranked.find((r) => r.score < first.score) || ranked[1];
  const last = ranked[ranked.length - 1];
  const topList = top.map((c) => STYLE_META[c].name);

  // ---- headline / subhead / profile --------------------------------------
  const headline =
    tiedAtTop === 4
      ? `All four leadership styles sit at the same score in your profile`
      : top.length > 1
        ? `${joinList(topList)} carry equal weight in how you lead`
        : pick(
            [
              `${first.meta.name} behaviours are the ones you report using most`,
              `Your leadership behaviour leans most towards ${first.meta.name}`,
              `${first.meta.name} is the approach your answers return to most often`,
            ],
            seed
          );

  const subhead =
    signal === "clear"
      ? `This is a defined preference rather than a marginal one — ${first.meta.name.toLowerCase()} sits clearly ahead of everything else in your repertoire.`
      : signal === "moderate"
        ? `A real but moderate preference: ${first.meta.name.toLowerCase()} leads, with ${second.meta.name.toLowerCase()} close behind it.`
        : signal === "near-tie"
          ? `Your first and second approaches sit almost level, so read them as a joint preference rather than a ranking.`
          : signal === "tied"
            ? `${joinList(topList)} carry equal weight in your answers — treat them as one joint preference rather than ranking them.`
            : `Your four approaches came out identical, so this profile cannot name a preference — the situation detail is where your pattern shows.`;

  const supportingClause =
    top.length > 1
      ? `${joinList(topList)} carry your profile in equal measure, and ${second.meta.name} sits behind them`
      : `${first.meta.name} is the approach you bring most readily, with ${second.meta.name} behind it`;

  const profileParagraph = [
    `${supportingClause}.`,
    tiedAtTop === 4
      ? `Because every style carries the same weight, the useful reading is not which approach you prefer but how evenly you spread the same behaviours across very different employees — the situation pages take that apart one employee state at a time.`
      : `${last.meta.name} is the lightest part of your repertoire: ${last.meta.behaviours[0]} is the behaviour you report reaching for least.`,
    flexibilityLine,
    `The behaviours that run strongest through your answers are ${joinList(
      rankedThemes.slice(0, 2).map((t) => t.meta.label.toLowerCase())
    )}; the one that runs lightest is ${rankedThemes[rankedThemes.length - 1].meta.label.toLowerCase()}.`,
  ].join(" ");

  // ---- key insights ------------------------------------------------------
  const strongestItem = [...allItems].sort((a, b) => b.rating - a.rating || a.id.localeCompare(b.id))[0];
  const weakestItem = [...allItems].sort((a, b) => a.rating - b.rating || a.id.localeCompare(b.id))[0];
  const widestPair = [...styleViews].sort((a, b) => b.pairGap - a.pairGap)[0];
  const ownership = themeBy("ownership");
  const autonomy = themeBy("autonomy");
  const controlGap = ownership.mean - autonomy.mean;
  const bestSit = rankedSituations[0];
  const worstSit = rankedSituations[rankedSituations.length - 1];

  // Guards for the degenerate profiles. A respondent who gives every statement
  // the same rating has no "strongest behaviour" and no "lightest situation",
  // and saying otherwise would be inventing a difference that is not in their
  // answers.
  const ratingRange =
    Math.max(...allItems.map((i) => i.rating)) - Math.min(...allItems.map((i) => i.rating));
  const uniformRatings = ratingRange === 0;
  const uniformSituations = bestSit.total === worstSit.total;
  const themeRange = rankedThemes[0].mean - rankedThemes[rankedThemes.length - 1].mean;
  const uniformThemes = themeRange < 0.25;

  const keyInsights: Insight[] = [
    {
      label: top.length > 1 ? "Joint preference" : "Dominant tendency",
      text:
        uniformRatings
          ? `Every statement in the exercise drew the same answer from you — "${allItems[0].scaleLabel.toLowerCase()}" — so all four approaches came out level. This profile reports no preference at all: not a balanced one, but an unexpressed one.`
          : top.length > 1
            ? `${joinList(topList)} carry your profile in equal measure. Where two approaches sit level, the behaviour detail matters more than the ranking: the strongest single thing you report is that you ${clause(strongestItem)}.`
            : `${first.meta.name} is the approach you bring most readily, and its clearest component is that you ${clause(first.highest)} (${citeShort(first.highest)}).`,
    },
    {
      label: "Supporting tendency",
      text: `${second.meta.name} backs it up, so the pairing people are likely to meet is ${first.meta.name.toLowerCase()} with ${second.meta.name.toLowerCase()}: ${STYLE_META[second.code].behaviours[0]} alongside ${first.meta.behaviours[0]}.`,
    },
    {
      label: "Lightest tendency",
      text: uniformRatings
        ? `No approach is lighter than another here. Every behaviour in the exercise — instructing, encouraging, listening, handing over — drew the same answer from you, so none stands out as under-used.`
        : `${last.meta.name} is the approach you report reaching for least, and at the bottom of it you ${clause(last.lowest)} (${citeShort(last.lowest)}).`,
    },
    {
      label: "Decision control vs handover",
      text:
        Math.abs(controlGap) < 0.34
          ? `You report keeping the decision and handing it over at much the same rate — ${anchor(ownership.mean).toLowerCase()}, either way — so your answers show no clear instinct in either direction.`
          : controlGap > 0
            ? `You ${anchor(ownership.mean).toLowerCase()} keep the method and the plan with yourself, and ${anchor(autonomy.mean).toLowerCase()} hand decisions and goals across. That distance is the clearest tension in your profile.`
            : `You ${anchor(autonomy.mean).toLowerCase()} hand decisions and goals across and ${anchor(ownership.mean).toLowerCase()} keep the method with yourself, so your instinct is to pass control rather than hold it.`,
    },
    {
      label: "Adaptability across situations",
      text: uniformSituations
        ? `Every one of the eight situations drew an identical response from you. The employee who has never done the task and the employee who already performs it at a high level met exactly the same manager — the one finding here that needs no interpretation.`
        : `You respond most fully to the employee in situation ${bestSit.id} (${bestSit.shortLabel.toLowerCase()}) and most lightly to the one in situation ${worstSit.id} (${worstSit.shortLabel.toLowerCase()}). Your widest swing between two situations that call for the same response falls in ${widestPair.meta.name}.`,
    },
  ];

  // ---- defining patterns -------------------------------------------------
  const patterns: PatternEntry[] = [];

  patterns.push({
    title:
      emphasis.y >= 0.12
        ? "Person-focused more than task-focused"
        : emphasis.y <= -0.12
          ? "Task-focused more than person-focused"
          : "Task and person held in balance",
    observed: `The two approaches that pair involvement with encouragement carry ${emphasis.y >= 0.12 ? "more" : emphasis.y <= -0.12 ? "less" : "about as much"} of your profile as the two that stay with the task; direction carries ${emphasis.x >= 0.12 ? "more" : emphasis.x <= -0.12 ? "less" : "about as much"} than standing back.`,
    reading:
      emphasis.y >= 0.12
        ? `The styles that pair involvement with encouragement carry more of your profile than the styles that leave the person to it. People are likely to experience you as attentive; the thing to watch is whether attention is still arriving when it is no longer needed.`
        : emphasis.y <= -0.12
          ? `Your profile leans towards the two styles that stay focused on the task rather than the person's state. That keeps work moving, and it means encouragement and open discussion are the parts of your repertoire most likely to be missed by the people who need them.`
          : `Neither the person-focused nor the task-focused half of the model dominates your answers, which is a harder balance to hold than a preference. It makes the situation detail, rather than the totals, the place to look for your pattern.`,
  });

  patterns.push({
    title:
      widestPair.pairGap >= 5
        ? `Uneven inside one readiness level: ${widestPair.meta.name}`
        : widestPair.pairGap >= 3
          ? `Mild variation inside ${widestPair.meta.name}`
          : "Consistent within each readiness level",
    observed: `Situations ${widestPair.situations[0].id} and ${widestPair.situations[1].id} describe the same kind of employee — ${READINESS_BY_STYLE[widestPair.code]} — and you answered them ${widestPair.pairGap >= 5 ? "quite differently" : widestPair.pairGap >= 3 ? "somewhat differently" : "almost identically"}: ${anchor(widestPair.situations[0].mean).toLowerCase()} in one, ${anchor(widestPair.situations[1].mean).toLowerCase()} in the other.`,
    reading:
      widestPair.pairGap >= 5
        ? `Two situations calling for the same response drew notably different answers from you. That is worth more attention than any total in this report: it suggests something in the wording of one situation — the employee being eager, discouraged, or already independent — changes your response more than their actual readiness does.`
        : widestPair.pairGap >= 3
          ? `A moderate difference between two situations that describe the same employee state. Small variation is normal; it is only a problem if the person on the receiving end cannot predict which version of you they will get.`
          : `Your answers hold steady between the two situations that describe each employee state, in every style. Predictability is a real strength here — people can anticipate how you will respond.`,
  });

  patterns.push(
    uniformRatings
      ? {
          title: "One answer for twenty-four different behaviours",
          observed: `Every statement in the exercise drew the same answer — "${allItems[0].scaleLabel.toLowerCase()}" — from "${allItems[0].text}" through to "${allItems[allItems.length - 1].text}"`,
          reading: `An identical answer to statements as different as giving step-by-step instructions and handing over goal setting is unlikely to describe behaviour that is genuinely identical. It more often means the scale was used as a general self-rating rather than as twenty-four separate judgements. The rest of this report still holds — but it can only describe the shape of your answers, and that shape is flat.`,
        }
      : {
          title: "Strongest and weakest single behaviours",
          observed: `Your strongest answer anywhere in the exercise was to "${strongestItem.text}" — ${strongestItem.scaleLabel.toLowerCase()}. Your lightest was to "${weakestItem.text}" — ${weakestItem.scaleLabel.toLowerCase()}.`,
          reading: `These two statements mark the edges of your repertoire: you ${clause(strongestItem)}, and you ${clause(weakestItem)}. A manager with the same overall profile but the opposite answers on these two would lead very differently — which is why this report reads your behaviour statement by statement, not style by style.`,
        }
  );

  // ---- adaptability ------------------------------------------------------
  const twoStrong = rankedSituations.slice(0, 2);
  const twoWeak = rankedSituations.slice(-2).reverse();

  const adaptabilityParagraph = [
    `Adaptability shows itself in one way here: whether your behaviour changes as the employee in front of you changes. The eight situations move a person from brand new (1-2) through struggling (3-4) and capable but unsure (5-6) to able and confident (7-8).`,
    `You respond most fully to the employee who ${twoStrong[0].employeeCondition}, and to the one who ${twoStrong[1].employeeCondition}. Your lightest responses go to the employee who ${twoWeak[0].employeeCondition}, and the one who ${twoWeak[1].employeeCondition}.`,
    spread <= 3
      ? `Because your four approaches sit so close together, the variation that matters is inside the situations rather than between the styles — read the map below row by row for the statements where your answer actually moved.`
      : `That distance between your fullest and your lightest response is the clearest measure of range in your profile.`,
  ].join(" ");

  const consistencyNote = (() => {
    const gaps = styleViews.map((v) => v.pairGap);
    const avgGap = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    if (avgGap < 1.5)
      return `Each pair of situations drew close to the same response from you, so your behaviour at a given readiness level is highly consistent.`;
    if (avgGap < 3.5)
      return `Your paired situations drew broadly similar responses — ordinary variation, widest in ${widestPair.meta.name}.`;
    return `Your paired situations drew noticeably different responses, widest in ${widestPair.meta.name}. How a situation is described appears to move you as much as the employee's readiness does.`;
  })();

  const intendedVsObserved = styleViews.map((v) => {
    const [a, b] = v.situations;
    const comparison =
      v.deltaOwn >= 0.25
        ? `more of it than you report elsewhere`
        : v.deltaOwn <= -0.25
          ? `less of it than you report elsewhere`
          : `about as much of it as you report elsewhere`;
    const base = `Situations ${a.id} and ${b.id} describe an employee with ${READINESS_BY_STYLE[v.code]}, and ask about ${v.meta.name.toLowerCase()} behaviour — ${v.meta.behaviours[0]}. You report ${comparison}: ${anchor(v.mean).toLowerCase()}, against ${anchor(ownMean).toLowerCase()} across the exercise as a whole.`;
    const itemRange = v.highest.rating - v.lowest.rating;
    const detail =
      v.pairGap >= 5
        ? ` The two drew clearly different answers from you, so this is not yet one settled response to that readiness level.`
        : itemRange >= 4
          ? ` Within the approach your answers run from ${v.lowest.scaleLabel.toLowerCase()} on "${v.lowest.label}" to ${v.highest.scaleLabel.toLowerCase()} on "${v.highest.label}", so you are using part of it rather than all of it.`
          : itemRange >= 2
            ? ` You reach for "${v.highest.label}" most within this approach and "${v.lowest.label}" least.`
            : ` Your answers here are closely grouped, so you apply this approach as a whole rather than in parts.`;
    return { style: v.code, text: base + detail };
  });

  // ---- flags (only where the participant's own answers support them) -----
  const flags: FlagEntry[] = [];
  const participation = themeBy("participation");
  const encouragement = themeBy("encouragement");
  const feedback = themeBy("feedback");
  const directionTheme = themeBy("direction");
  const s1 = styleViews[0];
  const s2v = styleViews[1];
  const s3v = styleViews[2];
  const s4v = styleViews[3];

  if (controlGap >= 1) {
    flags.push({
      id: "decision-control",
      title: "Decisions stay with you more than they move across",
      observed: `You ${anchor(ownership.mean).toLowerCase()} keep the method and the plan with yourself, and ${anchor(autonomy.mean).toLowerCase()} hand a decision or a goal across.`,
      reading: `Holding the method is the right call with someone who has not done the task before. The risk is that it is a habit rather than a choice: the same behaviour applied to a capable report removes exactly the practice they need in order to take decisions without you.`,
      question: `Which decision did you make this week that one of your reports could have made?`,
      tone: "watch",
    });
  }

  if (s1.score - s4v.score >= 5) {
    flags.push({
      id: "direction-over-delegation",
      title: "Instruction outweighs handover across the board",
      observed: `You report far more of the behaviour a beginner needs than of the behaviour a high performer needs: instructing and planning ${anchor(s1.mean).toLowerCase()}, handing over ${anchor(s4v.mean).toLowerCase()}.`,
      reading: `Your profile supplies structure more readily than it releases it. With a team of learners that is a good fit; with experienced people it tends to show up as a manager who is involved in more decisions than the work requires.`,
      question: `If your most capable report had full authority over one area next month, what would you have to stop doing?`,
      tone: "watch",
    });
  }

  if (s4v.score - s1.score >= 5) {
    flags.push({
      id: "handover-over-direction",
      title: "Handover comes more readily than instruction",
      observed: `You hand work over ${anchor(s4v.mean).toLowerCase()} but supply structure only ${anchor(directionTheme.mean).toLowerCase()} — the behaviour a beginner needs is the lighter of the two.`,
      reading: `Giving people room is a genuine strength, and it is the harder half of the model for most managers. The matching risk is specific: a person who is new to a task reads early autonomy as being left alone, because they do not yet know enough to ask the right question.`,
      question: `Who on your team is currently working something out alone that you could have explained in ten minutes?`,
      tone: "watch",
    });
  }

  if (participation.deltaOwn <= -0.4) {
    flags.push({
      id: "participation-gap",
      title: "Less room made for the other person's view",
      observed: `Listening, inviting concerns and acting as a sounding board sit below the rest of your profile — "${participation.lowest.text}" is ${participation.lowest.scaleLabel.toLowerCase()}.`,
      reading: `These four statements are the ones that bring you information you do not already have. Rated low, they suggest a leadership picture built mainly from your own read of the situation, which holds up well until the situation changes quietly.`,
      question: `In your last difficult conversation about performance, what proportion of the talking was yours?`,
      tone: "watch",
    });
  }

  if (encouragement.deltaOwn <= -0.4) {
    flags.push({
      id: "recognition-gap",
      title: "Recognition is the lightest part of your repertoire",
      observed: `Of everything the exercise asks about, saying progress out loud is asked about most often, and your answers to it sit below the rest of your profile — "${encouragement.lowest.text}" is ${encouragement.lowest.scaleLabel.toLowerCase()}.`,
      reading: `Eight of the 24 statements ask some version of "do you say so?". Consistently lower answers there mean good work is likely registering with you without reliably reaching the person who did it. Nothing in this exercise says you do not notice; it says you report saying it less often than you do other things.`,
      question: `What progress have you noticed in the last fortnight and not mentioned to the person who made it?`,
      tone: "watch",
    });
  }

  if (feedback.deltaOwn <= -0.4) {
    flags.push({
      id: "feedback-gap",
      title: "Feedback arrives less often than the rest of your behaviour",
      observed: `You give feedback ${anchor(feedback.mean).toLowerCase()}, below the rest of your reported behaviour; "${feedback.lowest.text}" is ${feedback.lowest.scaleLabel.toLowerCase()}.`,
      reading: `Feedback is the behaviour that keeps someone's self-assessment and yours in the same place. Reported less often, it raises the chance that people are working from an older picture of how they are doing than the one you hold.`,
      question: `Could each of your reports tell you, today, what you currently think of their work?`,
      tone: "watch",
    });
  }

  if (encouragement.mean - autonomy.mean >= 1) {
    flags.push({
      id: "warmth-without-authority",
      title: "Warm recognition, with authority kept back",
      observed: `You name good work ${anchor(encouragement.mean).toLowerCase()}, and hand decisions and goals across ${anchor(autonomy.mean).toLowerCase()}.`,
      reading: `This combination is comfortable to be managed by and easy to misread. Capable people hear that their work is valued while still finding the decisions on your side of the table, and the mismatch between the two messages is usually what they end up acting on.`,
      question: `Where have you praised someone's judgement without yet giving them a decision to exercise it on?`,
      tone: "watch",
    });
  }

  if (s2v.deltaOwn <= -0.4 && s2v.score < maxScore) {
    flags.push({
      id: "struggle-point",
      title: "Lighter response at the point people are most likely to quit",
      observed: `With the overwhelmed and the discouraged employee (situations 3 and 4) you report less than you do elsewhere; "${s2v.lowest.text}" is ${s2v.lowest.scaleLabel.toLowerCase()}.`,
      reading: `This pair of situations describes the stage where someone has started learning and lost confidence. It is also the stage at which involvement is most expensive and most decisive. A lighter response here does not read as trust to the person receiving it.`,
      question: `Who on your team is at the discouraged stage of something right now, and when did you last ask them about it?`,
      tone: "watch",
    });
  }

  if (s3v.deltaOwn <= -0.4 && s3v.score < maxScore) {
    flags.push({
      id: "confidence-gap",
      title: "Less reach for the sounding-board role",
      observed: `With the capable but unconfident employee (situations 5 and 6) you report less than you do elsewhere; "${s3v.lowest.text}" is ${s3v.lowest.scaleLabel.toLowerCase()}.`,
      reading: `These statements cover the narrow move between instructing and handing over: staying available while the thinking stays with the other person. Reported less often, it tends to mean capable-but-hesitant people get either more instruction than they need or less attention than they want.`,
      question: `When someone capable brings you a problem, what happens in the first thirty seconds?`,
      tone: "watch",
    });
  }

  if (spread <= 3) {
    flags.push({
      id: "flat-profile",
      title: "A near-flat profile needs reading with care",
      observed: `Your four approaches came out almost level with one another, and your typical answer across the exercise was "${anchor(ownMean).toLowerCase()}".`,
      reading: `There are two different explanations and this exercise cannot separate them: a genuinely broad repertoire applied deliberately, or a similar response given to situations that differ. The situation heatmap is the place to check — real range shows up as rows that differ from each other, not as four equal totals.`,
      question: `Think of two people you manage at very different stages. Would they describe your approach to them differently?`,
      tone: "note",
    });
  }

  const highRatings = allItems.filter((i) => i.rating >= 6).length;
  const lowRatings = allItems.filter((i) => i.rating <= 2).length;
  let dataCaveat: string | null = null;
  if (highRatings >= 20) {
    dataCaveat = `Almost every statement drew "always" or "almost always" from you, which limits how far this profile can separate one approach from another. Give more weight to the few behaviours you marked lower than to the ranking itself.`;
  } else if (lowRatings >= 20) {
    dataCaveat = `Almost every statement drew "never" or "almost never" from you, so the differences between your approaches rest on very little. Read the ranking as indicative rather than firm.`;
  }

  // ---- strengths ---------------------------------------------------------
  const strengths: StrengthEntry[] = [];
  const bestTheme = rankedThemes[0];
  const worstTheme = rankedThemes[rankedThemes.length - 1];

  strengths.push({
    title:
      tiedAtTop === 4
        ? `All four styles sit at the same score, ${maxScore}/42`
        : `${first.meta.name} is your most developed response${top.length > 1 ? ` (joint with ${joinList(topList.filter((n) => n !== first.meta.name))})` : ""}`,
    observed: `The approach you bring most readily. Its strongest component: "${first.highest.text}" — ${first.highest.scaleLabel.toLowerCase()}.`,
    why: `${sentence(first.meta.strengths[0]).replace(/\.$/, "")} — and it is the right response for someone who ${first.meta.employeeClause}.`,
  });

  strengths.push({
    title: `${bestTheme.meta.label} runs through your whole profile`,
    observed: `You report this ${anchor(bestTheme.mean).toLowerCase()}, across several different situations rather than one. Strongest of them: "${bestTheme.highest.text}" — ${bestTheme.highest.scaleLabel.toLowerCase()}.`,
    why: `${bestTheme.meta.highReading.charAt(0).toUpperCase()}${bestTheme.meta.highReading.slice(1)}. Because these statements sit in different situations, this is a habit rather than a response to one scenario.`,
  });

  strengths.push(
    uniformSituations
      ? {
          title: "No employee state drops out of your repertoire",
          observed: `No situation in the exercise drew a weaker response from you than any other — all eight came out level.`,
          why: `Whatever else this profile shows, there is no employee state you report neglecting relative to the others — every one of the eight gets the same level of behaviour from you. Whether that reflects range or uniformity is what the heatmap and the next page settle.`,
        }
      : {
          title: `You respond strongly to the employee in situation ${bestSit.id}`,
          observed: `Your fullest response of the eight, to an employee who ${bestSit.employeeCondition}.`,
          why: `What this situation asks for is ${bestSit.demand}. Of the eight employee states in the exercise, this is the one your reported behaviour matches most completely.`,
        }
  );

  if (widestPair.pairGap <= 2 && spread > 3) {
    strengths.push({
      title: "Your response to a given readiness level is predictable",
      observed: `In every approach, both of its situations drew close to the same response from you.`,
      why: `People can anticipate how you will respond to a given stage of a task. Predictability is underrated: it is what lets someone decide whether to bring you a problem early.`,
    });
  } else {
    const steadiest = [...styleViews].sort((a, b) => a.pairGap - b.pairGap)[0];
    strengths.push({
      title: `Your ${steadiest.meta.name.toLowerCase()} response is your steadiest`,
      observed:
        steadiest.pairGap === 0
          ? `Situations ${steadiest.situations[0].id} and ${steadiest.situations[1].id} drew exactly the same response from you.`
          : `Situations ${steadiest.situations[0].id} and ${steadiest.situations[1].id} drew all but the same response from you.`,
      why: `Whatever the employee's wording of the problem, your response at this readiness level holds its shape — the kind of consistency that makes a manager readable.`,
    });
  }

  // ---- blind spots -------------------------------------------------------
  const blindSpots: FlagEntry[] = [];
  blindSpots.push(...flags.filter((f) => f.tone === "watch").slice(0, 3));
  if (blindSpots.length < 3 && !uniformThemes) {
    blindSpots.push({
      id: "lowest-theme",
      title: `${worstTheme.meta.label} is where your answers thin out`,
      observed: `The lightest behaviour running through your answers — you report it ${anchor(worstTheme.mean).toLowerCase()}. Its lightest statement: "${worstTheme.lowest.text}" — ${worstTheme.lowest.scaleLabel.toLowerCase()}.`,
      reading: `${worstTheme.meta.lowReading.charAt(0).toUpperCase()}${worstTheme.meta.lowReading.slice(1)}.`,
      question: worstTheme.meta.prompt,
      tone: "watch",
    });
  }
  if (blindSpots.length < 3 && last.score < maxScore) {
    blindSpots.push({
      id: "lowest-style",
      title: `${last.meta.name} is the style you reach for least`,
      observed: `The approach you report reaching for least. Its lightest statement: "${last.lowest.text}" — ${last.lowest.scaleLabel.toLowerCase()}.`,
      reading: `${last.meta.limits[0].charAt(0).toUpperCase()}${last.meta.limits[0].slice(1)} — but the mirror risk applies to under-use: an employee who ${last.meta.employeeClause} needs this response and is least likely to get it from you.`,
      question: `Who do you currently manage who fits that description?`,
      tone: "watch",
    });
  }
  if (blindSpots.length < 3 && ratingRange >= 2) {
    blindSpots.push({
      id: "weakest-statement",
      title: "Your single lightest behaviour",
      observed: `"${weakestItem.text}" — ${weakestItem.scaleLabel.toLowerCase()}, the lightest answer you gave anywhere in the exercise.`,
      reading: `One statement is not a pattern. It is, however, the most specific thing in this report to test: the behaviour is small enough to try deliberately next week and notice the result.`,
      question: `What would make this behaviour worth doing more often — and what currently stops it?`,
      tone: "watch",
    });
  }
  if (blindSpots.length < 3 && uniformThemes) {
    blindSpots.push({
      id: "undifferentiated-themes",
      title: "Your answers do not separate one behaviour from another",
      observed: `${
        themeRange < 0.05
          ? `All six behaviours — ${rankedThemes.map((t) => t.meta.short.toLowerCase()).join(", ")} — drew identical answers from you`
          : `All six behaviours — ${rankedThemes.map((t) => t.meta.short.toLowerCase()).join(", ")} — sit within a fraction of a point of each other`
      }.`,
      reading: `Giving instruction, giving feedback, listening and handing over decisions are different acts that cost different things, and a profile in which they score the same cannot say which of them you actually lead with. This is a limit of the answers given, not a finding about your leadership.`,
      question: `Rate two statements again with one specific person in mind — "I make most of the decisions about how to perform the task" and "I let the person take the lead in decision making". Do they still get the same number?`,
      tone: "watch",
    });
  }
  if (blindSpots.length < 3 && uniformSituations) {
    blindSpots.push({
      id: "same-response-every-state",
      title: "The same response to eight different employees",
      observed: `Situation 1 — an employee who ${SITUATION_META[1].employeeCondition} — and situation 8 — an employee who ${SITUATION_META[8].employeeCondition} — drew exactly the same response from you, as did the other six.`,
      reading: `The whole premise of this exercise is that those two people need different things from a manager. An identical response to both is the clearest development signal the instrument can produce — not because either response is wrong, but because one of them is being given to the wrong person.`,
      question: `Take the two people on your team furthest apart in experience. What did you actually do differently with them last week?`,
      tone: "watch",
    });
  }
  if (blindSpots.length < 3) {
    blindSpots.push({
      id: "scale-use",
      title: "How the scale was used limits what can be read",
      observed:
        ratingRange === 0
          ? `Your answers do not vary at all: every statement in the exercise drew "${allItems[0].scaleLabel.toLowerCase()}".`
          : `Your answers occupy a narrow band of the scale, clustered around "${anchor(ownMean).toLowerCase()}".`,
      reading: `A narrow spread of answers makes every comparison in this report rest on a small number of points. The analysis stands, but treat the ordering of your styles as provisional and the statement-level detail as the firmer ground.`,
      question: `Which two of the 24 statements describe behaviours you genuinely do at different rates? Start there.`,
      tone: "watch",
    });
  }

  // ---- trade-offs & implications ----------------------------------------
  const tradeoffs: Insight[] = [
    {
      label: `${first.meta.name} used where it does not fit`,
      text: `${first.meta.limits[0].charAt(0).toUpperCase()}${first.meta.limits[0].slice(1)}. Your strongest style is the one most likely to be applied by reflex, so this is the trade-off attached to your actual behaviour rather than a general caution.`,
    },
    {
      label: spread === 0 ? "One setting for four different needs" : `${last.meta.name} left under-used`,
      text:
        spread === 0
          ? `With all four styles level at ${maxScore}/42, no part of the model is under-used relative to the rest — but none of it is deliberately chosen either. The trade-off in this profile is not between styles; it is between responding to the person in front of you and responding the same way regardless of who they are.`
          : `${last.meta.strengths[0].charAt(0).toUpperCase()}${last.meta.strengths[0].slice(1)} — that contribution is the one your profile currently makes least often. The cost does not land on you; it lands on whoever on your team ${last.meta.employeeClause}.`,
    },
  ];

  const implications: Insight[] = [
    {
      label: "What people are likely to experience",
      text: `In your own words you ${clause(first.highest)}, and you ${clause(second.highest)}. Read together, that is ${first.meta.name.toLowerCase()} with ${second.meta.name.toLowerCase()} — attention to ${first.meta.direction === "high" ? "how the work gets done" : "how the person is doing"}${first.meta.support === "high" ? " and to how the person is feeling about it" : ""}.`,
    },
    {
      label: "Where a mismatch is most likely",
      text:
        spread === 0
          ? `Any of the four employee states could be the mismatch. Your profile reports the same behaviour for all of them, so the person most likely to be poorly served is simply whoever currently needs something other than your single setting — and nothing in these answers identifies who that is.`
          : `An employee who ${last.meta.employeeClause} needs ${last.meta.behaviours[0]} — the behaviour your answers report least. This is the one pairing of employee and manager where your profile is most likely to miss.`,
    },
    {
      label: "What changes if nothing changes",
      text:
        controlGap >= 1
          ? `Capable people stay capable at the task and get little practice at the decision. Over a year that shows up as a team that works well while you are there and stalls when you are not.`
          : participation.deltaOwn <= -0.4
            ? `You keep leading from your own read of each situation. That works until something changes quietly, and the people who could have told you earlier learn that you did not ask.`
            : encouragement.deltaOwn <= -0.4
              ? `Good work keeps happening and keeps going unremarked. The usual result is not resignation but drift: effort quietly settling at the level that goes unnoticed.`
              : `Your current pattern holds. The question worth returning to is whether each person on your team is getting the style that matches where they actually are, rather than the one you are most practised at.`,
    },
  ];

  const reflectionPrompts = [
    worstTheme.meta.prompt,
    rankedThemes[rankedThemes.length - 2].meta.prompt,
    uniformSituations
      ? `Every one of the eight situations drew the same response from you. Picture the employee in situation ${worstSit.id} — someone who ${worstSit.employeeCondition} — beside the employee in situation ${bestSit.id === worstSit.id ? 8 : bestSit.id}. What should be different?`
      : `Situation ${worstSit.id} described an employee who ${worstSit.employeeCondition}, and drew your lightest response. Who is that person on your team?`,
    widestPair.pairGap >= 3
      ? `Situations ${widestPair.situations[0].id} and ${widestPair.situations[1].id} describe the same readiness level but drew noticeably different answers from you. What is different about them in your mind?`
      : uniformRatings
        ? `If you had to pick the two statements in this exercise that you genuinely do most often, which would they be — and what stopped you separating them at the time?`
        : `Your strongest behaviour is that you ${clause(strongestItem)}. Which of your reports needs less of it?`,
  ];

  // ---- reflections -------------------------------------------------------
  const reflections = analyseReflections(input.learning || {});

  const levelOf = (themeId?: ThemeId, styleCode?: StyleCode): "high" | "low" | null => {
    if (themeId) {
      const tv = themeBy(themeId);
      if (tv.deltaOwn >= 0.25) return "high";
      if (tv.deltaOwn <= -0.25) return "low";
      return null;
    }
    if (styleCode) {
      const sv = styleViews.find((v) => v.code === styleCode)!;
      if (sv.deltaOwn >= 0.25) return "high";
      if (sv.deltaOwn <= -0.25) return "low";
      return null;
    }
    return null;
  };

  const reflectionBridges: ReflectionBridge[] = reflections.sections.map((sec) => {
    if (sec.items.every((i) => i.thin)) {
      return {
        key: sec.key,
        alignment: "none",
        text: `There is not enough written in this section to set against your ratings.`,
      };
    }
    const linked = sec.findings
      .map((f) => f.theme)
      .filter((t) => t.relatedTheme || t.relatedStyle);
    if (linked.length === 0) {
      return {
        key: sec.key,
        alignment: "new",
        text: `Nothing in this section maps onto a behaviour the 24 statements measure, so your ratings can neither support it nor contradict it. That is worth knowing: it means this intention will have to be checked against what happens at work rather than against this report.`,
      };
    }
    const theme = linked[0];
    const observed = levelOf(theme.relatedTheme, theme.relatedStyle);
    const refName = theme.relatedTheme
      ? THEME_META[theme.relatedTheme].label.toLowerCase()
      : `${STYLE_META[theme.relatedStyle!].name} (${theme.relatedStyle})`;
    const refValue = theme.relatedTheme
      ? anchor(themeBy(theme.relatedTheme).mean).toLowerCase()
      : anchor(styleViews.find((v) => v.code === theme.relatedStyle)!.mean).toLowerCase();

    if (observed === theme.expect) {
      return {
        key: sec.key,
        alignment: "agrees",
        text: `You wrote about ${theme.gloss}, and your answers point the same way: you report ${refName} ${refValue}, ${theme.expect === "high" ? "above" : "below"} the rest of your profile. Your reflection is not a guess — it is the pattern in your own behaviour, named before you saw it.`,
      };
    }
    if (observed === null) {
      return {
        key: sec.key,
        alignment: "new",
        text: `You wrote about ${theme.gloss}. Your answers on ${refName} sit level with the rest of your profile, so they neither confirm nor contradict it. The reflection may be about a specific person or episode rather than your general pattern — worth naming which.`,
      };
    }
    return {
      key: sec.key,
      alignment: "tension",
      text: `You wrote about ${theme.gloss}, but your answers run the other way: you report ${refName} ${refValue}, ${observed === "high" ? "above" : "below"} the rest of your profile. Either the module showed you something your own answers do not yet reflect, or the reflection is about a specific relationship rather than a habit. Both are useful, and they lead to different actions.`,
    };
  });

  const recurring = reflections.recurringThemeIds
    .map((id) => reflectionThemeById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const reflectionSynthesis = !reflections.anyContent
    ? `No written reflections were recorded with this attempt, so this report draws on your ratings alone.`
    : recurring.length > 0
      ? `One idea runs through more than one of your three sections: ${recurring[0].gloss}. That repetition is the most reliable signal in your written work — it survived being asked three different ways. ${
          uniformThemes
            ? `Because your answers place all six behaviours at much the same level, your writing rather than your profile is what the development plan is built from.`
            : `The development plan is built around it together with the lightest part of your profile, ${worstTheme.meta.label.toLowerCase()}.`
        }`
      : `Your three sections each go somewhere different, so there is no single through-line in the writing. ${
          uniformThemes
            ? `Your answers do not supply one either — all six behaviours sit at much the same level — so the plan starts with telling the four employee states apart rather than with a named weakness.`
            : `In that case your answers carry more weight for the plan: the lightest part of your profile is ${worstTheme.meta.label.toLowerCase()}, and the plan starts there.`
        }`;

  // ---- development plan --------------------------------------------------
  const reflectionMentions = (themeIds: string[]): string | null => {
    for (const sec of reflections.sections) {
      for (const f of sec.findings) {
        if (themeIds.includes(f.theme.id)) {
          const item = sec.items.find((i) => i.position === f.positions[0]);
          const quote = item && item.text.length > 0 ? quoteExcerpt(item.text, 120) : null;
          return `You named this yourself in your ${sec.key === "learn" ? "learning points" : sec.key === "keep" ? "keep-doing notes" : "stop-doing notes"}${quote ? `: "${quote}"` : ""}.`;
        }
      }
    }
    return null;
  };

  const priorities: Priority[] = [];

  if (controlGap >= 1 || s1.score - s4v.score >= 5) {
    priorities.push({
      rank: priorities.length + 1,
      title: "Move specific decisions across, not just tasks",
      why: `You ${anchor(ownership.mean).toLowerCase()} keep the method and the plan, and ${anchor(autonomy.mean).toLowerCase()} hand the decision across. Delegating the work while keeping the decision is the most common reason capable people stop developing.`,
      actions: [
        `Pick one recurring decision you currently make — a method, a priority call, a sequence — and name the person who will make it from now on.`,
        `Tell them the boundary rather than the answer: what they can decide alone, what needs a conversation, what is yours.`,
        `When they bring it back, respond to the reasoning and not only the outcome. The reasoning is the thing you are developing.`,
      ],
      indicator: `By week 4 one decision that reached you in week 1 no longer reaches you, and you can say who owns it.`,
      reflectionLink: reflectionMentions(["delegate-more", "stop-over-directing"]),
    });
  }

  if (participation.deltaOwn <= -0.3 || themeBy("participation").rank >= 5) {
    priorities.push({
      rank: priorities.length + 1,
      title: "Start difficult conversations with a question",
      why: `Listening, inviting concerns and acting as a sounding board are the behaviours that bring you information you do not already hold, and they sit low in your profile — "${participation.lowest.text}" is ${participation.lowest.scaleLabel.toLowerCase()}.`,
      actions: [
        `In your next three performance conversations, open with a question about their read of the situation and say nothing for the first two minutes.`,
        `Write down one thing you learned that you would not have predicted. If there is nothing, the question was too narrow.`,
        `Separate "tell me what happened" from "here is what I think" — do not run them in the same breath.`,
      ],
      indicator: `In three conversations you can name one fact per conversation that you did not know beforehand.`,
      reflectionLink: reflectionMentions(["listening", "ask-not-tell"]),
    });
  }

  if (encouragement.deltaOwn <= -0.3) {
    priorities.push({
      rank: priorities.length + 1,
      title: "Make recognition specific and routine",
      why: `The exercise asks about naming good work more often than about anything else, and your answers to it sit below the rest of your profile — you do it ${anchor(encouragement.mean).toLowerCase()}.`,
      actions: [
        `Twice a week, name one specific thing someone did well — the behaviour, not the result, and to them rather than about them.`,
        `Keep it concrete: "you caught the error in the third column before it shipped" lands; "great work" does not.`,
        `In your next team meeting, credit one piece of work publicly and say what made it good.`,
      ],
      indicator: `Eight specific pieces of recognition delivered inside four weeks, each one you could describe afterwards.`,
      reflectionLink: reflectionMentions(["recognition"]),
    });
  }

  if (feedback.deltaOwn <= -0.3) {
    priorities.push({
      rank: priorities.length + 1,
      title: "Shorten the feedback interval",
      why: `You give feedback ${anchor(feedback.mean).toLowerCase()}, below the rest of your reported behaviour. Feedback given late is information about a decision that has already been made.`,
      actions: [
        `Set a fifteen-minute weekly check-in with each direct report for the next four weeks — not a status update, a read on how the work is going.`,
        `Give one piece of corrective feedback within 48 hours of noticing it rather than saving it.`,
        `Pair each correction with the progress you have actually seen, so the two arrive together.`,
      ],
      indicator: `Every direct report has had at least three short feedback conversations with you inside the month.`,
      reflectionLink: reflectionMentions(["feedback"]),
    });
  }

  if (s2v.deltaOwn <= -0.3 && priorities.length < 3) {
    priorities.push({
      rank: priorities.length + 1,
      title: "Stay closer at the discouraged stage",
      why: `With the overwhelmed and the discouraged employee (situations 3 and 4) you report less than you do elsewhere, and "${s2v.lowest.text}" is ${s2v.lowest.scaleLabel.toLowerCase()}. This is the stage at which people disengage.`,
      actions: [
        `Identify one person who has started something new and lost momentum. Put a short conversation in the diary this week.`,
        `Lead with what has already improved and be specific about it, then ask what is in the way.`,
        `Agree one next step small enough to finish before you speak again.`,
      ],
      indicator: `That person can state, in their own words, what progress they have made and what the next step is.`,
      reflectionLink: reflectionMentions(["coaching-struggler", "support-confidence"]),
    });
  }

  if (s4v.score - s1.score >= 5 && priorities.length < 3) {
    priorities.push({
      rank: priorities.length + 1,
      title: "Front-load structure for genuine beginners",
      why: `You hand work over more readily than you supply structure — task guidance sits at ${anchor(directionTheme.mean).toLowerCase()} in your answers. Autonomy offered before capability arrives is experienced as being left alone.`,
      actions: [
        `For the next task you hand to someone new, write the first three steps down before you brief them.`,
        `Set the first check-in at the point where a mistake would still be cheap, and say why it is there.`,
        `Name the standard explicitly: what "done well" looks like for this piece of work.`,
      ],
      indicator: `A new starter can describe the first three steps and the standard back to you without looking anything up.`,
      reflectionLink: reflectionMentions(["clarity"]),
    });
  }

  if (priorities.length < 2 && uniformThemes) {
    priorities.push({
      rank: priorities.length + 1,
      title: "Separate the four responses before changing any of them",
      why: `Your six behaviours and your four approaches all came out at much the same level. Before a development priority can be drawn from this profile, your answers have to start distinguishing between behaviours that genuinely differ.`,
      actions: [
        `List everyone you manage against the four employee states in this report: new to the task, struggling, capable but unsure, able and confident.`,
        `Take the two people furthest apart on that list and write down what you actually did with each of them last week.`,
        `Re-read the statements for the two styles those people need (situations ${STYLE_META.S1.situationIds.join(" and ")} versus ${STYLE_META.S4.situationIds.join(" and ")}) with those two names in mind.`,
      ],
      indicator: `You can name, for two specific people, one behaviour you use with one of them and not with the other.`,
      reflectionLink: reflectionMentions(["adapt-to-person", "self-awareness"]),
    });
  }

  if (priorities.length < 2) {
    priorities.push({
      rank: priorities.length + 1,
      title: `Strengthen ${worstTheme.meta.label.toLowerCase()}`,
      why: `This is the lightest behaviour in your profile — you report it ${anchor(worstTheme.mean).toLowerCase()} — and its lightest statement is "${worstTheme.lowest.text}", ${worstTheme.lowest.scaleLabel.toLowerCase()}.`,
      actions: [
        `Choose one person and one situation where ${worstTheme.meta.definition} would make a visible difference this week.`,
        `Do it once deliberately and write down what happened — including if nothing did.`,
        `Decide from that whether it belongs in your routine or was a one-off fit.`,
      ],
      indicator: `You can describe one occasion where you did this on purpose and what changed as a result.`,
      reflectionLink: null,
    });
  }

  if (priorities.length < 3) {
    priorities.push({
      rank: priorities.length + 1,
      title: widestPair.pairGap >= 3
        ? `Even out your response within one readiness level`
        : `Test your strongest style where it may not fit`,
      why:
        widestPair.pairGap >= 3
          ? `Situations ${widestPair.situations[0].id} and ${widestPair.situations[1].id} describe the same readiness level but drew clearly different responses from you.`
          : `${first.meta.name} is your most practised response, which makes it the one most likely to be applied where it does not fit.`,
      actions:
        widestPair.pairGap >= 3
          ? [
              `Read both situations again and name what makes you respond differently to them.`,
              `Pick the one you under-responded to and apply the same behaviours you bring to the other.`,
              `Ask a peer whether your response to that employee state looks consistent from outside.`,
            ]
          : [
              `List your reports against the four employee states in this report (situations 1-2, 3-4, 5-6, 7-8).`,
              `Find the person whose state does not match your strongest style and choose one behaviour from the matching style to use with them.`,
              `Review at the end of the month whether their experience of you changed.`,
            ],
      indicator:
        widestPair.pairGap >= 3
          ? `You can state in one sentence what was driving the difference, and your intended response to that employee state is now the same in both cases.`
          : `Every direct report is mapped to a readiness level, and at least one is now getting a style other than your default.`,
      reflectionLink: reflectionMentions(["adapt-to-person", "self-awareness"]),
    });
  }

  const exercises: Exercise[] = [
    {
      title: "Readiness map of your team",
      how: `Write each person you manage against the four employee states this exercise uses: new to the task (situations 1-2), struggling or discouraged (3-4), capable but unsure (5-6), able and confident (7-8). Then write the style you actually use with each. Mismatches are your week's work.`,
      cadence: "Once, 20 minutes, then revisit monthly",
    },
    {
      title: "The decision log",
      how: `For five working days, note every decision you make that someone else could have made. At the end of the week pick the one with the lowest cost of being wrong and give it away permanently.`,
      cadence: "One week, two minutes a day",
    },
    {
      title: `Two-minute silence`,
      how: `In your next three one-to-ones, ask your opening question and then do not speak for two minutes. Note what you heard that you would not have predicted. It is the cheapest test there is of the listening behaviours in this report.`,
      cadence: "Three conversations",
    },
    {
      title: `Paired-situation re-read`,
      how: `Re-read situations ${widestPair.situations[0].id} and ${widestPair.situations[1].id} — both describe an employee with ${READINESS_BY_STYLE[widestPair.code]} — alongside your own answers to them. Write one sentence on what made the difference.`,
      cadence: "Once, 10 minutes",
    },
  ];

  const p1 = priorities[0];
  const p2 = priorities[1] || priorities[0];
  const stopNote = reflections.sections.find((s) => s.key === "stop");
  const keepNote = reflections.sections.find((s) => s.key === "keep");
  const stopQuote = stopNote?.items.find((i) => !i.thin)?.text || null;
  const keepQuote = keepNote?.items.find((i) => !i.thin)?.text || null;
  const shorten = (t: string, n = 90) => quoteExcerpt(t, n);

  const roadmap: RoadmapWeek[] = [
    {
      week: "Week 1",
      label: "Observe before changing anything",
      focus: `Establish what is actually happening, using your own profile as the hypothesis.`,
      actions: [
        exercises[0].title === "Readiness map of your team"
          ? `Build the readiness map: every report against the four employee states in this report.`
          : `Map your team against the four employee states.`,
        `Keep the decision log for five days (every decision someone else could have made).`,
        `Pick the single behaviour from Priority 1 you will change in week 2 — no earlier.`,
      ],
      indicator: `A written map of your team by readiness level, and a list of at least three decisions you could hand over.`,
    },
    {
      week: "Week 2",
      label: `Act on Priority 1`,
      focus: p1.title,
      actions: [p1.actions[0], p1.actions[1], `Note once, in a sentence, what happened when you did it.`],
      indicator: p1.indicator,
    },
    {
      week: "Week 3",
      label: `Add Priority 2 and hold Priority 1`,
      focus: p2.title,
      actions: [
        p2.actions[0],
        p1.actions[2] || p1.actions[0],
        stopQuote
          ? `Watch for the habit you wrote down yourself: "${shorten(stopQuote)}". Note each time you catch it.`
          : `Note each time your default style appears in a situation that called for another one.`,
      ],
      indicator: p2.indicator,
    },
    {
      week: "Week 4",
      label: "Check from outside your own view",
      focus: `Test whether anything changed for the people on the receiving end — the only place this matters.`,
      actions: [
        `Ask two reports one question: "what is different about how I have worked with you this month?" Do not explain the question.`,
        keepQuote
          ? `Check the behaviour you chose to keep: "${shorten(keepQuote)}". Is it still happening under pressure?`
          : `Check whether the behaviour from week 2 survived a busy week.`,
        `Re-read page one of this report and mark the two statements you would now answer differently.`,
      ],
      indicator: `Two pieces of unprompted feedback from your team, and two statements you would rate differently — with a reason for each.`,
    },
  ];

  const blindSpotIds = new Set(blindSpots.slice(0, 3).map((b) => b.id));
  const furtherFlags = flags.filter((f) => !blindSpotIds.has(f.id)).slice(0, 2);

  return {
    ownMean,
    totalRating,
    styles: styleViews,
    ranked,
    top,
    topGap,
    spread,
    flexibility,
    flexibilityLine,
    signal,
    situations: situationViews,
    rankedSituations,
    themes: themeViews,
    rankedThemes,
    emphasis,
    headline,
    subhead,
    profileParagraph,
    keyInsights,
    patterns,
    adaptabilityParagraph,
    consistencyNote,
    intendedVsObserved,
    flags,
    strengths,
    blindSpots: blindSpots.slice(0, 3),
    furtherFlags,
    tradeoffs,
    implications,
    reflectionPrompts,
    reflections,
    reflectionBridges,
    reflectionSynthesis,
    priorities: priorities.slice(0, 3),
    exercises,
    roadmap,
    dataCaveat,
  };
}

export { ADVERB, clause as behaviourClause };
