// Inline-SVG charts for the personality report's middle pages.
//
// All of these are pure, server-rendered SVG with no chart library and no
// client JavaScript: the report is captured by html2canvas for the PDF, so
// anything that paints after hydration would be missing from the download.
//
// House rules for this set, so the pages read as one system:
//   * the three trait colours are fixed — Dominant blue, Reserved teal,
//     Social amber — and never reused to mean anything else;
//   * a continuum is drawn without a "good" end: both poles are labelled,
//     equally weighted, and no axis is tinted to imply one is better;
//   * numbers are shown only where they carry meaning, never as decoration;
//   * everything degrades to legible grey if a value is missing.
import React from "react";

export const TRAIT_COLOR = {
  A: "#1d4ed8",
  B: "#0d9488",
  C: "#b45309",
} as const;

const INK = "#0f172a";
const BODY = "#475569";
const MUTED = "#94a3b8";
const LINE = "#e2e8f0";
const TRACK = "#f1f5f9";

const MONO = "var(--font-mono, 'IBM Plex Mono', monospace)";
const SANS = "var(--font-sans, 'Inter', sans-serif)";

/* ══════════════════════════════════════════════ 1. trait triangle (radar) */

export interface TriangleTrait {
  cat: "A" | "B" | "C";
  name: string;
  pct: number;
}

/**
 * A three-axis radar. With exactly three traits this is the honest shape to
 * draw: the area of the plotted triangle is the profile, and an even profile
 * reads as a centred triangle rather than a spike.
 */
