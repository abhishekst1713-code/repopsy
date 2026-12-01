"use client";

// Negotiation Style — the charts on the result dashboard.
//
// Drawn to the same conventions as the Managerial Response Exercise charts, so
// the two tools read as one suite: polygon grid rings rather than circles, the
// plot filled at low opacity over a one-hue blue scale, labels in the same
// desaturated ink.
//
// A client component, because hovering a chart should explain what that part
// of it is saying. Everything else on the dashboard stays a server component;
// these take plain data props and hold no state beyond what the pointer is on.
//
// Hand-drawn SVG rather than a charting library: four data points, fixed
// shapes, and a library would cost a bundle for geometry this simple.

import { useState } from "react";
import s from "./dashboard.module.css";
import { B } from "./palette";

const TOTAL = 12;

export interface StyleDatum {
  code: string;
  name: string;
  score: number;
  /** Whole percent of the twelve responses. */
  share: number;
  /** Band label for this score — Slight, Moderate, Strong, Very strong. */
  band: string;
  /** One line on what leaning this way means. Written by the caller. */
  meaning: string;
  isTop: boolean;
  /** Position in the ranked order, which decides the depth of blue. */
  rank: number;
}

/* ------------------------------------------------------------------ */
/* radar                                                               */
/* ------------------------------------------------------------------ */

/**
 * Four-axis profile. With four axes a grid "ring" is a square stood on its
 * corner, so the grid is drawn as polygons: a circular grid would imply
 * readings between the axes that this instrument does not produce.
 *
 * `points` arrives in the answer key's own column order so the shape means the
 * same thing on every respondent's dashboard.
 */
