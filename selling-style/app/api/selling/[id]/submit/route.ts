import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { scoreSellingResponses } from "@/lib/selling/scoring";
import { NextResponse } from "next/server";
import { ASSESSMENT_LIMIT_MS } from "@/lib/attemptStatus";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const answers = body?.answers;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminClient = createAdminClient();
    const { data: assessment, error: fetchError } = await adminClient
      .from("assessment_selling_style")
      .select("id, user_id, status, started_at, answers")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !assessment) {
      return NextResponse.json(
        { error: "Assessment not found" },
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
      if (Date.now() > startedTime + ASSESSMENT_LIMIT_MS) {
        await adminClient
          .from("assessment_selling_style")
          .update({ status: "expired", updated_at: new Date().toISOString() })
          .eq("id", id);

        return NextResponse.json({ expired: true }, { status: 403 });
      }
    }

    // Combine or use submitted answers, falling back to database answers
    const finalAnswers = answers || assessment.answers || {};

    // Validate and score on server (requires all 12 answers)
    let scoringResult;
    try {
      scoringResult = scoreSellingResponses(finalAnswers);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Invalid or incomplete answers.";
      return NextResponse.json(
        { error: message },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const { error: updateError } = await adminClient
      .from("assessment_selling_style")
      .update({
        answers: finalAnswers,
        scores: scoringResult,
        dominant_styles: scoringResult.dominant_styles,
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
