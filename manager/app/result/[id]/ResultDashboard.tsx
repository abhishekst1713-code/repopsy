import type { ReactNode } from "react";
import Link from "next/link";
import {
  STYLE_DESCRIPTIONS,
  MORE_EFFECTIVE_STYLES,
  LESS_EFFECTIVE_STYLES,
} from "@/lib/manager/styles";
import { STYLE_CONTENT, QUADRANT_INFO, QUADRANT_ORDER } from "@/lib/manager/styleContent";
import {
  RadarChart,
  PositioningGrid,
  DonutChart,
  ShareBars,
} from "@/components/charts/ProfileCharts";
import { ReflectionsDrawer } from "./ReflectionsDrawer";
import s from "./dashboard.module.css";

export interface StyleScoreData {
  name: string;
  row: number;
  raw: number;
  cf: number;
  final: number;
  isDominant: boolean;
  effectiveness: "more" | "less";
}

interface ReflectionsData {
  learning?: string[];
  keep?: string[];
  stop?: string[];
}

export interface ResultDashboardProps {
  id: string;
  header: ReactNode;
  dominantStyles: string[];
  stylesData: StyleScoreData[];
  grid: number[][];
  onesPerRow: number[];
  twosPerColumn: number[];
  total1s: number;
  total2s: number;
  reflections: ReflectionsData | null;
}

const SCALE_MIN = -4;
const SCALE_MAX = 11;
const SCALE_RANGE = SCALE_MAX - SCALE_MIN;
const TICKS = [-4, -2, 0, 2, 4, 6, 8, 10];

/** Palette handed to the shared charts so they stay on the page's one hue. */
const CHART = {
  accent: "#1a56db",
  deep: "#103790",
  pale: "#aec9f7",
  grid: "rgba(26, 86, 219, 0.16)",
  track: "rgba(26, 86, 219, 0.09)",
  label: "#6181a8",
  ink: "#0d1f3c",
};

const SHORT: Record<string, string> = {
  Deserter: "Deserter",
  Missionary: "Missionary",
  Autocrat: "Autocrat",
  Compromiser: "Compromiser",
  Bureaucrat: "Bureaucrat",
  Developer: "Developer",
  "Benevolent Autocrat": "Ben. Autocrat",
  Executive: "Executive",
};

/** Walks the four quadrants in a circle, so neighbouring axes are related. */
const RADAR_ORDER = [
  "Deserter",
  "Bureaucrat",
  "Missionary",
  "Developer",
  "Executive",
  "Compromiser",
  "Benevolent Autocrat",
  "Autocrat",
];

const pct = (v: number) => ((v - SCALE_MIN) / SCALE_RANGE) * 100;
const signed = (v: number) => (v > 0 ? `+${v}` : `${v}`);

/** Depth of blue carries the score: pale for low, dark for high, darkest for dominant. */
function barColor(item: StyleScoreData, min: number, max: number) {
  if (item.isDominant) return "var(--b70)";
  const span = max - min || 1;
  const t = (item.final - min) / span;
  if (t >= 0.78) return "var(--b60)";
  if (t >= 0.56) return "var(--b50)";
  if (t >= 0.34) return "var(--b40)";
  if (t >= 0.14) return "var(--b30)";
  return "var(--b20)";
}

