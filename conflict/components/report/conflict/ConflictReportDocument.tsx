// Single source of truth for the Conflict Resolution PDF report body.
// Rendered both by the real report route (app/report/[id]/page.tsx, with
// authenticated Supabase data) and by the preview/testing route
// (app/dev-preview/conflict/[scenario]/page.tsx, with mock data) so both
// paths always produce byte-identical markup for the same inputs.
//
// STRICT PAGE PRESERVATION: Page 1 (cover) and the final 3 pages (disclaimer,
// about Infopace, thank you) are preserved exactly as the original report
// rendered them. Page 2 (tool suite) is preserved, with its former
// "how to read this report" index split out onto its own page 3 (a
// data-driven index, not hand-authored design) so the two ideas don't share
// one page. Pages 4-12 are the redesigned middle content, at the larger,
// more readable type used throughout the report. Executive Insights and
// Response Patterns each need two pages' worth of room at that type scale
// (so neither the development-priority callout nor the last pattern card
// clips against the page boundary) — rather than shrinking the type to force
// a fit, each is split across two pages instead. The total page count is 15.
import { CoverWave } from "@/components/report/CoverWave";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { TOOL_SUITE } from "@/lib/report/toolSuite";
import { DisclaimerPage } from "@/components/report/closing/DisclaimerPage";
import { AboutInfopacePage } from "@/components/report/closing/AboutInfopacePage";
import { ThankYouPage } from "@/components/report/closing/ThankYouPage";
import type { ConflictScores } from "@/lib/conflict/scoring";
import { CONFLICT_ORDER, type ConflictIntention } from "@/lib/conflict/scoreKey";
import { CONFLICT_STATEMENTS } from "@/lib/conflict/questions";
import { buildConflictInsights } from "@/lib/conflict/insights";
import { RadarChart } from "./RadarChart";
import styles from "@/app/report/[id]/page.module.css";

export interface ConflictReportDocumentProps {
  fullName: string;
  organization?: string | null;
  designation?: string | null;
  completionDateIso: string;
  scores: ConflictScores;
}

const TOTAL_PAGES = 15;

