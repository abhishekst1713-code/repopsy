// My Selling Style — the result dashboard.
//
// A server component: it only reads the interpretation layer it is handed.
// Every figure comes from tryBuildSellingInsights, which rescores the stored
// answers with the untouched scoreSellingResponses, and nothing here is
// recomputed or reworded.
//
// Layout and colour live in ./dashboard.module.css, which follows the same
// design system as the Negotiation Style and Managerial Response Exercise
// dashboards: one blue hue, depth of blue carrying rank, a 12-column grid of
// zones with one card each, sized to be read on one screen.
//
// The radar is a client component (./charts) because hovering it explains what
// it is showing; nothing else here needs JavaScript.

import { Fragment } from "react";

import { NavButton } from "@/components/ui/NavButton";
import type { SellingInsights } from "@/lib/selling/insights";
import { SELLING_SCORE_KEY, SELLING_STYLE_ORDER, type SellingStyleKey } from "@/lib/selling/scoreKey";
import { ProfileRadarPanel, type StyleDatum } from "./charts";
import { RANK_FILL } from "./palette";
import s from "./dashboard.module.css";

const TOTAL = 12;

/** Worksheet column order — the order the answer key uses. */
const COLUMN_ORDER: SellingStyleKey[] = SELLING_STYLE_ORDER;

/**
 * Where the radar places each style. Walking the four in this order puts the
 * two task-driven approaches opposite the two relationship-driven ones, so the
 * shape leans in a direction that means something.
 */
const RADAR_ORDER: SellingStyleKey[] = ["AM", "AD", "ADV", "SA"];

interface ResultDashboardProps {
  insights: SellingInsights;
  /** Omitted in preview, which has no assessment to link to. */
  assessmentId?: string;
}

