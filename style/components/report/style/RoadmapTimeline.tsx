// Thirty-day roadmap — a timeline, not a data chart: four weeks on one spine,
// each with the week's focus and the observable indicator that says whether it
// happened. No values are plotted, so nothing here is encoded by colour; the
// brand blue marks the spine and the markers, and the week number is printed in
// each marker.
import React from "react";
import type { RoadmapWeek } from "@/lib/style/insights";
import { CHART } from "./chartTokens";

interface Props {
  roadmap: RoadmapWeek[];
  width?: number;
}

export function RoadmapTimeline({ roadmap, width = 564 }: Props) {
  const height = 96;
  const pad = 12;
  const slot = (width - pad * 2) / roadmap.length;
  const spineY = 26;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label="Four-week development timeline with each week's focus"
    >
      <line
        x1={pad + slot / 2}
        y1={spineY}
        x2={pad + slot * (roadmap.length - 0.5)}
        y2={spineY}
        stroke={CHART.seriesSoft}
        strokeWidth={3}
        strokeLinecap="round"
      />

      {roadmap.map((w, i) => {
        const cx = pad + slot * (i + 0.5);
        return (
          <g key={w.week}>
            <circle cx={cx} cy={spineY} r={13} fill={CHART.surface} />
            <circle cx={cx} cy={spineY} r={11} fill={i === 0 ? CHART.accentDeep : CHART.accent} />
            <text
              x={cx}
              y={spineY + 4}
              textAnchor="middle"
              fontSize={11.5}
              fontWeight={700}
              fontFamily={CHART.mono}
              fill="#ffffff"
            >
              {i + 1}
            </text>
            <text
              x={cx}
              y={spineY + 28}
              textAnchor="middle"
              fontSize={9.5}
              fontFamily={CHART.mono}
              fontWeight={700}
              fill={CHART.inkFaint}
            >
              {w.week.toUpperCase()}
            </text>
            {wrap(w.label, 26).map((line, li) => (
              <text
                key={li}
                x={cx}
                y={spineY + 41 + li * 10}
                textAnchor="middle"
                fontSize={9.5}
                fontFamily={CHART.sans}
                fontWeight={600}
                fill={CHART.ink}
              >
                {line}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

function wrap(text: string, max: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (`${current} ${word}`.length <= max) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}
