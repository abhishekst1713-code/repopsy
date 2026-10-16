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
      return NextResponse.json(
        { error: "Exercise already completed" },
        { status: 400 }
      );
    }

    if (assessment.status === "expired") {
      return NextResponse.json({ expired: true }, { status: 403 });
    }

    // Enforce 24-hour expiration window on the server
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

    // Merge answers:
    // answers format: { ratings: { "1": [r1, r2, r3], ... }, learning: { learn: [...], keep: [...], stop: [...] } }
    const existing =
      assessment.answers && typeof assessment.answers === "object"
        ? (assessment.answers as {
            ratings?: Record<string, (number | null)[]>;
            learning?: { learn?: string[]; keep?: string[]; stop?: string[] };
          })
        : {};

    const existingRatings = existing.ratings || {};
    const existingLearning = existing.learning || {
      learn: ["", "", ""],
      keep: ["", "", ""],
      stop: ["", "", ""],
    };

    const incomingRatings = answers.ratings || {};
    const incomingLearning = answers.learning || {};

    const mergedRatings: Record<string, (number | null)[]> = { ...existingRatings };
    for (let s = 1; s <= 8; s++) {
      const sKey = String(s);
      const incomingList = incomingRatings[sKey] ?? incomingRatings[s];
      if (Array.isArray(incomingList)) {
        const curList = mergedRatings[sKey] ? [...mergedRatings[sKey]] : [null, null, null];
        for (let i = 0; i < 3; i++) {
          const val = incomingList[i];
          if (val === null || val === undefined) {
            // Keep existing if not provided or set null
            if (incomingList.length > i && val === null) curList[i] = null;
          } else {
            const num = Number(val);
            if (Number.isInteger(num) && num >= 1 && num <= 7) {
              curList[i] = num;
            }
          }
        }
        mergedRatings[sKey] = curList;
      }
    }

    const mergedLearning = {
      learn: [
        incomingLearning.learn?.[0] ?? existingLearning.learn?.[0] ?? "",
        incomingLearning.learn?.[1] ?? existingLearning.learn?.[1] ?? "",
        incomingLearning.learn?.[2] ?? existingLearning.learn?.[2] ?? "",
      ],
      keep: [
        incomingLearning.keep?.[0] ?? existingLearning.keep?.[0] ?? "",
        incomingLearning.keep?.[1] ?? existingLearning.keep?.[1] ?? "",
        incomingLearning.keep?.[2] ?? existingLearning.keep?.[2] ?? "",
      ],
      stop: [
        incomingLearning.stop?.[0] ?? existingLearning.stop?.[0] ?? "",
        incomingLearning.stop?.[1] ?? existingLearning.stop?.[1] ?? "",
        incomingLearning.stop?.[2] ?? existingLearning.stop?.[2] ?? "",
      ],
    };

    const updatedAnswers = {
      ratings: mergedRatings,
      learning: mergedLearning,
    };

    const { error: updateError } = await adminClient
      .from("assessment_style")
      .update({
        answers: updatedAnswers,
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
