import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEffectiveStatus } from "@/lib/attemptStatus";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminClient = createAdminClient();
    const { data: attempt, error } = await adminClient
      .from("assessment_coaching")
      .select("id, user_id, status, started_at, answers")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !attempt) {
      return NextResponse.json({ error: "Exercise not found" }, { status: 404 });
    }

    const effectiveStatus = getEffectiveStatus(attempt);
    if (effectiveStatus === "completed" || effectiveStatus === "expired") {
      return NextResponse.json(
        { error: "Exercise is no longer in progress", status: effectiveStatus },
        { status: 403 }
      );
    }

    // If already in_progress and has started_at, return current state
    if (attempt.status === "in_progress" && attempt.started_at) {
      return NextResponse.json({
        success: true,
        started_at: attempt.started_at,
        answers: attempt.answers,
      });
    }

    const now = new Date().toISOString();
    const existingAnswers =
      attempt.answers && typeof attempt.answers === "object" ? attempt.answers : {};

    const updatedAnswers = {
      ...existingAnswers,
      phase1: {
        startedAt: now,
        endedAt: null,
        found: 0,
        completed: false,
      },
      phase2: existingAnswers.phase2 || {
        startedAt: null,
        endedAt: null,
        found: 0,
        completed: false,
      },
      cases: existingAnswers.cases || {},
      learning: existingAnswers.learning || {
        lp: ["", "", ""],
        kd: ["", "", ""],
        sd: ["", "", ""],
      },
    };

    const { error: updateError } = await adminClient
      .from("assessment_coaching")
      .update({
        status: "in_progress",
        started_at: now,
        answers: updatedAnswers,
        updated_at: now,
      })
      .eq("id", id)
      .eq("user_id", user.id);

    if (updateError) {
      console.error("Failed to start exercise:", updateError);
      return NextResponse.json(
        { error: "Failed to start exercise" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      started_at: now,
      answers: updatedAnswers,
    });
  } catch (err: unknown) {
    console.error("Coaching start error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
