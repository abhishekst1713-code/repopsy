import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEffectiveStatus } from "@/lib/attemptStatus";
import { computeCoachingResult } from "@/lib/coaching/scoring";
import { CASES, CHOICE_LABELS, CaseChoice, TEXT_MAX_LENGTH } from "@/lib/coaching/content";
import { checkTextQuality, isCopyOfReference, isDegenerateResponseSet } from "@/lib/coaching/textQuality";

const VALID_CHOICES = ["c", "s", "b"];
const JUSTIFICATION_MIN_WORDS = 5;
const LEARNING_MIN_WORDS = 5;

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

    // Optional payload in body to sync final inputs right before submit
    const body = await request.json().catch(() => null);
    const answers =
      attempt.answers && typeof attempt.answers === "object" ? { ...attempt.answers } : {};

    if (body && typeof body === "object") {
      if (body.cases && typeof body.cases === "object") {
        answers.cases = { ...(answers.cases || {}), ...body.cases };
      }
      if (body.learning && typeof body.learning === "object") {
        answers.learning = { ...(answers.learning || {}), ...body.learning };
      }
    }

    const cases = answers.cases || {};
    const learning = answers.learning || {};

    const missingErrors: string[] = [];

    // Validate 5 case studies
    for (let i = 1; i <= 5; i++) {
      const entry = cases[String(i)] || cases[i];
      if (!entry || typeof entry !== "object") {
        missingErrors.push(`Case ${i}: missing choice and justification.`);
        continue;
      }
      const choice = entry.choice;
      const just = typeof entry.justification === "string" ? entry.justification.trim() : "";

      if (!choice || !VALID_CHOICES.includes(choice)) {
        missingErrors.push(`Case ${i}: choice is required (Coaching, Counseling, or Both).`);
      }
      if (!just) {
        missingErrors.push(`Case ${i}: justification is required.`);
      } else if (checkTextQuality(just, JUSTIFICATION_MIN_WORDS).isGibberish) {
        missingErrors.push(`Case ${i}: justification does not look like a written response.`);
      } else {
        const caseText = CASES.find((c) => c.id === i)?.text || "";
        if (isCopyOfReference(just, caseText)) {
          missingErrors.push(`Case ${i}: justification just repeats the case's scenario text — please write your own reasoning.`);
        }
      }
    }

    // Catches the same text pasted into multiple case justifications — a
    // real pattern seen in attempts where this inflated reasoning-depth
    // scores without reflecting distinct reasoning per case.
    const allJustifications = Array.from({ length: 5 }, (_, idx) => {
      const entry = cases[String(idx + 1)] || cases[idx + 1];
      return typeof entry?.justification === "string" ? entry.justification : "";
    });
    if (isDegenerateResponseSet(allJustifications)) {
      missingErrors.push("The same text appears in multiple case justifications — please write distinct reasoning for each case.");
    }

    // Validate 9 learning responses
    const learningSections = [
      { key: "lp", label: "Learning points" },
      { key: "kd", label: "Keep doing" },
      { key: "sd", label: "Stop doing" },
    ] as const;

    const allLearningResponses: string[] = [];
    for (const sec of learningSections) {
      const arr = Array.isArray(learning[sec.key]) ? learning[sec.key] : [];
      for (let i = 0; i < 3; i++) {
        const val = typeof arr[i] === "string" ? arr[i].trim() : "";
        allLearningResponses.push(val);
        if (!val) {
          missingErrors.push(`${sec.label} #${i + 1} is required.`);
        } else if (checkTextQuality(val, LEARNING_MIN_WORDS).isGibberish) {
          missingErrors.push(`${sec.label} #${i + 1} does not look like a written response.`);
        }
      }
    }

    // Same reuse-detection as the case justifications, applied across all
    // nine learning-reflection fields (which span three different prompts).
    if (isDegenerateResponseSet(allLearningResponses)) {
      missingErrors.push("The same text appears in multiple learning-reflection fields — please write a distinct response for each one.");
    }

    if (missingErrors.length > 0) {
      return NextResponse.json(
        {
          error: "Please complete all required fields before submitting.",
          details: missingErrors,
        },
        { status: 422 }
      );
    }

    // Timing calculation for scoring
    const p1 = answers.phase1 || {};
    const p2 = answers.phase2 || {};

    const p1Complete = !!p1.completed;
    const p2Complete = !!p2.completed;

    let p1Secs = 0;
    if (p1Complete && p1.startedAt && p1.endedAt) {
      const diff = Math.round(
        (new Date(p1.endedAt).getTime() - new Date(p1.startedAt).getTime()) / 1000
      );
      p1Secs = Math.max(0, diff);
    }

    let p2Secs = 0;
    if (p2Complete && p2.startedAt && p2.endedAt) {
      const diff = Math.round(
        (new Date(p2.endedAt).getTime() - new Date(p2.startedAt).getTime()) / 1000
      );
      p2Secs = Math.max(0, diff);
    }

    const scoringResult = computeCoachingResult({
      p1Secs,
      p1Complete,
      p2Secs,
      p2Complete,
    });

    // Build case summary with labels
    const caseSummary: Record<
      string,
      {
        choice: CaseChoice;
        label: string;
        justification: string;
      }
    > = {};

    for (let i = 1; i <= 5; i++) {
      const entry = cases[String(i)] || cases[i];
      const choice = entry.choice as CaseChoice;
      caseSummary[String(i)] = {
        choice,
        label: CHOICE_LABELS[choice] || choice,
        justification: String(entry.justification || "").slice(0, TEXT_MAX_LENGTH).trim(),
      };
    }

    const scores = {
      p1Secs: scoringResult.p1Secs,
      p2Secs: scoringResult.p2Secs,
      p1Complete: scoringResult.p1Complete,
      p2Complete: scoringResult.p2Complete,
      diffSecs: scoringResult.diffSecs,
      fasterPhase: scoringResult.fasterPhase,
      p1Formatted: scoringResult.p1Formatted,
      p2Formatted: scoringResult.p2Formatted,
      resultSentence: scoringResult.resultSentence,
      p1Found: p1.found ?? (p1Complete ? 60 : 0),
      p2Found: p2.found ?? (p2Complete ? 60 : 0),
      cases: caseSummary,
    };

    const nowIso = new Date().toISOString();
    const dominant_styles = [scoringResult.fasterPhase];

    const { error: updateError } = await adminClient
      .from("assessment_coaching")
      .update({
        status: "completed",
        completed_at: nowIso,
        answers,
        scores,
        dominant_styles,
        updated_at: nowIso,
      })
      .eq("id", id)
      .eq("user_id", user.id);

    if (updateError) {
      console.error("Failed to complete exercise:", updateError);
      return NextResponse.json(
        { error: "Failed to submit exercise" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      scores,
      dominant_styles,
    });
  } catch (err: unknown) {
    console.error("Coaching submit error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
