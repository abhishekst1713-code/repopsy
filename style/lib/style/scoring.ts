import "server-only";
import { type StyleCode } from "./content";

export interface StyleComputationResult {
  scenarioTotals: Record<number, number>; // keys 1 to 8
  styles: Record<StyleCode, number>; // S1..S4
  top: StyleCode[]; // in order S1, S2, S3, S4
}

export interface StyleScorePayload {
  scenarioTotals: Record<number, number>;
  styles: Record<StyleCode, number>;
  top: StyleCode[];
  learning: {
    learn: [string, string, string];
    keep: [string, string, string];
    stop: [string, string, string];
  };
}

/**
 * Pure function to compute scenario totals, styles and top dominant styles.
 * Accepts:
 * - 24-digit string (scenarios 1-8 × 3 statements in order)
 * - Record<string | number, (number | null)[]> mapping scenario id to [r1, r2, r3]
 * - number[] of length 24
 */
export function computeStyleResult(
  ratingsInput:
    | Record<string | number, (number | null)[] | undefined>
    | number[]
    | string
): StyleComputationResult {
  const scenTotals: Record<number, number> = {};

  if (typeof ratingsInput === "string") {
    for (let s = 1; s <= 8; s++) {
      const idx = (s - 1) * 3;
      const r1 = parseInt(ratingsInput[idx], 10);
      const r2 = parseInt(ratingsInput[idx + 1], 10);
      const r3 = parseInt(ratingsInput[idx + 2], 10);
      scenTotals[s] = r1 + r2 + r3;
    }
  } else if (Array.isArray(ratingsInput)) {
    if (ratingsInput.length === 24) {
      for (let s = 1; s <= 8; s++) {
        const idx = (s - 1) * 3;
        scenTotals[s] =
          Number(ratingsInput[idx]) +
          Number(ratingsInput[idx + 1]) +
          Number(ratingsInput[idx + 2]);
      }
    } else if (ratingsInput.length === 8) {
      for (let s = 1; s <= 8; s++) {
        scenTotals[s] = Number(ratingsInput[s - 1]);
      }
    }
  } else if (typeof ratingsInput === "object" && ratingsInput !== null) {
    for (let s = 1; s <= 8; s++) {
      const arr = ratingsInput[s] ?? ratingsInput[String(s)];
      if (Array.isArray(arr) && arr.length >= 3) {
        scenTotals[s] =
          (Number(arr[0]) || 0) + (Number(arr[1]) || 0) + (Number(arr[2]) || 0);
      } else {
        scenTotals[s] = 0;
      }
    }
  }

  const styles: Record<StyleCode, number> = {
    S1: (scenTotals[1] || 0) + (scenTotals[2] || 0),
    S2: (scenTotals[3] || 0) + (scenTotals[4] || 0),
    S3: (scenTotals[5] || 0) + (scenTotals[6] || 0),
    S4: (scenTotals[7] || 0) + (scenTotals[8] || 0),
  };

  const styleKeys: StyleCode[] = ["S1", "S2", "S3", "S4"];
  const maxScore = Math.max(...styleKeys.map((k) => styles[k]));
  const top = styleKeys.filter((k) => styles[k] === maxScore);

  return {
    scenarioTotals: scenTotals,
    styles,
    top,
  };
}

export function validateStyleSubmission(payload: unknown): {
  valid: boolean;
  errors: string[];
  cleanRatings?: Record<string, [number, number, number]>;
  cleanLearning?: {
    learn: [string, string, string];
    keep: [string, string, string];
    stop: [string, string, string];
  };
} {
  const errors: string[] = [];
  if (!payload || typeof payload !== "object") {
    return { valid: false, errors: ["Invalid payload format."] };
  }

  const p = payload as {
    ratings?: Record<string, unknown>;
    learning?: Record<string, unknown>;
  };
  const rawRatings = p.ratings || {};
  const rawLearning = p.learning || {};

  const cleanRatings: Record<string, [number, number, number]> = {};

  for (let s = 1; s <= 8; s++) {
    const scenRatings =
      rawRatings[String(s)] ?? (rawRatings as Record<number, unknown>)[s];
    if (!Array.isArray(scenRatings) || scenRatings.length < 3) {
      errors.push(`Situation ${s}: all 3 statements must be rated.`);
      continue;
    }
    const cleanTriad: [number, number, number] = [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      const val = scenRatings[i];
      const num = Number(val);
      if (
        val === null ||
        val === undefined ||
        !Number.isInteger(num) ||
        num < 1 ||
        num > 7
      ) {
        errors.push(
          `Situation ${s}, statement ${i + 1}: rating must be an integer from 1 to 7.`
        );
      } else {
        cleanTriad[i] = num;
      }
    }
    cleanRatings[String(s)] = cleanTriad;
  }

  const cleanLearning: {
    learn: [string, string, string];
    keep: [string, string, string];
    stop: [string, string, string];
  } = {
    learn: ["", "", ""],
    keep: ["", "", ""],
    stop: ["", "", ""],
  };

  const categories: ("learn" | "keep" | "stop")[] = ["learn", "keep", "stop"];
  const catNames: Record<"learn" | "keep" | "stop", string> = {
    learn: "Most Significant Learning Points",
    keep: '"Keep Doing" Responses',
    stop: '"Stop Doing" Responses',
  };

  for (const cat of categories) {
    const list = rawLearning[cat];
    if (!Array.isArray(list) || list.length < 3) {
      errors.push(`${catNames[cat]}: all 3 responses are required.`);
      continue;
    }
    for (let i = 0; i < 3; i++) {
      const text = typeof list[i] === "string" ? list[i].trim() : "";
      if (!text) {
        errors.push(`${catNames[cat]}, item ${i + 1}: response cannot be empty.`);
      } else if (text.length > 2000) {
        errors.push(
          `${catNames[cat]}, item ${i + 1}: exceeds maximum length of 2000 characters.`
        );
      } else {
        cleanLearning[cat][i] = text;
      }
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    cleanRatings,
    cleanLearning,
  };
}
