// 30-day development roadmap — four weekly milestones built from the
// participant's own development priorities, with observable indicators.

import React from "react";
import type { RoadmapWeek } from "@/lib/decision/analysis";

const ACCENTS = ["#1a56db", "#1a6fc4", "#0f766e", "#0d2b52"];

export function RoadmapTimeline({
  weeks,
  width = 682,
}: {
  weeks: RoadmapWeek[];
  width?: number;
}) {
  const height = 46;
  const pad = 18;
  const span = width - pad * 2;
  const step = weeks.length > 1 ? span / (weeks.length - 1) : 0;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Thirty-day development timeline"
      style={{ display: "block" }}
    >
      <line
        x1={pad}
        y1={20}
        x2={width - pad}
        y2={20}
        stroke="#cbd5e1"
        strokeWidth={2}
        strokeLinecap="round"
      />
      {weeks.map((w, i) => {
        const x = pad + i * step;
        const accent = ACCENTS[i % ACCENTS.length];
        // Captions on the end markers are anchored inwards so that they cannot
        // be clipped by the edge of the SVG box.
        const anchor =
          i === 0 ? "start" : i === weeks.length - 1 ? "end" : "middle";
        const textX = i === 0 ? x - 7 : i === weeks.length - 1 ? x + 7 : x;
        return (
          <g key={w.week}>
            <circle cx={x} cy={20} r={7} fill="#ffffff" stroke={accent} strokeWidth={2.4} />
            <circle cx={x} cy={20} r={2.6} fill={accent} />
            <text
              x={textX}
              y={9}
              fontSize={8}
              fontWeight={700}
              fill={accent}
              textAnchor={anchor}
              letterSpacing="0.1em"
              fontFamily="'IBM Plex Mono', monospace"
            >
              {w.week.toUpperCase()}
            </text>
            <text
              x={textX}
              y={40}
              fontSize={8}
              fill="#64748b"
              textAnchor={anchor}
              fontFamily="'IBM Plex Mono', monospace"
            >
              {`DAY ${i * 7 + 1}–${(i + 1) * 7}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function RoadmapCards({
  weeks,
  columns = 2,
}: {
  weeks: RoadmapWeek[];
  columns?: number;
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${columns}, 1fr)`,
        gap: "10px",
      }}
    >
      {weeks.map((w, i) => {
        const accent = ACCENTS[i % ACCENTS.length];
        return (
          <div
            key={w.week}
            style={{
              border: "1px solid #e2e8f0",
              borderTop: `2.5px solid ${accent}`,
              borderRadius: "6px",
              padding: "9px 11px 10px",
              background: "#ffffff",
            }}
          >
            <div
              style={{
                fontSize: "8.5px",
                fontWeight: 700,
                letterSpacing: "0.12em",
                color: accent,
                fontFamily: "'IBM Plex Mono', monospace",
                marginBottom: "2px",
              }}
            >
              {w.week.toUpperCase()}
            </div>
            <div
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "#061228",
                lineHeight: 1.3,
                marginBottom: "6px",
              }}
            >
              {w.focus}
            </div>
            <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
              {w.actions.map((a, ai) => (
                <li
                  key={ai}
                  style={{
                    fontSize: "9.3px",
                    lineHeight: 1.45,
                    color: "#334155",
                    display: "flex",
                    gap: "6px",
                    marginBottom: "3px",
                  }}
                >
                  <span style={{ color: accent, fontWeight: 700 }}>▸</span>
                  <span>{a}</span>
                </li>
              ))}
            </ul>
            <div
              style={{
                marginTop: "7px",
                paddingTop: "6px",
                borderTop: "1px dashed #e2e8f0",
              }}
            >
              <div
                style={{
                  fontSize: "8px",
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: "#64748b",
                  marginBottom: "3px",
                }}
              >
                Observable by the end of the week
              </div>
              {w.indicators.map((ind, ii) => (
                <div
                  key={ii}
                  style={{
                    fontSize: "9px",
                    lineHeight: 1.4,
                    color: "#475569",
                    display: "flex",
                    gap: "5px",
                  }}
                >
                  <span style={{ color: "#0f766e", fontWeight: 700 }}>✓</span>
                  <span>{ind}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
