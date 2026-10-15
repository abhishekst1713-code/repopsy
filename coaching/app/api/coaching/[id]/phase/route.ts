import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEffectiveStatus } from "@/lib/attemptStatus";
import { COACHING_PHASE_LIMIT_MS } from "@/lib/coaching/timing";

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

    const { phase, action, found, foundTimes } = body;
    if (phase !== 1 && phase !== 2) {
      return NextResponse.json(
        { error: "Phase must be 1 or 2" },
        { status: 400 }
      );
    }
    if (action !== "start" && action !== "progress" && action !== "finish") {
      return NextResponse.json(
        { error: "Action must be start, progress, or finish" },
        { status: 400 }
      );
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
    if (effectiveStatus !== "in_progress" || !attempt.started_at) {
      return NextResponse.json(
        { error: "Exercise is not in progress", status: effectiveStatus },
        { status: 403 }
      );
    }

    const startTimeMs = new Date(attempt.started_at).getTime();
    const nowMs = Date.now();
    const nowIso = new Date().toISOString();
    const isTimedOut = nowMs > startTimeMs + COACHING_PHASE_LIMIT_MS;

    const answers =
      attempt.answers && typeof attempt.answers === "object" ? { ...attempt.answers } : {};
    answers.phase1 = answers.phase1 || {
      startedAt: attempt.started_at,
      endedAt: null,
      found: 0,
      completed: false,
    };
    answers.phase2 = answers.phase2 || {
      startedAt: null,
      endedAt: null,
      found: 0,
      completed: false,
    };

    const targetPhaseKey = phase === 1 ? "phase1" : "phase2";
    const phaseData = { ...answers[targetPhaseKey] };

    // Helper to validate foundTimes
    const validateFoundTimes = (
      times: unknown,
      expectedCount: number
    ): { valid: boolean; error?: string } => {
      if (times === undefined) return { valid: true };
      if (!Array.isArray(times)) {
        return { valid: false, error: "foundTimes must be an array" };
      }
      if (times.length !== expectedCount) {
        return {
          valid: false,
          error: `foundTimes length (${times.length}) must match found count (${expectedCount})`,
        };
      }
      for (let i = 0; i < times.length; i++) {
        const val = times[i];
        if (typeof val !== "number" || !Number.isInteger(val)) {
          return { valid: false, error: "foundTimes elements must be integers" };
        }
        if (val < 0 || val > 960000) {
          return { valid: false, error: "foundTimes elements must be between 0 and 960000" };
        }
        if (i > 0 && val < (times[i - 1] as number)) {
          return { valid: false, error: "foundTimes elements must be ascending" };
        }
      }
      return { valid: true };
    };

    if (action === "start") {
      if (phase !== 2) {
        return NextResponse.json(
          { error: "Only phase 2 can be started via phase endpoint" },
          { status: 400 }
        );
      }
      if (isTimedOut) {
        phaseData.startedAt = phaseData.startedAt || nowIso;
        phaseData.endedAt = phaseData.endedAt || nowIso;
        phaseData.completed = false;
      } else {
        phaseData.startedAt = nowIso;
      }
    } else if (action === "progress") {
      const foundCount = Math.max(0, Math.min(60, Number(found) || 0));
      const timesCheck = validateFoundTimes(foundTimes, foundCount);
      if (!timesCheck.valid) {
        return NextResponse.json({ error: timesCheck.error }, { status: 400 });
      }

      phaseData.found = Math.max(phaseData.found || 0, foundCount);
      if (foundTimes !== undefined) {
        phaseData.foundTimes = foundTimes;
      }

      if (isTimedOut) {
        phaseData.completed = false;
        if (!phaseData.endedAt) {
          phaseData.endedAt = nowIso;
        }
      }
    } else if (action === "finish") {
      const foundCount = Math.max(0, Math.min(60, Number(found) || 0));
      const timesCheck = validateFoundTimes(foundTimes, foundCount);
      if (!timesCheck.valid) {
        return NextResponse.json({ error: timesCheck.error }, { status: 400 });
      }

      phaseData.found = foundCount;
      phaseData.endedAt = nowIso;
      if (foundTimes !== undefined) {
        phaseData.foundTimes = foundTimes;
      }

      if (isTimedOut) {
        phaseData.completed = false;
      } else {
        phaseData.completed = foundCount === 60;
      }
    }

    answers[targetPhaseKey] = phaseData;

    const { error: updateError } = await adminClient
      .from("assessment_coaching")
      .update({
        answers,
        updated_at: nowIso,
      })
      .eq("id", id)
      .eq("user_id", user.id);

    if (updateError) {
      console.error("Failed to update phase:", updateError);
      return NextResponse.json(
        { error: "Failed to update phase" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      timedOut: isTimedOut,
      answers,
    });
  } catch (err: unknown) {
    console.error("Coaching phase error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
