import React from "react";

export interface DumbbellRow {
  label: string;
  /** Mean rating per statement, 1-5. */
  meanI: number;
  meanII: number;
  delta: number;
  /** Statements behind this tactic. Thin tactics are marked on the chart. */
  itemCount: number;
}

interface Props {
  rows: DumbbellRow[];
  width?: number;
  height?: number;
  /** Movement at or above this size is labelled. Below it, the pair is drawn
   *  but left unlabelled -- the instrument cannot resolve it meaningfully. */
  materialAt?: number;
}

const COL_I = "#1a56db";
const COL_II = "#93c5fd";

/**
 * Per-tactic dumbbell: first approach to under-resistance, one row per tactic.
 *
 * This is the report's primary profile chart, and it carries three readings at
 * once. Where the dots sit left to right is elevation -- how much influencing
 * behaviour is reported overall. How far the column spreads top to bottom is
 * scatter -- how selective the repertoire is. The length and direction of each
 * bar is the movement under resistance.
 *
 * Rows are sorted by first-approach mean so the profile's shape reads down the
 * page. The axis runs 1 to 5 rather than 0 to 5 because 1 ("Never") is the
 * lowest rating available, so 1 is the true floor.
 */
export function ProfileDumbbell({ rows, width = 690, height = 268, materialAt = 0.2 }: Props) {
  const padL = 132;
  const padR = 52;
  const padT = 30;
  const axisH = 26;
  const plotW = width - padL - padR;
  const rowH = (height - padT - axisH) / rows.length;

  const xFor = (v: number) => padL + ((Math.max(1, Math.min(5, v)) - 1) / 4) * plotW;
  const gridValues = [1, 2, 3, 4, 5];
  const baseY = padT + rowH * rows.length;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={height}
      style={{ display: "block" }}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
    >
      <title>Mean rating per tactic, first approach against under resistance</title>
      <rect x={0} y={0} width={width} height={height} fill="#ffffff" />

      {/* Legend. Two series always carry a legend; identity is never colour alone,
          so the swatches sit beside their names. */}
      <g>
        <circle cx={padL + 4} cy={12} r={4.5} fill={COL_I} />
        <text x={padL + 14} y={15.5} fontSize={9.5} fill="#475569">
          First approach
        </text>
        <circle cx={padL + 108} cy={12} r={4.5} fill={COL_II} stroke="#ffffff" strokeWidth={1.5} />
        <text x={padL + 118} y={15.5} fontSize={9.5} fill="#475569">
          When resisted
        </text>
      </g>

      {/* Recessive grid. */}
      {gridValues.map((v) => (
        <g key={v}>
          <line
            x1={xFor(v)}
            y1={padT - 4}
            x2={xFor(v)}
            y2={baseY}
            stroke={v === 3 ? "#cbd5e1" : "#eef2f7"}
            strokeWidth={1}
            strokeDasharray={v === 3 ? "2 2" : undefined}
          />
          <text x={xFor(v)} y={baseY + 15} fontSize={9} fill="#94a3b8" textAnchor="middle">
            {v}
          </text>
        </g>
      ))}

      {rows.map((r, i) => {
        const cy = padT + rowH * i + rowH / 2;
        const xI = xFor(r.meanI);
        const xII = xFor(r.meanII);
        const material = Math.abs(r.delta) >= materialAt;
        const overlapping = Math.abs(xII - xI) < 11;
        return (
          <g key={r.label}>
            {/* Thin tactics carry a marker rather than a second line of label:
                at this row height a stacked sub-label collides with the row
                beneath it. The footnote below the axis explains the mark. */}
            <text x={padL - 10} y={cy + 3.5} fontSize={10} fill="#1e293b" textAnchor="end">
              {r.label}
              {r.itemCount <= 3 ? " *" : ""}
            </text>

            <line
              x1={Math.min(xI, xII)}
              y1={cy}
              x2={Math.max(xI, xII)}
              y2={cy}
              stroke={material ? "#cbd5e1" : "#e8edf5"}
              strokeWidth={2}
              strokeLinecap="round"
            />
            {/* Column II sits under column I where they overlap, with a surface
                ring so the two stay distinguishable when nearly coincident. */}
            <circle
              cx={xII}
              cy={cy}
              r={4.5}
              fill={COL_II}
              stroke="#ffffff"
              strokeWidth={overlapping ? 2 : 1.25}
            />
            <circle cx={xI} cy={cy} r={4.5} fill={COL_I} stroke="#ffffff" strokeWidth={1.25} />

            {material && (
              <text
                x={width - padR + 8}
                y={cy + 3.5}
                fontSize={9}
                fill={r.delta > 0 ? "#1144a0" : "#0f766e"}
                textAnchor="start"
              >
                {r.delta > 0 ? "+" : ""}
                {r.delta.toFixed(2)}
              </text>
            )}
          </g>
        );
      })}

      <line x1={padL} y1={baseY} x2={width - padR} y2={baseY} stroke="#cbd5e1" strokeWidth={1} />
      <text x={padL} y={height - 2} fontSize={8} fill="#94a3b8">
        Mean rating per statement · 1 Never to 5 Almost always · dotted line marks 3.0
        {rows.some((r) => r.itemCount <= 3) ? " · * rests on 3 statements or fewer" : ""}
      </text>
    </svg>
  );
}
