"use client";

// Leadership style radar.
//
// This is not a second copy of the bar chart: the four axes are placed on the
// diagonals of the exercise's own quadrant (Style 3 top-left, Style 2
// top-right, Style 4 bottom-left, Style 1 bottom-right), so the polygon's
// shape reads directly as direction (right) against support (up). The bar
// chart answers "how much of each"; this answers "what shape", which is the
// question that matters for adaptability.
//
// The dashed ring is the participant's own four-style average, so a polygon
// close to the ring is an even repertoire and a spike is a concentrated one.
// Rings are labelled on the 6–42 scale the instrument produces, with 6 at the
// centre because that is the lowest score the scale allows.
import React, { useState } from "react";
import type { StylePoint } from "@/lib/style/dashboard";
import { CHART } from "@/components/report/style/chartTokens";
import styles from "@/app/result/[id]/dashboard.module.css";

interface Props {
  points: StylePoint[];
  note: string;
}

const VB = 300;
const MIN = 6;
const MAX = 42;
const RINGS = [15, 24, 33, 42];

// Angles in radians, matching QUADRANT_LAYOUT: S3 | S2 on top, S4 | S1 below.
const ANGLE: Record<string, number> = {
  S2: -Math.PI / 4,
  S3: (-3 * Math.PI) / 4,
  S4: (3 * Math.PI) / 4,
  S1: Math.PI / 4,
};

