import { notFound } from "next/navigation";
import { ReportDocument, type ReportAssessmentInput, type ReportProfileInput } from "../[id]/page";
import { scoreInfluencingResponses } from "@/lib/influencing/scoring";
import { PREVIEW_PROFILES } from "@/lib/influencing/previewProfiles";
import { FitProbe } from "./FitProbe";

// Dev-only visual QA route for the Influencing Tactics PDF report. Renders
// ReportDocument from hardcoded response sets -- no database reads or writes,
// no auth -- so every page's layout can be inspected without a real completed
// attempt. Inert outside development.
//
// Usage: /report/preview?case=<key>, where <key> is one of the keys in
// lib/influencing/previewProfiles.ts. Defaults to "mixed".

interface PreviewProps {
  searchParams: Promise<{ case?: string; measure?: string; only?: string }>;
}

const PROFILE: ReportProfileInput = {
  full_name: "Jordan Alvarez",
  organization: "Meridian Health Systems",
  designation: "Regional Operations Manager",
};

export default async function ReportPreviewPage({ searchParams }: PreviewProps) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const { case: variant = "mixed", measure, only } = await searchParams;
  const onlyPage = only ? Number(only) : null;
  const preset = PREVIEW_PROFILES[variant] ?? PREVIEW_PROFILES.mixed;

  const answers = { I: preset.I, II: preset.II };

  // Score through the real scoring module so the preview exercises exactly
  // what the submit route stores. It rejects incomplete sets by design, so
  // those fall back to no stored scores -- which is the state the report has
  // to survive anyway.
  let scores: ReturnType<typeof scoreInfluencingResponses> | null = null;
  try {
    scores = scoreInfluencingResponses({
      I: preset.I as number[],
      II: preset.II as number[],
    });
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
      {/* ?only=N isolates a single page so a headless browser can screenshot
          it at exactly 794x1123 for visual review. */}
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
      <ReportDocument profile={PROFILE} assessment={assessment} />
      {measure === "1" && <FitProbe />}
    </>
  );
}
