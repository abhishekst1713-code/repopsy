// Testing-only preview route for the result dashboard: renders the real
// dashboard from a mock response pattern, bypassing auth and the database, so
// layout, charts and interaction can be checked across dominant, balanced,
// close and tied profiles without a completed assessment.
//
// It uses the same scoring engine, the same insight engine and the same
// dashboard component as /result/[id]. It does not touch that route, auth, or
// any table.
import { notFound } from "next/navigation";
import {
  buildDashboardModel,
  toSituationPoints,
  toStylePoints,
} from "@/lib/style/dashboard";
import { buildStyleInsights } from "@/lib/style/insights";
import { computeStyleResult } from "@/lib/style/scoring";
import { findPreviewScenario, PREVIEW_SCENARIOS } from "@/lib/style/previewScenarios";
import { ResultDashboard } from "@/components/result/style/ResultDashboard";
import styles from "@/app/result/[id]/dashboard.module.css";

interface PageProps {
  params: Promise<{ scenario: string }>;
}

export const dynamic = "force-dynamic";

export default async function PreviewResultPage({ params }: PageProps) {
  const { scenario: slug } = await params;
  const scenario = findPreviewScenario(slug);
  if (!scenario) {
    notFound();
  }

  const result = computeStyleResult(scenario.ratings);
  const insights = buildStyleInsights({
    ratings: scenario.ratings,
    styles: result.styles,
    scenarioTotals: result.scenarioTotals,
    top: result.top,
    learning: scenario.learning,
  });
  const model = buildDashboardModel(insights);

  return (
    <div className={styles.shell}>
      <div
        style={{
          background: "#0a1628",
          color: "#cbd5e1",
          fontSize: 12,
          padding: "10px 24px",
          display: "flex",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <strong style={{ color: "#93c5fd" }}>QA preview — {scenario.label}</strong>
        <span>{scenario.description}</span>
        <span style={{ fontFamily: "monospace" }}>
          S1 {result.styles.S1} · S2 {result.styles.S2} · S3 {result.styles.S3} · S4{" "}
          {result.styles.S4} · top {result.top.join(", ")}
        </span>
        <span style={{ opacity: 0.6 }}>{PREVIEW_SCENARIOS.map((s) => s.slug).join(" · ")}</span>
      </div>

      <ResultDashboard
        assessmentId={`preview-${scenario.slug}`}
        fullName={scenario.fullName}
        organization={scenario.organization}
        designation={scenario.designation}
        completedAtIso={new Date("2026-10-20T10:00:00Z").toISOString()}
        model={model}
        stylePoints={toStylePoints(insights)}
        situationPoints={toSituationPoints(insights)}
        header={null}
      />
    </div>
  );
}
