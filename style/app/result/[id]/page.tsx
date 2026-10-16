import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import { QUADRANT_LAYOUT, type StyleCode } from "@/lib/style/content";
import type { StyleComputationResult } from "@/lib/style/scoring";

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
      .from("assessment_style")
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

  const scoreData = (assessment.scores || {}) as Partial<StyleComputationResult>;
  const stylesMap: Record<StyleCode, number> = {
    S1: scoreData.styles?.S1 ?? 0,
    S2: scoreData.styles?.S2 ?? 0,
    S3: scoreData.styles?.S3 ?? 0,
    S4: scoreData.styles?.S4 ?? 0,
  };

  const topStyles: StyleCode[] = scoreData.top || assessment.dominant_styles || [];

  const styleNamesDisplay: Record<StyleCode, string> = {
    S1: "Style 1",
    S2: "Style 2",
    S3: "Style 3",
    S4: "Style 4",
  };

  const allStyleCodes: StyleCode[] = ["S1", "S2", "S3", "S4"];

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

      {/* Dark Results Stage */}
      <section
        style={{
          background: "linear-gradient(180deg, #061228 0%, #0D2B52 100%)",
          color: "#fff",
          padding: "54px 24px 64px",
          borderBottom: "1px solid rgba(26,111,196,0.3)",
        }}
      >
        <div style={{ maxWidth: 900, margin: "0 auto", width: "100%" }}>
          <div style={{ textAlign: "center", marginBottom: 36 }}>
            <div
              className="mono"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "#93c5fd",
                letterSpacing: ".16em",
                textTransform: "uppercase",
                marginBottom: 12,
              }}
            >
              Leadership Style Profile
            </div>

            <h1
              className="serif"
              style={{
                fontSize: "clamp(30px, 5vw, 44px)",
                fontWeight: 700,
                color: "#ffffff",
                lineHeight: 1.2,
                margin: "0 0 12px 0",
              }}
            >
              Your Style Scores
            </h1>
            <p style={{ fontSize: "14px", color: "rgba(255, 255, 255, 0.7)", maxWidth: 540, margin: "0 auto" }}>
              Scores across four leadership styles (S1 to S4) based on your natural behaviour across eight workplace situations.
            </p>
          </div>

          {/* LARGE QUADRANT (2 x 2) */}
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 40 }}>
            <div style={{ width: "100%", maxWidth: "460px" }}>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gridTemplateRows: "1fr 1fr",
                  border: "2px solid rgba(147, 197, 253, 0.4)",
                  borderRadius: "16px",
                  overflow: "hidden",
                  boxShadow: "0 12px 32px rgba(0, 0, 0, 0.35)",
                  background: "rgba(10, 22, 40, 0.7)",
                }}
              >
                {QUADRANT_LAYOUT.flat().map((code) => {
                  const score = stylesMap[code];
                  const isTop = topStyles.includes(code);

                  return (
                    <div
                      key={code}
                      style={{
                        padding: "24px 16px",
                        textAlign: "center",
                        border: "1px solid rgba(255, 255, 255, 0.08)",
                        background: isTop
                          ? "rgba(26, 111, 196, 0.28)"
                          : "rgba(10, 22, 40, 0.6)",
                        position: "relative",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 4,
                        minHeight: "130px",
                        boxShadow: isTop ? "inset 0 0 20px rgba(59, 130, 246, 0.25)" : "none",
                      }}
                    >
                      {/* Top Chip if highest */}
                      {isTop && (
                        <div
                          className="mono"
                          style={{
                            fontSize: "9px",
                            fontWeight: 700,
                            letterSpacing: ".08em",
                            textTransform: "uppercase",
                            background: "#2563eb",
                            color: "#ffffff",
                            padding: "2px 8px",
                            borderRadius: "10px",
                            marginBottom: "2px",
                          }}
                        >
                          Highest
                        </div>
                      )}

                      <div
                        style={{
                          fontSize: "13px",
                          fontWeight: 700,
                          color: isTop ? "#bfdbfe" : "#94a3b8",
                          letterSpacing: ".04em",
                        }}
                      >
                        {styleNamesDisplay[code]}
                      </div>

                      <div
                        className="mono"
                        style={{
                          fontSize: "36px",
                          fontWeight: 800,
                          color: "#ffffff",
                          lineHeight: 1,
                          margin: "2px 0",
                        }}
                      >
                        {score}
                      </div>

                      <div
                        className="mono"
                        style={{
                          fontSize: "11px",
                          color: "rgba(255, 255, 255, 0.5)",
                          fontWeight: 500,
                        }}
                      >
                        / 42
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 4 BARS S1–S4 (SCALE 6–42) */}
          <div
            style={{
              background: "rgba(10, 22, 40, 0.65)",
              border: "1.5px solid rgba(59, 130, 246, 0.25)",
              borderRadius: "16px",
              padding: "28px 24px",
              marginBottom: 36,
            }}
          >
            <div
              className="mono"
              style={{
                fontSize: "10.5px",
                fontWeight: 700,
                color: "#93c5fd",
                letterSpacing: ".1em",
                textTransform: "uppercase",
                marginBottom: 18,
              }}
            >
              Style Scores (Scale 6–42)
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {allStyleCodes.map((code) => {
                const score = stylesMap[code];
                const isTop = topStyles.includes(code);
                // Scale is 6 to 42
                const pct = Math.max(0, Math.min(100, ((score - 6) / 36) * 100));

                return (
                  <div key={code} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span
                          style={{
                            fontSize: "13.5px",
                            fontWeight: isTop ? 700 : 500,
                            color: isTop ? "#93c5fd" : "#e2e8f0",
                          }}
                        >
                          {styleNamesDisplay[code]} ({code})
                        </span>
                        {isTop && (
                          <span
                            className="mono"
                            style={{
                              fontSize: "9px",
                              fontWeight: 700,
                              background: "rgba(59, 130, 246, 0.25)",
                              color: "#93c5fd",
                              border: "1px solid rgba(147, 197, 253, 0.4)",
                              borderRadius: 4,
                              padding: "1px 6px",
                            }}
                          >
                            HIGHEST
                          </span>
                        )}
                      </div>

                      <span
                        className="mono"
                        style={{
                          fontSize: "13px",
                          fontWeight: 700,
                          color: isTop ? "#ffffff" : "#cbd5e1",
                        }}
                      >
                        {score} / 42
                      </span>
                    </div>

                    <div
                      style={{
                        height: "10px",
                        background: "rgba(255, 255, 255, 0.1)",
                        borderRadius: "5px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${pct}%`,
                          background: isTop
                            ? "linear-gradient(90deg, #3b82f6, #60a5fa)"
                            : "linear-gradient(90deg, #475569, #64748b)",
                          borderRadius: "5px",
                          boxShadow: isTop ? "0 0 10px rgba(59, 130, 246, 0.5)" : "none",
                          transition: "width 0.4s ease",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ACTION BUTTONS (View report / Download PDF) */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: 14,
              flexWrap: "wrap",
            }}
          >
            <NavButton
              href={`/report/${id}`}
              className="btn btn-primary"
              style={{ padding: "12px 28px", fontSize: "14px", fontWeight: 700 }}
              loadingText="Opening report…"
            >
              View report →
            </NavButton>

            <NavButton
              href={`/report/${id}?autoDownload=true`}
              className="btn btn-secondary-dark"
              style={{
                padding: "12px 24px",
                fontSize: "14px",
                fontWeight: 600,
              }}
              loadingText="Generating PDF…"
            >
              Download PDF ↓
            </NavButton>
          </div>
        </div>
      </section>
    </div>
  );
}
