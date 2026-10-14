import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { PERSONALITY_LIMIT_MS } from "@/lib/attemptStatus";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { answers } = body;

    if (!answers || typeof answers !== "object") {
      return NextResponse.json(
        { error: "Invalid answers payload" },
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
      .from("assessment_personality")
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

    // Enforce 12-minute + 30-second time limit on the server
    if (assessment.started_at) {
      const startedTime = new Date(assessment.started_at).getTime();
      if (Date.now() > startedTime + PERSONALITY_LIMIT_MS) {
        await adminClient
          .from("assessment_personality")
          .update({ status: "expired", updated_at: new Date().toISOString() })
          .eq("id", id);

        return NextResponse.json({ expired: true }, { status: 403 });
      }
    }

    // Merge answers payload
    const existing = (assessment.answers && typeof assessment.answers === "object") ? assessment.answers : {};
    const responses = answers.responses !== undefined ? answers.responses : (answers[1] !== undefined ? answers : existing.responses || {});
    const mergedAnswers = {
      responses,
    };

    const { error: updateError } = await adminClient
      .from("assessment_personality")
      .update({
        answers: mergedAnswers,
        updated_at: new Date().toISOString(),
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
    console.error("Save answers error:", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
