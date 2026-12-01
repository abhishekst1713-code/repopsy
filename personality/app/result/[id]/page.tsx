import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { ResultDashboard } from "./ResultDashboard";

interface PageProps {
  params: Promise<{ id: string }>;
}

// The route only fetches. The dashboard lives in ResultDashboard.tsx so that
// /result/preview can render it from mock answers without a database or a
// session, and so that a Next route file exports nothing but the route.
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
    supabase
      .from("profiles")
      .select("full_name, organization, designation")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("assessment_personality")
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

  return <ResultDashboard profile={profile} assessment={assessment} userEmail={user.email} />;
}