export function TraitTriangle({
  traits,
  size = 232,
}: {
  traits: TriangleTrait[];
  size?: number;
}) {
  // The axis labels sit outside the outer ring, so the drawing box is wider
  // than the plot. Without this margin "Social" and "Reserved" are clipped by
  // the viewBox at the left and right corners.
  const padX = 74;
  const W = size + padX * 2;
  const R = size * 0.46;
  const LABEL_R = 1.15; // where the axis labels sit, as a multiple of R
  // A triangle with one vertex at 12 o'clock reaches R above the centre but
  // only R/2 below it, so the box is sized from the geometry. Deriving it from
  // `size` left a band of dead space under the chart.
  const cx = W / 2;
  const cy = R * LABEL_R + 14;
  const H = Math.round(cy + R * LABEL_R * 0.5 + 24);

  // Axes at 12 o'clock, 4 o'clock, 8 o'clock.
  const angles = [-90, 30, 150].map((d) => (d * Math.PI) / 180);
  const at = (i: number, frac: number) => ({
    x: cx + Math.cos(angles[i]) * R * frac,
    y: cy + Math.sin(angles[i]) * R * frac,
  });

  const rings = [0.25, 0.5, 0.75, 1];
  const pts = traits.map((t, i) => at(i, Math.max(0.04, Math.min(1, t.pct / 100))));
  const poly = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }}>
      {/* rings */}
      {rings.map((r) => (
        <polygon
          key={r}
          points={[0, 1, 2]
            .map((i) => {
              const p = at(i, r);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(" ")}
          fill="none"
          stroke={r === 1 ? "#cbd5e1" : LINE}
          strokeWidth={r === 1 ? 1.2 : 1}
        />
      ))}

      {/* the instrument's own 60-70% neutral band, drawn once as a reference */}
      <polygon
        points={[0, 1, 2].map((i) => {
          const p = at(i, 0.7);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        }).join(" ")}
        fill="none"
        stroke="#cbd5e1"
        strokeWidth={6}
        strokeOpacity={0.3}
      />

      {/* axes */}
      {[0, 1, 2].map((i) => {
        const p = at(i, 1);
        return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke={LINE} strokeWidth={1} />;
      })}

      {/* the profile */}
      <polygon points={poly} fill="#1d4ed8" fillOpacity={0.09} stroke="#0D2B52" strokeWidth={1.8} strokeLinejoin="round" />

      {/* vertices */}
      {pts.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={5}
          fill={TRAIT_COLOR[traits[i].cat]}
          stroke="#fff"
          strokeWidth={2}
        />
      ))}

      {/* labels, pushed outside the outer ring */}
      {traits.map((t, i) => {
        const p = at(i, LABEL_R);
        const anchor = i === 0 ? "middle" : i === 1 ? "start" : "end";
        return (
          <g key={t.cat}>
            <text
              x={p.x}
              y={p.y}
              textAnchor={anchor}
              fontSize="10.5"
              fontWeight="700"
              fontFamily={SANS}
              fill={TRAIT_COLOR[t.cat]}
            >
              {t.name}
            </text>
            <text
              x={p.x}
              y={p.y + 11}
              textAnchor={anchor}
              fontSize="9.5"
              fontFamily={MONO}
              fill={MUTED}
            >
              {Math.round(t.pct)}%
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ═══════════════════════════════════════════ 2. behavioural domain profile */

export interface DomainBar {
  title: string;
  /** 0-1 */
  intensity: number;
}

/**
 * A lollipop chart across the behavioural areas. Lollipops rather than bars:
 * the value is a single point on a scale, and a bar's filled area would imply
 * a quantity that was accumulated.
 */
export function DomainProfile({ domains }: { domains: DomainBar[] }) {
  const rowH = 25;
  const labelW = 196;
  const W = 700;
  const trackX = labelW + 8;
  const trackW = W - trackX - 42;
  const H = domains.length * rowH + 20;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }}>
      {/* quartile guides */}
      {[0, 25, 50, 75, 100].map((g) => {
        const x = trackX + (trackW * g) / 100;
        return (
          <g key={g}>
            <line x1={x} y1={6} x2={x} y2={H - 15} stroke={g === 50 ? "#e2e8f0" : "#f1f5f9"} strokeWidth={1} />
            <text x={x} y={H - 4} textAnchor="middle" fontSize="8" fontFamily={MONO} fill={MUTED}>
              {g === 0 ? "rarely" : g === 50 ? "sometimes" : g === 100 ? "habitually" : ""}
            </text>
          </g>
        );
      })}

      {domains.map((d, i) => {
        const y = 18 + i * rowH;
        const frac = Math.max(0, Math.min(1, d.intensity));
        const x = trackX + trackW * frac;
        const strong = frac >= 0.6;
        return (
          <g key={d.title}>
            <text
              x={labelW}
              y={y + 3.5}
              textAnchor="end"
              fontSize="9.6"
              fontFamily={SANS}
              fontWeight={strong ? 700 : 500}
              fill={strong ? INK : BODY}
            >
              {d.title}
            </text>
            <line x1={trackX} y1={y} x2={trackX + trackW} y2={y} stroke={TRACK} strokeWidth={5} strokeLinecap="round" />
            <line
              x1={trackX}
              y1={y}
              x2={x}
              y2={y}
              stroke="#1d4ed8"
              strokeOpacity={0.3}
              strokeWidth={5}
              strokeLinecap="round"
            />
            <circle cx={x} cy={y} r={5} fill="#1d4ed8" stroke="#fff" strokeWidth={1.8} />
          </g>
        );
      })}
    </svg>
  );
}

/* ═══════════════════════════════════════ 2b. behavioural area polar radar */

export interface RadarAxis {
  label: string;
  /** 0-1 */
  value: number;
}

/**
 * The behavioural areas drawn as a polar radar: one spoke per area, the
 * plotted ring is the respondent's own endorsement rate in each.
 *
 * Why a circle rather than more lollipops — with nine or ten axes the shape
 * of the whole profile is the thing worth seeing, and a closed ring shows
 * lopsidedness at a glance in a way nine stacked rows do not.
 *
 * The numbered badges mark the most and least pronounced areas and are keyed
 * to the ranked list beside the chart: filled = most, hollow = least. No area
 * is tinted as the good one — a low area says as much as a high one.
 */
export function DomainRadar({
  axes,
  top = [],
  low = [],
}: {
  axes: RadarAxis[];
  /**
   * Axis indices to badge, in rank order. The caller works these out and uses
   * the same arrays for the list beside the chart, so a badge on the radar and
   * a number in that list can never name different areas. Empty is a valid
   * answer: when every area scores alike there is no ranking to show.
   */
  top?: number[];
  low?: number[];
}) {
  const N = axes.length;
  if (N < 3) return null;

  const R = 118;
  // Room for "Social engagement 100%" set at 10px without clipping the box.
  const PAD_X = 142;
  const PAD_Y = 34;
  const cx = R + PAD_X;
  const cy = R + PAD_Y;
  const W = cx * 2;
  const H = cy * 2;

  const ang = (i: number) => ((-90 + (i * 360) / N) * Math.PI) / 180;
  const at = (i: number, frac: number) => ({
    x: cx + Math.cos(ang(i)) * R * frac,
    y: cy + Math.sin(ang(i)) * R * frac,
  });

  const clamped = axes.map((a) => Math.max(0, Math.min(1, a.value)));
  const poly = clamped
    .map((v, i) => {
      // A zero would collapse onto the centre and hide the spoke entirely.
      const p = at(i, Math.max(0.035, v));
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");

  const topIdx = new Map(top.map((i, n) => [i, n + 1]));
  const lowIdx = new Map(low.map((i, n) => [i, n + 1]));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }}>
      {/* rings */}
      {[0.25, 0.5, 0.75, 1].map((q) => (
        <circle
          key={q}
          cx={cx}
          cy={cy}
          r={R * q}
          fill={q === 1 ? "#fbfcfe" : "none"}
          stroke={q === 1 ? "#cbd5e1" : LINE}
          strokeWidth={q === 1 ? 1.2 : 1}
        />
      ))}

      {/* spokes */}
      {axes.map((_, i) => {
        const p = at(i, 1);
        return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke={LINE} strokeWidth={1} />;
      })}

      {/* the profile */}
      <polygon
        points={poly}
        fill="#1d4ed8"
        fillOpacity={0.1}
        stroke="#0D2B52"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />

      {/* Ring scale, read up the twelve o'clock spoke. Drawn over the plot and
          haloed in white: whichever way the profile falls it crosses these,
          and underneath the fill they were unreadable. The outer ring is left
          unlabelled — a full ring is self-evidently everything. */}
      {[0.25, 0.5, 0.75].map((q) => (
        <text
          key={`t${q}`}
          x={cx + 5}
          y={cy - R * q + 3}
          fontSize="8"
          fontFamily={MONO}
          fill={MUTED}
          stroke="#fff"
          strokeWidth={2.6}
          paintOrder="stroke"
          strokeLinejoin="round"
        >
          {Math.round(q * 100)}
        </text>
      ))}

      {/* vertices, with badges on the most and least pronounced */}
      {axes.map((a, i) => {
        const p = at(i, Math.max(0.035, clamped[i]));
        const hi = topIdx.get(i);
        const lo = lowIdx.get(i);
        if (hi || lo) {
          return (
            <g key={`v${i}`}>
              <circle
                cx={p.x}
                cy={p.y}
                r={7.5}
                fill={hi ? "#1d4ed8" : "#fff"}
                stroke={hi ? "#fff" : "#1d4ed8"}
                strokeWidth={hi ? 1.6 : 1.5}
              />
              <text
                x={p.x}
                y={p.y + 3}
                textAnchor="middle"
                fontSize="8.4"
                fontWeight="700"
                fontFamily={MONO}
                fill={hi ? "#fff" : "#1d4ed8"}
              >
                {hi ?? lo}
              </text>
            </g>
          );
        }
        return (
          <circle key={`v${i}`} cx={p.x} cy={p.y} r={4} fill="#0D2B52" stroke="#fff" strokeWidth={1.6} />
        );
      })}

      {/* axis labels, outside the outer ring */}
      {axes.map((a, i) => {
        const c = Math.cos(ang(i));
        const sn = Math.sin(ang(i));
        const lx = cx + c * (R + 14);
        const ly = cy + sn * (R + 14);
        const vertical = Math.abs(c) < 0.2;
        const anchor = vertical ? "middle" : c > 0 ? "start" : "end";
        const dy = vertical ? (sn < 0 ? -5 : 12) : 3.5;
        const ranked = topIdx.has(i) || lowIdx.has(i);
        return (
          <text
            key={`l${i}`}
            x={lx}
            y={ly + dy}
            textAnchor={anchor}
            fontSize="10"
            fontFamily={SANS}
            fontWeight={ranked ? 700 : 500}
            fill={ranked ? INK : BODY}
          >
            {a.label}
            <tspan fontFamily={MONO} fontWeight="600" fill={MUTED}>
              {"  "}
              {Math.round(clamped[i] * 100)}%
            </tspan>
          </text>
        );
      })}
    </svg>
  );
}

