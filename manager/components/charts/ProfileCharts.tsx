// Shared profile visualisations for the Managerial Response Exercise.
//
// These are pure presentation: they take numbers that have already been
// derived and draw them. No scoring, no model import, no client JavaScript —
// plain inline SVG, so the same component serves the on-screen dashboard and
// rasterises cleanly into the printed report.

export interface RadarDatum {
  /** Short axis label, e.g. "Mis". */
  short: string;
  /** Full name, used for the accessible description. */
  label: string;
  value: number;
  /** Drawn larger, with a ring, when true. */
  highlight?: boolean;
}

export interface PositioningCell {
  key: string;
  label: string;
  /** The two styles that sit in this quadrant, less-effective first. */
  styles: [string, string];
  /** 0–1. Drives the tint of the cell. */
  intensity: number;
  /** Left or right half of the grid. */
  task: "low" | "high";
  /** Bottom or top half of the grid. */
  relationship: "low" | "high";
}

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

const MONO = "'IBM Plex Mono', monospace";
const SANS = "'Inter', sans-serif";

/* ------------------------------------------------------------------ */
/* Radar: the eight styles on one closed shape                         */
/* ------------------------------------------------------------------ */

export function RadarChart({
  data,
  max = 16,
  size = 260,
  width,
  accent = "#1a56db",
  grid = "rgba(17, 68, 160, 0.16)",
  labelColor = "#475569",
  rings = 4,
  fluid = false,
}: {
  data: RadarDatum[];
  max?: number;
  /** Height of the frame; the plot is a circle of this diameter, less labels. */
  size?: number;
  /** Frame width. Wider than `size` leaves room for the side labels. */
  width?: number;
  accent?: string;
  grid?: string;
  labelColor?: string;
  rings?: number;
  /** Scale to the container instead of rendering at a fixed pixel size. */
  fluid?: boolean;
}) {
  const n = data.length;
  const frameW = width ?? size;
  const cx = frameW / 2;
  const cy = size / 2;
  const r = size / 2 - 24;

  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const at = (i: number, radius: number) => ({
    x: cx + radius * Math.cos(angle(i)),
    y: cy + radius * Math.sin(angle(i)),
  });

  // the grid rings, drawn as polygons so they match the plot shape
  const ring = (radius: number) =>
    data
      .map((_, i) => {
        const p = at(i, radius);
        return `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(" ") + " Z";

  const shape =
    data
      .map((d, i) => {
        const p = at(i, (Math.max(0, Math.min(d.value, max)) / max) * r);
        return `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(" ") + " Z";

  return (
    <svg
      width={fluid ? "100%" : frameW}
      height={fluid ? undefined : size}
      viewBox={`0 0 ${frameW} ${size}`}
      preserveAspectRatio="xMidYMid meet"
      style={fluid ? { maxWidth: frameW, height: "auto" } : undefined}
      role="img"
      aria-label={`Preference across the eight styles: ${data
        .map((d) => d.label)
        .join(", ")}`}
    >
      {Array.from({ length: rings }, (_, k) => (
        <path
          key={k}
          d={ring((r * (k + 1)) / rings)}
          fill={k === rings - 1 ? "rgba(17, 68, 160, 0.03)" : "none"}
          stroke={grid}
          strokeWidth={k === rings - 1 ? 1 : 0.7}
        />
      ))}

      {data.map((d, i) => {
        const p = at(i, r);
        return (
          <line key={d.short} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke={grid} strokeWidth={0.7} />
        );
      })}

      <path d={shape} fill={accent} fillOpacity={0.17} stroke={accent} strokeWidth={1.8} strokeLinejoin="round" />

      {data.map((d, i) => {
        const p = at(i, (Math.max(0, Math.min(d.value, max)) / max) * r);
        return d.highlight ? (
          <g key={`${d.short}-dot`}>
            <circle cx={p.x} cy={p.y} r={4.6} fill="#ffffff" />
            <circle cx={p.x} cy={p.y} r={3.4} fill={accent} stroke="#ffffff" strokeWidth={1.2} />
          </g>
        ) : (
          <circle key={`${d.short}-dot`} cx={p.x} cy={p.y} r={2.4} fill={accent} />
        );
      })}

      {data.map((d, i) => {
        const p = at(i, r + 15);
        const cos = Math.cos(angle(i));
        const anchor = cos > 0.3 ? "start" : cos < -0.3 ? "end" : "middle";
        return (
          <text
            key={`${d.short}-label`}
            x={p.x}
            y={p.y + 3}
            fontSize="8.8"
            fontFamily={SANS}
            fontWeight={d.highlight ? 700 : 500}
            fill={d.highlight ? accent : labelColor}
            textAnchor={anchor}
          >
            {d.short}
          </text>
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Positioning grid: the two concerns, with the respondent plotted     */
/* ------------------------------------------------------------------ */

export function PositioningGrid({
  cells,
  taskPct,
  relationshipPct,
  width = 300,
  height = 250,
  accent = "#1a56db",
  gridLine = "rgba(17, 68, 160, 0.18)",
  labelColor = "#475569",
  fluid = false,
}: {
  cells: PositioningCell[];
  /** 0–100. Horizontal position of the marker. */
  taskPct: number;
  /** 0–100. Vertical position of the marker. */
  relationshipPct: number;
  width?: number;
  height?: number;
  accent?: string;
  gridLine?: string;
  labelColor?: string;
  /** Scale to the container instead of rendering at a fixed pixel size. */
  fluid?: boolean;
}) {
  const padL = 26;
  const padB = 22;
  const padT = 6;
  const padR = 6;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const halfW = plotW / 2;
  const halfH = plotH / 2;

  const cellAt = (task: "low" | "high", rel: "low" | "high") =>
    cells.find((c) => c.task === task && c.relationship === rel);

  const boxes = [
    { task: "low" as const, rel: "high" as const, x: padL, y: padT },
    { task: "high" as const, rel: "high" as const, x: padL + halfW, y: padT },
    { task: "low" as const, rel: "low" as const, x: padL, y: padT + halfH },
    { task: "high" as const, rel: "low" as const, x: padL + halfW, y: padT + halfH },
  ];

  // The marker is clamped a little inside the frame so it never sits on the edge.
  const mx = padL + (Math.max(4, Math.min(96, taskPct)) / 100) * plotW;
  const my = padT + plotH - (Math.max(4, Math.min(96, relationshipPct)) / 100) * plotH;

  return (
    <svg
      width={fluid ? "100%" : width}
      height={fluid ? undefined : height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid meet"
      style={fluid ? { maxWidth: width, height: "auto" } : undefined}
      role="img"
      aria-label="Your position on concern for the task against concern for people"
    >
      {boxes.map((b) => {
        const cell = cellAt(b.task, b.rel);
        if (!cell) return null;
        return (
          <g key={cell.key}>
            <rect
              x={b.x}
              y={b.y}
              width={halfW}
              height={halfH}
              fill={accent}
              fillOpacity={0.03 + Math.pow(cell.intensity, 2) * 0.26}
              stroke={gridLine}
              strokeWidth={0.8}
            />
            <text
              x={b.x + 7}
              y={b.y + 13}
              fontSize="8.6"
              fontFamily={SANS}
              fontWeight={700}
              fill={accent}
            >
              {cell.label}
            </text>
            <text x={b.x + 7} y={b.y + 24} fontSize="7.4" fontFamily={SANS} fill={labelColor}>
              {cell.styles[0]}
            </text>
            <text x={b.x + 7} y={b.y + 33} fontSize="7.4" fontFamily={SANS} fill={labelColor}>
              {cell.styles[1]}
            </text>
          </g>
        );
      })}

      {/* the two mid-lines that define the quadrants */}
      <line
        x1={padL + halfW}
        y1={padT}
        x2={padL + halfW}
        y2={padT + plotH}
        stroke={gridLine}
        strokeWidth={1.2}
      />
      <line
        x1={padL}
        y1={padT + halfH}
        x2={padL + plotW}
        y2={padT + halfH}
        stroke={gridLine}
        strokeWidth={1.2}
      />

      {/* guides out to the axes, then the marker */}
      <line x1={padL} y1={my} x2={mx} y2={my} stroke={accent} strokeWidth={0.8} strokeDasharray="3 2.5" />
      <line
        x1={mx}
        y1={padT + plotH}
        x2={mx}
        y2={my}
        stroke={accent}
        strokeWidth={0.8}
        strokeDasharray="3 2.5"
      />
      <circle cx={mx} cy={my} r={7} fill={accent} fillOpacity={0.18} />
      <circle cx={mx} cy={my} r={4} fill={accent} stroke="#ffffff" strokeWidth={1.4} />

      <text
        x={padL + plotW / 2}
        y={height - 5}
        fontSize="7.6"
        fontFamily={MONO}
        fill={labelColor}
        textAnchor="middle"
        letterSpacing="0.06em"
      >
        CONCERN FOR THE TASK →
      </text>
      <text
        x={-(padT + plotH / 2)}
        y={9}
        fontSize="7.6"
        fontFamily={MONO}
        fill={labelColor}
        textAnchor="middle"
        letterSpacing="0.06em"
        transform="rotate(-90)"
      >
        CONCERN FOR PEOPLE →
      </text>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Donut                                                               */
/* ------------------------------------------------------------------ */

export function DonutChart({
  segments,
  size = 128,
  thickness = 20,
  centerValue,
  centerLabel,
  centerColor = "#061228",
}: {
  segments: DonutSegment[];
  size?: number;
  thickness?: number;
  centerValue?: string;
  centerLabel?: string;
  centerColor?: string;
}) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - thickness / 2 - 1;
  const circ = 2 * Math.PI * r;

  let offset = 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={segments.map((s) => `${s.label} ${s.value}`).join(", ")}
    >
      <g transform={`rotate(-90 ${cx} ${cy})`}>
        {segments.map((s) => {
          const len = (s.value / total) * circ;
          const dash = `${len} ${circ - len}`;
          const el = (
            <circle
              key={s.label}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={thickness}
              strokeDasharray={dash}
              strokeDashoffset={-offset}
            />
          );
          offset += len;
          return el;
        })}
      </g>
      {centerValue && (
        <text
          x={cx}
          y={cy + (centerLabel ? 0 : 5)}
          fontSize={size * 0.21}
          fontFamily={MONO}
          fontWeight={700}
          fill={centerColor}
          textAnchor="middle"
        >
          {centerValue}
        </text>
      )}
      {centerLabel && (
        <text
          x={cx}
          y={cy + size * 0.13}
          fontSize={size * 0.082}
          fontFamily={SANS}
          fill="#64748b"
          textAnchor="middle"
          letterSpacing="0.06em"
        >
          {centerLabel}
        </text>
      )}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Horizontal share bars                                               */
/* ------------------------------------------------------------------ */

export function ShareBars({
  rows,
  width = 300,
  rowHeight = 22,
  labelWidth = 74,
  valueWidth = 34,
  accent = "#1a56db",
  track = "rgba(17, 68, 160, 0.08)",
  labelColor = "#475569",
  fluid = false,
}: {
  rows: { label: string; value: number; display: string; emphasis?: boolean }[];
  width?: number;
  rowHeight?: number;
  labelWidth?: number;
  valueWidth?: number;
  accent?: string;
  track?: string;
  labelColor?: string;
  /** Scale to the container instead of rendering at a fixed pixel size. */
  fluid?: boolean;
}) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  const barW = width - labelWidth - valueWidth;
  const height = rows.length * rowHeight;

  return (
    <svg
      width={fluid ? "100%" : width}
      height={fluid ? undefined : height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid meet"
      style={fluid ? { maxWidth: width, height: "auto" } : undefined}
      role="img"
      aria-label={rows.map((r) => `${r.label} ${r.display}`).join(", ")}
    >
      {rows.map((row, i) => {
        const y = i * rowHeight;
        const h = Math.min(11, rowHeight - 8);
        const barY = y + (rowHeight - h) / 2;
        return (
          <g key={row.label}>
            <text
              x={0}
              y={y + rowHeight / 2 + 3}
              fontSize="8.6"
              fontFamily={SANS}
              fontWeight={row.emphasis ? 700 : 500}
              fill={row.emphasis ? accent : labelColor}
            >
              {row.label}
            </text>
            <rect x={labelWidth} y={barY} width={barW} height={h} rx={3} fill={track} />
            <rect
              x={labelWidth}
              y={barY}
              width={Math.max((row.value / max) * barW, 1.5)}
              height={h}
              rx={3}
              fill={accent}
              opacity={row.emphasis ? 1 : 0.62}
            />
            <text
              x={width}
              y={y + rowHeight / 2 + 3}
              fontSize="8.6"
              fontFamily={MONO}
              fontWeight={row.emphasis ? 700 : 500}
              fill={row.emphasis ? accent : labelColor}
              textAnchor="end"
            >
              {row.display}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
