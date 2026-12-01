import { createClient } from "@/lib/supabase/server";
import { buildNegotiationAnalysis } from "@/lib/negotiation/analysis";
import { notFound, redirect } from "next/navigation";
import { STYLE_NAMES, type NegStyle } from "@/lib/negotiation/styles";
import { ROW_COLUMNS } from "@/lib/negotiation/scoreKey";
import type { NegotiationScoreResult } from "@/lib/negotiation/scoring";
import { ResultDashboard, type SheetRow } from "./ResultDashboard";

interface PageProps {
  params: Promise<{ id: string }>;
}

/**
 * The worksheet grid the dashboard draws. Stored results carry
 * `styleAnalysisRows` already; rows written before that field existed are
 * rebuilt from the saved answers against the same answer key the scoring uses,
 * so the grid matches the totals either way. Nothing is scored here.
 */
export function buildSheetRows(
  stored: NegotiationScoreResult["styleAnalysisRows"] | undefined,
  answers: Record<string, unknown> | null | undefined
): SheetRow[] {
  if (stored?.length === 12) {
    return stored.map((r) => ({ id: r.id, columns: r.columns, colIndex: r.colIndex }));
  }

  const rows: SheetRow[] = [];
  for (let id = 1; id <= 12; id++) {
    const columns = ROW_COLUMNS[id];
    if (!columns) continue;
    const raw = answers?.[id] ?? answers?.[String(id)];
    const letter = typeof raw === "string" ? raw.trim().toUpperCase() : "";
    rows.push({
      id,
      columns,
      colIndex: columns.indexOf(letter as "A" | "B" | "C" | "D"),
    });
  }
  return rows;
}

export default async function ResultPage({ params }: PageProps) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  // Fetch profile and assessment
  const [profileRes, assessmentRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("assessment_negotiation")
      .select("id, user_id, status, scores, dominant_styles, answers")
      .eq("id", id)
      .eq("user_id", user.id)
      .single(),
  ]);

  const profile = profileRes.data;
  if (!profile) {
    redirect("/onboarding");
  }

  const { data: assessment, error } = assessmentRes;
  if (error || !assessment) {
    notFound();
  }

  if (assessment.status !== "completed") {
    redirect("/dashboard");
  }

  const scoreData = (assessment.scores || {}) as NegotiationScoreResult;
  const scores = scoreData.scores || { B: 0, C: 0, A: 0, N: 0 };
  const topStyles: NegStyle[] =
    scoreData.topStyles || (assessment.dominant_styles as NegStyle[]) || ["B"];
  const sortedCodes: NegStyle[] = scoreData.sortedCodes || (["B", "C", "A", "N"] as NegStyle[]);
  const label = scoreData.label || {
    title: `Dominant style: ${STYLE_NAMES[topStyles[0]]} (${topStyles[0]})`,
    scoreText: `${scores[topStyles[0]] || 0} of 12`,
    description: "",
  };

  // The behavioural continua are read off what each chosen option would do at
  // the table, not off the four style totals, so they say something the bar
  // chart cannot. An incomplete sheet yields null and the card drops the
  // chart rather than inventing one.
  const analysis = buildNegotiationAnalysis(assessment.answers, { scores });

  return (
    <ResultDashboard
      dimensions={analysis?.dimensions ?? null}
      user={{ name: profile.full_name, email: user.email }}
      reportHref={`/report/${id}`}
      scores={scores}
      topStyles={topStyles}
      sortedCodes={sortedCodes}
      label={label}
      summary={scoreData.summary ?? null}
      tips={scoreData.tips ?? null}
      sheetRows={buildSheetRows(
        scoreData.styleAnalysisRows,
        assessment.answers as Record<string, unknown> | null
      )}
    />
  );
}
