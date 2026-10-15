import "server-only";

export type FasterPhase = "coaching" | "telling" | "comparable" | "incomplete";

export interface ComputeCoachingResultInput {
  p1Secs: number;
  p1Complete: boolean;
  p2Secs: number;
  p2Complete: boolean;
}

export interface CoachingScoreResult {
  p1Secs: number;
  p2Secs: number;
  p1Complete: boolean;
  p2Complete: boolean;
  diffSecs: number;
  fasterPhase: FasterPhase;
  p1Formatted: string;
  p2Formatted: string;
  resultSentence: string;
  p1Found?: number;
  p2Found?: number;
  cases?: Record<
    string,
    {
      choice: "c" | "s" | "b";
      label: string;
      justification: string;
    }
  >;
}

export function fmtTime(secs: number): string {
  const s = Math.max(0, Math.floor(secs));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, "0")}`;
}

export function getResultSentence(fasterPhase: FasterPhase, diffSecs: number): string {
  switch (fasterPhase) {
    case "coaching":
      return `Phase 2 (Coaching) was faster by ${fmtTime(Math.abs(diffSecs))}.`;
    case "telling":
      return `Phase 1 (Telling) was faster by ${fmtTime(Math.abs(diffSecs))}.`;
    case "comparable":
      return "Both phases took about the same time (a difference within 10% of Phase 1, or 10 seconds).";
    case "incomplete":
      return "One or both phases were not completed, so the times cannot be compared.";
  }
}

export function computeCoachingResult({
  p1Secs: rawP1Secs,
  p1Complete,
  p2Secs: rawP2Secs,
  p2Complete,
}: ComputeCoachingResultInput): {
  p1Secs: number;
  p2Secs: number;
  p1Complete: boolean;
  p2Complete: boolean;
  diffSecs: number;
  fasterPhase: FasterPhase;
  p1Formatted: string;
  p2Formatted: string;
  resultSentence: string;
} {
  const p1Secs = p1Complete ? Math.max(0, Math.round(rawP1Secs)) : 0;
  const p2Secs = p2Complete ? Math.max(0, Math.round(rawP2Secs)) : 0;

  const diffSecs = p1Secs - p2Secs;

  let fasterPhase: FasterPhase;
  if (!p1Complete || !p2Complete) {
    fasterPhase = "incomplete";
  } else {
    const band = Math.max(10, Math.round(p1Secs * 0.1));
    if (Math.abs(diffSecs) <= band || (p1Secs === 0 && p2Secs === 0)) {
      fasterPhase = "comparable";
    } else {
      fasterPhase = diffSecs > 0 ? "coaching" : "telling";
    }
  }

  const p1Formatted = p1Complete ? fmtTime(p1Secs) : "Time out";
  const p2Formatted = p2Complete ? fmtTime(p2Secs) : "Time out";
  const resultSentence = getResultSentence(fasterPhase, diffSecs);

  return {
    p1Secs,
    p2Secs,
    p1Complete,
    p2Complete,
    diffSecs,
    fasterPhase,
    p1Formatted,
    p2Formatted,
    resultSentence,
  };
}
