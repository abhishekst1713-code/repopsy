// Preview route for the Selling Style Intelligence dashboard.
//
// Renders the SAME SellingDashboard the authenticated result route renders,
// from an answer pattern given in the URL, with no Supabase access and no real
// participant data. It exists so the dashboard can be reviewed across the
// profile shapes that change its content — a clear dominant style, a tie at the
// top, a narrow spread, a profile that uses only one style — without seeding
// twelve accounts.
//
// Usage:  /dev-preview/result/BCBCDCCCCCCD   (12 letters, A-D)
//         /dev-preview/result/tied           (a named pattern, see below)
//
// Disabled outside development so it cannot be reached in production.
import { notFound } from "next/navigation";
import { ResultDashboard } from "@/app/result/[id]/ResultDashboard";
import { tryBuildSellingInsights } from "@/lib/selling/insights";

interface PageProps {
  params: Promise<{ scenario: string }>;
}

/** Named patterns that exercise the profile shapes the dashboard branches on. */
const NAMED_PATTERNS: Record<string, string> = {
  // One style takes every scenario: the most lopsided profile possible.
  "all-a": "AAAAAAAAAAAA",
  "all-b": "BBBBBBBBBBBB",
  "all-c": "CCCCCCCCCCCC",
  "all-d": "DDDDDDDDDDDD",
  // Genuine ties, found by sweeping the real scoring function rather than
  // guessed at — the scoring key means an evenly spread answer pattern does
  // NOT produce an even score.
  // 3/3/3/3: no dominant style at all.
  "tie-4": "DCDCCBADDCDD",
  // 4/4/4/0: three level at the top, one never used.
  "tie-3": "BCACDACDBBAD",
  // 5/5/2/0: two level at the top.
  "tie-2": "DDADAAABBBBD",
  // A spread answer pattern (which scores 4/3/3/2, not a tie).
  spread4: "ABCDABCDABCD",
  // A one-point gap between first and second: "close second" wording.
  close: "AAAAABBBBCCD",
  // Every situation diverging from the primary style.
  mixed: "DABCDDDDABCD",
  spread: "BDACBDACBDAC",
  // A real stored profile, for comparison against production output.
  real: "BCBCDCCCCCCD",
};

function resolvePattern(raw: string): string | null {
  const named = NAMED_PATTERNS[raw.toLowerCase()];
  const candidate = (named ?? raw).toUpperCase();
  if (!/^[ABCD]{12}$/.test(candidate)) return null;
  return candidate;
}

export default async function ResultPreviewPage({ params }: PageProps) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const { scenario } = await params;

  const pattern = resolvePattern(scenario);
  if (!pattern) {
    notFound();
  }

  const answers = pattern.split("") as ("A" | "B" | "C" | "D")[];
  const insights = tryBuildSellingInsights(answers);
  if (!insights) {
    notFound();
  }

  return <ResultDashboard insights={insights} />;
}
