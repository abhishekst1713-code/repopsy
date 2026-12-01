// Inline SVG radar for the four selling styles. Static and server-renderable —
// no "use client", no chart library, no new dependency.
//
// Scale is the true 0-12 range of the exercise (each style can take any number
// of the 12 scenarios). Axis names are drawn as short labels placed by quadrant
// so they cannot overflow the chart box in the fixed-width A4 page.
import React from "react";

export interface RadarDatum {
  code: string;
  label: string;
  score: number;
  isPrimary: boolean;
}

interface StyleRadarProps {
  data: RadarDatum[];
  size?: number;
  max?: number;
  /** Draw the short axis labels around the polygon. */
  showLabels?: boolean;
  /**
   * Draw the numeric value under each axis label and the ring tick numbers.
   * The printed report states emphasis in words instead, so it passes false;
   * the dashboard shows the figures. The aria-label keeps the numbers either
   * way, so a screen reader still gets the precise profile.
   */
  showValues?: boolean;
  /**
   * Draw the 3/6/9/12 numbers up the vertical spoke. Off by default: the top
   * axis label sits on that spoke, so the two collide, and where `showValues`
   * is on each axis already carries its own figure.
   */
  showTicks?: boolean;
}

export function StyleRadar({
  data,
  size = 260,
  max = 12,
  showLabels = true,
  showValues = true,
  showTicks = false,
}: StyleRadarProps) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * (showLabels ? 0.3 : 0.38);
  // The left and right axis labels sit outside the plot and would be clipped by
  // a square viewBox, so the box is widened horizontally. The SVG then scales to
  // its container, which keeps the labels whole at any width.
  const padX = showLabels ? 62 : 0;
  const boxWidth = size + padX * 2;
  const n = data.length;
  const rings = [3, 6, 9, 12];

  const angleFor = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2;

  const pointFor = (i: number, value: number) => {
    const r = (Math.max(0, Math.min(max, value)) / max) * radius;
    const a = angleFor(i);
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  };

  const toPath = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ") + " Z";

  const dataPoints = data.map((d, i) => pointFor(i, d.score));

  return (
    <svg
      viewBox={`${-padX} 0 ${boxWidth} ${size}`}
      width={boxWidth}
      height={size}
      style={{ width: "100%", maxWidth: boxWidth, height: "auto" }}
      role="img"
      aria-label={`Radar chart of the four selling style scores: ${data
        .map((d) => `${d.label} ${d.score} of ${max}`)
        .join(", ")}`}
    >
      {rings.map((ring) => (
        <path
          key={ring}
          d={toPath(data.map((_, i) => pointFor(i, ring)))}
          fill={ring === 3 ? "#f8fafc" : "none"}
          stroke={ring === max ? "#cbd5e1" : "#e2e8f0"}
          strokeWidth={ring === max ? 1.3 : 1}
        />
      ))}

      {data.map((d, i) => {
        const outer = pointFor(i, max);
        return <line key={d.code} x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke="#e2e8f0" strokeWidth={1} />;
      })}

      {/* Scale ticks on the upward spoke */}
      {showTicks &&
        rings.map((ring) => (
        <text
          key={`t-${ring}`}
          x={cx + 4}
          y={cy - (ring / max) * radius + 3}
          fontSize={7.5}
          fill="#b2bccb"
          fontFamily="IBM Plex Mono, monospace"
        >
          {ring}
        </text>
        ))}

      <path
        d={toPath(dataPoints)}
        fill="rgba(26,86,219,0.15)"
        stroke="#1a56db"
        strokeWidth={2}
        strokeLinejoin="round"
      />

      {dataPoints.map((p, i) => (
        <circle
          key={data[i].code}
          cx={p.x}
          cy={p.y}
          r={data[i].isPrimary ? 4.6 : 3.4}
          fill={data[i].isPrimary ? "#1a56db" : "#ffffff"}
          stroke="#1a56db"
          strokeWidth={1.6}
        />
      ))}

      {showLabels &&
        data.map((d, i) => {
          const a = angleFor(i);
          const lr = radius + 20;
          const lx = cx + lr * Math.cos(a);
          const ly = cy + lr * Math.sin(a);
          const cosA = Math.cos(a);
          const anchor = Math.abs(cosA) < 0.3 ? "middle" : cosA > 0 ? "start" : "end";
          return (
            <g key={`l-${d.code}`}>
              <text
                x={lx}
                y={ly - 2}
                textAnchor={anchor}
                fontSize={9.5}
                fontWeight={d.isPrimary ? 700 : 600}
                fill={d.isPrimary ? "#0f3460" : "#475569"}
                fontFamily="Inter, sans-serif"
              >
                {d.label}
              </text>
              {showValues && (
                <text
                  x={lx}
                  y={ly + 9}
                  textAnchor={anchor}
                  fontSize={9}
                  fontWeight={700}
                  fill={d.isPrimary ? "#1a56db" : "#94a3b8"}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {d.score}/{max}
                </text>
              )}
            </g>
          );
        })}
    </svg>
  );
}
