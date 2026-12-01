import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { SellingReportDocument } from "@/components/report/selling/SellingReportDocument";
import { tryBuildSellingInsights } from "@/lib/selling/insights";
import { ReportToolbar } from "./ReportToolbar";
import { ReportUnavailable } from "./ReportUnavailable";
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
      .from("assessment_selling_style")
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

  // The report is built from the respondent's own answers, re-scored with the
  // same function the submit route used — so the result screen, this report and
  // the stored scores can never disagree.
  const insights = tryBuildSellingInsights(assessment.answers);
  if (!insights) {
    return (
      <ReportUnavailable
        userName={profile.full_name}
        userEmail={user.email}
        assessmentId={assessment.id}
      />
    );
  }

  const completionDate =
    assessment.completed_at || assessment.created_at || new Date().toISOString();

  return (
    <div className={styles.reportViewport}>
      <ReportToolbar
        id={assessment.id}
        fullName={profile.full_name}
        completionDateIso={completionDate}
      />
      <SellingReportDocument
        fullName={profile.full_name}
        organization={profile.organization}
        designation={profile.designation}
        completionDateIso={completionDate}
        insights={insights}
      />
    </div>
  );
}
