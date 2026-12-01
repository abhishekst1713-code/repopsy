// Deterministic, rule-based report model for the Managerial Response Exercise.
//
// This module READS the stored scoring result. It never recomputes, adjusts or
// overrides it: `raw`, `cf`, `final` and `dominant_styles` are passed through
// exactly as `lib/manager/scoring.ts` produced them. Everything else here is a
// descriptive view of the same 64 answers, clearly labelled as such in the report.
import "server-only";

import { MANAGER_PAIRS } from "./questions";
import { STYLE_DESCRIPTIONS, MORE_EFFECTIVE_STYLES } from "./styles";
import {
  STYLE_CONTENT,
  QUADRANT_INFO,
  QUADRANT_ORDER,
  STYLE_COLOR,
  type Quadrant,
} from "./styleContent";
import { buildInterpretation, type Interpretation } from "./interpretation";

/* ------------------------------------------------------------------ */
/* Input                                                               */
/* ------------------------------------------------------------------ */

export interface StoredStyleScore {
  name: string;
  row: number;
  raw: number;
  cf: number;
  final: number;
  isDominant: boolean;
  effectiveness: "more" | "less";
}

export interface StoredScores {
  total1s?: number;
  total2s?: number;
  maxScore?: number;
  grid?: number[][];
  onesPerRow?: number[];
  twosPerColumn?: number[];
  styles?: StoredStyleScore[];
}

/* ------------------------------------------------------------------ */
/* Output                                                              */
/* ------------------------------------------------------------------ */

export type Band = "Very low" | "Low" | "Moderate" | "High" | "Very high";

export interface StatementEvidence {
  pair: number;
  /** 1 = the style's statement was the first option, 2 = it was the second. */
  option: 1 | 2;
  text: string;
}

export interface StyleRow {
  name: string;
  row: number;
  raw: number;
  cf: number;
  final: number;
  isDominant: boolean;
  effectiveness: "more" | "less";
  rank: number;
  color: string;
  description: string;
  quadrant: Quadrant;
  counterpart: string;
  /** Endorsements where this style's statement was option 1 (the row half). Counts toward `raw`. */
  rowEndorsed: number;
  /** Endorsements where this style's statement was option 2 (the column half). Not counted in `raw`. */
  colEndorsed: number;
  /** rowEndorsed + colEndorsed, out of 16. Across the eight styles this always totals 64. */
  combined: number;
  combinedRank: number;
  share: number;
  band: Band;
  /** Up to three statements of this style that the respondent actually chose. */
  chosen: StatementEvidence[];
  /** Up to two statements of this style that the respondent passed over. */
  declined: StatementEvidence[];
  reading: string;
}

export interface QuadrantRow {
  key: Quadrant;
  label: string;
  axes: string;
  description: string;
  score: number;
  share: number;
  lessName: string;
  lessScore: number;
  moreName: string;
  moreScore: number;
}

export interface Finding {
  n: number;
  title: string;
  evidence: string;
  statements: StatementEvidence[];
  reading: string;
  implication: string;
  caution: string;
  prompt: string;
}

export interface ImplicationRow {
  area: string;
  text: string;
  source: string;
}

export interface MatrixRow {
  observation: string;
  suggests: string;
  action: string;
}

export interface RankingRow {
  name: string;
  raw: number;
  cf: number;
  final: number;
  /** Raw score this style would need to overtake the current leader. */
  needRaw: number;
  /** How many more statement-1 choices that is than the respondent made. */
  delta: number;
  reachable: boolean;
}

export interface RoadmapWeek {
  label: string;
  focus: string;
  actions: string[];
  indicator: string;
}

export interface ReportModel {
  styles: StyleRow[];
  byStyle: Record<string, StyleRow>;
  rankedByFinal: StyleRow[];
  rankedByCombined: StyleRow[];
  dominant: StyleRow[];
  dominantTitle: string;
  dominantPhrase: string;
  isTie: boolean;
  runnerUp: StyleRow | null;
  margin: number;
  lowest: StyleRow;
  topMore: StyleRow;
  topLess: StyleRow;

  grid: number[][];
  total1s: number;
  total2s: number;
  maxFinal: number;
  minFinal: number;

  quadrants: QuadrantRow[];
  topQuadrant: QuadrantRow;
  weakQuadrant: QuadrantRow;
  taskPct: number;
  relationshipPct: number;
  effectivenessPct: number;
  moreSum: number;
  lessSum: number;

  ranking: RankingRow[];
  rankingNote: string;
  spread: { range: number; sd: number; label: string; note: string };
  responseSet: { label: string; note: string; lean: "balanced" | "first" | "second" };
  consistency: { meanGap: number; label: string; note: string; widest: StyleRow[] };

  headline: string;
  profileParagraph: string;
  evidenceLine: string;
  practiceParagraph: string;
  patternBullets: string[];
  strengths: { style: string; text: string }[];
  limitations: { style: string; text: string }[];
  implications: ImplicationRow[];
  priority: {
    title: string;
    rationale: string;
    target: string;
    toward: string;
    actions: string[];
  };

  findings: Finding[];
  observations: string[];
  matrix: MatrixRow[];
  scenario: { title: string; situation: string; likely: string; alternative: string };
  reflectionQuestions: string[];
  roadmap: RoadmapWeek[];

