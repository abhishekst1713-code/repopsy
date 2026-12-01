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
    .from("assessment_decision")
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
    .from("assessment_decision")
    .insert({
      user_id: user.id,
      tool_slug: "decision",
      status: "not_started",
      terms_accepted_at: new Date().toISOString(),
      answers: {
        current: 1,
        history: [],
        steps: [],
        actionPoints: ["", "", ""],
        page22Text: "",
        ending: null,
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
