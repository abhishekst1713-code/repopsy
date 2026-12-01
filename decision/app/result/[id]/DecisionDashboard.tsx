"use client";

import { useMemo, useState } from "react";
import { NavButton } from "@/components/ui/NavButton";
import type {
  DecisionAnalysis,
  EvidenceItem,
  FlowNode,
  Tone,
} from "@/lib/decision/analysis";
import styles from "./dashboard.module.css";

interface Props {
  id: string;
  analysis: DecisionAnalysis;
}

const TONE_PILL: Record<Tone, string> = {
  good: styles.pillGood,
  warn: styles.pillWarn,
  severe: styles.pillSevere,
  mixed: styles.pillMixed,
  neutral: styles.pillNeutral,
};

const TONE_ACCENT: Record<Tone, string> = {
  good: "#0f766e",
  warn: "#b91c1c",
  severe: "#9f1239",
  mixed: "#b45309",
  neutral: "#1a56db",
};

function EvidencePages({ pages }: { pages: number[] }) {
  if (!pages.length) return null;
  const sorted = Array.from(new Set(pages)).sort((a, b) => a - b);
  return (
    <div>
      <span className={`${styles.evidenceTag} mono`}>
        {sorted.map((p) => `Pg ${p}`).join(" · ")}
      </span>
    </div>
  );
}