  methodNotes: string[];
  scale: { rawMin: number; rawMax: number; finalMin: number; finalMax: number };
  /**
   * The psychometric reading of everything above: bands and what they mean,
   * profile indices with a confidence qualifier, themes, derailers and the
   * statement of how far the result can be trusted. Interpretation only — it
   * contains no scores and changes none.
   */
  interpretation: Interpretation;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const STYLE_ORDER = [
  "Deserter",
  "Missionary",
  "Autocrat",
  "Compromiser",
  "Bureaucrat",
  "Developer",
  "Benevolent Autocrat",
  "Executive",
];

export function signed(n: number): string {
  return n > 0 ? `+${n}` : `${n}`;
}

/** Correction factors always carry an explicit sign, including +0. */
export function signedCf(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

function clip(text: string, max = 118): string {
  const t = text.trim().replace(/\s+/g, " ");
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return `${cut.slice(0, sp > 40 ? sp : max)}…`;
}

function bandOf(combined: number): Band {
  if (combined >= 12) return "Very high";
  if (combined >= 10) return "High";
  if (combined >= 7) return "Moderate";
  if (combined >= 4) return "Low";
  return "Very low";
}

function competitionRank<T>(items: T[], value: (t: T) => number): Map<T, number> {
  const sorted = [...items].sort((a, b) => value(b) - value(a));
  const out = new Map<T, number>();
  sorted.forEach((item, i) => {
    if (i > 0 && value(item) === value(sorted[i - 1])) {
      out.set(item, out.get(sorted[i - 1])!);
    } else {
      out.set(item, i + 1);
    }
  });
  return out;
}

function listNames(names: string[]): string {
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function sd(values: number[]): number {
  const m = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.sqrt(values.reduce((a, b) => a + (b - m) ** 2, 0) / values.length);
}

/* ------------------------------------------------------------------ */
/* Build                                                               */
/* ------------------------------------------------------------------ */

export function buildReportModel(
  scores: StoredScores | null | undefined,
  storedDominant: string[] | null | undefined
): ReportModel | null {
  const stored = scores?.styles;
  const grid = scores?.grid;
  if (!stored || stored.length !== 8 || !grid || grid.length !== 8) return null;

  const onesPerRow = scores?.onesPerRow ?? grid.map((r) => r.filter((v) => v === 1).length);
  const twosPerColumn =
    scores?.twosPerColumn ??
    Array.from({ length: 8 }, (_, c) => grid.reduce((n, r) => n + (r[c] === 2 ? 1 : 0), 0));
  const total1s = scores?.total1s ?? onesPerRow.reduce((a, b) => a + b, 0);
  const total2s = scores?.total2s ?? 64 - total1s;

  /* --- per-style enrichment ------------------------------------- */

  const base = STYLE_ORDER.map((name) => {
    const s = stored.find((x) => x.name === name) ?? stored[STYLE_ORDER.indexOf(name)];
    const row = s.row;
    const content = STYLE_CONTENT[name];

    const rowEndorsed = onesPerRow[row] ?? 0;
    const colEndorsed = twosPerColumn[row] ?? 0;
    const combined = rowEndorsed + colEndorsed;

    // Statement-level evidence. In cell (r, c) option 1 belongs to style r and
    // option 2 belongs to style c, so a style's statements sit in its own row
    // (as option 1) and its own column (as option 2).
    const chosen: StatementEvidence[] = [];
    const declined: StatementEvidence[] = [];
    for (let c = 0; c < 8; c++) {
      const pair = row * 8 + c;
      const entry: StatementEvidence = { pair: pair + 1, option: 1, text: MANAGER_PAIRS[pair][0] };
      (grid[row][c] === 1 ? chosen : declined).push(entry);
    }
    for (let r = 0; r < 8; r++) {
      if (r === row) continue; // the diagonal pair is already counted above
      const pair = r * 8 + row;
      const entry: StatementEvidence = { pair: pair + 1, option: 2, text: MANAGER_PAIRS[pair][1] };
      (grid[r][row] === 2 ? chosen : declined).push(entry);
    }

    const band = bandOf(combined);
    const reading =
      band === "Very high" || band === "High"
        ? content.highReading
        : band === "Very low" || band === "Low"
          ? content.lowReading
          : content.midReading;

    return {
      name,
      row,
      raw: s.raw,
      cf: s.cf,
      final: s.final,
      isDominant: s.isDominant,
      effectiveness: s.effectiveness,
      rank: 0,
      color: STYLE_COLOR[name],
      description: STYLE_DESCRIPTIONS[name],
      quadrant: content.quadrant,
      counterpart: content.counterpart,
      rowEndorsed,
      colEndorsed,
      combined,
      combinedRank: 0,
      share: Math.round((combined / 64) * 1000) / 10,
      band,
      chosen: chosen.slice(0, 3),
      declined: declined.slice(0, 2),
      reading,
    } as StyleRow;
  });

  const finalRanks = competitionRank(base, (s) => s.final);
  const combinedRanks = competitionRank(base, (s) => s.combined);
  base.forEach((s) => {
    s.rank = finalRanks.get(s)!;
    s.combinedRank = combinedRanks.get(s)!;
  });

  const styles = base;
  const byStyle = Object.fromEntries(styles.map((s) => [s.name, s])) as Record<string, StyleRow>;
  const rankedByFinal = [...styles].sort((a, b) => b.final - a.final || a.row - b.row);
  const rankedByCombined = [...styles].sort((a, b) => b.combined - a.combined || a.row - b.row);

  // The dominant style comes from the stored scoring result, untouched.
  const dominantNames =
    storedDominant && storedDominant.length > 0
      ? storedDominant
      : styles.filter((s) => s.isDominant).map((s) => s.name);
  const dominant = dominantNames.map((n) => byStyle[n]).filter(Boolean);
  const isTie = dominant.length > 1;
  const maxFinal = Math.max(...styles.map((s) => s.final));
  const minFinal = Math.min(...styles.map((s) => s.final));

  const nonDominant = rankedByFinal.filter((s) => !dominant.includes(s));
  const runnerUp = nonDominant[0] ?? null;
  const margin = runnerUp ? maxFinal - runnerUp.final : 0;
  const lowest = rankedByFinal[rankedByFinal.length - 1];

  const moreList = styles.filter((s) => (MORE_EFFECTIVE_STYLES as readonly string[]).includes(s.name));
  const lessList = styles.filter((s) => !(MORE_EFFECTIVE_STYLES as readonly string[]).includes(s.name));
  const topMore = [...moreList].sort((a, b) => b.combined - a.combined)[0];
  const topLess = [...lessList].sort((a, b) => b.combined - a.combined)[0];

  const dominantTitle =
    dominant.length === 1
      ? dominant[0].name
      : `${listNames(dominant.map((d) => d.name))} — tied`;
  // Reads correctly mid-sentence, where the em dash of dominantTitle does not.
  const dominantPhrase =
    dominant.length === 1
      ? dominant[0].name
      : `${listNames(dominant.map((d) => d.name))} (tied)`;

  /* --- quadrants and orientation --------------------------------- */

  const quadrants: QuadrantRow[] = QUADRANT_ORDER.map((key) => {
    const info = QUADRANT_INFO[key];
    const less = byStyle[info.less];
    const more = byStyle[info.more];
    const score = less.combined + more.combined;
    return {
      key,
      label: info.label,
      axes: info.axes,
      description: info.description,
      score,
      share: Math.round((score / 64) * 1000) / 10,
      lessName: less.name,
      lessScore: less.combined,
      moreName: more.name,
      moreScore: more.combined,
    };
  });
  const quadSorted = [...quadrants].sort((a, b) => b.score - a.score);
  const topQuadrant = quadSorted[0];
  const weakQuadrant = quadSorted[quadSorted.length - 1];
  const tiedTopQuadrants = quadSorted.filter((q) => q.score === topQuadrant.score);

  const qScore = (k: Quadrant) => quadrants.find((q) => q.key === k)!.score;
  const taskPct = Math.round(((qScore("Dedicated") + qScore("Integrated")) / 64) * 100);
  const relationshipPct = Math.round(((qScore("Related") + qScore("Integrated")) / 64) * 100);
  const moreSum = moreList.reduce((a, s) => a + s.combined, 0);
  const lessSum = 64 - moreSum;
  const effectivenessPct = Math.round((moreSum / 64) * 100);

  /* --- shape of the profile -------------------------------------- */

  const combinedValues = styles.map((s) => s.combined);
  const range = Math.max(...combinedValues) - Math.min(...combinedValues);
  const spreadSd = Math.round(sd(combinedValues) * 10) / 10;
  const spreadLabel =
    spreadSd >= 3.2
      ? "Sharply differentiated"
      : spreadSd >= 2
        ? "Clearly differentiated"
        : spreadSd >= 1.2
          ? "Moderately differentiated"
          : "Flat";
  const spreadNote =
    spreadSd >= 3.2
      ? "A small number of styles carry most of your choices. Your management repertoire is concentrated, which makes you predictable — an advantage when the situation suits your default and a constraint when it does not."
      : spreadSd >= 2
        ? "Your choices cluster around a few styles while still drawing on the rest. There is a recognisable default and some range around it."
        : spreadSd >= 1.2
          ? "Your choices are spread fairly evenly across the eight styles, with a mild preference. This can indicate genuine situational flexibility, or that no approach is yet strongly established."
          : "Your choices are distributed almost evenly across all eight styles. Very flat profiles are hard to interpret: they may reflect real flexibility, or a reluctance to commit to either option in the pairs.";

  const lean: "balanced" | "first" | "second" =
    Math.abs(total1s - 32) <= 6 ? "balanced" : total1s > 32 ? "first" : "second";
  const responseSet = {
    lean,
    label:
      lean === "balanced"
        ? "Balanced"
        : lean === "first"
          ? "Leaning to the first statement"
          : "Leaning to the second statement",
    note:
      lean === "balanced"
        ? `You chose the first statement ${total1s} times and the second ${total2s} times, close to the even split of 32/32. Your raw scores are not distorted by a habitual preference for one side of the pair.`
        : lean === "first"
          ? `You chose the first statement ${total1s} times against ${total2s} second choices. Because every raw score counts only first-statement choices, all eight of your raw and final scores are lifted together by this lean — the ordering between styles is more informative than the absolute level.`
          : `You chose the second statement ${total2s} times against ${total1s} first choices. Because every raw score counts only first-statement choices, all eight of your raw and final scores are lowered together by this lean — the ordering between styles is more informative than the absolute level.`,
  };

  // Does a style attract the same support when its statement appears second as
  // when it appears first? Centre out the overall first/second lean so the
  // comparison is fair.
  const rowExp = total1s / 8;
  const colExp = total2s / 8;
  const gaps = styles.map((s) => ({
    s,
    gap: Math.abs(s.rowEndorsed - rowExp - (s.colEndorsed - colExp)),
  }));
  const meanGap = Math.round((gaps.reduce((a, g) => a + g.gap, 0) / 8) * 10) / 10;
  const widest = [...gaps].sort((a, b) => b.gap - a.gap).slice(0, 2).map((g) => g.s);
  const consistency = {
    meanGap,
    label: meanGap < 1.3 ? "Consistent" : meanGap < 2.2 ? "Mostly consistent" : "Position-sensitive",
    note:
      meanGap < 1.3
        ? "Each style drew similar support whether its statement appeared first or second in the pair. Your profile is unlikely to be an artefact of how the pairs were laid out."
        : meanGap < 2.2
          ? `Most styles drew similar support in either position, with some variation for ${listNames(widest.map((s) => s.name))}. Treat those two scores with slightly more caution than the rest.`
          : `Several styles drew noticeably different support depending on whether their statement appeared first or second — ${listNames(widest.map((s) => s.name))} most of all. Where the position of a statement moves the answer, the score for that style is less stable.`,
    widest,
  };

  // What it would take, in raw statement-1 choices, for each style that is not
  // currently leading to overtake the leader. This is arithmetic on the fixed
  // correction factors, not a prediction.
  const ranking: RankingRow[] = rankedByFinal
    .filter((st) => !st.isDominant)
    .map((st) => {
      const needRaw = maxFinal - st.cf + 1;
      return {
        name: st.name,
        raw: st.raw,
        cf: st.cf,
        final: st.final,
        needRaw,
        delta: needRaw - st.raw,
        reachable: needRaw <= 8,
      };
    });

  const cfSpread = Math.max(...styles.map((x) => x.cf)) - Math.min(...styles.map((x) => x.cf));
  const unreachable = ranking.filter((r) => !r.reachable).map((r) => r.name);
  const rankingNote = `The correction factors span ${cfSpread} points, which is wider than most of the gaps between your raw scores. One consequence is worth stating plainly: with Bureaucrat at ${signed(
    byStyle.Bureaucrat.cf
  )} and Executive at ${signed(
    byStyle.Executive.cf
  )}, Executive has to out-score Bureaucrat by seven raw points before it can lead, while Bureaucrat leads on equal raw scores. ${
    unreachable.length > 0
      ? `On your answer sheet, ${listNames(
          unreachable
        )} could not reach the top of this ranking even with a perfect raw score of 8.`
      : `On your answer sheet every style could still reach the top with a high enough raw score.`
  } This is a property of the instrument's scoring rule, not of your management.`;

  /* --- narrative -------------------------------------------------- */

  const domNames = dominant.map((d) => d.name);
  const headline = isTie
    ? `${listNames(
        domNames
      )} sit level at the top of your profile. You are not managing from a single default: these patterns alternate, and which one appears is decided more by the situation in front of you than by preference.`
    : margin >= 3
      ? `${domNames[0]} is the pattern your answers return to most consistently, and it sits clearly ahead of the rest. This is the approach your team will come to expect from you.`
      : `${domNames[0]} leads your profile, but only narrowly — ${
          runnerUp?.name
        } runs close behind. Read the two together rather than treating the ranking as settled; in practice you are likely to move between them.`;

  // When quadrants tie at the top, lead the prose with the one that agrees with
  // the task/relationship sentence above it, so the paragraph does not appear to
  // contradict itself. The figures still come from topQuadrant.
  const leanKeys: Quadrant[] =
    taskPct > relationshipPct
      ? ["Dedicated", "Integrated"]
      : relationshipPct > taskPct
        ? ["Related", "Integrated"]
        : [];
  const proseQuadrant =
    tiedTopQuadrants.length > 1
      ? (tiedTopQuadrants.find((q) => leanKeys.includes(q.key)) ?? topQuadrant)
      : topQuadrant;

  const favouredInTopQuadrant =
    proseQuadrant.moreScore >= proseQuadrant.lessScore ? proseQuadrant.moreName : proseQuadrant.lessName;
  const otherInTopQuadrant =
    proseQuadrant.moreScore >= proseQuadrant.lessScore ? proseQuadrant.lessName : proseQuadrant.moreName;
  const leastUsed = rankedByCombined[7];

  const profileParagraph = [
    taskPct > relationshipPct + 6
      ? "When a situation forces a choice between the work and the people doing it, your answers resolve toward the work."
      : relationshipPct > taskPct + 6
        ? "When a situation forces a choice between the work and the people doing it, your answers resolve toward the people."
        : "When a situation forces a choice between the work and the people doing it, your answers do not consistently favour either — you weigh both and let the situation settle it.",
    `That emphasis shows up most clearly as a ${proseQuadrant.label} orientation: ${
      proseQuadrant.description.charAt(0).toLowerCase() + proseQuadrant.description.slice(1)
    }`,
    favouredInTopQuadrant === proseQuadrant.moreName
      ? `Within it you lean to ${favouredInTopQuadrant}, the expression of that orientation which holds up across the widest range of situations.`
      : `Within it you lean to ${favouredInTopQuadrant} rather than ${otherInTopQuadrant} — the same underlying priorities, applied in a way that tends to work in fewer situations.`,
    `${leastUsed.name} is the pattern you reach for least often.`,
    spreadSd >= 2
      ? "A small number of styles carry most of your answers. That makes you predictable, which helps when the situation suits your default and costs you when it does not."
      : "Your preferences are closely spaced across the eight styles, which usually means you adapt to the situation rather than applying one approach everywhere.",
  ].join(" ");

  // All the figures behind the paragraph above, in one place, so the prose does
  // not have to carry them.
  const evidenceLine = [
    `Final scores ${signed(minFinal)} to ${signed(maxFinal)}.`,
    `All 64 choices — highest ${rankedByCombined
      .slice(0, 2)
      .map((x) => `${x.name} ${x.combined}`)
      .join(", ")}; lowest ${leastUsed.name} ${leastUsed.combined} (of 16 each).`,
    `More-effective share ${effectivenessPct}% (${moreSum} of 64).`,
    `Quadrants — ${quadrants.map((q) => `${q.label} ${q.score}`).join(", ")}.`,
    `Task ${taskPct}% / relationship ${relationshipPct}%.`,
  ].join(" ");

  const patternBullets: string[] = [
    `${spreadLabel} profile — the eight combined totals span ${range} points (standard deviation ${spreadSd.toFixed(1)}).`,
    `Task emphasis ${taskPct}% against relationship emphasis ${relationshipPct}%, so your choices lean ${
      taskPct > relationshipPct + 6
        ? "toward getting the work done"
        : relationshipPct > taskPct + 6
          ? "toward the people doing the work"
          : "evenly across the work and the people"
    }.`,
    `Within ${topQuadrant.label}, you favoured ${
      topQuadrant.moreScore >= topQuadrant.lessScore ? topQuadrant.moreName : topQuadrant.lessName
    } over ${
      topQuadrant.moreScore >= topQuadrant.lessScore ? topQuadrant.lessName : topQuadrant.moreName
    }.`,
    `${responseSet.label.toLowerCase()} response pattern: ${total1s} first choices to ${total2s} second choices.`,
  ];

  const strengthSources = [rankedByCombined[0], rankedByCombined[1], topMore].filter(
    (s, i, arr) => arr.findIndex((x) => x.name === s.name) === i
  );
  const strengths = strengthSources.slice(0, 3).map((s) => ({
    style: `${s.name} · ${s.band.toLowerCase()}`,
    text: STYLE_CONTENT[s.name].strength,
  }));

  const limitSources = [
    rankedByCombined[0],
    topLess,
    [...moreList].sort((a, b) => a.combined - b.combined)[0],
  ].filter((s, i, arr) => arr.findIndex((x) => x.name === s.name) === i);
  const limitations = limitSources.slice(0, 3).map((s, i) => ({
    style: `${s.name} · ${s.band.toLowerCase()}`,
    text:
      i === 2 && s.combined <= 6
        ? `Least used of the more-effective styles. ${STYLE_CONTENT[s.name].strength} That contribution is largely absent from your current repertoire.`
        : STYLE_CONTENT[s.name].risk,
  }));

  const impSource = dominant[0];
  const secondary = rankedByCombined.find((s) => s.name !== impSource.name)!;
  const impA = STYLE_CONTENT[impSource.name].implications;
  const impB = STYLE_CONTENT[secondary.name].implications;
  const implications: ImplicationRow[] = [
    { area: "Decision-making", text: impA.decisions, source: impSource.name },
    { area: "Delegation", text: impA.delegation, source: impSource.name },
    { area: "Accountability", text: impA.accountability, source: impSource.name },
    { area: "Employee development", text: impB.development, source: secondary.name },
    { area: "Communication", text: impB.communication, source: secondary.name },
    { area: "Team management", text: impA.team, source: impSource.name },
  ];

  const practiceParagraph = `Day to day, a profile led by ${impSource.name} means ${
    STYLE_CONTENT[impSource.name].practiceBrief
  } The next strongest pull in your answers is ${secondary.name}, which adds a second tendency: ${
    STYLE_CONTENT[secondary.name].practiceBrief
  }`;

  /* --- development priority --------------------------------------- */

  const shiftAway = topLess.combined >= topMore.combined || topLess.combined >= 9;
  const target = shiftAway ? topLess : topMore;
  const toward = shiftAway ? byStyle[topLess.counterpart] : byStyle[QUADRANT_INFO[weakQuadrant.key].more];

  const priority = {
    title: shiftAway
      ? `Convert ${target.name} into ${toward.name}`
      : `Extend ${target.name} into the ${weakQuadrant.label} quadrant`,
    rationale: shiftAway
      ? `${target.name} is the style your answers return to most, and it is one of the four the exercise classes as less effective — approaches that work in fewer situations, not wrong ones. ${toward.name} sits in the same ${target.quadrant} quadrant, so it rests on the same underlying priorities, applied in a way that holds up more widely. That is what makes it the shortest move available to you: the development task is not to change what you care about, but to change how it shows up.`
      : `${target.name} already leads your profile and is one of the more-effective four, so there is little to gain from reinforcing it. Your thinnest area is the ${weakQuadrant.label} quadrant — ${weakQuadrant.description.toLowerCase()} Building a credible second gear there is what turns a strong default into situational range.`,
    target: target.name,
    toward: toward.name,
    actions: Array.from(
      new Set([
        STYLE_CONTENT[target.name].action,
        STYLE_CONTENT[toward.name].action,
        STYLE_CONTENT[QUADRANT_INFO[weakQuadrant.key].more].action,
      ])
    ).slice(0, 3),
  };

  /* --- findings ---------------------------------------------------- */

  const findings: Finding[] = [];

  findings.push({
    n: 1,
    title: isTie
      ? `Your highest score is shared by ${listNames(domNames)}`
      : `${domNames[0]} is your dominant style`,
    evidence: isTie
      ? `${domNames
          .map((n) => `${n} ${byStyle[n].raw} ${signedCf(byStyle[n].cf)} = ${signed(byStyle[n].final)}`)
          .join(" · ")}. No other style reaches ${signed(maxFinal)}.`
      : `${domNames[0]}: raw ${dominant[0].raw} of 8 ${signedCf(dominant[0].cf)} = ${signed(
          dominant[0].final
        )} · runner-up ${runnerUp?.name} ${signed(runnerUp?.final ?? 0)}, margin ${margin}.`,
    statements: dominant[0].chosen.slice(0, 2),
    reading: `Reading the statements rather than the number: ${dominant[0].reading}`,
    implication: `This is the response your team will learn to expect from you by default. ${STYLE_CONTENT[dominant[0].name].context}`,
    caution: isTie
      ? "A tie means the exercise could not separate these styles on your answers. Treat the tied styles as a combination to explore rather than a single verdict, and note that the correction factors differ between them."
      : margin <= 2
        ? `A ${margin}-point margin is narrow. A handful of different choices would have changed which style came out on top, so read ${domNames[0]} and ${runnerUp?.name} together rather than treating the ranking as settled.`
        : "A preference measured at one point in time is not a fixed trait. It reflects how you answered about the situations described, not a limit on how you can manage.",
    prompt: `Where in the last month did ${domNames[0]} serve you well, and where did it cost you something?`,
  });

  const favouredInQuad =
    topQuadrant.moreScore >= topQuadrant.lessScore ? topQuadrant.moreName : topQuadrant.lessName;
  const otherInQuad =
    topQuadrant.moreScore >= topQuadrant.lessScore ? topQuadrant.lessName : topQuadrant.moreName;
  findings.push({
    n: 2,
    title:
      tiedTopQuadrants.length > 1
        ? `Your emphasis is split between the ${listNames(
            tiedTopQuadrants.map((q) => q.label)
          )} quadrants`
        : `Your emphasis sits in the ${topQuadrant.label} quadrant`,
    evidence: `${quadrants
      .map((q) => `${q.label} ${q.score}`)
      .join(" · ")} of 64. ${topQuadrant.label} = ${topQuadrant.moreName} ${
      topQuadrant.moreScore
    } + ${topQuadrant.lessName} ${topQuadrant.lessScore}. Task ${taskPct}% / relationship ${relationshipPct}%.`,
    statements: byStyle[favouredInQuad].chosen.slice(0, 1),
    reading: `${topQuadrant.description} Within that quadrant you leaned to ${favouredInQuad} rather than ${otherInQuad}, which is the ${
      favouredInQuad === topQuadrant.moreName ? "more" : "less"
    }-effective expression of the same orientation.`,
    implication: `To the team this reads as a standing answer to what you actually weigh: ${topQuadrant.axes.toLowerCase()}, expressed mainly as ${favouredInQuad}. ${
      favouredInQuad === topQuadrant.moreName
        ? "That is the version of this orientation that holds up across the widest range of situations."
        : `${topQuadrant.moreName} is the same orientation applied more durably, and the shorter move from where you are.`
    }`,
    caution: `Quadrants are a framework for grouping the eight styles, not a separate measurement. A thin ${weakQuadrant.label} showing may mean you rarely need that approach in your role, rather than that you cannot use it.`,
    prompt: `When did you last manage a situation that called for a ${weakQuadrant.label.toLowerCase()} approach — ${weakQuadrant.description.toLowerCase().replace(/\.$/, "")}?`,
  });

  findings.push({
    n: 3,
    title:
      effectivenessPct >= 55
        ? "Your choices lean toward the more-effective four"
        : effectivenessPct <= 45
          ? "Your choices lean toward the less-effective four"
          : "Your choices split almost evenly across the effectiveness classification",
    evidence: `More-effective ${moreSum} of 64 (${effectivenessPct}%) · less-effective ${lessSum} (${
      100 - effectivenessPct
    }%). Strongest on each side: ${topMore.name} ${topMore.combined}, ${topLess.name} ${
      topLess.combined
    }.`,
    statements: [topLess.chosen[0], topMore.chosen[0]].filter(Boolean) as StatementEvidence[],
    reading:
      effectivenessPct >= 55
        ? `Most of what you endorsed falls on the side the exercise treats as more effective, led by ${topMore.name}. The sharpest remaining pull is ${topLess.name}.`
        : effectivenessPct <= 45
          ? `More of your choices fell to the less-effective four, led by ${topLess.name}. The strongest more-effective style in your profile is ${topMore.name}, which is the foothold to build from.`
          : `Your endorsements divide almost evenly, with ${topLess.name} and ${topMore.name} leading each side. The exercise is picking up both patterns in roughly equal measure.`,
    implication:
      effectivenessPct >= 55
        ? `The useful consequence is that your instincts and the exercise's more-effective set already point the same way most of the time. The work sits at the edges — in the ${
            100 - effectivenessPct
          }% of choices that went the other way, which tend to be the ones made under time pressure.`
        : effectivenessPct <= 45
          ? `That is a finding about default choices rather than capability. ${topMore.name} already accounts for ${topMore.combined} of your 64 choices, which makes it the existing pattern to extend rather than a new one to acquire.`
          : `Both patterns are live in your profile in roughly equal measure, which usually means the situation decides which one appears. Knowing what triggers the switch matters more here than strengthening any single style.`,
    caution:
      "“More effective” and “less effective” are the exercise's own labels for style families, not a judgement of you or a measure of your results. Any style can be right in the situation it suits; the classification describes how often each tends to work across situations.",
    prompt: `Pick the single statement you endorsed that you would least want a direct report to read back to you. What made it the honest answer at the time?`,
  });

  findings.push({
    n: 4,
    title: `${lowest.name} is the style you used least`,
    evidence: `${lowest.name}: raw ${lowest.raw} of 8 ${signed(lowest.cf)} = ${signed(
      lowest.final
    )} · ${lowest.combined} of 64 choices overall.`,
    statements: lowest.declined.slice(0, 2),
    reading: `${lowest.reading.charAt(0).toUpperCase()}${lowest.reading.slice(1)} ${
      lowest.effectiveness === "more"
        ? `Because ${lowest.name} is one of the four more-effective styles, its absence is worth more attention than a low band on a less-effective style would be.`
        : `A low score on a less-effective style is usually a good sign; it means that pattern is not a pull for you.`
    }`,
    implication: STYLE_CONTENT[lowest.name].context,
    caution: `A low band means these statements lost out to the alternative in the pair, not that you never behave this way. In a forced choice, a reasonable option can go unchosen throughout simply because it was always up against something you valued more.`,
    prompt:
      lowest.effectiveness === "more"
        ? `What would have to be true about your team or your workload for ${lowest.name} to become a realistic option?`
        : `Is there any situation in your role where a measured dose of ${lowest.name} would actually be the right call?`,
  });

  /* --- compact observations --------------------------------------- */

  const observations: string[] = [
    `${spreadLabel} profile. ${spreadNote}`,
    `${responseSet.label}. ${responseSet.note}`,
    `${consistency.label} across statement position. ${consistency.note}`,
  ];

  /* --- evidence to recommendation --------------------------------- */

  // If the dominant style is also the strongest less-effective style, the next
  // row would repeat it verbatim, so step down to the one below it.
  const matrixLess =
    topLess.name === dominant[0].name
      ? [...lessList]
          .filter((x) => x.name !== dominant[0].name)
          .sort((a, b) => b.combined - a.combined)[0]
      : topLess;

  const matrix: MatrixRow[] = [
    {
      observation: `${dominantPhrase} ${isTie ? "lead your profile jointly" : "leads your profile"}.`,
      suggests: STYLE_CONTENT[dominant[0].name].risk,
      action: STYLE_CONTENT[dominant[0].name].action,
    },
    {
      observation: `${matrixLess.name} is prominent in your answers${
        matrixLess.name === topLess.name ? ", the strongest of the less-effective four" : ""
      }.`,
      suggests: STYLE_CONTENT[matrixLess.name].risk,
      action: `Use ${matrixLess.counterpart} as the substitute: ${STYLE_CONTENT[
        matrixLess.counterpart
      ].action.charAt(0).toLowerCase()}${STYLE_CONTENT[matrixLess.counterpart].action.slice(1)}`,
    },
    {
      observation: `${weakQuadrant.label} is the orientation your answers draw on least.`,
      suggests: `${weakQuadrant.description} That approach is largely missing from your repertoire, so situations needing it are likely to be handled with a style that does not fit them.`,
      action: STYLE_CONTENT[QUADRANT_INFO[weakQuadrant.key].more].action,
    },
    {
      observation:
        taskPct > relationshipPct + 6
          ? "Close calls resolve toward the work rather than the people."
          : relationshipPct > taskPct + 6
            ? "Close calls resolve toward the people rather than the work."
            : "Close calls do not consistently resolve either way.",
      suggests:
        taskPct > relationshipPct + 6
          ? "Your choices consistently resolve toward the work. Over time this tends to produce delivery with thin commitment behind it."
          : relationshipPct > taskPct + 6
            ? "Your choices consistently resolve toward the people. Over time this tends to produce strong relationships with soft standards."
            : "You do not consistently resolve toward either the work or the people, which can read as balance or as an unresolved tension depending on how decisions actually land.",
      action:
        taskPct > relationshipPct + 6
          ? "Before your next three decisions, write down who is affected and what you will do about it — then do that part too."
          : relationshipPct > taskPct + 6
            ? "Pick one standard you have let slide to protect a relationship, and restate it in writing this week."
            : "Take one recent decision and ask a colleague whether they could tell what you actually wanted. Use their answer, not your intention.",
    },
    {
      observation: `${lowest.name} is the style you reach for least.`,
      suggests: STYLE_CONTENT[lowest.name].context,
      action:
        lowest.effectiveness === "more"
          ? STYLE_CONTENT[lowest.name].action
          : `No action needed here. Check only that the absence is a choice rather than an avoidance.`,
    },
  ];

  /* --- scenario, questions, roadmap -------------------------------- */

  const scenarioStyle = STYLE_CONTENT[target.name];
  const scenario = {
    title: `A situation that will test this`,
    situation: `A capable member of your team has missed the standard twice in a row. The cause is not obvious, the deadline for the next piece of work is close, and two other people have noticed.`,
    likely: `On the evidence of your answers, your likely default is ${target.name}. ${scenarioStyle.implications.accountability}`,
    alternative: `The ${toward.name} route instead. ${STYLE_CONTENT[toward.name].implications.accountability} Decide which of the two the situation actually calls for before you act, rather than after.`,
  };

  const reflectionQuestions = [
    `${dominantPhrase} came out highest on this exercise. If you asked three people who report to you to name your management style, how close would their answer be — and what would explain the gap?`,
    `${weakQuadrant.label} is the orientation your answers draw on least — ${weakQuadrant.description.toLowerCase()} Name one situation in the next month that will need it. What is your plan?`,
    `${target.name} runs through more of your answers than any other style. What does it protect you from, and is that protection still worth what it costs?`,
  ];

  const roadmap: RoadmapWeek[] = [
    {
      label: "Week 1",
      focus: "Notice the default",
      actions: [
        `Keep a one-line log each day of a moment you managed something: what you did, and which of the eight styles it most resembled.`,
        `Mark every entry where ${target.name} was your route.`,
      ],
      indicator: `At least five logged entries, with the ${target.name} entries counted. You can state how often it was your first move.`,
    },
    {
      label: "Week 2",
      focus: `Substitute in low-stakes situations`,
      actions: [
        priority.actions[0],
        `Pick two low-risk situations and handle them the ${toward.name} way instead of the ${target.name} way.`,
      ],
      indicator: `Two substitutions completed, each with a note on what the other person did differently in response.`,
    },
    {
      label: "Week 3",
      focus: `Apply it where it costs something`,
      actions: [
        priority.actions[1] ?? priority.actions[0],
        `Use the ${toward.name} approach once in a situation that matters — a real decision, a real conversation, a real deadline.`,
        `Ask one person who was there what they observed.`,
      ],
      indicator: `One higher-stakes application completed and one piece of direct feedback received and written down.`,
    },
    {
      label: "Week 4",
      focus: "Review and set the standard",
      actions: [
        `Reread the log. Count how often ${target.name} was still the first move, and compare it with week 1.`,
        priority.actions[2] ?? `Write down the one rule you want to hold yourself to for the next quarter.`,
      ],
      indicator: `A measurable drop in ${target.name} as the automatic first move, and one written commitment you can be held to.`,
    },
  ];

  /* --- method and accuracy notes ----------------------------------- */

  // ---- psychometric interpretation ------------------------------------
  // Built from the descriptors above. No score is passed in, so nothing in the
  // interpretation can alter or contradict the stored scoring result.
  const interpretation = buildInterpretation({
    isTie,
    dominantNames,
    runnerUpName: runnerUp?.name ?? null,
    margin,
    spreadSd,
    taskPct,
    relationshipPct,
    effectivenessPct,
    lean,
    meanGap,
    topQuadrant: {
      key: topQuadrant.key,
      label: topQuadrant.label,
      axes: topQuadrant.axes,
      moreName: topQuadrant.moreName,
      lessName: topQuadrant.lessName,
      favoursMore: topQuadrant.moreScore >= topQuadrant.lessScore,
    },
    weakQuadrantLabel: weakQuadrant.label,
    bands: styles.map((st) => ({
      name: st.name,
      band: st.band,
      effectiveness: st.effectiveness,
      quadrant: st.quadrant,
    })),
    topMoreName: topMore.name,
    topLessName: topLess.name,
    lowestName: rankedByCombined[7].name,
  });

  const methodNotes = [
    "Your raw score for a style is the number of times you chose statement 1 in that style's row of eight pairs, so it ranges from 0 to 8. A fixed correction factor is then added to give the final score.",
    "The correction factors are fixed by the instrument and differ between styles, from +3 for Bureaucrat to −4 for Executive. They are not derived from your answers, and they are not equal — so two styles with the same raw score will not have the same final score. Compare raw scores when you want a like-for-like comparison, and use the final score for the dominant-style rule the instrument defines.",
    "Because the raw score counts only statement-1 choices, the eight final scores move up or down together with how often you chose the first statement overall. The order of your scores carries more information than their level.",
    "The combined total shown alongside each style (out of 16) counts all 64 of your choices: the statements you picked as option 1 in the style's row, plus the statements you picked as option 2 in its column. The eight combined totals always sum to 64. It is reported as a descriptive cross-check and does not affect the dominant-style result.",
    "Eight of the 64 pairs (pairs 1, 10, 19, 28, 37, 46, 55 and 64) offer two statements from the same style, so they cannot distinguish between styles. They are part of the original instrument and are scored exactly as it specifies.",
    "This exercise describes a preferred style, measured once, from your own self-report. It is not a measure of ability, performance or results, and there are no norms, percentiles or benchmarks behind the numbers in this report.",
  ];

  return {
    styles,
    byStyle,
    rankedByFinal,
    rankedByCombined,
    dominant,
    dominantTitle,
    dominantPhrase,
    isTie,
    runnerUp,
    margin,
    lowest,
    topMore,
    topLess,
    grid,
    total1s,
    total2s,
    maxFinal,
    minFinal,
    quadrants,
    topQuadrant,
    weakQuadrant,
    taskPct,
    relationshipPct,
    effectivenessPct,
    moreSum,
    lessSum,
    ranking,
    rankingNote,
    spread: { range, sd: spreadSd, label: spreadLabel, note: spreadNote },
    responseSet,
    consistency,
    headline,
    profileParagraph,
    evidenceLine,
    practiceParagraph,
    patternBullets,
    strengths,
    limitations,
    implications,
    priority,
    findings,
    observations,
    matrix,
    scenario,
    reflectionQuestions,
    roadmap,
    methodNotes,
    scale: { rawMin: 0, rawMax: 8, finalMin: -4, finalMax: 11 },
    interpretation,
  };
}

export { clip as clipStatement };
