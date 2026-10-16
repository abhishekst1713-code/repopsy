import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/Header";
import { CanvasBackground } from "@/components/ui/CanvasBackground";
import { TermsForm } from "./TermsForm";
import { getEffectiveStatus } from "@/lib/attemptStatus";

export default async function TermsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    redirect("/onboarding");
  }

  // If user already has an active open attempt, redirect to it
  const { data: openAttempts } = await supabase
    .from("assessment_style")
    .select("id, status, started_at")
    .eq("user_id", user.id)
    .in("status", ["not_started", "in_progress"])
    .order("created_at", { ascending: false });

  if (openAttempts && openAttempts.length > 0) {
    const existing = openAttempts.find((a) => {
      const eff = getEffectiveStatus(a);
      return eff === "not_started" || eff === "in_progress";
    });

    if (existing) {
      redirect(`/test/${existing.id}?existing=true`);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        position: "relative",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <CanvasBackground active={true} />
      <Header user={{ name: profile.full_name, email: user.email }} />

      <main
        style={{
          maxWidth: "620px",
          width: "100%",
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          gap: "16px",
          margin: "auto",
        }}
      >
        {/* Back Link */}
        <div>
          <Link
            href="/dashboard"
            className="btn btn-secondary"
            style={{
              padding: "7px 14px",
              fontSize: "12px",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            ← Back to dashboard
          </Link>
        </div>

        {/* Clean Terms Card */}
        <div
          className="ob-glass"
          style={{
            padding: "32px 34px",
            borderRadius: 16,
            background: "rgba(255, 255, 255, 0.94)",
          }}
        >
          <div
            className="mono"
            style={{
              fontSize: "11px",
              fontWeight: 700,
              color: "var(--b500)",
              letterSpacing: ".12em",
              textTransform: "uppercase",
              marginBottom: 6,
            }}
          >
            EXERCISE AGREEMENT
          </div>

          <h1
            className="serif"
            style={{
              fontSize: "26px",
              fontWeight: 700,
              color: "var(--b900)",
              marginBottom: 8,
            }}
          >
            Terms &amp; conditions
          </h1>

          <p
            style={{
              fontSize: "13px",
              color: "#6080a0",
              lineHeight: 1.6,
              marginBottom: 20,
            }}
          >
            Leadership Style &amp; Adaptability is a psychometric tool about how you lead people at different stages of a task. You rate how often you use 24 behaviours across eight workplace situations, and your ratings are added up into four leadership styles, S1 to S4. You then record your learning points. There is no time limit.
          </p>

          <div
            style={{
              background: "var(--b50)",
              border: "1px solid var(--b200)",
              borderRadius: 12,
              padding: "16px 18px",
              marginBottom: 24,
            }}
          >
            <div
              className="mono"
              style={{
                fontSize: "10.5px",
                fontWeight: 700,
                color: "var(--b600)",
                textTransform: "uppercase",
                letterSpacing: ".06em",
                marginBottom: 10,
              }}
            >
              Key agreements:
            </div>
            <ul
              style={{
                margin: 0,
                paddingLeft: "18px",
                fontSize: "12.5px",
                color: "#334155",
                lineHeight: 1.7,
              }}
            >
              <li>Responses and scores are stored securely to generate your profile and report.</li>
              <li>Results reflect your natural leadership style at the time of the exercise and are intended for self-development purposes.</li>
              <li>There is no time limit; attempts remain valid for 24 hours once started.</li>
              <li>
                Full details in our{" "}
                <Link
                  href="/privacy"
                  target="_blank"
                  style={{ color: "var(--b500)", fontWeight: 600, textDecoration: "underline" }}
                >
                  Privacy Policy
                </Link>
                .
              </li>
            </ul>
          </div>

          <TermsForm />
        </div>
      </main>
    </div>
  );
}
