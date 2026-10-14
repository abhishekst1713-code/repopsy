import "server-only";
import {
  SELLING_SCORE_KEY,
  SELLING_STYLE_ORDER,
  type SellingStyleKey,
} from "./scoreKey";

export type SellingAnswerLetter = "A" | "B" | "C" | "D";

export type SellingAnswersInput =
  | SellingAnswerLetter[]
  | Record<string | number, SellingAnswerLetter | string>;

export interface SellingScoresResult {
  scores: Record<SellingStyleKey, number>;
  sorted: SellingStyleKey[];
  dominant_styles: SellingStyleKey[];
  topKey: SellingStyleKey;
  AM: number;
  AD: number;
  ADV: number;
  SA: number;
}

const VALID_LETTERS = new Set<string>(["A", "B", "C", "D"]);

/**
 * Ported EXACTLY from _reference/selling/api/score.php.
 * Requires all 12 answers (scenarios 0–11). Throws if incomplete or invalid.
 */
export function scoreSellingResponses(rawAnswers: SellingAnswersInput): SellingScoresResult {
  if (!rawAnswers || typeof rawAnswers !== "object") {
    throw new Error("Missing or invalid answers payload.");
  }

  const scores: Record<SellingStyleKey, number> = {
    AM: 0,
    AD: 0,
    ADV: 0,
    SA: 0,
  };

  const normalizedAnswers: SellingAnswerLetter[] = [];

  for (let i = 0; i < 12; i++) {
    let ans: unknown;
    if (Array.isArray(rawAnswers)) {
      ans = rawAnswers[i];
    } else {
      ans =
        rawAnswers[i] ??
        rawAnswers[String(i)] ??
        rawAnswers[String(i + 1)]; // support 1-based indexing if passed
    }

    if (typeof ans !== "string" || !VALID_LETTERS.has(ans)) {
      throw new Error(`Scenario ${i + 1} has an invalid or missing answer.`);
    }

    const letter = ans as SellingAnswerLetter;
    normalizedAnswers.push(letter);

    const styleKey = SELLING_SCORE_KEY[i]?.[letter];
    if (styleKey && styleKey in scores) {
      scores[styleKey]++;
    }
  }

  // Stable sort descending by score; ties preserve SELLING_STYLE_ORDER ("AM", "AD", "ADV", "SA")
  const sorted: SellingStyleKey[] = [...SELLING_STYLE_ORDER].sort((a, b) => {
    return scores[b] - scores[a];
  });

  const top = sorted[0];

  return {
    scores: { ...scores },
    sorted,
    dominant_styles: [top],
    topKey: top,
    AM: scores.AM,
    AD: scores.AD,
    ADV: scores.ADV,
    SA: scores.SA,
  };
}
