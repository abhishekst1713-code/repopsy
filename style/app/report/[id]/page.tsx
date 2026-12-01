import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { ReportToolbar } from "./ReportToolbar";
import { StyleReportDocument } from "@/components/report/style/StyleReportDocument";
import type { StyleCode } from "@/lib/style/content";
import type { StyleComputationResult } from "@/lib/style/scoring";
import styles from "./page.module.css";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ReportPage({ params }: PageProps) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  // Fetch profile and assessment in parallel
  const [profileRes, assessmentRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, organization, designation")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("assessment_style")
      .select("id, user_id, status, completed_at, scores, dominant_styles, answers, created_at")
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
    learning?: {
      learn?: string[];
      keep?: string[];
      stop?: string[];
    };
  };

  const styleScores: Record<StyleCode, number> = {
    S1: scoreData.styles?.S1 ?? 0,
    S2: scoreData.styles?.S2 ?? 0,
    S3: scoreData.styles?.S3 ?? 0,
    S4: scoreData.styles?.S4 ?? 0,
  };

  const scenarioTotals: Record<number, number> = scoreData.scenarioTotals || {};
  const topStyles: StyleCode[] = scoreData.top || assessment.dominant_styles || [];

  const completionDate =
    assessment.completed_at || assessment.created_at || new Date().toISOString();

  // Raw user answers: { ratings: { "1": [...], ... }, learning: { learn: [...], ... } }
  const rawAnswers =
    assessment.answers && typeof assessment.answers === "object"
      ? (assessment.answers as {
          ratings?: Record<string, (number | null)[]>;
          learning?: { learn?: string[]; keep?: string[]; stop?: string[] };
        })
      : {};

  const userRatings = rawAnswers.ratings || {};
  const userLearning =
    scoreData.learning || rawAnswers.learning || { learn: ["", "", ""], keep: ["", "", ""], stop: ["", "", ""] };

  return (
    <div className={styles.reportViewport}>
      <ReportToolbar
        id={assessment.id}
        fullName={profile.full_name}
        completionDateIso={completionDate}
      />

      <div className={styles.pagesWrapper}>
        <StyleReportDocument
          fullName={profile.full_name}
          organization={profile.organization}
          designation={profile.designation}
          completionDateIso={completionDate}
          styleScores={styleScores}
          scenarioTotals={scenarioTotals}
          top={topStyles}
          ratings={userRatings}
          learning={userLearning}
        />
      </div>
    </div>
  );
}
