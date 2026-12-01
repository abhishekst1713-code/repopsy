// Single source of truth for the Leadership Style & Adaptability PDF report
// body. Rendered both by the real report route (app/report/[id]/page.tsx, with
// authenticated Supabase data) and by the QA preview route
// (app/dev-preview/style/[scenario]/page.tsx, with mock response patterns), so
// both paths produce identical markup for identical answers.
//
// PAGE PRESERVATION
//   * Page 1 (cover) and the final three pages (disclaimer/privacy/terms, about
//     Infopace, thank you) are reproduced exactly as the original report
//     rendered them — same markup, same classes, same components.
//   * Page 2 (Our Psychometric Tool Suite) is likewise unchanged, including its
//     "How to read this report" index box. Only the index's rows change,
//     because they are data: they have to name the pages that now exist. The
//     row count is held at the original count so the page's height and layout
//     are untouched, which is why several rows cover a page range.
//   * Everything between page 2 and the closing three pages is the redesigned
//     middle section: thirteen pages of behavioural analysis.
//
// All interpretation comes from lib/style/insights.ts, which is rule-based and
// derives every statement from this participant's own 24 ratings and three
// written reflections. Scores and situation totals are the ones produced by
// lib/style/scoring.ts; nothing here re-scores the exercise.
import React from "react";
import { CoverWave } from "@/components/report/CoverWave";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { TOOL_SUITE } from "@/lib/report/toolSuite";
import { DisclaimerPage } from "@/components/report/closing/DisclaimerPage";
import { AboutInfopacePage } from "@/components/report/closing/AboutInfopacePage";
import { ThankYouPage } from "@/components/report/closing/ThankYouPage";
import { STYLE_PAIRS, SCALE, type StyleCode } from "@/lib/style/content";
import { READINESS_BY_STYLE } from "@/lib/style/styleMeta";
import { THEME_META } from "@/lib/style/evidenceMap";
import { REFLECTION_TITLES } from "@/lib/style/reflections";
import {
  buildStyleInsights,
  citeShort,
  fmt1,
  sentence,
  type ItemView,
  type SituationView,
  type StyleInsights,
} from "@/lib/style/insights";
import { StyleScoreBars } from "./StyleScoreBars";
import { BehaviourQuadrant } from "./BehaviourQuadrant";
import { AdaptabilityHeatmap } from "./AdaptabilityHeatmap";
import { ReadinessCurve } from "./ReadinessCurve";
import { ThemeProfile } from "./ThemeProfile";
import { ConsistencyChart } from "./ConsistencyChart";
import { RoadmapTimeline } from "./RoadmapTimeline";
import { RATING_RAMP, rampInk } from "./chartTokens";
import styles from "@/app/report/[id]/page.module.css";

export interface StyleReportDocumentProps {
  fullName: string;
  organization?: string | null;
  designation?: string | null;
  completionDateIso: string;
  styleScores: Record<StyleCode, number>;
  scenarioTotals: Record<number, number>;
  top: StyleCode[];
  ratings: Record<string, (number | null)[]>;
  learning: { learn?: string[]; keep?: string[]; stop?: string[] };
}

const TOOL_LABEL = "LEADERSHIP STYLE & ADAPTABILITY";

// The original report passed the three closing pages the JS string
// "LEADERSHIP STYLE &amp; ADAPTABILITY", and DisclaimerPage renders it as text,
// so its running head shows the literal characters "&amp;". That is a
// pre-existing cosmetic bug on a page this redesign is required to leave
// exactly as it was, so the legacy string is passed through unchanged rather
// than quietly corrected here. (The middle pages above use JSX text, where the
// entity resolves correctly to "&".)
const TOOL_LABEL_CLOSING_LEGACY = "LEADERSHIP STYLE &amp; ADAPTABILITY";
const pad2 = (n: number) => String(n).padStart(2, "0");
const SCALE_LABELS = new Map<number, string>(SCALE.map((s) => [s.value, s.label]));


// ---------------------------------------------------------------------------
// Page shell
// ---------------------------------------------------------------------------

function MiddlePage({
  num,
  total,
  children,
}: {
  num: number;
  total: number;
  children: React.ReactNode;
}) {
  return (
    <section className={`report-page ${styles.page}`}>
      <div className={styles.pageInnerFixed}>
        <div className={styles.pageContentArea}>
          <div className={styles.pageHeader}>
            <InfopaceLogo height={30} width={70} />
            <div className={styles.pageHeaderTitle}>{TOOL_LABEL}</div>
          </div>
          {children}
        </div>
        <div className={styles.pageFooterPinned}>
          <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
          <div className={`${styles.pageFooterNum} mono`}>
            PAGE {pad2(num)} / {pad2(total)}
          </div>
        </div>
      </div>
    </section>
  );
}

function Head({
  eyebrow,
  title,
  lead,
  small,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  small?: boolean;
}) {
  return (
    <div className={styles.lsHeadBlock}>
      <div className={styles.lsEyebrow}>{eyebrow}</div>
      <h2 className={`${styles.lsTitle} ${small ? styles.lsTitleSmall : ""}`}>{title}</h2>
      {lead && <p className={styles.lsLead}>{lead}</p>}
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.lsSection}>
      <span className={styles.lsSectionLabel}>{children}</span>
      <span className={styles.lsSectionRule} />
    </div>
  );
}

function ChartFrame({
  title,
  meta,
  caption,
  tinted,
  children,
}: {
  title: string;
  meta?: string;
  caption?: React.ReactNode;
  tinted?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`${styles.lsChartFrame} ${tinted ? styles.lsChartFrameTinted : ""}`}>
      <div className={styles.lsChartHead}>
        <span className={styles.lsChartTitle}>{title}</span>
        {meta && <span className={styles.lsChartMeta}>{meta}</span>}
      </div>
      {children}
      {caption && <p className={styles.lsChartCaption}>{caption}</p>}
    </div>
  );
}

