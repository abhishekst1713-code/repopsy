import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { STYLE_LIMIT_MS } from "@/lib/attemptStatus";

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
        redirectUrl: `/result/${id}`,
      });
    }

    if (assessment.status === "expired") {
      return NextResponse.json({ expired: true }, { status: 403 });
    }

    // Check 24-hour expiration window if already started
    if (assessment.started_at) {
      const startedTime = new Date(assessment.started_at).getTime();
      if (Date.now() > startedTime + STYLE_LIMIT_MS) {
        await adminClient
          .from("assessment_style")
          .update({ status: "expired", updated_at: new Date().toISOString() })
          .eq("id", id);

        return NextResponse.json({ expired: true }, { status: 403 });
      }

      return NextResponse.json({
        success: true,
        started_at: assessment.started_at,
      });
    }

    // First time starting: record started_at and set in_progress
    const nowIso = new Date().toISOString();
    const currentAnswers =
      assessment.answers && typeof assessment.answers === "object"
        ? assessment.answers
        : {
            ratings: {},
            learning: { learn: ["", "", ""], keep: ["", "", ""], stop: ["", "", ""] },
          };

    const { error: updateError } = await adminClient
      .from("assessment_style")
      .update({
        status: "in_progress",
        started_at: nowIso,
        updated_at: nowIso,
        answers: currentAnswers,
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
