import "server-only";

import {
  ROW_COLUMNS,
  COLUMN_STYLES,
  type NegStyle,
} from "./scoreKey";
import {
  STYLE_NAMES,
  STYLE_DESCRIPTIONS,
  STYLE_MEANING_PHRASES,
  STYLE_ADJECTIVES,
  STYLE_LOW_PHRASES,
  STYLE_TIPS,
} from "./styles";

export type SituationAnswer = "A" | "B" | "C" | "D";

export interface NegotiationScoreResult {
  scores: Record<NegStyle, number>;
  topStyles: NegStyle[];
  dominant_styles: NegStyle[];
  sortedCodes: NegStyle[];
  primaryCode: NegStyle;
  secondaryCode: NegStyle | null;
  label: {
    title: string;
    scoreText: string;
    fullText: string;
    description: string;
  };
  summary: {
    primaryCode: NegStyle;
    primaryAdjective: string;
    secondaryCode: NegStyle | null;
    secondaryAdjective: string | null;
    secondaryLine: string | null;
    meaningLine: string;
    lowSentence: string;
    fullText: string;
  };
  tips: {
    primaryCode: NegStyle;
    items: string[];
    bonusLine: string | null;
  };
  situationResults: {
    id: number;
    chosen: SituationAnswer;
    colIndex: number;
  }[];
  ringCounts: [number, number, number, number];
  dominantStyleText: string;
  selectedActions: { id: number; chosen: string }[];
  styleAnalysisRows: {
    id: number;
    columns: ["A" | "B" | "C" | "D", "A" | "B" | "C" | "D", "A" | "B" | "C" | "D", "A" | "B" | "C" | "D"];
    chosen: SituationAnswer;
    colIndex: number;
  }[];
}