export function ResultDashboard({
  id,
  header,
  dominantStyles,
  stylesData,
  grid,
  onesPerRow,
  twosPerColumn,
  total1s,
  total2s,
  reflections,
}: ResultDashboardProps) {
  let dominantTitle = "";
  if (dominantStyles.length === 0) {
    dominantTitle = "Unspecified";
  } else if (dominantStyles.length === 1) {
    dominantTitle = dominantStyles[0];
  } else if (dominantStyles.length === 2) {
    dominantTitle = `${dominantStyles[0]} and ${dominantStyles[1]}, tied`;
  } else {
    dominantTitle = `${dominantStyles.slice(0, -1).join(", ")} and ${
      dominantStyles[dominantStyles.length - 1]
    }, tied`;
  }

  const finals = stylesData.map((x) => x.final);
  const maxFinal = finals.length ? Math.max(...finals) : 0;
  const minFinal = finals.length ? Math.min(...finals) : 0;
  const spread = maxFinal - minFinal;
  const isTie = dominantStyles.length > 1;

  const moreEffective = stylesData.filter((x) =>
    (MORE_EFFECTIVE_STYLES as readonly string[]).includes(x.name)
  );
  const lessEffective = stylesData.filter((x) =>
    (LESS_EFFECTIVE_STYLES as readonly string[]).includes(x.name)
  );

  const total = total1s + total2s || 64;
  const onePct = (total1s / total) * 100;

  // Interpretive summaries for the tiles. These read the stored scores the chart
  // already shows; nothing here recomputes or adjusts a score.
  const ranked = [...finals].sort((a, b) => b - a);
  const margin = isTie ? 0 : (ranked[0] ?? 0) - (ranked[1] ?? 0);
  const runnerUp = isTie
    ? null
    : (stylesData.find((x) => !x.isDominant && x.final === ranked[1]) ?? null);
  const clarity = isTie ? "Tied" : margin >= 3 ? "Clear" : "Marginal";
  const flexibility = spread >= 8 ? "Focused" : spread >= 5 ? "Moderate" : "Broad";
  const leanSize = Math.abs(total1s - total2s);
  const balanced = leanSize <= 8;

  // Each style's share of all 64 answers: the statements chosen in its row plus
  // those chosen in its column. The eight always sum to 64.
  const byName = new Map(stylesData.map((x) => [x.name, x]));
  const combinedOf = (name: string) => {
    const row = byName.get(name)?.row;
    if (row === undefined) return 0;
    return (onesPerRow[row] ?? 0) + (twosPerColumn[row] ?? 0);
  };

  const quadScore = (key: string) =>
    stylesData
      .filter((x) => STYLE_CONTENT[x.name]?.quadrant === key)
      .reduce((a, x) => a + combinedOf(x.name), 0);

  const quadRows = QUADRANT_ORDER.map((key) => ({
    key,
    score: quadScore(key),
    info: QUADRANT_INFO[key],
  }));
  const quadMax = Math.max(...quadRows.map((q) => q.score), 1);
  const topQuadrant = [...quadRows].sort((a, b) => b.score - a.score)[0];

  const taskPct = Math.round(((quadScore("Dedicated") + quadScore("Integrated")) / 64) * 100);
  const relationshipPct = Math.round(((quadScore("Related") + quadScore("Integrated")) / 64) * 100);

  const moreSum = moreEffective.reduce((a, x) => a + combinedOf(x.name), 0);
  const lessSum = 64 - moreSum;
  const effectivenessPct = Math.round((moreSum / 64) * 100);

  const radarData = RADAR_ORDER.filter((n) => byName.has(n)).map((n) => ({
    short: SHORT[n] ?? n,
    label: n,
    value: combinedOf(n),
    highlight: byName.get(n)?.isDominant ?? false,
  }));

  const positioningCells = QUADRANT_ORDER.map((key) => {
    const info = QUADRANT_INFO[key];
    const sample = STYLE_CONTENT[info.more];
    return {
      key,
      label: info.label,
      styles: [info.less, info.more] as [string, string],
      intensity: quadScore(key) / quadMax,
      task: sample.task,
      relationship: sample.relationship,
    };
  });

  const renderBar = (item: StyleScoreData) => {
    const left = item.final >= 0 ? pct(0) : pct(item.final);
    const width = Math.max(Math.abs(pct(item.final) - pct(0)), item.final === 0 ? 0 : 0.6);
    return (
      <div key={item.name} className={s.barRow}>
        <div className={`${s.barLabel} ${item.isDominant ? s.barLabelDominant : ""}`}>
          <span>{item.name}</span>
          {item.isDominant && <span className={s.domBadge}>Dominant</span>}
        </div>
        <div className={s.barTrack}>
          {TICKS.map((t) => (
            <span key={t} className={s.barGrid} style={{ left: `${pct(t)}%` }} />
          ))}
          <span className={s.barZero} style={{ left: `${pct(0)}%` }} />
          <span
            className={s.barFill}
            style={{
              left: `${left}%`,
              width: `${width}%`,
              background: barColor(item, minFinal, maxFinal),
            }}
          />
        </div>
        <div className={`${s.barValue} ${item.isDominant ? s.barValueDominant : ""}`}>
          {signed(item.final)}
        </div>
      </div>
    );
  };

  return (
    <div className={s.shell}>
      {header}

      {/* ---------- compact title bar ---------- */}
      <div className={s.titleBar}>
        <div className={s.titleLeft}>
          <div className={`${s.eyebrow} mono`}>Your dominant style</div>
          <h1 className={`${s.title} serif`}>{dominantTitle}</h1>
          <p className={s.subtitle}>
            Managerial Response Exercise · a forced-choice measure of preferred management
            style · describes preference, not ability or performance
          </p>
        </div>

        <div className={s.titleActions}>
          <ReflectionsDrawer id={id} initialReflections={reflections} />
          <div className={s.ctaWrap}>
            <Link href={`/report/${id}`} className={s.cta}>
              <span className={s.ctaRing} aria-hidden="true" />
              <span>View report →</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ---------- 12-column dashboard ---------- */}
      <div className={s.grid}>
        <div className={s.kpiZone}>
          <div className={`${s.kpi} ${s.kpiPrimary}`}>
            <div>
              <div className={s.kpiLabel}>Dominant style</div>
              <div className={s.kpiValue}>
                <span className={s.kpiTiedList}>
                  {dominantStyles.length > 0 ? (
                    dominantStyles.map((n) => <span key={n}>{n}</span>)
                  ) : (
                    <span>Unspecified</span>
                  )}
                </span>
              </div>
              {isTie && <div className={s.kpiTieTag}>Tied — {dominantStyles.length} styles</div>}
            </div>
            <div className={s.kpiNote}>
              {isTie
                ? "No single style leads, so read these together as one pattern."
                : "The approach your answers return to most consistently."}
            </div>
          </div>

          <div className={s.kpi}>
            <div>
              <div className={s.kpiLabel}>Profile clarity</div>
              <div className={s.kpiValue}>{clarity}</div>
            </div>
            <div className={s.kpiNote}>
              {isTie
                ? `${dominantStyles.length} styles sit level at the top — your result is a combination rather than one style.`
                : margin >= 3
                  ? `A settled preference: ${margin} points clear of ${runnerUp?.name ?? "the next style"}.`
                  : `Close call — only ${margin} point${margin === 1 ? "" : "s"} above ${runnerUp?.name ?? "the next style"}. Read both.`}
            </div>
          </div>

          <div className={s.kpi}>
            <div>
              <div className={s.kpiLabel}>Style range</div>
              <div className={s.kpiValue}>{flexibility}</div>
            </div>
            <div className={s.kpiNote}>
              {flexibility === "Focused"
                ? "A few styles carry most of your answers, so your approach is predictable."
                : flexibility === "Moderate"
                  ? "You favour some styles clearly but still move between them."
                  : "Your preferences sit close together — you adapt rather than apply one approach."}
            </div>
          </div>

          <div className={s.kpi}>
            <div>
              <div className={s.kpiLabel}>Response pattern</div>
              <div className={s.kpiValue}>{balanced ? "Balanced" : "Tilted"}</div>
              <div className={s.kpiBalance}>
                <span className={s.kpiBalanceA} style={{ width: `${onePct}%` }} />
                <span className={s.kpiBalanceB} style={{ width: `${100 - onePct}%` }} />
              </div>
            </div>
            <div className={s.kpiNote}>
              {balanced
                ? `You took the first and second statement about equally (${total1s} / ${total2s}), so no answering habit is distorting the profile.`
                : `You took the ${total1s > total2s ? "first" : "second"} statement in ${Math.max(total1s, total2s)} of 64 pairs, which lifts or lowers all eight styles together.`}
            </div>
          </div>
        </div>

        <div className={`${s.card} ${s.descZone}`}>
          <div className={s.cardHead}>
            <span className={s.cardTitle}>
              {isTie ? "What these styles describe" : "What this style describes"}
            </span>
          </div>
          <div className={s.descList}>
            {dominantStyles.map((name) => (
              <div key={name} className={`${s.descItem} ${s.descItemDominant}`}>
                <span className={s.descName}>{name}</span>
                {STYLE_DESCRIPTIONS[name] || ""}
              </div>
            ))}
          </div>
          <p className={s.descFoot}>
            The eight styles are compared with one another inside your own answers, not against
            other managers. Treat the result as a description of preference to test against what
            you and your team already know.
          </p>
        </div>

        <div className={`${s.card} ${s.chartZone}`}>
          <div className={s.cardHead}>
            <span className={s.cardTitle}>Your management style profile</span>
            <span className={`${s.cardMeta} mono`}>Shared scale −4 to +11 · zero baseline</span>
          </div>

          <div className={s.chartBody}>
            <div className={s.axis}>
              <span />
              <div className={s.axisTicks}>
                {TICKS.map((t) => (
                  <span
                    key={t}
                    className={`${s.axisTick} ${t === 0 ? s.axisTickZero : ""} mono`}
                    style={{ left: `${pct(t)}%` }}
                  >
                    {t > 0 ? `+${t}` : t}
                  </span>
                ))}
              </div>
              <span />
            </div>

            <div className={s.barGroups}>
              <div className={s.groupLabel}>More effective styles</div>
              {moreEffective.map(renderBar)}

              <div className={s.groupLabel}>Less effective styles</div>
              {lessEffective.map(renderBar)}
            </div>

            <p className={s.chartFootNote}>
              Bars show each style&apos;s final score on the exercise&apos;s own −4 to +11 scale.
              The correction factor built into that scale differs by style, so read the order of the
              bars rather than the distance between them; the full working is tabulated in the report.
            </p>
          </div>
        </div>

        <div className={`${s.card} ${s.radarZone}`}>
          <div className={s.cardHead}>
            <span className={s.cardTitle}>Style profile</span>
            <span className={`${s.cardMeta} mono`}>all 64 answers</span>
          </div>
          <div className={s.centreBody}>
            <RadarChart
              data={radarData}
              max={16}
              size={296}
              width={450}
              fluid
              accent={CHART.accent}
              grid={CHART.grid}
              labelColor={CHART.label}
            />
          </div>
          <p className={s.cardFoot}>
            Each spoke is one style, plotted on how often you chose its statements. A long reach on
            one side and a short reach opposite is a focused profile; an even ring is a flexible one.
          </p>
        </div>

        <div className={`${s.card} ${s.positionZone}`}>
          <div className={s.cardHead}>
            <span className={s.cardTitle}>Where you sit</span>
            <span className={`${s.cardMeta} mono`}>
              task {taskPct}% · people {relationshipPct}%
            </span>
          </div>
          <div className={s.centreBody}>
            <PositioningGrid
              cells={positioningCells}
              taskPct={taskPct}
              relationshipPct={relationshipPct}
              width={440}
              height={296}
              fluid
              accent={CHART.accent}
              gridLine={CHART.grid}
              labelColor={CHART.label}
            />
          </div>
          <p className={s.cardFoot}>
            The marker is your balance of the two concerns. The shaded depth of each quadrant shows
            how much of your answering fell there; {topQuadrant.info.label} drew the most.
          </p>
        </div>

        <div className={`${s.card} ${s.splitZone}`}>
          <div className={s.cardHead}>
            <span className={s.cardTitle}>Effectiveness &amp; orientation</span>
            <span className={`${s.cardMeta} mono`}>of 64 answers</span>
          </div>
          <div className={s.donutRow}>
            <DonutChart
              segments={[
                { label: "More effective", value: moreSum, color: CHART.accent },
                { label: "Less effective", value: lessSum, color: CHART.pale },
              ]}
              size={114}
              thickness={19}
              centerValue={`${effectivenessPct}%`}
              centerLabel="MORE EFF."
              centerColor={CHART.ink}
            />
            <div className={s.legend}>
              <div className={s.legendItem}>
                <span className={s.legendSwatch} style={{ background: CHART.accent }} />
                <span>
                  More effective <b>{moreSum}</b>
                </span>
              </div>
              <div className={s.legendItem}>
                <span className={s.legendSwatch} style={{ background: CHART.pale }} />
                <span>
                  Less effective <b>{lessSum}</b>
                </span>
              </div>
              <p className={s.legendNote}>
                The four more-effective styles are the ones that work across a wider range of
                situations, not the ones that are right.
              </p>
            </div>
          </div>
          <div className={s.quadBars}>
            <div className={s.subHead}>Answers by quadrant</div>
            <ShareBars
              rows={quadRows.map((q) => ({
                label: q.info.label,
                value: q.score,
                display: `${q.score}`,
                emphasis: q.key === topQuadrant.key,
              }))}
              width={440}
              rowHeight={25}
              labelWidth={92}
              valueWidth={28}
              fluid
              accent={CHART.accent}
              track={CHART.track}
              labelColor={CHART.label}
            />
          </div>
        </div>

        <div className={`${s.card} ${s.sheetZone}`}>
          <div className={s.cardHead}>
            <span className={s.cardTitle}>Response sheet</span>
            <span className={`${s.cardMeta} mono`}>8 × 8</span>
          </div>

          <div className={s.sheetBody}>
            <div className={s.sheetGrid}>
              <span className={s.sheetHeadCell} />
              {Array.from({ length: 8 }, (_, c) => (
                <span key={c} className={s.sheetHeadCell}>
                  C{c + 1}
                </span>
              ))}
              <span className={s.sheetHeadCell}>1s</span>

              {grid.map((rowAnswers, rIdx) => (
                <div key={rIdx} style={{ display: "contents" }}>
                  <span className={s.sheetRowLabel}>R{rIdx + 1}</span>
                  {rowAnswers.map((ans, cIdx) => (
                    <span
                      key={cIdx}
                      className={`${s.sheetCell} ${ans === 1 ? s.sheetCellOne : s.sheetCellTwo}`}
                      title={`Pair ${rIdx * 8 + cIdx + 1}: chose statement ${ans}`}
                    >
                      {ans}
                    </span>
                  ))}
                  <span className={s.sheetTally}>{onesPerRow[rIdx]}</span>
                </div>
              ))}

              <span className={s.sheetRowLabel}>2s</span>
              {twosPerColumn.map((twosCount, cIdx) => (
                <span key={cIdx} className={`${s.sheetTally} ${s.sheetTallyMuted}`}>
                  {twosCount}
                </span>
              ))}
              <span />
            </div>

            <div className={s.sheetTotals}>
              <div className={s.sheetTotal}>
                <div className={s.sheetTotalLabel}>Total 1s</div>
                <div className={s.sheetTotalValue}>{total1s}</div>
              </div>
              <div className={s.sheetTotal}>
                <div className={s.sheetTotalLabel}>Total 2s</div>
                <div className={s.sheetTotalValue}>{total2s}</div>
              </div>
              <div className={s.sheetTotal}>
                <div className={s.sheetTotalLabel}>Items</div>
                <div className={s.sheetTotalValue}>64</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
