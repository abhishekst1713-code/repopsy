// Negotiation Style — the charts inside the report's middle pages.
//
// Hand-drawn SVG, for the same reasons as the result dashboard's charts: four
// data points, fixed shapes, and the report is printed to PDF, where a client
// charting library would buy nothing. Every component here is pure geometry
// over values it is handed by lib/negotiation/analysis.ts.
//
// Colour comes from the report's own four-style palette (STYLE_COLOUR), not
// from the dashboard's single blue, because these pages identify styles by
// hue throughout.

const TOTAL = 12;

/* ------------------------------------------------------------------ */
/* profile radar                                                       */
/* ------------------------------------------------------------------ */

export interface RadarAxis {
  code: string;
  label: string;
  score: number;
  colour: string;
  isTop: boolean;
}

/**
 * Four-axis profile. Grid rings are drawn as polygons rather than circles:
 * with four axes there is no reading between them, and a circular grid would
 * suggest otherwise.
 */
export function ProfileRadar({
  axes,
  size = 196,
}: {
  axes: RadarAxis[];
  size?: number;
}) {
  const cx = size / 2;
  const cy = size / 2;
  const CAPTION_GAP = 13;
  const r = size / 2 - CAPTION_GAP - 8;

  const angle = (i: number) => (-90 + i * (360 / axes.length)) * (Math.PI / 180);
  const at = (i: number, value: number) => {
    const a = angle(i);
    const d = (value / TOTAL) * r;
    return [cx + d * Math.cos(a), cy + d * Math.sin(a)] as const;
  };
  const poly = (value: number) => axes.map((_, i) => at(i, value).join(",")).join(" ");

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width="100%"
      height="100%"
      role="img"
      aria-label={`Profile across four styles: ${axes
        .map((a) => `${a.label} ${a.score} of ${TOTAL}`)
        .join(", ")}`}
      style={{ display: "block", maxHeight: "100%" }}
    >
      {[3, 6, 9, 12].map((ring) => (
        <polygon
          key={ring}
          points={poly(ring)}
          fill={ring === 12 ? "#f8fafc" : "none"}
          stroke={ring === 12 ? "#cbd5e1" : "#e2e8f0"}
          strokeWidth="1"
        />
      ))}

      {axes.map((a, i) => {
        const [x, y] = at(i, TOTAL);
        return (
          <line key={a.code} x1={cx} y1={cy} x2={x} y2={y} stroke="#e2e8f0" strokeWidth="1" />
        );
      })}

      <polygon
        points={axes.map((a, i) => at(i, a.score).join(",")).join(" ")}
        fill="#1d4ed8"
        fillOpacity="0.14"
        stroke="#1d4ed8"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {axes.map((a, i) => {
        const [x, y] = at(i, a.score);
        return (
          <circle
            key={a.code}
            cx={x}
            cy={y}
            r={a.isTop ? 4 : 3}
            fill={a.isTop ? a.colour : "#ffffff"}
            stroke={a.colour}
            strokeWidth="1.8"
          />
        );
      })}

      {axes.map((a, i) => {
        const ang = angle(i);
        const lx = cx + (r + CAPTION_GAP) * Math.cos(ang);
        const ly = cy + (r + CAPTION_GAP) * Math.sin(ang);
        return (
          <text
            key={a.code}
            x={lx}
            y={ly}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="9.5"
            fontWeight={700}
            fill={a.colour}
          >
            {a.code}
            <tspan fontSize="9" fill={a.isTop ? a.colour : "#64748b"} dx="3">
              {a.score}
            </tspan>
          </text>
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* share donut                                                         */
/* ------------------------------------------------------------------ */

export interface DonutSlice {
  code: string;
  score: number;
  colour: string;
}

/** Share of the twelve responses by style. The four always sum to twelve. */
export function ShareDonut({
  slices,
  centreValue,
  centreLabel,
  size = 92,
}: {
  slices: DonutSlice[];
  centreValue: string;
  centreLabel: string;
  size?: number;
}) {
  const stroke = 15;
  const r = size / 2 - stroke / 2 - 1;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      role="img"
      aria-label={`Share of twelve responses: ${slices
        .map((d) => `${d.code} ${d.score}`)
        .join(", ")}`}
      style={{ display: "block" }}
    >
      <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eef2f7" strokeWidth={stroke} />
        {slices.map((d) => {
          if (d.score === 0) return null;
          const len = (d.score / TOTAL) * circ;
          const el = (
            <circle
              key={d.code}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={d.colour}
              strokeWidth={stroke}
              strokeDasharray={`${len} ${circ - len}`}
              strokeDashoffset={-offset}
            />
          );
          offset += len;
          return el;
        })}
      </g>
      <text
        x={size / 2}
        y={size / 2 - 3}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize="17"
        fontWeight={700}
        fill="#0f172a"
      >
        {centreValue}
      </text>
      <text
        x={size / 2}
        y={size / 2 + 10}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize="6.5"
        fontWeight={700}
        letterSpacing="0.1em"
        fill="#64748b"
      >
        {centreLabel}
      </text>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* response composition                                                */
/* ------------------------------------------------------------------ */

export interface CompositionSegment {
  key: string;
  label: string;
  count: number;
  colour: string;
}

/**
 * How the twelve responses divide between the five ways of giving ground.
 * A full-width stacked bar: the parts sum to twelve by construction, so the
 * segment widths are shares of a real whole rather than of a chosen scale.
 */
export function CompositionBar({ segments }: { segments: CompositionSegment[] }) {
  const used = segments.filter((seg) => seg.count > 0);
  return (
    <div
      role="img"
      aria-label={`Response composition: ${used
        .map((seg) => `${seg.label} ${seg.count}`)
        .join(", ")}`}
    >
      <div
        style={{
          display: "flex",
          height: 20,
          borderRadius: 5,
          overflow: "hidden",
          background: "#f1f5f9",
        }}
      >
        {used.map((seg) => (
          <div
            key={seg.key}
            style={{
              flex: seg.count,
              background: seg.colour,
              color: "#ffffff",
              fontSize: 9,
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {seg.count}
          </div>
        ))}
      </div>
    </div>
  );
}
