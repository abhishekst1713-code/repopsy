import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { TOOL_SUITE } from "@/lib/report/toolSuite";
import { CoverWave } from "@/components/report/CoverWave";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { ReportToolbar } from "./ReportToolbar";
import type { ConflictScores } from "@/lib/conflict/scoring";
import { CONFLICT_ORDER, CONFLICT_MAPPING, type ConflictIntention } from "@/lib/conflict/scoreKey";
import { CONFLICT_STATEMENTS } from "@/lib/conflict/questions";
import { DisclaimerPage } from "@/components/report/closing/DisclaimerPage";
import { AboutInfopacePage } from "@/components/report/closing/AboutInfopacePage";
import { ThankYouPage } from "@/components/report/closing/ThankYouPage";
import styles from "./page.module.css";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ReportPage({ params }: PageProps) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  // Fetch profile and assessment in parallel
  const [profileRes, assessmentRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, organization, designation")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("assessment_conflict")
      .select("id, user_id, status, completed_at, scores, dominant_styles, answers, created_at")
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

  const totalPages = 7;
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

  const completionDate = assessment.completed_at || assessment.created_at || new Date().toISOString();
  const formattedDate = new Date(completionDate).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  // Table of Contents on Page 2
  const tocItems = [
    { page: 1, title: "Cover & participant details" },
    { page: 2, title: "Our Psychometric Tool Suite" },
    { page: 3, title: "Your conflict-handling intention" },
    { page: 4, title: "Your answers & ratings breakdown" },
    { page: 5, title: "Disclaimer, Privacy and Terms" },
    { page: 6, title: "About Infopace Management" },
    { page: 7, title: "Thank you and contact information" },
  ];

  // Build statement lookup on the server
  const statementMap = new Map<number, string>();
  for (const item of CONFLICT_STATEMENTS) {
    statementMap.set(item.id, item.text);
  }

  // Raw user answers map
  const rawAnswers = (assessment.answers && typeof assessment.answers === "object")
    ? (assessment.answers as Record<string, number>)
    : {};

  // Build Page 4 grouped data completely on the server
  const answersGroups = CONFLICT_ORDER.map((intention: ConflictIntention) => {
    const qIds = CONFLICT_MAPPING[intention];
    const intentionTotal = totals[intention] || 0;
    const statementsList = qIds.map((stmtId) => {
      const text = statementMap.get(stmtId) || "";
      const rating = Number(rawAnswers[String(stmtId)] ?? rawAnswers[stmtId]) || 0;
      return { id: stmtId, text, rating };
    });
    return {
      intention,
      total: intentionTotal,
      statements: statementsList,
    };
  });

  return (
    <div className={styles.reportViewport}>
      <ReportToolbar
        id={assessment.id}
        fullName={profile.full_name}
        completionDateIso={completionDate}
      />

      <div className={styles.pagesWrapper}>
        {/* ================= PAGE 1: COVER ================= */}
        <section className={`report-page ${styles.page} ${styles.coverPage}`}>
          <div className={styles.coverTop}>
            <div style={{ marginBottom: "28px" }}>
              <InfopaceLogo height={44} width={103} />
            </div>
            <div className={`${styles.coverEyebrow} mono`}>
              Psychometric report
            </div>
            <div className={`${styles.coverTitlePrimary} serif`}>Conflict</div>
            <div className={`${styles.coverTitleAccent} serif`}>Resolution</div>
            <div className={styles.coverSubtitle}>Primary conflict-handling intention report</div>
          </div>

          <div className={styles.coverWaveWrapper}>
            <CoverWave width="100%" height="100%" />
          </div>

          <div className={styles.coverBottom}>
            <div className={`${styles.coverMeta} mono`}>
              Prepared for {profile.full_name}
              <br />
              {profile.organization && <span>{profile.organization} · </span>}
              {profile.designation && <span>{profile.designation} · </span>}
              Completed {formattedDate}
              <br />
              By Infopace Management Pvt. Ltd.
            </div>
            <div className={`${styles.coverYear} mono`}>{new Date().getFullYear()}</div>
          </div>
        </section>

        {/* ================= PAGE 2: OUR PSYCHOMETRIC TOOL SUITE ================= */}
        <section className={`report-page ${styles.page}`}>
          <div className={styles.closingWaveTopRight}>
            <div className={styles.closingWaveInner}>
              <CoverWave width={760} height={480} />
            </div>
          </div>

          <div className={styles.suitePageInner}>
            <div>
              <div className={styles.pageHeader} style={{ marginBottom: "14px" }}>
                <InfopaceLogo height={30} width={70} />
                <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
              </div>

              <div
                className={`${styles.eyebrow} mono`}
                style={{
                  fontSize: "11px",
                  letterSpacing: ".16em",
                  textTransform: "uppercase",
                  color: "#1a56db",
                  fontWeight: 600,
                  marginBottom: "4px",
                }}
              >
                Company overview
              </div>

              <h2
                className={`${styles.pageHeading} serif`}
                style={{ fontSize: "28px", fontWeight: 700, color: "#061228", marginBottom: "6px" }}
              >
                Our Psychometric Tool Suite
              </h2>

              <p
                style={{
                  fontSize: "11px",
                  color: "#334155",
                  lineHeight: 1.55,
                  marginBottom: "8px",
                  textAlign: "left",
                }}
              >
                Infopace&apos;s psychometric tools help individuals and teams understand how they manage, lead, sell, negotiate and decide. Each tool focuses on one area of workplace behaviour. The suite includes the following nine tools:
              </p>

              <div
                className="mono"
                style={{
                  fontSize: "9.5px",
                  letterSpacing: ".14em",
                  textTransform: "uppercase",
                  color: "#94a3b8",
                  fontWeight: 700,
                  marginBottom: "4px",
                }}
              >
                The suite
              </div>

              <div className={styles.suiteList}>
                {TOOL_SUITE.map((tool) => {
                  const isCurrent = tool.slug === "conflict";
                  return (
                    <div
                      key={tool.slug}
                      className={`${styles.suiteRow} ${isCurrent ? styles.suiteRowCurrent : ""}`}
                    >
                      <div
                        className={styles.suiteBar}
                        style={{ backgroundColor: tool.color }}
                      />
                      <div className={styles.suiteBody}>
                        <div className={styles.suiteHeader}>
                          <span className={styles.suiteName}>{tool.name}</span>
                          {isCurrent && (
                            <span className={`${styles.suiteTag} mono`}>This report</span>
                          )}
                        </div>
                        <p className={styles.suiteDesc}>{tool.description}</p>
                        <div className={styles.suiteMeta}>{tool.meta}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* How to read this report box */}
            <div className={styles.suiteTocBox}>
              <div className={styles.suiteTocTitle}>How to read this report</div>
              <div className={styles.suiteTocList}>
                {tocItems.map((item) => (
                  <div key={item.page} className={styles.suiteTocItem}>
                    <span className={styles.suiteTocPage}>
                      PAGE {String(item.page).padStart(2, "0")}
                    </span>
                    <span>{item.title}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.pageFooter} style={{ marginTop: "auto", paddingTop: "8px" }}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 02 / {String(totalPages).padStart(2, "0")}
              </div>
            </div>
          </div>
        </section>

        {/* ================= PAGE 3: YOUR CONFLICT-HANDLING INTENTION ================= */}
        <section className={`report-page ${styles.page}`}>
          <div className={styles.pageInnerFixed}>
            <div className={styles.pageContentArea}>
              {/* Header */}
            <div className={styles.pageHeader}>
              <InfopaceLogo height={30} width={70} />
              <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
            </div>

            <div style={{ margin: "14px 0 10px" }}>
              <div
                className={`${styles.eyebrow} mono`}
                style={{
                  fontSize: "10px",
                  color: "#1a56db",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: ".12em",
                  marginBottom: "4px",
                }}
              >
                Results &amp; Analysis
              </div>
              <h2
                className="serif"
                style={{
                  fontSize: "24px",
                  fontWeight: 700,
                  color: "#061228",
                  margin: 0,
                }}
              >
                Your Conflict-Handling Intention
              </h2>
            </div>

            {/* primaryText card */}
            <div className={styles.conflictPrimaryCard}>
              <div
                className="mono"
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  color: "#1a56db",
                  textTransform: "uppercase",
                  letterSpacing: ".1em",
                  marginBottom: "4px",
                }}
              >
                Primary Intention Result
              </div>
              <div className={styles.conflictPrimaryTitle}>
                {primaryText}
              </div>
            </div>

            {/* 5 Bars (scale 3–15) */}
            <div className={styles.conflictBarsContainer}>
              <div
                className="mono"
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  color: "#64748b",
                  textTransform: "uppercase",
                  letterSpacing: ".08em",
                  marginBottom: "2px",
                }}
              >
                Intention Scores (Scale 3–15)
              </div>
              {CONFLICT_ORDER.map((intention) => {
                const total = totals[intention] || 0;
                const isTop = primaryStyles.includes(intention);
                const pct = Math.max(0, Math.min(100, ((total - 3) / 12) * 100));

                return (
                  <div key={intention} className={styles.conflictBarItem}>
                    <div className={styles.conflictBarHeader}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span
                          style={{
                            fontWeight: isTop ? 700 : 500,
                            color: isTop ? "#1a56db" : "#1e293b",
                            fontSize: "12px",
                          }}
                        >
                          {intention}
                        </span>
                        {isTop && (
                          <span
                            className="mono"
                            style={{
                              fontSize: "9px",
                              fontWeight: 700,
                              background: "#eff6ff",
                              color: "#1a56db",
                              border: "1px solid #bfdbfe",
                              borderRadius: 4,
                              padding: "1px 5px",
                            }}
                          >
                            PRIMARY
                          </span>
                        )}
                      </div>
                      <span
                        className="mono"
                        style={{
                          fontWeight: 700,
                          color: isTop ? "#1a56db" : "#334155",
                          fontSize: "12px",
                        }}
                      >
                        {total} / 15
                      </span>
                    </div>

                    <div className={styles.conflictBarTrack}>
                      <div
                        className={styles.conflictBarFill}
                        style={{
                          width: `${Math.max(4, pct)}%`,
                          background: isTop
                            ? "linear-gradient(90deg, #1a56db, #2563eb)"
                            : "#94a3b8",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Original Scoring Summary Table */}
            <div style={{ marginBottom: "20px" }}>
              <div
                className="mono"
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  color: "#64748b",
                  textTransform: "uppercase",
                  letterSpacing: ".08em",
                  marginBottom: "8px",
                }}
              >
                Scoring Summary Table
              </div>
              <table className={styles.conflictTable}>
                <thead>
                  <tr>
                    {CONFLICT_ORDER.map((colName) => {
                      const isTopCol = primaryStyles.includes(colName);
                      return (
                        <th
                          key={colName}
                          style={{
                            background: isTopCol ? "#eff6ff" : "#f8fafc",
                            color: isTopCol ? "#1a56db" : "#0f172a",
                            border: isTopCol ? "1.5px solid #1a56db" : "1px solid #cbd5e1",
                          }}
                        >
                          {colName}
                          {isTopCol && (
                            <div
                              className="mono"
                              style={{
                                fontSize: "8.5px",
                                fontWeight: 700,
                                textTransform: "uppercase",
                                marginTop: "2px",
                                color: "#1a56db",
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
                  {[0, 1, 2].map((rIdx) => (
                    <tr key={rIdx}>
                      {CONFLICT_ORDER.map((colName, cIdx) => {
                        const val = rows[rIdx]?.[cIdx] ?? 0;
                        const qNum = CONFLICT_MAPPING[colName][rIdx];
                        const isTopCol = primaryStyles.includes(colName);
                        return (
                          <td
                            key={colName}
                            style={{
                              background: isTopCol ? "#f0f7ff" : "#ffffff",
                              border: isTopCol ? "1.5px solid #1a56db" : "1px solid #cbd5e1",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "10px",
                                color: isTopCol ? "#2563eb" : "#64748b",
                                fontWeight: 500,
                                marginRight: "5px",
                              }}
                            >
                              Q{qNum} ·
                            </span>
                            <strong
                              style={{
                                fontSize: "13px",
                                fontWeight: 700,
                                color: isTopCol ? "#1a56db" : "#0f172a",
                              }}
                            >
                              {val}
                            </strong>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  {/* Totals row */}
                  <tr style={{ fontWeight: 700 }}>
                    {CONFLICT_ORDER.map((colName) => {
                      const total = totals[colName] ?? 0;
                      const isTopCol = primaryStyles.includes(colName);
                      return (
                        <td
                          key={colName}
                          style={{
                            background: isTopCol ? "#1a56db" : "#f1f5f9",
                            color: isTopCol ? "#ffffff" : "#0f172a",
                            border: isTopCol ? "1.5px solid #1a56db" : "1px solid #cbd5e1",
                            padding: "10px 8px",
                          }}
                        >
                          <div
                            style={{
                              fontSize: "9px",
                              color: isTopCol ? "#dbeafe" : "#64748b",
                              marginBottom: "2px",
                              textTransform: "uppercase",
                              letterSpacing: ".04em",
                            }}
                          >
                            Total
                          </div>
                          <div style={{ fontSize: "14px", fontWeight: 700 }}>
                            {total}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* How to read your scores box */}
            <div className={styles.conflictHowToReadBox}>
              <div className={styles.conflictHowToReadTitle}>
                How to read your scores
              </div>
              <ul className={styles.conflictHowToReadList}>
                <li>Each of the 15 statements belongs to one of five conflict-handling intentions.</li>
                <li>Your score for an intention is the sum of your ratings for its three statements, so it ranges from 3 to 15.</li>
                <li>Your primary intention is the one with the highest score. If two or more share the highest score, the result is shown as a balanced style.</li>
              </ul>
            </div>

              {/* Footer */}
              <div className={styles.pageFooterPinned}>
                <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
                <div className={`${styles.pageFooterNum} mono`}>
                  PAGE 03 / {String(totalPages).padStart(2, "0")}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= PAGE 4: YOUR ANSWERS ================= */}
        <section className={`report-page ${styles.page}`}>
          <div className={styles.pageInnerFixed}>
            <div className={styles.pageContentArea}>
              {/* Header */}
            <div className={styles.pageHeader}>
              <InfopaceLogo height={30} width={70} />
              <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
            </div>

            <div style={{ margin: "14px 0 10px" }}>
              <div
                className={`${styles.eyebrow} mono`}
                style={{
                  fontSize: "10px",
                  color: "#1a56db",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: ".12em",
                  marginBottom: "4px",
                }}
              >
                Detailed Responses
              </div>
              <h2
                className="serif"
                style={{
                  fontSize: "24px",
                  fontWeight: 700,
                  color: "#061228",
                  margin: 0,
                }}
              >
                Your Answers
              </h2>
            </div>

            {/* 15 statements grouped by intention (5 groups in CONFLICT_ORDER) */}
            <div className={styles.answersGroupsWrapper}>
              {answersGroups.map((group) => (
                <div key={group.intention} className={styles.answerGroupCard}>
                  <div className={styles.answerGroupHeader}>
                    <span>{group.intention} — {group.total} / 15</span>
                    <span className="mono" style={{ fontSize: "10px", color: "#64748b" }}>
                      3 statements
                    </span>
                  </div>

                  <div>
                    {group.statements.map((stmt) => (
                      <div key={stmt.id} className={styles.answerStatementRow}>
                        <div className={styles.answerStatementLeft}>
                          <span className={styles.answerStmtId}>#{stmt.id}</span>
                          <span className={styles.answerStmtText}>{stmt.text}</span>
                        </div>

                        <div className={styles.answerRatingRight}>
                          <div className={styles.answerDots} title={`Rating: ${stmt.rating} of 5`}>
                            {[1, 2, 3, 4, 5].map((dotVal) => (
                              <span
                                key={dotVal}
                                className={`${styles.answerDot} ${
                                  dotVal === stmt.rating ? styles.answerDotFilled : ""
                                }`}
                              />
                            ))}
                          </div>
                          <span className={styles.answerRatingVal}>{stmt.rating}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

              {/* Footer */}
              <div className={styles.pageFooterPinned}>
                <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
                <div className={`${styles.pageFooterNum} mono`}>
                  PAGE 04 / {String(totalPages).padStart(2, "0")}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= PAGE 5: DISCLAIMER, PRIVACY AND TERMS ================= */}
        <DisclaimerPage
          pageNumber={5}
          totalPages={7}
          toolName="CONFLICT RESOLUTION"
        />

        {/* ================= PAGE 6: ABOUT INFOPACE ================= */}
        <AboutInfopacePage
          pageNumber={6}
          totalPages={7}
          toolName="CONFLICT RESOLUTION"
        />

        {/* ================= PAGE 7: THANK YOU ================= */}
        <ThankYouPage
          pageNumber={7}
          totalPages={7}
          toolName="CONFLICT RESOLUTION"
        />
      </div>
    </div>
  );
}
