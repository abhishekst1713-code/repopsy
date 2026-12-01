// Leadership style distribution — the four style scores on the instrument's
// own 6-42 scale (six statements per style, each rated 1-7, so 6 is the lowest
// score the scale can produce and 42 the highest). The axis starts at 6 and the
// baseline tick says so, rather than implying a zero that no respondent can
// reach.
//
// One series, one hue: the highest-scoring style(s) take the brand blue, the
// rest a recessive step of the same hue. Colour is never assigned per style
// identity, so a different profile repaints nothing but the emphasis.
import React from "react";
import type { StyleView } from "@/lib/style/insights";
import { CHART, barPath } from "./chartTokens";

interface Props {
  styles: StyleView[];
  width?: number;
  rowHeight?: number;
  /** Show each style's behavioural name next to "Style N". */
  showNames?: boolean;
}

const MIN = 6;
const MAX = 42;
const TICKS = [6, 12, 18, 24, 30, 36, 42];

export function StyleScoreBars({
  styles,
  width = 660,
  rowHeight = 34,
  showNames = true,
}: Props) {
  const labelW = showNames ? 168 : 96;
  const valueW = 62;
  const plotX = labelW;
  const plotW = width - labelW - valueW;
  const axisBand = 20;
  const height = styles.length * rowHeight + axisBand + 6;
  const barH = 16;
  const maxScore = Math.max(...styles.map((s) => s.score));

  const xFor = (v: number) => plotX + ((v - MIN) / (MAX - MIN)) * plotW;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label="Bar chart of the four leadership style scores on a 6 to 42 scale"
    >
      {/* gridlines — hairline, solid, recessive */}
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
        const y = i * rowHeight;
        const barY = y + (rowHeight - barH) / 2;
        const w = Math.max(0, xFor(sv.score) - plotX);
        const isTop = sv.score === maxScore;
        return (
          <g key={sv.code}>
            <text
              x={0}
              y={barY + barH / 2 + 4}
              fontSize={12.5}
              fontFamily={CHART.sans}
              fontWeight={isTop ? 700 : 500}
              fill={isTop ? CHART.inkStrong : CHART.inkMid}
            >
              {showNames ? `${sv.meta.displayName} · ${sv.meta.name}` : sv.meta.displayName}
            </text>
            <path d={barPath(plotX, barY, w, barH)} fill={isTop ? CHART.accent : CHART.series} />
            <text
              x={width - 6}
              y={barY + barH / 2 + 4}
              textAnchor="end"
              fontSize={12}
              fontFamily={CHART.mono}
              fontWeight={isTop ? 700 : 500}
              fill={isTop ? CHART.inkStrong : CHART.inkSoft}
            >
              {sv.score}/42
            </text>
          </g>
        );
      })}

      {/* axis ticks */}
      {TICKS.map((t) => (
        <text
          key={`t${t}`}
          x={xFor(t)}
          y={styles.length * rowHeight + 13}
          textAnchor={t === MIN ? "start" : t === MAX ? "end" : "middle"}
          fontSize={9.5}
          fontFamily={CHART.mono}
          fill={CHART.inkFaint}
        >
          {t === MIN ? "6 (min)" : t}
        </text>
      ))}
    </svg>
  );
}
