// Static SVG charts for the Managerial Response Exercise report.
// Server components: no client JavaScript, so they rasterise cleanly in the PDF.

import type { ReportModel, StyleRow } from "@/lib/manager/reportModel";
import { signed } from "@/lib/manager/reportModel";

const INK = "#061228";
const INK_L = "#64748b";
const GRID = "rgba(17, 68, 160, 0.14)";
const BRAND = "#1a56db";

/* ------------------------------------------------------------------ */
/* 1. Comparative bar chart of the eight final scores                  */
/* ------------------------------------------------------------------ */

export function FinalScoreChart({
  styles,
  width = 682,
}: {
  styles: StyleRow[];
  width?: number;
}) {
  const labelW = 132;
  const valueW = 42;
  const rowH = 27;
  const topPad = 20;
  const axisH = 22;
  const plotX = labelW;
  const plotW = width - labelW - valueW;
  const height = topPad + styles.length * rowH + axisH;

  const MIN = -4;
  const MAX = 11;
  const x = (v: number) => plotX + ((v - MIN) / (MAX - MIN)) * plotW;
  const zeroX = x(0);
  const ticks = [-4, -2, 0, 2, 4, 6, 8, 10];

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Final score for each of the eight managerial styles, on a scale from minus four to plus eleven"
    >
      {/* gridlines */}
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={x(t)}
            y1={topPad - 6}
            x2={x(t)}
            y2={topPad + styles.length * rowH}
            stroke={t === 0 ? "#94a3b8" : GRID}
            strokeWidth={t === 0 ? 1 : 0.75}
          />
          <text
            x={x(t)}
            y={topPad + styles.length * rowH + 14}
            fontSize="8.5"
            fontFamily="'IBM Plex Mono', monospace"
            fill={INK_L}
            textAnchor="middle"
          >
            {t > 0 ? `+${t}` : t}
          </text>
        </g>
      ))}

      {styles.map((s, i) => {
        const y = topPad + i * rowH;
        const barY = y + 5;
        const barH = 15;
        const from = Math.min(0, s.final);
        const to = Math.max(0, s.final);
        const bx = x(from);
        const bw = Math.max(x(to) - x(from), s.final === 0 ? 0 : 1.5);
        return (
          <g key={s.name}>
            <text
              x={labelW - 10}
              y={y + 16}
              fontSize="9.5"
              fontFamily="'Inter', sans-serif"
              fontWeight={s.isDominant ? 700 : 500}
              fill={s.isDominant ? INK : "#334155"}
              textAnchor="end"
            >
              {s.name}
            </text>
            <rect
              x={plotX}
              y={barY}
              width={plotW}
              height={barH}
              fill={i % 2 === 0 ? "rgba(17,68,160,0.035)" : "transparent"}
            />
            <rect x={bx} y={barY} width={bw} height={barH} rx={2} fill={s.color} opacity={s.isDominant ? 1 : 0.78} />
            {s.isDominant && (
              <rect
                x={bx - 1.5}
                y={barY - 1.5}
                width={bw + 3}
                height={barH + 3}
                rx={3}
                fill="none"
                stroke={INK}
                strokeWidth={1.4}
              />
            )}
            <text
              x={width - 6}
              y={y + 16}
              fontSize="9.5"
              fontFamily="'IBM Plex Mono', monospace"
              fontWeight={s.isDominant ? 700 : 500}
              fill={s.isDominant ? INK : INK_L}
              textAnchor="end"
            >
              {signed(s.final)}
            </text>
          </g>
        );
      })}

      <line x1={zeroX} y1={topPad - 6} x2={zeroX} y2={topPad + styles.length * rowH} stroke="#475569" strokeWidth={1.1} />
      <text
        x={plotX}
        y={10}
        fontSize="8"
        fontFamily="'IBM Plex Mono', monospace"
        fill={INK_L}
        letterSpacing="0.08em"
      >
        FINAL SCORE (RAW + CORRECTION FACTOR) · SCALE −4 TO +11
      </text>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Combined endorsement profile — all 64 choices, out of 16         */
/* ------------------------------------------------------------------ */

