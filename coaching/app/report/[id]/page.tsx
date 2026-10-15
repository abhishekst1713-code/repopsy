import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { TOOL_SUITE } from "@/lib/report/toolSuite";
import { CoverWave } from "@/components/report/CoverWave";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { ReportToolbar } from "./ReportToolbar";
import { PaceChartSvg } from "@/components/coaching/PaceChartSvg";
import { BOARD_POSITIONS, PHASES, CASES, LEARNING_SECTIONS, CaseChoice } from "@/lib/coaching/content";
import { CoachingScoreResult } from "@/lib/coaching/scoring";
import { DisclaimerPage } from "@/components/report/closing/DisclaimerPage";
import { AboutInfopacePage } from "@/components/report/closing/AboutInfopacePage";
import { ThankYouPage } from "@/components/report/closing/ThankYouPage";
import styles from "./page.module.css";

interface PageProps {
  params: Promise<{ id: string }>;
}

interface CaseItem {
  id: number;
  name: string;
  text: string;
  choice: CaseChoice;
  label: string;
  justification: string;
}

interface LearningItem {
  key: "lp" | "kd" | "sd";
  step: string | null;
  prompt: string | null;
  title: string;
  responses: string[];
}

type FlowItem =
  | { type: "cases-header"; height: number }
  | { type: "case-card"; item: CaseItem; height: number }
  | { type: "learning-header"; height: number }
  | { type: "learning-section"; item: LearningItem; height: number };

