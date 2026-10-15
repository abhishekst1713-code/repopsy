import "server-only";
import { CONFLICT_ORDER, CONFLICT_MAPPING, type ConflictIntention } from "./scoreKey";

export interface ConflictScores {
  totals: Record<ConflictIntention, number>;
  rows: number[][]; // 3 rows × 5 columns
  primaryStyles: ConflictIntention[];
  primaryText: string;
}

/**
 * Ported EXACTLY from _reference/conflict/api/score.php.
 * 
 * Input: ratings for statements 1–15, each an integer 1–5.
 * For each intention in CONFLICT_ORDER:
 *   total = sum of ratings of its 3 statements (CONFLICT_MAPPING)
 *   rows[r][c] = rating of statement CONFLICT_MAPPING[CONFLICT_ORDER[c]][r]
 * maxScore = highest total; primaryStyles = all intentions with that total, in CONFLICT_ORDER.
 * One → "Primary Conflict-Handling Intention: <name>";
 * Several → "Balanced Conflict-Handling Style: <A> & <B> & …".
 */
export function scoreConflictResponses(
  answers: Record<string | number, number>
): ConflictScores {
  const getRating = (num: number): number => {
    if (answers[num] !== undefined) return Number(answers[num]) || 0;
    if (answers[String(num)] !== undefined) return Number(answers[String(num)]) || 0;
    if (answers[`q${num}`] !== undefined) return Number(answers[`q${num}`]) || 0;
    return 0;
  };

  const totals = {} as Record<ConflictIntention, number>;
  const rows: number[][] = [[], [], []];

  for (let c = 0; c < CONFLICT_ORDER.length; c++) {
    const intention = CONFLICT_ORDER[c];
    totals[intention] = 0;
    const qNums = CONFLICT_MAPPING[intention];
    for (let r = 0; r < 3; r++) {
      const qNum = qNums[r];
      const val = getRating(qNum);
      totals[intention] += val;
      rows[r][c] = val;
    }
  }

  const maxScore = Math.max(...Object.values(totals));
  const primaryStyles = CONFLICT_ORDER.filter(
    (cat) => totals[cat] === maxScore
  );

  let primaryText = "";
  if (primaryStyles.length === 1) {
    primaryText = `Primary Conflict-Handling Intention: ${primaryStyles[0]}`;
  } else {
    primaryText = `Balanced Conflict-Handling Style: ${primaryStyles.join(" & ")}`;
  }

  return {
    totals,
    rows,
    primaryStyles,
    primaryText,
  };
}
