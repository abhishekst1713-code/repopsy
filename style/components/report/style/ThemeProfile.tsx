// Behaviour themes — the six cross-cutting behaviours the 24 statements cover
// (task guidance, decision ownership, feedback, encouragement, participation,
// autonomy), each shown as the plain mean of the participant's own ratings on
// its member statements, on the instrument's own 1-7 scale.
//
// The member count is printed on every row, because the themes are not equal in
// size (encouragement is sampled by eight statements, decision ownership by
// two) and a mean of two is a thinner piece of evidence than a mean of eight.
// The dashed reference line is the participant's own average across all 24
// statements — the only comparison this report can honestly make, since the
// exercise provides no external norms.
import React from "react";
import type { ThemeView } from "@/lib/style/insights";
import { CHART, barPath } from "./chartTokens";

interface Props {
  themes: ThemeView[];
  ownMean: number;
  width?: number;
  rowHeight?: number;
}

const MIN = 1;
const MAX = 7;
const TICKS = [1, 2, 3, 4, 5, 6, 7];

export function ThemeProfile({ themes, ownMean, width = 564, rowHeight = 30 }: Props) {
  const labelW = 164;
  const valueW = 76;
  const plotX = labelW;
  const plotW = width - labelW - valueW;
  const axisBand = 18;
  const height = themes.length * rowHeight + axisBand + 4;
  const barH = 14;
  const maxMean = Math.max(...themes.map((t) => t.mean));
  const minMean = Math.min(...themes.map((t) => t.mean));

  const xFor = (v: number) => plotX + ((v - MIN) / (MAX - MIN)) * plotW;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label="Bar chart of six behaviour themes, each the mean of this participant's ratings on its member statements, on a 1 to 7 scale"
    >
      {TICKS.map((t) => (
        <line
          key={t}
          x1={xFor(t)}
          y1={0}
          x2={xFor(t)}
          y2={themes.length * rowHeight}
          stroke={t === MIN ? CHART.axis : CHART.grid}
          strokeWidth={1}
        />
      ))}

      {themes.map((tv, i) => {
        const y = i * rowHeight;
        const barY = y + (rowHeight - barH) / 2;
        const w = Math.max(1.5, xFor(tv.mean) - plotX);
        const isMax = tv.mean === maxMean;
        const isMin = tv.mean === minMean && minMean !== maxMean;
        return (
          <g key={tv.id}>
            <text
              x={0}
              y={barY + barH / 2 + 3.5}
              fontSize={11.5}
              fontFamily={CHART.sans}
              fontWeight={isMax || isMin ? 700 : 500}
              fill={isMax || isMin ? CHART.inkStrong : CHART.inkMid}
            >
              {tv.meta.label}
            </text>
            <path
              d={barPath(plotX, barY, w, barH)}
              fill={isMax ? CHART.accent : isMin ? "#F6BDC3" : CHART.series}
            />
            <text
              x={width - valueW + 10}
              y={barY + barH / 2 + 3.5}
              fontSize={11.5}
              fontFamily={CHART.mono}
              fontWeight={isMax || isMin ? 700 : 500}
              fill={isMin ? CHART.red : isMax ? CHART.accent : CHART.inkSoft}
            >
              {tv.mean.toFixed(1)}
            </text>
            <text
              x={width - 2}
              y={barY + barH / 2 + 3.5}
              textAnchor="end"
              fontSize={8.5}
              fontFamily={CHART.mono}
              fill={CHART.inkFaint}
            >
              {`${tv.memberCount} st`}
            </text>
          </g>
        );
      })}

      {/* own average reference line */}
      <line
        x1={xFor(ownMean)}
        y1={0}
        x2={xFor(ownMean)}
        y2={themes.length * rowHeight}
        stroke={CHART.accentDeep}
        strokeWidth={1.2}
        strokeDasharray="4 3"
      />
      <text
        x={xFor(ownMean)}
        y={themes.length * rowHeight + 13}
        textAnchor="middle"
        fontSize={8.5}
        fontFamily={CHART.mono}
        fontWeight={700}
        fill={CHART.accentDeep}
      >
        {`your avg ${ownMean.toFixed(1)}`}
      </text>

      {TICKS.map((t) => (
        <text
          key={`t${t}`}
          x={xFor(t)}
          y={themes.length * rowHeight + 13}
          textAnchor={t === MIN ? "start" : t === MAX ? "end" : "middle"}
          fontSize={9}
          fontFamily={CHART.mono}
          fill={Math.abs(xFor(t) - xFor(ownMean)) < 26 ? "transparent" : CHART.inkFaint}
        >
          {t === MIN ? "1 Never" : t === MAX ? "7 Always" : t}
        </text>
      ))}
    </svg>
  );
}
