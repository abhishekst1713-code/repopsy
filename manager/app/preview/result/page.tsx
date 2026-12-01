// Layout-verification preview for the single-screen result dashboard.
// Renders the real ResultDashboard against synthetic answer patterns so the
// 1440x1200 no-scroll requirement can be checked without a live attempt.
// Not linked from anywhere in the product; 404s in production.
//
//   /preview/result?pattern=tie
//
// Patterns: tie | random | all1 | all2 | alt | close | threeWayTie

import { notFound } from "next/navigation";
import { scoreManagerResponses } from "@/lib/manager/scoring";
import { ResultDashboard } from "../../result/[id]/ResultDashboard";

export const dynamic = "force-dynamic";

const PATTERNS: Record<string, string> = {
  tie:
    "11111222" + "11112222" + "22222222" + "22222222" + "22222222" + "22222222" + "22222222" +
    "22222222",
  random: "1211121112111121222121222222221122212111112222212212121221111111",
  all1: "1".repeat(64),
  all2: "2".repeat(64),
  alt: "12".repeat(32),
  close:
    "11112222" + "11112222" + "11112222" + "11111222" + "11222222" + "11111122" + "11111222" +
    "11111111",
  // Deserter +1, Autocrat +1 and Benevolent Autocrat +0 all land on +5.
  threeWayTie:
    "11112222" + "22222222" + "11112222" + "22222222" + "11222222" + "22222222" + "11111222" +
    "22222222",
};

export default async function ResultPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ pattern?: string; saved?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();

  const { pattern = "tie", saved } = await searchParams;
  const input = PATTERNS[pattern] ?? PATTERNS.tie;

  const answers: Record<number, number> = {};
  for (let i = 0; i < 64; i++) answers[i + 1] = Number(input[i]);
  const scores = scoreManagerResponses(answers);

  return (
    <ResultDashboard
      id="preview"
      header={<div style={{ height: 56, background: "#061228", flexShrink: 0 }} />}
      dominantStyles={scores.dominant_styles}
      stylesData={scores.styles.map((x) => ({ ...x }))}
      grid={scores.grid}
      onesPerRow={scores.onesPerRow}
      twosPerColumn={scores.twosPerColumn}
      total1s={scores.total1s}
      total2s={scores.total2s}
      reflections={
        saved === "1"
          ? { learning: ["A saved learning point"], keep: [""], stop: [""] }
          : null
      }
    />
  );
}