export function scoreNegotiationResponses(
  answersInput: Record<string | number, unknown>
): NegotiationScoreResult {
  const totalQuestions = 12;
  const validLetters: SituationAnswer[] = ["A", "B", "C", "D"];

  const answers: Record<number, SituationAnswer> = {};

  for (let id = 1; id <= totalQuestions; id++) {
    const rawVal = answersInput[id] ?? answersInput[String(id)];
    if (typeof rawVal !== "string") {
      throw new Error(`Situation ${id} is missing an answer.`);
    }
    const letter = rawVal.trim().toUpperCase() as SituationAnswer;
    if (!validLetters.includes(letter)) {
      throw new Error(`Situation ${id} has an invalid answer: "${rawVal}".`);
    }
    answers[id] = letter;
  }

  // Scores start in B, C, A, N order
  const scores: Record<NegStyle, number> = {
    B: 0,
    C: 0,
    A: 0,
    N: 0,
  };

  const situationResults: {
    id: number;
    chosen: SituationAnswer;
    colIndex: number;
  }[] = [];

  for (let id = 1; id <= totalQuestions; id++) {
    const ans = answers[id];
    const row = ROW_COLUMNS[id];
    const colIndex = row.indexOf(ans);

    situationResults.push({
      id,
      chosen: ans,
      colIndex,
    });

    if (colIndex >= 0 && colIndex < COLUMN_STYLES.length) {
      const style = COLUMN_STYLES[colIndex];
      scores[style] += 1;
    }
  }

  const ringCounts: [number, number, number, number] = [0, 0, 0, 0];
  for (const res of situationResults) {
    if (res.colIndex >= 0 && res.colIndex < 4) {
      ringCounts[res.colIndex]++;
    }
  }

  const maxScore = Math.max(scores.B, scores.C, scores.A, scores.N);
  // topStyles in B, C, A, N order
  const topStyles = COLUMN_STYLES.filter((s) => scores[s] === maxScore);

  // Stable sort descending; ties keep original COLUMN_STYLES order B, C, A, N
  const sortedCodes = [...COLUMN_STYLES].sort((a, b) => {
    const diff = scores[b] - scores[a];
    if (diff !== 0) return diff;
    return COLUMN_STYLES.indexOf(a) - COLUMN_STYLES.indexOf(b);
  });

  const primaryCode = sortedCodes[0];
  const secondaryCode = sortedCodes[1] ?? null;

  // Label construction
  let title = "";
  let scoreText = "";
  let fullText = "";
  let description = "";

  if (topStyles.length === 1) {
    title = `Dominant style: ${STYLE_NAMES[primaryCode]} (${primaryCode})`;
    scoreText = `${scores[primaryCode]} of ${totalQuestions}`;
    fullText = `${title}  •  ${scoreText}`;
    description = STYLE_DESCRIPTIONS[primaryCode];
  } else {
    const names = topStyles.map((code) => `${STYLE_NAMES[code]} (${code})`);
    title = `Blended style: ${names.join(", ")}`;
    scoreText = `${maxScore} of ${totalQuestions} each`;
    fullText = `${title}  •  ${scoreText}`;
    description =
      "You draw on more than one negotiation style and can switch depending on the situation.";
  }

  // Summary construction (score.php section 5)
  const primaryAdj = STYLE_ADJECTIVES[primaryCode] ?? STYLE_NAMES[primaryCode];
  const primaryMeaning = STYLE_MEANING_PHRASES[primaryCode];

  const hasSec = Boolean(
    secondaryCode && scores[secondaryCode] > 0 && secondaryCode !== primaryCode
  );
  const secondaryAdj = hasSec
    ? STYLE_ADJECTIVES[secondaryCode!] ?? STYLE_NAMES[secondaryCode!]
    : null;

  let secondaryLine: string | null = null;
  if (hasSec && secondaryCode && secondaryAdj) {
    secondaryLine = `with a strong ${secondaryCode} — ${secondaryAdj} tendency.`;
  }

  const lowestCodes = sortedCodes.slice(2);
  let lowSentence = "";
  if (lowestCodes.length >= 2) {
    const low1 = lowestCodes[0];
    const low2 = lowestCodes[1];
    lowSentence = `You are not too ${STYLE_LOW_PHRASES[low1]} and least likely to be ${STYLE_LOW_PHRASES[low2]} unless needed.`;
  } else if (lowestCodes.length === 1) {
    const low1 = lowestCodes[0];
    lowSentence = `You are relatively less driven by ${STYLE_LOW_PHRASES[low1]} unless needed.`;
  }

  const secAdjLower = secondaryAdj ? secondaryAdj.toLowerCase() : "";
  const meaningLine = `Meaning — you ${primaryMeaning}${
    hasSec ? `, but also show a ${secAdjLower} side in some situations.` : "."
  }`;

  const summaryParts = [
    `You are primarily: ${primaryCode} — ${primaryAdj} negotiator`,
    secondaryLine ? secondaryLine : "",
    meaningLine,
    lowSentence ? lowSentence : "",
  ].filter(Boolean);

  const summaryFullText = summaryParts.join(" ").replace(/\s+/g, " ").trim();

  // Tips construction (score.php section 6)
  const tipsItems = STYLE_TIPS[primaryCode] || [];
  const bonusLine = hasSec
    ? `Lean on your ${secAdjLower} side when the other person needs more of that style.`
    : null;

  // Selected actions table
  const selectedActions: { id: number; chosen: string }[] = [];
  for (let id = 1; id <= totalQuestions; id++) {
    selectedActions.push({
      id,
      chosen: answers[id] ?? "-",
    });
  }

  // Style analysis rows
  const styleAnalysisRows: NegotiationScoreResult["styleAnalysisRows"] = [];
  for (let id = 1; id <= totalQuestions; id++) {
    styleAnalysisRows.push({
      id,
      columns: ROW_COLUMNS[id],
      chosen: answers[id],
      colIndex: ROW_COLUMNS[id].indexOf(answers[id]),
    });
  }

  const maxRing = Math.max(...ringCounts);
  const dominant = COLUMN_STYLES.filter((_, idx) => ringCounts[idx] === maxRing);
  const dominantStyleText = `Dominant Negotiating Style: ${
    dominant.length ? dominant.join(", ") : "—"
  }`;

  return {
    scores,
    topStyles,
    dominant_styles: topStyles,
    sortedCodes,
    primaryCode,
    secondaryCode,
    label: {
      title,
      scoreText,
      fullText,
      description,
    },
    summary: {
      primaryCode,
      primaryAdjective: primaryAdj,
      secondaryCode,
      secondaryAdjective: secondaryAdj,
      secondaryLine,
      meaningLine,
      lowSentence,
      fullText: summaryFullText,
    },
    tips: {
      primaryCode,
      items: tipsItems,
      bonusLine,
    },
    situationResults,
    ringCounts,
    dominantStyleText,
    selectedActions,
    styleAnalysisRows,
  };
}
