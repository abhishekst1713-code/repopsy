// Inline SVG radar chart for the 5 conflict-handling intentions.
// Single data series (this respondent's totals) on a consistent 0-15 scale
// (each intention's true minimum possible is 3, noted in the caption, not
// implied as zero). No "use client" needed — static, server-renderable SVG.
//
// Axis names are deliberately NOT drawn as long SVG text labels around the
// chart (long labels like "Collaborating" at the chart's edge would overflow
// a compact chart box). Instead each vertex gets a small numbered badge, and
// the caller renders a short numbered legend alongside the chart.
import React from "react";
import { CONFLICT_ORDER, type ConflictIntention } from "@/lib/conflict/scoreKey";

interface RadarChartProps {
  totals: Record<ConflictIntention, number>;
  primaryStyles: ConflictIntention[];
  size?: number;
}

const MAX_SCALE = 15;
const RINGS = [3, 6, 9, 12, 15];

export function RadarChart({ totals, primaryStyles, size = 220 }: RadarChartProps) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.34;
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
      aria-label="Radar chart of the five conflict-handling intention scores, numbered 1-5 to match the legend"
    >
      {/* Grid rings */}
      {RINGS.map((ringVal) => {
        const ringPts = CONFLICT_ORDER.map((_, i) => pointFor(i, ringVal));
        const ringPath =
          ringPts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ") + " Z";
        return (
          <path
            key={ringVal}
            d={ringPath}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={ringVal === 15 ? 1.4 : 1}
          />
        );
      })}

      {/* Axis spokes */}
      {CONFLICT_ORDER.map((intention, i) => {
        const outer = pointFor(i, MAX_SCALE);
        return (
          <line key={intention} x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke="#e2e8f0" strokeWidth={1} />
        );
      })}

      {/* Data polygon */}
      <path d={dataPath} fill="rgba(26,86,219,0.16)" stroke="#1a56db" strokeWidth={2} strokeLinejoin="round" />

      {/* Data point markers + numbered badges */}
      {dataPoints.map((p, i) => {
        const isTop = primaryStyles.includes(CONFLICT_ORDER[i]);
        const a = angleFor(i);
        const badgeR = 11;
        const bx = p.x + (badgeR + 3) * Math.cos(a);
        const by = p.y + (badgeR + 3) * Math.sin(a);
        return (
          <g key={CONFLICT_ORDER[i]}>
            <circle cx={p.x} cy={p.y} r={isTop ? 4.5 : 3.5} fill={isTop ? "#1a56db" : "#ffffff"} stroke="#1a56db" strokeWidth={1.5} />
            <circle cx={bx} cy={by} r={badgeR} fill={isTop ? "#1a56db" : "#64748b"} />
            <text
              x={bx}
              y={by + 0.5}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={10.5}
              fontWeight={700}
              fill="#ffffff"
              fontFamily="IBM Plex Mono, monospace"
            >
              {i + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