// Helper to render an SVG number board for the report
// Stacking order: next on top, unfound (lower above higher), found at bottom
function ReportBoardSvg({
  title = "The board (same in both phases)",
  foundCount,
  pathColor = "#0D2B52",
  width = 686,
  height = 386,
  label,
  labelColor,
  marginBottom = "10px",
}: {
  title?: string;
  foundCount: number;
  pathColor?: string;
  width?: number;
  height?: number;
  label?: string;
  labelColor?: string;
  marginBottom?: string;
}) {
  // Stacking order: next on top (1000), unfound lower numbers above higher ones (500 + (60 - num)), found at bottom (100 + (60 - num))
  const getReportNumberZIndex = (num: number, found: number): number => {
    const nextNum = found < 60 ? found + 1 : -1;
    if (num === nextNum) return 1000;
    if (num > found) return 500 + (60 - num);
    return 100 + (60 - num);
  };

  // Build dashed path connecting found numbers 1..foundCount
  let pathD = "";
  for (let num = 1; num <= foundCount; num++) {
    const pos = BOARD_POSITIONS[num - 1];
    if (!pos) continue;
    const px = (pos[0] / 100) * width;
    const py = (pos[1] / 100) * height;
    if (num === 1) {
      pathD += `M ${px.toFixed(1)} ${py.toFixed(1)}`;
    } else {
      pathD += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
    }
  }

  // Sort numbers 1..60 by z-index ascending so higher z-index is rendered later (on top in SVG)
  const numbers = Array.from({ length: 60 }, (_, i) => i + 1).sort(
    (a, b) => getReportNumberZIndex(a, foundCount) - getReportNumberZIndex(b, foundCount)
  );

  return (
    <div style={{ width: "100%", marginBottom }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: "5px",
        }}
      >
        <div
          style={{
            fontSize: "12px",
            fontWeight: 700,
            color: "#0f172a",
          }}
        >
          {title}
        </div>
        {label && (
          <div
            className="mono"
            style={{
              fontSize: "10.5px",
              fontWeight: 600,
              color: labelColor || "#64748b",
            }}
          >
            {label}
          </div>
        )}
      </div>

      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{
          display: "block",
          width: "100%",
          height: "auto",
          maxHeight: `${height}px`,
          background: "#fafafa",
          border: "1.5px solid #cbd5e1",
          borderRadius: "10px",
          overflow: "hidden",
        }}
      >
        {/* Dashed path connecting found numbers */}
        {foundCount >= 2 && (
          <path
            d={pathD}
            fill="none"
            stroke={pathColor}
            strokeWidth="2"
            strokeDasharray="6,4"
          />
        )}

        {/* 60 numbers rendered in stacking order */}
        {numbers.map((num) => {
          const pos = BOARD_POSITIONS[num - 1];
          if (!pos) return null;
          const cx = (pos[0] / 100) * width;
          const cy = (pos[1] / 100) * height;
          const isFound = num <= foundCount;
          const isNext = num === foundCount + 1 && foundCount < 60;

          return (
            <g key={num} transform={`translate(${cx}, ${cy})`}>
              <circle
                r="11"
                fill={isFound ? "#0D2B52" : "#ffffff"}
                stroke={isFound ? "#0D2B52" : isNext ? pathColor : "rgba(0,0,0,0.2)"}
                strokeWidth={isNext ? "2" : "1"}
              />
              <text
                y="3.5"
                textAnchor="middle"
                fill={isFound ? "#ffffff" : "#1e293b"}
                fontSize={num < 10 ? "10px" : "9.5px"}
                fontFamily="Inter, -apple-system, sans-serif"
                fontWeight="600"
              >
                {num}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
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
      .from("assessment_coaching")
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

  const scoreData = (assessment.scores || {}) as CoachingScoreResult;
  const p1Time = scoreData.p1Formatted || "Time out";
  const p2Time = scoreData.p2Formatted || "Time out";
  const p1Found = scoreData.p1Found ?? (scoreData.p1Complete ? 60 : 0);
  const p2Found = scoreData.p2Found ?? (scoreData.p2Complete ? 60 : 0);
  const resultSentence = scoreData.resultSentence || "";

  // Pace data and incomplete phase tracking
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawAnswers = (assessment.answers || {}) as Record<string, any>;
  const p1FoundTimes = (rawAnswers.phase1?.foundTimes as number[] | undefined) || null;
  const p2FoundTimes = (rawAnswers.phase2?.foundTimes as number[] | undefined) || null;
  const hasPaceData =
    (Array.isArray(p1FoundTimes) && p1FoundTimes.length > 0) ||
    (Array.isArray(p2FoundTimes) && p2FoundTimes.length > 0);

  const bothComplete = scoreData.p1Complete && scoreData.p2Complete;
  let reportFoundCount = 60;
  let showPhaseIncomplete = false;
  let incompleteLabel = "";

  if (!bothComplete) {
    showPhaseIncomplete = true;
    if (!scoreData.p1Complete && scoreData.p2Complete) {
      reportFoundCount = p1Found;
      incompleteLabel = `Phase 1: ${p1Found} / 60`;
    } else if (scoreData.p1Complete && !scoreData.p2Complete) {
      reportFoundCount = p2Found;
      incompleteLabel = `Phase 2: ${p2Found} / 60`;
    } else {
      const pNum = p2Found > p1Found ? 2 : 1;
      reportFoundCount = pNum === 2 ? p2Found : p1Found;
      incompleteLabel = `Phase ${pNum}: ${reportFoundCount} / 60`;
    }
  }

  const savedCases = scoreData.cases || {};
  const caseItems: CaseItem[] = CASES.map((c) => {
    const entry = savedCases[String(c.id)] || savedCases[c.id] || {};
    return {
      id: c.id,
      name: c.name,
      text: c.text,
      choice: entry.choice || "c",
      label:
        entry.label ||
        (entry.choice === "c"
          ? "Coaching"
          : entry.choice === "s"
          ? "Counseling"
          : "Both"),
      justification: entry.justification || "",
    };
  });

  const rawLearning = assessment.answers?.learning || {};
  const learningSections: LearningItem[] = LEARNING_SECTIONS.map((sec) => {
    const list = rawLearning[sec.key] || [];
    return {
      key: sec.key,
      step: sec.step,
      prompt: sec.prompt,
      title: sec.title,
      responses: [list[0] || "", list[1] || "", list[2] || ""],
    };
  });

  const completionDate =
    assessment.completed_at || assessment.created_at || new Date().toISOString();
  const formattedDate = new Date(completionDate).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // ============================================================
  // Deterministic Height-Based Pagination for Flowing Pages
  // ============================================================
  const allFlowItems: FlowItem[] = [];

  // 1. Cases Header
  allFlowItems.push({
    type: "cases-header",
    height: 110,
  });

  // 2. 5 Case Cards
  for (const c of caseItems) {
    const lines = Math.ceil((c.justification?.length || 0) / 100) || 1;
    const estHeight = 145 + lines * 21;
    allFlowItems.push({
      type: "case-card",
      item: c,
      height: estHeight,
    });
  }

  // 3. Learning Header
  allFlowItems.push({
    type: "learning-header",
    height: 60,
  });

  // 4. 3 Learning Sections
  for (const sec of learningSections) {
    let respLinesTotal = 0;
    for (const r of sec.responses) {
      respLinesTotal += Math.ceil((r?.length || 0) / 100) || 1;
    }
    const estHeight = 85 + sec.responses.length * 36 + respLinesTotal * 20;
    allFlowItems.push({
      type: "learning-section",
      item: sec,
      height: estHeight,
    });
  }

  // Pack items into pages (usable height ~900px)
  const PAGE_USABLE_HEIGHT = 900;
  const flowPages: FlowItem[][] = [];
  let currentGroup: FlowItem[] = [];
  let currentHeight = 0;

  for (const item of allFlowItems) {
    if (currentGroup.length === 0) {
      currentGroup.push(item);
      currentHeight = item.height;
    } else if (currentHeight + item.height + 18 <= PAGE_USABLE_HEIGHT) {
      currentGroup.push(item);
      currentHeight += item.height + 18;
    } else {
      flowPages.push(currentGroup);
      currentGroup = [item];
      currentHeight = item.height;
    }
  }
  if (currentGroup.length > 0) {
    flowPages.push(currentGroup);
  }

  // Determine which page number "My learning" starts on
  let learningStartPage = 4;
  for (let pIdx = 0; pIdx < flowPages.length; pIdx++) {
    const pageItems = flowPages[pIdx];
    if (pageItems.some((it) => it.type === "learning-header" || it.type === "learning-section")) {
      learningStartPage = 4 + pIdx;
      break;
    }
  }

  const flowPageCount = flowPages.length;
  // Total pages: Page 1 (Cover), Page 2 (Suite), Page 3 (Number Exercise), flowPages, Disclaimer, About, Thank You
  const totalPages = 3 + flowPageCount + 3;
  const disclaimerPageNum = 4 + flowPageCount;
  const aboutPageNum = 5 + flowPageCount;
  const thankYouPageNum = 6 + flowPageCount;

  const tocItems = [
    {
      page: 3,
      title: "Number exercise: two timed phases, speed comparison and board paths",
    },
    {
      page: 4,
      title: "Case studies for coaching or counseling: scenarios & justifications",
    },
    {
      page: learningStartPage,
      title: "My learning from the module: key learning points, keep doing and stop doing",
    },
    {
      page: disclaimerPageNum,
      title: "Disclaimer, Privacy and Terms",
    },
    {
      page: aboutPageNum,
      title: "About Infopace and company overview",
    },
    {
      page: thankYouPageNum,
      title: "Thank you and contact information",
    },
  ];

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
            <div className={`${styles.coverTitlePrimary} serif`}>Coaching: Telling</div>
            <div className={`${styles.coverTitleAccent} serif`}>vs Coaching</div>
            <div className={styles.coverSubtitle}>Workshop exercise report</div>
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
              <div style={{ marginBottom: "12px" }}>
                <InfopaceLogo height={30} width={70} />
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
                  const isCurrent = tool.slug === "coaching";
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
                  <div key={item.title} className={styles.suiteTocItem}>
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

        {/* ================= PAGE 3: NUMBER EXERCISE ================= */}
        <section className={`report-page ${styles.page}`}>
          <div
            className={styles.pageInner}
            style={{
              padding: "26px 54px 22px",
              display: "flex",
              flexDirection: "column",
              height: "100%",
              boxSizing: "border-box",
            }}
          >
            {/* Header */}
            <div className={styles.pageHeader}>
              <InfopaceLogo height={26} width={62} />
              <div className={styles.pageHeaderTitle}>Coaching: Telling vs Coaching</div>
            </div>

            <div style={{ margin: "8px 0 10px" }}>
              <div
                className={`${styles.eyebrow} mono`}
                style={{
                  fontSize: "9px",
                  color: "#1d4ed8",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: ".12em",
                  marginBottom: "2px",
                }}
              >
                Part 1 · Timed Number Exercise
              </div>
              <h2
                className="serif"
                style={{
                  fontSize: "22px",
                  fontWeight: 700,
                  color: "#0f172a",
                  marginBottom: "2px",
                }}
              >
                Number Exercise Results
              </h2>
              <p style={{ fontSize: "10.5px", color: "#64748b", margin: 0, lineHeight: 1.4 }}>
                Comparing performance when executing independently versus when guided by coaching cues.
              </p>
            </div>

            {/* Time Cards & Result Sentence */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "12px",
                marginBottom: "8px",
              }}
            >
              <div
                style={{
                  background: "#f8fafc",
                  border: "1.5px solid #cbd5e1",
                  borderRadius: "10px",
                  padding: "8px 14px",
                  textAlign: "center",
                }}
              >
                <div
                  className="mono"
                  style={{
                    fontSize: "9.5px",
                    fontWeight: 700,
                    color: "#64748b",
                    textTransform: "uppercase",
                    letterSpacing: ".1em",
                    marginBottom: "2px",
                  }}
                >
                  Phase 1 — Telling
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: "26px",
                    fontWeight: 700,
                    color: p1Time === "Time out" ? "#dc2626" : "#0f172a",
                    lineHeight: 1.15,
                  }}
                >
                  {p1Time}
                </div>
                <div style={{ fontSize: "10.5px", color: "#64748b", marginTop: "1px" }}>
                  {p1Found} / 60 found
                </div>
              </div>

              <div
                style={{
                  background: "#f8fafc",
                  border: "1.5px solid #cbd5e1",
                  borderRadius: "10px",
                  padding: "8px 14px",
                  textAlign: "center",
                }}
              >
                <div
                  className="mono"
                  style={{
                    fontSize: "9.5px",
                    fontWeight: 700,
                    color: "#64748b",
                    textTransform: "uppercase",
                    letterSpacing: ".1em",
                    marginBottom: "2px",
                  }}
                >
                  Phase 2 — Coaching
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: "26px",
                    fontWeight: 700,
                    color: p2Time === "Time out" ? "#dc2626" : "#16a34a",
                    lineHeight: 1.15,
                  }}
                >
                  {p2Time}
                </div>
                <div style={{ fontSize: "10.5px", color: "#64748b", marginTop: "1px" }}>
                  {p2Found} / 60 found
                </div>
              </div>
            </div>

            {/* Result Sentence Box */}
            <div
              style={{
                background: "linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)",
                border: "1.5px solid #bfdbfe",
                borderRadius: "10px",
                padding: "8px 14px",
                marginBottom: "8px",
              }}
            >
              <div
                style={{
                  fontSize: "11.5px",
                  fontWeight: 600,
                  color: "#1e3a8a",
                  lineHeight: 1.45,
                }}
              >
                {resultSentence}
              </div>
            </div>

            {/* Middle Section: Pace Chart layout or Fallback Two Stacked Boards */}
            {hasPaceData ? (
              <>
                {/* ONE board, full content width, aspect 16:9, stacking order from A */}
                <ReportBoardSvg
                  title="The board (same in both phases)"
                  foundCount={reportFoundCount}
                  pathColor="#0D2B52"
                  width={686}
                  height={386}
                  label={showPhaseIncomplete ? incompleteLabel : undefined}
                  labelColor="#dc2626"
                  marginBottom="8px"
                />

                {/* "Your pace" chart (takes all remaining height on the page, min 220px) */}
                <PaceChartSvg
                  p1FoundTimes={p1FoundTimes}
                  p2FoundTimes={p2FoundTimes}
                  p1Secs={scoreData.p1Secs}
                  p2Secs={scoreData.p2Secs}
                  p1Complete={scoreData.p1Complete}
                  p2Complete={scoreData.p2Complete}
                  p1Formatted={p1Time}
                  p2Formatted={p2Time}
                  width={686}
                  height={290}
                  style={{
                    flex: "1 1 auto",
                    minHeight: "220px",
                    marginBottom: "8px",
                  }}
                />
              </>
            ) : (
              <>
                {/* Fallback for old attempts without foundTimes: two boards stacked vertically sharing remaining height equally */}
                <ReportBoardSvg
                  title="Phase 1 Path (Telling)"
                  foundCount={p1Found}
                  pathColor="#94a3b8"
                  width={686}
                  height={356}
                  label={`${p1Found} / 60 found`}
                  marginBottom="8px"
                />

                <ReportBoardSvg
                  title="Phase 2 Path (Coaching)"
                  foundCount={p2Found}
                  pathColor="#16a34a"
                  width={686}
                  height={356}
                  label={`${p2Found} / 60 found`}
                  labelColor="#16a34a"
                  marginBottom="8px"
                />
              </>
            )}

            {/* "How the exercise works" box directly below (no gap pushed to the bottom) */}
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "8px 14px",
                marginBottom: "8px",
              }}
            >
              <div
                className="mono"
                style={{
                  fontSize: "9px",
                  fontWeight: 700,
                  color: "#1e40af",
                  textTransform: "uppercase",
                  letterSpacing: ".1em",
                  marginBottom: "3px",
                }}
              >
                How the exercise works
              </div>
              <div style={{ fontSize: "10.5px", color: "#334155", lineHeight: 1.5 }}>
                <div>
                  <strong>{PHASES[1].name}: </strong>
                  {PHASES[1].instruction}
                </div>
                <div style={{ marginTop: "2px" }}>
                  <strong>{PHASES[2].name}: </strong>
                  {PHASES[2].instruction}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className={styles.pageFooter} style={{ marginTop: "auto", paddingTop: "4px" }}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 03 / {String(totalPages).padStart(2, "0")}
              </div>
            </div>
          </div>
        </section>

        {/* ================= FLOWING PAGES: CASE STUDIES & MY LEARNING ================= */}
        {flowPages.map((pageItems, pIdx) => {
          const currentPageNum = 4 + pIdx;
          const formattedPageNum = `PAGE ${String(currentPageNum).padStart(2, "0")} / ${String(
            totalPages
          ).padStart(2, "0")}`;

          return (
            <section key={currentPageNum} className={`report-page ${styles.page}`}>
              <div
                className={styles.pageInner}
                style={{
                  padding: "36px 54px 30px",
                  display: "flex",
                  flexDirection: "column",
                  height: "100%",
                  boxSizing: "border-box",
                }}
              >
                {/* Header */}
                <div className={styles.pageHeader}>
                  <InfopaceLogo height={28} width={65} />
                  <div className={styles.pageHeaderTitle}>Coaching: Telling vs Coaching</div>
                </div>

                {/* Content Items on this page */}
                <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginTop: "12px" }}>
                  {pageItems.map((item) => {
                    if (item.type === "cases-header") {
                      return (
                        <div key="cases-hdr" style={{ marginBottom: "6px" }}>
                          <div
                            className={`${styles.eyebrow} mono`}
                            style={{
                              fontSize: "9.5px",
                              color: "#1d4ed8",
                              fontWeight: 700,
                              textTransform: "uppercase",
                              letterSpacing: ".12em",
                              marginBottom: "3px",
                            }}
                          >
                            Part 2 · Case Studies
                          </div>
                          <h2
                            className="serif"
                            style={{
                              fontSize: "22px",
                              fontWeight: 700,
                              color: "#0f172a",
                              marginBottom: "6px",
                            }}
                          >
                            Case Studies for Coaching or Counseling
                          </h2>
                          <div
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #e2e8f0",
                              borderRadius: "8px",
                              padding: "8px 12px",
                              fontSize: "11.5px",
                              color: "#475569",
                              lineHeight: 1.5,
                            }}
                          >
                            <strong>Directions: </strong>
                            Specify what you feel is required: counseling, coaching or both. Be prepared to justify your answer.
                          </div>
                        </div>
                      );
                    }

                    if (item.type === "case-card") {
                      const c = item.item;
                      const chipBg =
                        c.choice === "c"
                          ? "#eff6ff"
                          : c.choice === "s"
                          ? "#f0fdf4"
                          : "#faf5ff";
                      const chipBorder =
                        c.choice === "c"
                          ? "#bfdbfe"
                          : c.choice === "s"
                          ? "#bbf7d0"
                          : "#e9d5ff";
                      const chipColor =
                        c.choice === "c"
                          ? "#1e40af"
                          : c.choice === "s"
                          ? "#15803d"
                          : "#7e22ce";

                      return (
                        <div
                          key={`case-${c.id}`}
                          style={{
                            background: "#ffffff",
                            border: "1.5px solid #e2e8f0",
                            borderRadius: "10px",
                            padding: "14px 18px",
                            boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              marginBottom: "6px",
                            }}
                          >
                            <div>
                              <span
                                className="mono"
                                style={{
                                  fontSize: "10px",
                                  fontWeight: 700,
                                  color: "#64748b",
                                  textTransform: "uppercase",
                                  marginRight: "8px",
                                }}
                              >
                                Case {c.id}
                              </span>
                              <span style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a" }}>
                                {c.name}
                              </span>
                            </div>

                            <span
                              style={{
                                background: chipBg,
                                border: `1px solid ${chipBorder}`,
                                color: chipColor,
                                padding: "2px 10px",
                                borderRadius: "12px",
                                fontSize: "11px",
                                fontWeight: 700,
                              }}
                            >
                              {c.label}
                            </span>
                          </div>

                          <div
                            style={{
                              fontSize: "12px",
                              lineHeight: 1.5,
                              color: "#64748b",
                              marginBottom: "8px",
                            }}
                          >
                            {c.text}
                          </div>

                          <div
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #f1f5f9",
                              borderRadius: "6px",
                              padding: "8px 12px",
                            }}
                          >
                            <div
                              className="mono"
                              style={{
                                fontSize: "9.5px",
                                fontWeight: 700,
                                color: "#475569",
                                textTransform: "uppercase",
                                letterSpacing: ".06em",
                                marginBottom: "4px",
                              }}
                            >
                              Justification
                            </div>
                            <div
                              style={{
                                fontSize: "12.5px",
                                lineHeight: 1.55,
                                color: "#1e293b",
                                whiteSpace: "pre-wrap",
                                wordBreak: "break-word",
                              }}
                            >
                              {c.justification}
                            </div>
                          </div>
                        </div>
                      );
                    }

                    if (item.type === "learning-header") {
                      return (
                        <div key="learning-hdr" style={{ marginTop: "6px", marginBottom: "4px" }}>
                          <div
                            className={`${styles.eyebrow} mono`}
                            style={{
                              fontSize: "9.5px",
                              color: "#1d4ed8",
                              fontWeight: 700,
                              textTransform: "uppercase",
                              letterSpacing: ".12em",
                              marginBottom: "3px",
                            }}
                          >
                            Part 3 · Reflections
                          </div>
                          <h2
                            className="serif"
                            style={{
                              fontSize: "22px",
                              fontWeight: 700,
                              color: "#0f172a",
                              marginBottom: "3px",
                            }}
                          >
                            My Learning from the Module
                          </h2>
                          <p style={{ fontSize: "11px", color: "#64748b", margin: 0 }}>
                            Three significant observations and behavioural commitments recorded after the module.
                          </p>
                        </div>
                      );
                    }

                    if (item.type === "learning-section") {
                      const sec = item.item;
                      return (
                        <div
                          key={`learn-${sec.key}`}
                          style={{
                            background: "#ffffff",
                            border: "1.5px solid #e2e8f0",
                            borderRadius: "10px",
                            padding: "14px 18px",
                            boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                          }}
                        >
                          <div style={{ marginBottom: "10px" }}>
                            {sec.step && (
                              <div
                                className="mono"
                                style={{
                                  fontSize: "9.5px",
                                  fontWeight: 700,
                                  color: "#1e40af",
                                  textTransform: "uppercase",
                                  letterSpacing: ".08em",
                                  marginBottom: "2px",
                                }}
                              >
                                {sec.step}
                              </div>
                            )}
                            <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#0f172a" }}>
                              {sec.title}
                            </div>
                            {sec.prompt && (
                              <div style={{ fontSize: "11.5px", color: "#64748b", marginTop: "2px" }}>
                                {sec.prompt}
                              </div>
                            )}
                          </div>

                          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                            {sec.responses.map((resp, rIdx) => (
                              <div
                                key={rIdx}
                                style={{
                                  background: "#f8fafc",
                                  border: "1px solid #f1f5f9",
                                  borderRadius: "6px",
                                  padding: "6px 12px",
                                }}
                              >
                                <div
                                  className="mono"
                                  style={{
                                    fontSize: "9px",
                                    fontWeight: 700,
                                    color: "#64748b",
                                    textTransform: "uppercase",
                                    letterSpacing: ".06em",
                                    marginBottom: "2px",
                                  }}
                                >
                                  Response {rIdx + 1}
                                </div>
                                <div
                                  style={{
                                    fontSize: "12px",
                                    lineHeight: 1.5,
                                    color: "#1e293b",
                                    whiteSpace: "pre-wrap",
                                    wordBreak: "break-word",
                                  }}
                                >
                                  {resp}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }

                    return null;
                  })}
                </div>

                {/* Footer */}
                <div className={styles.pageFooter} style={{ marginTop: "auto", paddingTop: "12px" }}>
                  <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
                  <div className={`${styles.pageFooterNum} mono`}>{formattedPageNum}</div>
                </div>
              </div>
            </section>
          );
        })}

        {/* ================= CLOSING PAGES ================= */}
        <DisclaimerPage
          pageNumber={disclaimerPageNum}
          totalPages={totalPages}
          toolName="Coaching: Telling vs Coaching"
        />

        <AboutInfopacePage
          pageNumber={aboutPageNum}
          totalPages={totalPages}
          toolName="Coaching: Telling vs Coaching"
        />

        <ThankYouPage
          pageNumber={thankYouPageNum}
          totalPages={totalPages}
          toolName="Coaching: Telling vs Coaching"
        />
      </div>
    </div>
  );
}

