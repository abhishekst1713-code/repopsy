import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import { type StyleCode } from "@/lib/style/content";
import type { StyleComputationResult } from "@/lib/style/scoring";
import { buildStyleInsights } from "@/lib/style/insights";
import {
  buildDashboardModel,
  toSituationPoints,
  toStylePoints,
} from "@/lib/style/dashboard";
import { ResultDashboard } from "@/components/result/style/ResultDashboard";

interface PageProps {
  params: Promise<{ id: string }>;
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
      .select("full_name, organization, designation")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("assessment_style")
      .select("id, user_id, status, scores, dominant_styles, answers, completed_at, created_at")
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

  const scoreData = (assessment.scores || {}) as Partial<StyleComputationResult> & {
    learning?: { learn?: string[]; keep?: string[]; stop?: string[] };
  };

  const styleScores: Record<StyleCode, number> = {
    S1: scoreData.styles?.S1 ?? 0,
    S2: scoreData.styles?.S2 ?? 0,
    S3: scoreData.styles?.S3 ?? 0,
    S4: scoreData.styles?.S4 ?? 0,
  };

  const topStyles: StyleCode[] = scoreData.top || assessment.dominant_styles || [];

  const rawAnswers =
    assessment.answers && typeof assessment.answers === "object"
      ? (assessment.answers as {
          ratings?: Record<string, (number | null)[]>;
          learning?: { learn?: string[]; keep?: string[]; stop?: string[] };
        })
      : {};

  // Same engine the detailed report uses, so the dashboard and the PDF can
  // never disagree about a score, a pattern or a recommendation.
  const insights = buildStyleInsights({
    ratings: rawAnswers.ratings || {},
    styles: styleScores,
    scenarioTotals: scoreData.scenarioTotals,
    top: topStyles,
    learning: scoreData.learning || rawAnswers.learning,
  });

  const model = buildDashboardModel(insights);

  return (
    <ResultDashboard
      assessmentId={assessment.id}
      fullName={profile.full_name}
      organization={profile.organization}
      designation={profile.designation}
      completedAtIso={assessment.completed_at || assessment.created_at || null}
      model={model}
      stylePoints={toStylePoints(insights)}
      situationPoints={toSituationPoints(insights)}
      header={
        <Header
          user={{ name: profile.full_name, email: user.email }}
          extraRight={
            <NavButton
              href="/dashboard"
              className="btn btn-ghost"
              style={{
                padding: "6px 14px",
                fontSize: "11.5px",
                color: "#fff",
                borderColor: "rgba(255,255,255,0.25)",
              }}
              loadingText="Loading…"
            >
              ← Dashboard
            </NavButton>
          }
        />
      }
    />
  );
}