/* ══════════════════════════════════════════════════════ 3. continuum dial */

/**
 * A single behavioural continuum. Both poles are given equal visual weight —
 * neither end is tinted as the preferable one — and the marker sits where the
 * respondent's own endorsements fall between them.
 */
export function Spectrum({
  left,
  right,
  position,
  caption,
  faint,
}: {
  left: string;
  right: string;
  position: number;
  caption?: string;
  /** True when very few statements informed the position. */
  faint?: boolean;
}) {
  const W = 330;
  const trackY = 20;
  const pad = 2;
  const x = pad + ((W - pad * 2) * Math.max(0, Math.min(100, position))) / 100;
  const H = caption ? 62 : 34;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }}>
      <text x={0} y={9} fontSize="9.2" fontWeight="700" fontFamily={SANS} fill={BODY}>
        {left}
      </text>
      <text x={W} y={9} textAnchor="end" fontSize="9.2" fontWeight="700" fontFamily={SANS} fill={BODY}>
        {right}
      </text>

      <line x1={pad} y1={trackY} x2={W - pad} y2={trackY} stroke={TRACK} strokeWidth={7} strokeLinecap="round" />
      {/* quarter ticks, so the marker has something to be read against */}
      {[0.25, 0.75].map((q) => (
        <line
          key={q}
          x1={pad + (W - pad * 2) * q}
          y1={trackY - 4}
          x2={pad + (W - pad * 2) * q}
          y2={trackY + 4}
          stroke="#e2e8f0"
          strokeWidth={1}
        />
      ))}
      {/* centre tick: the point at which the answers pulled both ways equally */}
      <line x1={W / 2} y1={trackY - 7} x2={W / 2} y2={trackY + 7} stroke="#cbd5e1" strokeWidth={1} />

      <circle
        cx={x}
        cy={trackY}
        r={7}
        fill={faint ? "#cbd5e1" : "#0D2B52"}
        stroke="#fff"
        strokeWidth={2.2}
      />

      {caption && (
        <text x={0} y={trackY + 23} fontSize="9.4" fontFamily={SANS} fill={MUTED}>
          {caption.length > 76 ? caption.slice(0, 74) + "…" : caption}
        </text>
      )}
    </svg>
  );
}

