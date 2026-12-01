// My Selling Style — rule-based interpretation engine (no LLM).
//
// Everything this file produces is a deterministic function of:
//   * the respondent's own 12 letter choices,
//   * the fixed scoring key (lib/selling/scoreKey.ts), and
//   * the authored content in ./evidenceMap, ./styleMeta, ./blends, ./dimensions.
//
// It never uses population norms, percentiles, external thresholds, randomness
// or the clock, and it never invents a trait. Because there is no model call,
// there is nothing to fall back from: report generation cannot silently degrade.
//
// THE ASSESSMENT IS UNCHANGED. The four styles and their 0-12 scores remain the
// foundation; this is strictly a layer on top. `buildSellingInsights` recomputes
// the style scores from the stored answers using the same scoring function the
// submit route used, so the result screen and the PDF can never disagree.
//
// SERVER ONLY.
import "server-only";
import {
  scoreSellingResponses,
  type SellingAnswerLetter,
  type SellingAnswersInput,
  type SellingScoresResult,
} from "./scoring";
import { SELLING_STYLE_ORDER, type SellingStyleKey } from "./scoreKey";
import { SELLING_STYLES } from "./styles";
import { STYLE_META } from "./styleMeta";
import { resolveBlend, type ResolvedBlend } from "./blends";
import {
  DIMENSIONS,
  DIMENSION_ORDER,
  emphasisBand,
  EMPHASIS_LABEL,
  type DimensionKey,
  type EmphasisBand,
} from "./dimensions";
import {
  SCENARIO_EVIDENCE,
  DIMENSION_MAX,
  styleForOption,
  type OptionLetter,
} from "./evidenceMap";
import { SITUATIONS, SITUATION_ORDER, type SituationKey } from "./situations";

const MAX_SCORE = 12;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ChoiceRecord {
  /** 1-based scenario number. */
  num: number;
  letter: OptionLetter;
  scenarioTitle: string;
  tests: string;
  /** Neutral description of the action taken. */
  move: string;
  /** What that choice indicates behaviourally. */
  reveals: string;
  style: SellingStyleKey;
  styleName: string;
  situations: SituationKey[];
}

export interface StyleRank {
  key: SellingStyleKey;
  name: string;
  short: string;
  code: string;
  score: number;
  /** Share of the 12 scenarios, 0-100, rounded. */
  share: number;
  /** 1 = highest. Tied styles share a rank. */
  rank: number;
  isPrimary: boolean;
  isSecondary: boolean;
  isLowest: boolean;
  /**
   * The same standing expressed in words ("Strongest", "Close second",
   * "Lightest", "Not drawn on"). The printed report states emphasis rather than
   * raw scores, so this is the single place that wording is decided — the
   * dashboard and the report cannot drift apart.
   */
  emphasis: string;
  orientation: string;
  desc: string;
  traits: string[];
  /** The scenarios in which this style's option was chosen. */
  scenarios: number[];
}

export interface DimensionReading {
  key: DimensionKey;
  name: string;
  axis: string;
  definition: string;
  /** Raw loading accumulated from the chosen options. */
  raw: number;
  /** Maximum loading that was available across the 12 scenarios. */
  max: number;
  /** raw/max as 0-100, rounded. Emphasis within this exercise only. */
  index: number;
  band: EmphasisBand;
  bandLabel: string;
  /** The behavioural statement that applies at this level. */
  behaviour: string;
  /** The practical consequence that applies at this level. */
  implication: string;
  /** True where the index sits at or above the mid-point of the available range. */
  isHigh: boolean;
  /** Scenario numbers whose chosen option contributed to this dimension. */
  evidence: number[];
}

export interface SituationChoice extends ChoiceRecord {
  /**
   * Set when this scenario was already quoted under an earlier situation, so
   * the report can cross-reference it instead of repeating the reading.
   */
  repeatOfTitle: string | null;
}

export interface SituationReading {
  key: SituationKey;
  title: string;
  short: string;
  frame: string;
  /** This respondent's choices in the scenarios belonging to this situation. */
  choices: SituationChoice[];
  /** The style that dominated this respondent's choices here. */
  leaningStyle: SellingStyleKey;
  leaningStyleName: string;
  /** True where this respondent's behaviour here differs from their overall primary style. */
  divergesFromPrimary: boolean;
  /** The style tendency for this situation, from styleMeta. */
  interpretation: string;
  /** One line tying the interpretation to the actual choices above. */
  evidenceLine: string;
}

