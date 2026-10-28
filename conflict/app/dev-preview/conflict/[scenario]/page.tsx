// Testing-only preview route: renders the full Conflict Resolution report
// with mock response patterns, bypassing auth/DB, so the redesigned middle
// pages (and the preserved start/end pages) can be rendered and inspected
// without a real completed assessment. Does not touch the real
// /report/[id] flow, auth, or DB integration.
import { notFound } from "next/navigation";
import { ReportToolbar } from "@/app/report/[id]/ReportToolbar";
import { ConflictReportDocument } from "@/components/report/conflict/ConflictReportDocument";
import { scoreConflictResponses } from "@/lib/conflict/scoring";
import { findPreviewScenario } from "@/lib/conflict/previewScenarios";
import styles from "@/app/report/[id]/page.module.css";

interface PageProps {
  params: Promise<{ scenario: string }>;
}

// Intentionally no generateStaticParams: this is a dev/QA-only route and
// should always render on demand, never be baked into the static build.
export const dynamic = "force-dynamic";

export default async function PreviewReportPage({ params }: PageProps) {
  const { scenario: slug } = await params;
  const scenario = findPreviewScenario(slug);
  if (!scenario) {
    notFound();
  }

  const scores = scoreConflictResponses(scenario.answers);
  const completionDateIso = new Date("2026-10-20T10:00:00Z").toISOString();

  return (
    <div className={styles.reportViewport}>
      <ReportToolbar id={`preview-${scenario.slug}`} fullName={scenario.fullName} completionDateIso={completionDateIso} />

      <div className={styles.pagesWrapper}>
        <ConflictReportDocument
          fullName={scenario.fullName}
          organization={scenario.organization}
          designation={scenario.designation}
          completionDateIso={completionDateIso}
          scores={scores}
        />
      </div>
    </div>
  );
}
