import "server-only";

import {
  BANDS,
  PART_II_MAP,
  CAT_NAMES,
  type Cat,
  type Band,
} from "./scoringConfig";

export interface SolutionCard {
  title: string;
  tag: string;
  body: string[];
}

export interface PersonalityInterpretation {
  text: string;
  diff: number;
  dynamicExplanation: string;
  topCat: Cat;
  topName: string;
  topVal: number;
  minCat: Cat;
  minName: string;
  minVal: number;
}

export interface PersonalityScoreResult {
  totals: Record<Cat, number>;
  percentages: Record<Cat, number>;
  roundedPercentages: Record<Cat, number>;
  topCat: Cat;
  topName: string;
  minCat: Cat;
  minName: string;
  diff: number;
  dominant_styles: string[];
  interpretation: PersonalityInterpretation;
  solutions: SolutionCard[];
}

/**
 * Linear interpolation: converts a raw score into a percentage
 * using the lookup BANDS table for the given category.
 * Ported EXACTLY from _reference/personality/api/score.php.
 */
export function calculateBandScore(rawScore: number, bands: Band[]): number {
  if (rawScore >= bands[0].score) return bands[0].value;
  if (rawScore <= bands[bands.length - 1].score) return bands[bands.length - 1].value;

  for (let i = 0; i < bands.length - 1; i++) {
    const high = bands[i];
    const low = bands[i + 1];

    if (rawScore <= high.score && rawScore >= low.score) {
      const rangeScore = high.score - low.score;
      const rangeVal = high.value - low.value;
      const position = high.score - rawScore;
      return high.value - position * (rangeVal / rangeScore);
    }
  }
  return 0;
}

/**
 * Calculate totals and linear-interpolated percentages for A, B, C.
 */
export function calculateScores(responses: Record<number, number>): {
  totals: Record<Cat, number>;
  percentages: Record<Cat, number>;
} {
  const totals: Record<Cat, number> = { A: 0, B: 0, C: 0 };

  const cats: Cat[] = ["A", "B", "C"];
  for (const cat of cats) {
    for (const qNum of PART_II_MAP[cat]) {
      totals[cat] += responses[qNum] === 1 ? 1 : 0;
    }
  }

  const percentages: Record<Cat, number> = {
    A: calculateBandScore(totals.A, BANDS.A),
    B: calculateBandScore(totals.B, BANDS.B),
    C: calculateBandScore(totals.C, BANDS.C),
  };

  return { totals, percentages };
}

/**
 * Build personality interpretation text.
 * Stable descending sort: A, B, C.
 */
export function buildInterpretation(
  percentages: Record<Cat, number>
): PersonalityInterpretation {
  const cats: Cat[] = ["A", "B", "C"];
  // Stable sort descending: if percentages are equal, keep A, B, C order
  const orderedCats = [...cats].sort((a, b) => percentages[b] - percentages[a]);

  const topCat = orderedCats[0];
  const topVal = percentages[topCat];
  const minCat = orderedCats[orderedCats.length - 1];
  const minVal = percentages[minCat];
  const diff = topVal - minVal;

  const topName = CAT_NAMES[topCat];
  const minName = CAT_NAMES[minCat];

  const descriptions: Record<Cat, string> = {
    A: "Direct, decisive, likes control and quick results. Often takes charge and drives action.",
    B: "Reflective, calm and cautious. Prefers structure, preparation and working at their own pace.",
    C: "Warm, expressive and people-oriented. Enjoys interaction, collaboration and building relationships.",
  };

  const text = `Your highest score is in ${topName} (${Math.round(topVal)}%). ${descriptions[topCat]}`;

  let dynamicExplanation = "";
  const inNeutralZone = cats.some(
    (c) => percentages[c] >= 60 && percentages[c] <= 70
  );

  if (diff < 20) {
    dynamicExplanation =
      "Because of difference between highest and lowest point is less than 20%, this implies that, depending on situation, you can be Dominant, Reserved or Social (Situational/Adaptive).";
  } else {
    dynamicExplanation = `The difference between your highest and lowest point is ${Math.round(diff)}%, implying a distinct preference for your dominant style over others.`;
  }

  if (inNeutralZone) {
    dynamicExplanation += " The band between 60% and 70% is treated as a NEUTRAL ZONE.";
  }

  return {
    text,
    diff,
    dynamicExplanation,
    topCat,
    topName,
    topVal,
    minCat,
    minName,
    minVal,
  };
}

/**
 * Build personal growth solution cards.
 */
