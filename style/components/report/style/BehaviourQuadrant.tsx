// Leadership behaviour profile — the four styles placed in the exercise's own
// quadrant layout (QUADRANT_LAYOUT: Style 3 | Style 2 on the top row, Style 4 |
// Style 1 below), so direction increases left-to-right and support increases
// bottom-to-top.
//
// Two things are drawn:
//   * one disc per style, its area scaled to that style's 6-42 score, labelled
//     directly inside — identity comes from the label, not from colour;
//   * the participant's overall position, from the same four scores:
//        x = (S1 + S2) - (S3 + S4)      y = (S2 + S3) - (S1 + S4)
//     each divided by 72 (the widest the difference can be) to land in -1..+1.
//     This is a re-view of the four existing scores, not a new measurement, and
//     the formula is printed in the caption beside the chart.
import React from "react";
import type { StyleCode } from "@/lib/style/content";
import type { EmphasisView, StyleView } from "@/lib/style/insights";
import { CHART } from "./chartTokens";

interface Props {
  styles: StyleView[];
  emphasis: EmphasisView;
  size?: number;
}

// Matches QUADRANT_LAYOUT in lib/style/content.ts
const CELLS: { code: StyleCode; col: 0 | 1; row: 0 | 1 }[] = [
  { code: "S3", col: 0, row: 0 },
  { code: "S2", col: 1, row: 0 },
  { code: "S4", col: 0, row: 1 },
  { code: "S1", col: 1, row: 1 },
];

export function BehaviourQuadrant({ styles, emphasis, size = 282 }: Props) {
  const pad = 30;
  const plot = size - pad - 14;
  const x0 = pad;
  const y0 = 8;
  const mid = plot / 2;
  const cx = x0 + mid;
  const cy = y0 + mid;
  const byCode = new Map(styles.map((s) => [s.code, s]));
  const maxScore = Math.max(...styles.map((s) => s.score));

  const radiusFor = (score: number) => {
    // area proportional to score, clamped to a readable band
    const t = Math.max(0, (score - 6) / 36);
    return 13 + Math.sqrt(t) * 20;
  };

  const px = cx + emphasis.x * mid * 0.84;
  const py = cy - emphasis.y * mid * 0.84;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      role="img"
      aria-label="Quadrant chart placing the four leadership styles by how much direction and support each involves, with a marker for this profile's overall position"
    >
      {/* quadrant fields */}
      {CELLS.map((cell) => (
        <rect
          key={cell.code}
          x={x0 + cell.col * mid}
          y={y0 + cell.row * mid}
          width={mid}
          height={mid}
          fill={CHART.panel}
          stroke={CHART.grid}
          strokeWidth={1}
        />
      ))}
      {/* centre cross */}
      <line x1={cx} y1={y0} x2={cx} y2={y0 + plot} stroke={CHART.axis} strokeWidth={1} />
      <line x1={x0} y1={cy} x2={x0 + plot} y2={cy} stroke={CHART.axis} strokeWidth={1} />

      {/* style discs */}
      {CELLS.map((cell) => {
        const sv = byCode.get(cell.code);
        if (!sv) return null;
        const ccx = x0 + cell.col * mid + mid / 2;
        const ccy = y0 + cell.row * mid + mid / 2;
        const r = radiusFor(sv.score);
        const isTop = sv.score === maxScore;
        return (
          <g key={cell.code}>
            <circle
              cx={ccx}
              cy={ccy}
              r={r}
              fill={isTop ? CHART.accent : CHART.series}
              stroke={CHART.surface}
              strokeWidth={2}
            />
            <text
              x={ccx}
              y={ccy - 1}
              textAnchor="middle"
              fontSize={12}
              fontWeight={700}
              fontFamily={CHART.sans}
              fill={isTop ? "#ffffff" : "#0f2b4a"}
            >
              {cell.code}
            </text>
            <text
              x={ccx}
              y={ccy + 10}
              textAnchor="middle"
              fontSize={10}
              fontFamily={CHART.mono}
              fill={isTop ? "rgba(255,255,255,0.88)" : "#2d4a6e"}
            >
              {sv.score}
            </text>
            <text
              x={ccx}
              y={y0 + cell.row * mid + (cell.row === 0 ? 13 : mid - 6)}
              textAnchor="middle"
              fontSize={9.5}
              fontFamily={CHART.sans}
              fontWeight={600}
              fill={CHART.inkSoft}
            >
              {sv.meta.name}
            </text>
          </g>
        );
      })}

      {/* participant position */}
      <circle cx={px} cy={py} r={7} fill={CHART.surface} />
      <circle cx={px} cy={py} r={5} fill={CHART.red} stroke={CHART.surface} strokeWidth={2} />
      <text
        x={px + (px > cx ? -10 : 10)}
        y={py + 3}
        textAnchor={px > cx ? "end" : "start"}
        fontSize={9.5}
        fontWeight={700}
        fontFamily={CHART.mono}
        fill={CHART.red}
      >
        YOU
      </text>

      {/* axis labels */}
      <text
        x={x0 + plot / 2}
        y={size - 2}
        textAnchor="middle"
        fontSize={9.5}
        fontFamily={CHART.sans}
        fontWeight={600}
        fill={CHART.inkSoft}
      >
        less direction ←→ more direction
      </text>
      <text
        x={10}
        y={y0 + plot / 2}
        textAnchor="middle"
        fontSize={9.5}
        fontFamily={CHART.sans}
        fontWeight={600}
        fill={CHART.inkSoft}
        transform={`rotate(-90 10 ${y0 + plot / 2})`}
      >
        less support ←→ more support
      </text>
    </svg>
  );
}
