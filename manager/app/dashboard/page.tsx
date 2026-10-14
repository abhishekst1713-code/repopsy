import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CanvasBackground } from "@/components/ui/CanvasBackground";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import { getEffectiveStatus } from "@/lib/manager/attemptStatus";

interface AssessmentRow {
  id: string;
  tool_slug: string;
  status: "not_started" | "in_progress" | "completed" | "expired";
  created_at: string;
  completed_at: string | null;
  dominant_styles: string[] | null;
  started_at: string | null;
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const [profileRes, assessmentsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, organization, designation")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("assessment_manager")
      .select("id, tool_slug, status, created_at, completed_at, dominant_styles, started_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const profile = profileRes.data;
  if (!profile) {
    redirect("/onboarding");
  }

  const firstName = profile.full_name?.split(" ")[0] || "there";
  const rawHistory: AssessmentRow[] = assessmentsRes.data || [];
  const expiredToUpdateIds: string[] = [];

  const history = rawHistory.map((item) => {
    const effectiveStatus = getEffectiveStatus(item);
    if (item.status === "in_progress" && effectiveStatus === "expired") {
      expiredToUpdateIds.push(item.id);
    }
    return {
      ...item,
      status: effectiveStatus,
    };
  });

  if (expiredToUpdateIds.length > 0) {
    const adminClient = createAdminClient();
    await adminClient
      .from("assessment_manager")
      .update({ status: "expired", updated_at: new Date().toISOString() })
      .in("id", expiredToUpdateIds)
      .eq("user_id", user.id);
  }

  const activeOpenAttempt = history.find(
    (a) => a.status === "not_started" || a.status === "in_progress"
  );
  const newTestHref = activeOpenAttempt
    ? `/test/${activeOpenAttempt.id}?existing=true`
    : "/terms";

  const completedCount = history.filter((a) => a.status === "completed").length;

  return (
    <div className="ob-shell">
      <CanvasBackground active={true} />

      {/* Topbar */}
      <Header user={{ name: profile.full_name, email: user.email }} />

      {/* Main Panel */}
      <div className="ob-main" style={{ justifyContent: "center", padding: "40px 24px" }}>
        <div style={{ maxWidth: "980px", width: "100%", margin: "0 auto" }}>
          {/* Greeting */}
          <div style={{ marginBottom: "32px", textAlign: "center" }}>
            <div
              className="mono"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "var(--b500)",
                letterSpacing: ".14em",
                textTransform: "uppercase",
                marginBottom: "8px",
              }}
            >
              EXERCISE DASHBOARD
            </div>
            <h1
              className="serif"
              style={{
                fontSize: "36px",
                fontWeight: 700,
                color: "var(--b900)",
                lineHeight: 1.15,
                marginBottom: "8px",
              }}
            >
              Welcome, {firstName}
            </h1>
            <p style={{ fontSize: "14px", color: "#6080a0" }}>
              Start a new exercise or view your past managerial style profiles and reports.
            </p>
          </div>

          {/* Action Cards Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "24px",
              marginBottom: "40px",
            }}
          >
            {/* Primary Action Card: Take New Test */}
            <div
              className="ob-glass"
              style={{
                padding: "32px 28px",
                borderRadius: 16,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                border: "1.5px solid var(--b200)",
                background: "rgba(255, 255, 255, 0.9)",
                boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "14px",
                      background: "var(--b50)",
                      border: "1.5px solid var(--b200)",
                      display: "grid",
                      placeItems: "center",
                      fontSize: "22px",
                    }}
                  >
                    🧭
                  </div>
                  <div>
                    <div style={{ fontSize: "20px", fontWeight: 700, color: "var(--b900)" }}>
                      Take new test
                    </div>
                    <div
                      className="mono"
                      style={{
                        fontSize: "10px",
                        color: "var(--b500)",
                        fontWeight: 700,
                        letterSpacing: ".08em",
                        textTransform: "uppercase",
                      }}
                    >
                      30-MINUTE TIMED INSTRUMENT
                    </div>
                  </div>
                </div>

                <p style={{ fontSize: "13px", color: "#6080a0", lineHeight: 1.6, marginBottom: 24 }}>
                  Compare 64 pairs of managerial statements to evaluate your dominant management style across 8 distinct styles.
                </p>
              </div>

              <NavButton
                href={newTestHref}
                className="btn btn-primary"
                style={{
                  width: "100%",
                  padding: "13px 0",
                  fontSize: "13.5px",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
                loadingText={activeOpenAttempt ? "Resuming…" : "Opening test…"}
              >
                Take new test →
              </NavButton>
            </div>

            {/* Assessment History Overview Card */}
            <div
              className="ob-glass"
              style={{
                padding: "32px 28px",
                borderRadius: 16,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                border: "1.5px solid var(--b200)",
                background: "rgba(255, 255, 255, 0.9)",
                boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "14px",
                      background: "var(--b50)",
                      border: "1.5px solid var(--b200)",
                      display: "grid",
                      placeItems: "center",
                      fontSize: "22px",
                    }}
                  >
                    📊
                  </div>
                  <div>
                    <div style={{ fontSize: "20px", fontWeight: 700, color: "var(--b900)" }}>
                      Exercise summary
                    </div>
                    <div
                      className="mono"
                      style={{
                        fontSize: "10px",
                        color: "var(--b500)",
                        fontWeight: 700,
                        letterSpacing: ".08em",
                        textTransform: "uppercase",
                      }}
                    >
                      {completedCount} COMPLETED {completedCount === 1 ? "REPORT" : "REPORTS"}
                    </div>
                  </div>
                </div>

                <p style={{ fontSize: "13px", color: "#6080a0", lineHeight: 1.6, marginBottom: 24 }}>
                  Access your management style score sheet, raw score correction tallies, dominant profile, and downloadable PDF report anytime.
                </p>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  fontSize: "13px",
                  color: "var(--b700)",
                  fontWeight: 600,
                  background: "var(--b50)",
                  padding: "10px 16px",
                  borderRadius: 8,
                }}
              >
                <span>Total attempts recorded:</span>
                <span className="mono" style={{ fontWeight: 700, fontSize: "15px" }}>
                  {history.length}
                </span>
              </div>
            </div>
          </div>

          {/* History List Section */}
          <div
            className="ob-glass"
            style={{
              padding: "28px 30px",
              borderRadius: 16,
              background: "rgba(255, 255, 255, 0.92)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 20,
                borderBottom: "1.5px solid var(--border)",
                paddingBottom: 14,
              }}
            >
              <div>
                <h2 style={{ fontSize: "18px", fontWeight: 700, color: "var(--b900)" }}>
                  Your history
                </h2>
                <div style={{ fontSize: "12px", color: "#6080a0", marginTop: 2 }}>
                  All previous attempts and downloadable reports
                </div>
              </div>

              <span
                className="mono"
                style={{
                  fontSize: "11px",
                  background: "var(--b50)",
                  border: "1px solid var(--b200)",
                  padding: "4px 10px",
                  borderRadius: 20,
                  color: "var(--b600)",
                  fontWeight: 700,
                }}
              >
                {history.length} {history.length === 1 ? "record" : "records"}
              </span>
            </div>

            {history.length === 0 ? (
              <div style={{ textAlign: "center", padding: "40px 20px" }}>
                <div style={{ fontSize: "32px", marginBottom: 10 }}>📝</div>
                <div className="serif" style={{ fontSize: "18px", fontWeight: 700, color: "var(--b900)", marginBottom: 6 }}>
                  No tests taken yet
                </div>
                <p style={{ fontSize: "13px", color: "#6080a0", maxWidth: 420, margin: "0 auto 20px" }}>
                  Begin your first Managerial Response Exercise by clicking &quot;Take new test&quot; above.
                </p>
                <Link href="/terms" className="btn btn-primary" style={{ padding: "9px 24px" }}>
                  Start test →
                </Link>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                  <thead>
                    <tr style={{ borderBottom: "1.5px solid var(--border)" }}>
                      <th style={{ padding: "12px 14px", fontSize: "11px", color: "#64748b", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".06em" }}>Date</th>
                      <th style={{ padding: "12px 14px", fontSize: "11px", color: "#64748b", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".06em" }}>Status</th>
                      <th style={{ padding: "12px 14px", fontSize: "11px", color: "#64748b", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".06em" }}>Dominant style</th>
                      <th style={{ padding: "12px 14px", fontSize: "11px", color: "#64748b", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".06em", textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((item) => {
                      const dateStr = new Date(item.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      });

                      const dominantText =
                        item.dominant_styles && item.dominant_styles.length > 0
                          ? item.dominant_styles.join(" & ")
                          : "—";

                      return (
                        <tr
                          key={item.id}
                          style={{
                            borderBottom: "1px solid var(--border)",
                            transition: "background .15s",
                          }}
                        >
                          <td className="mono" style={{ padding: "14px", fontSize: "12.5px", color: "#334155" }}>
                            {dateStr}
                          </td>
                          <td style={{ padding: "14px" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 6,
                                padding: "4px 10px",
                                borderRadius: 6,
                                fontSize: "11px",
                                fontWeight: 700,
                                background:
                                  item.status === "completed"
                                    ? "#ecfdf5"
                                    : item.status === "expired"
                                    ? "#fff1f2"
                                    : item.status === "in_progress"
                                    ? "var(--b50)"
                                    : "#f8fafc",
                                color:
                                  item.status === "completed"
                                    ? "#047857"
                                    : item.status === "expired"
                                    ? "#be123c"
                                    : item.status === "in_progress"
                                    ? "var(--b600)"
                                    : "#64748b",
                                border: `1px solid ${
                                  item.status === "completed"
                                    ? "#a7f3d0"
                                    : item.status === "expired"
                                    ? "#fecdd3"
                                    : item.status === "in_progress"
                                    ? "var(--b200)"
                                    : "#e2e8f0"
                                }`,
                              }}
                            >
                              <span
                                style={{
                                  width: 6,
                                  height: 6,
                                  borderRadius: "50%",
                                  background:
                                    item.status === "completed"
                                      ? "#10b981"
                                      : item.status === "expired"
                                      ? "#f43f5e"
                                      : item.status === "in_progress"
                                      ? "var(--b500)"
                                      : "#94a3b8",
                                }}
                              />
                              {item.status === "completed"
                                ? "Completed"
                                : item.status === "expired"
                                ? "Expired"
                                : item.status === "in_progress"
                                ? "In progress"
                                : "Not started"}
                            </span>
                          </td>
                          <td style={{ padding: "14px", fontSize: "13px", fontWeight: 600, color: "var(--b900)" }}>
                            {dominantText}
                          </td>
                          <td style={{ padding: "14px", textAlign: "right" }}>
                            {item.status === "completed" ? (
                              <div style={{ display: "inline-flex", gap: 8, alignItems: "center", justifyContent: "flex-end" }}>
                                <NavButton
                                  href={`/result/${item.id}`}
                                  className="btn btn-secondary"
                                  style={{ padding: "6px 12px", fontSize: "12px" }}
                                  loadingText="Opening result…"
                                >
                                  View result
                                </NavButton>
                                <NavButton
                                  href={`/report/${item.id}`}
                                  className="btn btn-primary"
                                  style={{ padding: "6px 12px", fontSize: "12px" }}
                                  loadingText="Opening report…"
                                >
                                  View report
                                </NavButton>
                              </div>
                            ) : item.status === "not_started" ? (
                              <NavButton
                                href={`/test/${item.id}`}
                                className="btn btn-primary"
                                style={{ padding: "6px 16px", fontSize: "12px" }}
                                loadingText="Starting…"
                              >
                                Start
                              </NavButton>
                            ) : item.status === "in_progress" ? (
                              <NavButton
                                href={`/test/${item.id}`}
                                className="btn btn-primary"
                                style={{ padding: "6px 16px", fontSize: "12px" }}
                                loadingText="Resuming…"
                              >
                                Resume →
                              </NavButton>
                            ) : (
                              <span
                                className="mono"
                                style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 600 }}
                              >
                                Time ran out
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
