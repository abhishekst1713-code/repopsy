// Redesigned middle pages for the Decision Making report.
// Every section renders analysis produced from the participant's own decision
// path; nothing here is boilerplate about scores or page sequencing.

import React from "react";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { JourneyFlow, JourneyLegend } from "./JourneyFlow";
import { ThemeMatrix, ThemeMatrixLegend } from "./ThemeMatrix";
import { RoadmapTimeline, RoadmapCards } from "./RoadmapStrip";
import type {
  DecisionAnalysis,
  EvidenceItem,
  Finding,
  PeopleFinding,
  Priority,
  ReflectionLink,
  RouteNotTaken,
  ThemeFinding,
  Tone,
  TurningPoint,
} from "@/lib/decision/analysis";
import styles from "./decisionReport.module.css";

export const TOOL_NAME = "EXERCISE ON DECISION MAKING";

/** Height available inside a page below the header and above the footer. */
const PAGE_CONTENT_HEIGHT = 950;

/* ── Page chrome ──────────────────────────────────────────────────────── */

export function DecisionReportPage({
  pageNumber,
  totalPages,
  sectionLabel,
  children,
}: {
  pageNumber: number;
  totalPages: number;
  sectionLabel: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`report-page ${styles.page}`}>
      <div className={styles.inner}>
        <div className={styles.header}>
          <InfopaceLogo height={30} width={70} />
          <div style={{ display: "flex", alignItems: "baseline", gap: "12px" }}>
            <span className={`${styles.headerSection} mono`}>{sectionLabel}</span>
            <span className={styles.headerTitle}>{TOOL_NAME}</span>
          </div>
        </div>

        <div className={styles.content}>{children}</div>

        <div className={styles.footer}>
          <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
          <div className={`${styles.footerNum} mono`}>
            PAGE {String(pageNumber).padStart(2, "0")} / {String(totalPages).padStart(2, "0")}
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionHead({
  index,
  title,
  lead,
}: {
  index: string;
  title: string;
  lead?: string;
}) {
  return (
    <div className={styles.sectionHead}>
      <div className={`${styles.sectionIndex} mono`}>{index}</div>
      <h2 className={`${styles.sectionTitle} serif`}>{title}</h2>
      <div className={styles.sectionRule} />
      {lead && <p className={styles.sectionLead}>{lead}</p>}
    </div>
  );
}

const TONE_PILL: Record<Tone, string> = {
  good: styles.pillGood,
  warn: styles.pillWarn,
  severe: styles.pillSevere,
  mixed: styles.pillMixed,
  neutral: styles.pillNeutral,
};

function statusPill(status: ThemeFinding["status"], tone: Tone) {
  return <span className={`${styles.pill} ${TONE_PILL[tone]}`}>{status}</span>;
}

function EvidenceTag({ pages }: { pages: number[] }) {
  if (!pages.length) return null;
  const sorted = Array.from(new Set(pages)).sort((a, b) => a - b);
  return (
    <div>
      <span className={`${styles.evidenceTag} mono`}>
        Evidence: {sorted.map((p) => `Pg ${p}`).join(" · ")}
      </span>
    </div>
  );
}

function Quote({ text, meta }: { text: string; meta: string }) {
  return (
    <div className={styles.quote}>
      <div className={styles.quoteText}>“{text}”</div>
      <div className={styles.quoteMeta}>{meta}</div>
    </div>
  );
}

/* ── 1. Executive summary ─────────────────────────────────────────────── */

export function ExecutiveSummarySection({ a }: { a: DecisionAnalysis }) {
  const topStrength = a.strengths[0];
  const topPriority = a.priorities[0];

  return (
    <>
      <SectionHead
        index="Section 01 · Executive summary"
        title="What your decisions show"
        lead="This report is built entirely from the route you took through the scenario: the actions you selected, the reasoning you recorded, the branches you left, and the ending you accepted. It contains no scores, rankings or comparisons with other participants."
      />

      <div className={styles.band}>
        <div className={styles.bandAccent} />
        <div className={`${styles.bandEyebrow} mono`}>Observed decision-making approach</div>
        <h3 className={`${styles.bandTitle} serif`}>{a.profile.headline}</h3>
        <div className={styles.bandSub}>{a.profile.subline}</div>
      </div>

      <div style={{ marginTop: "13px" }}>
        {a.profile.interpretation.slice(0, 4).map((p, i) => (
          <p key={i} className={styles.body} style={{ marginBottom: "7px" }}>
            {p}
          </p>
        ))}
      </div>

      <div className={styles.twoCol} style={{ marginTop: "10px" }}>
        <div className={styles.cardTinted}>
          <div className={`${styles.kicker} mono`}>Key managerial tendencies</div>
          <ul className={styles.bullets}>
            {a.profile.tendencies.slice(0, 4).map((t, i) => (
              <li key={i} className={styles.bulletItem}>
                <span className={styles.bulletDot}>▸</span>
                <span>
                  <strong style={{ color: "#0d2b52" }}>{t.label}.</strong> {t.detail}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.card}>
          <div className={`${styles.kicker} mono`}>The exercise, as you ran it</div>
          <div className={styles.statStrip} style={{ border: "none", marginBottom: "6px" }}>
            <div className={styles.statCell} style={{ padding: "0 9px 0 0" }}>
              <div className={`${styles.statValue} mono`}>{a.journey.decisionCount}</div>
              <div className={styles.statLabel}>Decisions taken</div>
            </div>
            <div className={styles.statCell} style={{ padding: "0 9px" }}>
              <div className={`${styles.statValue} mono`}>{a.journey.pagesVisited.length}</div>
              <div className={styles.statLabel}>Pages reached</div>
            </div>
            <div className={styles.statCell} style={{ padding: "0 0 0 9px" }}>
              <div className={`${styles.statValue} mono`}>{a.journey.backCount}</div>
              <div className={styles.statLabel}>Times you went back</div>
            </div>
          </div>
          <div className={styles.bodyTight} style={{ fontSize: "9.6px", color: "#475569" }}>
            {a.outcome.statement}
          </div>

          <div className={`${styles.kicker} mono`} style={{ marginTop: "9px" }}>
            The route you walked
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "3px",
              alignItems: "center",
            }}
          >
            {a.journey.pagesVisited.map((pg, i) => (
              <span
                key={`route-${i}-${pg}`}
                style={{ display: "inline-flex", alignItems: "center", gap: "3px" }}
              >
                <span
                  className="mono"
                  style={{
                    fontSize: "8.4px",
                    fontWeight: 700,
                    padding: "1.5px 5px",
                    borderRadius: "9px",
                    background:
                      i === a.journey.pagesVisited.length - 1 ? "#0d2b52" : "#eff6ff",
                    color:
                      i === a.journey.pagesVisited.length - 1 ? "#ffffff" : "#11409a",
                    border: "1px solid #dbeafe",
                  }}
                >
                  {pg}
                </span>
                {i < a.journey.pagesVisited.length - 1 && (
                  <span style={{ color: "#cbd5e1", fontSize: "8px" }}>›</span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.twoCol} style={{ marginTop: "10px" }}>
        <div className={styles.callout}>
          <div className={`${styles.calloutTitle} mono`}>Most important strength</div>
          <div className={styles.findingTitle}>{topStrength?.title}</div>
          <div className={styles.findingBody}>{topStrength?.body}</div>
        </div>
        <div className={styles.calloutRed}>
          <div className={`${styles.calloutTitleRed} mono`}>Priority for development</div>
          <div className={styles.findingTitle}>{topPriority?.title}</div>
          <div className={styles.findingBody}>{topPriority?.rationale}</div>
        </div>
      </div>

      <div className={styles.noteBox} style={{ marginTop: "10px" }}>
        <strong style={{ color: "#0d2b52" }}>In summary. </strong>
        {a.profile.managerialSummary}
      </div>
    </>
  );
}

/* ── 2. Decision-making approach ──────────────────────────────────────── */

export function ApproachSection({ a }: { a: DecisionAnalysis }) {
  return (
    <>
      <SectionHead
        index="Section 02 · Decision-making approach"
        title="How you approached the problem"
        lead="What the recorded path shows about the way you read a workplace situation before acting on it, and which of the available responses you reached for."
      />

      <h4 className={styles.subHead}>Your first reading of the situation</h4>
      <p className={styles.body} style={{ marginBottom: "10px" }}>
        {a.approachNarrative.problems}
      </p>

      <h4 className={styles.subHead}>What you weighed before acting</h4>
      <p className={styles.body} style={{ marginBottom: "10px" }}>
        {a.approachNarrative.interpreting}
      </p>

      <h4 className={styles.subHead}>Where each response appears in your path</h4>
      <table className={styles.table} style={{ marginBottom: "10px" }}>
        <thead>
          <tr>
            <th style={{ width: "86px" }}>Response</th>
            <th style={{ width: "104px" }}>In your path</th>
            <th>What the evidence shows</th>
          </tr>
        </thead>
        <tbody>
          {a.approachNarrative.tendencyTable.map((row) => (
            <tr key={row.label}>
              <td className={styles.tableLabel}>{row.label}</td>
              <td>
                <span
                  className={`${styles.pill} ${
                    row.observed === "Evidenced"
                      ? styles.pillGood
                      : row.observed === "Partly evidenced"
                        ? styles.pillMixed
                        : styles.pillNeutral
                  }`}
                >
                  {row.observed}
                </span>
              </td>
              <td>{row.note}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {a.reasoning.quotes.length > 0 ? (
        <div className={styles.cardTinted}>
          <div className={`${styles.kicker} mono`}>In your own words</div>
          {a.reasoning.quotes.slice(0, 3).map((q, i) => (
            <Quote
              key={i}
              text={q.text}
              meta={`Page ${q.page} — ${q.actionLabel}`}
            />
          ))}
          <div className={styles.bodyTight} style={{ marginTop: "6px", color: "#475569", fontSize: "9.6px" }}>
            {a.reasoning.depthNote}
          </div>
        </div>
      ) : (
        <div className={styles.noteBox}>{a.reasoning.depthNote}</div>
      )}
    </>
  );
}

/* ── 3. Decision journey ──────────────────────────────────────────────── */

export function JourneySection({ a }: { a: DecisionAnalysis }) {
  const nodes = a.journey.nodes;
  const compact = nodes.length > 20;
  const columns = nodes.length <= 12 ? 4 : 5;

  // The journey page is a single fixed page, so the routes table is sized to
  // whatever room the flow diagram and the outcome blocks leave behind.
  const cardH = compact ? 62 : columns >= 5 ? 78 : 86;
  const flowRows = Math.max(1, Math.ceil(nodes.length / columns));
  const flowH = flowRows * cardH + (flowRows - 1) * 30 + 4;
  const fixedH =
    122 /* section head */ +
    flowH +
    24 /* legend */ +
    150 /* outcome band */ +
    96 /* ending reading */ +
    (nodes.length <= 24 ? 86 : 0) /* reading-the-map note */;
  const tableChrome = 26 /* sub-heading */ + 28 /* table head */ + 34 /* caption */;
  const rowBudget = Math.floor((PAGE_CONTENT_HEIGHT - fixedH - tableChrome) / 30);

  const routesShown: RouteNotTaken[] = [];
  let rowsUsed = 0;
  for (const r of a.routesNotTaken) {
    if (rowsUsed + r.alternatives.length > rowBudget) break;
    routesShown.push(r);
    rowsUsed += r.alternatives.length;
  }
  const showRoutes = rowBudget >= 2 && routesShown.length > 0;

  return (
    <>
      <SectionHead
        index="Section 03 · The decision journey"
        title="The route you actually took"
        lead="Each card is a page you reached and the action you selected there. The path folds left to right and back again; dashed cards are branches you opened and then left by going back."
      />

      <div style={{ margin: "4px 0 10px" }}>
        <JourneyFlow nodes={nodes} width={682} columns={columns} compact={compact} />
      </div>

      <JourneyLegend style={{ marginBottom: "12px" }} />

      <div className={styles.band} style={{ padding: "15px 20px 14px" }}>
        <div className={styles.bandAccent} />
        <div className={`${styles.bandEyebrow} mono`}>
          Where the exercise closed — Page {a.outcome.page}
        </div>
        <h3 className={`${styles.bandTitle} serif`} style={{ fontSize: "16px", marginBottom: "6px" }}>
          {a.outcome.title}
        </h3>
        <div className={styles.bandSub} style={{ fontSize: "9.6px" }}>
          {a.outcome.statement}
        </div>
      </div>

      <div className={styles.callout} style={{ marginTop: "10px" }}>
        <div className={`${styles.calloutTitle} mono`}>What reaching this ending indicates</div>
        <div className={styles.findingBody}>{a.outcome.reading}</div>
      </div>

      {showRoutes && (
        <div style={{ marginTop: "11px" }}>
          <h4 className={styles.subHead}>Routes available that you did not take</h4>
          <table className={styles.table}>
            <thead>
              <tr>
                <th style={{ width: "150px" }}>At this decision</th>
                <th>You could also have</th>
                <th style={{ width: "128px" }}>Which leads to</th>
              </tr>
            </thead>
            <tbody>
              {routesShown.flatMap((r) =>
                r.alternatives.map((alt, ai) => (
                  <tr key={`${r.page}-${alt.letter}`}>
                    {ai === 0 ? (
                      <td className={styles.tableLabel} rowSpan={r.alternatives.length}>
                        Page {r.page} — {r.pageLabel}
                      </td>
                    ) : null}
                    <td>
                      <strong style={{ color: "#0d2b52" }}>{alt.letter}.</strong> {alt.label}
                    </td>
                    <td style={{ fontSize: "9.4px", color: "#64748b" }}>
                      Page {alt.goesTo} — {alt.goesToLabel}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div
            className={styles.bodyTight}
            style={{ fontSize: "9.4px", color: "#64748b", marginTop: "6px" }}
          >
            The exercise has no single correct route. These are the branches that were
            open to you at the points you decided, and where each would have taken the
            situation next.
          </div>
        </div>
      )}

      {nodes.length <= 24 && (
        <div className={styles.noteBox} style={{ marginTop: "10px" }}>
          <strong style={{ color: "#0d2b52" }}>Reading the map. </strong>
          You passed through {a.journey.pagesVisited.length} pages and{" "}
          {a.journey.uniquePages === a.journey.pagesVisited.length
            ? "did not revisit any of them"
            : `returned to ${a.journey.pagesVisited.length - a.journey.uniquePages} page${a.journey.pagesVisited.length - a.journey.uniquePages === 1 ? "" : "s"} you had already seen`}
          .{" "}
          {a.journey.abandonedBranches > 0
            ? `${a.journey.abandonedBranches === 1 ? "One branch was" : `${a.journey.abandonedBranches} branches were`} opened and then left — the exercise permits that, and the decision to withdraw from a line of action is itself part of the record.`
            : "You carried every branch you opened through to its conclusion rather than reversing out of one."}{" "}
          {a.journey.judgementCount > 0
            ? `${a.journey.judgementCount === 1 ? "One point" : `${a.journey.judgementCount} points`} on the path asked you to judge your own handling rather than to choose an action.`
            : ""}
        </div>
      )}
    </>
  );
}

/* ── 4. Analysis of managerial decisions ──────────────────────────────── */

export function TurningPointsBlock({ points }: { points: TurningPoint[] }) {
  return (
    <div className={styles.cardTinted} style={{ marginBottom: "11px" }}>
      <div className={`${styles.kicker} mono`}>Turning points on your path</div>
      {points.map((tp, i) => (
        <div key={i} className={styles.findingRow} style={{ padding: "6px 0" }}>
          <div className={`${styles.findingNum} ${styles.findingNumBlue} mono`}>
            {tp.page}
          </div>
          <div style={{ flex: 1 }}>
            <div className={styles.findingTitle} style={{ fontSize: "10.4px" }}>
              {tp.pageLabel} — {tp.actionLabel}
            </div>
            <div className={styles.findingBody} style={{ fontSize: "9.6px" }}>
              {tp.consequence}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DecisionCard({ item, index }: { item: EvidenceItem; index: number }) {
  return (
    <div
      className={`${styles.decisionCard} ${item.pivotal ? styles.decisionCardPivotal : ""}`}
    >
      <div className={styles.decisionHead}>
        <span className={`${styles.decisionPage} mono`}>
          Decision {index} · Page {item.page}
        </span>
        <span
          className={`${styles.pill} ${item.isJudgement ? styles.pillMixed : item.pivotal ? styles.pillWarn : styles.pillNeutral}`}
        >
          {item.isJudgement ? "Self-assessment" : item.pivotal ? "Consequential" : "Decision point"}
        </span>
      </div>

      <div className={styles.decisionTitle}>
        {item.letter && <span className={`${styles.chipLetter} mono`}>{item.letter.toUpperCase()}</span>}
        {item.answer && !item.letter && (
          <span className={`${styles.chipLetter} mono`} style={{ width: "28px", borderRadius: "8px" }}>
            {item.answer.toUpperCase()}
          </span>
        )}
        {item.actionLabel}
      </div>

      {item.situation && <div className={styles.decisionSituation}>{item.situation}</div>}

      <div className={styles.decisionGrid}>
        {item.reason && (
          <>
            <div className={`${styles.decisionGridLabel} mono`}>Your reason</div>
            <div className={styles.decisionGridValue} style={{ fontStyle: "italic", color: "#0d2b52" }}>
              “{item.reason}”
            </div>
          </>
        )}
        <div className={`${styles.decisionGridLabel} mono`}>Observed</div>
        <div className={styles.decisionGridValue}>{item.observation}</div>
        <div className={`${styles.decisionGridLabel} mono`}>Implication</div>
        <div className={styles.decisionGridValue}>{item.implication}</div>
        {item.alternative && (
          <>
            <div className={`${styles.decisionGridLabel} mono`}>Alternative</div>
            <div className={styles.decisionGridValue} style={{ color: "#0b5f52" }}>
              {item.alternative}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function DecisionsSectionHead() {
  return (
    <SectionHead
      index="Section 03b · Analysis of managerial decisions"
      title="Each decision, and what it set in motion"
      lead="The decisions below are analysed in the order you took them: the situation you faced, the action you selected, the reasoning you recorded, and what that action is likely to produce in a workplace. Decisions marked consequential changed the ground for everything that followed."
    />
  );
}

export function PatternsBlock({ patterns }: { patterns: DecisionAnalysis["patterns"] }) {
  return (
    <div className={styles.cardTinted}>
      <div className={`${styles.kicker} mono`}>Recurring patterns across your decisions</div>
      {patterns.map((p, i) => (
        <div key={i} className={styles.findingRow} style={{ padding: "6px 0" }}>
          <div className={`${styles.findingNum} ${styles.findingNumBlue} mono`}>{i + 1}</div>
          <div style={{ flex: 1 }}>
            <div className={styles.findingTitle} style={{ fontSize: "10.4px" }}>
              {p.title}
            </div>
            <div className={styles.findingBody} style={{ fontSize: "9.6px" }}>
              {p.body}
            </div>
            <EvidenceTag pages={p.pages} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── 5. Strengths and behavioural gaps ────────────────────────────────── */

function FindingList({
  findings,
  variant,
  startIndex = 0,
}: {
  findings: Finding[];
  variant: "good" | "warn";
  startIndex?: number;
}) {
  return (
    <div>
      {findings.map((f, i) => (
        <div key={i} className={styles.findingRow}>
          <div
            className={`${styles.findingNum} ${variant === "good" ? styles.findingNumGood : styles.findingNumWarn} mono`}
          >
            {startIndex + i + 1}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className={styles.findingTitle}>{f.title}</div>
            <div className={styles.findingBody}>{f.body}</div>
            {f.quote && (
              <Quote text={f.quote.text} meta={`Your reasoning — Page ${f.quote.page}`} />
            )}
            <EvidenceTag pages={f.pages} />
          </div>
        </div>
      ))}
    </div>
  );
}

export type FindingBlock =
  | { group: "strengths"; finding: Finding; index: number }
  | { group: "gaps"; finding: Finding; index: number }
  | { group: "coverage" };

/**
 * Strengths and gaps are flowed as a single section so that two short lists do
 * not leave one page nearly empty. Each page re-opens whichever group it starts
 * inside, so a list that spans a page break stays legible.
 */
export function FindingsSection({
  blocks,
  showHead,
  coverageNotes,
}: {
  blocks: FindingBlock[];
  showHead: boolean;
  coverageNotes?: string[];
}) {
  // Split the page's blocks into consecutive runs of the same group.
  const runs: { group: FindingBlock["group"]; blocks: FindingBlock[] }[] = [];
  blocks.forEach((b) => {
    const last = runs[runs.length - 1];
    if (last && last.group === b.group) last.blocks.push(b);
    else runs.push({ group: b.group, blocks: [b] });
  });

  return (
    <>
      {showHead && (
        <SectionHead
          index="Section 04 · Strengths and behavioural gaps"
          title="What held, and what was exposed"
          lead="Both lists come from the same evidence: the actions you selected and what the scenario did in response. Strengths are approaches the path shows working; gaps are points where the route left something unaddressed — readings of particular decisions, not verdicts on your judgement in general."
        />
      )}

      {runs.map((run, ri) => {
        if (run.group === "coverage") {
          return (
            <div key={`run-${ri}`} className={styles.noteBox} style={{ marginTop: "11px" }}>
              <strong style={{ color: "#0d2b52" }}>
                What this exercise could not establish.{" "}
              </strong>
              {(coverageNotes || []).join(" ")}
            </div>
          );
        }

        const isStrengths = run.group === "strengths";
        const findings = run.blocks
          .filter(
            (b): b is Extract<FindingBlock, { finding: Finding }> => "finding" in b
          )
          .map((b) => b.finding);
        const startIndex =
          (run.blocks[0] as Extract<FindingBlock, { index: number }>).index;
        const continued = startIndex > 0;

        return (
          <div
            key={`run-${ri}`}
            className={isStrengths ? styles.callout : styles.calloutRed}
            style={{ marginBottom: ri === runs.length - 1 ? 0 : "11px" }}
          >
            <div
              className={`${isStrengths ? styles.calloutTitle : styles.calloutTitleRed} mono`}
            >
              {isStrengths
                ? `Demonstrated strengths${continued ? " (continued)" : ""}`
                : `Potential blind spots and areas for reflection${continued ? " (continued)" : ""}`}
            </div>
            <FindingList
              findings={findings}
              variant={isStrengths ? "good" : "warn"}
              startIndex={startIndex}
            />
          </div>
        );
      })}
    </>
  );
}

/* ── 6. Decision theme map ────────────────────────────────────────────── */

export function ThemeMapSection({
  a,
  themes,
  showHead,
}: {
  a: DecisionAnalysis;
  themes: ThemeFinding[];
  showHead: boolean;
}) {
  return (
    <>
      {showHead && (
        <>
          <SectionHead
            index="Section 05 · Decision theme map"
            title="Which decisions spoke to which behaviour"
            lead="Columns are your decisions in the order you took them, identified by page and option. A marked cell means that decision carried evidence about that behaviour; an empty cell means it did not. Nothing here is counted, weighted or scored."
          />

          <div style={{ marginBottom: "7px" }}>
            <ThemeMatrix evidence={a.evidence} themes={a.themes} width={682} />
          </div>
          <ThemeMatrixLegend style={{ marginBottom: "12px" }} />
        </>
      )}

      <h4 className={styles.subHead}>
        {showHead ? "Reading each theme" : "Reading each theme (continued)"}
      </h4>
      <div>
        {themes.map((t) => (
          <div key={t.key} className={styles.themeRow}>
            <div className={styles.themeRowMain}>
              <div className={styles.themeRowTitle}>{t.title}</div>
              <div className={styles.themeRowText}>{t.summary}</div>
            </div>
            <div style={{ flex: "0 0 128px", textAlign: "right", paddingTop: "1px" }}>
              {statusPill(t.status, t.statusTone)}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/* ── 7. People management ─────────────────────────────────────────────── */

export function PeopleSection({
  people,
  showHead = true,
  startIndex = 0,
  synthesis,
}: {
  people: PeopleFinding[];
  showHead?: boolean;
  startIndex?: number;
  synthesis?: string;
}) {
  return (
    <>
      {showHead && (
        <SectionHead
          index="Section 06 · Decision-making and people management"
          title="How you handled the person, not just the problem"
          lead="The scenario puts five recognisable people-management demands in front of a manager. Each is examined below against what your path actually did; where the route you took never raised one, that is stated rather than filled in."
        />
      )}

      {people.map((p, i) => (
        <div key={p.key} className={styles.findingRow} style={{ padding: "9px 0" }}>
          <div
            className={`${styles.findingNum} ${p.evidenced ? styles.findingNumBlue : styles.findingNumWarn} mono`}
          >
            {startIndex + i + 1}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                gap: "10px",
              }}
            >
              <div className={styles.findingTitle}>{p.title}</div>
              <span
                className={`${styles.pill} ${p.evidenced ? styles.pillGood : styles.pillNeutral}`}
              >
                {p.evidenced ? "Evidenced" : "Not raised on your path"}
              </span>
            </div>
            <div className={styles.findingBody}>{p.body}</div>
            <EvidenceTag pages={p.pages} />
          </div>
        </div>
      ))}

      {synthesis && (
        <div className={styles.callout} style={{ marginTop: "11px" }}>
          <div className={`${styles.calloutTitle} mono`}>
            What the five, taken together, suggest
          </div>
          <div className={styles.findingBody}>{synthesis}</div>
        </div>
      )}
    </>
  );
}

/* ── 8. Development priorities ────────────────────────────────────────── */

export function PrioritiesSection({
  priorities,
  showHead = true,
  startIndex = 0,
}: {
  priorities: Priority[];
  showHead?: boolean;
  startIndex?: number;
}) {
  return (
    <>
      {showHead && (
        <SectionHead
          index="Section 07 · Personal development"
          title="Your development priorities"
          lead="Each priority answers to something specific in your path — an ending you reached, a theme the evidence left exposed, or an area the route never tested. The actions beneath each one are intended to be used in live managerial situations, not in a classroom."
        />
      )}

      {priorities.map((p, i) => (
        <div key={i} className={styles.priorityCard}>
          <div className={styles.priorityHead}>
            <div className={`${styles.priorityNum} mono`}>{startIndex + i + 1}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className={styles.findingTitle} style={{ fontSize: "11.5px" }}>
                {p.title}
              </div>
              <div className={`${styles.prioritySource} mono`}>Drawn from: {p.source}</div>
            </div>
          </div>
          <div className={styles.findingBody} style={{ marginBottom: "6px" }}>
            {p.rationale}
          </div>
          <ul className={styles.bullets}>
            {p.actions.map((act, ai) => (
              <li key={ai} className={styles.bulletItem} style={{ fontSize: "9.6px" }}>
                <span className={styles.bulletDot}>▸</span>
                <span>{act}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

/* ── 9. 30-day roadmap ────────────────────────────────────────────────── */

export function RoadmapSection({ a }: { a: DecisionAnalysis }) {
  const alternatives = a.evidence
    .filter((e) => e.alternative)
    .slice(0, 3);

  return (
    <>
      <SectionHead
        index="Section 07b · 30-day development roadmap"
        title="The next thirty days"
        lead="A four-week sequence built from your own priorities, designed around one live situation in your team rather than a general reading list. Each week names what to do and what would be observable if it worked."
      />

      <RoadmapTimeline weeks={a.roadmap} width={682} />
      <div style={{ marginTop: "8px", marginBottom: "11px" }}>
        <RoadmapCards weeks={a.roadmap} columns={2} />
      </div>

      {alternatives.length > 0 && (
        <div className={styles.cardTinted}>
          <div className={`${styles.kicker} mono`}>
            Alternative approaches worth considering in similar situations
          </div>
          {alternatives.map((alt, i) => (
            <div key={i} className={styles.findingRow} style={{ padding: "5px 0" }}>
              <div className={`${styles.findingNum} ${styles.findingNumBlue} mono`}>
                {alt.page}
              </div>
              <div style={{ flex: 1 }}>
                <div className={styles.findingTitle} style={{ fontSize: "10px" }}>
                  Instead of: {alt.actionLabel}
                </div>
                <div className={styles.findingBody} style={{ fontSize: "9.5px" }}>
                  {alt.alternative}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

/* ── 10. Personal reflections ─────────────────────────────────────────── */

const RELATION_LABEL: Record<ReflectionLink["relation"], { label: string; cls: string }> = {
  corroborated: { label: "Matches the path", cls: styles.relationCorroborated },
  extends: { label: "Goes beyond the path", cls: styles.relationExtends },
  counterpoint: { label: "Worth weighing", cls: styles.relationCounterpoint },
};

export function ReflectionsSection({
  links,
  synthesis,
  showHead,
}: {
  links: ReflectionLink[];
  synthesis?: string;
  showHead: boolean;
}) {
  return (
    <>
      {showHead && (
        <SectionHead
          index="Section 08 · Personal reflections"
          title="Your own notes, read against your decisions"
          lead="These are the action points and learning notes you recorded during the exercise. They are set here against what the decision path actually shows, so that each one can be judged as either confirmed by your own behaviour or as an intention still to be tested."
        />
      )}

      {synthesis && (
        <div className={styles.callout} style={{ marginBottom: "11px" }}>
          <div className={`${styles.calloutTitle} mono`}>Reading your reflections together</div>
          <div className={styles.findingBody}>{synthesis}</div>
        </div>
      )}

      {links.length === 0 && !synthesis && (
        <div className={styles.noteBox}>No further reflections were recorded.</div>
      )}

      {links.map((l, i) => (
        <div key={i} className={styles.reflectionRow}>
          <div>
            <div className={`${styles.reflectionSource} mono`}>{l.sourceLabel}</div>
            <div className={styles.reflectionText}>{l.text}</div>
          </div>
          <div>
            <span className={`${styles.relationTag} ${RELATION_LABEL[l.relation].cls} mono`}>
              {RELATION_LABEL[l.relation].label}
            </span>
            <div className={styles.reflectionLink}>{l.connection}</div>
            <EvidenceTag pages={l.pages} />
          </div>
        </div>
      ))}
    </>
  );
}
