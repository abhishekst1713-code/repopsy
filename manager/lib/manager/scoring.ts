import "server-only";

export interface StyleScore {
  name: string;
  row: number;
  raw: number;
  cf: number;
  final: number;
  isDominant: boolean;
  effectiveness: "more" | "less";
}

export interface ManagerScoringResult {
  total1s: number;
  total2s: number;
  maxScore: number;
  dominant_styles: string[];
  grid: number[][]; // 8 rows x 8 columns (values 1 or 2)
  onesPerRow: number[]; // 8 counts
  twosPerColumn: number[]; // 8 counts
  styles: StyleScore[];
}

export const STYLES_CONFIG = [
  { name: "Deserter", row: 0, cf: 1, effectiveness: "less" as const },
  { name: "Missionary", row: 1, cf: 2, effectiveness: "less" as const },
  { name: "Autocrat", row: 2, cf: 1, effectiveness: "less" as const },
  { name: "Compromiser", row: 3, cf: 0, effectiveness: "less" as const },
  { name: "Bureaucrat", row: 4, cf: 3, effectiveness: "more" as const },
  { name: "Developer", row: 5, cf: -1, effectiveness: "more" as const },
  { name: "Benevolent Autocrat", row: 6, cf: 0, effectiveness: "more" as const },
  { name: "Executive", row: 7, cf: -4, effectiveness: "more" as const },
] as const;

export function scoreManagerResponses(
  answers: Record<string | number, number>
): ManagerScoringResult {
  // Validate 64 pairs
  let total1s = 0;
  let total2s = 0;

  const parsedAnswers: number[] = [];
  for (let i = 1; i <= 64; i++) {
    const val = Number(answers[i] ?? answers[String(i)]);
    if (val !== 1 && val !== 2) {
      throw new Error(`Invalid or missing answer for pair ${i}. Must be 1 or 2.`);
    }
    parsedAnswers.push(val);
    if (val === 1) total1s++;
    if (val === 2) total2s++;
  }

  // Construct 8x8 grid
  const grid: number[][] = [];
  const onesPerRow: number[] = [];

  for (let r = 0; r < 8; r++) {
    const rowAnswers = parsedAnswers.slice(r * 8, r * 8 + 8);
    grid.push(rowAnswers);
    const ones = rowAnswers.filter((a) => a === 1).length;
    onesPerRow.push(ones);
  }

  // Calculate twos per column (0..7)
  const twosPerColumn: number[] = [];
  for (let c = 0; c < 8; c++) {
    let twos = 0;
    for (let r = 0; r < 8; r++) {
      if (grid[r][c] === 2) {
        twos++;
      }
    }
    twosPerColumn.push(twos);
  }

  // Compute raw and final scores
  const styleScores = STYLES_CONFIG.map((cfg) => {
    const raw = onesPerRow[cfg.row];
    const final = raw + cfg.cf;
    return {
      name: cfg.name,
      row: cfg.row,
      raw,
      cf: cfg.cf,
      final,
      isDominant: false,
      effectiveness: cfg.effectiveness,
    };
  });

  const maxScore = Math.max(...styleScores.map((s) => s.final));
  const dominant_styles = styleScores
    .filter((s) => s.final === maxScore)
    .map((s) => s.name);

  // Update isDominant flag
  const styles = styleScores.map((s) => ({
    ...s,
    isDominant: s.final === maxScore,
  }));

  return {
    total1s,
    total2s,
    maxScore,
    dominant_styles,
    grid,
    onesPerRow,
    twosPerColumn,
    styles,
  };
}
