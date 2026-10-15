import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import type { ConflictScores } from "@/lib/conflict/scoring";
import { CONFLICT_ORDER, CONFLICT_MAPPING } from "@/lib/conflict/scoreKey";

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
      .from("assessment_conflict")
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

  const scoreData = (assessment.scores || {}) as ConflictScores;
  const totals = scoreData.totals || {
    Competing: 0,
    Collaborating: 0,
    Avoiding: 0,
    Accommodating: 0,
    Compromising: 0,
  };
  const rows = scoreData.rows || [[], [], []];
  const primaryStyles = scoreData.primaryStyles || [];
  const primaryText = scoreData.primaryText || "";

  // Split primaryText for styled rendering if matching expected format
  const isSingle = primaryStyles.length === 1;
  const singleName = isSingle ? primaryStyles[0] : null;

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
        <div style={{ maxWidth: 980, margin: "0 auto", width: "100%" }}>
          <div style={{ textAlign: "center", marginBottom: 36 }}>
            <div
              className="mono"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "var(--b300, #93c5fd)",
                letterSpacing: ".16em",
                textTransform: "uppercase",
                marginBottom: 14,
              }}
            >
              Conflict-Handling Intention Profile
            </div>

            {isSingle ? (
              <div>
                <div
                  style={{
                    fontSize: "16px",
                    color: "rgba(255, 255, 255, 0.75)",
                    marginBottom: "8px",
                    textTransform: "uppercase",
                    letterSpacing: ".08em",
                    fontWeight: 600,
                  }}
                >
                  Primary Conflict-Handling Intention
                </div>
                <h1
                  className="serif"
                  style={{
                    fontSize: "clamp(36px, 6vw, 54px)",
                    fontWeight: 700,
                    color: "#ffffff",
                    lineHeight: 1.15,
                    margin: "0 0 16px 0",
                  }}
                >
                  {singleName}
                </h1>
              </div>
            ) : (
              <div>
                <div
                  style={{
                    fontSize: "16px",
                    color: "rgba(255, 255, 255, 0.75)",
                    marginBottom: "8px",
                    textTransform: "uppercase",
                    letterSpacing: ".08em",
                    fontWeight: 600,
                  }}
                >
                  Balanced Conflict-Handling Style
                </div>
                <h1
                  className="serif"
                  style={{
                    fontSize: "clamp(30px, 4.5vw, 44px)",
                    fontWeight: 700,
                    color: "#ffffff",
                    lineHeight: 1.25,
                    margin: "0 0 16px 0",
                  }}
                >
                  {primaryStyles.join(" & ")}
                </h1>
              </div>
            )}

            {/* Sub-badge showing full primaryText */}
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "rgba(147, 197, 253, 0.15)",
                border: "1px solid rgba(147, 197, 253, 0.3)",
                padding: "8px 24px",
                borderRadius: 24,
                marginBottom: 28,
              }}
            >
              <span
                className="mono"
                style={{
                  fontSize: "13.5px",
                  fontWeight: 600,
                  color: "var(--b300, #93c5fd)",
                }}
              >
                {primaryText}
              </span>
            </div>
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
              loadingText="Downloading PDF…"
            >
              Download PDF ⬇
            </NavButton>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <main
        style={{
          maxWidth: 980,
          margin: "-32px auto 60px",
          padding: "0 24px",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          gap: 32,
        }}
      >
        {/* 5 Bars (CONFLICT_ORDER, Scale 3–15, value in IBM Plex Mono, top intention highlighted) */}
        <div
          className="ob-glass"
          style={{
            background: "#ffffff",
            border: "1.5px solid #cbd5e1",
            borderRadius: 16,
            padding: "32px 36px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ marginBottom: 24 }}>
            <div
              className="mono"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "#2563eb",
                letterSpacing: ".12em",
                textTransform: "uppercase",
                marginBottom: 4,
              }}
            >
              Intention Breakdown
            </div>
            <h2
              className="serif"
              style={{
                fontSize: "24px",
                fontWeight: 700,
                color: "#0f172a",
                margin: 0,
              }}
            >
              Five Conflict-Handling Intentions
            </h2>
            <p
              style={{
                fontSize: "13px",
                color: "#64748b",
                marginTop: 6,
                marginBottom: 0,
              }}
            >
              Scores range from 3 (low frequency) to 15 (high frequency). Highest score indicates your primary approach.
            </p>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 22,
            }}
          >
            {CONFLICT_ORDER.map((intention) => {
              const total = totals[intention] || 0;
              const isTop = primaryStyles.includes(intention);
              // Scale 3 to 15: calculate relative percentage along [3, 15]
              const pctOfRange = Math.max(0, Math.min(100, ((total - 3) / 12) * 100));

              return (
                <div key={intention}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 8,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span
                        style={{
                          fontSize: "16px",
                          fontWeight: isTop ? 700 : 600,
                          color: isTop ? "#1d4ed8" : "#0f172a",
                        }}
                      >
                        {intention}
                      </span>
                      {isTop && (
                        <span
                          className="mono"
                          style={{
                            fontSize: "10px",
                            fontWeight: 700,
                            letterSpacing: ".08em",
                            textTransform: "uppercase",
                            background: "#eff6ff",
                            color: "#1d4ed8",
                            border: "1px solid #bfdbfe",
                            borderRadius: 12,
                            padding: "2px 8px",
                          }}
                        >
                          Primary
                        </span>
                      )}
                    </div>

                    <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                      <span
                        className="mono"
                        style={{
                          fontSize: "18px",
                          fontWeight: 700,
                          color: isTop ? "#1d4ed8" : "#1e293b",
                        }}
                      >
                        {total}
                      </span>
                      <span
                        className="mono"
                        style={{
                          fontSize: "12px",
                          color: "#94a3b8",
                        }}
                      >
                        / 15
                      </span>
                    </div>
                  </div>

                  {/* Progress Track */}
                  <div
                    style={{
                      height: 12,
                      background: "#f1f5f9",
                      borderRadius: 6,
                      overflow: "hidden",
                      border: "1px solid #e2e8f0",
                      position: "relative",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${Math.max(4, pctOfRange)}%`,
                        background: isTop
                          ? "linear-gradient(90deg, #1d4ed8, #2563eb)"
                          : "linear-gradient(90deg, #64748b, #94a3b8)",
                        borderRadius: 6,
                        transition: "width 0.4s ease",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Scale Axis Indicator */}
          <div
            className="mono"
            style={{
              position: "relative",
              height: "22px",
              fontSize: "11px",
              color: "#94a3b8",
              marginTop: 18,
              paddingTop: 12,
              borderTop: "1px solid #f1f5f9",
            }}
          >
            <span style={{ position: "absolute", left: "0%", textAlign: "left", whiteSpace: "nowrap" }}>
              Score 3 (Min)
            </span>
            <span style={{ position: "absolute", left: "25%", transform: "translateX(-50%)", textAlign: "center", whiteSpace: "nowrap" }}>
              6
            </span>
            <span style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", textAlign: "center", whiteSpace: "nowrap" }}>
              9 (Mid)
            </span>
            <span style={{ position: "absolute", left: "75%", transform: "translateX(-50%)", textAlign: "center", whiteSpace: "nowrap" }}>
              12
            </span>
            <span style={{ position: "absolute", left: "100%", transform: "translateX(-100%)", textAlign: "right", whiteSpace: "nowrap" }}>
              Score 15 (Max)
            </span>
          </div>
        </div>

        {/* The Original Scoring Table */}
        <div
          className="ob-glass"
          style={{
            background: "#ffffff",
            border: "1.5px solid #cbd5e1",
            borderRadius: 16,
            padding: "32px 36px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ marginBottom: 20 }}>
            <div
              className="mono"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "#2563eb",
                letterSpacing: ".12em",
                textTransform: "uppercase",
                marginBottom: 4,
              }}
            >
              Scoring Matrix
            </div>
            <h2
              className="serif"
              style={{
                fontSize: "24px",
                fontWeight: 700,
                color: "#0f172a",
                margin: 0,
              }}
            >
              Scoring Summary
            </h2>
            <p
              style={{
                fontSize: "13px",
                color: "#64748b",
                marginTop: 6,
                marginBottom: 0,
              }}
            >
              The original 3×5 rating matrix showing individual ratings for each statement and column totals.
            </p>
          </div>

          {/* Responsive Table Container */}
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "center",
                fontSize: "14px",
              }}
            >
              <thead>
                <tr>
                  {CONFLICT_ORDER.map((colName) => {
                    const isTopCol = primaryStyles.includes(colName);
                    return (
                      <th
                        key={colName}
                        style={{
                          padding: "12px 14px",
                          background: isTopCol ? "#eff6ff" : "#f8fafc",
                          border: isTopCol ? "2px solid #1d4ed8" : "1px solid #cbd5e1",
                          color: isTopCol ? "#1d4ed8" : "#0f172a",
                          fontWeight: 700,
                          fontSize: "13px",
                        }}
                      >
                        {colName}
                        {isTopCol && (
                          <div
                            className="mono"
                            style={{
                              fontSize: "9.5px",
                              fontWeight: 700,
                              textTransform: "uppercase",
                              marginTop: 2,
                              color: "#1d4ed8",
                            }}
                          >
                            ★ Primary
                          </div>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {[0, 1, 2].map((rIndex) => (
                  <tr key={rIndex}>
                    {CONFLICT_ORDER.map((colName, cIndex) => {
                      const val = rows[rIndex]?.[cIndex] ?? 0;
                      const qNum = CONFLICT_MAPPING[colName][rIndex];
                      const isTopCol = primaryStyles.includes(colName);
                      return (
                        <td
                          key={colName}
                          className="mono"
                          style={{
                            padding: "12px 14px",
                            border: isTopCol ? "2px solid #1d4ed8" : "1px solid #cbd5e1",
                            background: isTopCol ? "#f0f7ff" : "#ffffff",
                          }}
                        >
                          <span
                            style={{
                              fontSize: "11.5px",
                              color: isTopCol ? "#2563eb" : "#64748b",
                              fontWeight: 500,
                              marginRight: "6px",
                            }}
                          >
                            Q{qNum} ·
                          </span>
                          <strong
                            style={{
                              fontSize: "15px",
                              fontWeight: 700,
                              color: isTopCol ? "#1d4ed8" : "#0f172a",
                            }}
                          >
                            {val}
                          </strong>
                        </td>
                      );
                    })}
                  </tr>
                ))}
                {/* Totals Row */}
                <tr style={{ fontWeight: 700 }}>
                  {CONFLICT_ORDER.map((colName) => {
                    const total = totals[colName] ?? 0;
                    const isTopCol = primaryStyles.includes(colName);
                    return (
                      <td
                        key={colName}
                        className="mono"
                        style={{
                          padding: "14px",
                          border: isTopCol ? "2px solid #1d4ed8" : "1px solid #cbd5e1",
                          background: isTopCol ? "#1d4ed8" : "#f1f5f9",
                          color: isTopCol ? "#ffffff" : "#0f172a",
                          fontSize: "16px",
                          fontWeight: 700,
                        }}
                      >
                        <span
                          style={{
                            display: "block",
                            fontSize: "10px",
                            letterSpacing: ".06em",
                            textTransform: "uppercase",
                            color: isTopCol ? "#bfdbfe" : "#64748b",
                            marginBottom: "2px",
                          }}
                        >
                          Total
                        </span>
                        {total}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
