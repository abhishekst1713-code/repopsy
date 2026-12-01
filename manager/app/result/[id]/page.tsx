import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import { ResultDashboard } from "./ResultDashboard";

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

  // Fetch profile and attempt in parallel with only required columns
  const [profileRes, assessmentRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("assessment_manager")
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

  const scores = assessment.scores;

  return (
    <ResultDashboard
      id={assessment.id}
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
      dominantStyles={assessment.dominant_styles || []}
      stylesData={scores?.styles || []}
      grid={scores?.grid || []}
      onesPerRow={scores?.onesPerRow || []}
      twosPerColumn={scores?.twosPerColumn || []}
      total1s={scores?.total1s || 0}
      total2s={scores?.total2s || 0}
      reflections={assessment.reflections}
    />
  );
}