export type SignalStrength = "tied" | "narrow" | "moderate" | "clear" | "pronounced";

export interface ProfileShape {
  signal: SignalStrength;
  /** Gap between the top score and the second. */
  topGap: number;
  /** Max minus min across the four styles. */
  spread: number;
  /** Number of styles sharing the top score. */
  tiedAtTop: number;
  /** Number of the four styles that scored at all. */
  stylesUsed: number;
  /** Plain-language description of how concentrated the profile is. */
  description: string;
  /** What the shape means for how the rest of the report should be read. */
  readingNote: string;
}

export interface ExecutiveProfile {
  headline: string;
  subhead: string;
  summary: string;
  orientation: string;
  keyCharacteristics: { label: string; text: string }[];
  /** 3-5 short findings, each traceable to the answers. */
  keyFindings: string[];
}

export interface StrengthEntry {
  label: string;
  text: string;
  /** Where in the answers this shows up. */
  evidence: string;
}

export interface SellingInsights {
  /** The untouched scoring result, recomputed from the stored answers. */
  scores: SellingScoresResult;
  primary: SellingStyleKey;
  secondary: SellingStyleKey;
  ranks: StyleRank[];
  primaryRank: StyleRank;
  secondaryRank: StyleRank;
  lowestRank: StyleRank;
  shape: ProfileShape;
  blend: ResolvedBlend | null;
  executive: ExecutiveProfile;
  choices: ChoiceRecord[];
  dimensions: DimensionReading[];
  topDimensions: DimensionReading[];
  lowDimensions: DimensionReading[];
  situations: SituationReading[];
  strengths: StrengthEntry[];
  blindSpots: StrengthEntry[];
  overreliance: string;
  lessEffective: string[];
  natural: (typeof STYLE_META)[SellingStyleKey]["natural"];
  drivers: { label: string; text: string }[];
  motivation: string;
  interpersonal: string;
  persuasion: string;
  relationship: string;
  decisionMaking: string;
  development: (typeof STYLE_META)[SellingStyleKey]["development"];
  roadmap: (typeof STYLE_META)[SellingStyleKey]["roadmap"];
  /** Short development opportunities for the result screen. */
  developmentPreview: { label: string; text: string }[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function normaliseAnswers(raw: SellingAnswersInput): OptionLetter[] {
  const out: OptionLetter[] = [];
  for (let i = 0; i < 12; i++) {
    const value = Array.isArray(raw)
      ? raw[i]
      : (raw?.[i] ?? raw?.[String(i)] ?? raw?.[String(i + 1)]);
    const letter = String(value ?? "").toUpperCase();
    if (letter !== "A" && letter !== "B" && letter !== "C" && letter !== "D") {
      throw new Error(`Scenario ${i + 1} has an invalid or missing answer.`);
    }
    out.push(letter as OptionLetter);
  }
  return out;
}

function listOf(items: string[], conjunction = "and"): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} ${conjunction} ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} ${conjunction} ${items[items.length - 1]}`;
}

/**
 * Every style is named "The Assertive Closer", "The Trusted Advisor" and so on,
 * so interpolating the name after an article produces "the The Trusted Advisor".
 * Use this wherever the sentence already supplies the article.
 */
function bareStyleName(name: string): string {
  return name.replace(/^The /, "");
}

function scenarioList(nums: number[]): string {
  if (nums.length === 0) return "";
  if (nums.length === 1) return `scenario ${nums[0]}`;
  return `scenarios ${listOf(nums.map(String))}`;
}

// ---------------------------------------------------------------------------
// Profile shape
// ---------------------------------------------------------------------------

function buildShape(scores: Record<SellingStyleKey, number>, ordered: SellingStyleKey[]): ProfileShape {
  const values = ordered.map((k) => scores[k]);
  const top = values[0];
  const topGap = top - values[1];
  const spread = top - values[values.length - 1];
  const tiedAtTop = values.filter((v) => v === top).length;
  const stylesUsed = values.filter((v) => v > 0).length;

  let signal: SignalStrength;
  if (tiedAtTop > 1) signal = "tied";
  else if (topGap === 1) signal = "narrow";
  else if (topGap <= 3) signal = "moderate";
  else if (topGap <= 5) signal = "clear";
  else signal = "pronounced";

  const description =
    signal === "tied"
      ? `Two or more styles share your highest score, so you do not have a single dominant style in this exercise — you have a genuine combination.`
      : signal === "narrow"
        ? `Your highest and second-highest styles are separated by a single scenario, so they should be read together rather than as a primary and a runner-up.`
        : signal === "moderate"
          ? `Your highest style leads by ${topGap} scenarios — a real but not overwhelming preference, with a meaningful secondary tendency behind it.`
          : signal === "clear"
            ? `Your highest style leads by ${topGap} scenarios, which is a clear and consistent preference across the exercise.`
            : `Your highest style leads by ${topGap} of the 12 scenarios, which is a strongly concentrated pattern — you approached most situations the same way.`;

  const readingNote =
    signal === "tied" || signal === "narrow"
      ? "Read the combination on the following pages as the description of how you sell. Treating either style alone as 'your style' would lose most of what the answers show."
      : signal === "pronounced"
        ? `You used ${stylesUsed} of the four styles across the 12 scenarios. A concentrated pattern is a strength in situations that suit it and a limitation in situations that do not, which is what the strengths and blind spots pages set out.`
        : `You used ${stylesUsed} of the four styles across the 12 scenarios, so the secondary tendency described here is doing real work in your approach, not sitting idle behind the primary one.`;

  return { signal, topGap, spread, tiedAtTop, stylesUsed, description, readingNote };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

export function buildSellingInsights(rawAnswers: SellingAnswersInput): SellingInsights {
  // Use the SAME scoring function the submit route used. Nothing is re-derived.
  const scores = scoreSellingResponses(rawAnswers);
  const letters = normaliseAnswers(rawAnswers);

  // ---- choices ------------------------------------------------------------
  const choices: ChoiceRecord[] = letters.map((letter, index) => {
    const scenario = SCENARIO_EVIDENCE[index];
    const option = scenario.options[letter];
    const style = styleForOption(index, letter);
    return {
      num: scenario.num,
      letter,
      scenarioTitle: scenario.title,
      tests: scenario.tests,
      move: option.move,
      reveals: option.reveals,
      style,
      styleName: SELLING_STYLES[style].name,
      situations: scenario.situations,
    };
  });

  // ---- ranks --------------------------------------------------------------
  const ordered = [...SELLING_STYLE_ORDER].sort((a, b) => scores.scores[b] - scores.scores[a]);
  const primary = ordered[0];
  const secondary = ordered[1];
  const lowestScore = scores.scores[ordered[ordered.length - 1]];

  const topScore = scores.scores[primary];

  /**
   * Describes a style's standing in words. A style a single scenario behind the
   * leader is reported as a close second rather than a runner-up, because one
   * scenario is inside the noise of a 12-item exercise and should not be read
   * as a real separation.
   */
  const emphasisFor = (score: number, rank: number, sharesTop: boolean): string => {
    if (score === 0) return "Not drawn on";
    if (rank === 1) return sharesTop ? "Joint strongest" : "Strongest";
    if (rank === 2) return topScore - score <= 1 ? "Close second" : "Secondary";
    if (score === lowestScore) return "Lightest";
    return "Moderate";
  };

  const topCount = ordered.filter((k) => scores.scores[k] === topScore).length;

  const ranks: StyleRank[] = ordered.map((key, index) => {
    const score = scores.scores[key];
    // Tied styles share a rank.
    const rank = ordered.filter((k) => scores.scores[k] > score).length + 1;
    const meta = STYLE_META[key];
    const display = SELLING_STYLES[key];
    return {
      key,
      name: display.name,
      short: display.short,
      code: meta.code,
      score,
      share: Math.round((score / MAX_SCORE) * 100),
      rank,
      isPrimary: index === 0,
      isSecondary: index === 1,
      isLowest: score === lowestScore,
      emphasis: emphasisFor(score, rank, rank === 1 && topCount > 1),
      orientation: meta.orientation,
      desc: display.desc,
      traits: display.traits,
      scenarios: choices.filter((c) => c.style === key).map((c) => c.num),
    };
  });

  const primaryRank = ranks[0];
  const secondaryRank = ranks[1];
  const lowestRank = ranks[ranks.length - 1];

  const shape = buildShape(scores.scores, ordered);
  const tiedTop = shape.signal === "tied";
  const blend = resolveBlend(primary, secondary, tiedTop);

  const primaryMeta = STYLE_META[primary];

  // ---- dimensions ---------------------------------------------------------
  const dimensions: DimensionReading[] = DIMENSION_ORDER.map((key) => {
    let raw = 0;
    const evidence: number[] = [];
    letters.forEach((letter, index) => {
      const loading = SCENARIO_EVIDENCE[index].options[letter].dims[key] ?? 0;
      if (loading > 0) {
        raw += loading;
        evidence.push(SCENARIO_EVIDENCE[index].num);
      }
    });

    const max = DIMENSION_MAX[key];
    const index = max > 0 ? Math.round((raw / max) * 100) : 0;
    const band = emphasisBand(index);
    const meta = DIMENSIONS[key];
    const isHigh = index >= 45;

    return {
      key,
      name: meta.name,
      axis: meta.axis,
      definition: meta.definition,
      raw,
      max,
      index,
      band,
      bandLabel: EMPHASIS_LABEL[band],
      behaviour: isHigh ? meta.highBehaviour : meta.lowBehaviour,
      implication: isHigh ? meta.highImplication : meta.lowImplication,
      isHigh,
      evidence,
    };
  });

  const byIndex = [...dimensions].sort((a, b) => b.index - a.index);
  const topDimensions = byIndex.slice(0, 3);
  const lowDimensions = byIndex.slice(-2).reverse();

  // ---- situations ---------------------------------------------------------
  // Tracks which scenarios have already been quoted, in SITUATION_ORDER, so a
  // scenario that belongs to two situations is read out once and referred back
  // to the second time.
  const quotedUnder = new Map<number, string>();

  const situations: SituationReading[] = SITUATION_ORDER.map((key) => {
    const meta = SITUATIONS[key];
    const relevant: SituationChoice[] = choices
      .filter((c) => c.situations.includes(key))
      .map((c) => ({ ...c, repeatOfTitle: quotedUnder.get(c.num) ?? null }));
    relevant.forEach((c) => {
      if (!quotedUnder.has(c.num)) quotedUnder.set(c.num, meta.title.toLowerCase());
    });

    // The style this respondent leaned on inside this situation. Ties fall back
    // to the standard style order, then to the overall primary if it is among them.
    const counts = new Map<SellingStyleKey, number>();
    relevant.forEach((c) => counts.set(c.style, (counts.get(c.style) ?? 0) + 1));

    const topCount = Math.max(0, ...SELLING_STYLE_ORDER.map((k) => counts.get(k) ?? 0));
    const atTop = SELLING_STYLE_ORDER.filter((k) => (counts.get(k) ?? 0) === topCount && topCount > 0);
    // A tie inside a situation resolves to the overall primary style where it is
    // one of the tied styles, otherwise to the standard style order.
    const leaningStyle: SellingStyleKey =
      atTop.length === 0 ? primary : atTop.includes(primary) ? primary : atTop[0];

    const moves = relevant.map((c) => `in scenario ${c.num} you ${c.move}`);

    return {
      key,
      title: meta.title,
      short: meta.short,
      frame: meta.frame,
      choices: relevant,
      leaningStyle,
      leaningStyleName: SELLING_STYLES[leaningStyle].name,
      divergesFromPrimary: leaningStyle !== primary,
      interpretation: STYLE_META[leaningStyle].underPressure[key],
      evidenceLine: `${listOf(moves).replace(/^i/, "I").replace(/^In/, "In")}.`,
    };
  });

  // ---- strengths & blind spots, each anchored to the answers --------------
  const primaryScenarios = primaryRank.scenarios;

  const strengths: StrengthEntry[] = primaryMeta.strengths.map((s, i) => {
    const anchor = primaryScenarios[i % Math.max(1, primaryScenarios.length)];
    const choice = choices.find((c) => c.num === anchor);
    return {
      label: s.label,
      text: s.text,
      evidence: choice
        ? `Scenario ${choice.num} — you ${choice.move}.`
        : `Consistent with your ${primaryRank.name} score of ${primaryRank.score} of 12.`,
    };
  });

  // Blind spots are anchored to the dimensions the respondent leaned on least,
  // taken lightest-first, rather than to scenarios. Scenario anchors are
  // already used for the strengths, and with only a handful of scenarios behind
  // the primary style the two lists would otherwise quote the same line twice
  // on a page that sets them side by side.
  const lightestDimensions = byIndex.slice(-4).reverse();
  const blindSpots: StrengthEntry[] = primaryMeta.blindSpots.map((s, i) => {
    const dim = lightestDimensions[i % lightestDimensions.length];
    return {
      label: s.label,
      text: s.text,
      evidence: `${dim.bandLabel} on ${dim.name.toLowerCase()} — index ${dim.index} of 100 across the twelve scenarios.`,
    };
  });

  // ---- executive profile --------------------------------------------------
  const topDimNames = listOf(topDimensions.map((d) => d.name.split(" & ")[0].toLowerCase()));
  const lowestDim = byIndex[byIndex.length - 1];

  const headline = tiedTop
    ? `${primaryRank.name} / ${secondaryRank.name}`
    : primaryRank.name;

  const subhead = blend
    ? blend.title
    : `${primaryRank.name} with ${secondaryRank.name} tendencies`;

  const keyFindings: string[] = [
    tiedTop
      ? `${primaryRank.name} and ${secondaryRank.name} both scored ${primaryRank.score} of 12, so your approach is a genuine combination rather than one style with a runner-up.`
      : `${primaryRank.name} accounted for ${primaryRank.score} of your 12 choices (${scenarioList(primaryScenarios)}), ahead of ${secondaryRank.name} on ${secondaryRank.score}.`,
    `Your strongest behavioural emphasis across the exercise falls on ${topDimNames}.`,
    `Your lowest emphasis falls on ${lowestDim.name.toLowerCase()} — ${lowestDim.implication.split(" — ")[0]}.`,
    shape.description,
  ];

  const divergent = situations.filter((s) => s.divergesFromPrimary);
  if (divergent.length > 0) {
    // Group by the style they diverged to, so two situations that both went the
    // same way are named once rather than repeating the style name.
    const byStyle = new Map<string, string[]>();
    divergent.forEach((s) => {
      const list = byStyle.get(s.leaningStyleName) ?? [];
      list.push(s.short.toLowerCase());
      byStyle.set(s.leaningStyleName, list);
    });
    const clauses = [...byStyle.entries()].map(
      ([styleName, shorts]) => `${listOf(shorts)} drew ${styleName} responses`
    );
    keyFindings.push(
      `Your behaviour was not uniform across the six pressure situations: ${listOf(
        clauses
      )}, rather than the ${bareStyleName(primaryRank.name)} response your overall pattern would predict.`
    );
  } else {
    keyFindings.push(
      `Your approach held steady across all six pressure situations in the exercise — the same instinct in objections, pricing, delay, authority, resistance and closing.`
    );
  }

  const executive: ExecutiveProfile = {
    headline,
    subhead,
    summary: primaryMeta.summary,
    orientation: primaryMeta.orientation,
    keyCharacteristics: primaryMeta.characteristics,
    keyFindings,
  };

  // ---- development preview for the result screen --------------------------
  const developmentPreview = primaryMeta.development.priorities.slice(0, 3);

  return {
    scores,
    primary,
    secondary,
    ranks,
    primaryRank,
    secondaryRank,
    lowestRank,
    shape,
    blend,
    executive,
    choices,
    dimensions,
    topDimensions,
    lowDimensions,
    situations,
    strengths,
    blindSpots,
    overreliance: primaryMeta.overreliance,
    lessEffective: primaryMeta.lessEffective,
    natural: primaryMeta.natural,
    drivers: primaryMeta.drivers,
    motivation: primaryMeta.motivation,
    interpersonal: primaryMeta.interpersonal,
    persuasion: primaryMeta.persuasion,
    relationship: primaryMeta.relationship,
    decisionMaking: primaryMeta.decisionMaking,
    development: primaryMeta.development,
    roadmap: primaryMeta.roadmap,
    developmentPreview,
  };
}

/**
 * Build insights from a stored assessment row, tolerating a legacy row whose
 * `answers` are incomplete. Returns null rather than throwing so the caller can
 * fall back to the stored scores without a 500.
 */
export function tryBuildSellingInsights(rawAnswers: unknown): SellingInsights | null {
  try {
    return buildSellingInsights(rawAnswers as SellingAnswersInput);
  } catch {
    return null;
  }
}

export type { SellingAnswerLetter };
