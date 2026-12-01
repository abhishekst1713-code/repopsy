// Behavioural consistency — for each style, the two situations that describe the
// same employee readiness level, plotted on the same 3-21 axis with the distance
// between them drawn.
//
// This is the one comparison in the exercise where two answers *should* agree:
// situations 1 and 2 both describe a beginner, 3 and 4 both describe a
// discouraged learner, and so on. A short connector means a settled response to
// that readiness level; a long one means the wording of the situation moved the
// participant more than the employee's readiness did.
import React from "react";
import type { StyleView } from "@/lib/style/insights";
import { CHART } from "./chartTokens";

interface Props {
  styles: StyleView[];
  width?: number;
  rowHeight?: number;
}

const MIN = 3;
const MAX = 21;
const TICKS = [3, 6, 9, 12, 15, 18, 21];

export function ConsistencyChart({ styles, width = 564, rowHeight = 34 }: Props) {
  const labelW = 150;
  const gapW = 72;
  const plotX = labelW;
  const plotW = width - labelW - gapW;
  const axisBand = 18;
  const height = styles.length * rowHeight + axisBand + 4;
  const widestGap = Math.max(...styles.map((s) => s.pairGap));

  const xFor = (v: number) => plotX + ((v - MIN) / (MAX - MIN)) * plotW;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label="For each leadership style, the totals of its two situations plotted on one axis with the distance between them shown"
    >
      {TICKS.map((t) => (
        <line
          key={t}
          x1={xFor(t)}
          y1={0}
          x2={xFor(t)}
          y2={styles.length * rowHeight}
          stroke={t === MIN ? CHART.axis : CHART.grid}
          strokeWidth={1}
        />
      ))}

      {styles.map((sv, i) => {
        const y = i * rowHeight + rowHeight / 2;
        const [a, b] = sv.situations;
        const xa = xFor(a.total);
        const xb = xFor(b.total);
        const wide = sv.pairGap === widestGap && widestGap >= 3;
        return (
          <g key={sv.code}>
            <text x={0} y={y - 2} fontSize={11.5} fontFamily={CHART.sans} fontWeight={600} fill={CHART.inkStrong}>
              {`${sv.code} · ${sv.meta.name}`}
            </text>
            <text x={0} y={y + 9} fontSize={9} fontFamily={CHART.sans} fill={CHART.inkSoft}>
              {`situations ${a.id} & ${b.id}`}
            </text>

            <line
              x1={Math.min(xa, xb)}
              y1={y}
              x2={Math.max(xa, xb)}
              y2={y}
              stroke={wide ? CHART.red : CHART.series}
              strokeWidth={3}
              strokeLinecap="round"
            />

            {[{ x: xa, sit: a }, { x: xb, sit: b }].map((pt) => (
              <g key={pt.sit.id}>
                <circle cx={pt.x} cy={y} r={6} fill={CHART.surface} />
                <circle
                  cx={pt.x}
                  cy={y}
                  r={4.5}
                  fill={CHART.accent}
                  stroke={CHART.surface}
                  strokeWidth={2}
                />
                <text
                  x={pt.x}
                  y={y - 9}
                  textAnchor="middle"
                  fontSize={9}
                  fontFamily={CHART.mono}
                  fill={CHART.inkSoft}
                >
                  {pt.sit.total}
                </text>
              </g>
            ))}

            <text
              x={width - 2}
              y={y + 3.5}
              textAnchor="end"
              fontSize={10.5}
              fontFamily={CHART.mono}
              fontWeight={wide ? 700 : 500}
              fill={wide ? CHART.red : CHART.inkSoft}
            >
              {`gap ${sv.pairGap}`}
            </text>
          </g>
        );
      })}

      {TICKS.map((t) => (
        <text
          key={`t${t}`}
          x={xFor(t)}
          y={styles.length * rowHeight + 13}
          textAnchor={t === MIN ? "start" : t === MAX ? "end" : "middle"}
          fontSize={9}
          fontFamily={CHART.mono}
          fill={CHART.inkFaint}
        >
          {t}
        </text>
      ))}
    </svg>
  );
}
