import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import type { ConflictScores } from "@/lib/conflict/scoring";
import { CONFLICT_ORDER, CONFLICT_MAPPING, type ConflictIntention } from "@/lib/conflict/scoreKey";
import { STYLE_META } from "@/lib/conflict/styleMeta";
import styles from "./dashboard.module.css";

interface PageProps {
  params: Promise<{ id: string }>;
}

const MAX_SCALE = 15;
const RADAR_RINGS = [3, 6, 9, 12, 15];

function capitalize(s: string): string {
  return s.length ? s[0].toUpperCase() + s.slice(1) : s;
}

// Minimal inline KPI icons, scoped to this page — no icon library dependency.
function IconFlag() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 21V4" />
      <path d="M5 4h11l-2.5 4L16 12H5" />
    </svg>
  );
}

function IconGauge() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 15a8 8 0 1 1 16 0" />
      <path d="M12 15l3.5-4.5" />
      <path d="M12 15h.01" />
    </svg>
  );
}

function IconGap() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 17V9" />
      <path d="M17 17V5" />
      <path d="M4 20h16" />
    </svg>
  );
}

function IconSpread() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v3" />
      <path d="M12 18v3" />
      <path d="M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
    </svg>
  );
}

// Small inline radar chart, scoped to this page only (not the shared
// components/report/conflict/RadarChart.tsx used by the detailed report).
function IntentionRadar({
  totals,
  primaryStyles,
  size = 190,
}: {
  totals: Record<ConflictIntention, number>;
  primaryStyles: ConflictIntention[];
  size?: number;
}) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.36;
  const n = CONFLICT_ORDER.length;
  const angleFor = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2;
  const pointFor = (i: number, value: number) => {
    const r = (Math.max(0, value) / MAX_SCALE) * radius;
    const a = angleFor(i);
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  };

  const dataPoints = CONFLICT_ORDER.map((intention, i) => pointFor(i, totals[intention] || 0));
  const dataPath =
    dataPoints.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ") + " Z";

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      role="img"
      aria-label="Radar chart of the five conflict-handling intention scores"
    >
      {RADAR_RINGS.map((ringVal) => {
        const ringPts = CONFLICT_ORDER.map((_, i) => pointFor(i, ringVal));
        const ringPath =
          ringPts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ") + " Z";
        return (
          <path key={ringVal} d={ringPath} fill="none" stroke="#e2e8f0" strokeWidth={ringVal === 15 ? 1.3 : 1} />
        );
      })}

      {CONFLICT_ORDER.map((intention, i) => {
        const outer = pointFor(i, MAX_SCALE);
        return <line key={intention} x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke="#e2e8f0" strokeWidth={1} />;
      })}

      <g className={styles.radarData}>
        <path d={dataPath} fill="rgba(26,86,219,0.16)" stroke="#1a56db" strokeWidth={2} strokeLinejoin="round" />

        {dataPoints.map((p, i) => {
          const isTop = primaryStyles.includes(CONFLICT_ORDER[i]);
          return (
            <circle
              key={CONFLICT_ORDER[i]}
              cx={p.x}
              cy={p.y}
              r={isTop ? 4.5 : 3.5}
              fill={isTop ? "#1a56db" : "#ffffff"}
              stroke="#1a56db"
              strokeWidth={1.5}
            />
          );
        })}
      </g>
    </svg>
  );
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
      .from("assessment_conflict")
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

  const isSingle = primaryStyles.length === 1;
  const singleName = isSingle ? primaryStyles[0] : null;
  const primaryLabel = isSingle ? (singleName as string) : primaryStyles.join(" & ");

  // KPI math
  const allValues = CONFLICT_ORDER.map((k) => totals[k] || 0);
  const maxScore = Math.max(...allValues);
  const minScore = Math.min(...allValues);
  const spread = maxScore - minScore;
  const nonPrimary = CONFLICT_ORDER.filter((k) => !primaryStyles.includes(k));
  const runnerUpScore = nonPrimary.length ? Math.max(...nonPrimary.map((k) => totals[k] || 0)) : null;
  const runnerUpStyles = runnerUpScore === null ? [] : nonPrimary.filter((k) => (totals[k] || 0) === runnerUpScore);
  const gap = runnerUpScore === null ? null : maxScore - runnerUpScore;
  const leastStyles = CONFLICT_ORDER.filter((k) => (totals[k] || 0) === minScore);
  const leastLabel = leastStyles.join(" & ");

  const displayName = profile.full_name || user.email?.split("@")[0] || "You";

  // Verdict copy, built from the shared reference descriptions (read-only import).
  let verdictText: string;
  let verdictWorkplaceText: string;
  let verdictAxis: string | null = null;
  if (isSingle && singleName) {
    const meta = STYLE_META[singleName as ConflictIntention];
    verdictText = `${capitalize(meta.shortDef)}.`;
    verdictWorkplaceText = `At work: ${capitalize(meta.workplaceImplication)}.`;
    verdictAxis = meta.axis;
  } else {
    verdictText = `No single intention dominates: ${primaryStyles.join(
      " and "
    )} are equally your strongest responses (${maxScore}/15 each).`;
    verdictWorkplaceText = "A flexible, context-dependent approach to conflict.";
  }

  return (
    <div className={styles.page}>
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

      {/* Compact title bar */}
      <section className={styles.titleBar}>
        <div className={styles.titleBarInner}>
          <div className={styles.titleLeft}>
            <span className={`${styles.eyebrow} mono`}>Conflict-Handling Intention Profile</span>
            <h1 className={`${styles.pageTitle} serif`}>Assessment Results</h1>
            <p className={styles.subtitle}>
              {displayName} · <span className={styles.subtitleStrong}>{primaryLabel}</span> primary · spread{" "}
              {spread} pts across five intentions
            </p>
          </div>

          <div className={styles.titleActions}>
            <div className={styles.ctaWrap}>
              <NavButton
                href={`/report/${assessment.id}`}
                className={`btn ${styles.ctaPrimary}`}
                loadingText="Opening report…"
              >
                View report →
              </NavButton>
              <span className={styles.ctaCaption}>15-page report · intention-by-intention breakdown · exports to PDF</span>
            </div>
          </div>
        </div>
      </section>

      {/* Dashboard */}
      <main className={styles.main}>
        {/* KPI row */}
        <div className={styles.kpiRow}>
          <div className={`${styles.kpiTile} ${styles.kpiTileAccent}`}>
            <div className={styles.kpiTop}>
              <span className={styles.kpiLabel}>Primary Intention</span>
              <span className={styles.kpiIcon}><IconFlag /></span>
            </div>
            <span className={`${styles.kpiValue} ${styles.kpiValueAccent} serif`}>{primaryLabel}</span>
            <span className={styles.kpiSub}>{isSingle ? "Clear leader" : "Tied for top"}</span>
          </div>

          <div className={styles.kpiTile}>
            <div className={styles.kpiTop}>
              <span className={styles.kpiLabel}>Primary Score</span>
              <span className={styles.kpiIcon}><IconGauge /></span>
            </div>
            <span className={`${styles.kpiValue} mono`}>
              {maxScore} <span style={{ fontSize: 13, color: "#94a3b8", fontWeight: 600 }}>/ 15</span>
            </span>
            <span className={styles.kpiSub}>Scale runs 3 (low) to 15 (high)</span>
          </div>

          <div className={styles.kpiTile}>
            <div className={styles.kpiTop}>
              <span className={styles.kpiLabel}>Gap to Runner-up</span>
              <span className={styles.kpiIcon}><IconGap /></span>
            </div>
            <span className={`${styles.kpiValue} mono`}>{gap === null ? "—" : `+${gap}`}</span>
            <span className={styles.kpiSub}>
              {runnerUpStyles.length ? `vs ${runnerUpStyles.join(" & ")}` : "All five tied"}
            </span>
          </div>

          <div className={styles.kpiTile}>
            <div className={styles.kpiTop}>
              <span className={styles.kpiLabel}>Spread (Max − Min)</span>
              <span className={styles.kpiIcon}><IconSpread /></span>
            </div>
            <span className={`${styles.kpiValue} mono`}>{spread}</span>
            <span className={styles.kpiSub}>
              {maxScore} high · {minScore} low
            </span>
          </div>
        </div>

        {/* Verdict + bars + radar */}
        <div className={styles.contentGrid}>
          <div className={`${styles.card} ${styles.verdictCard}`}>
            <div className={styles.cardEyebrow}>Verdict</div>
            <div className={styles.cardTitle}>Your Profile</div>
            <div className={styles.verdictBody}>
              <div className={styles.verdictNameWrap}>
                <span className={styles.verdictGlow} />
                <h2 className={`${styles.verdictName} serif`}>{primaryLabel}</h2>
              </div>
              {verdictAxis && <div className={`${styles.verdictAxis} mono`}>{verdictAxis}</div>}
              <p className={styles.verdictText}>{verdictText}</p>
              <p className={styles.verdictTextMuted}>{verdictWorkplaceText}</p>
              <div className={styles.verdictPills}>
                <span className={`${styles.pill} ${styles.pillMost} mono`}>Most used · {primaryLabel}</span>
                <span className={`${styles.pill} ${styles.pillLeast} mono`}>Least used · {leastLabel}</span>
              </div>
            </div>
          </div>

          <div className={`${styles.card} ${styles.barsCard}`}>
            <div className={styles.cardEyebrow}>Intention Breakdown</div>
            <h2 className={`${styles.cardTitle} serif`}>Five Conflict-Handling Intentions</h2>
            <p className={styles.cardDesc}>Scale 3 (low) – 15 (high). Highlighted bar is your primary approach.</p>

            <div className={styles.barsList}>
              {CONFLICT_ORDER.map((intention) => {
                const total = totals[intention] || 0;
                const isTop = primaryStyles.includes(intention);
                const pctOfRange = Math.max(0, Math.min(100, ((total - 3) / 12) * 100));
                return (
                  <div className={styles.barRow} key={intention}>
                    <span className={`${styles.barLabel} ${isTop ? styles.barLabelTop : ""}`}>{intention}</span>
                    <div className={styles.barTrack}>
                      <div
                        className={`${styles.barFill} ${isTop ? styles.barFillTop : ""}`}
                        style={{ width: `${Math.max(4, pctOfRange)}%` }}
                      />
                    </div>
                    <span className={`${styles.barValue} ${isTop ? styles.barValueTop : ""} mono`}>{total}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={`${styles.card} ${styles.radarCard}`}>
            <div className={styles.cardEyebrow}>Shape of the Profile</div>
            <h2 className={`${styles.cardTitle} serif`}>Radar</h2>
            <IntentionRadar totals={totals} primaryStyles={primaryStyles} size={212} />
            <div className={styles.radarLegend}>
              {CONFLICT_ORDER.map((intention) => {
                const isTop = primaryStyles.includes(intention);
                return (
                  <div
                    key={intention}
                    className={`${styles.radarLegendRow} ${isTop ? styles.radarLegendRowTop : ""}`}
                  >
                    <span>
                      <span className={`${styles.radarDot} ${isTop ? styles.radarDotTop : ""}`} />
                      {intention}
                    </span>
                    <span className="mono">{totals[intention] || 0}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Scoring matrix */}
        <div className={`${styles.card} ${styles.matrixCard}`}>
          <div className={styles.cardEyebrow}>Scoring Matrix</div>
          <h2 className={`${styles.cardTitle} serif`}>Scoring Summary</h2>
          <p className={styles.cardDesc}>
            The original 3×5 rating matrix showing individual ratings for each statement and column totals.
          </p>

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  {CONFLICT_ORDER.map((colName) => {
                    const isTopCol = primaryStyles.includes(colName);
                    return (
                      <th key={colName} className={`${styles.th} ${isTopCol ? styles.thTop : ""}`}>
                        {colName}
                        {isTopCol && <div className={`${styles.thTag} mono`}>★ Primary</div>}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {[0, 1, 2].map((rIndex) => (
                  <tr key={rIndex}>
                    {CONFLICT_ORDER.map((colName, cIndex) => {
                      const val = rows[rIndex]?.[cIndex] ?? 0;
                      const qNum = CONFLICT_MAPPING[colName][rIndex];
                      const isTopCol = primaryStyles.includes(colName);
                      return (
                        <td key={colName} className={`${styles.td} ${isTopCol ? styles.tdTop : ""} mono`}>
                          <span className={`${styles.qTag} ${isTopCol ? styles.qTagTop : ""}`}>Q{qNum} ·</span>
                          <strong className={`${styles.cellVal} ${isTopCol ? styles.cellValTop : ""}`}>{val}</strong>
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr className={styles.totalRow}>
                  {CONFLICT_ORDER.map((colName) => {
                    const total = totals[colName] ?? 0;
                    const isTopCol = primaryStyles.includes(colName);
                    return (
                      <td
                        key={colName}
                        className={`${isTopCol ? styles.totalCellTop : styles.totalCell} mono`}
                      >
                        <span className={`${styles.totalLabel} ${isTopCol ? styles.totalLabelTop : ""}`}>Total</span>
                        {total}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
