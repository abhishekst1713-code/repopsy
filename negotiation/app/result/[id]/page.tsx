import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import { STYLE_NAMES, type NegStyle } from "@/lib/negotiation/styles";
import type { NegotiationScoreResult } from "@/lib/negotiation/scoring";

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
      .from("assessment_negotiation")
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

  const scoreData = (assessment.scores || {}) as NegotiationScoreResult;
  const scores = scoreData.scores || { B: 0, C: 0, A: 0, N: 0 };
  const topStyles: NegStyle[] = scoreData.topStyles || (assessment.dominant_styles as NegStyle[]) || ["B"];
  const sortedCodes: NegStyle[] = scoreData.sortedCodes || (["B", "C", "A", "N"] as NegStyle[]);
  const label = scoreData.label || {
    title: `Dominant style: ${STYLE_NAMES[topStyles[0]]} (${topStyles[0]})`,
    scoreText: `${scores[topStyles[0]] || 0} of 12`,
    description: "",
  };
  const summary = scoreData.summary;
  const tips = scoreData.tips;

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "var(--surface, #f8fafc)" }}>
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
        <div style={{ maxWidth: 980, margin: "0 auto", width: "100%" }}>
          {/* Header */}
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
              Your negotiation profile
            </div>

            <h1
              className="serif"
              style={{
                fontSize: "clamp(30px, 4.5vw, 44px)",
                fontWeight: 700,
                color: "#ffffff",
                lineHeight: 1.2,
                marginBottom: 16,
              }}
            >
              {label.title}
            </h1>

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "rgba(147, 197, 253, 0.15)",
                border: "1px solid rgba(147, 197, 253, 0.3)",
                padding: "6px 18px",
                borderRadius: 20,
                marginBottom: 18,
              }}
            >
              <span className="mono" style={{ fontSize: "14px", fontWeight: 700, color: "var(--b300, #93c5fd)" }}>
                {label.scoreText}
              </span>
            </div>

            <p
              style={{
                fontSize: "16px",
                color: "rgba(255,255,255,0.85)",
                maxWidth: 680,
                margin: "0 auto",
                lineHeight: 1.6,
              }}
            >
              {label.description}
            </p>
          </div>

          {/* Action CTAs */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: 16,
              flexWrap: "wrap",
            }}
          >
            <NavButton
              href={`/report/${id}`}
              className="btn btn-primary"
              style={{
                padding: "13px 28px",
                fontSize: "14px",
                fontWeight: 700,
              }}
              loadingText="Opening report…"
            >
              View report →
            </NavButton>

            <NavButton
              href={`/report/${id}?autoDownload=true`}
              className="btn btn-ghost"
              style={{
                padding: "13px 26px",
                fontSize: "14px",
                color: "#ffffff",
                borderColor: "rgba(255,255,255,0.35)",
              }}
              loadingText="Preparing PDF…"
            >
              Download PDF report
            </NavButton>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <main style={{ maxWidth: 980, margin: "0 auto", width: "100%", padding: "48px 24px 64px" }}>
        {/* 4 Bars Section */}
        <section style={{ marginBottom: 48 }}>
          <div style={{ marginBottom: 24, textAlign: "center" }}>
            <div
              className="mono"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "var(--b600, #1d4ed8)",
                letterSpacing: ".14em",
                textTransform: "uppercase",
                marginBottom: 6,
              }}
            >
              Style breakdown
            </div>
            <h2 className="serif" style={{ fontSize: "26px", fontWeight: 700, color: "var(--b900, #0f172a)" }}>
              Negotiation Styles (0–12 Scale)
            </h2>
          </div>

          <div
            className="ob-glass"
            style={{
              background: "#ffffff",
              borderRadius: 16,
              padding: "28px 24px",
              border: "1.5px solid var(--border, #e2e8f0)",
              display: "flex",
              flexDirection: "column",
              gap: 20,
            }}
          >
            {sortedCodes.map((code) => {
              const score = scores[code] || 0;
              const isTop = topStyles.includes(code);
              const percentage = Math.round((score / 12) * 100);

              return (
                <div key={code} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span
                        className="mono"
                        style={{
                          fontSize: "12px",
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 4,
                          background: isTop ? "#eff6ff" : "#f1f5f9",
                          color: isTop ? "#1d4ed8" : "#475569",
                          border: `1px solid ${isTop ? "#bfdbfe" : "#e2e8f0"}`,
                        }}
                      >
                        {code}
                      </span>
                      <span style={{ fontSize: "15px", fontWeight: isTop ? 700 : 500, color: "#0f172a" }}>
                        {STYLE_NAMES[code]}
                      </span>
                      {isTop && (
                        <span
                          className="mono"
                          style={{
                            fontSize: "10px",
                            fontWeight: 700,
                            color: "#1d4ed8",
                            background: "#dbeafe",
                            padding: "1px 6px",
                            borderRadius: 4,
                            textTransform: "uppercase",
                          }}
                        >
                          Top style
                        </span>
                      )}
                    </div>

                    <span className="mono" style={{ fontSize: "14px", fontWeight: 700, color: isTop ? "#1d4ed8" : "#334155" }}>
                      {score} / 12
                    </span>
                  </div>

                  <div
                    style={{
                      height: 12,
                      width: "100%",
                      background: "#e2e8f0",
                      borderRadius: 6,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${percentage}%`,
                        background: isTop
                          ? "linear-gradient(90deg, #2563eb, #1d4ed8)"
                          : "#94a3b8",
                        borderRadius: 6,
                        transition: "width 0.4s ease",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Feedback Section (Your feedback) */}
        <section style={{ marginBottom: 48 }}>
          <div style={{ marginBottom: 20 }}>
            <div
              className="mono"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "var(--b600, #1d4ed8)",
                letterSpacing: ".14em",
                textTransform: "uppercase",
                marginBottom: 6,
              }}
            >
              Your feedback
            </div>
            <h2 className="serif" style={{ fontSize: "26px", fontWeight: 700, color: "var(--b900, #0f172a)" }}>
              Detailed Style Insights
            </h2>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 20 }}>
            {/* Card 1: Summary of your negotiation style */}
            <div
              className="ob-glass"
              style={{
                background: "#ffffff",
                borderRadius: 16,
                padding: "28px 26px",
                border: "1.5px solid var(--border, #e2e8f0)",
              }}
            >
              <div
                className="mono"
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#1d4ed8",
                  letterSpacing: ".08em",
                  textTransform: "uppercase",
                  marginBottom: 12,
                }}
              >
                SUMMARY OF YOUR NEGOTIATION STYLE
              </div>

              {summary ? (
                <div style={{ fontSize: "15px", color: "#334155", lineHeight: 1.7 }}>
                  <p style={{ margin: "0 0 12px" }}>
                    You are primarily:{" "}
                    <strong style={{ color: "#0f172a" }}>
                      {summary.primaryCode} — {summary.primaryAdjective} negotiator
                    </strong>
                    {summary.secondaryLine && (
                      <>
                        {" "}
                        with a strong{" "}
                        <strong style={{ color: "#0f172a" }}>
                          {summary.secondaryCode} — {summary.secondaryAdjective} tendency
                        </strong>
                        .
                      </>
                    )}
                  </p>
                  <p style={{ margin: "0 0 12px" }}>{summary.meaningLine}</p>
                  {summary.lowSentence && (
                    <p style={{ margin: 0, color: "#64748b" }}>{summary.lowSentence}</p>
                  )}
                </div>
              ) : (
                <p style={{ fontSize: "14px", color: "#64748b" }}>{label.description}</p>
              )}
            </div>

            {/* Card 2: Practical tips to use your style better */}
            <div
              className="ob-glass"
              style={{
                background: "#ffffff",
                borderRadius: 16,
                padding: "28px 26px",
                border: "1.5px solid var(--border, #e2e8f0)",
              }}
            >
              <div
                className="mono"
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#1d4ed8",
                  letterSpacing: ".08em",
                  textTransform: "uppercase",
                  marginBottom: 12,
                }}
              >
                PRACTICAL TIPS TO USE YOUR STYLE BETTER
              </div>

              <p style={{ fontSize: "14px", color: "#64748b", margin: "0 0 14px" }}>
                Based on your primary style, try these in your next negotiation:
              </p>

              {tips && tips.items?.length > 0 && (
                <ul
                  style={{
                    margin: "0 0 16px",
                    paddingLeft: 22,
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  {tips.items.map((tip, idx) => (
                    <li key={idx} style={{ fontSize: "14.5px", color: "#334155", lineHeight: 1.55 }}>
                      {tip}
                    </li>
                  ))}
                </ul>
              )}

              {tips?.bonusLine && (
                <div
                  style={{
                    background: "#eff6ff",
                    border: "1px solid #bfdbfe",
                    borderRadius: 10,
                    padding: "12px 16px",
                    fontSize: "14px",
                    color: "#1e40af",
                    lineHeight: 1.5,
                  }}
                >
                  <strong>Bonus:</strong> {tips.bonusLine}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
