import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { scoreConflictResponses } from "@/lib/conflict/scoring";
import { NextResponse } from "next/server";
import { CONFLICT_LIMIT_MS } from "@/lib/attemptStatus";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const incomingAnswers = body?.answers;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminClient = createAdminClient();
    const { data: assessment, error: fetchError } = await adminClient
      .from("assessment_conflict")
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

    // Check server-enforced time limit
    if (assessment.started_at) {
      const startedTime = new Date(assessment.started_at).getTime();
      if (Date.now() > startedTime + CONFLICT_LIMIT_MS) {
        await adminClient
          .from("assessment_conflict")
          .update({ status: "expired", updated_at: new Date().toISOString() })
          .eq("id", id);

        return NextResponse.json({ expired: true }, { status: 403 });
      }
    }

    const existing =
      assessment.answers && typeof assessment.answers === "object"
        ? (assessment.answers as Record<string, number>)
        : {};

    const rawCombined: Record<string, unknown> = {
      ...existing,
      ...(incomingAnswers && typeof incomingAnswers === "object"
        ? incomingAnswers
        : {}),
    };

    // Validate that all 15 statements are answered with integer 1–5
    const cleanAnswers: Record<string, number> = {};
    for (let i = 1; i <= 15; i++) {
      const val = rawCombined[String(i)] ?? rawCombined[i];
      const num = Number(val);
      if (val === undefined || val === null || !Number.isInteger(num) || num < 1 || num > 5) {
        return NextResponse.json(
          { error: `All 15 statements must be answered with ratings from 1 to 5. Missing or invalid rating for statement ${i}.` },
          { status: 400 }
        );
      }
      cleanAnswers[String(i)] = num;
    }

    // Score on server
    const scoringResult = scoreConflictResponses(cleanAnswers);

    const nowIso = new Date().toISOString();
    const { error: updateError } = await adminClient
      .from("assessment_conflict")
      .update({
        answers: cleanAnswers,
        scores: scoringResult,
        dominant_styles: scoringResult.primaryStyles,
        status: "completed",
        completed_at: nowIso,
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
