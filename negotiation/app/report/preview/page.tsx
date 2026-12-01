import { notFound } from "next/navigation";
import { ReportDocument, type ReportAssessmentInput, type ReportProfileInput } from "../[id]/page";
import { scoreNegotiationResponses } from "@/lib/negotiation/scoring";
import { PREVIEW_CASES, toAnswers } from "@/lib/negotiation/previewCases";
import { FitProbe } from "./FitProbe";

// Dev-only visual QA route for the Negotiation Style PDF report. Renders
// ReportDocument from fixture answer sheets -- no database reads or writes, no
// auth -- so every page's layout can be inspected without a real completed
// attempt. Inert outside development.
//
// Usage: /report/preview?case=<key>, where <key> is a key of
// lib/negotiation/previewCases.ts. Defaults to "dominant".
//   &measure=1  overlays the per-page fit report (see FitProbe).

interface PreviewProps {
  searchParams: Promise<{ case?: string; measure?: string }>;
}

const PROFILE: ReportProfileInput = {
  full_name: "Jordan Alvarez",
  organization: "Meridian Industrial Supplies",
  designation: "Regional Sales Manager",
};

export default async function ReportPreviewPage({ searchParams }: PreviewProps) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const { case: variant = "dominant", measure } = await searchParams;
  const preset = PREVIEW_CASES[variant] ?? PREVIEW_CASES.dominant;
  const answers = toAnswers(preset.letters);

  // Score through the real scoring module so the preview exercises exactly
  // what the submit route stores.
  let scores: ReturnType<typeof scoreNegotiationResponses> | null = null;
  try {
    scores = scoreNegotiationResponses(answers);
  } catch {
    scores = null;
  }

  const assessment: ReportAssessmentInput = {
    id: `preview-${variant}`,
    completed_at: "2026-03-14T10:00:00.000Z",
    created_at: "2026-03-14T09:00:00.000Z",
    scores: scores ?? {},
    dominant_styles: scores?.dominant_styles ?? [],
    answers,
  };

  return (
    <>
      <ReportDocument profile={PROFILE} assessment={assessment} />
      {measure ? <FitProbe /> : null}
    </>
  );
}
