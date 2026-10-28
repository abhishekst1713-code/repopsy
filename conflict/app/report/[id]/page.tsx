import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { ReportToolbar } from "./ReportToolbar";
import type { ConflictScores } from "@/lib/conflict/scoring";
import { ConflictReportDocument } from "@/components/report/conflict/ConflictReportDocument";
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
      .from("assessment_conflict")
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

  const scoreData = (assessment.scores || {}) as ConflictScores;
  const completionDate = assessment.completed_at || assessment.created_at || new Date().toISOString();

  return (
    <div className={styles.reportViewport}>
      <ReportToolbar id={assessment.id} fullName={profile.full_name} completionDateIso={completionDate} />

      <div className={styles.pagesWrapper}>
        <ConflictReportDocument
          fullName={profile.full_name}
          organization={profile.organization}
          designation={profile.designation}
          completionDateIso={completionDate}
          scores={scoreData}
        />
      </div>
    </div>
  );
}
