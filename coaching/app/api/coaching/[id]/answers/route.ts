import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEffectiveStatus } from "@/lib/attemptStatus";
import { TEXT_MAX_LENGTH } from "@/lib/coaching/content";

const VALID_CHOICES = new Set(["c", "s", "b", null]);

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

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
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
    if (effectiveStatus !== "in_progress") {
      return NextResponse.json(
        { error: "Exercise is not in progress", status: effectiveStatus },
        { status: 403 }
      );
    }

    const existingAnswers =
      attempt.answers && typeof attempt.answers === "object" ? { ...attempt.answers } : {};
    const updatedCases = { ...(existingAnswers.cases || {}) };
    const updatedLearning = {
      lp: [...(existingAnswers.learning?.lp || ["", "", ""])],
      kd: [...(existingAnswers.learning?.kd || ["", "", ""])],
      sd: [...(existingAnswers.learning?.sd || ["", "", ""])],
    };

    // Validate and merge cases if provided
    if (body.cases && typeof body.cases === "object") {
      for (const [key, val] of Object.entries(body.cases)) {
        const caseNum = Number(key);
        if (caseNum >= 1 && caseNum <= 5 && val && typeof val === "object") {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const entry = val as any;
          const choice = entry.choice !== undefined ? entry.choice : null;
          if (!VALID_CHOICES.has(choice)) {
            continue;
          }
          const rawJust = typeof entry.justification === "string" ? entry.justification : "";
          const justification = rawJust.slice(0, TEXT_MAX_LENGTH);
          updatedCases[String(caseNum)] = {
            choice,
            justification,
          };
        }
      }
    }

    // Validate and merge learning if provided
    if (body.learning && typeof body.learning === "object") {
      for (const sectionKey of ["lp", "kd", "sd"] as const) {
        if (Array.isArray(body.learning[sectionKey])) {
          const list = body.learning[sectionKey];
          const cleaned: string[] = [];
          for (let i = 0; i < 3; i++) {
            const raw = typeof list[i] === "string" ? list[i] : "";
            cleaned.push(raw.slice(0, TEXT_MAX_LENGTH));
          }
          updatedLearning[sectionKey] = cleaned;
        }
      }
    }

    const nextAnswers = {
      ...existingAnswers,
      cases: updatedCases,
      learning: updatedLearning,
    };

    const nowIso = new Date().toISOString();
    const { error: updateError } = await adminClient
      .from("assessment_coaching")
      .update({
        answers: nextAnswers,
        updated_at: nowIso,
      })
      .eq("id", id)
      .eq("user_id", user.id);

    if (updateError) {
      console.error("Failed to save answers:", updateError);
      return NextResponse.json(
        { error: "Failed to save answers" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error("Coaching answers error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
