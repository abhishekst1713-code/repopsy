// Response across the readiness sequence — the eight situation totals (3-21)
// plotted in the order the exercise presents them, which is also the order in
// which the employee being described becomes more capable: new (1-2), struggling
// (3-4), capable but unsure (5-6), able and confident (7-8).
//
// This is the chart that shows adaptability directly: a line that moves is a
// manager whose behaviour changes with the person in front of them; a flat line
// is the same response regardless of readiness. One series, one hue, 2px line,
// markers with a 2px surface ring, and only the extremes direct-labelled.
import React from "react";
import type { SituationView } from "@/lib/style/insights";
import { CHART } from "./chartTokens";

interface Props {
  situations: SituationView[];
  /** Mean of the eight totals, drawn as a reference line. */
  meanTotal: number;
  width?: number;
  height?: number;
}

const MIN = 3;
const MAX = 21;
const Y_TICKS = [3, 9, 15, 21];

const BANDS: { label: string; from: number; to: number }[] = [
  { label: "S1 · new to the task", from: 1, to: 2 },
  { label: "S2 · struggling", from: 3, to: 4 },
  { label: "S3 · able, unsure", from: 5, to: 6 },
  { label: "S4 · able, confident", from: 7, to: 8 },
];

export function ReadinessCurve({ situations, meanTotal, width = 564, height = 196 }: Props) {
  const left = 30;
  const right = 10;
  const top = 20;
  const bottom = 34;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const slot = plotW / 8;

  const xFor = (id: number) => left + (id - 0.5) * slot;
  const yFor = (v: number) => top + plotH - ((v - MIN) / (MAX - MIN)) * plotH;

  const ordered = [...situations].sort((a, b) => a.id - b.id);
  const maxTotal = Math.max(...ordered.map((s) => s.total));
  const minTotal = Math.min(...ordered.map((s) => s.total));
  const path = ordered
    .map((s, i) => `${i === 0 ? "M" : "L"} ${xFor(s.id).toFixed(2)} ${yFor(s.total).toFixed(2)}`)
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label="Line chart of the eight situation totals out of 21, in the order of increasing employee readiness"
    >
      {/* readiness bands */}
      {BANDS.map((b, i) => (
        <g key={b.label}>
          <rect
            x={left + (b.from - 1) * slot}
            y={top}
            width={slot * 2}
            height={plotH}
            fill={i % 2 === 0 ? "#fbfdff" : CHART.panel}
          />
          <text
            x={left + (b.from - 1) * slot + slot}
            y={height - 8}
            textAnchor="middle"
            fontSize={9}
            fontFamily={CHART.sans}
            fontWeight={600}
            fill={CHART.inkSoft}
          >
            {b.label}
          </text>
        </g>
      ))}

      {/* gridlines */}
      {Y_TICKS.map((t) => (
        <g key={t}>
          <line x1={left} y1={yFor(t)} x2={left + plotW} y2={yFor(t)} stroke={CHART.grid} strokeWidth={1} />
          <text
            x={left - 5}
            y={yFor(t) + 3}
            textAnchor="end"
            fontSize={9}
            fontFamily={CHART.mono}
            fill={CHART.inkFaint}
          >
            {t}
          </text>
        </g>
      ))}

      {/* own mean reference */}
      <line
        x1={left}
        y1={yFor(meanTotal)}
        x2={left + plotW}
        y2={yFor(meanTotal)}
        stroke={CHART.inkFaint}
        strokeWidth={1}
        strokeDasharray="4 3"
      />
      <text
        x={left + plotW}
        y={yFor(meanTotal) - 4}
        textAnchor="end"
        fontSize={8.5}
        fontFamily={CHART.mono}
        fill={CHART.inkSoft}
      >
        {`your average ${meanTotal.toFixed(1)}`}
      </text>

      {/* series */}
      <path d={path} fill="none" stroke={CHART.accent} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

      {ordered.map((s) => {
        const isMax = s.total === maxTotal;
        const isMin = s.total === minTotal && minTotal !== maxTotal;
        const emphasised = isMax || isMin;
        return (
          <g key={s.id}>
            <circle cx={xFor(s.id)} cy={yFor(s.total)} r={emphasised ? 5.5 : 4} fill={CHART.surface} />
            <circle
              cx={xFor(s.id)}
              cy={yFor(s.total)}
              r={emphasised ? 4 : 3}
              fill={isMin ? CHART.red : CHART.accent}
            />
            {emphasised && (
              <text
                x={xFor(s.id)}
                y={yFor(s.total) - 9 < top + 8 ? yFor(s.total) + 15 : yFor(s.total) - 9}
                textAnchor="middle"
                fontSize={10}
                fontWeight={700}
                fontFamily={CHART.mono}
                fill={isMin ? CHART.red : CHART.accent}
              >
                {s.total}
              </text>
            )}
            <text
              x={xFor(s.id)}
              y={top + plotH + 12}
              textAnchor="middle"
              fontSize={9.5}
              fontFamily={CHART.mono}
              fontWeight={emphasised ? 700 : 400}
              fill={CHART.inkSoft}
            >
              {s.id}
            </text>
          </g>
        );
      })}

      <text x={left} y={12} fontSize={9} fontFamily={CHART.mono} fontWeight={700} fill={CHART.inkFaint}>
        SITUATION TOTAL / 21
      </text>
    </svg>
  );
}
