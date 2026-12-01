// Preview / page-fit route for the My Selling Style report.
//
// It renders the SAME SellingReportDocument the authenticated report route
// renders, from an answer pattern given in the URL, with no Supabase access and
// no real participant data. Its purpose is to make the report's A4 page fit
// measurable and reviewable: each .page is a fixed 794x1123px box with overflow
// hidden, so a section that grows past the footer would silently clip.
//
// Usage:  /dev-preview/selling/ABCDABCDABCD   (12 letters, A-D)
//         /dev-preview/selling/all-a          (a named pattern, see below)
//
// Add ?measure=1 to append a per-page measured-height report at the end of the
// document, which is what the automated page-fit check reads.
//
// Disabled outside development so it cannot be reached in production.
import { notFound } from "next/navigation";
import { SellingReportDocument } from "@/components/report/selling/SellingReportDocument";
import { tryBuildSellingInsights } from "@/lib/selling/insights";
import { PageFitProbe } from "./PageFitProbe";
import styles from "@/app/report/[id]/page.module.css";

interface PageProps {
  params: Promise<{ scenario: string }>;
  searchParams: Promise<{ measure?: string }>;
}

/** Named patterns that exercise the layout extremes. */
const NAMED_PATTERNS: Record<string, string> = {
  "all-a": "AAAAAAAAAAAA",
  "all-b": "BBBBBBBBBBBB",
  "all-c": "CCCCCCCCCCCC",
  "all-d": "DDDDDDDDDDDD",
  // Produces a tie at the top, so the blend renders its longest "tied" reading.
  tied: "ABCDABCDABCD",
  // Spreads choices so every situation diverges from the primary style, which
  // adds the divergence callout to every situation block — the tallest case.
  mixed: "DABCDDDDABCD",
  spread: "BDACBDACBDAC",
};

function resolvePattern(raw: string): string | null {
  const named = NAMED_PATTERNS[raw.toLowerCase()];
  const candidate = (named ?? raw).toUpperCase();
  if (!/^[ABCD]{12}$/.test(candidate)) return null;
  return candidate;
}

export default async function SellingPreviewPage({ params, searchParams }: PageProps) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const { scenario } = await params;
  const { measure } = await searchParams;

  const pattern = resolvePattern(scenario);
  if (!pattern) {
    notFound();
  }

  const answers = pattern.split("") as ("A" | "B" | "C" | "D")[];
  const insights = tryBuildSellingInsights(answers);
  if (!insights) {
    notFound();
  }

  return (
    <div className={styles.reportViewport}>
      <SellingReportDocument
        fullName="Preview Participant"
        organization="Infopace Management Pvt. Ltd."
        designation="Regional Sales Manager"
        completionDateIso="2026-11-02T00:00:00.000Z"
        insights={insights}
      />
      {measure === "1" && <PageFitProbe pattern={pattern} />}
    </div>
  );
}
