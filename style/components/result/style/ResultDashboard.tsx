// Leadership Style & Adaptability — single-screen result dashboard.
//
// Same shape as the other tools in the suite: a compact title bar, a row of
// KPI tiles, then a twelve-column grid of dense cards. A manager should be
// able to read their dominant and secondary style, compare all four, see how
// their behaviour moved across the eight situations, and find their strengths
// and development areas without scrolling through a narrative.
//
// A server component: everything interpretive is computed once on the server
// from the stored answers (lib/style/insights.ts -> lib/style/dashboard.ts)
// and handed to the three client cards that need hover, focus and selection.
// The long-form interpretation lives in the detailed report, linked above.
import React from "react";
import { NavButton } from "@/components/ui/NavButton";
import type {
  DashboardModel,
  SituationPoint,
  StylePoint,
} from "@/lib/style/dashboard";
import { StyleBarsCard } from "./StyleBarsCard";
import { StyleRadarCard } from "./StyleRadarCard";
import { ScenarioExplorer } from "./ScenarioExplorer";
import styles from "@/app/result/[id]/dashboard.module.css";

export interface ResultDashboardProps {
  assessmentId: string;
  fullName: string;
  organization?: string | null;
  designation?: string | null;
  completedAtIso: string | null;
  model: DashboardModel;
  stylePoints: StylePoint[];
  situationPoints: SituationPoint[];
  header: React.ReactNode;
}

export function ResultDashboard({
  assessmentId,
  fullName,
  organization,
  designation,
  completedAtIso,
  model,
  stylePoints,
  situationPoints,
  header,
}: ResultDashboardProps) {
  const completedLabel = completedAtIso
    ? new Date(completedAtIso).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  const metaParts = [
    fullName,
    organization || null,
    designation || null,
    completedLabel ? `Completed ${completedLabel}` : null,
    "8 situations · 24 statements · scale 1–7",
  ].filter(Boolean) as string[];

  return (
    <div className={styles.shell}>
      {header}

      <section className={styles.titleBar}>
        <div className={styles.titleLeft}>
          <div className={styles.eyebrow}>Leadership Style &amp; Adaptability</div>
          <h1 className={styles.title}>Your Leadership Profile</h1>
          <div className={styles.subtitle}>
            {metaParts.map((part, i) => (
              <React.Fragment key={part}>
                {i > 0 && <span className={styles.subtitleDot}>•</span>}
                <span>{part}</span>
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className={styles.titleActions}>
          <NavButton
            href={`/report/${assessmentId}`}
            className="btn btn-primary"
            style={{ padding: "9px 20px", fontSize: "13.5px", fontWeight: 700 }}
            loadingText="Opening report…"
          >
            View detailed report →
          </NavButton>
          <NavButton
            href={`/report/${assessmentId}?autoDownload=true`}
            className="btn btn-secondary"
            style={{ padding: "9px 18px", fontSize: "13.5px" }}
            loadingText="Generating PDF…"
          >
            Download PDF ↓
          </NavButton>
        </div>
      </section>

      <div className={styles.grid}>
        {/* ---------- KPI tiles ---------- */}
        <div className={styles.kpiZone}>
          {model.hero.stats.map((stat) => (
            <div key={stat.label} className={styles.kpiTile}>
              <span className={styles.kpiLabel}>{stat.label}</span>
              <span
                className={`${styles.kpiValue} ${
                  /^[\d.]/.test(stat.value) ? styles.kpiValueMono : ""
                }`}
              >
                {stat.value}
              </span>
              <span className={styles.kpiNote}>{stat.note}</span>
            </div>
          ))}
        </div>

        {/* ---------- dominant profile ---------- */}
        <div className={`${styles.card} ${styles.profileZone}`}>
          <div className={styles.cardEyebrow}>{model.hero.kicker}</div>
          <div className={styles.profileStyle}>{model.hero.name}</div>
          <span className={styles.profileScore}>
            {model.hero.codes.join(" · ")} — {model.hero.scoreLabel}
          </span>
          <p className={styles.profileDesc}>{model.hero.description}</p>
          <div className={styles.profileChips}>
            {model.hero.chips.map((chip) => (
              <span key={chip.label} className={styles.profileChip}>
                {chip.label}
                <span className={styles.profileChipVal}>{chip.value}</span>
              </span>
            ))}
          </div>
          {model.dataCaveat && <p className={styles.cardFoot}>{model.dataCaveat}</p>}
        </div>

        {/* ---------- four-style bars ---------- */}
        <div className={styles.barsZone}>
          <StyleBarsCard points={stylePoints} note={model.distributionNote} />
        </div>

        {/* ---------- radar ---------- */}
        <div className={styles.radarZone}>
          <StyleRadarCard points={stylePoints} note={model.radarNote} />
        </div>

        {/* ---------- scenario heatmap + panel ---------- */}
        <ScenarioExplorer situations={situationPoints} note={model.heatmapNote} />

        {/* ---------- strengths ---------- */}
        <div className={`${styles.card} ${styles.strengthZone}`}>
          <div className={styles.pillarHead}>
            <span className={styles.pillarBadge}>✓</span>
            <div>
              <div className={styles.cardEyebrow}>Grounded in your answers</div>
              <h2 className={styles.cardTitle}>Leadership strengths</h2>
            </div>
          </div>
          <div className={styles.pillarList}>
            {model.strengths.map((item) => (
              <div key={item.title} className={styles.pillarItem}>
                <span className={styles.pillarDot} />
                <div className={styles.pillarText}>
                  <div className={styles.pillarTitle}>{item.title}</div>
                  <div className={styles.pillarEvidence}>{item.evidence}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ---------- development ---------- */}
        <div className={`${styles.card} ${styles.devZone}`}>
          <div className={styles.pillarHead}>
            <span className={`${styles.pillarBadge} ${styles.pillarBadgeDev}`}>!</span>
            <div>
              <div className={styles.cardEyebrow}>Where to look first</div>
              <h2 className={styles.cardTitle}>Development opportunities</h2>
            </div>
          </div>
          <div className={styles.pillarList}>
            {model.development.map((item) => (
              <div key={item.title} className={styles.pillarItem}>
                <span className={`${styles.pillarDot} ${styles.pillarDotDev}`} />
                <div className={styles.pillarText}>
                  <div className={styles.pillarTitle}>{item.title}</div>
                  <div className={styles.pillarEvidence}>{item.evidence}</div>
                </div>
              </div>
            ))}
          </div>
          <p className={styles.cardFoot}>
            Your 30-day development plan, with specific actions and progress indicators, is in the
            detailed report.
          </p>
        </div>
      </div>
    </div>
  );
}