export function CombinedProfileChart({
  styles,
  width = 682,
}: {
  styles: StyleRow[];
  width?: number;
}) {
  const labelW = 132;
  const valueW = 56;
  const rowH = 24;
  const topPad = 18;
  const axisH = 20;
  const plotX = labelW;
  const plotW = width - labelW - valueW;
  const height = topPad + styles.length * rowH + axisH;
  const MAX = 16;
  const w = (v: number) => (v / MAX) * plotW;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Combined endorsement out of sixteen for each style, split into row choices and column choices"
    >
      {[0, 4, 8, 12, 16].map((t) => (
        <g key={t}>
          <line
            x1={plotX + w(t)}
            y1={topPad - 5}
            x2={plotX + w(t)}
            y2={topPad + styles.length * rowH}
            stroke={GRID}
            strokeWidth={0.75}
          />
          <text
            x={plotX + w(t)}
            y={topPad + styles.length * rowH + 13}
            fontSize="8.5"
            fontFamily="'IBM Plex Mono', monospace"
            fill={INK_L}
            textAnchor="middle"
          >
            {t}
          </text>
        </g>
      ))}
      {/* expected-if-even reference */}
      <line
        x1={plotX + w(8)}
        y1={topPad - 5}
        x2={plotX + w(8)}
        y2={topPad + styles.length * rowH}
        stroke="#94a3b8"
        strokeWidth={1}
        strokeDasharray="3 2"
      />

      {styles.map((s, i) => {
        const y = topPad + i * rowH;
        const barY = y + 4;
        const barH = 14;
        return (
          <g key={s.name}>
            <text
              x={labelW - 10}
              y={y + 14}
              fontSize="9.5"
              fontFamily="'Inter', sans-serif"
              fontWeight={s.isDominant ? 700 : 500}
              fill={s.isDominant ? INK : "#334155"}
              textAnchor="end"
            >
              {s.name}
            </text>
            <rect x={plotX} y={barY} width={plotW} height={barH} fill="rgba(17,68,160,0.04)" rx={2} />
            <rect x={plotX} y={barY} width={w(s.rowEndorsed)} height={barH} fill={s.color} rx={2} />
            <rect
              x={plotX + w(s.rowEndorsed)}
              y={barY}
              width={w(s.colEndorsed)}
              height={barH}
              fill={s.color}
              opacity={0.42}
            />
            <text
              x={width - 6}
              y={y + 14}
              fontSize="9"
              fontFamily="'IBM Plex Mono', monospace"
              fill={INK_L}
              textAnchor="end"
            >
              {s.rowEndorsed}+{s.colEndorsed}={s.combined}
            </text>
          </g>
        );
      })}
      <text x={plotX} y={9} fontSize="8" fontFamily="'IBM Plex Mono', monospace" fill={INK_L} letterSpacing="0.08em">
        SOLID = STATEMENT 1 (ROW) · PALE = STATEMENT 2 (COLUMN) · DASHED = EVEN SHARE (8)
      </text>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 3. The 8 x 8 response matrix                                        */
/* ------------------------------------------------------------------ */

const SHORT: Record<string, string> = {
  Deserter: "Des",
  Missionary: "Mis",
  Autocrat: "Aut",
  Compromiser: "Com",
  Bureaucrat: "Bur",
  Developer: "Dev",
  "Benevolent Autocrat": "B.Au",
  Executive: "Exe",
};

export function ResponseMatrix({
  model,
  width = 682,
}: {
  model: ReportModel;
  width?: number;
}) {
  const labelW = 150;
  const totalW = 70;
  const gap = 4;
  const headH = 20;
  // Size the cells to the space available rather than leaving the grid adrift
  // on the left of the page.
  const cell = Math.min(50, Math.floor((width - labelW - totalW - 7 * gap) / 8));
  const gridW = 8 * cell + 7 * gap;
  const plotX = labelW;
  const height = headH + 8 * (cell + gap) + 22;
  const scale = 1;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Eight by eight response matrix showing which statement was chosen in each pair"
    >
      {/* column headers */}
      {model.styles.map((s, c) => (
        <text
          key={`h${c}`}
          x={plotX + (c * (cell + gap) + cell / 2) * scale}
          y={headH - 7}
          fontSize="7.5"
          fontFamily="'IBM Plex Mono', monospace"
          fill={INK_L}
          textAnchor="middle"
        >
          {SHORT[s.name]}
        </text>
      ))}
      <text
        x={plotX + gridW * scale + 10}
        y={headH - 7}
        fontSize="7.5"
        fontFamily="'IBM Plex Mono', monospace"
        fill={INK_L}
      >
        ROW 1s
      </text>

      {model.grid.map((row, r) => {
        const style = model.styles[r];
        const y = headH + r * (cell + gap);
        return (
          <g key={r}>
            <text
              x={labelW - 10}
              y={y + cell / 2 + 3.5}
              fontSize="9"
              fontFamily="'Inter', sans-serif"
              fontWeight={style.isDominant ? 700 : 500}
              fill={style.isDominant ? INK : "#334155"}
              textAnchor="end"
            >
              {style.name}
            </text>
            {row.map((v, c) => {
              const cx = plotX + c * (cell + gap) * scale;
              const isOne = v === 1;
              const diagonal = r === c;
              return (
                <g key={c}>
                  <rect
                    x={cx}
                    y={y}
                    width={cell * scale}
                    height={cell}
                    rx={3}
                    fill={isOne ? style.color : "#f1f5f9"}
                    opacity={isOne ? 0.9 : 1}
                    stroke={diagonal ? "#94a3b8" : "transparent"}
                    strokeWidth={diagonal ? 1 : 0}
                    strokeDasharray={diagonal ? "2 2" : undefined}
                  />
                  <text
                    x={cx + (cell * scale) / 2}
                    y={y + cell / 2 + 4.5}
                    fontSize="12"
                    fontFamily="'IBM Plex Mono', monospace"
                    fontWeight={600}
                    fill={isOne ? "#ffffff" : "#64748b"}
                    textAnchor="middle"
                  >
                    {v}
                  </text>
                  <text
                    x={cx + 4}
                    y={y + 10}
                    fontSize="6.6"
                    fontFamily="'IBM Plex Mono', monospace"
                    fill={isOne ? "rgba(255,255,255,0.72)" : "#b4c0ce"}
                  >
                    {r * 8 + c + 1}
                  </text>
                </g>
              );
            })}
            <text
              x={plotX + gridW * scale + 20}
              y={y + cell / 2 + 3.5}
              fontSize="9.5"
              fontFamily="'IBM Plex Mono', monospace"
              fontWeight={700}
              fill={INK}
              textAnchor="middle"
            >
              {style.rowEndorsed}
            </text>
          </g>
        );
      })}

      {/* column totals */}
      <text
        x={labelW - 10}
        y={headH + 8 * (cell + gap) + 12}
        fontSize="8"
        fontFamily="'IBM Plex Mono', monospace"
        fill={INK_L}
        textAnchor="end"
      >
        COLUMN 2s
      </text>
      {model.styles.map((s, c) => (
        <text
          key={`t${c}`}
          x={plotX + (c * (cell + gap) + cell / 2) * scale}
          y={headH + 8 * (cell + gap) + 12}
          fontSize="9.5"
          fontFamily="'IBM Plex Mono', monospace"
          fontWeight={700}
          fill={BRAND}
          textAnchor="middle"
        >
          {s.colEndorsed}
        </text>
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Task x relationship quadrant grid                                */
/* ------------------------------------------------------------------ */

export function QuadrantGrid({ model, width = 320 }: { model: ReportModel; width?: number }) {
  const pad = 26;
  const inner = width - pad;
  const half = inner / 2;
  const height = inner + pad;
  const max = Math.max(...model.quadrants.map((q) => q.score), 1);

  // Grid positions: x axis = task orientation, y axis = relationship orientation
  const pos: Record<string, { col: 0 | 1; rowIdx: 0 | 1 }> = {
    Related: { col: 0, rowIdx: 0 },
    Integrated: { col: 1, rowIdx: 0 },
    Separated: { col: 0, rowIdx: 1 },
    Dedicated: { col: 1, rowIdx: 1 },
  };

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Task and relationship quadrant grid with your share of choices in each quadrant"
    >
      {model.quadrants.map((q) => {
        const p = pos[q.key];
        const x = pad + p.col * half;
        const y = p.rowIdx * half;
        const intensity = q.score / max;
        return (
          <g key={q.key}>
            <rect
              x={x}
              y={y}
              width={half - 2}
              height={half - 2}
              rx={4}
              fill={BRAND}
              opacity={0.07 + intensity * 0.26}
              stroke={q.key === model.topQuadrant.key ? BRAND : GRID}
              strokeWidth={q.key === model.topQuadrant.key ? 1.6 : 0.8}
            />
            <text x={x + 10} y={y + 18} fontSize="10" fontWeight={700} fontFamily="'Inter', sans-serif" fill={INK}>
              {q.label}
            </text>
            <text
              x={x + 10}
              y={y + 40}
              fontSize="19"
              fontWeight={700}
              fontFamily="'IBM Plex Mono', monospace"
              fill={BRAND}
            >
              {q.share}%
            </text>
            <text x={x + 10} y={y + 54} fontSize="7.5" fontFamily="'IBM Plex Mono', monospace" fill={INK_L}>
              OF YOUR ANSWERS
            </text>
            {/* the heavier of the two names is the one this profile leans to */}
            <text
              x={x + 10}
              y={y + half - 20}
              fontSize="7.8"
              fontFamily="'Inter', sans-serif"
              fontWeight={q.lessScore > q.moreScore ? 700 : 400}
              fill={q.lessScore > q.moreScore ? INK : '#475569'}
            >
              {q.lessName}
            </text>
            <text
              x={x + 10}
              y={y + half - 9}
              fontSize="7.8"
              fontFamily="'Inter', sans-serif"
              fontWeight={q.moreScore >= q.lessScore ? 700 : 400}
              fill={q.moreScore >= q.lessScore ? INK : '#475569'}
            >
              {q.moreName}
            </text>
          </g>
        );
      })}

      {/* axis labels */}
      <text
        x={6}
        y={half - 6}
        fontSize="7.5"
        fontFamily="'IBM Plex Mono', monospace"
        fill={INK_L}
        transform={`rotate(-90 6 ${half - 6})`}
        textAnchor="middle"
      >
        RELATIONSHIP →
      </text>
      <text
        x={pad + inner / 2}
        y={height - 5}
        fontSize="7.5"
        fontFamily="'IBM Plex Mono', monospace"
        fill={INK_L}
        textAnchor="middle"
      >
        TASK →
      </text>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Band profile strip for the executive summary                     */
/* ------------------------------------------------------------------ */

const BANDS = ["Very low", "Low", "Moderate", "High", "Very high"] as const;

/**
 * Every style at the preference band its answers put it in, drawn as a
 * five-rung ladder. Deliberately carries no figures: the arithmetic belongs on
 * the technical-record pages, and this is the interpretive view.
 */
export function BandProfileStrip({ styles, width = 682 }: { styles: StyleRow[]; width?: number }) {
  const n = styles.length;
  const gap = 7;
  const colW = (width - gap * (n - 1)) / n;
  const rungH = 7;
  const rungGap = 3;
  const ladderH = BANDS.length * rungH + (BANDS.length - 1) * rungGap;
  const top = 10;
  const height = top + ladderH + 30;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Preference band for each of the eight management styles"
    >
      {styles.map((s, i) => {
        const x = i * (colW + gap);
        const reached = BANDS.indexOf(s.band as (typeof BANDS)[number]) + 1;
        return (
          <g key={s.name}>
            {BANDS.map((_, r) => {
              // rungs are drawn bottom-up, so the lowest band sits at the base
              const y = top + (BANDS.length - 1 - r) * (rungH + rungGap);
              const on = r < reached;
              return (
                <rect
                  key={r}
                  x={x}
                  y={y}
                  width={colW}
                  height={rungH}
                  rx={2}
                  fill={on ? s.color : "rgba(17,68,160,0.07)"}
                  opacity={on ? (s.isDominant ? 1 : 0.8) : 1}
                />
              );
            })}
            {s.isDominant && (
              <rect
                x={x - 1.5}
                y={top - 1.5}
                width={colW + 3}
                height={ladderH + 3}
                rx={3}
                fill="none"
                stroke={INK}
                strokeWidth={1.2}
              />
            )}
            <text
              x={x + colW / 2}
              y={top + ladderH + 12}
              fontSize="7.6"
              fontFamily="'Inter', sans-serif"
              fontWeight={s.isDominant ? 700 : 500}
              fill={s.isDominant ? INK : "#475569"}
              textAnchor="middle"
            >
              {SHORT[s.name]}
            </text>
            <text
              x={x + colW / 2}
              y={top + ladderH + 22}
              fontSize="6.8"
              fontFamily="'IBM Plex Mono', monospace"
              fill={s.isDominant ? INK_L : "#94a3b8"}
              textAnchor="middle"
            >
              {s.band.toUpperCase()}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 6. 30-day roadmap timeline                                          */
/* ------------------------------------------------------------------ */

export function RoadmapTimeline({ labels, width = 682 }: { labels: string[]; width?: number }) {
  const n = labels.length;
  const height = 44;
  const y = 18;
  const step = width / n;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Thirty day development roadmap timeline">
      <line x1={step / 2} y1={y} x2={width - step / 2} y2={y} stroke={GRID} strokeWidth={2} />
      {labels.map((l, i) => {
        const cx = step / 2 + i * step;
        return (
          <g key={l}>
            <circle cx={cx} cy={y} r={8} fill={BRAND} opacity={0.12 + i * 0.22} />
            <circle cx={cx} cy={y} r={4} fill={BRAND} />
            <text
              x={cx}
              y={y + 22}
              fontSize="8.4"
              fontFamily="'IBM Plex Mono', monospace"
              fill="#334155"
              textAnchor="middle"
              letterSpacing="0.06em"
            >
              {l.toUpperCase()}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
