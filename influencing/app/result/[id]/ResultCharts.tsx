// Charts for the result dashboard only. Deliberately local to this route:
// the report's ProfileChart is shared with /report and must not change, and
// these need a different treatment (no per-bar scale numbers, a tighter box,
// and a single-blue palette driven by the CSS module next to this file).
//
// Server components -- pure SVG, no interactivity, no client bundle.
import React from "react";
import s from "./page.module.css";

export interface TacticDatum {
  key: string;
  label: string;
  short: string;
  score: number;
  max: number;
}

/** Depth of blue carries the ranking: darkest = dominant, palest = least used.
 *  The two columns use different halves of the one scale so that, side by side,
 *  they read as two distinct series rather than one repeated chart. */
const RAMP_DEEP = ["#0a2454", "#0f3585", "#1446b0", "#1a56db", "#3a72e4", "#5e92f0", "#8fb4f7"];
const RAMP_LIGHT = ["#4a82ee", "#6a9af2", "#7aa5f5", "#93b8f8", "#a9c6fa", "#c2d8fc", "#dce9fe"];

function rampFor(rows: TacticDatum[], tone: Tone): Map<string, string> {
  const RAMP = tone === "deep" ? RAMP_DEEP : RAMP_LIGHT;
  const order = rows
    .map((r) => ({ key: r.key, pct: r.score / r.max }))
    .sort((a, b) => b.pct - a.pct);
  const out = new Map<string, string>();
  order.forEach((r, i) => out.set(r.key, RAMP[Math.min(i, RAMP.length - 1)]));
  return out;
}

export type Tone = "deep" | "light";

interface ColumnsProps {
  rows: TacticDatum[];
  dominant: string;
  tone: Tone;
  width?: number;
  height?: number;
}

/**
 * One column per tactic, plotted as percentage of that tactic's own maximum --
 * the tactics carry 2 to 7 statements each, so raw totals are not comparable
 * and plotting them directly would misrepresent the profile.
 */
export function TacticColumns({ rows, dominant, tone, width = 440, height = 352 }: ColumnsProps) {
  const padT = 22;
  const padB = 40;
  const padL = 10;
  const padR = 10;
  const plotH = height - padT - padB;
  const plotW = width - padL - padR;
  const colW = plotW / rows.length;
  const barW = Math.min(30, colW - 12);
  const baseY = padT + plotH;
  const ramp = rampFor(rows, tone);
  const deep = tone === "deep";
  const topFill = deep ? "#0a2454" : "#4a82ee";
  const track = deep ? "#eef4ff" : "#f4f8ff";
  const gridLine = deep ? "#dce7fd" : "#e8f0fe";
  const axis = deep ? "#7aa5f5" : "#a9c6fa";

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} role="img" style={{ display: "block" }}>
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <line
          key={f}
          x1={padL}
          x2={width - padR}
          y1={baseY - f * plotH}
          y2={baseY - f * plotH}
          stroke={gridLine}
          strokeWidth={1}
        />
      ))}

      {rows.map((r, i) => {
        const pct = r.max > 0 ? r.score / r.max : 0;
        const h = Math.max(3, pct * plotH);
        const cx = padL + i * colW + colW / 2;
        const isTop = r.key === dominant;
        return (
          <g key={r.key}>
            <rect x={cx - barW / 2} y={padT} width={barW} height={plotH} rx={4} fill={track} />
            <rect
              x={cx - barW / 2}
              y={baseY - h}
              width={barW}
              height={h}
              rx={4}
              fill={isTop ? topFill : ramp.get(r.key)}
            />
            <text
              x={cx}
              y={baseY - h - 6}
              textAnchor="middle"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="13.5"
              fontWeight="700"
              fill={isTop ? topFill : deep ? "#1446b0" : "#4a82ee"}
            >
              {r.score}
            </text>
            <text
              x={cx}
              y={baseY + 15}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight={isTop ? 700 : 500}
              fill={isTop ? topFill : "#46608f"}
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              {r.short}
            </text>
            <text
              x={cx}
              y={baseY + 27}
              textAnchor="middle"
              fontSize="9.5"
              fill="#8ea8d4"
              fontFamily="IBM Plex Mono, monospace"
            >
              /{r.max}
            </text>
          </g>
        );
      })}

      <line x1={padL} x2={width - padR} y1={baseY} y2={baseY} stroke={axis} strokeWidth={1.2} />
    </svg>
  );
}

interface RadarProps {
  rows: { label: string; short: string; pctI: number; pctII: number }[];
  size?: number;
}

/**
 * The two response patterns overlaid on one set of axes. This is the picture
 * the instrument exists to produce: whether the shape changes when a colleague
 * pushes back. Axes are percentage of each tactic's own maximum, for the same
 * reason the columns are.
 */
export function TacticRadar({ rows, size = 300 }: RadarProps) {
  const cx = size / 2;
  const cy = size / 2 + 4;
  const r = size / 2 - 46;
  const n = rows.length;

  const point = (i: number, frac: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [cx + Math.cos(a) * r * frac, cy + Math.sin(a) * r * frac] as const;
  };
  const poly = (key: "pctI" | "pctII") =>
    rows.map((row, i) => point(i, Math.max(0.04, row[key])).join(",")).join(" ");

  return (
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" height={size} role="img" style={{ display: "block" }}>
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon
          key={f}
          points={rows.map((_, i) => point(i, f).join(",")).join(" ")}
          fill="none"
          stroke="#e8f0fe"
          strokeWidth={1}
        />
      ))}
      {rows.map((_, i) => {
        const [x, y] = point(i, 1);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#e8f0fe" strokeWidth={1} />;
      })}

      <polygon points={poly("pctII")} fill="rgba(122,165,245,0.30)" stroke="#7aa5f5" strokeWidth={2} />
      <polygon points={poly("pctI")} fill="rgba(15,53,133,0.22)" stroke="#0f3585" strokeWidth={2.2} />

      {rows.map((row, i) => {
        const [x, y] = point(i, Math.max(0.04, row.pctI));
        return <circle key={`a${i}`} cx={x} cy={y} r={3} fill="#0f3585" />;
      })}
      {rows.map((row, i) => {
        const [x, y] = point(i, Math.max(0.04, row.pctII));
        return <circle key={`b${i}`} cx={x} cy={y} r={2.6} fill="#7aa5f5" />;
      })}

      {rows.map((row, i) => {
        const [x, y] = point(i, 1.2);
        const anchor = Math.abs(x - cx) < 10 ? "middle" : x > cx ? "start" : "end";
        return (
          <text
            key={`l${i}`}
            x={x}
            y={y + 3}
            textAnchor={anchor}
            fontSize="10.5"
            fontWeight="600"
            fill="#46608f"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            {row.short}
          </text>
        );
      })}
    </svg>
  );
}

export function RadarLegend() {
  return (
    <div className={s.legend}>
      <span>
        <i className={s.swatchSolid} /> First attempt
      </span>
      <span>
        <i className={s.swatchLight} /> Under resistance
      </span>
      <span className={s.legendNote}>% of each tactic&apos;s own maximum</span>
    </div>
  );
}
