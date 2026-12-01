// Testing-only preview route: renders the full Leadership Style & Adaptability
// report from a mock response pattern, bypassing auth and the database, so the
// redesigned middle pages (and the preserved start/end pages) can be rendered,
// screenshotted and exported to PDF without a real completed assessment.
//
// It calls the same scoring engine and the same report document the real route
// uses, so what is inspected here is what a participant receives. It does not
// touch /report/[id], auth, or any table.
import { notFound } from "next/navigation";
import { ReportToolbar } from "@/app/report/[id]/ReportToolbar";
import { StyleReportDocument } from "@/components/report/style/StyleReportDocument";
import { computeStyleResult } from "@/lib/style/scoring";
import { findPreviewScenario, PREVIEW_SCENARIOS } from "@/lib/style/previewScenarios";
import styles from "@/app/report/[id]/page.module.css";

interface PageProps {
  params: Promise<{ scenario: string }>;
}

// Dev/QA-only route: always rendered on demand, never baked into the build.
export const dynamic = "force-dynamic";

export default async function PreviewReportPage({ params }: PageProps) {
  const { scenario: slug } = await params;
  const scenario = findPreviewScenario(slug);
  if (!scenario) {
    notFound();
  }

  const result = computeStyleResult(scenario.ratings);
  const completionDateIso = new Date("2026-10-20T10:00:00Z").toISOString();

  return (
    <div className={styles.reportViewport}>
      <ReportToolbar
        id={`preview-${scenario.slug}`}
        fullName={scenario.fullName}
        completionDateIso={completionDateIso}
      />

      <div className="no-print" style={{ padding: "90px 16px 0", maxWidth: 820, margin: "0 auto" }}>
        <div
          style={{
            border: "1px dashed #94a3b8",
            borderRadius: 8,
            padding: "10px 14px",
            fontSize: 12,
            color: "#334155",
            background: "#fff",
          }}
        >
          <strong>QA preview — {scenario.label}</strong>
          <div style={{ marginTop: 4 }}>{scenario.description}</div>
          <div style={{ marginTop: 6, fontFamily: "monospace", fontSize: 11 }}>
            S1 {result.styles.S1} · S2 {result.styles.S2} · S3 {result.styles.S3} · S4{" "}
            {result.styles.S4} · top {result.top.join(", ")}
          </div>
          <div style={{ marginTop: 6, fontSize: 11 }}>
            Other scenarios:{" "}
            {PREVIEW_SCENARIOS.map((s) => s.slug).join(" · ")}
          </div>
        </div>
      </div>

      <div className={styles.pagesWrapper}>
        <StyleReportDocument
          fullName={scenario.fullName}
          organization={scenario.organization}
          designation={scenario.designation}
          completionDateIso={completionDateIso}
          styleScores={result.styles}
          scenarioTotals={result.scenarioTotals}
          top={result.top}
          ratings={scenario.ratings}
          learning={scenario.learning}
        />
      </div>
    </div>
  );
}