export function DecisionDashboard({ id, analysis }: Props) {
  const nodes = analysis.journey.nodes;

  // Default the journey detail to the first node that carries an analysed action.
  const firstMeaningful = useMemo(() => {
    const idx = nodes.findIndex((n) => n.actionLabel);
    return idx === -1 ? 0 : idx;
  }, [nodes]);

  const [selectedNode, setSelectedNode] = useState(firstMeaningful);
  const [openTheme, setOpenTheme] = useState<string | null>(null);

  const evidenceByStep = useMemo(() => {
    const map = new Map<number, EvidenceItem>();
    analysis.evidence.forEach((e) => map.set(e.stepIndex, e));
    return map;
  }, [analysis.evidence]);

  // Each flow node records the step it came from, so the analysis for a
  // selected step is an exact lookup even when a page was visited twice.
  const node: FlowNode | undefined = nodes[selectedNode];
  const detail: EvidenceItem | undefined = node
    ? evidenceByStep.get(node.stepIndex)
    : undefined;

  return (
    <div className={styles.shell}>
      {/* ── A. Executive decision profile — hero ─────────────────────── */}
      <section className={styles.hero}>
        <div className={styles.heroOrb} />
        <div style={{ position: "relative", zIndex: 2, minWidth: 0 }}>
          <div className={`${styles.heroEyebrow} mono`}>
            Managerial decision intelligence · Exercise complete
          </div>
          <h1 className={`${styles.heroTitle} serif`}>{analysis.profile.headline}</h1>
          <p className={styles.heroSub}>{analysis.profile.managerialSummary}</p>
          <div className={styles.heroMetaRow}>
            <span className={`${styles.heroChip} ${styles.heroChipStrong}`}>
              Ending · Page {analysis.outcome.page}
            </span>
            <span className={styles.heroChip}>{analysis.outcome.title}</span>
            <span className={styles.heroChip}>
              {analysis.journey.decisionCount} decisions
            </span>
            <span className={styles.heroChip}>
              {analysis.journey.pagesVisited.length} pages reached
            </span>
            {analysis.journey.backCount > 0 && (
              <span className={styles.heroChip}>
                {analysis.journey.backCount} return
                {analysis.journey.backCount === 1 ? "" : "s"} to an earlier decision
              </span>
            )}
          </div>
        </div>

        <div className={styles.heroActions}>
          <NavButton
            href={`/report/${id}`}
            className={styles.btnPrimary}
            loadingText="Opening report…"
          >
            Open detailed report →
          </NavButton>
          <NavButton
            href={`/report/${id}?autoDownload=true`}
            className={styles.btnGhost}
            loadingText="Preparing PDF…"
          >
            Download PDF
          </NavButton>
          <NavButton
            href="/dashboard"
            className={styles.btnQuiet}
            loadingText="Loading…"
          >
            ← Back to dashboard
          </NavButton>
        </div>
      </section>

      {/* ── Top row: profile · journey · behaviour themes ────────────── */}
      <div className={styles.rowTop}>
        {/* A. Executive interpretation */}
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <span className={styles.panelTitle}>Executive interpretation</span>
            <span className={styles.panelHint}>From your decisions</span>
          </div>
          <div className={`${styles.panelBody} ${styles.scrollTall}`}>
            <p className={styles.paraLead}>{analysis.profile.subline}</p>
            {analysis.profile.interpretation.map((p, i) => (
              <p key={i} className={styles.para}>
                {p}
              </p>
            ))}

            <div className={`${styles.miniHead} mono`}>Key decision-making tendencies</div>
            {analysis.profile.tendencies.map((t, i) => (
              <div key={i} className={styles.tendency}>
                <span className={styles.tendencyDot}>▸</span>
                <span>
                  <span className={styles.tendencyLabel}>{t.label}.</span> {t.detail}
                </span>
              </div>
            ))}

            {analysis.coverage.notes.length > 0 && (
              <>
                <div className={`${styles.miniHead} mono`}>What this exercise cannot show</div>
                {analysis.coverage.notes.map((n, i) => (
                  <p key={i} className={styles.para} style={{ fontSize: "11px" }}>
                    {n}
                  </p>
                ))}
              </>
            )}
          </div>
        </section>

        {/* B. Decision journey visualisation */}
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <span className={styles.panelTitle}>Your decision journey</span>
            <span className={styles.panelHint}>Select a step to examine it</span>
          </div>

          <div className={styles.journeyWrap}>
            <div className={styles.rail}>
              {nodes.map((n, i) => {
                const accent = TONE_ACCENT[n.tone];
                return (
                  <div key={`${n.page}-${i}`}>
                    <button
                      type="button"
                      onClick={() => setSelectedNode(i)}
                      className={`${styles.railItem} ${
                        i === selectedNode ? styles.railItemActive : ""
                      } ${n.abandoned ? styles.railItemAbandoned : ""}`}
                      style={{ borderLeftColor: n.abandoned ? "#94a3b8" : accent }}
                    >
                      <div className={styles.railTop}>
                        <span
                          className={`${styles.railPage} mono`}
                          style={{ color: n.abandoned ? "#94a3b8" : accent }}
                        >
                          Page {n.page}
                          {n.isEnding ? " · ending" : ""}
                        </span>
                        {(n.letter || n.answer) && (
                          <span
                            className={`${styles.railBadge} mono`}
                            style={{ background: n.abandoned ? "#94a3b8" : accent }}
                          >
                            {n.letter ? n.letter.toUpperCase() : n.answer?.toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className={styles.railLabel}>{n.label}</div>
                      {n.actionLabel && (
                        <div className={styles.railAction}>{n.actionLabel}</div>
                      )}
                      {n.abandoned && (
                        <div className={`${styles.railNote} mono`}>
                          ↩ WENT BACK
                          {n.returnedTo ? ` TO PAGE ${n.returnedTo}` : ""}
                        </div>
                      )}
                      {n.reEntry && !n.abandoned && (
                        <div
                          className={`${styles.railNote} mono`}
                          style={{ color: "#1a56db" }}
                        >
                          ↪ RESUMED HERE
                        </div>
                      )}
                    </button>
                    {i < nodes.length - 1 && <div className={styles.railConnector} />}
                  </div>
                );
              })}
            </div>

            <div className={styles.detail}>
              {node ? (
                <>
                  <div className={`${styles.detailEyebrow} mono`}>
                    Page {node.page} · Step {selectedNode + 1} of {nodes.length}
                  </div>
                  <div className={styles.detailTitle}>
                    {node.actionLabel || node.label}
                  </div>
                  {node.situation && (
                    <div className={styles.detailSituation}>{node.situation}</div>
                  )}

                  {detail ? (
                    <>
                      {detail.reason && (
                        <>
                          <div className={`${styles.detailLabel} mono`}>
                            Your reason at the time
                          </div>
                          <div className={styles.detailQuote}>“{detail.reason}”</div>
                        </>
                      )}
                      <div className={`${styles.detailLabel} mono`}>What this shows</div>
                      <div className={styles.detailText}>{detail.observation}</div>
                      <div className={`${styles.detailLabel} mono`}>
                        Possible implications
                      </div>
                      <div className={styles.detailText}>{detail.implication}</div>
                      {detail.alternative && (
                        <>
                          <div className={`${styles.detailLabel} mono`}>
                            Worth considering instead
                          </div>
                          <div className={styles.detailAlt}>{detail.alternative}</div>
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      <div className={`${styles.detailLabel} mono`}>
                        {node.isEnding ? "How the exercise closed" : "On this page"}
                      </div>
                      <div className={styles.detailText}>
                        {node.isEnding ? analysis.outcome.statement : node.situation}
                      </div>
                      {node.isEnding && (
                        <>
                          <div className={`${styles.detailLabel} mono`}>
                            What reaching this ending indicates
                          </div>
                          <div className={styles.detailText}>{analysis.outcome.reading}</div>
                        </>
                      )}
                    </>
                  )}

                  {node.abandoned && (
                    <>
                      <div className={`${styles.detailLabel} mono`}>Change of direction</div>
                      <div className={styles.detailText}>
                        You left this branch and returned to Page {node.returnedTo}. The
                        decision to withdraw from a line of action is part of the record —
                        in a live situation the person on the other side of it has already
                        heard the first version.
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div className={styles.detailText}>No journey was recorded.</div>
              )}
            </div>
          </div>
        </section>

        {/* C. Decision-making behaviour insights */}
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <span className={styles.panelTitle}>Behaviour insights</span>
            <span className={styles.panelHint}>Tap to see the evidence</span>
          </div>
          <div className={`${styles.panelBody} ${styles.scrollTall}`}>
            {analysis.themes.map((t) => {
              const open = openTheme === t.key;
              const notes = [
                ...t.strengthNotes.map((n) => ({ ...n, kind: "+" as const })),
                ...t.mixedNotes.map((n) => ({ ...n, kind: "~" as const })),
                ...t.gapNotes.map((n) => ({ ...n, kind: "−" as const })),
              ];
              return (
                <button
                  key={t.key}
                  type="button"
                  className={styles.themeItem}
                  onClick={() => setOpenTheme(open ? null : t.key)}
                >
                  <div className={styles.themeTop}>
                    <span className={styles.themeName}>{t.title}</span>
                    <span className={`${styles.pill} ${TONE_PILL[t.statusTone]}`}>
                      {t.status}
                    </span>
                  </div>
                  <div className={styles.themeSummary}>{t.summary}</div>
                  {open && (
                    <div className={styles.themeNotes}>
                      <div
                        className={styles.themeNote}
                        style={{ color: "#64748b", fontStyle: "italic" }}
                      >
                        {t.lens}
                      </div>
                      {notes.map((n, i) => (
                        <div key={i} className={styles.themeNote}>
                          <span
                            className="mono"
                            style={{
                              fontWeight: 700,
                              color:
                                n.kind === "+"
                                  ? "#0b5f52"
                                  : n.kind === "−"
                                    ? "#a4161a"
                                    : "#92400e",
                            }}
                          >
                            {n.kind} Pg {n.page}
                          </span>
                          <span>{n.note}</span>
                        </div>
                      ))}
                      {notes.length === 0 && (
                        <div className={styles.themeNote}>
                          No decision on your path carried evidence about this.
                        </div>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* ── Bottom row: strengths · reflection areas · priorities ────── */}
      <div className={styles.rowBottom}>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <span className={styles.panelTitle}>Observed strengths</span>
            <span className={styles.panelHint}>Evidence-based</span>
          </div>
          <div className={`${styles.panelBody} ${styles.scrollShort}`}>
            {analysis.strengths.map((f, i) => (
              <div key={i} className={styles.finding}>
                <div className={`${styles.findingNum} ${styles.findingNumGood} mono`}>
                  {i + 1}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div className={styles.findingTitle}>{f.title}</div>
                  <div className={styles.findingBody}>{f.body}</div>
                  <EvidencePages pages={f.pages} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <span className={styles.panelTitle}>Areas for reflection</span>
            <span className={styles.panelHint}>Read as questions, not verdicts</span>
          </div>
          <div className={`${styles.panelBody} ${styles.scrollShort}`}>
            {analysis.reflections.map((f, i) => (
              <div key={i} className={styles.finding}>
                <div className={`${styles.findingNum} ${styles.findingNumWarn} mono`}>
                  {i + 1}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div className={styles.findingTitle}>{f.title}</div>
                  <div className={styles.findingBody}>{f.body}</div>
                  <EvidencePages pages={f.pages} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <span className={styles.panelTitle}>Development priorities</span>
            <span className={styles.panelHint}>
              {analysis.priorities.length} practical steps
            </span>
          </div>
          <div className={`${styles.panelBody} ${styles.scrollShort}`}>
            {analysis.priorities.map((p, i) => (
              <div key={i} className={styles.finding}>
                <div className={`${styles.findingNum} ${styles.findingNumBlue} mono`}>
                  {i + 1}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div className={styles.findingTitle}>{p.title}</div>
                  <div className={styles.findingBody}>{p.rationale}</div>
                  <ul className={styles.actionList}>
                    {p.actions.slice(0, 2).map((a, ai) => (
                      <li key={ai} className={styles.actionItem}>
                        <span className={styles.tendencyDot}>▸</span>
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className={styles.footNote}>
        This dashboard is built from your own decisions, written reasoning and
        reflections in this exercise. It contains no scores, percentages, rankings or
        comparisons with other participants, and it describes one scenario handled once
        — a sample of judgement rather than a measure of it. The{" "}
        <strong>detailed report</strong> sets out each decision, its possible
        consequences, the alternatives worth considering, and a 30-day development plan.
      </div>
    </div>
  );
}
