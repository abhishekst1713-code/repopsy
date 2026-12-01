import React from "react";

export interface TacticBarRow {
  label: string;
  /** Mean rating per statement, 1-5. */
  meanI: number;
  meanII: number;
  rawI: number;
  rawII: number;
  itemCount: number;
  maxRaw: number;
}

interface Props {
  rows: TacticBarRow[];
  width?: number;
  height?: number;
}

/**
 * Grouped bars comparing all seven tactics across both columns.
 *
 * The bars plot the mean rating per statement, not the raw total, because the
 * tactics carry 2 to 7 statements each and their totals are therefore on
 * different scales. The axis runs 1 to 5 -- the full range of the answer
 * scale, with 1 as the floor rather than 0, since 1 ("Never") is the lowest
 * rating that can be given. Raw totals are printed under each pair so nothing
 * is hidden by the normalisation.
 */
export function TacticBarChart({ rows, width = 690, height = 240 }: Props) {
  const padL = 30;
  const padR = 8;
  const padT = 14;
  const axisH = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - axisH;
  const baseY = padT + plotH;

  const groupW = plotW / rows.length;
  const barW = Math.min(17, (groupW - 14) / 2);
  const gap = 3;

  // 1 is the scale floor: a rating of 1 means "Never", so a bar of zero height
  // correctly represents the least possible use of a tactic.
  const yFor = (v: number) => baseY - ((Math.max(1, Math.min(5, v)) - 1) / 4) * plotH;

  const gridValues = [1, 2, 3, 4, 5];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={height}
      style={{ display: "block" }}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
    >
      <rect x={0} y={0} width={width} height={height} fill="#ffffff" />

      {gridValues.map((v) => (
        <g key={v}>
          <line
            x1={padL}
            x2={width - padR}
            y1={yFor(v)}
            y2={yFor(v)}
            stroke={v === 3 ? "#cbd5e1" : "#eef2f7"}
            strokeWidth={1}
            strokeDasharray={v === 3 ? "3 3" : undefined}
          />
          <text
            x={padL - 6}
            y={yFor(v) + 3}
            textAnchor="end"
            fontSize="8.5"
            fill="#94a3b8"
            fontFamily="IBM Plex Mono, monospace"
          >
            {v}
          </text>
        </g>
      ))}

      {rows.map((r, i) => {
        const cx = padL + i * groupW + groupW / 2;
        const xI = cx - barW - gap / 2;
        const xII = cx + gap / 2;
        const hI = baseY - yFor(r.meanI);
        const hII = baseY - yFor(r.meanII);
        const words = r.label.split(" ");

        return (
          <g key={r.label}>
            {i > 0 && (
              <line x1={padL + i * groupW} x2={padL + i * groupW} y1={padT} y2={baseY} stroke="#f1f5f9" strokeWidth={1} />
            )}

            <rect x={xI} y={yFor(r.meanI)} width={barW} height={Math.max(hI, 0.8)} fill="#1a56db" rx={1.5} />
            <rect x={xII} y={yFor(r.meanII)} width={barW} height={Math.max(hII, 0.8)} fill="#93c5fd" rx={1.5} />

            <text
              x={xI + barW / 2}
              y={yFor(r.meanI) - 3.5}
              textAnchor="middle"
              fontSize="7.8"
              fontWeight="600"
              fill="#1e40af"
              fontFamily="IBM Plex Mono, monospace"
            >
              {r.meanI.toFixed(2)}
            </text>
            <text
              x={xII + barW / 2}
              y={yFor(r.meanII) - 3.5}
              textAnchor="middle"
              fontSize="7.8"
              fontWeight="600"
              fill="#64748b"
              fontFamily="IBM Plex Mono, monospace"
            >
              {r.meanII.toFixed(2)}
            </text>

            <text
              x={cx}
              y={baseY + 12}
              textAnchor="middle"
              fontSize="8.6"
              fontWeight="600"
              fill="#1e293b"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              {words.length > 1 ? (
                <>
                  <tspan x={cx} dy={0}>{words[0]}</tspan>
                  <tspan x={cx} dy={9}>{words.slice(1).join(" ")}</tspan>
                </>
              ) : (
                r.label
              )}
            </text>
          </g>
        );
      })}

      <line x1={padL} x2={width - padR} y1={baseY} y2={baseY} stroke="#94a3b8" strokeWidth={1} />
    </svg>
  );
}

interface ShiftProps {
  rows: { label: string; meanI: number; meanII: number; delta: number }[];
  width?: number;
  height?: number;
}

/**
 * Slope lines from the Column I mean to the Column II mean for every tactic:
 * one row each, so the direction and size of every change is readable at once.
 * Shares the 1-5 axis with the bar chart above so the two can be compared.
 */
export function TacticShiftChart({ rows, width = 690, height = 200 }: ShiftProps) {
  const padL = 96;
  const padR = 54;
  const padT = 16;
  const padB = 16;
  const plotW = width - padL - padR;
  const rowH = (height - padT - padB) / rows.length;

  const xFor = (v: number) => padL + ((Math.max(1, Math.min(5, v)) - 1) / 4) * plotW;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={height}
      style={{ display: "block" }}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
    >
      <rect x={0} y={0} width={width} height={height} fill="#ffffff" />

      {[1, 2, 3, 4, 5].map((v) => (
        <g key={v}>
          <line x1={xFor(v)} x2={xFor(v)} y1={padT - 8} y2={height - padB + 2} stroke="#eef2f7" strokeWidth={1} />
          <text x={xFor(v)} y={padT - 11} textAnchor="middle" fontSize="8" fill="#94a3b8" fontFamily="IBM Plex Mono, monospace">
            {v}
          </text>
        </g>
      ))}

      {rows.map((r, i) => {
        const y = padT + i * rowH + rowH / 2;
        const x1 = xFor(r.meanI);
        const x2 = xFor(r.meanII);
        const material = Math.abs(r.delta) >= 0.2;
        const colour = !material ? "#cbd5e1" : r.delta > 0 ? "#1a56db" : "#0f766e";

        return (
          <g key={r.label}>
            <text x={padL - 10} y={y + 3} textAnchor="end" fontSize="8.8" fontWeight="600" fill="#1e293b" fontFamily="system-ui, -apple-system, sans-serif">
              {r.label}
            </text>
            <line x1={padL} x2={padL + plotW} y1={y} y2={y} stroke="#f8fafc" strokeWidth={9} />
            {material && (
              <line x1={x1} x2={x2} y1={y} y2={y} stroke={colour} strokeWidth={2.4} strokeLinecap="round" />
            )}
            <circle cx={x1} cy={y} r={3.6} fill="#ffffff" stroke="#64748b" strokeWidth={1.6} />
            <circle cx={x2} cy={y} r={4.2} fill={colour} />
            <text
              x={width - padR + 8}
              y={y + 3}
              textAnchor="start"
              fontSize="8.4"
              fontWeight="600"
              fill={material ? colour : "#94a3b8"}
              fontFamily="IBM Plex Mono, monospace"
            >
              {r.delta > 0 ? `+${r.delta.toFixed(2)}` : r.delta.toFixed(2)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
