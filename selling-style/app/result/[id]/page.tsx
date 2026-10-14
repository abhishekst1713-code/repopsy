import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { SELLING_STYLES, type SellingStyleKey } from "@/lib/selling/styles";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";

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
      .from("assessment_selling_style")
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

  const scoresData = assessment.scores || {};
  const dominantList: string[] = assessment.dominant_styles || [];

  // Determine topKey
  let topKey: SellingStyleKey = "AM";
  if (scoresData.topKey && scoresData.topKey in SELLING_STYLES) {
    topKey = scoresData.topKey as SellingStyleKey;
  } else if (dominantList[0] && dominantList[0] in SELLING_STYLES) {
    topKey = dominantList[0] as SellingStyleKey;
  } else if (dominantList[0]) {
    // If name was stored instead of key, map it back
    const foundEntry = (Object.entries(SELLING_STYLES) as [SellingStyleKey, typeof SELLING_STYLES[SellingStyleKey]][]).find(
      ([, s]) => s.name === dominantList[0]
    );
    if (foundEntry) topKey = foundEntry[0];
  }

  const topStyle = SELLING_STYLES[topKey] || SELLING_STYLES.AM;

  // Sorted styles (same order as saved)
  const defaultOrder: SellingStyleKey[] = ["AM", "AD", "ADV", "SA"];
  const sortedKeys: SellingStyleKey[] = Array.isArray(scoresData.sorted)
    ? scoresData.sorted
    : defaultOrder;

  const scoresMap: Record<SellingStyleKey, number> =
    scoresData.scores || {
      AM: scoresData.AM ?? 0,
      AD: scoresData.AD ?? 0,
      ADV: scoresData.ADV ?? 0,
      SA: scoresData.SA ?? 0,
    };

  const firstName = profile.full_name?.split(" ")[0] || "you";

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

      {/* Dark Results Stage (Infopace Navy & Blue) */}
      <section
        style={{
          background: "linear-gradient(180deg, #061228 0%, #0D2B52 100%)",
          color: "#fff",
          padding: "54px 24px 64px",
          borderBottom: "1px solid rgba(26,111,196,0.3)",
        }}
      >
        <div style={{ maxWidth: 960, margin: "0 auto", width: "100%" }}>
          {/* Top Style Hero Header */}
          <div style={{ textAlign: "center", marginBottom: 36 }}>
            <div
              className="mono"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "var(--b300)",
                letterSpacing: ".16em",
                textTransform: "uppercase",
                marginBottom: 10,
              }}
            >
              Your selling style
            </div>

            <h1
              className="serif"
              style={{
                fontSize: "clamp(32px, 4.5vw, 48px)",
                fontWeight: 700,
                color: "#ffffff",
                lineHeight: 1.15,
                marginBottom: 16,
              }}
            >
              {topStyle.name}
            </h1>

            <p
              style={{
                fontSize: "16px",
                lineHeight: 1.6,
                color: "rgba(255,255,255,0.85)",
                maxWidth: 680,
                margin: "0 auto 20px",
              }}
            >
              {topStyle.desc}
            </p>

            {/* 3 Traits as Chips */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: 10,
                flexWrap: "wrap",
                marginBottom: 32,
              }}
            >
              {topStyle.traits.map((trait) => (
                <span
                  key={trait}
                  style={{
                    background: "rgba(59, 130, 246, 0.18)",
                    border: "1px solid rgba(147, 197, 253, 0.35)",
                    color: "#93c5fd",
                    padding: "6px 16px",
                    borderRadius: 20,
                    fontSize: "13px",
                    fontWeight: 600,
                    letterSpacing: ".02em",
                  }}
                >
                  ✦ {trait}
                </span>
              ))}
            </div>

            {/* Action Buttons */}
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
                className="btn btn-secondary"
                style={{ padding: "12px 28px", fontSize: "14px", fontWeight: 700 }}
                loadingText="Preparing PDF…"
              >
                Download PDF
              </NavButton>
            </div>
          </div>

          {/* 4 Selling Styles Bars Card */}
          <div
            style={{
              background: "rgba(10, 22, 40, 0.72)",
              border: "1.5px solid rgba(59, 130, 246, 0.3)",
              borderRadius: 16,
              padding: "32px 30px",
              boxShadow: "0 16px 36px rgba(0,0,0,0.3)",
              backdropFilter: "blur(8px)",
              marginTop: 40,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 24,
                borderBottom: "1px solid rgba(255,255,255,0.1)",
                paddingBottom: 14,
              }}
            >
              <div
                className="mono"
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  letterSpacing: ".1em",
                  textTransform: "uppercase",
                  color: "var(--b300)",
                }}
              >
                All four selling styles
              </div>
              <div className="mono" style={{ fontSize: "11px", color: "#94a3b8" }}>
                Scale 0 to 12
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {sortedKeys.map((key) => {
                const style = SELLING_STYLES[key];
                const score = scoresMap[key] ?? 0;
                const isTop = key === topKey;
                const percentage = Math.min(100, Math.max(0, (score / 12) * 100));

                return (
                  <div
                    key={key}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                      padding: "12px 14px",
                      borderRadius: 10,
                      background: isTop ? "rgba(59, 130, 246, 0.12)" : "transparent",
                      border: isTop ? "1px solid rgba(59, 130, 246, 0.4)" : "1px solid transparent",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span
                          style={{
                            fontSize: "15px",
                            fontWeight: isTop ? 700 : 500,
                            color: isTop ? "#ffffff" : "#c8d3ee",
                          }}
                        >
                          {style.name}
                        </span>
                        {isTop && (
                          <span
                            className="mono"
                            style={{
                              fontSize: "10px",
                              fontWeight: 700,
                              textTransform: "uppercase",
                              padding: "2px 8px",
                              borderRadius: 4,
                              background: "rgba(59, 130, 246, 0.3)",
                              color: "#93c5fd",
                            }}
                          >
                            Top style
                          </span>
                        )}
                      </div>

                      <span
                        className="mono"
                        style={{
                          fontSize: "14px",
                          fontWeight: 700,
                          color: isTop ? "#93c5fd" : "#94a3b8",
                        }}
                      >
                        {score} / 12
                      </span>
                    </div>

                    <div
                      style={{
                        height: 10,
                        background: "rgba(255,255,255,0.1)",
                        borderRadius: 5,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${percentage}%`,
                          background: isTop
                            ? "linear-gradient(90deg, #3b82f6, #60a5fa)"
                            : "#475569",
                          borderRadius: 5,
                          transition: "width 0.5s ease-out",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Light Content Stage: Growth Areas */}
      <section style={{ maxWidth: 960, margin: "40px auto 60px", padding: "0 24px", width: "100%" }}>
        <div
          className="ob-glass"
          style={{
            padding: "36px 32px",
            borderRadius: 16,
            background: "rgba(255, 255, 255, 0.95)",
            border: "1.5px solid var(--b200)",
            boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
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
            ACTIONABLE DEVELOPMENT
          </div>

          <h2
            className="serif"
            style={{
              fontSize: "26px",
              fontWeight: 700,
              color: "var(--b900)",
              marginBottom: 10,
            }}
          >
            Growth areas for {firstName}
          </h2>

          <p style={{ fontSize: "13.5px", color: "#6080a0", lineHeight: 1.6, marginBottom: 28 }}>
            Based on your dominant style (<strong>{topStyle.name}</strong>), here are five key recommendations to maximize your sales impact and deal conversions:
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {topStyle.tips.map((tip, index) => (
              <div
                key={index}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 16,
                  padding: "16px 20px",
                  borderRadius: 12,
                  background: "var(--b50)",
                  border: "1px solid var(--b200)",
                }}
              >
                <div
                  className="mono"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: "#ffffff",
                    border: "1.5px solid var(--b300)",
                    color: "var(--b600)",
                    display: "grid",
                    placeItems: "center",
                    fontWeight: 700,
                    fontSize: "13px",
                    flexShrink: 0,
                  }}
                >
                  0{index + 1}
                </div>
                <div style={{ flex: 1, minWidth: 0, paddingTop: 4 }}>
                  <div style={{ fontSize: "14.5px", color: "var(--b900)", fontWeight: 600, lineHeight: 1.5 }}>
                    {tip}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Actions */}
          <div
            style={{
              marginTop: 36,
              paddingTop: 24,
              borderTop: "1px solid var(--border)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 14,
            }}
          >
            <NavButton
              href="/dashboard"
              className="btn btn-secondary"
              style={{ padding: "9px 20px", fontSize: "13px" }}
              loadingText="Loading…"
            >
              ← Back to dashboard
            </NavButton>

            <div style={{ display: "flex", gap: 12 }}>
              <NavButton
                href={`/report/${id}`}
                className="btn btn-primary"
                style={{ padding: "9px 22px", fontSize: "13px", fontWeight: 700 }}
                loadingText="Opening report…"
              >
                View report →
              </NavButton>
              <NavButton
                href={`/report/${id}?autoDownload=true`}
                className="btn btn-secondary"
                style={{ padding: "9px 22px", fontSize: "13px" }}
                loadingText="Preparing PDF…"
              >
                Download PDF
              </NavButton>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
