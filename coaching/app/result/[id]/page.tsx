import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import { PaceChartSvg } from "@/components/coaching/PaceChartSvg";
import { CASES } from "@/lib/coaching/content";
import { CoachingScoreResult } from "@/lib/coaching/scoring";
import { CaseChoicesList } from "./CaseChoicesList";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ResultPage({ params }: PageProps) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  // Fetch profile and assessment
  const [profileRes, assessmentRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("assessment_coaching")
      .select("id, user_id, status, scores, dominant_styles, answers")
      .eq("id", id)
      .eq("user_id", user.id)
      .single(),
  ]);

  const profile = profileRes.data;
  if (!profile) {
    redirect("/onboarding");
  }

  const { data: assessment, error } = assessmentRes;
  if (error || !assessment) {
    notFound();
  }

  if (assessment.status !== "completed") {
    redirect("/dashboard");
  }

  const scoreData = (assessment.scores || {}) as CoachingScoreResult;
  const p1Time = scoreData.p1Formatted || "Time out";
  const p2Time = scoreData.p2Formatted || "Time out";
  const p1Found = scoreData.p1Found ?? (scoreData.p1Complete ? 60 : 0);
  const p2Found = scoreData.p2Found ?? (scoreData.p2Complete ? 60 : 0);
  const resultSentence = scoreData.resultSentence || "";

  // Pace data from answers
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawAnswers = (assessment.answers || {}) as Record<string, any>;
  const p1FoundTimes = (rawAnswers.phase1?.foundTimes as number[] | undefined) || null;
  const p2FoundTimes = (rawAnswers.phase2?.foundTimes as number[] | undefined) || null;

  // Prepare case items list
  const savedCases = scoreData.cases || {};
  const caseItems = CASES.map((c) => {
    const entry = savedCases[String(c.id)] || savedCases[c.id] || {};
    return {
      id: c.id,
      name: c.name,
      choice: entry.choice || "c",
      label: entry.label || (entry.choice === "c" ? "Coaching" : entry.choice === "s" ? "Counseling" : "Both"),
      justification: entry.justification || "",
    };
  });

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        background: "var(--surface, #f8fafc)",
      }}
    >
      {/* Top Header */}
      <Header
        user={{ name: profile.full_name, email: user.email }}
        extraRight={
          <NavButton
            href="/dashboard"
            className="btn btn-ghost"
            style={{
              padding: "6px 14px",
              fontSize: "11.5px",
              color: "#fff",
              borderColor: "rgba(255,255,255,0.25)",
            }}
            loadingText="Loading…"
          >
            ← Dashboard
          </NavButton>
        }
      />

      {/* Dark Results Stage (Infopace Navy & Blue) */}
      <section
        style={{
          background: "linear-gradient(180deg, #061228 0%, #0D2B52 100%)",
          color: "#fff",
          padding: "54px 24px 64px",
          borderBottom: "1px solid rgba(26,111,196,0.3)",
        }}
      >
        <div style={{ maxWidth: 880, margin: "0 auto", width: "100%" }}>
          <div style={{ textAlign: "center", marginBottom: 36 }}>
            <div
              className="mono"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "var(--b300, #93c5fd)",
                letterSpacing: ".16em",
                textTransform: "uppercase",
                marginBottom: 10,
              }}
            >
              Coaching: Telling vs Coaching
            </div>

            <h1
              className="serif"
              style={{
                fontSize: "clamp(30px, 4.5vw, 44px)",
                fontWeight: 700,
                color: "#ffffff",
                lineHeight: 1.2,
                marginBottom: 28,
              }}
            >
              Exercise Summary
            </h1>

            {/* Two Large Time Cards */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "20px",
                marginBottom: "28px",
              }}
            >
              {/* Phase 1 Card */}
              <div
                style={{
                  background: "rgba(255, 255, 255, 0.08)",
                  border: "1.5px solid rgba(255, 255, 255, 0.16)",
                  borderRadius: "16px",
                  padding: "26px 24px",
                  textAlign: "center",
                }}
              >
                <div
                  className="mono"
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "rgba(255, 255, 255, 0.7)",
                    letterSpacing: ".12em",
                    textTransform: "uppercase",
                    marginBottom: "8px",
                  }}
                >
                  Phase 1 — Telling
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: "44px",
                    fontWeight: 700,
                    color: p1Time === "Time out" ? "#f87171" : "#ffffff",
                    marginBottom: "8px",
                  }}
                >
                  {p1Time}
                </div>
                <div
                  style={{
                    fontSize: "13px",
                    color: "rgba(255, 255, 255, 0.75)",
                  }}
                >
                  {p1Found} / 60 found
                </div>
              </div>

              {/* Phase 2 Card */}
              <div
                style={{
                  background: "rgba(255, 255, 255, 0.08)",
                  border: "1.5px solid rgba(255, 255, 255, 0.16)",
                  borderRadius: "16px",
                  padding: "26px 24px",
                  textAlign: "center",
                }}
              >
                <div
                  className="mono"
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "rgba(255, 255, 255, 0.7)",
                    letterSpacing: ".12em",
                    textTransform: "uppercase",
                    marginBottom: "8px",
                  }}
                >
                  Phase 2 — Coaching
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: "44px",
                    fontWeight: 700,
                    color: p2Time === "Time out" ? "#f87171" : "#4ade80",
                    marginBottom: "8px",
                  }}
                >
                  {p2Time}
                </div>
                <div
                  style={{
                    fontSize: "13px",
                    color: "rgba(255, 255, 255, 0.75)",
                  }}
                >
                  {p2Found} / 60 found
                </div>
              </div>
            </div>

            {/* Your pace chart (when pace data is available) */}
            {((p1FoundTimes && p1FoundTimes.length > 0) ||
              (p2FoundTimes && p2FoundTimes.length > 0)) && (
              <div
                style={{
                  background: "#ffffff",
                  borderRadius: "16px",
                  padding: "24px 28px 20px",
                  marginBottom: "28px",
                  boxShadow: "0 10px 30px rgba(0, 0, 0, 0.25)",
                  textAlign: "left",
                }}
              >
                <PaceChartSvg
                  p1FoundTimes={p1FoundTimes}
                  p2FoundTimes={p2FoundTimes}
                  p1Secs={scoreData.p1Secs}
                  p2Secs={scoreData.p2Secs}
                  p1Complete={scoreData.p1Complete}
                  p2Complete={scoreData.p2Complete}
                  p1Formatted={p1Time}
                  p2Formatted={p2Time}
                  width={820}
                  height={240}
                  theme="card"
                />
              </div>
            )}

            {/* Result Sentence */}
            <div
              style={{
                maxWidth: 720,
                margin: "0 auto 32px",
                background: "rgba(255, 255, 255, 0.07)",
                border: "1px solid rgba(255, 255, 255, 0.15)",
                borderRadius: "14px",
                padding: "20px 24px",
                textAlign: "center",
              }}
            >
              <p
                style={{
                  fontSize: "16px",
                  color: "#ffffff",
                  lineHeight: 1.6,
                  margin: 0,
                  fontWeight: 500,
                }}
              >
                {resultSentence}
              </p>
            </div>

            {/* Action CTAs */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: 14,
                flexWrap: "wrap",
              }}
            >
              <NavButton
                href={`/report/${assessment.id}`}
                className="btn btn-primary"
                style={{
                  padding: "12px 28px",
                  fontSize: "14px",
                  fontWeight: 700,
                  boxShadow: "0 8px 24px rgba(37,99,235,0.4)",
                }}
                loadingText="Opening report…"
              >
                View report →
              </NavButton>

              <NavButton
                href={`/report/${assessment.id}?autoDownload=true`}
                className="btn btn-secondary"
                style={{
                  padding: "12px 24px",
                  fontSize: "14px",
                  fontWeight: 600,
                  background: "rgba(255,255,255,0.12)",
                  color: "#fff",
                  borderColor: "rgba(255,255,255,0.25)",
                }}
                loadingText="Preparing download…"
              >
                Download PDF
              </NavButton>
            </div>
          </div>
        </div>
      </section>

      {/* Case Study Choices Section */}
      <section style={{ maxWidth: 880, width: "100%", margin: "40px auto", padding: "0 24px 60px" }}>
        <div style={{ marginBottom: "20px" }}>
          <h2 style={{ fontSize: "20px", fontWeight: 700, color: "var(--b900, #0a1628)", margin: "0 0 6px 0" }}>
            Your case study choices
          </h2>
          <p style={{ fontSize: "13.5px", color: "#64748b", margin: 0 }}>
            Five workplace situations evaluated for coaching, counseling or both.
          </p>
        </div>

        <CaseChoicesList cases={caseItems} />
      </section>
    </div>
  );
}
