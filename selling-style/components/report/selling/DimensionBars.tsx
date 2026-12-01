// Behavioural dimension chart. One horizontal lane per dimension, drawn as
// inline SVG so it rasterises cleanly into the PDF at any scale and cannot be
// clipped by a flex container.
//
// The axis is labelled "emphasis within this exercise" rather than as a score,
// because that is what the index is — see lib/selling/dimensions.ts.
import React from "react";

export interface DimensionBarDatum {
  name: string;
  index: number;
  bandLabel: string;
  isHigh: boolean;
}

interface DimensionBarsProps {
  data: DimensionBarDatum[];
  width?: number;
  /** Height of one lane, including its gap. */
  lane?: number;
  labelWidth?: number;
}

export function DimensionBars({
  data,
  width = 640,
  lane = 30,
  labelWidth = 196,
}: DimensionBarsProps) {
  const barHeight = 11;
  const trackLeft = labelWidth;
  const valueWidth = 54;
  const trackWidth = width - trackLeft - valueWidth;
  const axisHeight = 30;
  const height = data.length * lane + axisHeight;
  const gridlines = [25, 50, 75];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={height}
      role="img"
      aria-label={`Behavioural emphasis across eight dimensions: ${data
        .map((d) => `${d.name} ${d.index} per cent`)
        .join(", ")}`}
    >
      {gridlines.map((g) => {
        const x = trackLeft + (g / 100) * trackWidth;
        return (
          <g key={g}>
            <line
              x1={x}
              y1={2}
              x2={x}
              y2={data.length * lane + 2}
              stroke="#eef2f7"
              strokeWidth={1}
            />
            <text
              x={x}
              y={height - 16}
              textAnchor="middle"
              fontSize={8}
              fill="#b2bccb"
              fontFamily="IBM Plex Mono, monospace"
            >
              {g}
            </text>
          </g>
        );
      })}

      {/* Mid-point marker: the threshold the prose treats as "high emphasis". */}
      <line
        x1={trackLeft + 0.45 * trackWidth}
        y1={2}
        x2={trackLeft + 0.45 * trackWidth}
        y2={data.length * lane + 2}
        stroke="#cbd5e1"
        strokeWidth={1}
        strokeDasharray="3 3"
      />

      {data.map((d, i) => {
        const y = i * lane + 8;
        const barWidth = Math.max(2, (d.index / 100) * trackWidth);
        const fill = d.isHigh ? "#1a56db" : "#9fb3cd";
        return (
          <g key={d.name}>
            <text
              x={0}
              y={y + barHeight - 1}
              fontSize={10.5}
              fontWeight={d.isHigh ? 700 : 500}
              fill={d.isHigh ? "#0f3460" : "#475569"}
              fontFamily="Inter, sans-serif"
            >
              {d.name}
            </text>
            <rect x={trackLeft} y={y} width={trackWidth} height={barHeight} rx={3} fill="#f1f5f9" />
            <rect x={trackLeft} y={y} width={barWidth} height={barHeight} rx={3} fill={fill} />
            <text
              x={trackLeft + trackWidth + 8}
              y={y + barHeight - 1}
              fontSize={9.5}
              fontWeight={700}
              fill={d.isHigh ? "#1a56db" : "#94a3b8"}
              fontFamily="IBM Plex Mono, monospace"
            >
              {d.index}
            </text>
          </g>
        );
      })}

      <text
        x={trackLeft + trackWidth / 2}
        y={height - 4}
        textAnchor="middle"
        fontSize={8}
        fill="#94a3b8"
        fontFamily="Inter, sans-serif"
      >
        emphasis within this exercise (0–100) · dashed line = high-emphasis threshold
      </text>
    </svg>
  );
}