function Evidence({ kind, children }: { kind: "observed" | "reading" | "action"; children: React.ReactNode }) {
  const tagClass =
    kind === "observed"
      ? styles.lsTagObserved
      : kind === "reading"
        ? styles.lsTagReading
        : styles.lsTagAction;
  const label = kind === "observed" ? "Observed" : kind === "reading" ? "Reading" : "Try this";
  return (
    <div className={styles.lsEvidenceRow}>
      <span className={`${styles.lsTag} ${tagClass}`}>{label}</span>
      <span className={styles.lsEvidenceText}>{children}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Reflection pagination
// ---------------------------------------------------------------------------

interface ReflectionSlice {
  key: "learn" | "keep" | "stop";
  showHeader: boolean;
  continued: boolean;
  items: { position: number; text: string }[];
  showBridge: boolean;
}

function estLines(text: string, charsPerLine: number): number {
  return Math.max(1, Math.ceil(text.length / charsPerLine));
}

function packOnce(
  insights: StyleInsights,
  firstBudget: number,
  restBudget: number
): { pages: ReflectionSlice[][]; total: number } {
  const pages: ReflectionSlice[][] = [];
  let current: ReflectionSlice[] = [];
  let used = 0;
  let budget = firstBudget; // the first page also carries the synthesis paragraph
  let total = 0;

  const flush = () => {
    if (current.length > 0) pages.push(current);
    current = [];
    used = 0;
    budget = restBudget;
  };

  insights.reflections.sections.forEach((section) => {
    const bridge = insights.reflectionBridges.find((b) => b.key === section.key);
    const headerH = 28 + estLines(section.interpretation, 96) * 16 + 10;
    const bridgeH = bridge ? estLines(bridge.text, 92) * 16 + 22 : 0;
    const itemsH = section.items.map((i) =>
      Math.max(32, estLines(i.text || "—", 88) * 17 + 16)
    );

    let idx = 0;
    let headerPlaced = false;
    while (idx < section.items.length) {
      const needHeader = !headerPlaced;
      const headerCost = needHeader ? headerH : 20;
      if (used + headerCost + itemsH[idx] > budget && used > 0) {
        flush();
      }
      const slice: ReflectionSlice = {
        key: section.key,
        showHeader: needHeader,
        continued: headerPlaced,
        items: [],
        showBridge: false,
      };
      used += headerCost;
      total += headerCost;
      headerPlaced = true;
      while (idx < section.items.length && used + itemsH[idx] <= budget) {
        slice.items.push({
          position: section.items[idx].position,
          text: section.items[idx].text,
        });
        used += itemsH[idx];
        total += itemsH[idx];
        idx += 1;
      }
      if (slice.items.length === 0 && idx < section.items.length) {
        // A single entry longer than a whole page: place it anyway so nothing
        // is dropped; the text block itself wraps and the page grows no further
        // because the next slice starts a new page.
        slice.items.push({
          position: section.items[idx].position,
          text: section.items[idx].text,
        });
        total += itemsH[idx];
        used = budget;
        idx += 1;
      }
      if (idx >= section.items.length && used + bridgeH <= budget) {
        slice.showBridge = true;
        used += bridgeH;
        total += bridgeH;
      }
      current.push(slice);
      if (idx < section.items.length) flush();
    }
    if (!current.some((s) => s.key === section.key && s.showBridge) && bridge) {
      if (used + bridgeH > budget) flush();
      const target = current.filter((s) => s.key === section.key).pop();
      if (target) {
        target.showBridge = true;
      } else {
        current.push({
          key: section.key,
          showHeader: false,
          continued: true,
          items: [],
          showBridge: true,
        });
      }
      used += bridgeH;
      total += bridgeH;
    }
  });
  flush();
  return { pages: pages.length > 0 ? pages : [[]], total };
}

/**
 * Packs the three reflection sections onto as few pages as their length needs,
 * then — if the content ran onto more than one page — repacks with an evened-out
 * budget so the last page is not left nearly empty. The repack is only accepted
 * if it uses the same number of pages, so balancing can never add a page.
 */
function packReflections(insights: StyleInsights): ReflectionSlice[][] {
  const first = packOnce(insights, 896, 1000);
  if (first.pages.length <= 1) return first.pages;
  const even = Math.ceil(first.total / first.pages.length) + 40;
  const balanced = packOnce(insights, Math.min(896, even), Math.min(1000, even));
  return balanced.pages.length === first.pages.length ? balanced.pages : first.pages;
}

// ---------------------------------------------------------------------------
// Document
// ---------------------------------------------------------------------------

export function StyleReportDocument({
  fullName,
  organization,
  designation,
  completionDateIso,
  styleScores,
  scenarioTotals,
  top,
  ratings,
  learning,
}: StyleReportDocumentProps) {
  const insights = buildStyleInsights({
    ratings,
    styles: styleScores,
    scenarioTotals,
    top,
    learning,
  });

  const formattedDate = new Date(completionDateIso).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const reflectionPages = packReflections(insights);
  const R = reflectionPages.length;

  // The specificity note is often identical for all three sections (it is a
  // judgement about how the participant writes, not about one answer). Print it
  // the first time only, so the page does not repeat a sentence three times.
  const shownNotes = new Set<string>();
  const specificityNoteFor = new Map<string, string | null>();
  for (const section of insights.reflections.sections) {
    if (shownNotes.has(section.specificityNote)) {
      specificityNoteFor.set(section.key, null);
    } else {
      shownNotes.add(section.specificityNote);
      specificityNoteFor.set(section.key, section.specificityNote);
    }
  }

  const P = {
    cover: 1,
    suite: 2,
    toc: 3,
    exec: 4,
    patterns: 5,
    styleAnalysis: 6,
    adaptability: 7,
    consistency: 8,
    themes: 9,
    strengths: 10,
    implications: 11,
    reflections: 12,
    priorities: 12 + R,
    roadmap: 13 + R,
    recordA: 14 + R,
    recordB: 15 + R,
    disclaimer: 16 + R,
    about: 17 + R,
    thanks: 18 + R,
  };
  const TOTAL = 18 + R;

  // Contents, one row per page. Derived from the page map above, never
  // hand-numbered, so inserting or splitting a page cannot leave it stale.
  const tocItems: { page: number; title: string }[] = [
    { page: P.cover, title: "Cover & participant details" },
    { page: P.suite, title: "Our Psychometric Tool Suite" },
    { page: P.toc, title: "Table of Contents" },
    { page: P.exec, title: "Executive Leadership Profile" },
    { page: P.patterns, title: "Leadership Behaviour Profile & Defining Patterns" },
    { page: P.styleAnalysis, title: "Leadership Style Analysis, S1 to S4" },
    { page: P.adaptability, title: "Situational Leadership & Adaptability" },
    { page: P.consistency, title: "Consistency & Response Patterns" },
    { page: P.themes, title: "Behaviour Themes across the Eight Situations" },
    { page: P.strengths, title: "Strengths & Development Areas" },
    { page: P.implications, title: "Implications & Self-Reflection" },
    ...Array.from({ length: R }, (_, i) => ({
      page: P.reflections + i,
      title: i === 0 ? "My Learning from the Module" : "My Learning from the Module (continued)",
    })),
    { page: P.priorities, title: "Your Development Priorities" },
    { page: P.roadmap, title: "A Practical 30-Day Roadmap" },
    { page: P.recordA, title: "Your Response Record, situations 1 to 4" },
    { page: P.recordB, title: "Your Response Record, situations 5 to 8" },
    { page: P.disclaimer, title: "Disclaimer, Privacy and Terms" },
    { page: P.about, title: "About Infopace Management" },
    { page: P.thanks, title: "Thank you and contact information" },
  ];

  const { styles: styleViews, ranked, themes, situations, emphasis, reflections } = insights;
  const first = ranked[0];
  const second = ranked.find((r) => r.score < first.score) || ranked[1];
  const meanSituationTotal = insights.totalRating / 8;

  const recordGroups = STYLE_PAIRS.map((pair) => ({
    code: pair.style,
    scenarios: pair.scenarios,
  }));

  const renderRecordSituation = (sit: SituationView, scenarioTitle: string, statements: string[]) => (
    <div key={sit.id} className={styles.lsRecordSit}>
      <div className={styles.lsRecordSitHead}>
        <span className={styles.lsRecordSitNum}>SITUATION {sit.id}</span>
        <span className={styles.lsRecordSitTitle}>{scenarioTitle}</span>
        <span className={styles.lsRecordSitTotal}>{sit.total} / 21</span>
      </div>
      <div className={styles.lsRecordNote}>
        <strong>What it asks for:</strong> {sit.demand}.{" "}
        <strong>Your response:</strong>{" "}
        {sit.rank === 1
          ? "the fullest of the eight"
          : sit.rank === 8
            ? "the lightest of the eight"
            : sit.deltaOwn >= 0.25
              ? "fuller than the rest of your profile"
              : sit.deltaOwn <= -0.25
                ? "lighter than the rest of your profile"
                : "level with the rest of your profile"}
        .
      </div>
      {statements.map((text, i) => {
        const item = sit.items[i];
        return (
          <div key={i} className={styles.lsRecordRow}>
            <span className={styles.lsRecordIdx}>{i + 1}.</span>
            <span className={styles.lsRecordText}>{text}</span>
            <span className={styles.lsRecordTheme}>{THEME_META[item.theme].short}</span>
            <span className={styles.lsRecordVal}>
              <span
                className={styles.lsRecordSwatch}
                style={{
                  background: RATING_RAMP[item.rating],
                  color: rampInk(item.rating),
                }}
              >
                {item.rating}
              </span>
              <span className={styles.lsRecordScale}>{SCALE_LABELS.get(item.rating)}</span>
            </span>
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      {/* ================= PAGE 1: COVER (PRESERVED) ================= */}
      <section className={`report-page ${styles.page} ${styles.coverPage}`}>
        <div className={styles.coverTop}>
          <div style={{ marginBottom: "28px" }}>
            <InfopaceLogo height={44} width={103} />
          </div>
          <div className={`${styles.coverEyebrow} mono`}>Psychometric report</div>
          <div className={`${styles.coverTitlePrimary} serif`}>Leadership Style</div>
          <div className={`${styles.coverTitleAccent} serif`}>&amp; Adaptability</div>
          <div className={styles.coverSubtitle}>
            How you lead people at different stages of a task
          </div>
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
              Infopace&apos;s psychometric tools help individuals and teams understand how they
              manage, lead, sell, negotiate and decide. Each tool focuses on one area of workplace
              behaviour. The suite includes the following nine tools:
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
              PAGE 02 / {pad2(TOTAL)}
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
              <div className={styles.pageHeaderTitle}>{TOOL_LABEL}</div>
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
              A guide to the structure of your leadership style and adaptability report.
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
                  {pad2(i + 1)} / {item.title}
                </span>
                <span className="mono">{pad2(item.page)}</span>
              </div>
            ))}
          </div>

          <div className={styles.pageFooter} style={{ marginTop: "auto", paddingTop: "8px" }}>
            <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
            <div className={`${styles.pageFooterNum} mono`}>
              PAGE {pad2(P.toc)} / {pad2(TOTAL)}
            </div>
          </div>
        </div>
      </section>

      {/* ================= PAGE 4: EXECUTIVE LEADERSHIP PROFILE ================= */}
      <MiddlePage num={P.exec} total={TOTAL}>
        <Head
          eyebrow="Executive leadership profile"
          title={insights.headline}
          lead={insights.subhead}
        />

        <div className={styles.lsMetricStrip}>
          <div className={styles.lsMetric}>
            <div className={styles.lsMetricLabel}>Dominant</div>
            <div className={styles.lsMetricValue}>{first.meta.name}</div>
            <div className={styles.lsMetricNote}>
              {first.meta.displayName} · {first.score}/42
            </div>
          </div>
          <div className={styles.lsMetric}>
            <div className={styles.lsMetricLabel}>Supporting</div>
            <div className={styles.lsMetricValue}>{second.meta.name}</div>
            <div className={styles.lsMetricNote}>
              {second.meta.displayName} · {second.score}/42
            </div>
          </div>
          <div className={styles.lsMetric}>
            <div className={styles.lsMetricLabel}>Repertoire</div>
            <div className={styles.lsMetricValue}>
              {insights.flexibility === "even"
                ? "Even"
                : insights.flexibility === "broad"
                  ? "Broad"
                  : insights.flexibility === "differentiated"
                    ? "Defined"
                    : "Concentrated"}
            </div>
            <div className={styles.lsMetricNote}>
              {insights.flexibility === "even"
                ? "all four approaches used at a similar rate"
                : insights.flexibility === "broad"
                  ? "a mild preference, all four in use"
                  : insights.flexibility === "differentiated"
                    ? "a visible preference, none dropped"
                    : "weighted heavily towards part of the model"}
            </div>
          </div>
          <div className={styles.lsMetric}>
            <div className={styles.lsMetricLabel}>Range across situations</div>
            <div className={styles.lsMetricValue}>
              {insights.rankedSituations[0].total === insights.rankedSituations[7].total
                ? "None"
                : insights.rankedSituations[0].total - insights.rankedSituations[7].total >= 8
                  ? "Wide"
                  : insights.rankedSituations[0].total - insights.rankedSituations[7].total >= 4
                    ? "Moderate"
                    : "Narrow"}
            </div>
            <div className={styles.lsMetricNote}>
              how far your response moves between the eight employees
            </div>
          </div>
        </div>

        <p className={styles.lsLeadStrong} style={{ margin: "9px 0 2px" }}>
          {insights.profileParagraph}
        </p>

        <SectionLabel>Leadership style distribution</SectionLabel>
        <ChartFrame
          title="How much of each approach you report"
          meta="out of 42"
          caption={
            <>
              The emphasised bar marks the approach you report most readily
              {insights.top.length > 1 ? ", shared here between two" : ""}. The axis begins at the
              lowest the scale allows, not at zero.
            </>
          }
        >
          <StyleScoreBars styles={styleViews} width={660} />
        </ChartFrame>

        <SectionLabel>Key leadership insights</SectionLabel>
        <div className={styles.lsInsightList}>
          {insights.keyInsights.map((ins) => (
            <div key={ins.label} className={styles.lsInsight}>
              <div className={styles.lsInsightLabel}>{ins.label}</div>
              <div className={styles.lsInsightText}>{ins.text}</div>
            </div>
          ))}
        </div>

        <div className={styles.lsRow2} style={{ marginTop: 10 }}>
          <div className={`${styles.lsCard} ${styles.lsCardTinted}`}>
            <div className={styles.lsCardTitle}>What this report is built from</div>
            <div className={styles.lsCardBody}>
              Your own answers to the eight workplace situations, and the three written sections you
              completed afterwards. Every statement in the pages that follow can be traced to a
              specific answer you gave, and every comparison is with the rest of your own profile
              rather than with anybody else.
            </div>
          </div>
          <div className={styles.lsCard}>
            <div className={styles.lsCardTitle}>What it cannot tell you</div>
            <div className={styles.lsCardBody}>
              These are self-reported intentions, given in one sitting, about described situations
              rather than real people. The report does not measure personality, ability or
              potential, and it holds no comparison to other managers. Where your team&apos;s
              experience differs from what follows, their version is the more useful one.
            </div>
          </div>
        </div>
      </MiddlePage>

      {/* ================= PAGE 4: BEHAVIOUR PROFILE & DEFINING PATTERNS ================= */}
      <MiddlePage num={P.patterns} total={TOTAL}>
        <Head
          eyebrow="Leadership behaviour profile"
          title="How direction and support combine in your profile"
          lead="The four styles differ along two axes only: how much direction you supply, and how much support. Your own position comes from the same four scores, so this page adds no new measurement — it re-views the ones you already have."
          small
        />

        <div className={styles.lsRowChartText}>
          <ChartFrame
            title="Direction and support"
            meta="derived view"
            tinted
            caption={
              <>
                Each disc is sized by how much of that approach your answers report; the red marker
                is where those four answers place you overall.
              </>
            }
          >
            <BehaviourQuadrant styles={styleViews} emphasis={emphasis} size={282} />
          </ChartFrame>

          <div className={styles.lsStack}>
            <div className={`${styles.lsCard} ${styles.lsCardTinted}`}>
              <div className={styles.lsCardTitle}>Where your answers place you</div>
              <div className={styles.lsCardBody}>
                You supply{" "}
                <strong>{emphasis.x >= 0.12 ? "more direction than room" : emphasis.x <= -0.12 ? "more room than direction" : "direction and room in much the same measure"}</strong>, and{" "}
                <strong>{emphasis.y >= 0.12 ? "more support than distance" : emphasis.y <= -0.12 ? "more distance than support" : "support and distance in much the same measure"}</strong>. Taken
                together that places you in the{" "}
                <strong>{insights.styles.find((s) => s.code === emphasis.quadrant)!.meta.name}</strong>{" "}
                quadrant.
              </div>
            </div>
            <div className={styles.lsCard}>
              <div className={styles.lsCardTitle}>Reading this chart</div>
              <div className={styles.lsCardBody}>
                The quadrant layout is the one used in the exercise itself (Style 3 and Style 2
                above, Style 4 and Style 1 below). A marker near the centre means your four scores
                offset each other — a broad repertoire. A marker pushed into one corner means your
                reported behaviour concentrates there, whatever the employee in front of you needs.
              </div>
            </div>
            <div className={styles.lsNote}>
              This chart shows emphasis, not quality. No position on it is better than another; the
              question each later page returns to is whether your emphasis matches the person you
              are managing at the time.
            </div>
          </div>
        </div>

        <SectionLabel>Defining behavioural patterns</SectionLabel>
        <div className={styles.lsStack}>
          {insights.patterns.map((p) => (
            <div key={p.title} className={`${styles.lsCard} ${styles.lsCardAccent}`}>
              <div className={styles.lsCardTitle}>{p.title}</div>
              <Evidence kind="observed">{p.observed}</Evidence>
              <Evidence kind="reading">{p.reading}</Evidence>
            </div>
          ))}
        </div>
      </MiddlePage>

      {/* ================= PAGE 5: LEADERSHIP STYLE ANALYSIS ================= */}
      <MiddlePage num={P.styleAnalysis} total={TOTAL}>
        <Head
          eyebrow="Leadership style analysis"
          title="All four styles, in your own numbers"
          lead="Each approach below sets out the behaviour it describes, the employee it is meant for, and the statements you answered most and least strongly within it."
          small
        />

        <div className={styles.lsStack}>
          {styleViews.map((sv) => {
            const isTop = sv.score === Math.max(...styleViews.map((v) => v.score));
            return (
              <div
                key={sv.code}
                className={`${styles.lsStyleBlock} ${isTop ? styles.lsStyleBlockTop : ""}`}
              >
                <div className={styles.lsStyleHead}>
                  <span className={styles.lsStyleCode}>{sv.code}</span>
                  <span className={styles.lsStyleName}>
                    {sv.meta.displayName} · {sv.meta.name}
                  </span>
                  {isTop && <span className={styles.lsChip}>{insights.top.length > 1 ? "Joint highest" : "Highest"}</span>}
                  {sv.isLowest && !isTop && <span className={`${styles.lsChip} ${styles.lsChipQuiet}`}>Lightest</span>}
                  <span className={styles.lsStyleScore}>{sv.score} / 42</span>
                </div>

                <div className={styles.lsMini} style={{ marginBottom: 3 }}>
                  {sv.meta.summary} <strong>Designed for</strong> {sv.meta.employeeSituation}.
                </div>

                <div className={styles.lsStyleGrid}>
                  <div>
                    <div className={styles.lsMiniLabel}>Your strongest here</div>
                    <div className={styles.lsMini}>
                      &ldquo;{sv.highest.text}&rdquo; — {sv.highest.scaleLabel.toLowerCase()} (
                      {citeShort(sv.highest)}).
                    </div>
                  </div>
                  <div>
                    <div className={styles.lsMiniLabel}>Your lightest here</div>
                    <div className={styles.lsMini}>
                      &ldquo;{sv.lowest.text}&rdquo; — {sv.lowest.scaleLabel.toLowerCase()} (
                      {citeShort(sv.lowest)}).
                    </div>
                  </div>
                  <div>
                    <div className={styles.lsMiniLabel}>What it contributes</div>
                    <div className={styles.lsMini}>{sentence(sv.meta.strengths[0])}</div>
                  </div>
                  <div>
                    <div className={styles.lsMiniLabel}>Where it costs</div>
                    <div className={styles.lsMini}>{sentence(sv.meta.limits[0])}</div>
                  </div>
                </div>

                <div className={styles.lsPriorityIndicator}>
                  <strong>In your profile</strong>
                  {sv.score === Math.max(...styleViews.map((v) => v.score))
                    ? `the response you report most readily — and you bring it to both of the situations that call for it, ${sv.situations[0].mean >= sv.situations[1].mean ? "a little more fully to the first" : "a little more fully to the second"}.`
                    : `you report this ${sv.deltaOwn >= 0.25 ? "more readily than the rest of your profile" : sv.deltaOwn <= -0.25 ? "less readily than the rest of your profile" : "at much the same level as the rest of your profile"}, and ${sv.pairGap >= 5 ? "quite unevenly between its two situations" : sv.pairGap >= 3 ? "somewhat unevenly between its two situations" : "evenly across both of its situations"}.`}
                </div>
              </div>
            );
          })}
        </div>

        <div className={styles.lsNote} style={{ marginTop: 7 }}>
          <strong>Reading the four together.</strong> The pairing matters more than the ranking:{" "}
          {first.meta.name.toLowerCase()} supplies{" "}
          {first.meta.direction === "high" ? "direction" : "room"} and {second.meta.name.toLowerCase()}{" "}
          supplies {second.meta.support === "high" ? "support" : "distance"}, so the employee best
          served by you is the one who needs both at once.
        </div>
      </MiddlePage>

      {/* ================= PAGE 6: SITUATIONAL LEADERSHIP & ADAPTABILITY ================= */}
      <MiddlePage num={P.adaptability} total={TOTAL}>
        <Head
          eyebrow="Situational leadership & adaptability"
          title="Your response to eight different employees"
          lead={insights.adaptabilityParagraph}
          small
        />

        <ChartFrame
          title="Every rating you gave, by situation"
          meta="24 ratings · 1–7"
          caption={
            <>
              Rows are the eight situations in the order you met them; columns are the three
              behaviours each one asks about. Darker means you report doing it more often — the
              number is the same reading, so the map does not depend on colour.
            </>
          }
        >
          <AdaptabilityHeatmap situations={situations} styles={styleViews} width={564} />
        </ChartFrame>

        <ChartFrame
          title="Response across the readiness sequence"
          meta="situation totals"
          caption={
            <>
              The same eight responses as a line, left to right in order of increasing employee
              capability. <strong>Movement is adaptability</strong>: a line that rises and falls is a
              manager whose behaviour changes with the person in front of them; a flat line is the
              same manager meeting very different employees.
            </>
          }
        >
          <ReadinessCurve
            situations={situations}
            meanTotal={meanSituationTotal}
            width={564}
            height={180}
          />
        </ChartFrame>
      </MiddlePage>

      {/* ================= PAGE 7: CONSISTENCY & INTENDED VS OBSERVED ================= */}
      <MiddlePage num={P.consistency} total={TOTAL}>
        <Head
          eyebrow="Consistency & response patterns"
          title="Where your answers agree with themselves"
          lead="Each approach is put to you twice, in two situations describing the same employee readiness. Those two answers should agree. Where they do not, the wording of the situation has moved you more than the employee's readiness did — which is a more useful finding than any ranking."
          small
        />

        <ChartFrame
          title="The two situations behind each approach"
          meta="how far apart"
          caption={<>{insights.consistencyNote}</>}
        >
          <ConsistencyChart styles={styleViews} width={564} />
        </ChartFrame>

        <SectionLabel>What each situation pair asks, and what you reported</SectionLabel>
        <div className={styles.lsStack}>
          {insights.intendedVsObserved.map((row) => {
            const sv = styleViews.find((v) => v.code === row.style)!;
            return (
              <div key={row.style} className={styles.lsCard}>
                <div className={styles.lsCardTitle}>
                  {sv.code} · {sv.meta.name} — {READINESS_BY_STYLE[sv.code]}
                </div>
                <div className={styles.lsCardBody}>{row.text}</div>
              </div>
            );
          })}
        </div>

        <div className={styles.lsNote} style={{ marginTop: 8 }}>
          <strong>What this page cannot tell you.</strong> These are your own reports of your own
          behaviour, given in one sitting. They describe what you believe you do, which is worth
          knowing and is not the same as what your team observes. Where a pair of situations
          disagrees, the useful next step is to ask someone who works for you.
        </div>
      </MiddlePage>

      {/* ================= PAGE 8: BEHAVIOUR THEMES ================= */}
      <MiddlePage num={P.themes} total={TOTAL}>
        <Head
          eyebrow="Behaviour themes"
          title="Feedback, encouragement, participation, guidance, autonomy"
          lead="The statements also group by the behaviour they describe, cutting across the four approaches. Grouped this second way, a habit that runs through several different situations becomes visible where a single situation would hide it."
          small
        />

        <ChartFrame
          title="Six behaviour themes"
          meta="mean rating 1–7"
          caption={
            <>
              The dashed line is your own overall level, and it is the only comparison this report
              makes — there are no external norms behind any figure here. A behaviour measured by
              two statements rests on thinner evidence than one measured by eight, so the count is
              shown beside each bar.
            </>
          }
        >
          <ThemeProfile themes={themes} ownMean={insights.ownMean} width={564} />
        </ChartFrame>

        <SectionLabel>What each theme shows in your answers</SectionLabel>
        <div className={styles.lsStack} style={{ gap: 5 }}>
          {insights.rankedThemes.map((tv) => (
            <div key={tv.id} className={styles.lsCard} style={{ padding: "7px 10px" }}>
              <div className={styles.lsStyleHead} style={{ marginBottom: 2 }}>
                <span className={styles.lsStyleName} style={{ fontSize: "10.5px" }}>
                  {tv.meta.label}
                </span>
                <span className={`${styles.lsChip} ${tv.level === "above" ? "" : styles.lsChipQuiet}`}>
                  {tv.level === "above" ? "above your avg" : tv.level === "below" ? "below your avg" : "at your avg"}
                </span>
                <span className={styles.lsStyleScore}>{tv.memberCount} statements</span>
              </div>
              <div className={styles.lsMini}>
                {sentence(
                  tv.level === "above"
                    ? tv.meta.highReading
                    : tv.level === "below"
                      ? tv.meta.lowReading
                      : "your answers here sit level with your own average, so this behaviour is neither a strength nor a gap in your profile — it is simply part of your baseline"
                )}{" "}
                Strongest here: &ldquo;{tv.highest.label}&rdquo; — {tv.highest.scaleLabel.toLowerCase()}.
                Lightest: &ldquo;{tv.lowest.label}&rdquo; — {tv.lowest.scaleLabel.toLowerCase()}.
              </div>
            </div>
          ))}
        </div>
      </MiddlePage>

      {/* ================= PAGE 9: STRENGTHS & BLIND SPOTS ================= */}
      <MiddlePage num={P.strengths} total={TOTAL}>
        <Head
          eyebrow="Strengths & development areas"
          title="What your answers support, and what they expose"
          lead="Every finding on this page is tied to something you actually answered. Where a claim rests on a single statement rather than a pattern, it says so."
          small
        />

        <SectionLabel>Evidence-based strengths</SectionLabel>
        <div className={styles.lsStack} style={{ gap: 6 }}>
          {insights.strengths.slice(0, 3).map((st) => (
            <div key={st.title} className={`${styles.lsCard} ${styles.lsCardAccent}`}>
              <div className={styles.lsCardTitle}>{st.title}</div>
              <Evidence kind="observed">{st.observed}</Evidence>
              <Evidence kind="reading">{st.why}</Evidence>
            </div>
          ))}
        </div>

        <SectionLabel>Blind spots & behavioural trade-offs</SectionLabel>
        <div className={styles.lsStack} style={{ gap: 6 }}>
          {insights.blindSpots.map((bs) => (
            <div key={bs.id} className={`${styles.lsCard} ${styles.lsCardWatch}`}>
              <div className={styles.lsCardTitle}>{bs.title}</div>
              <Evidence kind="observed">{bs.observed}</Evidence>
              <Evidence kind="reading">{bs.reading}</Evidence>
              <Evidence kind="action">{bs.question}</Evidence>
            </div>
          ))}
        </div>

      </MiddlePage>

      {/* ================= PAGE 10: TRADE-OFFS, IMPLICATIONS & SELF-REFLECTION ================= */}
      <MiddlePage num={P.implications} total={TOTAL}>
        <Head
          eyebrow="Implications & self-reflection"
          title="What this means for the people you manage"
          lead="A leadership profile only matters at the point where it meets another person. This page moves from your answers to the likely experience of your team, and then to the questions worth sitting with."
          small
        />

        <SectionLabel>The trade-off in your profile</SectionLabel>
        <div className={styles.lsStack} style={{ gap: 6 }}>
          {insights.tradeoffs.map((t) => (
            <div key={t.label} className={`${styles.lsCard} ${styles.lsCardTinted}`}>
              <div className={styles.lsCardTitle}>{t.label}</div>
              <div className={styles.lsCardBody}>{t.text}</div>
            </div>
          ))}
        </div>

        <SectionLabel>Possible implications for employee interactions</SectionLabel>
        <div className={styles.lsInsightList}>
          {insights.implications.map((im) => (
            <div key={im.label} className={styles.lsInsight}>
              <div className={styles.lsInsightLabel}>{im.label}</div>
              <div className={styles.lsInsightText}>{im.text}</div>
            </div>
          ))}
        </div>

        <SectionLabel>Practical self-reflection points</SectionLabel>
        <div className={styles.lsPromptList}>
          {insights.reflectionPrompts.map((q, i) => (
            <div key={i} className={styles.lsPrompt}>
              <span className={styles.lsPromptMark}>&rarr;</span>
              <span>{q}</span>
            </div>
          ))}
        </div>

        <SectionLabel>
          {insights.furtherFlags.length > 0
            ? "Further patterns worth noting"
            : "Questions your theme scores raise"}
        </SectionLabel>
        {insights.furtherFlags.length > 0 ? (
          <div className={styles.lsStack} style={{ gap: 6 }}>
            {insights.furtherFlags.map((f) => (
              <div key={f.id} className={styles.lsCard}>
                <div className={styles.lsCardTitle}>{f.title}</div>
                <Evidence kind="observed">{f.observed}</Evidence>
                <Evidence kind="reading">{f.reading}</Evidence>
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.lsStack} style={{ gap: 5 }}>
            {insights.rankedThemes.slice(-3).map((tv) => (
              <div key={tv.id} className={styles.lsCard} style={{ padding: "7px 10px" }}>
                <div className={styles.lsCardTitle}>
                  {tv.meta.label} — {fmt1(tv.mean)}/7 across {tv.memberCount} statements
                </div>
                <div className={styles.lsMini}>{tv.meta.prompt}</div>
              </div>
            ))}
          </div>
        )}

        {insights.dataCaveat && (
          <div className={`${styles.lsNote} ${styles.lsNoteStrong}`} style={{ marginTop: 8 }}>
            <strong>How to weigh this profile.</strong> {insights.dataCaveat}
          </div>
        )}

        <div className={styles.lsNote} style={{ marginTop: 8 }}>
          <strong>About this assessment.</strong> This is a behavioural leadership assessment, not a
          clinical or diagnostic instrument. It reports what you said you do across eight described
          situations and what that tends to mean at work; it does not measure personality, ability
          or potential. Every comparison here is with the rest of your own profile — the exercise
          holds no norms, percentiles or benchmarks, and none are implied anywhere in this report.
          Each of the four approaches is measured by six statements answered on the exercise&apos;s
          seven-point frequency scale, from never to always.
        </div>
      </MiddlePage>

      {/* ================= PAGES 11+: MY LEARNING FROM THE MODULE ================= */}
      {reflectionPages.map((slices, pageIdx) => (
        <MiddlePage key={`refl-${pageIdx}`} num={P.reflections + pageIdx} total={TOTAL}>
          <Head
            eyebrow="My learning from the module"
            title={
              pageIdx === 0
                ? "Your reflections, read against your ratings"
                : "Your reflections (continued)"
            }
            lead={
              pageIdx === 0
                ? "Your three written sections are reproduced exactly as you wrote them. Alongside each one, this report says what it touches on and whether your answers to the exercise point the same way — agreement makes a reflection more reliable, and a tension between the two is worth more than either part alone."
                : undefined
            }
            small
          />

          {pageIdx === 0 && (
            <div className={`${styles.lsCard} ${styles.lsCardTinted}`} style={{ marginBottom: 8 }}>
              <div className={styles.lsCardTitle}>What your writing adds to your scores</div>
              <div className={styles.lsCardBody}>{insights.reflectionSynthesis}</div>
            </div>
          )}

          <div className={styles.lsStack} style={{ gap: 8 }}>
            {slices.map((slice, sliceIdx) => {
              const section = reflections.sections.find((s) => s.key === slice.key)!;
              const bridge = insights.reflectionBridges.find((b) => b.key === slice.key);
              return (
                <div key={`${slice.key}-${sliceIdx}`}>
                  {slice.showHeader && (
                    <>
                      <SectionLabel>
                        {REFLECTION_TITLES[slice.key]}
                        {slice.continued ? " (continued)" : ""}
                      </SectionLabel>
                      <div className={styles.lsEvidenceRow} style={{ marginBottom: 2 }}>
                        <span className={`${styles.lsTag} ${styles.lsTagReading}`}>Reading</span>
                        <span className={styles.lsEvidenceText}>
                          {section.interpretation}
                          {specificityNoteFor.get(section.key)
                            ? ` ${specificityNoteFor.get(section.key)}`
                            : ""}
                        </span>
                      </div>
                    </>
                  )}
                  {!slice.showHeader && slice.items.length > 0 && (
                    <SectionLabel>{REFLECTION_TITLES[slice.key]} (continued)</SectionLabel>
                  )}

                  {slice.items.length > 0 && (
                    <div className={styles.lsQuoteList}>
                      {slice.items.map((item) => (
                        <div key={item.position} className={styles.lsQuote}>
                          <span className={styles.lsQuoteIndex}>{item.position}</span>
                          <span
                            className={`${styles.lsQuoteText} ${item.text ? "" : styles.lsQuoteEmpty}`}
                          >
                            {item.text || "No response recorded."}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {slice.showBridge && bridge && (
                    <div
                      className={`${styles.lsBridge} ${bridge.alignment === "tension" ? styles.lsBridgeTension : ""}`}
                    >
                      <span
                        className={`${styles.lsBridgeLabel} ${bridge.alignment === "tension" ? styles.lsBridgeLabelTension : ""}`}
                      >
                        {bridge.alignment === "agrees"
                          ? "Agrees"
                          : bridge.alignment === "tension"
                            ? "In tension"
                            : bridge.alignment === "new"
                              ? "Not measured"
                              : "Too brief"}
                      </span>
                      <span className={styles.lsBridgeText}>{bridge.text}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </MiddlePage>
      ))}

      {/* ================= DEVELOPMENT PRIORITIES ================= */}
      <MiddlePage num={P.priorities} total={TOTAL}>
        <Head
          eyebrow="Personalised development plan · 1 of 2"
          title="Your development priorities"
          lead="These priorities come from your own answers rather than a standard list, and each one names the behaviour that produced it. They are ordered: the first is the one your profile and your written reflections agree on most."
          small
        />

        <div className={styles.lsStack} style={{ gap: 7 }}>
          {insights.priorities.map((p) => (
            <div key={p.title} className={styles.lsPriority}>
              <div className={styles.lsPriorityHead}>
                <span className={styles.lsPriorityRank}>{p.rank}</span>
                <span className={styles.lsPriorityTitle}>{p.title}</span>
              </div>
              <Evidence kind="observed">{p.why}</Evidence>
              <ul className={styles.lsBullets} style={{ marginTop: 4 }}>
                {p.actions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
              {p.reflectionLink && (
                <div className={styles.lsBridge} style={{ marginTop: 6 }}>
                  <span className={styles.lsBridgeLabel}>Your words</span>
                  <span className={styles.lsBridgeText}>{p.reflectionLink}</span>
                </div>
              )}
              <div className={styles.lsPriorityIndicator}>
                <strong>Progress indicator</strong>
                {p.indicator}
              </div>
            </div>
          ))}
        </div>

        <div className={`${styles.lsCard} ${styles.lsCardTinted}`} style={{ marginTop: 9 }}>
          <div className={styles.lsCardTitle}>How to work these</div>
          <div className={styles.lsCardBody}>
            Take them in order and one at a time. Each priority names a behaviour small enough to
            start this week, and a progress indicator written so that someone other than you could
            tell whether it happened — which is the only honest test of a development plan. The
            roadmap on the next page sequences them across four weeks; the exercises there are
            optional ways of practising the same behaviours.
          </div>
        </div>
      </MiddlePage>

      {/* ================= 30-DAY ROADMAP & EXERCISES ================= */}
      <MiddlePage num={P.roadmap} total={TOTAL}>
        <Head
          eyebrow="Personalised development plan · 2 of 2"
          title="A practical 30-day roadmap"
          lead="Four weeks, each with something to do and something observable at the end of it. Week 1 deliberately changes nothing: a month is long enough to improve a habit and short enough that acting before you have looked tends to produce activity rather than change."
          small
        />

        <ChartFrame title="The month at a glance" meta="4 weeks">
          <RoadmapTimeline roadmap={insights.roadmap} width={564} />
        </ChartFrame>

        <div className={styles.lsWeekGrid} style={{ marginTop: 9 }}>
          {insights.roadmap.map((w) => (
            <div key={w.week} className={styles.lsWeekCard}>
              <div className={styles.lsWeekLabel}>{w.week}</div>
              <div className={styles.lsWeekFocus}>{w.label}</div>
              <ul className={styles.lsWeekList}>
                {w.actions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
              <div className={styles.lsWeekIndicator}>{w.indicator}</div>
            </div>
          ))}
        </div>

        <SectionLabel>Workplace exercises</SectionLabel>
        <div className={styles.lsStack} style={{ gap: 5 }}>
          {insights.exercises.map((ex) => (
            <div key={ex.title} className={styles.lsCard} style={{ padding: "7px 10px" }}>
              <div className={styles.lsStyleHead} style={{ marginBottom: 2 }}>
                <span className={styles.lsStyleName} style={{ fontSize: "10.3px" }}>
                  {ex.title}
                </span>
                <span className={`${styles.lsChip} ${styles.lsChipQuiet}`} style={{ marginLeft: "auto" }}>
                  {ex.cadence}
                </span>
              </div>
              <div className={styles.lsMini}>{ex.how}</div>
            </div>
          ))}
        </div>
      </MiddlePage>

      {/* ================= RESPONSE RECORD (2 PAGES) ================= */}
      {[0, 1].map((half) => (
        <MiddlePage key={`record-${half}`} num={half === 0 ? P.recordA : P.recordB} total={TOTAL}>
          <Head
            eyebrow={`Your response record · ${half + 1} of 2`}
            title={
              half === 0
                ? "Every answer you gave: situations 1 to 4"
                : "Every answer you gave: situations 5 to 8"
            }
            lead={
              half === 0
                ? "Your complete set of answers, with the exact wording of every statement and the behaviour it describes. This is the evidence behind every reading in this report."
                : "Situations 5 to 8 describe employees who already have the skill, with and without the confidence to use it."
            }
            small
          />

          <div className={styles.lsStack} style={{ gap: 8 }}>
            {recordGroups.slice(half * 2, half * 2 + 2).map((group) => {
              const sv = styleViews.find((v) => v.code === group.code)!;
              return (
                <div key={group.code}>
                  <SectionLabel>
                    {sv.code} · {sv.meta.name} — an employee with {READINESS_BY_STYLE[sv.code]}
                  </SectionLabel>
                  <div className={styles.lsStack} style={{ gap: 6 }}>
                    {group.scenarios.map((scen) => {
                      const sit = situations.find((s) => s.id === scen.id)!;
                      return renderRecordSituation(sit, scen.title, [...scen.statements]);
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {half === 0 && (
            <div className={styles.lsCard} style={{ marginTop: 9, padding: "8px 10px" }}>
              <div className={styles.lsCardTitle}>The frequency scale you answered on</div>
              <div className={styles.lsScaleKey}>
                {SCALE.map((sc) => (
                  <span key={sc.value} className={styles.lsScaleKeyItem}>
                    <span
                      className={styles.lsRecordSwatch}
                      style={{ background: RATING_RAMP[sc.value], color: rampInk(sc.value) }}
                    >
                      {sc.value}
                    </span>
                    {sc.label}
                  </span>
                ))}
              </div>
            </div>
          )}

          {half === 1 && (
            <div className={styles.lsNote} style={{ marginTop: 9 }}>
              <strong>Reading this record.</strong> Situations 1 and 2 describe the same employee
              state, as do 3 and 4, 5 and 6, and 7 and 8. Comparing your answers within each pair —
              rather than across the whole record — is the quickest way to see where your response
              to one kind of employee is settled and where it still depends on how the situation
              happens to be worded.
            </div>
          )}
        </MiddlePage>
      ))}

      {/* ================= CLOSING PAGES (PRESERVED) ================= */}
      <DisclaimerPage
        pageNumber={P.disclaimer}
        totalPages={TOTAL}
        toolName={TOOL_LABEL_CLOSING_LEGACY}
      />
      <AboutInfopacePage
        pageNumber={P.about}
        totalPages={TOTAL}
        toolName={TOOL_LABEL_CLOSING_LEGACY}
      />
      <ThankYouPage
        pageNumber={P.thanks}
        totalPages={TOTAL}
        toolName={TOOL_LABEL_CLOSING_LEGACY}
      />
    </>
  );
}

export type { ItemView };
