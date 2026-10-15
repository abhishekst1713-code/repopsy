"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import { getEffectiveStatus } from "@/lib/attemptStatus";

export async function acceptTermsAndCreateAssessment() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const adminClient = createAdminClient();

  // If user already has an open attempt, do not create a duplicate row
  const { data: openAttempts } = await adminClient
    .from("assessment_coaching")
    .select("id, status, started_at")
    .eq("user_id", user.id)
    .in("status", ["not_started", "in_progress"])
    .order("created_at", { ascending: false });

  if (openAttempts && openAttempts.length > 0) {
    const existing = openAttempts.find((a) => {
      const eff = getEffectiveStatus(a);
      return eff === "not_started" || eff === "in_progress";
    });

    if (existing) {
      redirect(`/test/${existing.id}?existing=true`);
    }
  }

  const { data, error } = await adminClient
    .from("assessment_coaching")
    .insert({
      user_id: user.id,
      tool_slug: "coaching",
      status: "not_started",
      terms_accepted_at: new Date().toISOString(),
      answers: {
        phase1: { startedAt: null, endedAt: null, found: 0, completed: false },
        phase2: { startedAt: null, endedAt: null, found: 0, completed: false },
        cases: {
          "1": { choice: null, justification: "" },
          "2": { choice: null, justification: "" },
          "3": { choice: null, justification: "" },
          "4": { choice: null, justification: "" },
          "5": { choice: null, justification: "" },
        },
        learning: {
          lp: ["", "", ""],
          kd: ["", "", ""],
          sd: ["", "", ""],
        },
      },
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("Failed to create exercise:", error);
    throw new Error(error?.message || "Failed to create exercise");
  }

  redirect(`/test/${data.id}`);
}
