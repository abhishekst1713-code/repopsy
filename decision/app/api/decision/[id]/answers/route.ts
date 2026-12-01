import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { DECISION_SERVER_LIMIT_MS } from "@/lib/attemptStatus";
import type { DecisionAnswers, DecisionLearning } from "@/lib/decision/engine";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const { learning } = body as { learning?: Partial<DecisionLearning> };

    if (!learning || typeof learning !== "object") {
      return NextResponse.json(
        { error: "Invalid learning payload" },
        { status: 400 }
      );
    }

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

    const existingAnswers = (assessment.answers || {}) as DecisionAnswers;
    const existingLearning = existingAnswers.learning || {
      lp: ["", "", ""],
      kd: ["", "", ""],
      sd: ["", "", ""],
    };

    const inRec = (learning || {}) as unknown as Record<string, unknown>;
    const exRec = (existingLearning || {}) as unknown as Record<string, unknown>;

    const inLp = (learning.lp || inRec.learn || inRec.learning_points || []) as string[];
    const inKd = (learning.kd || inRec.keep || inRec.keep_doing || []) as string[];
    const inSd = (learning.sd || inRec.stop || inRec.stop_doing || []) as string[];

    const exLp = (existingLearning.lp || exRec.learn || exRec.learning_points || ["", "", ""]) as string[];
    const exKd = (existingLearning.kd || exRec.keep || exRec.keep_doing || ["", "", ""]) as string[];
    const exSd = (existingLearning.sd || exRec.stop || exRec.stop_doing || ["", "", ""]) as string[];

    const mergedLearning: DecisionLearning = {
      lp: [
        inLp[0] !== undefined ? inLp[0] : exLp[0] || "",
        inLp[1] !== undefined ? inLp[1] : exLp[1] || "",
        inLp[2] !== undefined ? inLp[2] : exLp[2] || "",
      ],
      kd: [
        inKd[0] !== undefined ? inKd[0] : exKd[0] || "",
        inKd[1] !== undefined ? inKd[1] : exKd[1] || "",
        inKd[2] !== undefined ? inKd[2] : exKd[2] || "",
      ],
      sd: [
        inSd[0] !== undefined ? inSd[0] : exSd[0] || "",
        inSd[1] !== undefined ? inSd[1] : exSd[1] || "",
        inSd[2] !== undefined ? inSd[2] : exSd[2] || "",
      ],
    };

    const updatedAnswers: DecisionAnswers = {
      ...existingAnswers,
      learning: mergedLearning,
    };

    const nowIso = new Date().toISOString();
    const { error: updateError } = await adminClient
      .from("assessment_decision")
      .update({
        answers: updatedAnswers,
        updated_at: nowIso,
      })
      .eq("id", id);

    if (updateError) {
      return NextResponse.json(
        { error: updateError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error("Answers save error:", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
