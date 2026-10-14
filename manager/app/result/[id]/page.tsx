import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { STYLE_DESCRIPTIONS } from "@/lib/manager/styles";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import { ResultGauges } from "./ResultGauges";
import { ReflectionsSection } from "./ReflectionsSection";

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

  // Fetch profile and attempt in parallel with only required columns
  const [profileRes, assessmentRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("assessment_manager")
      .select("id, user_id, status, scores, dominant_styles, answers, reflections")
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

  const scores = assessment.scores;
  const dominantStyles: string[] = assessment.dominant_styles || [];
  const stylesData = scores?.styles || [];
  const grid: number[][] = scores?.grid || [];
  const onesPerRow: number[] = scores?.onesPerRow || [];
  const twosPerColumn: number[] = scores?.twosPerColumn || [];
  const total1s: number = scores?.total1s || 0;
  const total2s: number = scores?.total2s || 0;

  // Dominant title
  let dominantTitle = "";
  if (dominantStyles.length === 0) {
    dominantTitle = "Unspecified";
  } else if (dominantStyles.length === 1) {
    dominantTitle = dominantStyles[0];
  } else if (dominantStyles.length === 2) {
    dominantTitle = `${dominantStyles[0]} and ${dominantStyles[1]}, tied`;
  } else {
    dominantTitle = `${dominantStyles.slice(0, -1).join(", ")} and ${
      dominantStyles[dominantStyles.length - 1]
    }, tied`;
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "var(--surface)" }}>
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

      {/* Dark Results Stage (CII Navy & Blue) */}
      <section
        style={{
          background: "linear-gradient(180deg, #061228 0%, #0D2B52 100%)",
          color: "#fff",
          padding: "48px 24px 60px",
          borderBottom: "1px solid rgba(26,111,196,0.3)",
        }}
      >
        <div style={{ maxWidth: 1080, margin: "0 auto", width: "100%" }}>
          {/* Dominant Hero Header */}
          <div style={{ textAlign: "center", marginBottom: 36 }}>
            <div
              className="mono"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "var(--b300)",
                letterSpacing: ".16em",
                textTransform: "uppercase",
                marginBottom: 8,
              }}
            >
              Your dominant style
            </div>

            <h1
              className="serif"
              style={{
                fontSize: "clamp(30px, 4vw, 44px)",
                fontWeight: 700,
                color: "#ffffff",
                lineHeight: 1.15,
                marginBottom: 16,
              }}
            >
              {dominantTitle}
            </h1>

            {/* Actions immediately available after scoring */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: 12,
                flexWrap: "wrap",
                marginBottom: 28,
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
                className="btn btn-secondary"
                style={{ padding: "12px 28px", fontSize: "14px", fontWeight: 700 }}
                loadingText="Preparing PDF…"
              >
                Download PDF
              </NavButton>
            </div>

            {/* Dominant style description block */}
            <div
              style={{
                maxWidth: 780,
                margin: "0 auto",
                display: "flex",
                flexDirection: "column",
                gap: 12,
                textAlign: "left",
                background: "rgba(255, 255, 255, 0.06)",
                border: "1px solid rgba(147, 197, 253, 0.2)",
                borderRadius: 12,
                padding: "20px 24px",
              }}
            >
              {dominantStyles.map((styleName) => (
                <div key={styleName} style={{ fontSize: "13.5px", lineHeight: 1.65, color: "rgba(255, 255, 255, 0.9)" }}>
                  <strong style={{ color: "var(--b300)", textTransform: "uppercase", letterSpacing: ".04em" }}>
                    {styleName}:
                  </strong>{" "}
                  <span>{STYLE_DESCRIPTIONS[styleName] || ""}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 8-Gauge Instrument Card */}
          <div
            style={{
              background: "rgba(10, 22, 40, 0.7)",
              border: "1.5px solid rgba(59, 130, 246, 0.25)",
              borderRadius: 16,
              padding: "28px 28px",
              boxShadow: "0 12px 36px rgba(0,0,0,0.3)",
              backdropFilter: "blur(16px)",
              marginBottom: 36,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
                marginBottom: 20,
                borderBottom: "1px solid rgba(255,255,255,0.1)",
                paddingBottom: 14,
              }}
            >
              <div>
                <h2 style={{ fontSize: "17px", fontWeight: 700, color: "#fff" }}>
                  Your management style profile
                </h2>
                <div style={{ fontSize: "12px", color: "var(--b300)", marginTop: 2 }}>
                  Shared scale (-4 to +11) with zero baseline
                </div>
              </div>
            </div>

            <ResultGauges stylesData={stylesData} />
          </div>

          {/* Response Matrix Card */}
          <div
            style={{
              background: "rgba(10, 22, 40, 0.7)",
              border: "1.5px solid rgba(59, 130, 246, 0.25)",
              borderRadius: 16,
              padding: "28px 28px",
              boxShadow: "0 12px 36px rgba(0,0,0,0.3)",
              backdropFilter: "blur(16px)",
            }}
          >
            <div style={{ marginBottom: 20 }}>
              <h2 style={{ fontSize: "17px", fontWeight: 700, color: "#fff" }}>
                Response sheet
              </h2>
              <p style={{ fontSize: "12.5px", color: "var(--b300)", marginTop: 2 }}>
                8 × 8 Matrix of your selections (Statement 1 or Statement 2) with row and column tallies
              </p>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "center" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.15)" }}>
                    <th className="mono" style={{ padding: "8px", fontSize: "11px", color: "var(--b300)" }}>Row</th>
                    {Array.from({ length: 8 }, (_, c) => (
                      <th key={c} className="mono" style={{ padding: "8px", fontSize: "11px", color: "var(--b300)" }}>
                        Col {c + 1}
                      </th>
                    ))}
                    <th className="mono" style={{ padding: "8px", fontSize: "11px", color: "var(--b300)" }}>1&apos;s</th>
                  </tr>
                </thead>
                <tbody>
                  {grid.map((rowAnswers, rIdx) => (
                    <tr key={rIdx} style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                      <td className="mono" style={{ padding: "8px", fontSize: "11px", color: "var(--b300)", fontWeight: 600 }}>
                        R{rIdx + 1}
                      </td>
                      {rowAnswers.map((ans, cIdx) => {
                        const itemNum = rIdx * 8 + cIdx + 1;
                        return (
                          <td
                            key={cIdx}
                            className="mono"
                            style={{
                              padding: "6px",
                              fontSize: "12px",
                              fontWeight: 700,
                              color: ans === 1 ? "#fff" : "rgba(255,255,255,0.6)",
                            }}
                          >
                            <span
                              style={{
                                display: "inline-flex",
                                flexDirection: "column",
                                alignItems: "center",
                                justifyContent: "center",
                                width: 28,
                                height: 28,
                                borderRadius: 5,
                                background: ans === 1 ? "var(--b500)" : "rgba(255,255,255,0.08)",
                                border: ans === 1 ? "1px solid var(--b400)" : "1px solid rgba(255,255,255,0.1)",
                              }}
                              title={`Item ${itemNum}: chose statement ${ans}`}
                            >
                              {ans}
                            </span>
                          </td>
                        );
                      })}
                      <td className="mono" style={{ padding: "8px", fontSize: "12px", color: "var(--b300)", fontWeight: 700 }}>
                        {onesPerRow[rIdx]}
                      </td>
                    </tr>
                  ))}

                  {/* 2's tally row */}
                  <tr style={{ borderTop: "1.5px solid rgba(255,255,255,0.2)" }}>
                    <td className="mono" style={{ padding: "8px", fontSize: "11px", color: "var(--b300)", fontWeight: 700 }}>
                      2&apos;s
                    </td>
                    {twosPerColumn.map((twosCount, cIdx) => (
                      <td key={cIdx} className="mono" style={{ padding: "8px", fontSize: "12px", color: "var(--b300)", fontWeight: 700 }}>
                        {twosCount}
                      </td>
                    ))}
                    {/* Bottom-right cell of 2's row is BLANK (bug fixed!) */}
                    <td style={{ padding: "8px" }} />
                  </tr>
                </tbody>
              </table>

              {/* Matrix Summary below grid */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginTop: 18,
                  padding: "12px 18px",
                  background: "rgba(255,255,255,0.06)",
                  borderRadius: 8,
                  border: "1px solid rgba(255,255,255,0.1)",
                  fontSize: "13px",
                }}
              >
                <span className="mono">Total 1&apos;s: <strong style={{ color: "#fff" }}>{total1s}</strong></span>
                <span className="mono">Total 2&apos;s: <strong style={{ color: "#fff" }}>{total2s}</strong></span>
                <span className="mono">Total Items: <strong style={{ color: "#fff" }}>64</strong></span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Light Stage: Optional Reflections Panel */}
      <section style={{ padding: "48px 24px 80px" }}>
        <div style={{ maxWidth: 860, margin: "0 auto", width: "100%" }}>
          <ReflectionsSection
            id={assessment.id}
            initialReflections={assessment.reflections}
          />
        </div>
      </section>
    </div>
  );
}
