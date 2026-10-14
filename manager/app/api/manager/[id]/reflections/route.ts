import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const { reflections } = body;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminClient = createAdminClient();
    const { data: assessment, error: fetchError } = await adminClient
      .from("assessment_manager")
      .select("id, user_id, status")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !assessment) {
      return NextResponse.json(
        { error: "Assessment not found" },
        { status: 404 }
      );
    }

    let cleanPayload: {
      learning: string[];
      keep: string[];
      stop: string[];
    } | null = null;

    if (reflections && typeof reflections === "object") {
      const { learning, keep, stop } = reflections;
      const cleanLearning = Array.isArray(learning)
        ? (learning as unknown[]).map((s) => String(s || "").trim()).filter(Boolean)
        : [];
      const cleanKeep = Array.isArray(keep)
        ? (keep as unknown[]).map((s) => String(s || "").trim()).filter(Boolean)
        : [];
      const cleanStop = Array.isArray(stop)
        ? (stop as unknown[]).map((s) => String(s || "").trim()).filter(Boolean)
        : [];

      // If at least one field has text, save the reflections
      if (cleanLearning.length > 0 || cleanKeep.length > 0 || cleanStop.length > 0) {
        cleanPayload = {
          learning: cleanLearning,
          keep: cleanKeep,
          stop: cleanStop,
        };
      }
    }

    const { error: updateError } = await adminClient
      .from("assessment_manager")
      .update({
        reflections: cleanPayload,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (updateError) {
      return NextResponse.json(
        { error: updateError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, reflections: cleanPayload });
  } catch (err: unknown) {
    console.error("Reflections save error:", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
