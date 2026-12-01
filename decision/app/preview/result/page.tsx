// DEVELOPMENT-ONLY preview of the result dashboard, rendered from a synthetic
// journey. Returns 404 in production.

import { notFound } from "next/navigation";
import { buildDecisionAnalysis } from "@/lib/decision/analysis";
import { getPreviewScenario, PREVIEW_SCENARIOS } from "@/lib/decision/previewScenarios";
import { DecisionDashboard } from "@/app/result/[id]/DecisionDashboard";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ s?: string }>;
}

export default async function ResultPreviewPage({ searchParams }: PageProps) {
  if (process.env.NODE_ENV === "production") notFound();

  const { s } = await searchParams;
  const scenario = getPreviewScenario(s);
  const analysis = buildDecisionAnalysis(
    scenario.answers,
    scenario.answers.ending,
    scenario.answers.learning
  );

  return (
    <div style={{ minHeight: "100vh", background: "var(--surface, #f0f4ff)" }}>
      <div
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
        <strong>Dashboard preview (dev only)</strong>
        <span>{scenario.title}</span>
        {PREVIEW_SCENARIOS.map((sc) => (
          <a
            key={sc.key}
            href={`/preview/result?s=${sc.key}`}
            style={{
              color: sc.key === scenario.key ? "#ffffff" : "#93c5fd",
              textDecoration: "underline",
            }}
          >
            {sc.key}
          </a>
        ))}
      </div>
      <DecisionDashboard id="preview" analysis={analysis} />
    </div>
  );
}