export function StyleRadarCard({ points, note }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const cx = VB / 2;
  const cy = VB / 2 - 4;
  const R = 104;

  const radius = (score: number) => ((Math.max(MIN, score) - MIN) / (MAX - MIN)) * R;
  const pt = (code: string, score: number) => {
    const a = ANGLE[code];
    const r = radius(score);
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  };

  const ordered = ["S3", "S2", "S1", "S4"]
    .map((code) => points.find((p) => p.code === code))
    .filter((p): p is StylePoint => Boolean(p));

  const polygon = ordered.map((p) => pt(p.code, p.score));
  const path = `${polygon.map((q, i) => `${i === 0 ? "M" : "L"} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(" ")} Z`;
  const avg = points.reduce((s, p) => s + p.score, 0) / points.length;

  return (
    <div className={styles.card}>
      <div className={styles.cardHead}>
        <div>
          <div className={styles.cardEyebrow}>Shape of the profile</div>
          <h2 className={styles.cardTitle}>Direction × support</h2>
        </div>
        <span className={styles.cardMeta}>more at the edge</span>
      </div>

      <div className={`${styles.chartWrap} ${styles.radarCap} ${styles.centreBody}`}>
        <svg
          className={styles.chartSvg}
          viewBox={`0 0 ${VB} ${VB}`}
          role="img"
          aria-label="Radar chart of the four leadership style scores placed by how much direction and support each involves"
        >
          {/* quadrant boundaries: right of the vertical line is more direction,
              above the horizontal line is more support */}
          <line x1={cx} y1={cy - R - 18} x2={cx} y2={cy + R + 18} stroke={CHART.grid} strokeWidth={1} />
          <line x1={cx - R - 18} y1={cy} x2={cx + R + 18} y2={cy} stroke={CHART.grid} strokeWidth={1} />

          {RINGS.map((ring) => {
            const rr = radius(ring);
            const ringPts = ordered.map((p) => {
              const a = ANGLE[p.code];
              return `${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`;
            });
            return (
              <polygon
                key={ring}
                points={ringPts.join(" ")}
                fill="none"
                stroke={ring === MAX ? CHART.axis : CHART.grid}
                strokeWidth={1}
              />
            );
          })}

          {/* own-average reference ring */}
          <polygon
            points={ordered
              .map((p) => {
                const a = ANGLE[p.code];
                const rr = radius(avg);
                return `${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`;
              })
              .join(" ")}
            fill="none"
            stroke={CHART.accentDeep}
            strokeWidth={1.2}
            strokeDasharray="4 3"
          />

          {/* spokes */}
          {ordered.map((p) => {
            const outer = pt(p.code, MAX);
            return (
              <line
                key={`s${p.code}`}
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke={CHART.grid}
                strokeWidth={1}
              />
            );
          })}

          {/* data polygon */}
          <path d={path} fill="rgba(26,111,196,0.16)" stroke={CHART.accent} strokeWidth={2} strokeLinejoin="round" />

          {/* vertices */}
          {ordered.map((p) => {
            const q = pt(p.code, p.score);
            const idx = points.findIndex((o) => o.code === p.code);
            const isActive = active === idx;
            return (
              <g
                key={`v${p.code}`}
                tabIndex={0}
                role="button"
                aria-label={`${p.displayName} ${p.name}, ${p.score} out of 42`}
                onMouseEnter={() => setActive(idx)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(idx)}
                onBlur={() => setActive(null)}
                style={{ cursor: "pointer", outline: "none" }}
              >
                <circle cx={q.x} cy={q.y} r={11} fill="transparent" />
                <circle cx={q.x} cy={q.y} r={isActive ? 7 : 5.5} fill={CHART.surface} />
                <circle
                  cx={q.x}
                  cy={q.y}
                  r={isActive ? 5.5 : 4}
                  fill={p.isTop ? CHART.accent : CHART.accentDeep}
                />
              </g>
            );
          })}

          {/* axis labels */}
          {ordered.map((p) => {
            const a = ANGLE[p.code];
            const lx = cx + (R + 22) * Math.cos(a);
            const ly = cy + (R + 22) * Math.sin(a);
            const anchor = Math.cos(a) > 0 ? "end" : "start";
            return (
              <g key={`l${p.code}`}>
                <text
                  x={lx}
                  y={ly - 2}
                  textAnchor={anchor}
                  fontSize={12}
                  fontFamily={CHART.sans}
                  fontWeight={p.isTop ? 700 : 600}
                  fill={p.isTop ? CHART.inkStrong : CHART.inkMid}
                >
                  {p.name}
                </text>
                <text
                  x={lx}
                  y={ly + 10}
                  textAnchor={anchor}
                  fontSize={10.5}
                  fontFamily={CHART.mono}
                  fill={CHART.inkFaint}
                >
                  {p.code} · {p.score}
                </text>
              </g>
            );
          })}

          {/* scale hints */}
          <text x={cx + 4} y={cy - 3} fontSize={9.5} fontFamily={CHART.mono} fill={CHART.inkFaint}>
            6
          </text>
          <text
            x={cx}
            y={VB - 3}
            textAnchor="middle"
            fontSize={10}
            fontFamily={CHART.sans}
            fontWeight={600}
            fill={CHART.inkSoft}
          >
            ← less direction · more direction →
          </text>
        </svg>

        {active !== null && (
          <div
            className={styles.tooltip}
            style={{
              left: `${(pt(points[active].code, points[active].score).x / VB) * 100}%`,
              top: `${((pt(points[active].code, points[active].score).y - 12) / VB) * 100}%`,
            }}
          >
            <div className={styles.tooltipTitle}>
              {points[active].displayName} · {points[active].name}
            </div>
            <div className={styles.tooltipVal}>
              {points[active].score > avg ? "Above" : points[active].score < avg ? "Below" : "Level with"} your
              overall level
            </div>
            <div className={styles.tooltipBody}>
              {points[active].direction === "high" ? "High direction" : "Low direction"},{" "}
              {points[active].support === "high" ? "high support" : "low support"}
            </div>
            <span className={styles.tooltipArrow} />
          </div>
        )}
      </div>

      <div className={styles.legendRow}>
        <span className={styles.legendItem}>
          <span
            className={styles.legendSwatch}
            style={{ background: "rgba(26,111,196,0.3)", borderColor: "#1A6FC4" }}
          />
          your profile
        </span>
        <span className={styles.legendItem}>
          <span
            className={styles.legendSwatch}
            style={{ background: "transparent", borderStyle: "dashed", borderColor: "#0D2B52" }}
          />
          your overall level
        </span>
      </div>

      <p className={styles.cardFoot}>{note}</p>
    </div>
  );
}
