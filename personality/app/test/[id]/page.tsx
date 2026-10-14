import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { notFound, redirect } from "next/navigation";
import { PERSONALITY_STATEMENTS } from "@/lib/personality/questions";
import { getEffectiveStatus } from "@/lib/attemptStatus";
import { TestClient } from "./TestClient";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ existing?: string }>;
}

export default async function TestPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const isExisting =
    resolvedSearchParams?.existing === "true" ||
    resolvedSearchParams?.existing === "1";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    redirect("/onboarding");
  }

  // Load the attempt from assessment_personality
  const { data: assessment, error } = await supabase
    .from("assessment_personality")
    .select("id, user_id, status, started_at, answers")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !assessment) {
    notFound();
  }

  // If status is completed → redirect to /result/[id]
  if (assessment.status === "completed") {
    redirect(`/result/${id}`);
  }

  const effectiveStatus = getEffectiveStatus(assessment);

  // If effectively expired but still marked in_progress, update database
  if (effectiveStatus === "expired" && assessment.status === "in_progress") {
    const adminClient = createAdminClient();
    await adminClient
      .from("assessment_personality")
      .update({ status: "expired", updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id);
  }

  const answersPayload = (assessment.answers && typeof assessment.answers === "object") ? assessment.answers : {};
  const initialResponses: Record<string, number> = answersPayload.responses || (answersPayload[1] !== undefined ? answersPayload : {});

  return (
    <TestClient
      id={assessment.id}
      status={effectiveStatus}
      startedAt={assessment.started_at}
      initialResponses={initialResponses}
      statements={PERSONALITY_STATEMENTS}
      user={{ name: profile.full_name, email: user.email }}
      isExisting={isExisting}
    />
  );
}
