import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { TOOL_SUITE } from "@/lib/report/toolSuite";
import { CoverWave } from "@/components/report/CoverWave";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { ReportToolbar } from "./ReportToolbar";
import {
  STYLE_PAIRS,
  SCALE,
  QUADRANT_LAYOUT,
  LEARNING_SECTIONS,
  type StyleCode,
} from "@/lib/style/content";
import type { StyleComputationResult } from "@/lib/style/scoring";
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
      .from("assessment_style")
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

  const scoreData = (assessment.scores || {}) as Partial<StyleComputationResult> & {
    learning?: {
      learn?: string[];
      keep?: string[];
      stop?: string[];
    };
  };

  const stylesMap: Record<StyleCode, number> = {
    S1: scoreData.styles?.S1 ?? 0,
    S2: scoreData.styles?.S2 ?? 0,
    S3: scoreData.styles?.S3 ?? 0,
    S4: scoreData.styles?.S4 ?? 0,
  };

  const scenarioTotalsMap: Record<number, number> = scoreData.scenarioTotals || {};
  const topStyles: StyleCode[] = scoreData.top || assessment.dominant_styles || [];

  const completionDate =
    assessment.completed_at || assessment.created_at || new Date().toISOString();
  const formattedDate = new Date(completionDate).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  // Raw user answers: { ratings: { "1": [...], ... }, learning: { learn: [...], ... } }
  const rawAnswers = (assessment.answers && typeof assessment.answers === "object")
    ? (assessment.answers as {
        ratings?: Record<string, (number | null)[]>;
        learning?: { learn?: string[]; keep?: string[]; stop?: string[] };
      })
    : {};

  const userRatings = rawAnswers.ratings || {};
  const userLearning = scoreData.learning || rawAnswers.learning || {
    learn: ["", "", ""],
    keep: ["", "", ""],
    stop: ["", "", ""],
  };

  // Build scale label lookup
  const scaleMap = new Map<number, string>();
  for (const s of SCALE) {
    scaleMap.set(s.value, s.label);
  }

  // Calculate learning pages dynamically (split across 2 pages if reflections are long)
  // Estimated char count:
  const totalLearningChars =
    (userLearning.learn?.join("").length || 0) +
    (userLearning.keep?.join("").length || 0) +
    (userLearning.stop?.join("").length || 0);

  // If total characters > 900, split across 2 pages; otherwise 1 page
  const learningPages: Array<Array<{ key: "learn" | "keep" | "stop"; title: string; items: string[] }>> = [];
  const allSectionsWithItems = LEARNING_SECTIONS.map((sec) => ({
    key: sec.key,
    title: sec.title,
    items: [
      userLearning[sec.key]?.[0] || "",
      userLearning[sec.key]?.[1] || "",
      userLearning[sec.key]?.[2] || "",
    ],
  }));

  if (totalLearningChars > 900) {
    // Split: Page 1 has "learn" + "keep", Page 2 has "stop"
    learningPages.push([allSectionsWithItems[0], allSectionsWithItems[1]]);
    learningPages.push([allSectionsWithItems[2]]);
  } else {
    // All 3 sections on single page
    learningPages.push(allSectionsWithItems);
  }

  // Total pages: Cover (1) + Tool Suite (2) + Scores (3) + Ratings (4) + Learning (e.g. 5 or 5-6) + 3 Closing pages
  const totalPages = 4 + learningPages.length + 3;

  // Table of Contents on Page 2
  const tocItems = [
    { page: 1, title: "Cover & participant details" },
    { page: 2, title: "Our Psychometric Tool Suite" },
    { page: 3, title: "Your leadership style scores" },
    { page: 4, title: "Your ratings across eight situations" },
    { page: 5, title: "My learning from the module" },
    ...(learningPages.length > 1 ? [{ page: 6, title: "My learning (continued)" }] : []),
    { page: 4 + learningPages.length + 1, title: "Disclaimer, Privacy and Terms" },
    { page: 4 + learningPages.length + 2, title: "About Infopace Management" },
    { page: 4 + learningPages.length + 3, title: "Thank you and contact information" },
  ];

  const styleNamesDisplay: Record<StyleCode, string> = {
    S1: "Style 1",
    S2: "Style 2",
    S3: "Style 3",
    S4: "Style 4",
  };

  const allStyleCodes: StyleCode[] = ["S1", "S2", "S3", "S4"];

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
            <div className={`${styles.coverEyebrow} mono`}>Psychometric report</div>
            <div className={`${styles.coverTitlePrimary} serif`}>Leadership Style</div>
            <div className={`${styles.coverTitleAccent} serif`}>&amp; Adaptability</div>
            <div className={styles.coverSubtitle}>How you lead people at different stages of a task</div>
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
                <div className={styles.pageHeaderTitle}>LEADERSHIP STYLE &amp; ADAPTABILITY</div>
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
                  const isCurrent = tool.slug === "style";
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

        {/* ================= PAGE 3: YOUR LEADERSHIP STYLE SCORES ================= */}
        <section className={`report-page ${styles.page}`}>
          <div className={styles.pageInnerFixed}>
            <div className={styles.page3ContentArea}>
              <div className={styles.pageHeader}>
                <InfopaceLogo height={30} width={70} />
                <div className={styles.pageHeaderTitle}>LEADERSHIP STYLE &amp; ADAPTABILITY</div>
              </div>

              <div style={{ margin: "14px 0 12px" }}>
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
                  Your Leadership Style Scores
                </h2>
              </div>

              {/* Quadrant (large) with highest highlighted */}
              <div className={styles.reportQuadrantOuter}>
                <div className={styles.reportQuadrantGrid}>
                  {QUADRANT_LAYOUT.flat().map((code) => {
                    const score = stylesMap[code];
                    const isTop = topStyles.includes(code);

                    return (
                      <div
                        key={code}
                        className={`${styles.reportQuadrantCell} ${
                          isTop ? styles.reportQuadrantCellTop : ""
                        }`}
                      >
                        {isTop && (
                          <div className={styles.reportQuadrantHighestChip}>
                            Highest
                          </div>
                        )}
                        <span className={styles.reportQuadrantCellName}>
                          {styleNamesDisplay[code]}
                        </span>
                        <span className={styles.reportQuadrantCellScore}>
                          {score}
                        </span>
                        <span className={styles.reportQuadrantCellSub}>
                          / 42
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 4 Bars S1–S4 (scale 6–42) */}
              <div className={styles.reportStyleBars}>
                <div
                  className="mono"
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    color: "#64748b",
                    textTransform: "uppercase",
                    letterSpacing: ".08em",
                    marginBottom: "10px",
                  }}
                >
                  Style Scores (Scale 6–42)
                </div>

                {allStyleCodes.map((code) => {
                  const score = stylesMap[code];
                  const isTop = topStyles.includes(code);
                  const pct = Math.max(0, Math.min(100, ((score - 6) / 36) * 100));

                  return (
                    <div key={code} className={styles.reportStyleBarRow}>
                      <div className={styles.reportStyleBarHeader}>
                        <span className={styles.reportStyleBarLabel}>
                          {styleNamesDisplay[code]} ({code})
                        </span>
                        <span className={styles.reportStyleBarScore}>
                          {score} / 42
                        </span>
                      </div>
                      <div className={styles.reportStyleBarTrack}>
                        <div
                          className={`${styles.reportStyleBarFill} ${
                            isTop ? styles.reportStyleBarFillTop : ""
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* How to read your scores box */}
              <div className={styles.reportReadScoresBox}>
                <div className={styles.reportReadScoresTitle}>
                  How to read your scores
                </div>
                <ul className={styles.reportReadScoresList}>
                  <li>Each of the eight situations belongs to one of four leadership styles, S1 to S4, with two situations per style.</li>
                  <li>You rated each statement from 1 (Never) to 7 (Always). A style&apos;s score is the sum of its six ratings, so it ranges from 6 to 42.</li>
                  <li>The highest score is highlighted. If two or more styles share the highest score, all of them are highlighted.</li>
                </ul>
              </div>
            </div>

            {/* Pinned Footer */}
            <div className={styles.pageFooterPinned}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 03 / {String(totalPages).padStart(2, "0")}
              </div>
            </div>
          </div>
        </section>

        {/* ================= PAGE 4: YOUR RATINGS ================= */}
        <section className={`report-page ${styles.page}`}>
          <div className={styles.pageInnerFixed}>
            <div className={styles.pageContentArea}>
              <div className={styles.pageHeader}>
                <InfopaceLogo height={30} width={70} />
                <div className={styles.pageHeaderTitle}>LEADERSHIP STYLE &amp; ADAPTABILITY</div>
              </div>

              <div style={{ margin: "12px 0 8px" }}>
                <div
                  className={`${styles.eyebrow} mono`}
                  style={{
                    fontSize: "10px",
                    color: "#1a56db",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: ".12em",
                    marginBottom: "2px",
                  }}
                >
                  Detailed Breakdown
                </div>
                <h2
                  className="serif"
                  style={{
                    fontSize: "22px",
                    fontWeight: 700,
                    color: "#061228",
                    margin: 0,
                  }}
                >
                  Your Ratings across Eight Situations
                </h2>
              </div>

              {/* 8 Situations grouped by style (S1 ... S4) */}
              <div>
                {STYLE_PAIRS.map((pair) => {
                  const styleCode = pair.style;
                  const styleScore = stylesMap[styleCode];

                  return (
                    <div key={styleCode} className={styles.ratingsStyleGroup}>
                      <div className={styles.ratingsStyleHeader}>
                        <span>{styleCode} — {styleScore} / 42</span>
                        <span style={{ fontSize: "10px", fontWeight: 500, opacity: 0.85 }}>
                          2 situations · 6 statements
                        </span>
                      </div>

                      {pair.scenarios.map((scenario) => {
                        const sNum = scenario.id;
                        const sTriad = userRatings[String(sNum)] || [null, null, null];
                        const sTotal = scenarioTotalsMap[sNum] ?? (
                          (Number(sTriad[0]) || 0) + (Number(sTriad[1]) || 0) + (Number(sTriad[2]) || 0)
                        );

                        return (
                          <div key={sNum} className={styles.ratingsSituationBox}>
                            <div className={styles.ratingsSituationHeader}>
                              <div className={styles.ratingsSituationTitle}>
                                Situation {sNum}: &ldquo;{scenario.title}&rdquo;
                              </div>
                              <div className={styles.ratingsSituationSubtotal}>
                                {sTotal} / 21
                              </div>
                            </div>

                            <div>
                              {scenario.statements.map((stmtText, sIdx) => {
                                const ratingVal = Number(sTriad[sIdx]) || 1;
                                const labelText = scaleMap.get(ratingVal) || "";

                                return (
                                  <div key={sIdx} className={styles.ratingsStmtRow}>
                                    <div className={styles.ratingsStmtLeft}>
                                      <span className={styles.ratingsStmtIndex}>
                                        {sIdx + 1}.
                                      </span>
                                      <span className={styles.ratingsStmtText}>
                                        {stmtText}
                                      </span>
                                    </div>

                                    <div className={styles.ratingsStmtRight}>
                                      <div
                                        className={styles.ratingsSevenDots}
                                        title={`Rating: ${ratingVal} of 7`}
                                      >
                                        {[1, 2, 3, 4, 5, 6, 7].map((dotVal) => (
                                          <span
                                            key={dotVal}
                                            className={`${styles.ratingsDot} ${
                                              dotVal === ratingVal ? styles.ratingsDotFilled : ""
                                            }`}
                                          />
                                        ))}
                                      </div>
                                      <span className={styles.ratingsValLabel}>
                                        {ratingVal} · {labelText}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* Pinned Footer */}
              <div className={styles.pageFooterPinned}>
                <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
                <div className={`${styles.pageFooterNum} mono`}>
                  PAGE 04 / {String(totalPages).padStart(2, "0")}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= PAGE 5 (+ optional 6): MY LEARNING FROM THE MODULE ================= */}
        {learningPages.map((pageSections, pIdx) => {
          const pageNum = 4 + pIdx + 1;
          const isFirstLearningPage = pIdx === 0;

          return (
            <section key={pIdx} className={`report-page ${styles.page}`}>
              <div className={styles.pageInnerFixed}>
                <div className={styles.pageContentArea}>
                  <div className={styles.pageHeader}>
                    <InfopaceLogo height={30} width={70} />
                    <div className={styles.pageHeaderTitle}>LEADERSHIP STYLE &amp; ADAPTABILITY</div>
                  </div>

                  <div style={{ margin: "14px 0 12px" }}>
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
                      Reflection &amp; Action Plan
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
                      {isFirstLearningPage ? "My Learning from the Module" : "My Learning from the Module (Continued)"}
                    </h2>
                  </div>

                  <div>
                    {pageSections.map((sec) => (
                      <div key={sec.key} className={styles.reportLearningSection}>
                        <div className={styles.reportLearningTitle}>
                          {sec.title}
                        </div>

                        {sec.items.map((itemText, iIdx) => (
                          <div key={iIdx} className={styles.reportLearningRow}>
                            <div className={styles.reportLearningIndex}>
                              {iIdx + 1}
                            </div>
                            <div className={styles.reportLearningText}>
                              {itemText || "—"}
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>

                  {/* Pinned Footer */}
                  <div className={styles.pageFooterPinned}>
                    <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
                    <div className={`${styles.pageFooterNum} mono`}>
                      PAGE {String(pageNum).padStart(2, "0")} / {String(totalPages).padStart(2, "0")}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          );
        })}

        {/* ================= CLOSING PAGE: DISCLAIMER, PRIVACY AND TERMS ================= */}
        <DisclaimerPage
          pageNumber={4 + learningPages.length + 1}
          totalPages={totalPages}
          toolName="LEADERSHIP STYLE &amp; ADAPTABILITY"
        />

        {/* ================= CLOSING PAGE: ABOUT INFOPACE ================= */}
        <AboutInfopacePage
          pageNumber={4 + learningPages.length + 2}
          totalPages={totalPages}
          toolName="LEADERSHIP STYLE &amp; ADAPTABILITY"
        />

        {/* ================= CLOSING PAGE: THANK YOU ================= */}
        <ThankYouPage
          pageNumber={4 + learningPages.length + 3}
          totalPages={totalPages}
          toolName="LEADERSHIP STYLE &amp; ADAPTABILITY"
        />
      </div>
    </div>
  );
}
