// Layout-verification preview for the redesigned middle pages of the report.
// It renders the same components as /report/[id] against synthetic answer
// patterns so page breaks, overflow and tie handling can be checked without a
// live attempt. Not linked from anywhere in the product.
//
//   /preview/report?pattern=tie
//
// Patterns: tie | close | all1 | all2 | alt | rows | random | execHigh

import { notFound } from "next/navigation";
import { scoreManagerResponses } from "@/lib/manager/scoring";
import { buildReportModel } from "@/lib/manager/reportModel";
import { ReportMiddle } from "../../report/[id]/ReportMiddle";
import styles from "../../report/[id]/page.module.css";

export const dynamic = "force-dynamic";

const PATTERNS: Record<string, string> = {
  // Deserter raw 5 (+1) and Missionary raw 4 (+2) both reach +6.
  tie: "11111222" + "11112222" + "22222222" + "22222222" + "22222222" + "22222222" + "22222222" + "22222222",
  // Several styles land within one point of each other.
  close: "11112222" + "11112222" + "11112222" + "11111222" + "11222222" + "11111122" + "11111222" + "11111111",
  all1: "1".repeat(64),
  all2: "2".repeat(64),
  alt: "12".repeat(32),
  rows: "11111111" + "22222222" + "11111111" + "22222222" + "11111111" + "22222222" + "11111111" + "22222222",
  random: "1211121112111121222121222222221122212111112222212212121221111111",
  // Executive is only reachable as dominant at raw 8 with the rivals near zero.
  execHigh: "22222222" + "22222222" + "22222222" + "22222222" + "22222222" + "21222222" + "22222222" + "11111111",
};

export default async function ReportPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ pattern?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();

  const { pattern = "random" } = await searchParams;
  const input = PATTERNS[pattern] ?? PATTERNS.random;

  const answers: Record<number, number> = {};
  for (let i = 0; i < 64; i++) answers[i + 1] = Number(input[i]);

  const scores = scoreManagerResponses(answers);
  const model = buildReportModel(scores, scores.dominant_styles);
  if (!model) notFound();

  const middleTitles = [
    "Table of Contents",
    "Executive Summary",
    "Profile at a Glance — your profile in one view",
    "Technical Record — how your profile was scored",
    "Technical Record — your 64 choices in full",
    "Style Interpretation — the four less-effective styles",
    "Style Interpretation — the four more-effective styles",
    "Interpretive Summary — reading the profile as a whole",
    "Behavioural Patterns — orientation and dominant pattern",
    "Behavioural Patterns — management implications",
    "Development Plan — priorities and evidence",
    "Development Plan — your 30-day roadmap",
  ];
  const pageTitles = [
    "Cover & participant details",
    "Our Psychometric Tool Suite",
    ...middleTitles,
    "Disclaimer, Privacy and Terms",
    "About Infopace Management",
    "Thank you and contact information",
  ];

  return (
    <div className={styles.reportViewport}>
      <div className={styles.pagesWrapper}>
        <ReportMiddle
          model={model}
          tocItems={pageTitles.map((title, i) => ({ page: i + 1, title }))}
          startPage={3}
          totalPages={pageTitles.length}
        />
      </div>
    </div>
  );
}
