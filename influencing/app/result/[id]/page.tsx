import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import { ProfileChart } from "@/components/influencing/ProfileChart";
import { TACTIC_LABELS, type TacticKey } from "@/lib/influencing/groups";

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
      .from("assessment_influencing")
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

  const scores = assessment.scores || {};
  const dominantList: string[] = assessment.dominant_styles || [];

  const highestI = scores.highestI || {
    name: (dominantList[0] as TacticKey) || "Friendliness",
    displayName: TACTIC_LABELS[dominantList[0] as TacticKey] || dominantList[0] || "Friendliness",
    score: scores.totalsI?.[dominantList[0]] ?? 0,
    max: 30,
  };

  const highestII = scores.highestII || {
    name: (dominantList[1] as TacticKey) || "Friendliness",
    displayName: TACTIC_LABELS[dominantList[1] as TacticKey] || dominantList[1] || "Friendliness",
    score: scores.totalsII?.[dominantList[1]] ?? 0,
    max: 30,
  };

  const totalsI = scores.totalsI || {};
  const totalsII = scores.totalsII || {};
  const feedback = scores.feedback || {
    primaryApproach: {
      title: "Your Primary Influencing Approach",
      text: `Based on your responses, your most frequently used tactic when first attempting to influence colleagues is ${highestI.displayName}. When faced with resistance, you tend to rely on ${highestII.displayName}.`,
    },
    handleResistance: {
      title: "How You Handle Resistance",
      text: `When colleagues resist your initial attempts, you typically shift to ${highestII.displayName} tactics.`,
    },
    development: {
      title: "Development Opportunities",
      text: "Expand your influencing toolkit to become more adaptable across different situations.",
    },
    flexibility: {
      title: "Influencing Flexibility",
      text: `Your flexibility scores are ${scores.flexI ?? 0}% for initial approaches and ${scores.flexII ?? 0}% for resistance handling.`,
    },
  };

  const feedbackList = [
    feedback.primaryApproach,
    feedback.handleResistance,
    feedback.development,
    feedback.flexibility,
  ].filter(Boolean);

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
        <div style={{ maxWidth: 980, margin: "0 auto", width: "100%" }}>
          {/* Header */}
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
              Your influencing profile
            </div>

            <h1
              className="serif"
              style={{
                fontSize: "clamp(30px, 4.5vw, 44px)",
                fontWeight: 700,
                color: "#ffffff",
                lineHeight: 1.15,
                marginBottom: 16,
              }}
            >
              Your Main Influencing Tactics
            </h1>

            <p
              style={{
                fontSize: "15px",
                color: "rgba(255,255,255,0.78)",
                maxWidth: 620,
                margin: "0 auto",
                lineHeight: 1.6,
              }}
            >
              Here is how you typically seek to get colleagues on board during your first attempt, and what tactics you rely on when meeting resistance.
            </p>
          </div>

          {/* Two Highlight Cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 20,
              marginBottom: 44,
            }}
          >
            {/* Card 1: First Attempt */}
            <div
              style={{
                background: "rgba(255, 255, 255, 0.08)",
                backdropFilter: "blur(8px)",
                WebkitBackdropFilter: "blur(8px)",
                border: "1.5px solid rgba(147, 197, 253, 0.25)",
                borderRadius: 16,
                padding: "24px 26px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div
                  className="mono"
                  style={{
                    fontSize: "10.5px",
                    fontWeight: 700,
                    letterSpacing: ".12em",
                    textTransform: "uppercase",
                    color: "var(--b300)",
                    marginBottom: 8,
                  }}
                >
                  Column I · Initial approach
                </div>
                <div style={{ fontSize: "14px", color: "rgba(255,255,255,0.7)", marginBottom: 4 }}>
                  First attempt
                </div>
                <div
                  className="serif"
                  style={{
                    fontSize: "26px",
                    fontWeight: 700,
                    color: "#ffffff",
                    marginBottom: 12,
                  }}
                >
                  {highestI.displayName}
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 8,
                  borderTop: "1px solid rgba(255,255,255,0.12)",
                  paddingTop: 12,
                }}
              >
                <span className="mono" style={{ fontSize: "28px", fontWeight: 700, color: "var(--b300)" }}>
                  {highestI.score}
                </span>
                <span className="mono" style={{ fontSize: "13px", color: "rgba(255,255,255,0.5)" }}>
                  / {highestI.max} pts
                </span>
              </div>
            </div>

            {/* Card 2: Resistance */}
            <div
              style={{
                background: "rgba(255, 255, 255, 0.08)",
                backdropFilter: "blur(8px)",
                WebkitBackdropFilter: "blur(8px)",
                border: "1.5px solid rgba(147, 197, 253, 0.25)",
                borderRadius: 16,
                padding: "24px 26px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div
                  className="mono"
                  style={{
                    fontSize: "10.5px",
                    fontWeight: 700,
                    letterSpacing: ".12em",
                    textTransform: "uppercase",
                    color: "var(--b300)",
                    marginBottom: 8,
                  }}
                >
                  Column II · When challenged
                </div>
                <div style={{ fontSize: "14px", color: "rgba(255,255,255,0.7)", marginBottom: 4 }}>
                  When colleagues resist
                </div>
                <div
                  className="serif"
                  style={{
                    fontSize: "26px",
                    fontWeight: 700,
                    color: "#ffffff",
                    marginBottom: 12,
                  }}
                >
                  {highestII.displayName}
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 8,
                  borderTop: "1px solid rgba(255,255,255,0.12)",
                  paddingTop: 12,
                }}
              >
                <span className="mono" style={{ fontSize: "28px", fontWeight: 700, color: "var(--b300)" }}>
                  {highestII.score}
                </span>
                <span className="mono" style={{ fontSize: "13px", color: "rgba(255,255,255,0.5)" }}>
                  / {highestII.max} pts
                </span>
              </div>
            </div>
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
        {/* Two Profile Charts */}
        <section style={{ marginBottom: 48 }}>
          <div style={{ marginBottom: 24, textAlign: "center" }}>
            <div
              className="mono"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "var(--b600)",
                letterSpacing: ".14em",
                textTransform: "uppercase",
                marginBottom: 6,
              }}
            >
              Comparative breakdown
            </div>
            <h2 className="serif" style={{ fontSize: "26px", fontWeight: 700, color: "var(--b900)" }}>
              Influencing Profiles
            </h2>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(440px, 1fr))", gap: 24 }}>
            {/* Chart 1: Column I */}
            <div
              className="ob-glass"
              style={{
                background: "#ffffff",
                borderRadius: 16,
                padding: "24px 20px",
                border: "1.5px solid var(--border)",
              }}
            >
              <div style={{ textAlign: "center", marginBottom: 14 }}>
                <span
                  className="mono"
                  style={{
                    fontSize: "10.5px",
                    fontWeight: 700,
                    color: "var(--b600)",
                    textTransform: "uppercase",
                    letterSpacing: ".08em",
                  }}
                >
                  Column I
                </span>
                <h3 style={{ fontSize: "16px", fontWeight: 700, color: "var(--b900)", marginTop: 2 }}>
                  First Attempt Profile
                </h3>
              </div>
              <ProfileChart totals={totalsI} highestTactic={highestI.name} />
            </div>

            {/* Chart 2: Column II */}
            <div
              className="ob-glass"
              style={{
                background: "#ffffff",
                borderRadius: 16,
                padding: "24px 20px",
                border: "1.5px solid var(--border)",
              }}
            >
              <div style={{ textAlign: "center", marginBottom: 14 }}>
                <span
                  className="mono"
                  style={{
                    fontSize: "10.5px",
                    fontWeight: 700,
                    color: "var(--b600)",
                    textTransform: "uppercase",
                    letterSpacing: ".08em",
                  }}
                >
                  Column II
                </span>
                <h3 style={{ fontSize: "16px", fontWeight: 700, color: "var(--b900)", marginTop: 2 }}>
                  When Meeting Resistance Profile
                </h3>
              </div>
              <ProfileChart totals={totalsII} highestTactic={highestII.name} />
            </div>
          </div>
        </section>

        {/* The 4 Feedback Paragraphs */}
        <section style={{ marginBottom: 48 }}>
          <div style={{ marginBottom: 20 }}>
            <div
              className="mono"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "var(--b600)",
                letterSpacing: ".14em",
                textTransform: "uppercase",
                marginBottom: 6,
              }}
            >
              Your feedback
            </div>
            <h2 className="serif" style={{ fontSize: "26px", fontWeight: 700, color: "var(--b900)" }}>
              Personalised Feedback
            </h2>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 16 }}>
            {feedbackList.map((item, idx) => (
              <div
                key={idx}
                className="ob-glass"
                style={{
                  background: "#ffffff",
                  borderRadius: 14,
                  padding: "20px 24px",
                  border: "1.5px solid var(--border)",
                  borderLeft: "4px solid #1a56db",
                }}
              >
                <h3
                  style={{
                    fontSize: "15px",
                    fontWeight: 700,
                    color: "var(--b900)",
                    marginBottom: 8,
                  }}
                >
                  {item.title}
                </h3>
                <p
                  style={{
                    fontSize: "14px",
                    color: "#334155",
                    lineHeight: 1.65,
                    margin: 0,
                  }}
                >
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA Card */}
        <div
          className="ob-glass"
          style={{
            background: "linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)",
            borderRadius: 16,
            padding: "32px 32px",
            border: "1.5px solid #bfdbfe",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 20,
          }}
        >
          <div>
            <h3 className="serif" style={{ fontSize: "20px", fontWeight: 700, color: "var(--b900)", marginBottom: 4 }}>
              Ready to explore your comprehensive report?
            </h3>
            <p style={{ fontSize: "13.5px", color: "#64748b", margin: 0 }}>
              Includes detailed scoring key, comparative tactic tables, flexibility gauges, and full breakdown of your results.
            </p>
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <NavButton
              href={`/report/${id}`}
              className="btn btn-primary"
              style={{ padding: "11px 24px", fontSize: "13.5px", fontWeight: 700 }}
              loadingText="Opening…"
            >
              View full report →
            </NavButton>
            <NavButton
              href={`/report/${id}?autoDownload=true`}
              className="btn btn-secondary"
              style={{ padding: "11px 20px", fontSize: "13.5px" }}
              loadingText="PDF…"
            >
              Download PDF
            </NavButton>
          </div>
        </div>
      </main>
    </div>
  );
}
