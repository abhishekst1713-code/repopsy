import { notFound } from "next/navigation";
import { ResultDashboard } from "../[id]/page";
import { scoreInfluencingResponses } from "@/lib/influencing/scoring";
import { PREVIEW_PROFILES } from "@/lib/influencing/previewProfiles";

// Dev-only visual QA route for the result dashboard. Renders ResultDashboard
// from a hardcoded response set -- no database reads, no session -- so the
// one-screen layout can be checked. Returns 404 outside development.
//
// Usage: /result/preview?case=<key> (keys in lib/influencing/previewProfiles.ts)

interface PreviewProps {
  searchParams: Promise<{ case?: string }>;
}

export default async function ResultPreviewPage({ searchParams }: PreviewProps) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const { case: variant = "mixed" } = await searchParams;
  const preset = PREVIEW_PROFILES[variant] ?? PREVIEW_PROFILES.mixed;

  let scores: ReturnType<typeof scoreInfluencingResponses> | null = null;
  try {
    scores = scoreInfluencingResponses({
      I: preset.I as number[],
      II: preset.II as number[],
    });
  } catch {
    scores = null;
  }

  return (
    <ResultDashboard
      profile={{ full_name: "Jordan Alvarez", email: "jordan@example.com" }}
      assessment={{
        id: `preview-${variant}`,
        scores: scores ?? {},
        dominant_styles: scores?.dominant_styles ?? [],
      }}
    />
  );
}
