import { notFound } from "next/navigation";
import { ReportDocument, ReportAssessmentInput, ReportProfileInput } from "../[id]/page";

// Dev-only visual QA route for the coaching PDF report. Renders ReportDocument
// with fully hardcoded mock data -- no database reads or writes, no auth --
// so the report's layout and PDF export can be inspected and iterated on
// without a real completed attempt. Inert outside development.
//
// Usage: /report/preview              (clean, fully-completed attempt)
//        /report/preview?case=incomplete   (phases not finished)
//        /report/preview?case=short        (short/thin free-text responses)

interface PreviewProps {
  searchParams: Promise<{ case?: string }>;
}

const PROFILE: ReportProfileInput = {
  full_name: "Jordan Alvarez",
  organization: "Meridian Health Systems",
  designation: "Regional Operations Manager",
};

const CASE_JUSTIFICATIONS_FULL: Record<string, { choice: "c" | "s" | "b"; label: string; justification: string }> = {
  "1": { choice: "c", label: "Coaching", justification: "Miguel is new and energetic with no stated problem, so I'd use his first weeks to set clear expectations and channel that energy into a concrete 30-60-90 day plan with weekly check-ins. His enthusiasm is an asset worth directing, not something to manage down." },
  "2": { choice: "b", label: "Both", justification: "Sally's creativity and drive are real strengths worth naming, but the team complaints about overtime mean I also need to address the micromanagement directly and soon. I'd open by naming what's working, then move quickly into what has to change, and help her figure out what she can delegate." },
  "3": { choice: "c", label: "Coaching", justification: "Susan's competence isn't in question, she has a proven track record including a 70 percent productivity increase last year, so this is about building her confidence with evidence rather than correcting a performance gap. I'd point back to her own results as the argument." },
  "4": { choice: "s", label: "Counseling", justification: "This is a personal family health crisis, not a performance issue, so I'd offer practical flexibility like adjusted hours or temporary workload relief and point her to HR and the EAP for support, rather than treat it like a coaching or development conversation." },
  "5": { choice: "s", label: "Counseling", justification: "Joe has three concrete issues: lateness, disrupting meetings, and defective parts passing inspection. This needs a direct conduct conversation naming the specific behaviours and the consequence if nothing changes, with a documented follow-up date in two weeks." },
};

const CASE_JUSTIFICATIONS_SHORT: Record<string, { choice: "c" | "s" | "b"; label: string; justification: string }> = {
  "1": { choice: "c", label: "Coaching", justification: "He is new so I would coach him." },
  "2": { choice: "s", label: "Counseling", justification: "She works too much so I would talk to her." },
  "3": { choice: "c", label: "Coaching", justification: "She is scared so I would reassure her." },
  "4": { choice: "s", label: "Counseling", justification: "Family issue, give her time off." },
  "5": { choice: "s", label: "Counseling", justification: "He is late a lot, I would warn him." },
};

const LEARNING_FULL = {
  lp: [
    "I learned that developmental situations and corrective situations need very different opening lines, and mixing them up undermines both.",
    "I noticed I default to coaching language even in cases with a clear conduct problem, which Joe's case made obvious to me.",
    "Specific evidence, like Susan's 70 percent number, lands much better than generic reassurance when someone is anxious about a promotion.",
  ],
  kd: [
    "Keep asking what a concrete first step looks like before ending a coaching conversation, not just agreeing on the intention.",
    "Keep separating a person's real strengths from the impact of their behaviour instead of collapsing both into one vague concern.",
    "Keep naming available support resources like HR or EAP explicitly instead of assuming someone already knows where to go.",
  ],
  sd: [
    "Stop treating every ambiguous people situation as a coaching moment by default, especially when there's already a documented conduct pattern.",
    "Stop giving reassurance before actually hearing out the specific fear someone has about a new role.",
    "Stop letting a performance conversation stay general, I need to name the specific dates and behaviours every time.",
  ],
};

const LEARNING_SHORT = {
  lp: ["Be better at coaching.", "Listen more.", "Think before I talk."],
  kd: ["Keep listening.", "Keep being fair.", "Keep calm."],
  sd: ["Stop interrupting.", "Stop assuming.", "Stop rushing."],
};

function buildMockAssessment(variant: string): ReportAssessmentInput {
  const nowIso = new Date().toISOString();
  const incomplete = variant === "incomplete";
  const short = variant === "short";

  const cases = short ? CASE_JUSTIFICATIONS_SHORT : CASE_JUSTIFICATIONS_FULL;
  const learning = short ? LEARNING_SHORT : LEARNING_FULL;

  const p1Complete = !incomplete;
  const p2Complete = !incomplete;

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
      ? "One or both phases were not completed, so phase times cannot be compared."
      : "You were faster in Phase 2 (Coaching) than Phase 1 (Telling).",
    p1Found: incomplete ? 34 : 60,
    p2Found: incomplete ? 0 : 60,
    cases,
  };

  const answers = {
    phase1: {
      completed: p1Complete,
      startedAt: nowIso,
      endedAt: nowIso,
      found: scores.p1Found,
      foundTimes: Array.from({ length: scores.p1Found }, (_, i) => (i + 1) * 7000),
    },
    phase2: {
      completed: p2Complete,
      startedAt: nowIso,
      endedAt: nowIso,
      found: scores.p2Found,
      foundTimes: Array.from({ length: scores.p2Found }, (_, i) => (i + 1) * 5000),
    },
    cases,
    learning,
  };

  return {
    id: `preview-${variant}-0000-0000-0000-000000000000`,
    scores,
    answers,
    completed_at: nowIso,
    created_at: nowIso,
  };
}

export default async function ReportPreviewPage({ searchParams }: PreviewProps) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const { case: variant = "full" } = await searchParams;
  const assessment = buildMockAssessment(variant);

  return <ReportDocument assessment={assessment} profile={PROFILE} />;
}
