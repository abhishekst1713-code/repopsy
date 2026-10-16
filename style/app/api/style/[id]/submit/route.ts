import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { computeStyleResult, validateStyleSubmission } from "@/lib/style/scoring";
import { NextResponse } from "next/server";
import { STYLE_LIMIT_MS } from "@/lib/attemptStatus";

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
      .from("assessment_style")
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

    // Check server-enforced 24-hour expiration window
    if (assessment.started_at) {
      const startedTime = new Date(assessment.started_at).getTime();
      if (Date.now() > startedTime + STYLE_LIMIT_MS) {
        await adminClient
          .from("assessment_style")
          .update({ status: "expired", updated_at: new Date().toISOString() })
          .eq("id", id);

        return NextResponse.json({ expired: true }, { status: 403 });
      }
    }

    const existingAnswers =
      assessment.answers && typeof assessment.answers === "object"
        ? (assessment.answers as {
            ratings?: Record<string, (number | null)[]>;
            learning?: { learn?: string[]; keep?: string[]; stop?: string[] };
          })
        : {};

    const rawCombined = {
      ratings: {
        ...(existingAnswers.ratings || {}),
        ...(incomingAnswers?.ratings || {}),
      },
      learning: {
        ...(existingAnswers.learning || {}),
        ...(incomingAnswers?.learning || {}),
      },
    };

    // Validate submission
    const validation = validateStyleSubmission(rawCombined);
    if (!validation.valid || !validation.cleanRatings || !validation.cleanLearning) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: validation.errors,
        },
        { status: 422 }
      );
    }

    // Score on server
    const scoringResult = computeStyleResult(validation.cleanRatings);

    const scoresPayload = {
      scenarioTotals: scoringResult.scenarioTotals,
      styles: scoringResult.styles,
      top: scoringResult.top,
      learning: validation.cleanLearning,
    };

    const finalAnswers = {
      ratings: validation.cleanRatings,
      learning: validation.cleanLearning,
    };

    const nowIso = new Date().toISOString();
    const { error: updateError } = await adminClient
      .from("assessment_style")
      .update({
        answers: finalAnswers,
        scores: scoresPayload,
        dominant_styles: scoringResult.top,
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
