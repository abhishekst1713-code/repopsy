import { notFound } from "next/navigation";
import { ResultDashboard } from "../[id]/ResultDashboard";
import { scorePersonalityResponses } from "@/lib/personality/scoring";
import { PREVIEW_PROFILES, responsesFor } from "@/lib/personality/previewProfiles";

// Dev-only visual QA route for the Personality Intelligence Dashboard, the
// counterpart of /report/preview. Renders the real dashboard from hardcoded
// answer sets -- no database reads or writes, no auth -- so every section can
// be inspected against many response patterns without a completed attempt.
// Inert outside development.
//
// Usage: /result/preview?case=<key>, where <key> is a key in
// lib/personality/previewProfiles.ts. Defaults to "mixed".

interface PreviewProps {
  searchParams: Promise<{ case?: string }>;
}

export default async function ResultPreviewPage({ searchParams }: PreviewProps) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const { case: variant = "mixed" } = await searchParams;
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

  return (
    <ResultDashboard
      profile={{
        full_name: preset.fullName,
        organization: preset.organization,
        designation: preset.designation,
      }}
      assessment={{
        id: `preview-${variant}`,
        completed_at: "2026-03-14T10:00:00.000Z",
        created_at: "2026-03-14T09:00:00.000Z",
        scores: scores ?? {},
        answers: { responses },
      }}
      userEmail="preview@example.com"
    />
  );
}