export function ResultDashboard({ insights, assessmentId }: ResultDashboardProps) {
  const {
    ranks,
    primaryRank,
    secondaryRank,
    shape,
    blend,
    choices,
    dimensions,
    situations,
    strengths,
    blindSpots,
    development,
    lowestRank,
  } = insights;

  const byKey = new Map(ranks.map((r) => [r.key, r]));
  const isTie = shape.tiedAtTop > 1;
  const topStyles = ranks.filter((r) => r.rank === 1);
  const margin = shape.topGap;

  const headline = isTie ? topStyles.map((r) => r.short).join(" / ") : primaryRank.name;

  const divergent = situations.filter((sit) => sit.divergesFromPrimary);

  // ---- radar ---------------------------------------------------------------
  const radarPoints: StyleDatum[] = RADAR_ORDER.map((key) => {
    const r = byKey.get(key)!;
    return {
      code: r.code,
      name: r.short,
      score: r.score,
      share: r.share,
      band: r.emphasis,
      meaning: r.orientation,
      isTop: r.rank === 1,
      rank: r.rank - 1,
    };
  });

  const shapeReading = shape.description;

  // ---- response sheet ------------------------------------------------------
  // One row per scenario, one column per style. For each scenario the answer
  // key says which option letter scores into which style, so the sheet shows
  // every option in its own column and fills the one that was chosen.
  const sheetRows = choices.map((c) => {
    const key = SELLING_SCORE_KEY[c.num - 1];
    const columns = COLUMN_ORDER.map((styleKey) => {
      const letter = (["A", "B", "C", "D"] as const).find((l) => key[l] === styleKey);
      return letter ?? "";
    });
    return {
      id: c.num,
      columns,
      colIndex: COLUMN_ORDER.indexOf(c.style),
    };
  });

  const columnTotals = COLUMN_ORDER.map((k) => byKey.get(k)!.score);

  const reportHref = assessmentId ? `/report/${assessmentId}` : null;

  return (
    <div className={s.shell}>
      {/* ---------- title bar ---------- */}
      <header className={s.titleBar}>
        <div className={s.titleLeft}>
          <div className={s.eyebrow}>
            {isTie ? "Your dominant selling styles" : "Your dominant selling style"}
          </div>
          <h1 className={s.title}>{headline}</h1>
          <p className={s.subtitle}>
            {blend ? `${blend.title} · ` : ""}My Selling Style · twelve real-world selling scenarios
            · describes preference, not ability or sales performance
          </p>
        </div>

        {reportHref && (
          <div className={s.titleActions}>
            <span className={s.ctaWrap}>
              <span className={s.ctaRing} aria-hidden="true" />
              <NavButton href={reportHref} className={s.cta} loadingText="Opening report…">
                <span>View report →</span>
              </NavButton>
            </span>
          </div>
        )}
      </header>

      <div className={s.grid}>
        {/* ---------- the four KPI tiles ---------- */}
        <div className={s.kpiZone}>
          <div className={`${s.kpi} ${s.kpiPrimary}`}>
            <div className={s.kpiLabel}>{isTie ? "Dominant styles" : "Dominant style"}</div>
            <div className={`${s.kpiValue} ${s.kpiTiedList}`}>
              {topStyles.map((r) => (
                <span key={r.key}>{r.short}</span>
              ))}
            </div>
            {isTie && <div className={s.kpiTieTag}>Tied — {topStyles.length} styles</div>}
            <div className={s.kpiNote}>
              {isTie
                ? "No single style leads, so read these together as one pattern."
                : `Ahead of ${secondaryRank.short} by ${margin} ${margin === 1 ? "point" : "points"}.`}
            </div>
          </div>

          <div className={s.kpi}>
            <div className={s.kpiLabel}>Profile clarity</div>
            <div className={s.kpiValue}>
              {isTie
                ? "Tied"
                : shape.signal === "clear"
                  ? "Clear"
                  : shape.signal === "moderate"
                    ? "Moderate"
                    : "Narrow"}
            </div>
            <div className={s.kpiNote}>
              {isTie
                ? `${topStyles.length} styles sit level at the top — your result is a combination rather than one style.`
                : `${primaryRank.score} of your ${TOTAL} choices came from one style.`}
            </div>
          </div>

          <div className={s.kpi}>
            <div className={s.kpiLabel}>Styles drawn on</div>
            <div className={s.kpiValue}>{shape.stylesUsed} / 4</div>
            <div className={s.kpiNote}>
              {shape.stylesUsed <= 2
                ? "Most of your answering came from one or two approaches."
                : shape.stylesUsed === 3
                  ? "You drew on three of the four approaches across the exercise."
                  : "You drew on all four approaches at least once."}
            </div>
          </div>

          <div className={s.kpi}>
            <div className={s.kpiLabel}>Under pressure</div>
            <div className={s.kpiValue}>
              {divergent.length}
              <span className={s.kpiUnit}>/ 6 differ</span>
            </div>
            <div className={s.kpiNote}>
              {divergent.length === 0
                ? "The same instinct held across all six pressure situations."
                : `${divergent.map((d) => d.short.toLowerCase()).join(", ")} drew a different style from your overall pattern.`}
            </div>
          </div>
        </div>

        {/* ---------- the bars ---------- */}
        <section className={`${s.card} ${s.chartZone}`}>
          <div className={s.cardHead}>
            <h2 className={s.cardTitle}>Your selling style profile</h2>
            <span className={s.cardMeta}>
              Shared scale 0 to {TOTAL} · four styles total {TOTAL}
            </span>
          </div>

          <div className={s.chartBody}>
            <div className={s.axis}>
              <div />
              <div className={s.axisTicks}>
                {[0, 3, 6, 9, 12].map((t) => (
                  <span
                    key={t}
                    className={`${s.axisTick} ${t === 0 ? s.axisTickZero : ""}`}
                    style={{ left: `${(t / TOTAL) * 100}%` }}
                  >
                    {t}
                  </span>
                ))}
              </div>
              <div />
            </div>

            <div className={s.barGroups}>
              {ranks.map((r) => (
                <div key={r.key} className={s.barRow}>
                  <div className={`${s.barLabel} ${r.rank === 1 ? s.barLabelDominant : ""}`}>
                    <span className={s.barLabelText}>{r.name}</span>
                    {r.rank === 1 && <span className={s.domBadge}>Dominant</span>}
                  </div>

                  <div className={s.barTrack}>
                    {[3, 6, 9].map((t) => (
                      <span
                        key={t}
                        className={s.barGrid}
                        style={{ left: `${(t / TOTAL) * 100}%` }}
                      />
                    ))}
                    <span className={s.barZero} style={{ left: 0 }} />
                    {r.score > 0 && (
                      <span
                        className={s.barFill}
                        style={{
                          width: `${(r.score / TOTAL) * 100}%`,
                          background: RANK_FILL[Math.min(r.rank - 1, 3)],
                        }}
                      />
                    )}
                  </div>

                  <div className={`${s.barValue} ${r.rank === 1 ? s.barValueDominant : ""}`}>
                    {r.score}
                    <span className={s.barValueUnit}>/{TOTAL}</span>
                    <span className={s.bandBadge}>{r.emphasis}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className={s.chartFootNote}>
              Each bar is how many of the twelve scenarios drew that style&rsquo;s option. Three is
              where a profile with no preference at all would sit, so read a bar well above three
              as a habit and one well below it as a gap. The label beside each score says how far
              it sits from that mid-point; it is not a percentile, because this instrument has no
              norm group.
            </div>
          </div>
        </section>

        {/* ---------- the radar ---------- */}
        <section className={`${s.card} ${s.radarZone}`}>
          <div className={s.cardHead}>
            <h2 className={s.cardTitle}>Style profile</h2>
            <span className={s.cardMeta}>all {TOTAL} answers</span>
          </div>
          <ProfileRadarPanel points={radarPoints} shapeReading={shapeReading} />
        </section>

        {/* ---------- the eight behavioural dimensions ---------- */}
        <section className={`${s.card} ${s.dimZone}`}>
          <div className={s.cardHead}>
            <h2 className={s.cardTitle}>Behavioural drivers</h2>
            <span className={s.cardMeta}>8 dimensions</span>
          </div>

          <div className={s.dimChart}>
            {dimensions.map((d) => (
              <div key={d.key} className={s.dimRow} title={d.definition}>
                <span className={`${s.dimLabel} ${d.isHigh ? s.dimLabelHigh : ""}`}>{d.axis}</span>
                <span className={`${s.dimVal} ${d.isHigh ? s.dimValHigh : ""}`}>
                  {d.bandLabel}
                </span>
                <span className={s.dimMeter}>
                  <span
                    className={s.dimFill}
                    style={{
                      width: `${Math.max(2, d.index)}%`,
                      background: d.isHigh ? "var(--b60)" : "var(--b30)",
                    }}
                  />
                  <span className={s.dimMid} />
                </span>
              </div>
            ))}
          </div>

          <div className={s.cardFoot}>
            How much of the weighting available on each dimension your twelve choices actually
            carried. The tick is the mid-point: past it is an emphasis, short of it a gap. Emphasis
            inside this exercise only — not a percentile.
          </div>
        </section>

        {/* ---------- the six pressure situations, as a matrix ---------- */}
        <section className={`${s.card} ${s.matrixZone}`}>
          <div className={s.cardHead}>
            <h2 className={s.cardTitle}>Under pressure</h2>
            <span className={s.cardMeta}>
              {divergent.length} of {situations.length} differ
            </span>
          </div>

          <div className={s.matrix}>
            <span />
            {COLUMN_ORDER.map((key) => (
              <span key={key} className={s.matrixHead}>
                {byKey.get(key)!.code}
              </span>
            ))}

            {situations.map((sit) => (
              <Fragment key={sit.key}>
                <span className={s.matrixRowLabel}>{sit.short}</span>
                {COLUMN_ORDER.map((key) => {
                  const on = sit.leaningStyle === key;
                  return (
                    <span
                      key={key}
                      className={`${s.matrixCell} ${
                        on ? (sit.divergesFromPrimary ? s.matrixCellDiverge : s.matrixCellOn) : ""
                      }`}
                      title={
                        on
                          ? `${sit.title} — drew ${sit.leaningStyleName}${
                              sit.divergesFromPrimary ? ", unlike your overall pattern" : ""
                            }`
                          : undefined
                      }
                    />
                  );
                })}
              </Fragment>
            ))}
          </div>

          <div className={s.matrixKey}>
            <span className={s.matrixKeyItem}>
              <span className={`${s.matrixSwatch} ${s.matrixCellOn}`} />
              matches your dominant style
            </span>
            <span className={s.matrixKeyItem}>
              <span className={`${s.matrixSwatch} ${s.matrixCellDiverge}`} />
              differs from it
            </span>
          </div>

          <div className={s.cardFoot}>
            The style each group of scenarios actually drew from you. Where these differ, your
            approach is situational rather than fixed.
          </div>
        </section>

        {/* ---------- response sheet ---------- */}
        <section className={`${s.card} ${s.sheetZone}`}>
          <div className={s.cardHead}>
            <h2 className={s.cardTitle}>Response sheet</h2>
            <span className={s.cardMeta}>{TOTAL} &times; 4</span>
          </div>

          <div className={s.sheetBody}>
            <div className={s.sheetGrid}>
              <span className={s.sheetHeadCell} />
              {COLUMN_ORDER.map((key) => (
                <span key={key} className={`${s.sheetHeadCell} ${s.sheetHeadStyle}`}>
                  {byKey.get(key)!.code}
                </span>
              ))}

              {sheetRows.map((row) => (
                <Fragment key={row.id}>
                  <span className={s.sheetRowLabel}>{String(row.id).padStart(2, "0")}</span>
                  {row.columns.map((letter, col) => (
                    <span
                      key={col}
                      className={`${s.sheetCell} ${col === row.colIndex ? s.sheetCellOn : ""}`}
                    >
                      {letter}
                    </span>
                  ))}
                </Fragment>
              ))}

              <span className={s.sheetRowLabel} />
              {columnTotals.map((total, i) => (
                <span key={`t${COLUMN_ORDER[i]}`} className={s.sheetTally}>
                  {total}
                </span>
              ))}
            </div>

            <div className={s.sheetTotals}>
              <div className={s.sheetTotal}>
                <div className={s.sheetTotalLabel}>Scenarios</div>
                <div className={s.sheetTotalValue}>{TOTAL}</div>
              </div>
              <div className={s.sheetTotal}>
                <div className={s.sheetTotalLabel}>Answered</div>
                <div className={s.sheetTotalValue}>{choices.length}</div>
              </div>
              <div className={s.sheetTotal}>
                <div className={s.sheetTotalLabel}>Styles used</div>
                <div className={s.sheetTotalValue}>{shape.stylesUsed} / 4</div>
              </div>
            </div>
          </div>

          <div className={s.cardFoot}>
            One row per scenario, one column per style. The filled cell is the option you chose and
            the column it scored into.
          </div>
        </section>

        {/* ---------- what these styles describe ---------- */}
        <section className={`${s.card} ${s.descZone}`}>
          <div className={s.cardHead}>
            <h2 className={s.cardTitle}>What these styles describe</h2>
          </div>

          <div className={s.descList}>
            {(isTie ? topStyles : [primaryRank, secondaryRank]).map((r) => (
              <div
                key={r.key}
                className={`${s.descItem} ${r.rank === 1 ? s.descItemDominant : ""}`}
              >
                <span className={s.descName}>{r.short}</span>
                {r.orientation}
              </div>
            ))}
          </div>

          <div className={s.descFoot}>
            The four styles are compared with one another inside your own answers, not against
            other respondents. Treat the result as a description of preference to test against what
            you and the people you sell to already know.
          </div>
        </section>

        {/* ---------- strengths and watch-outs ---------- */}
        <section className={`${s.card} ${s.chipZone}`}>
          <div className={s.cardHead}>
            <h2 className={s.cardTitle}>Strengths and watch-outs</h2>
          </div>

          <div className={s.chipGroup}>
            <div className={s.chipGroupLabel}>What this approach does well</div>
            <div className={s.chipRow}>
              {strengths.map((x) => (
                <span key={x.label} className={s.chip} title={x.text}>
                  {x.label}
                </span>
              ))}
            </div>
          </div>

          <div className={s.chipGroup}>
            <div className={s.chipGroupLabel}>What it costs</div>
            <div className={s.chipRow}>
              {blindSpots.map((x) => (
                <span key={x.label} className={`${s.chip} ${s.chipWatch}`} title={x.text}>
                  {x.label}
                </span>
              ))}
            </div>
          </div>

          <div className={s.cardFoot}>
            Each pair is the same behaviour seen twice. Hover any one for what it means and where in
            your answers it shows.
          </div>
        </section>

        {/* ---------- what to do next ---------- */}
        <section className={`${s.card} ${s.tipsWideZone}`}>
          <div className={s.cardHead}>
            <h2 className={s.cardTitle}>What to work on</h2>
            <span className={s.cardMeta}>
              targets {lowestRank.short} — the approach you drew on least
            </span>
          </div>

          <div className={s.tipsGrid}>
            {development.priorities.slice(0, 3).map((p, i) => (
              <div key={p.label} className={s.tipItem}>
                <span className={s.tipNum}>{i + 1}</span>
                <span>
                  <strong>{p.label}.</strong> {p.text}
                </span>
              </div>
            ))}
          </div>

          <div className={s.cardFoot}>
            A measure of which approach you prefer, not of how well you sell. No percentile is
            shown, because this instrument has no norm group, and nothing here establishes that one
            style produces better sales outcomes than another.
            {assessmentId ? " The full report sets this out scenario by scenario, with a 30 / 60 / 90-day sequence." : ""}
          </div>
        </section>
      </div>
    </div>
  );
}
