import React from "react";

export interface RadarDimension {
  key: string;
  label: string;
  score: number | null; // null = no reliable reading
}

export interface DimensionRadarChartProps {
  dimensions: RadarDimension[];
  size?: number;
  accent?: string;
  className?: string;
  style?: React.CSSProperties;
  // Optional overrides for use on dark backgrounds (default values are tuned
  // for the light/white report pages and left unchanged there).
  labelColor?: string;
  mutedColor?: string;
  gridColor?: string;
  /** Fill the plotted shape with a radial gradient instead of a flat tint. */
  gradientFill?: boolean;
  /** Soft outer glow on the plotted shape. */
  glow?: boolean;
  /** Unique within a page; only matters when two charts share a document. */
  idPrefix?: string;
}

function polarPoint(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

// Short competency-profile style radar chart for the five-dimension read.
// Dimensions with no reliable score (null) are plotted at the center rather
// than hidden, and are called out in a legend line rather than silently
// averaged in, so "no data" never visually reads as "zero skill."
export function DimensionRadarChart({
  dimensions,
  size = 300,
  accent = "#1a56db",
  className,
  style,
  labelColor = "#334155",
  mutedColor = "#94a3b8",
  gridColor = "#e2e8f0",
  gradientFill = false,
  glow = false,
  idPrefix = "radar",
}: DimensionRadarChartProps) {
  const n = dimensions.length;
  if (n < 3) return null;

  const pad = 64;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size / 2 - pad;
  const rings = [0.2, 0.4, 0.6, 0.8, 1];
  const angleStep = 360 / n;

  const ringPolygons = rings.map((frac) =>
    Array.from({ length: n }, (_, i) => polarPoint(cx, cy, maxR * frac, i * angleStep))
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(" ")
  );

  const dataPoints = dimensions.map((d, i) => {
    const r = d.score !== null ? (Math.max(0, Math.min(100, d.score)) / 100) * maxR : 0;
    return polarPoint(cx, cy, r, i * angleStep);
  });
  const dataPolygon = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const gradientId = `${idPrefix}-fill`;
  const glowId = `${idPrefix}-glow`;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={className} style={style}>
      <defs>
        <radialGradient id={gradientId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.45" />
          <stop offset="60%" stopColor={accent} stopOpacity="0.22" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.08" />
        </radialGradient>
        <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {/* Grid rings */}
      {ringPolygons.map((pts, i) => (
        <polygon key={i} points={pts} fill="none" stroke={gridColor} strokeWidth={1} />
      ))}
      {/* Axis lines */}
      {dimensions.map((d, i) => {
        const p = polarPoint(cx, cy, maxR, i * angleStep);
        return <line key={d.key} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke={gridColor} strokeWidth={1} />;
      })}
      {/* Scale labels on the vertical axis (top spoke) */}
      {[20, 40, 60, 80, 100].map((v) => {
        const p = polarPoint(cx, cy, (v / 100) * maxR, 0);
        return (
          <text key={v} x={p.x + 4} y={p.y - 2} fontSize={7} fill={mutedColor} fontFamily="IBM Plex Mono, monospace">
            {v}
          </text>
        );
      })}
      {/* Data polygon */}
      <polygon
        points={dataPolygon}
        fill={gradientFill ? `url(#${gradientId})` : accent}
        fillOpacity={gradientFill ? 1 : 0.16}
        stroke={accent}
        strokeWidth={gradientFill ? 2.4 : 2}
        strokeLinejoin="round"
        filter={glow ? `url(#${glowId})` : undefined}
      />
      {dataPoints.map((p, i) =>
        dimensions[i].score === null ? null : (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={gradientFill ? 4.2 : 3}
            fill={accent}
            stroke={gradientFill ? "#ffffff" : "none"}
            strokeWidth={gradientFill ? 1.6 : 0}
          />
        )
      )}
      {/* Labels */}
      {dimensions.map((d, i) => {
        const angle = i * angleStep;
        const p = polarPoint(cx, cy, maxR + 14, angle);
        const normalized = ((angle % 360) + 360) % 360;
        const anchor = normalized > 10 && normalized < 170 ? "start" : normalized > 190 && normalized < 350 ? "end" : "middle";
        const words = d.label.split(" ");
        const mid = Math.ceil(words.length / 2);
        const line1 = words.slice(0, mid).join(" ");
        const line2 = words.slice(mid).join(" ");
        return (
          <text key={d.key} x={p.x} y={p.y} fontSize={9.5} fontWeight={700} fill={labelColor} textAnchor={anchor}>
            <tspan x={p.x} dy="0">{line1}</tspan>
            {line2 && <tspan x={p.x} dy="11">{line2}</tspan>}
            <tspan x={p.x} dy="12" fontSize={9} fontWeight={700} fill={d.score !== null ? accent : mutedColor} fontFamily="IBM Plex Mono, monospace">
              {d.score !== null ? `${d.score}/100` : "No data"}
            </tspan>
          </text>
        );
      })}
    </svg>
  );
}
