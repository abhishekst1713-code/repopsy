import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import { DecisionDashboard } from "./DecisionDashboard";
import { buildDecisionAnalysis } from "@/lib/decision/analysis";
import type {
  DecisionAnswers,
  DecisionEnding,
  DecisionScores,
} from "@/lib/decision/engine";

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

  const [profileRes, assessmentRes] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase
      .from("assessment_decision")
      .select("id, user_id, status, scores, dominant_styles, answers, reflections")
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

  // Reflections live on answers.learning for current records and on the
  // assessment row for older ones.
  const learningRaw =
    answers.learning ||
    (assessment as Record<string, unknown>).reflections ||
    (answers as unknown as Record<string, unknown>).reflections;

  const analysis = buildDecisionAnalysis(answers, ending, learningRaw);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        background: "var(--surface, #f0f4ff)",
      }}
    >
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

      <main style={{ flex: 1 }}>
        <DecisionDashboard id={assessment.id} analysis={analysis} />
      </main>
    </div>
  );
}
