import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { ReportToolbar } from "./ReportToolbar";
import {
  type DecisionAnswers,
  type DecisionScores,
  type DecisionEnding,
} from "@/lib/decision/engine";
import { buildDecisionAnalysis } from "@/lib/decision/analysis";
import { DecisionReportDocument } from "@/components/report/decision/DecisionReportDocument";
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

  const [profileRes, assessmentRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, organization, designation")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("assessment_decision")
      .select(
        "id, user_id, status, completed_at, scores, dominant_styles, answers, created_at, reflections"
      )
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

  const answers = (assessment.answers || {}) as DecisionAnswers;
  const scores = (assessment.scores || {}) as Partial<DecisionScores>;

  const ending: DecisionEnding =
    scores.ending || answers.ending || { page: 13, answer: null };

  const completionDate =
    assessment.completed_at || assessment.created_at || new Date().toISOString();
  const formattedDate = new Date(completionDate).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  // Reflections live on answers.learning for current records and on the
  // assessment row for older ones.
  const learningRaw =
    answers.learning ||
    (assessment as Record<string, unknown>).reflections ||
    (answers as unknown as Record<string, unknown>).reflections;

  const analysis = buildDecisionAnalysis(answers, ending, learningRaw);

  return (
    <div className={styles.reportViewport}>
      <Suspense fallback={null}>
        <ReportToolbar
          id={assessment.id}
          fullName={profile.full_name}
          completionDateIso={completionDate}
        />
      </Suspense>

      <div className={styles.pagesWrapper}>
        <DecisionReportDocument
          analysis={analysis}
          profile={profile}
          formattedDate={formattedDate}
        />
      </div>
    </div>
  );
}