export function ProfileRadarPanel({
  points,
  shapeReading,
}: {
  points: StyleDatum[];
  /** One line describing the shape the plot makes. */
  shapeReading: string;
}) {
  const [active, setActive] = useState<number | null>(null);

  const frameW = 320;
  const frameH = 250;
  const cx = frameW / 2;
  const cy = frameH / 2;
  const r = frameH / 2 - 26;

  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / points.length;
  const at = (i: number, radius: number) => ({
    x: cx + radius * Math.cos(angle(i)),
    y: cy + radius * Math.sin(angle(i)),
  });

  const ring = (radius: number) =>
    points
      .map((_, i) => {
        const p = at(i, radius);
        return `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(" ") + " Z";

  const shape =
    points
      .map((d, i) => {
        const p = at(i, (Math.min(d.score, TOTAL) / TOTAL) * r);
        return `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(" ") + " Z";

  // A fan covering the quadrant around each axis, so the whole area near an
  // axis is a hit target rather than just the vertex dot.
  const wedge = (i: number) => {
    const R = frameH * 0.78;
    const a = angle(i);
    const step = Math.PI / points.length;
    return [
      [cx, cy],
      [cx + R * Math.cos(a - step), cy + R * Math.sin(a - step)],
      [cx + R * Math.cos(a), cy + R * Math.sin(a)],
      [cx + R * Math.cos(a + step), cy + R * Math.sin(a + step)],
    ]
      .map((p) => p.join(","))
      .join(" ");
  };

  const shown = active === null ? null : points[active];
  const rings = 4;

  return (
    <>
      <div className={s.centreBody}>
        <svg
          viewBox={`0 0 ${frameW} ${frameH}`}
          width="100%"
          height="100%"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={`Profile across four styles: ${points
            .map((p) => `${p.name} ${p.score} of ${TOTAL}`)
            .join(", ")}`}
          style={{ display: "block", width: "100%", maxWidth: 360, height: "auto" }}
          onMouseLeave={() => setActive(null)}
        >
          {Array.from({ length: rings }, (_, k) => (
            <path
              key={k}
              d={ring((r * (k + 1)) / rings)}
              fill={k === rings - 1 ? "rgba(17, 68, 160, 0.03)" : "none"}
              stroke={B.grid}
              strokeWidth={k === rings - 1 ? 1 : 0.7}
            />
          ))}

          {points.map((d, i) => {
            const p = at(i, r);
            return (
              <line
                key={d.code}
                x1={cx}
                y1={cy}
                x2={p.x}
                y2={p.y}
                stroke={active === i ? B.b40 : B.grid}
                strokeWidth={active === i ? 1.4 : 0.7}
              />
            );
          })}

          {/* ring values on the diagonal, clear of every spoke */}
          {Array.from({ length: rings }, (_, k) => {
            const value = ((k + 1) * TOTAL) / rings;
            const d = ((r * (k + 1)) / rings) / Math.SQRT2;
            return (
              <text
                key={`tick-${k}`}
                x={cx + d - 1}
                y={cy - d - 1}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="7.5"
                fill={B.ink3}
              >
                {value}
              </text>
            );
          })}

          <path
            d={shape}
            fill={B.b50}
            fillOpacity={0.17}
            stroke={B.b50}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />

          {points.map((d, i) => {
            const p = at(i, (Math.min(d.score, TOTAL) / TOTAL) * r);
            const on = d.isTop || active === i;
            return on ? (
              <g key={`${d.code}-dot`}>
                <circle cx={p.x} cy={p.y} r={4.6} fill={B.b00} />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={3.4}
                  fill={B.b50}
                  stroke={B.b00}
                  strokeWidth={1.2}
                />
              </g>
            ) : (
              <circle key={`${d.code}-dot`} cx={p.x} cy={p.y} r={2.4} fill={B.b50} />
            );
          })}

          {points.map((d, i) => {
            const p = at(i, r + 15);
            const cos = Math.cos(angle(i));
            const anchor = cos > 0.3 ? "start" : cos < -0.3 ? "end" : "middle";
            const on = d.isTop || active === i;
            return (
              <text
                key={`${d.code}-label`}
                x={p.x}
                y={p.y + 3}
                fontSize="8.8"
                fontWeight={on ? 700 : 500}
                fill={on ? B.b50 : B.ink3}
                textAnchor={anchor}
              >
                {d.code} {d.score}
              </text>
            );
          })}

          {/* hit areas last, so they sit above everything they explain */}
          {points.map((d, i) => (
            <polygon
              key={`hit-${d.code}`}
              points={wedge(i)}
              fill="transparent"
              style={{ cursor: "pointer" }}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              tabIndex={0}
              role="button"
              aria-label={`${d.name}: ${d.score} of ${TOTAL}, ${d.band} preference`}
            />
          ))}
        </svg>
      </div>

      <div className={s.readout} aria-live="polite">
        {shown ? (
          <>
            <span className={s.readoutHead}>
              {shown.name} · {shown.score}/{TOTAL} · {shown.band}
            </span>
            {shown.meaning}
          </>
        ) : (
          <>
            <span className={s.readoutHead}>Your shape</span>
            {shapeReading}
          </>
        )}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* positioning grid                                                    */
/* ------------------------------------------------------------------ */

export interface Quadrant {
  key: string;
  title: string;
  styles: string[];
  /** Share of the twelve responses that fell to this quadrant, 0-100. */
  weight: number;
}

/**
 * The dual-concern grid: concern for the outcome against concern for the
 * relationship, which is the standard frame these four styles sit in. The
 * marker is the respondent's balance of the two; each quadrant is shaded by
 * how much of their answering fell there.
 */
export function PositioningGrid({
  quadrants,
  x,
  y,
  size = 190,
}: {
  /** Clockwise from top-left: relationship-led, integrated, avoidant, outcome-led. */
  quadrants: Quadrant[];
  /** Concern for the outcome, 0-100. */
  x: number;
  /** Concern for the relationship, 0-100. */
  y: number;
  size?: number;
}) {
  const w = size;
  const h = size * 0.82;
  const half = { w: w / 2, h: h / 2 };
  const maxWeight = Math.max(1, ...quadrants.map((q) => q.weight));

  // top-left, top-right, bottom-left, bottom-right
  const at = [
    { x: 0, y: 0 },
    { x: half.w, y: 0 },
    { x: 0, y: half.h },
    { x: half.w, y: half.h },
  ];

  const px = (x / 100) * w;
  const py = h - (y / 100) * h;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`Concern for the outcome ${x}%, concern for the relationship ${y}%`}
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      {quadrants.map((q, i) => (
        <g key={q.key}>
          <rect
            x={at[i].x}
            y={at[i].y}
            width={half.w}
            height={half.h}
            fill={B.b50}
            fillOpacity={0.05 + 0.22 * (q.weight / maxWeight)}
            stroke={B.b20}
            strokeWidth={0.8}
          />
          <text
            x={at[i].x + 7}
            y={at[i].y + 13}
            fontSize="8.4"
            fontWeight={700}
            fill={B.b60}
          >
            {q.title}
          </text>
          {q.styles.map((name, k) => (
            <text
              key={name}
              x={at[i].x + 7}
              y={at[i].y + 24 + k * 9}
              fontSize="7.4"
              fill={B.ink3}
            >
              {name}
            </text>
          ))}
        </g>
      ))}

      <line x1={0} y1={py} x2={px} y2={py} stroke={B.b50} strokeWidth={0.9} strokeDasharray="3 3" />
      <line x1={px} y1={h} x2={px} y2={py} stroke={B.b50} strokeWidth={0.9} strokeDasharray="3 3" />
      <circle cx={px} cy={py} r={5.2} fill={B.b00} stroke={B.b50} strokeWidth={2} />
    </svg>
  );
}
