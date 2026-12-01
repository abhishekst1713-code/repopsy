// DEVELOPMENT-ONLY layout preview for the Decision Making report.
// Renders the report document from a synthetic journey so that page fit,
// clipping and pagination can be inspected without a database record.
// Returns 404 in production.

import { notFound } from "next/navigation";
import { buildDecisionAnalysis } from "@/lib/decision/analysis";
import { getPreviewScenario, PREVIEW_SCENARIOS } from "@/lib/decision/previewScenarios";
import { DecisionReportDocument } from "@/components/report/decision/DecisionReportDocument";
import { OverflowProbe } from "../OverflowProbe";
import styles from "@/app/report/[id]/page.module.css";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ s?: string; only?: string }>;
}

export default async function ReportPreviewPage({ searchParams }: PageProps) {
  if (process.env.NODE_ENV === "production") notFound();

  const { s, only } = await searchParams;
  const scenario = getPreviewScenario(s);
  const analysis = buildDecisionAnalysis(
    scenario.answers,
    scenario.answers.ending,
    scenario.answers.learning
  );
  const onlyPage = only ? Number(only) : undefined;

  return (
    <div className={styles.reportViewport}>
      <OverflowProbe />
      <div
        className="no-print"
        style={{
          padding: "10px 16px",
          background: "#0d2b52",
          color: "#fff",
          fontSize: "12px",
          display: "flex",
          gap: "14px",
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <strong>Report layout preview (dev only)</strong>
        <span>{scenario.title}</span>
        {PREVIEW_SCENARIOS.map((sc) => (
          <a
            key={sc.key}
            href={`/preview/report?s=${sc.key}`}
            style={{
              color: sc.key === scenario.key ? "#ffffff" : "#93c5fd",
              textDecoration: "underline",
            }}
          >
            {sc.key}
          </a>
        ))}
      </div>

      <div className={styles.pagesWrapper}>
        <DecisionReportDocument
          analysis={analysis}
          profile={{
            full_name: "Preview Participant",
            organization: "Infopace Management Pvt. Ltd.",
            designation: "Manager",
          }}
          formattedDate="November 4, 2026"
          onlyPage={Number.isFinite(onlyPage) ? onlyPage : undefined}
        />
      </div>
    </div>
  );
}
