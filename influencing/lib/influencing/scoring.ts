import "server-only";
import {
  TACTIC_ORDER,
  TACTIC_GROUPS,
  TACTIC_LABELS,
  type TacticKey,
} from "./groups";

export interface TacticTotal {
  sum: number;
  max: number;
}

export interface FeedbackParagraph {
  title: string;
  text: string;
}

export interface InfluencingFeedbackData {
  primaryApproach: FeedbackParagraph;
  handleResistance: FeedbackParagraph;
  development: FeedbackParagraph;
  flexibility: FeedbackParagraph;
}

export interface InfluencingScoresResult {
  totalsI: Record<TacticKey, number>;
  totalsII: Record<TacticKey, number>;
  totalsWithMaxI: Record<TacticKey, TacticTotal>;
  totalsWithMaxII: Record<TacticKey, TacticTotal>;
  highestI: { name: TacticKey; displayName: string; score: number; max: number };
  highestII: { name: TacticKey; displayName: string; score: number; max: number };
  lowestI: { name: TacticKey; displayName: string; score: number; max: number };
  lowestII: { name: TacticKey; displayName: string; score: number; max: number };
  flexI: number;
  flexII: number;
  dominant_styles: [TacticKey, TacticKey];
  feedback: InfluencingFeedbackData;
}

export interface InfluencingAnswersInput {
  I: number[] | Record<string | number, number>;
  II: number[] | Record<string | number, number>;
}

function normalizeAnswersColumn(raw: number[] | Record<string | number, number> | undefined): number[] {
  if (!raw) {
    throw new Error("Missing answer column.");
  }
  const out: number[] = [];
  for (let i = 0; i < 33; i++) {
    const val = Array.isArray(raw) ? raw[i] : (raw[i] ?? raw[String(i)] ?? raw[i + 1] ?? raw[String(i + 1)]);
    const num = Number(val);
    if (!Number.isInteger(num) || num < 1 || num > 5) {
      throw new Error(`Invalid rating for statement ${i + 1}: expected integer between 1 and 5, received ${val}.`);
    }
    out.push(num);
  }
  return out;
}

function calcTotals(answers: number[]): Record<TacticKey, TacticTotal> {
  const out = {} as Record<TacticKey, TacticTotal>;
  for (const g of TACTIC_ORDER) {
    let sum = 0;
    const statements = TACTIC_GROUPS[g];
    for (const qnum of statements) {
      const v = answers[qnum - 1] ?? 0;
      sum += v;
    }
    out[g] = { sum, max: statements.length * 5 };
  }
  return out;
}

function getHighestTactic(totals: Record<TacticKey, TacticTotal>): { name: TacticKey; score: number; max: number } {
  let best: { name: TacticKey; score: number; max: number } = {
    name: "Friendliness",
    score: 0,
    max: totals.Friendliness?.max ?? 30,
  };
  let bestScore = 0;
  for (const g of TACTIC_ORDER) {
    if (totals[g].sum > bestScore) {
      bestScore = totals[g].sum;
      best = { name: g, score: totals[g].sum, max: totals[g].max };
    }
  }
  return best;
}

function getLowestTactic(totals: Record<TacticKey, TacticTotal>): { name: TacticKey; score: number; max: number } {
  let worst: { name: TacticKey; score: number; max: number } = {
    name: "Coalition",
    score: Infinity,
    max: totals.Coalition?.max ?? 10,
  };
  let worstScore = Infinity;
  for (const g of TACTIC_ORDER) {
    if (totals[g].sum < worstScore && totals[g].sum > 0) {
      worstScore = totals[g].sum;
      worst = { name: g, score: totals[g].sum, max: totals[g].max };
    }
  }
  return worst;
}

function calcFlexibility(totals: Record<TacticKey, TacticTotal>): number {
  const scores = Object.values(totals)
    .map((t) => t.sum)
    .filter((s) => s > 0);
  if (scores.length === 0) return 0;
  const max = Math.max(...scores);
  if (max === 0) return 0;
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  const variance =
    scores.reduce((acc, s) => acc + Math.pow(s - avg, 2), 0) / scores.length;
  const stdDev = Math.sqrt(variance);
  return Math.min(100, Math.round((stdDev / max) * 100));
}

