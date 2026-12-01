import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { DECISION_SERVER_LIMIT_MS } from "@/lib/attemptStatus";
import {
  executeMove,
  type DecisionAnswers,
  type DecisionMoveInput,
  createInitialAnswers,
} from "@/lib/decision/engine";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = (await request.json().catch(() => ({}))) as DecisionMoveInput;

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
      return NextResponse.json(
        { error: "Exercise already completed" },
        { status: 400 }
      );
    }

    if (assessment.status === "expired") {
      return NextResponse.json({ expired: true }, { status: 403 });
    }

    // Enforce 10-minute server limit
    if (assessment.started_at) {
      const startedTime = new Date(assessment.started_at).getTime();
      if (Date.now() > startedTime + DECISION_SERVER_LIMIT_MS) {
        await adminClient
          .from("assessment_decision")
          .update({ status: "expired", updated_at: new Date().toISOString() })
          .eq("id", id);

        return NextResponse.json({ expired: true }, { status: 403 });
      }
    }

    const currentAnswers: DecisionAnswers =
      assessment.answers &&
      typeof assessment.answers === "object" &&
      typeof (assessment.answers as { current?: number }).current === "number"
        ? (assessment.answers as DecisionAnswers)
        : createInitialAnswers();

    const nowIso = new Date().toISOString();
    const result = executeMove(currentAnswers, body, nowIso);

    if (!result.valid) {
      return NextResponse.json(
        { error: result.error || "Invalid move" },
        { status: 400 }
      );
    }

    const { error: updateError } = await adminClient
      .from("assessment_decision")
      .update({
        answers: result.answers,
        updated_at: nowIso,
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
      answers: result.answers,
    });
  } catch (err: unknown) {
    console.error("Move error:", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
