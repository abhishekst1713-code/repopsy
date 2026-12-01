import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import { ResultDashboard } from "./ResultDashboard";
import { tryBuildSellingInsights } from "@/lib/selling/insights";
import styles from "./page.module.css";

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
    supabase.from("profiles").select("full_name, designation").eq("id", user.id).maybeSingle(),
    supabase
      .from("assessment_selling_style")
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

  // Same interpretation layer the PDF reads, so the two can never disagree.
  const insights = tryBuildSellingInsights(assessment.answers);

  if (!insights) {
    return (
      <div className={styles.shell}>
        <Header user={{ name: profile.full_name, email: user.email }} />
        <div className={styles.fallbackCard}>
          <h1 className={`${styles.fallbackTitle} serif`}>We could not read a complete set of responses</h1>
          <p className={styles.fallbackText}>
            This assessment is marked as complete, but the responses for all twelve scenarios could not be read
            back. Everything in your profile is built from those responses, so we would rather show you nothing
            than a profile that is not yours.
          </p>
          <NavButton href="/dashboard" className="btn btn-primary" loadingText="Loading…">
            Back to dashboard
          </NavButton>
        </div>
      </div>
    );
  }

  // The dashboard brings its own shell, so the header sits directly above it
  // rather than inside a second wrapper.
  return (
    <>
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

      <ResultDashboard insights={insights} assessmentId={assessment.id} />
    </>
  );
}
