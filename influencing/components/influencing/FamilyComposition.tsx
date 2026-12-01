import React from "react";

export interface FamilyRow {
  label: string;
  /** Share of total rating mass, 0-1. */
  shareI: number;
  shareII: number;
  baselineShare: number;
  meanI: number;
  tacticLabels: string[];
}

interface Props {
  rows: FamilyRow[];
  width?: number;
  height?: number;
}

/**
 * Validated against the dataviz six checks on a white surface: worst adjacent
 * CVD separation is deltaE 26.5 (deutan), well clear of the 8 target.
 */
const FAMILY_FILL = ["#0d9e6e", "#1a56db", "#b45309"];

/**
 * Part-to-whole: how the influence repertoire divides between soft, rational
 * and hard tactics, in both situations.
 *
 * The bars show each family's share of total rating mass rather than its mean,
 * because the question here is composition -- which of the three mechanisms
 * carries the influencing -- not level. Level is on the dumbbell chart. Two
 * stacked bars rather than one, so the change under resistance is visible as a
 * change in the mix.
 */
export function FamilyComposition({ rows, width = 690, height = 150 }: Props) {
  const padL = 96;
  const padR = 14;
  const plotW = width - padL - padR;
  const barH = 30;
  const rowGap = 20;
  const topY = 34;

  const bars: { label: string; key: "shareI" | "shareII" }[] = [
    { label: "First approach", key: "shareI" },
    { label: "When resisted", key: "shareII" },
  ];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={height}
      style={{ display: "block" }}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
    >
      <title>Share of influence repertoire by tactic family</title>
      <rect x={0} y={0} width={width} height={height} fill="#ffffff" />

      {/* Legend: three series, so identity never rests on colour alone. */}
      <g>
        {rows.map((r, i) => (
          <g key={r.label}>
            <rect x={padL + i * 150} y={6} width={9} height={9} rx={2} fill={FAMILY_FILL[i]} />
            <text x={padL + i * 150 + 14} y={14.5} fontSize={9.5} fill="#475569">
              {r.label}
            </text>
          </g>
        ))}
      </g>

      {bars.map((bar, bi) => {
        const y = topY + bi * (barH + rowGap);
        let x = padL;
        return (
          <g key={bar.key}>
            <text x={padL - 10} y={y + barH / 2 + 3.5} fontSize={10} fill="#1e293b" textAnchor="end">
              {bar.label}
            </text>
            {rows.map((r, i) => {
              const share = r[bar.key];
              const w = Math.max(share * plotW, 0);
              const seg = (
                <g key={r.label}>
                  {/* 2px surface gap between segments, so adjacent fills read as
                      separate marks rather than one continuous band. */}
                  <rect
                    x={x}
                    y={y}
                    width={Math.max(w - 2, 1)}
                    height={barH}
                    rx={3}
                    fill={FAMILY_FILL[i]}
                  />
                  {/* Only label a segment wide enough to hold the text. */}
                  {w > 44 && (
                    <text
                      x={x + (w - 2) / 2}
                      y={y + barH / 2 + 3.5}
                      fontSize={9.5}
                      fill="#ffffff"
                      textAnchor="middle"
                      fontWeight={600}
                    >
                      {Math.round(share * 100)}%
                    </text>
                  )}
                </g>
              );
              x += w;
              return seg;
            })}
          </g>
        );
      })}

      <text x={padL} y={height - 6} fontSize={8} fill="#94a3b8">
        Share of total rating mass. An even profile reads{" "}
        {rows.map((r) => `${Math.round(r.baselineShare * 100)}%`).join(" / ")} — the families hold{" "}
        {rows.map((r) => r.tacticLabels.length).join(", ")} of the seven tactics — so compare against that, not 33%.
      </text>
    </svg>
  );
}
