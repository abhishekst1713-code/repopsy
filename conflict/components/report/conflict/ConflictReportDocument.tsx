// Single source of truth for the Conflict Resolution PDF report body.
// Rendered both by the real report route (app/report/[id]/page.tsx, with
// authenticated Supabase data) and by the preview/testing route
// (app/report/preview/[scenario]/page.tsx, with mock data) so both paths
// always produce byte-identical markup for the same inputs.
//
// STRICT PAGE PRESERVATION: Pages 1-2 (cover, tool suite) and the final 3
// pages (disclaimer, about Infopace, thank you) are preserved exactly as the
// original report rendered them — only the total-page-count text and the
// "how to read this report" index (both data-driven, not hand-authored
// design) were updated to stay accurate now that the report has 10 pages
// instead of 7. Pages 3-7 are the redesigned middle content.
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

const TOTAL_PAGES = 10;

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
    { page: 3, title: "Executive Insights" },
    { page: 4, title: "Score & Question Analysis" },
    { page: 5, title: "Behavioural Interpretation" },
    { page: 6, title: "Response Patterns & Deeper Insights" },
    { page: 7, title: "Workplace Application & Development Plan" },
    { page: 8, title: "Disclaimer, Privacy and Terms" },
    { page: 9, title: "About Infopace Management" },
    { page: 10, title: "Thank you and contact information" },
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

          <div className={styles.suiteTocBox}>
            <div className={styles.suiteTocTitle}>How to read this report</div>
            <div className={styles.suiteTocList}>
              {tocItems.map((item) => (
                <div key={item.page} className={styles.suiteTocItem}>
                  <span className={styles.suiteTocPage}>PAGE {String(item.page).padStart(2, "0")}</span>
                  <span>{item.title}</span>
                </div>
              ))}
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

      {/* ================= PAGE 3: EXECUTIVE INSIGHTS ================= */}
      <section className={`report-page ${styles.page}`}>
        <div className={styles.pageInnerFixed}>
          <div className={styles.pageContentArea}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={30} width={70} />
              <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
            </div>

            <div style={{ margin: "12px 0 2px" }}>
              <div className={`${styles.midEyebrow} mono`}>Executive Summary</div>
              <h2 className={`${styles.midHeading} serif`}>Executive Insights</h2>
            </div>

            <div className={styles.headlineCard}>
              <div className={styles.headlineTitle}>{executiveSummary.headline}</div>
              <div className={styles.headlineSub}>{executiveSummary.subhead}</div>
            </div>

            <div
              className="mono"
              style={{
                fontSize: "8.5px",
                fontWeight: 700,
                letterSpacing: ".08em",
                textTransform: "uppercase",
                color: "#64748b",
                marginBottom: "5px",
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

            <div
              className="mono"
              style={{
                fontSize: "8.5px",
                fontWeight: 700,
                letterSpacing: ".08em",
                textTransform: "uppercase",
                color: "#64748b",
                marginBottom: "5px",
              }}
            >
              What this means in practice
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

            <div className={styles.pageFooterPinned}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 03 / {String(TOTAL_PAGES).padStart(2, "0")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PAGE 4: SCORE & QUESTION ANALYSIS ================= */}
      <section className={`report-page ${styles.page}`}>
        <div className={styles.pageInnerFixed}>
          <div className={styles.pageContentArea}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={30} width={70} />
              <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
            </div>

            <div style={{ margin: "12px 0 2px" }}>
              <div className={`${styles.midEyebrow} mono`}>Results &amp; Analysis</div>
              <h2 className={`${styles.midHeading} serif`}>Score &amp; Question Analysis</h2>
            </div>

            <div
              className="mono"
              style={{
                fontSize: "9px",
                fontWeight: 700,
                color: "#64748b",
                textTransform: "uppercase",
                letterSpacing: ".08em",
                margin: "6px 0 2px",
              }}
            >
              Your five intention scores (scale 3–15)
            </div>
            <div className={styles.conflictBarsContainer} style={{ gap: "9px", marginBottom: "8px" }}>
              {CONFLICT_ORDER.map((intention) => {
                const total = totals[intention] || 0;
                const isTop = primaryStyles.includes(intention);
                const pct = Math.max(0, Math.min(100, ((total - 3) / 12) * 100));
                return (
                  <div key={intention} className={styles.conflictBarItem} style={{ gap: "3px" }}>
                    <div className={styles.conflictBarHeader} style={{ fontSize: "10.5px" }}>
                      <span style={{ fontWeight: isTop ? 700 : 500, color: isTop ? "#1a56db" : "#1e293b" }}>
                        {intention}
                      </span>
                      <span className="mono" style={{ fontWeight: 700, color: isTop ? "#1a56db" : "#334155" }}>
                        {total} / 15
                      </span>
                    </div>
                    <div className={styles.conflictBarTrack} style={{ height: "10px" }}>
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
                fontSize: "9px",
                fontWeight: 700,
                color: "#64748b",
                textTransform: "uppercase",
                letterSpacing: ".08em",
                marginBottom: "2px",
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
            <div style={{ fontSize: "8px", color: "#94a3b8", marginTop: "-6px", marginBottom: "8px" }}>
              &quot;% of max possible&quot; is the score as a share of the highest score this exercise allows (15) —
              not a population percentile.
            </div>

            <div
              className="mono"
              style={{
                fontSize: "9px",
                fontWeight: 700,
                color: "#64748b",
                textTransform: "uppercase",
                letterSpacing: ".08em",
                marginBottom: "2px",
              }}
            >
              Question-level breakdown per style
            </div>
            <div className={styles.qBreakdownGrid}>
              {CONFLICT_ORDER.map((intention) => {
                const isTop = primaryStyles.includes(intention);
                const p = rankedProfile.find((x) => x.intention === intention)!;
                return (
                  <div
                    key={intention}
                    className={`${styles.qBreakdownCol} ${isTop ? styles.qBreakdownColTop : ""}`}
                  >
                    <div className={styles.qBreakdownHeader}>
                      <div className={styles.qBreakdownName}>{intention}</div>
                      <div className={styles.qBreakdownTotal}>{p.total}/15</div>
                    </div>
                    {p.items.map((it) => (
                      <div key={it.id} className={styles.qBreakdownRow}>
                        <div className={styles.qBreakdownFacet}>
                          Q{it.id} · {it.facet}
                        </div>
                        <div className={styles.qBreakdownValRow}>
                          <div className={styles.qBreakdownBarTrack}>
                            <div
                              className={styles.qBreakdownBarFill}
                              style={{ width: `${(it.rating / 5) * 100}%` }}
                            />
                          </div>
                          <div className={styles.qBreakdownVal}>{it.rating}/5</div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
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

      {/* ================= PAGE 5: BEHAVIOURAL INTERPRETATION ================= */}
      <section className={`report-page ${styles.page}`}>
        <div className={styles.pageInnerFixed}>
          <div className={styles.pageContentArea}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={30} width={70} />
              <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
            </div>

            <div style={{ margin: "12px 0 2px" }}>
              <div className={`${styles.midEyebrow} mono`}>Interpretation</div>
              <h2 className={`${styles.midHeading} serif`}>Behavioural Interpretation</h2>
            </div>

            <div className={styles.radarSection}>
              <RadarChart totals={totals} primaryStyles={primaryStyles} size={196} />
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
              <div className={styles.radarCaption}>
                <div className={styles.radarCaptionTitle}>Reading this chart</div>
                All five intentions are plotted on the same 0–15 scale (the true minimum per intention is 3, since
                each sums three statements rated at least 1). The further a point sits from the centre, the more
                you endorsed that intention&apos;s three statements. {primaryText}.
              </div>
            </div>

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
                  <div className={styles.behaviourEvidence}>{sn.evidenceLine}</div>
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

            <div className={styles.pageFooterPinned}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 05 / {String(TOTAL_PAGES).padStart(2, "0")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PAGE 6: RESPONSE PATTERNS & DEEPER INSIGHTS ================= */}
      <section className={`report-page ${styles.page}`}>
        <div className={styles.pageInnerFixed}>
          <div className={styles.pageContentArea}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={30} width={70} />
              <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
            </div>

            <div style={{ margin: "12px 0 2px" }}>
              <div className={`${styles.midEyebrow} mono`}>Deeper Insights</div>
              <h2 className={`${styles.midHeading} serif`}>Response Patterns &amp; Deeper Insights</h2>
              <div style={{ fontSize: "9px", color: "#94a3b8", marginTop: "2px" }}>
                Observed patterns below are descriptive, drawn directly from your scores — not statistical
                findings or diagnoses.
              </div>
            </div>

            <div className={styles.patternsList}>
              {patterns.map((p, i) => (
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

            <div className={styles.pageFooterPinned}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 06 / {String(TOTAL_PAGES).padStart(2, "0")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PAGE 7: WORKPLACE APPLICATION & DEVELOPMENT PLAN ================= */}
      <section className={`report-page ${styles.page}`}>
        <div className={styles.pageInnerFixed}>
          <div className={styles.pageContentArea}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={30} width={70} />
              <div className={styles.pageHeaderTitle}>CONFLICT RESOLUTION</div>
            </div>

            <div style={{ margin: "12px 0 2px" }}>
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
                PAGE 07 / {String(TOTAL_PAGES).padStart(2, "0")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PAGE 8: DISCLAIMER, PRIVACY AND TERMS (PRESERVED) ================= */}
      <DisclaimerPage pageNumber={8} totalPages={TOTAL_PAGES} toolName="CONFLICT RESOLUTION" />

      {/* ================= PAGE 9: ABOUT INFOPACE (PRESERVED) ================= */}
      <AboutInfopacePage pageNumber={9} totalPages={TOTAL_PAGES} toolName="CONFLICT RESOLUTION" />

      {/* ================= PAGE 10: THANK YOU (PRESERVED) ================= */}
      <ThankYouPage pageNumber={10} totalPages={TOTAL_PAGES} toolName="CONFLICT RESOLUTION" />
    </>
  );
}