export function scoreInfluencingResponses(input: InfluencingAnswersInput): InfluencingScoresResult {
  const answersI = normalizeAnswersColumn(input?.I);
  const answersII = normalizeAnswersColumn(input?.II);

  const tI = calcTotals(answersI);
  const tII = calcTotals(answersII);

  const highestI = getHighestTactic(tI);
  const highestII = getHighestTactic(tII);
  const lowestI = getLowestTactic(tI);
  const lowestII = getLowestTactic(tII);

  const flexI = calcFlexibility(tI);
  const flexII = calcFlexibility(tII);

  const maxII = highestII.score > 0 ? tII[highestII.name].max : 25;
  const flexDescI =
    flexI > 70 ? "highly flexible" : flexI > 40 ? "moderately flexible" : "relatively rigid";
  const flexDescII =
    flexII > 70 ? "highly flexible" : flexII > 40 ? "moderately flexible" : "relatively rigid";
  const persistDesc =
    highestII.score > 15 ? "shows strong persistence" : "may benefit from more consistency";
  const flexAdvice =
    flexI < 50 || flexII < 50
      ? "Consider expanding your range of tactics to become more adaptable in different situations."
      : "Your adaptability across different influencing styles is a strength.";

  const nameI = TACTIC_LABELS[highestI.name];
  const nameII = TACTIC_LABELS[highestII.name];
  const lowNameI = TACTIC_LABELS[lowestI.name];
  const lowNameII = TACTIC_LABELS[lowestII.name];

  const feedback: InfluencingFeedbackData = {
    primaryApproach: {
      title: "Your Primary Influencing Approach",
      text: `Based on your responses, your most frequently used tactic when first attempting to influence colleagues is ${nameI}. When faced with resistance, you tend to rely on ${nameII}.`,
    },
    handleResistance: {
      title: "How You Handle Resistance",
      text: `When colleagues resist your initial attempts, you typically shift to ${nameII} tactics. This approach ${persistDesc}. Your resistance handling score is ${highestII.score} out of a possible ${maxII}.`,
    },
    development: {
      title: "Development Opportunities",
      text: `Your least utilized influencing tactic is ${lowNameI} (${lowestI.score} points). Consider developing this approach to expand your influencing toolkit. Additionally, your ${lowNameII} tactic when facing resistance (${lowestII.score} points) could be strengthened for more effective outcomes.`,
    },
    flexibility: {
      title: "Influencing Flexibility",
      text: `Your flexibility score is ${flexI}% for initial approaches and ${flexII}% for resistance handling. This indicates you are ${flexDescI} in your initial influencing attempts and ${flexDescII} when facing resistance. ${flexAdvice}`,
    },
  };

  const totalsI = {} as Record<TacticKey, number>;
  const totalsII = {} as Record<TacticKey, number>;
  for (const g of TACTIC_ORDER) {
    totalsI[g] = tI[g].sum;
    totalsII[g] = tII[g].sum;
  }

  return {
    totalsI,
    totalsII,
    totalsWithMaxI: tI,
    totalsWithMaxII: tII,
    highestI: {
      name: highestI.name,
      displayName: nameI,
      score: highestI.score,
      max: highestI.max,
    },
    highestII: {
      name: highestII.name,
      displayName: nameII,
      score: highestII.score,
      max: highestII.max,
    },
    lowestI: {
      name: lowestI.name,
      displayName: lowNameI,
      score: lowestI.score,
      max: lowestI.max,
    },
    lowestII: {
      name: lowestII.name,
      displayName: lowNameII,
      score: lowestII.score,
      max: lowestII.max,
    },
    flexI,
    flexII,
    dominant_styles: [highestI.name, highestII.name],
    feedback,
  };
}
