import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { DECISION_SERVER_LIMIT_MS } from "@/lib/attemptStatus";
import {
  type DecisionAnswers,
  type DecisionLearning,
  computeDecisionScores,
  validateLearningAnswers,
} from "@/lib/decision/engine";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const incomingLearning = body?.learning as Partial<DecisionLearning> | undefined;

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
        success: true,
        redirectUrl: `/result/${id}`,
      });
    }

    if (assessment.status === "expired") {
      return NextResponse.json({ expired: true }, { status: 403 });
    }

    // Check server-enforced 10-minute limit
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

    const currentAnswers = (assessment.answers || {}) as DecisionAnswers;

    const ending = currentAnswers.ending;
    if (!ending) {
      return NextResponse.json(
        { error: "Exercise journey has not been finished yet" },
        { status: 422 }
      );
    }

    // Merge any last learning inputs sent with submit
    const currentLearning = currentAnswers.learning || {
      lp: ["", "", ""],
      kd: ["", "", ""],
      sd: ["", "", ""],
    };

    const inc = (incomingLearning || {}) as unknown as Record<string, unknown>;
    const cur = (currentLearning || {}) as unknown as Record<string, unknown>;

    const inLp = (inc.lp || inc.learn || inc.learning_points || []) as string[];
    const inKd = (inc.kd || inc.keep || inc.keep_doing || []) as string[];
    const inSd = (inc.sd || inc.stop || inc.stop_doing || []) as string[];

    const curLp = (cur.lp || cur.learn || cur.learning_points || ["", "", ""]) as string[];
    const curKd = (cur.kd || cur.keep || cur.keep_doing || ["", "", ""]) as string[];
    const curSd = (cur.sd || cur.stop || cur.stop_doing || ["", "", ""]) as string[];

    const mergedLearning: DecisionLearning = {
      lp: [
        (inLp[0] !== undefined ? inLp[0] : curLp[0] || "").trim(),
        (inLp[1] !== undefined ? inLp[1] : curLp[1] || "").trim(),
        (inLp[2] !== undefined ? inLp[2] : curLp[2] || "").trim(),
      ],
      kd: [
        (inKd[0] !== undefined ? inKd[0] : curKd[0] || "").trim(),
        (inKd[1] !== undefined ? inKd[1] : curKd[1] || "").trim(),
        (inKd[2] !== undefined ? inKd[2] : curKd[2] || "").trim(),
      ],
      sd: [
        (inSd[0] !== undefined ? inSd[0] : curSd[0] || "").trim(),
        (inSd[1] !== undefined ? inSd[1] : curSd[1] || "").trim(),
        (inSd[2] !== undefined ? inSd[2] : curSd[2] || "").trim(),
      ],
    };

    const validation = validateLearningAnswers(mergedLearning);
    if (!validation.valid) {
      return NextResponse.json(
        {
          error: "All 9 learning fields must be completed",
          missing: validation.missing,
        },
        { status: 422 }
      );
    }

    const updatedAnswers: DecisionAnswers = {
      ...currentAnswers,
      learning: mergedLearning,
    };

    const scores = computeDecisionScores(updatedAnswers);
    const dominantStyles = [`Page ${ending.page}`];
    const nowIso = new Date().toISOString();

    const { error: updateError } = await adminClient
      .from("assessment_decision")
      .update({
        status: "completed",
        completed_at: nowIso,
        updated_at: nowIso,
        answers: updatedAnswers,
        scores,
        dominant_styles: dominantStyles,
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
      redirectUrl: `/result/${id}`,
    });
  } catch (err: unknown) {
    console.error("Submit error:", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
