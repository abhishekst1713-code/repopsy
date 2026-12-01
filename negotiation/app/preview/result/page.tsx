import { notFound } from "next/navigation";
import { scoreNegotiationResponses } from "@/lib/negotiation/scoring";
import { buildNegotiationAnalysis } from "@/lib/negotiation/analysis";
import { ResultDashboard } from "../../result/[id]/ResultDashboard";
import { buildSheetRows } from "../../result/[id]/page";

// Dev-only visual QA route for the Negotiation Style result dashboard. It
// reads no database and no session: it scores a synthetic answer sheet through
// the real scoreNegotiationResponses and renders the same component the live
// page renders, so the one-screen layout can be checked at any viewport.
// Inert outside development.
//
// It lives at /preview/result, NOT /result/preview, because the middleware
// guards everything under /result and must not be edited to let a preview past.
//
// Usage: /preview/result?case=<key>

interface PreviewProps {
  searchParams: Promise<{ case?: string }>;
}

/** Synthetic answer sheets covering the layout's awkward cases. */
const CASES: Record<string, { label: string; letters: string }> = {
  // Assertive 7 of 12 — a clear single leader.
  dominant: { label: "Clear dominant style", letters: "DDAADCCCCADC" },
  // Comforting and Assertive level at 4 — "Blended style: … , … " / "4 of 12 each".
  tieTwo: { label: "Two-way tie", letters: "AABADACACABB" },
  // All four level at 3 — the longest possible headline and KPI value.
  tieFour: { label: "Four-way tie", letters: "ACADBDAACDDA" },
  // A one-point lead: the near-tie case the margin tile exists for.
  close: { label: "One-point lead", letters: "DCABCBCBBBDA" },
  // 9 of 12 in one column, and one style never chosen.
  sweep: { label: "Single column sweep", letters: "CDADDBCCAABC" },
};

export default async function ResultPreviewPage({ searchParams }: PreviewProps) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const { case: variant = "dominant" } = await searchParams;
  const preset = CASES[variant] ?? CASES.dominant;

  const answers: Record<string, string> = {};
  for (let i = 1; i <= 12; i++) answers[String(i)] = preset.letters[i - 1];

  const result = scoreNegotiationResponses(answers);
  const analysis = buildNegotiationAnalysis(answers, { scores: result.scores });

  return (
    <ResultDashboard
      dimensions={analysis?.dimensions ?? null}
      user={{ name: "Jordan Alvarez", email: "jordan@example.com" }}
      reportHref="#"
      scores={result.scores}
      topStyles={result.topStyles}
      sortedCodes={result.sortedCodes}
      label={result.label}
      summary={result.summary}
      tips={result.tips}
      sheetRows={buildSheetRows(result.styleAnalysisRows, answers)}
    />
  );
}
