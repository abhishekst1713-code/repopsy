import { notFound } from "next/navigation";
import { ResultDocument, ResultAssessmentInput, ResultProfileInput } from "../[id]/page";

// Dev-only visual QA route for the result screen. Mock data, no database
// reads or writes, no auth. Inert outside development.
// Usage: /result/preview | /result/preview?case=incomplete | ?case=short

interface PreviewProps {
  searchParams: Promise<{ case?: string }>;
}

const PROFILE: ResultProfileInput = { full_name: "Jordan Alvarez" };

const CASES_FULL: Record<string, { choice: "c" | "s" | "b"; label: string; justification: string }> = {
  "1": { choice: "c", label: "Coaching", justification: "Miguel is new and energetic with no stated problem, so I'd use his first weeks to set clear expectations and channel that energy into a concrete 30-60-90 day plan with weekly check-ins." },
  "2": { choice: "b", label: "Both", justification: "Sally's creativity and drive are real strengths worth naming, but the team complaints about overtime mean I also need to address the micromanagement directly and soon, and help her delegate." },
  "3": { choice: "c", label: "Coaching", justification: "Susan's competence isn't in question, she has a proven track record including a 70 percent productivity increase, so this is about building her confidence with evidence." },
  "4": { choice: "s", label: "Counseling", justification: "This is a personal family health crisis, not a performance issue, so I'd offer practical flexibility and point her to HR and the EAP for support." },
  "5": { choice: "s", label: "Counseling", justification: "Joe has three concrete issues: lateness, disrupting meetings, and defective parts passing inspection. This needs a direct conduct conversation with a documented follow-up date." },
};

const CASES_SHORT: Record<string, { choice: "c" | "s" | "b"; label: string; justification: string }> = {
  "1": { choice: "c", label: "Coaching", justification: "He is new so I would coach him." },
  "2": { choice: "s", label: "Counseling", justification: "She works too much so I would talk to her." },
  "3": { choice: "c", label: "Coaching", justification: "She is scared so I would reassure her." },
  "4": { choice: "s", label: "Counseling", justification: "Family issue, give her time off." },
  "5": { choice: "s", label: "Counseling", justification: "He is late a lot, I would warn him." },
};

function buildMockAssessment(variant: string): ResultAssessmentInput {
  const nowIso = new Date().toISOString();
  const incomplete = variant === "incomplete";
  const short = variant === "short";
  const cases = short ? CASES_SHORT : CASES_FULL;
  const duplicate = variant === "duplicate";

  const p1Complete = !incomplete;
  const p2Complete = !incomplete;
  const p1Found = incomplete ? 34 : 60;
  const p2Found = incomplete ? 0 : 60;

  const scores = {
    p1Secs: incomplete ? 180 : 420,
    p2Secs: incomplete ? 0 : 300,
    p1Complete,
    p2Complete,
    diffSecs: incomplete ? 0 : 120,
    fasterPhase: incomplete ? "incomplete" : "coaching",
    p1Formatted: incomplete ? "Time out" : "07:00",
    p2Formatted: incomplete ? "Time out" : "05:00",
    resultSentence: incomplete
      ? "One or both phases were not completed, so the times cannot be compared."
      : "You were faster in Phase 2 (Coaching) than Phase 1 (Telling).",
    p1Found,
    p2Found,
    cases: duplicate ? { ...cases, "3": cases["1"] } : cases,
  };

  const answers = {
    phase1: { completed: p1Complete, startedAt: nowIso, endedAt: nowIso, found: p1Found, foundTimes: Array.from({ length: p1Found }, (_, i) => (i + 1) * 7000) },
    phase2: { completed: p2Complete, startedAt: nowIso, endedAt: nowIso, found: p2Found, foundTimes: Array.from({ length: p2Found }, (_, i) => (i + 1) * 5000) },
    cases: scores.cases,
    learning: {
      lp: ["I learned that developmental and corrective situations need different openings.", "I noticed I default to coaching language even with a clear conduct problem.", "Specific evidence lands better than generic reassurance."],
      kd: ["Keep asking what a concrete first step looks like.", "Keep separating strengths from impact.", "Keep naming support resources explicitly."],
      sd: ["Stop treating every situation as a coaching moment by default.", "Stop reassuring before hearing out the fear.", "Stop letting feedback stay general."],
    },
  };

  return { id: `preview-${variant}`, scores, answers };
}

export default async function ResultPreviewPage({ searchParams }: PreviewProps) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  const { case: variant = "full" } = await searchParams;
  const assessment = buildMockAssessment(variant);
  return <ResultDocument assessment={assessment} profile={PROFILE} userEmail="jordan@example.com" />;
}