/* ═════════════════════════════════════════════════════ 4. tension diagram */

/** Two endorsed answers pulling against each other, drawn as opposing arrows. */
export function TensionArrows({ left, right }: { left: string; right: string }) {
  const W = 330;
  const H = 46;
  const mid = W / 2;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }}>
      <defs>
        <marker id="ta-l" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M7,0 L0,3.5 L7,7 Z" fill="#b45309" />
        </marker>
        <marker id="ta-r" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 Z" fill="#0d9488" />
        </marker>
      </defs>
      <line x1={mid - 14} y1={16} x2={10} y2={16} stroke="#b45309" strokeWidth={1.6} markerEnd="url(#ta-l)" />
      <line x1={mid + 14} y1={16} x2={W - 10} y2={16} stroke="#0d9488" strokeWidth={1.6} markerEnd="url(#ta-r)" />
      <circle cx={mid} cy={16} r={3.5} fill="#cbd5e1" />
      <text x={0} y={36} fontSize="9.2" fontFamily={SANS} fill="#92400e" fontWeight="600">
        {left}
      </text>
      <text x={W} y={36} textAnchor="end" fontSize="9.2" fontFamily={SANS} fill="#0f766e" fontWeight="600">
        {right}
      </text>
    </svg>
  );
}

/* ═══════════════════════════════════════════════════ 5. response dot grid */