export function buildSolutions(percentages: Record<Cat, number>): SolutionCard[] {
  const A = percentages.A;
  const B = percentages.B;
  const C = percentages.C;
  const solutions: SolutionCard[] = [];

  if (A >= 70) {
    solutions.push({
      title: "Balancing strong Dominant behavior",
      tag: "Dominant high",
      body: [
        "Pause before deciding and ask at least one person for input.",
        'Use phrases like "What do you think?" to signal openness.',
        "Schedule short check-ins rather than pushing constantly for immediate results.",
      ],
    });
  } else if (A <= 40) {
    solutions.push({
      title: "Building healthy assertiveness",
      tag: "Dominant low",
      body: [
        "Volunteer to lead small tasks (summarizing a meeting, coordinating a simple activity).",
        "Practice stating your opinion clearly once in each group discussion.",
        "Prepare 2–3 key points before important meetings to boost confidence.",
      ],
    });
  }

  if (B >= 70) {
    solutions.push({
      title: "Turning reflection into visible value",
      tag: "Reserved high",
      body: [
        "Share your analysis in writing before or after meetings.",
        "Set a personal rule to speak at least once per meeting.",
        "Let others know when you need time to think, and agree on a time to respond.",
      ],
    });
  } else if (B <= 40) {
    solutions.push({
      title: "Adding more thoughtful pauses",
      tag: "Reserved low",
      body: [
        "Count to three silently before answering complex questions.",
        "Write down decisions and double-check them later to refine your process.",
        "Schedule short reflection blocks in your day to review what went well and what didn't.",
      ],
    });
  }

  if (C >= 70) {
    solutions.push({
      title: "Using strong Social skills wisely",
      tag: "Social high",
      body: [
        "Protect your focus by blocking out time without interruptions.",
        "Notice when conversations drift and gently bring them back to goal.",
        'Say "no" to non-essential requests so your energy is used where it matters most.',
      ],
    });
  } else if (C <= 40) {
    solutions.push({
      title: "Building comfortable connection",
      tag: "Social low",
      body: [
        "Start with simple interactions (greet colleagues, ask one friendly question).",
        "Prepare a few neutral topics (projects, learning, hobbies) for conversations.",
        "Join small-group discussions before bigger social events.",
      ],
    });
  }

  if (solutions.length === 0) {
    solutions.push({
      title: "Balanced profile – fine-tuning",
      tag: "Balanced profile",
      body: [
        "Identify which style is needed most in your current role and intentionally lean into it when required.",
        "Ask trusted colleagues how they experience you in each dimension (Dominant, Reserved, Social).",
        'Set one small behavior goal per week (e.g., "this week I will ask more clarifying questions").',
      ],
    });
  }

  return solutions;
}

/**
 * Main scoring function:
 * Validates 73 answers, scores Part II totals and Part III percentages,
 * builds interpretation and solutions.
 */
export function scorePersonalityResponses(
  answersInput: Record<string, unknown>
): PersonalityScoreResult {
  if (!answersInput || typeof answersInput !== "object") {
    throw new Error("No answers received.");
  }

  // Allow answers to be passed directly or nested under `responses`
  const rawResponses =
    answersInput.responses && typeof answersInput.responses === "object"
      ? (answersInput.responses as Record<string, unknown>)
      : answersInput;

  const responses: Record<number, number> = {};

  for (let i = 1; i <= 73; i++) {
    const rawVal =
      rawResponses[i] ??
      rawResponses[String(i)] ??
      rawResponses[`q${i}`];

    if (rawVal === undefined || rawVal === null) {
      throw new Error(`Statement ${i} is missing an answer.`);
    }

    const num = Number(rawVal);
    if (num !== 0 && num !== 1) {
      throw new Error(`Statement ${i} must be 0 (Disagree) or 1 (Agree).`);
    }

    responses[i] = num;
  }

  const { totals, percentages } = calculateScores(responses);

  const roundedPercentages: Record<Cat, number> = {
    A: Math.round(percentages.A),
    B: Math.round(percentages.B),
    C: Math.round(percentages.C),
  };

  const interpretation = buildInterpretation(percentages);
  const solutions = buildSolutions(percentages);

  return {
    totals,
    percentages,
    roundedPercentages,
    topCat: interpretation.topCat,
    topName: interpretation.topName,
    minCat: interpretation.minCat,
    minName: interpretation.minName,
    diff: interpretation.diff,
    dominant_styles: [interpretation.topName],
    interpretation,
    solutions,
  };
}
