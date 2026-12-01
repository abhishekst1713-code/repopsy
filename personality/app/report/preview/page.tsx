import { notFound } from "next/navigation";
import { ReportDocument, type ReportAssessmentInput, type ReportProfileInput } from "../[id]/ReportDocument";
import { scorePersonalityResponses } from "@/lib/personality/scoring";
import { PREVIEW_PROFILES, responsesFor } from "@/lib/personality/previewProfiles";
import { FitProbe } from "./FitProbe";

// Dev-only visual QA route for the "How Do Others Perceive You?" report.
// Renders ReportDocument from hardcoded answer sets -- no database reads or
// writes, no auth -- so every page's layout can be inspected without a real
// completed attempt. Inert outside development.
//
// Usage: /report/preview?case=<key>, where <key> is a key in
// lib/personality/previewProfiles.ts. Defaults to "mixed".
//   &measure=1  adds the fit probe
//   &only=N     isolates page N for screenshotting at exactly 794x1123

interface PreviewProps {
  searchParams: Promise<{ case?: string; measure?: string; only?: string }>;
}

export default async function ReportPreviewPage({ searchParams }: PreviewProps) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const { case: variant = "mixed", measure, only } = await searchParams;
  const onlyPage = only ? Number(only) : null;
  const preset = PREVIEW_PROFILES[variant] ?? PREVIEW_PROFILES.mixed;

  const responses = responsesFor(preset.agree);

  // Score through the real scoring module so the preview exercises exactly
  // what the submit route stores.
  let scores: ReturnType<typeof scorePersonalityResponses> | null = null;
  try {
    scores = scorePersonalityResponses({ responses });
  } catch {
    scores = null;
  }

  const profile: ReportProfileInput = {
    full_name: preset.fullName,
    organization: preset.organization,
    designation: preset.designation,
  };

  const assessment: ReportAssessmentInput = {
    id: `preview-${variant}`,
    completed_at: "2026-03-14T10:00:00.000Z",
    created_at: "2026-03-14T09:00:00.000Z",
    scores: scores ?? {},
    dominant_styles: scores?.dominant_styles ?? [],
    answers: { responses },
  };

  return (
    <>
      {onlyPage && (
        <style
          dangerouslySetInnerHTML={{
            __html: `
              body { background: #fff !important; }
              [class*="reportViewport"] { background: #fff !important; }
              [class*="pagesWrapper"] { padding: 0 !important; gap: 0 !important; }
              .report-page { display: none !important; box-shadow: none !important; }
              .report-page:nth-of-type(${onlyPage}) { display: flex !important; }
            `,
          }}
        />
      )}
      <ReportDocument profile={profile} assessment={assessment} />
      {measure === "1" && <FitProbe />}
    </>
  );
}