export interface DotItem {
  id: number;
  agreed: boolean;
  cat: "A" | "B" | "C";
}

/**
 * All 73 responses as one small figure, grouped by trait. This replaces the
 * old three-column table of statement numbers: the shape of the answering is
 * the useful thing to see, and the numbers themselves are noise at this size.
 */
export function ResponseGrid({ items }: { items: DotItem[] }) {
  const groups: ("A" | "B" | "C")[] = ["A", "B", "C"];
  const names = { A: "Dominant", B: "Reserved", C: "Social" };
  // Ten per row keeps each trait's block clear of the next column's label;
  // at fifteen the Dominant block ran right up against "Reserved".
  const perRow = 6;
  const cell = 21;
  const W = 700;
  const colW = W / 3;

  let maxRows = 0;
  groups.forEach((g) => {
    const n = items.filter((i) => i.cat === g).length;
    maxRows = Math.max(maxRows, Math.ceil(n / perRow));
  });
  const H = 26 + maxRows * cell + 6;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }}>
      {groups.map((g, gi) => {
        const its = items.filter((i) => i.cat === g);
        const agreed = its.filter((i) => i.agreed).length;
        const x0 = gi * colW;
        return (
          <g key={g}>
            <text x={x0} y={9} fontSize="9.6" fontWeight="700" fontFamily={SANS} fill={TRAIT_COLOR[g]}>
              {names[g]}
            </text>
            <text x={x0} y={20} fontSize="8.6" fontFamily={MONO} fill={MUTED}>
              {agreed} of {its.length} agreed
            </text>
            {its.map((it, i) => {
              const r = Math.floor(i / perRow);
              const c = i % perRow;
              return (
                <rect
                  key={it.id}
                  x={x0 + c * cell}
                  y={26 + r * cell}
                  width={cell - 4}
                  height={cell - 4}
                  rx={2.5}
                  fill={it.agreed ? TRAIT_COLOR[g] : "#eef2f7"}
                  fillOpacity={it.agreed ? 0.85 : 1}
                />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

/* ════════════════════════════════════════════════════════ 6. quadrant map */

/**
 * Two continua crossed into a map, with the respondent plotted on it.
 *
 * The quadrants are labelled descriptively ("Considered and task-led"), never
 * as personality types: this instrument does not establish a typology, and a
 * named type would imply one. All four quadrants are drawn with equal weight.
 */
export function QuadrantMap({
  xLeft,
  xRight,
  yTop,
  yBottom,
  x,
  y,
  quadrants,
  active,
}: {
  xLeft: string;
  xRight: string;
  yTop: string;
  yBottom: string;
  /** 0-100, left to right. */ x: number;
  /** 0-100, top to bottom. */ y: number;
  /** Clockwise from top-left: TL, TR, BR, BL. */
  quadrants: [string, string, string, string];
  /**
   * Shade the quadrant the respondent falls in, and set its label in ink.
   *
   * Only the occupied region is tinted. Giving all four a colour of their own
   * would invent a four-way categorical palette the instrument does not have,
   * and would read as four named types — which this map is explicitly not.
   */
  active?: 0 | 1 | 2 | 3;
}) {
  const W = 330;
  const H = 214;
  const m = { t: 16, r: 14, b: 26, l: 14 };
  const pw = W - m.l - m.r;
  const ph = H - m.t - m.b;
  // The marker has a radius, so a value of 0 or 100 would otherwise draw it
  // half outside the plot box. Keep its centre one radius inside the edges.
  const R_OUT = 11;
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const px = clamp(
    m.l + (pw * Math.max(0, Math.min(100, x))) / 100,
    m.l + R_OUT,
    m.l + pw - R_OUT
  );
  const py = clamp(
    m.t + (ph * Math.max(0, Math.min(100, y))) / 100,
    m.t + R_OUT,
    m.t + ph - R_OUT
  );
  const midX = m.l + pw / 2;
  const midY = m.t + ph / 2;

  const qPos = [
    { tx: m.l + 6, ty: m.t + 12, anchor: "start" as const },
    { tx: W - m.r - 6, ty: m.t + 12, anchor: "end" as const },
    { tx: W - m.r - 6, ty: m.t + ph - 6, anchor: "end" as const },
    { tx: m.l + 6, ty: m.t + ph - 6, anchor: "start" as const },
  ];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }}>
      <rect x={m.l} y={m.t} width={pw} height={ph} fill="#fbfcfe" stroke={LINE} rx={4} />

      {active !== undefined && (
        <rect
          x={active === 0 || active === 3 ? m.l : midX}
          y={active === 0 || active === 1 ? m.t : midY}
          width={pw / 2}
          height={ph / 2}
          fill="#1d4ed8"
          fillOpacity={0.07}
        />
      )}

      <line x1={midX} y1={m.t} x2={midX} y2={m.t + ph} stroke="#e2e8f0" strokeDasharray="3 3" />
      <line x1={m.l} y1={midY} x2={m.l + pw} y2={midY} stroke="#e2e8f0" strokeDasharray="3 3" />

      {quadrants.map((q, i) => (
        <text
          key={q + i}
          x={qPos[i].tx}
          y={qPos[i].ty}
          textAnchor={qPos[i].anchor}
          fontSize="8.4"
          fontFamily={SANS}
          fontWeight={i === active ? 700 : 400}
          fill={i === active ? INK : MUTED}
        >
          {q}
        </text>
      ))}

      {/* the respondent */}
      <circle cx={px} cy={py} r={11} fill="#1d4ed8" fillOpacity={0.12} />
      <circle cx={px} cy={py} r={5.5} fill="#0D2B52" stroke="#fff" strokeWidth={2} />

      {/* axis labels */}
      <text x={m.l} y={H - 12} fontSize="8.8" fontWeight="700" fontFamily={SANS} fill={BODY}>
        {xLeft}
      </text>
      <text x={W - m.r} y={H - 12} textAnchor="end" fontSize="8.8" fontWeight="700" fontFamily={SANS} fill={BODY}>
        {xRight}
      </text>
      <text x={midX} y={m.t - 5} textAnchor="middle" fontSize="8.4" fontFamily={MONO} fill={MUTED}>
        {yTop}
      </text>
      <text x={midX} y={H - 1.5} textAnchor="middle" fontSize="8.4" fontFamily={MONO} fill={MUTED}>
        {yBottom}
      </text>
    </svg>
  );
}

/* ═══════════════════════════════════════════════════════ 7. month tracker */

/** A four-week band, for the development plan. */
export function WeekRail({ weeks, labels }: { weeks: number; labels: string[] }) {
  const W = 700;
  const H = 34;
  const seg = W / weeks;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }}>
      <line x1={6} y1={11} x2={W - 6} y2={11} stroke={TRACK} strokeWidth={4} strokeLinecap="round" />
      {Array.from({ length: weeks }, (_, i) => {
        const x = seg * i + seg / 2;
        return (
          <g key={i}>
            <circle cx={x} cy={11} r={7} fill="#fff" stroke="#1d4ed8" strokeWidth={1.6} />
            <text x={x} y={14.5} textAnchor="middle" fontSize="8.4" fontWeight="700" fontFamily={MONO} fill="#1d4ed8">
              {i + 1}
            </text>
            <text x={x} y={29} textAnchor="middle" fontSize="8.8" fontFamily={SANS} fill={BODY}>
              {labels[i] ?? ""}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
