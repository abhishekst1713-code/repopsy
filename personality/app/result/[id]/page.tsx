import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import type { PersonalityScoreResult } from "@/lib/personality/scoring";
import type { Cat } from "@/lib/personality/scoringConfig";

interface PageProps {
  params: Promise<{ id: string }>;
}

const TRAIT_CONFIG: Record<
  Cat,
  { name: string; maxScore: number; color: string; bgSoft: string }
> = {
  A: {
    name: "Dominant",
    maxScore: 30,
    color: "#2563eb",
    bgSoft: "#eff6ff",
  },
  B: {
    name: "Reserved",
    maxScore: 23,
    color: "#0d9488",
    bgSoft: "#f0fdfa",
  },
  C: {
    name: "Social",
    maxScore: 20,
    color: "#d97706",
    bgSoft: "#fffbeb",
  },
};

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
      .from("assessment_personality")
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

  const scoreData = (assessment.scores || {}) as PersonalityScoreResult;
  const totals = scoreData.totals || { A: 0, B: 0, C: 0 };
  const percentages = scoreData.percentages || { A: 0, B: 0, C: 0 };
  const interpretation = scoreData.interpretation || {
    text: "",
    diff: 0,
    dynamicExplanation: "",
    topName: "Dominant",
    topVal: 0,
  };
  const solutions = scoreData.solutions || [];

  const topTraitName = scoreData.topName || interpretation.topName || "Dominant";
  const roundedTopPct = Math.round(percentages[scoreData.topCat || "A"] || 0);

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
              Your personality profile
            </div>

            <h1
              className="serif"
              style={{
                fontSize: "clamp(34px, 5vw, 48px)",
                fontWeight: 700,
                color: "#ffffff",
                lineHeight: 1.2,
                marginBottom: 16,
              }}
            >
              Dominant trait: {topTraitName}
            </h1>

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "rgba(147, 197, 253, 0.15)",
                border: "1px solid rgba(147, 197, 253, 0.3)",
                padding: "6px 20px",
                borderRadius: 20,
                marginBottom: 20,
              }}
            >
              <span
                className="mono"
                style={{
                  fontSize: "15px",
                  fontWeight: 700,
                  color: "var(--b300, #93c5fd)",
                }}
              >
                {roundedTopPct}% score
              </span>
            </div>

            {/* Big interpretation sentence and dynamic explanation */}
            <div
              style={{
                maxWidth: 760,
                margin: "0 auto",
                background: "rgba(255, 255, 255, 0.06)",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                borderRadius: 16,
                padding: "24px 28px",
                textAlign: "left",
              }}
            >
              <p
                style={{
                  fontSize: "17px",
                  color: "#ffffff",
                  lineHeight: 1.6,
                  marginBottom: 14,
                  fontWeight: 500,
                }}
              >
                {interpretation.text}
              </p>
              <p
                style={{
                  fontSize: "14px",
                  color: "rgba(255, 255, 255, 0.8)",
                  lineHeight: 1.6,
                  margin: 0,
                }}
              >
                {interpretation.dynamicExplanation}
              </p>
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
        {/* Three Percentage Gauges / Bars Card */}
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
              Trait breakdown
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
              Dominant, Reserved &amp; Social Profile
            </h2>
            <p
              style={{
                fontSize: "13px",
                color: "#64748b",
                marginTop: 6,
                marginBottom: 0,
              }}
            >
              Linear-interpolated percentages with 60%–70% shaded neutral zone.
            </p>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 28,
            }}
          >
            {(["A", "B", "C"] as Cat[]).map((cat) => {
              const cfg = TRAIT_CONFIG[cat];
              const pct = percentages[cat] || 0;
              const roundedPct = Math.round(pct);
              const raw = totals[cat] || 0;

              return (
                <div key={cat}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                      marginBottom: 8,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          fontSize: "16px",
                          fontWeight: 700,
                          color: "#0f172a",
                        }}
                      >
                        {cfg.name}
                      </span>
                      <span
                        className="mono"
                        style={{
                          fontSize: "11px",
                          color: "#64748b",
                          background: "#f1f5f9",
                          padding: "2px 6px",
                          borderRadius: 4,
                        }}
                      >
                        Trait {cat}
                      </span>
                    </div>

                    <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                      <span
                        className="mono"
                        style={{
                          fontSize: "12px",
                          color: "#64748b",
                        }}
                      >
                        {raw} of {cfg.maxScore} points
                      </span>
                      <span
                        className="mono"
                        style={{
                          fontSize: "18px",
                          fontWeight: 700,
                          color: cfg.color,
                        }}
                      >
                        {roundedPct}%
                      </span>
                    </div>
                  </div>

                  {/* Bar with shaded Neutral Zone (60% to 70%) */}
                  <div
                    style={{
                      position: "relative",
                      width: "100%",
                      height: 18,
                      background: "#f1f5f9",
                      borderRadius: 9,
                      overflow: "hidden",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    {/* Shaded Neutral Zone Band (60% - 70%) */}
                    <div
                      title="Neutral Zone (60%–70%)"
                      style={{
                        position: "absolute",
                        left: "60%",
                        width: "10%",
                        top: 0,
                        bottom: 0,
                        background:
                          "repeating-linear-gradient(45deg, rgba(203, 213, 225, 0.45), rgba(203, 213, 225, 0.45) 3px, rgba(241, 245, 249, 0.45) 3px, rgba(241, 245, 249, 0.45) 6px)",
                        borderLeft: "1px dashed #94a3b8",
                        borderRight: "1px dashed #94a3b8",
                        zIndex: 2,
                      }}
                    />

                    {/* Fill */}
                    <div
                      style={{
                        position: "absolute",
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${Math.min(100, Math.max(0, pct))}%`,
                        background: `linear-gradient(90deg, ${cfg.color}dd, ${cfg.color})`,
                        borderRadius: 9,
                        zIndex: 1,
                        transition: "width 0.4s ease",
                      }}
                    />
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "11px",
                      color: "#94a3b8",
                      marginTop: 4,
                    }}
                  >
                    <span>0%</span>
                    <span style={{ position: "relative", left: "10%" }}>
                      Neutral zone (60%–70%)
                    </span>
                    <span>100%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Growth Suggestions Cards */}
        {solutions && solutions.length > 0 && (
          <div
            className="ob-glass"
            style={{
              background: "#ffffff",
              border: "1.5px solid #cbd5e1",
              borderRadius: 16,
              padding: "32px",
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
                Development pathways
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
                Growth suggestions
              </h2>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: 20,
              }}
            >
              {solutions.map((card, idx) => (
                <div
                  key={idx}
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: 12,
                    padding: "20px 22px",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 10,
                    }}
                  >
                    <span
                      className="mono"
                      style={{
                        fontSize: "10.5px",
                        fontWeight: 700,
                        color: "#2563eb",
                        background: "#eff6ff",
                        border: "1px solid #bfdbfe",
                        padding: "3px 8px",
                        borderRadius: 6,
                      }}
                    >
                      {card.tag}
                    </span>
                  </div>

                  <h3
                    style={{
                      fontSize: "16px",
                      fontWeight: 700,
                      color: "#0f172a",
                      margin: "0 0 12px 0",
                      lineHeight: 1.35,
                    }}
                  >
                    {card.title}
                  </h3>

                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: 18,
                      fontSize: "13px",
                      color: "#334155",
                      lineHeight: 1.6,
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    {card.body.map((item, bIdx) => (
                      <li key={bIdx}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
