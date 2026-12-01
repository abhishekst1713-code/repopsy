import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { DECISION_SERVER_LIMIT_MS } from "@/lib/attemptStatus";
import { createInitialAnswers } from "@/lib/decision/engine";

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
    const { data: assessment, error: fetchError } = await adminClient
      .from("assessment_decision")
      .select("id, user_id, status, started_at, answers")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !assessment) {
      return NextResponse.json(
        { error: "Exercise not found" },
        { status: 404 }
      );
    }

    if (assessment.status === "completed") {
      return NextResponse.json({
        redirectUrl: `/result/${id}`,
      });
    }

    if (assessment.status === "expired") {
      return NextResponse.json({ expired: true }, { status: 403 });
    }

    // Check expiration window if already started
    if (assessment.started_at) {
      const startedTime = new Date(assessment.started_at).getTime();
      if (Date.now() > startedTime + DECISION_SERVER_LIMIT_MS) {
        await adminClient
          .from("assessment_decision")
          .update({ status: "expired", updated_at: new Date().toISOString() })
          .eq("id", id);

        return NextResponse.json({ expired: true }, { status: 403 });
      }

      return NextResponse.json({
        success: true,
        started_at: assessment.started_at,
        answers: assessment.answers,
      });
    }

    // First time starting: record started_at and set in_progress
    const nowIso = new Date().toISOString();
    const initialAnswers =
      assessment.answers &&
      typeof assessment.answers === "object" &&
      typeof (assessment.answers as { current?: number }).current === "number"
        ? assessment.answers
        : createInitialAnswers();

    const { error: updateError } = await adminClient
      .from("assessment_decision")
      .update({
        status: "in_progress",
        started_at: nowIso,
        updated_at: nowIso,
        answers: initialAnswers,
      })
      .eq("id", id);

    if (updateError) {
      return NextResponse.json(
        { error: updateError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      started_at: nowIso,
      answers: initialAnswers,
    });
  } catch (err: unknown) {
    console.error("Start error:", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