export function ConflictReportDocument({
  fullName,
  organization,
  designation,
  completionDateIso,
  scores,
}: ConflictReportDocumentProps) {
  const totals =
    scores.totals ||
    ({
      Competing: 0,
      Collaborating: 0,
      Avoiding: 0,
      Accommodating: 0,
      Compromising: 0,
    } as Record<ConflictIntention, number>);
  const primaryStyles = scores.primaryStyles || [];
  const primaryText = scores.primaryText || "";

  const formattedDate = new Date(completionDateIso).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const tocItems = [
    { page: 1, title: "Cover & participant details" },
    { page: 2, title: "Our Psychometric Tool Suite" },
    { page: 3, title: "Table of Contents" },
    { page: 4, title: "Executive Insights" },
    { page: 5, title: "Executive Insights — Practical Implications" },
    { page: 6, title: "Score & Question Analysis" },
    { page: 7, title: "Question-Level Breakdown" },
    { page: 8, title: "Behavioural Interpretation" },
    { page: 9, title: "Style-by-Style Interpretation" },
    { page: 10, title: "Response Patterns & Deeper Insights" },
    { page: 11, title: "Response Patterns & Deeper Insights (continued)" },
    { page: 12, title: "Workplace Application & Development Plan" },
    { page: 13, title: "Disclaimer, Privacy and Terms" },
    { page: 14, title: "About Infopace Management" },
    { page: 15, title: "Thank you and contact information" },
  ];

  const statementMap = new Map<number, string>();
  for (const item of CONFLICT_STATEMENTS) {
    statementMap.set(item.id, item.text);
  }

  const insights = buildConflictInsights(scores, statementMap);
  const { executiveSummary, styleNarratives, patterns, workplace } = insights;

  const rankedProfile = insights.profile; // sorted by rank

  return (
    <>
      {/* ================= PAGE 1: COVER (PRESERVED) ================= */}
      <section className={`report-page ${styles.page} ${styles.coverPage}`}>
        <div className={styles.coverTop}>
          <div style={{ marginBottom: "28px" }}>
            <InfopaceLogo height={44} width={103} />
          </div>
          <div className={`${styles.coverEyebrow} mono`}>Psychometric report</div>
          <div className={`${styles.coverTitlePrimary} serif`}>Conflict</div>
          <div className={`${styles.coverTitleAccent} serif`}>Resolution</div>
          <div className={styles.coverSubtitle}>Primary conflict-handling intention report</div>
        </div>

        <div className={styles.coverWaveWrapper}>
          <CoverWave width="100%" height="100%" />
        </div>

        <div className={styles.coverBottom}>
          <div className={`${styles.coverMeta} mono`}>
            Prepared for {fullName}
            <br />
            {organization && <span>{organization} · </span>}
            {designation && <span>{designation} · </span>}
            Completed {formattedDate}
            <br />
            By Infopace Management Pvt. Ltd.
          </div>
          <div className={`${styles.coverYear} mono`}>{new Date().getFullYear()}</div>
        </div>
      </section>

      {/* ================= PAGE 2: OUR PSYCHOMETRIC TOOL SUITE (PRESERVED) ================= */}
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
              Infopace&apos;s psychometric tools help individuals and teams understand how they manage, lead, sell,
              negotiate and decide. Each tool focuses on one area of workplace behaviour. The suite includes the
              following nine tools:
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
                  <div key={tool.slug} className={`${styles.suiteRow} ${isCurrent ? styles.suiteRowCurrent : ""}`}>
                    <div className={styles.suiteBar} style={{ backgroundColor: tool.color }} />
                    <div className={styles.suiteBody}>
                      <div className={styles.suiteHeader}>
                        <span className={styles.suiteName}>{tool.name}</span>
                        {isCurrent && <span className={`${styles.suiteTag} mono`}>This report</span>}
                      </div>
                      <p className={styles.suiteDesc}>{tool.description}</p>
                      <div className={styles.suiteMeta}>{tool.meta}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={styles.pageFooter} style={{ marginTop: "auto", paddingTop: "8px" }}>
            <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
            <div className={`${styles.pageFooterNum} mono`}>
              PAGE 02 / {String(TOTAL_PAGES).padStart(2, "0")}
            </div>
          </div>
        </div>
      </section>

      {/* ================= PAGE 3: TABLE OF CONTENTS ================= */}
      <section className={`report-page ${styles.page}`}>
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
              Contents
            </div>

            <h2
              className={`${styles.pageHeading} serif`}
              style={{ fontSize: "28px", fontWeight: 700, color: "#061228", marginBottom: "6px" }}
            >
              Table of Contents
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
              A guide to the structure of your conflict resolution report.
            </p>
          </div>

          <div className={styles.tocTable}>
            <div className={`${styles.tocHeaderRow} mono`}>
              <span>Section</span>
              <span>Page</span>
            </div>
            {tocItems.map((item, i) => (
              <div key={item.page} className={styles.tocRow}>
                <span>
                  {String(i + 1).padStart(2, "0")} / {item.title}
                </span>
                <span className="mono">{String(item.page).padStart(2, "0")}</span>
              </div>
            ))}
          </div>

          <div className={styles.pageFooter} style={{ marginTop: "auto", paddingTop: "8px" }}>
            <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
            <div className={`${styles.pageFooterNum} mono`}>
              PAGE 03 / {String(TOTAL_PAGES).padStart(2, "0")}
            </div>
          </div>
        </div>
      </section>

      {/* ================= PAGE 4: EXECUTIVE INSIGHTS ================= */}
      <section className={`report-page ${styles.page}`}>
        <div className={styles.pageInnerFixed}>
          <div className={styles.pageContentArea}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={30} width={70} />
              <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
            </div>

            <div style={{ margin: "14px 0 4px" }}>
              <div className={`${styles.midEyebrow} mono`}>Executive Summary</div>
              <h2 className={`${styles.midHeading} serif`}>Executive Insights</h2>
            </div>

            <div className={styles.pageBodyCenter}>
              <div className={styles.headlineCard}>
                <div className={styles.headlineTitle}>{executiveSummary.headline}</div>
                <div className={styles.headlineSub}>{executiveSummary.subhead}</div>
              </div>

              <div
                className="mono"
                style={{
                  fontSize: "9.5px",
                  fontWeight: 700,
                  letterSpacing: ".08em",
                  textTransform: "uppercase",
                  color: "#64748b",
                  marginBottom: "6px",
                }}
              >
                Key findings, grounded in your answers
              </div>
              <div className={styles.findingsPanel}>
                {executiveSummary.keyFindings.map((f, i) => (
                  <div key={i} className={styles.findingItem}>
                    <div className={styles.findingIdx}>{i + 1}</div>
                    <div className={styles.findingText}>{f}</div>
                  </div>
                ))}
              </div>

              <div className={styles.twoColCards}>
                <div className={`${styles.insightCard} ${styles.insightCardStrength}`}>
                  <div className={`${styles.insightCardLabel} ${styles.insightCardLabelStrength}`}>
                    Most relevant strength
                  </div>
                  <div className={styles.insightCardText}>{executiveSummary.strength.text}</div>
                </div>
                <div className={`${styles.insightCard} ${styles.insightCardTradeoff}`}>
                  <div className={`${styles.insightCardLabel} ${styles.insightCardLabelTradeoff}`}>
                    Related trade-off
                  </div>
                  <div className={styles.insightCardText}>{executiveSummary.tradeoff.text}</div>
                </div>
              </div>
            </div>

            <div className={styles.pageFooterPinned}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 04 / {String(TOTAL_PAGES).padStart(2, "0")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PAGE 5: EXECUTIVE INSIGHTS — PRACTICAL IMPLICATIONS ================= */}
      <section className={`report-page ${styles.page}`}>
        <div className={styles.pageInnerFixed}>
          <div className={styles.pageContentArea}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={30} width={70} />
              <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
            </div>

            <div style={{ margin: "14px 0 4px" }}>
              <div className={`${styles.midEyebrow} mono`}>Executive Summary</div>
              <h2 className={`${styles.midHeading} serif`}>What This Means in Practice</h2>
            </div>

            <div className={styles.pageBodyCenter}>
              <div
                className="mono"
                style={{
                  fontSize: "9.5px",
                  fontWeight: 700,
                  letterSpacing: ".08em",
                  textTransform: "uppercase",
                  color: "#64748b",
                  margin: "10px 0 8px",
                }}
              >
                Practical implications across five everyday situations
              </div>
              <div className={styles.implicationsGrid}>
                {executiveSummary.implications.map((imp) => (
                  <div key={imp.label} className={styles.implicationItem}>
                    <div className={styles.implicationLabel}>{imp.label}</div>
                    <div className={styles.implicationText}>{imp.text}</div>
                  </div>
                ))}
              </div>

              <div className={styles.devPriorityCallout}>
                <div className={styles.devPriorityLabel}>Single most important development priority</div>
                <div className={styles.devPriorityText}>{executiveSummary.developmentPriority.text}</div>
              </div>
            </div>

            <div className={styles.pageFooterPinned}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 05 / {String(TOTAL_PAGES).padStart(2, "0")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PAGE 6: SCORE & QUESTION ANALYSIS ================= */}
      <section className={`report-page ${styles.page}`}>
        <div className={styles.pageInnerFixed}>
          <div className={styles.pageContentArea}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={30} width={70} />
              <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
            </div>

            <div style={{ margin: "14px 0 4px" }}>
              <div className={`${styles.midEyebrow} mono`}>Results &amp; Analysis</div>
              <h2 className={`${styles.midHeading} serif`}>Score &amp; Question Analysis</h2>
            </div>

            <div className={styles.pageBodyCenter}>
            <div
              className="mono"
              style={{
                fontSize: "10px",
                fontWeight: 700,
                color: "#64748b",
                textTransform: "uppercase",
                letterSpacing: ".08em",
                margin: "10px 0 4px",
              }}
            >
              Your five intention scores (scale 3–15)
            </div>
            <div className={styles.conflictBarsContainer} style={{ gap: "24px", marginBottom: "26px" }}>
                {CONFLICT_ORDER.map((intention) => {
                  const total = totals[intention] || 0;
                  const isTop = primaryStyles.includes(intention);
                  const pct = Math.max(0, Math.min(100, ((total - 3) / 12) * 100));
                  return (
                    <div key={intention} className={styles.conflictBarItem} style={{ gap: "8px" }}>
                      <div className={styles.conflictBarHeader} style={{ fontSize: "14px" }}>
                        <span style={{ fontWeight: isTop ? 700 : 500, color: isTop ? "#1a56db" : "#1e293b" }}>
                          {intention}
                        </span>
                        <span className="mono" style={{ fontWeight: 700, color: isTop ? "#1a56db" : "#334155" }}>
                          {total} / 15
                        </span>
                      </div>
                      <div className={styles.conflictBarTrack} style={{ height: "20px" }}>
                        <div
                          className={styles.conflictBarFill}
                          style={{
                            width: `${Math.max(4, pct)}%`,
                            background: isTop ? "linear-gradient(90deg, #1a56db, #2563eb)" : "#94a3b8",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div
                className="mono"
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  color: "#64748b",
                  textTransform: "uppercase",
                  letterSpacing: ".08em",
                  marginBottom: "6px",
                }}
              >
                Ranking and differences
              </div>
              <table className={styles.rankTable}>
                <thead>
                  <tr>
                    <th>Intention</th>
                    <th>Rank</th>
                    <th>Score / 15</th>
                    <th>% of max possible</th>
                    <th>Gap to leader</th>
                  </tr>
                </thead>
                <tbody>
                  {rankedProfile.map((p) => (
                    <tr key={p.intention} className={p.isPrimary ? styles.rankTopRow : undefined}>
                      <td>{p.intention}</td>
                      <td>{p.rank}</td>
                      <td>{p.total} / 15</td>
                      <td>{Math.round((p.total / 15) * 100)}%</td>
                      <td>{p.isPrimary ? "—" : `${rankedProfile[0].total - p.total} pt(s)`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ fontSize: "9.5px", color: "#94a3b8", marginTop: "6px" }}>
                &quot;% of max possible&quot; is the score as a share of the highest score this exercise allows (15) —
                not a population percentile.
              </div>
            </div>

            <div className={styles.pageFooterPinned}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 06 / {String(TOTAL_PAGES).padStart(2, "0")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PAGE 7: QUESTION-LEVEL BREAKDOWN ================= */}
      <section className={`report-page ${styles.page}`}>
        <div className={styles.pageInnerFixed}>
          <div className={styles.pageContentArea}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={30} width={70} />
              <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
            </div>

            <div style={{ margin: "14px 0 4px" }}>
              <div className={`${styles.midEyebrow} mono`}>Results &amp; Analysis</div>
              <h2 className={`${styles.midHeading} serif`}>Question-Level Breakdown</h2>
              <div style={{ fontSize: "10.5px", color: "#94a3b8", marginTop: "4px" }}>
                Every statement behind each of your five intention scores, grouped by style.
              </div>
            </div>

            <div className={styles.pageBodyCenter}>
              <div className={styles.qStyleGrid}>
                {CONFLICT_ORDER.map((intention, idx) => {
                  const isTop = primaryStyles.includes(intention);
                  const isLast = idx === CONFLICT_ORDER.length - 1;
                  const p = rankedProfile.find((x) => x.intention === intention)!;
                  return (
                    <div
                      key={intention}
                      className={`${styles.qStyleCard} ${isTop ? styles.qStyleCardTop : ""} ${
                        isLast ? styles.qStyleCardFull : ""
                      }`}
                    >
                      <div className={styles.qStyleHeader}>
                        <div className={styles.qStyleName}>{intention}</div>
                        <div className={styles.qStyleTotal}>{p.total}/15</div>
                      </div>
                      {p.items.map((it) => (
                        <div key={it.id} className={styles.qStatementRow}>
                          <div className={styles.qStatementFacet}>
                            Q{it.id} · {it.facet}
                          </div>
                          <div className={styles.qStatementValRow}>
                            <div className={styles.qStatementBarTrack}>
                              <div
                                className={styles.qStatementBarFill}
                                style={{ width: `${(it.rating / 5) * 100}%` }}
                              />
                            </div>
                            <div className={styles.qStatementVal}>{it.rating}/5</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={styles.pageFooterPinned}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 07 / {String(TOTAL_PAGES).padStart(2, "0")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PAGE 8: BEHAVIOURAL INTERPRETATION (RADAR OVERVIEW) =================
           Chart + legend sit in a centred row; the "reading this chart" caption runs full
           width underneath (not squeezed into a narrow third column), and the whole block
           is vertically centred in the page's available space (see .radarSection) so it
           uses the page proportionally instead of leaving a large empty gap underneath. */}
      <section className={`report-page ${styles.page}`}>
        <div className={styles.pageInnerFixed}>
          <div className={styles.pageContentArea}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={30} width={70} />
              <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
            </div>

            <div style={{ margin: "14px 0 4px" }}>
              <div className={`${styles.midEyebrow} mono`}>Interpretation</div>
              <h2 className={`${styles.midHeading} serif`}>Behavioural Interpretation</h2>
            </div>

            <div className={styles.radarSection}>
              <div className={styles.radarTopRow}>
                <RadarChart totals={totals} primaryStyles={primaryStyles} size={300} />
                <div className={styles.radarLegend}>
                  {CONFLICT_ORDER.map((intention, i) => {
                    const isTop = primaryStyles.includes(intention);
                    return (
                      <div key={intention} className={styles.radarLegendRow}>
                        <span
                          className={styles.radarLegendBadge}
                          style={{ background: isTop ? "#1a56db" : "#64748b" }}
                        >
                          {i + 1}
                        </span>
                        <span style={{ fontWeight: isTop ? 700 : 600, color: isTop ? "#1a56db" : "#334155" }}>
                          {intention}
                        </span>
                        <span className="mono" style={{ marginLeft: "auto", fontWeight: 700, color: "#0f172a" }}>
                          {totals[intention] || 0}/15
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className={styles.radarCaption}>
                <div className={styles.radarCaptionTitle}>Reading this chart</div>
                All five intentions are plotted on the same 0–15 scale (the true minimum per intention is 3, since
                each sums three statements rated at least 1). The further a point sits from the centre, the more
                you endorsed that intention&apos;s three statements. {primaryText}.
              </div>
            </div>

            <div className={styles.pageFooterPinned}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 08 / {String(TOTAL_PAGES).padStart(2, "0")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PAGE 9: STYLE-BY-STYLE INTERPRETATION ================= */}
      <section className={`report-page ${styles.page}`}>
        <div className={styles.pageInnerFixed}>
          <div className={styles.pageContentArea}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={30} width={70} />
              <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
            </div>

            <div style={{ margin: "14px 0 4px" }}>
              <div className={`${styles.midEyebrow} mono`}>Interpretation</div>
              <h2 className={`${styles.midHeading} serif`}>Style-by-Style Interpretation</h2>
            </div>

            <div className={styles.pageBodyCenter}>
              <div className={styles.behaviourGrid}>
                {styleNarratives.map((sn) => (
                  <div
                    key={sn.intention}
                    className={`${styles.behaviourCard} ${sn.isPrimary ? styles.behaviourCardTop : ""} ${
                      sn.isLowest && !sn.isPrimary ? styles.behaviourCardLowest : ""
                    } ${sn.intention === "Compromising" ? styles.behaviourCardFull : ""}`}
                  >
                    <div className={styles.behaviourCardHeader}>
                      <span className={styles.behaviourCardName}>{sn.intention}</span>
                      <span className={styles.behaviourCardScore}>{sn.total} / 15</span>
                    </div>
                    <div className={styles.behaviourBadgeRow}>
                      <span className={styles.behaviourBadge}>Rank {sn.rank} of 5</span>
                      {sn.isPrimary && <span className={styles.behaviourBadge}>Leading style</span>}
                      {sn.isLowest && (
                        <span className={`${styles.behaviourBadge} ${styles.behaviourBadgeLowest}`}>
                          Lowest style
                        </span>
                      )}
                    </div>
                    <div className={styles.behaviourMetaRow}>
                      <span className={styles.behaviourMetaLabel}>Strengths:</span>
                      {sn.strengths}
                    </div>
                    <div className={styles.behaviourMetaRow}>
                      <span className={styles.behaviourMetaLabel}>Limits:</span>
                      {sn.limits}
                    </div>
                    <div className={styles.behaviourMetaRow}>
                      <span className={styles.behaviourMetaLabel}>Useful when:</span>
                      {sn.contexts}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.pageFooterPinned}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 09 / {String(TOTAL_PAGES).padStart(2, "0")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PAGE 10: RESPONSE PATTERNS & DEEPER INSIGHTS ================= */}
      <section className={`report-page ${styles.page}`}>
        <div className={styles.pageInnerFixed}>
          <div className={styles.pageContentArea}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={30} width={70} />
              <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
            </div>

            <div style={{ margin: "14px 0 4px" }}>
              <div className={`${styles.midEyebrow} mono`}>Deeper Insights</div>
              <h2 className={`${styles.midHeading} serif`}>Response Patterns &amp; Deeper Insights</h2>
              <div style={{ fontSize: "10.5px", color: "#94a3b8", marginTop: "4px" }}>
                Observed patterns below are descriptive, drawn directly from your scores — not statistical
                findings or diagnoses.
              </div>
            </div>

            <div className={styles.pageBodyCenter}>
              <div className={styles.patternsList}>
                {patterns.slice(0, 2).map((p, i) => (
                  <div key={i} className={styles.patternCard}>
                    <div className={styles.patternTitle}>{p.title}</div>
                    <div className={styles.patternRow}>
                      <span className={styles.patternLabel}>Evidence</span>
                      {p.evidence}
                    </div>
                    <div className={styles.patternRow}>
                      <span className={styles.patternLabel}>Pattern</span>
                      {p.interpretation}
                    </div>
                    <div className={styles.patternRow}>
                      <span className={styles.patternLabel}>Alternative view</span>
                      {p.alternative}
                    </div>
                    <div className={styles.patternRow}>
                      <span className={styles.patternLabel}>At work</span>
                      {p.workplaceImplication}
                    </div>
                    <div className={styles.patternRow} style={{ marginBottom: 0 }}>
                      <span className={styles.patternLabel}>Reflect</span>
                      {p.reflectionQuestion}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.pageFooterPinned}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 10 / {String(TOTAL_PAGES).padStart(2, "0")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PAGE 11: RESPONSE PATTERNS & DEEPER INSIGHTS (CONTINUED) ================= */}
      <section className={`report-page ${styles.page}`}>
        <div className={styles.pageInnerFixed}>
          <div className={styles.pageContentArea}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={30} width={70} />
              <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
            </div>

            <div style={{ margin: "14px 0 4px" }}>
              <div className={`${styles.midEyebrow} mono`}>Deeper Insights</div>
              <h2 className={`${styles.midHeading} serif`}>Response Patterns &amp; Deeper Insights (continued)</h2>
            </div>

            <div className={styles.pageBodyCenter}>
              <div className={styles.patternsList}>
                {patterns.slice(2, 4).map((p, i) => (
                  <div key={i} className={styles.patternCard}>
                    <div className={styles.patternTitle}>{p.title}</div>
                    <div className={styles.patternRow}>
                      <span className={styles.patternLabel}>Evidence</span>
                      {p.evidence}
                    </div>
                    <div className={styles.patternRow}>
                      <span className={styles.patternLabel}>Pattern</span>
                      {p.interpretation}
                    </div>
                    <div className={styles.patternRow}>
                      <span className={styles.patternLabel}>Alternative view</span>
                      {p.alternative}
                    </div>
                    <div className={styles.patternRow}>
                      <span className={styles.patternLabel}>At work</span>
                      {p.workplaceImplication}
                    </div>
                    <div className={styles.patternRow} style={{ marginBottom: 0 }}>
                      <span className={styles.patternLabel}>Reflect</span>
                      {p.reflectionQuestion}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.pageFooterPinned}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 11 / {String(TOTAL_PAGES).padStart(2, "0")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PAGE 12: WORKPLACE APPLICATION & DEVELOPMENT PLAN ================= */}
      <section className={`report-page ${styles.page}`}>
        <div className={styles.pageInnerFixed}>
          <div className={styles.pageContentArea}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={30} width={70} />
              <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
            </div>

            <div style={{ margin: "14px 0 4px" }}>
              <div className={`${styles.midEyebrow} mono`}>Putting This to Work</div>
              <h2 className={`${styles.midHeading} serif`}>Workplace Application &amp; Development Plan</h2>
            </div>

            <div className={styles.scenarioBox}>{workplace.scenario}</div>

            <div className={styles.appTwoCol}>
              <div>
                <div className={styles.appListTitle}>Communication recommendations</div>
                <ul className={styles.appList}>
                  {workplace.communicationRecommendations.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className={styles.appListTitle}>Development priorities</div>
                <ul className={styles.appList}>
                  {workplace.developmentPriorities.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
                <div className={styles.appListTitle} style={{ marginTop: "8px" }}>
                  Reflection exercises
                </div>
                <ul className={styles.appList}>
                  {workplace.reflectionExercises.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className={styles.appListTitle}>30-day roadmap</div>
            <table className={styles.roadmapTable}>
              <thead>
                <tr>
                  <th style={{ width: "13%" }}>Week</th>
                  <th style={{ width: "17%" }}>Focus</th>
                  <th style={{ width: "42%" }}>Action</th>
                  <th style={{ width: "28%" }}>Observable progress indicator</th>
                </tr>
              </thead>
              <tbody>
                {workplace.roadmap.map((r) => (
                  <tr key={r.week}>
                    <td className={styles.roadmapWeek}>{r.week}</td>
                    <td>{r.focus}</td>
                    <td>{r.action}</td>
                    <td>{r.indicator}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className={styles.pageFooterPinned}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 12 / {String(TOTAL_PAGES).padStart(2, "0")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PAGE 13: DISCLAIMER, PRIVACY AND TERMS (PRESERVED) ================= */}
      <DisclaimerPage pageNumber={13} totalPages={TOTAL_PAGES} toolName="CONFLICT RESOLUTION" />

      {/* ================= PAGE 14: ABOUT INFOPACE (PRESERVED) ================= */}
      <AboutInfopacePage pageNumber={14} totalPages={TOTAL_PAGES} toolName="CONFLICT RESOLUTION" />

      {/* ================= PAGE 15: THANK YOU (PRESERVED) ================= */}
      <ThankYouPage pageNumber={15} totalPages={TOTAL_PAGES} toolName="CONFLICT RESOLUTION" />
    </>
  );
}
