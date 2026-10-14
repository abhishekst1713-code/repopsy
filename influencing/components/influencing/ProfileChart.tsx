import React from "react";
import { PROFILE_TICKS } from "@/lib/influencing/profileTicks";

export const TACTIC_KEYS = [
  "Friendliness",
  "Bargaining",
  "Reason",
  "Assertiveness",
  "Sanctions",
  "HigherAuthority",
  "Coalition",
] as const;

export type TacticKey = (typeof TACTIC_KEYS)[number];

export const TACTIC_DISPLAY_NAMES: Record<TacticKey, string> = {
  Friendliness: "Friendliness",
  Bargaining: "Bargaining",
  Reason: "Reason",
  Assertiveness: "Assertiveness",
  Sanctions: "Sanctions",
  HigherAuthority: "Higher Authority",
  Coalition: "Coalition",
};

/**
 * Ported EXACTLY from _reference/influencing/app.js
 */
export function getSlotHeight(groupKey: string, score: number): number {
  const slots = PROFILE_TICKS[groupKey];
  if (!slots || slots.length === 0) return 0;
  const referenceTicks = PROFILE_TICKS["Friendliness"] || [];
  const totalSlots = referenceTicks.length;
  const valueIndices: number[] = [];
  const valueMap: Record<number, number> = {};
  slots.forEach((item, index) => {
    if (item.val !== null) {
      valueIndices.push(index);
      valueMap[index] = item.val;
    }
  });
  if (valueIndices.length === 0) return 0;
  const values = Object.values(valueMap);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  if (score <= minValue) return 0;
  if (score >= maxValue) return 100;

  for (let i = 0; i < valueIndices.length; i++) {
    const idx = valueIndices[i];
    const item = slots[idx];
    if (item.label && item.label.includes("-")) {
      const parts = item.label.split("-");
      const rangeLow = parseInt(parts[0], 10);
      const rangeHigh = parseInt(parts[1], 10);
      if (!isNaN(rangeLow) && !isNaN(rangeHigh)) {
        if (score >= rangeLow && score <= rangeHigh) {
          return (1 - idx / (totalSlots - 1)) * 100;
        }
      }
    }
  }

  let lowerIdx = -1;
  let upperIdx = -1;
  for (let i = 0; i < valueIndices.length; i++) {
    const idx = valueIndices[i];
    const val = valueMap[idx];
    if (val === score) {
      return (1 - idx / (totalSlots - 1)) * 100;
    }
    if (val > score) {
      upperIdx = idx;
    } else if (val < score) {
      lowerIdx = idx;
      break;
    }
  }
  if (upperIdx === -1 || lowerIdx === -1) return 0;
  const upperVal = valueMap[upperIdx];
  const lowerVal = valueMap[lowerIdx];
  const ratio = (score - lowerVal) / (upperVal - lowerVal);
  const slotIndex = upperIdx + ratio * (lowerIdx - upperIdx);
  return (1 - slotIndex / (totalSlots - 1)) * 100;
}

interface ProfileChartProps {
  totals: Record<string, number>;
  highestTactic?: string;
  width?: number | string;
  height?: number | string;
  className?: string;
  style?: React.CSSProperties;
}

export function ProfileChart({
  totals,
  highestTactic,
  width = "100%",
  height = "auto",
  className,
  style,
}: ProfileChartProps) {
  const referenceTicks = PROFILE_TICKS["Friendliness"] || [];
  const totalSlots = referenceTicks.length || 30;

  const svgWidth = 690;
  const svgHeight = 440;
  const chartTop = 38;
  const chartHeight = 330;
  const chartBottom = chartTop + chartHeight;
  const colWidth = svgWidth / TACTIC_KEYS.length;

  return (
    <svg
      viewBox={`0 0 ${svgWidth} ${svgHeight}`}
      width={width}
      height={height}
      className={className}
      style={{ display: "block", maxWidth: "100%", ...style }}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Background container styling */}
      <rect
        x={0}
        y={0}
        width={svgWidth}
        height={svgHeight}
        fill="#ffffff"
        rx={8}
      />

      {TACTIC_KEYS.map((tactic, colIndex) => {
        const colCenter = colIndex * colWidth + colWidth / 2;
        const score = totals[tactic] ?? 0;
        const isHighest = tactic === highestTactic;
        const pct = getSlotHeight(tactic, score);
        const barHeight = Math.max(0, (pct / 100) * chartHeight);
        const barY = chartBottom - barHeight;
        const ticks = PROFILE_TICKS[tactic] || [];

        return (
          <g key={tactic}>
            {/* Guide background track for thermometer tube */}
            <rect
              x={colCenter - 10}
              y={chartTop}
              width={20}
              height={chartHeight}
              rx={4}
              fill="#f8fafc"
              stroke="#e2e8f0"
              strokeWidth={1}
            />

            {/* Dotted lines & tick labels */}
            {ticks.map((tick, slotIdx) => {
              const slotY = chartTop + (slotIdx / (totalSlots - 1)) * chartHeight;
              const isDotted =
                tick.label &&
                (tick.label.includes("...") ||
                  tick.label.includes("....") ||
                  (tick.val === null && tick.label.includes(".")));

              const cleanLabel = tick.label
                ? tick.label.replace(/\.+/g, "").trim()
                : "";

              return (
                <g key={slotIdx}>
                  {isDotted && (
                    <line
                      x1={colCenter - 38}
                      x2={colCenter + 38}
                      y1={slotY}
                      y2={slotY}
                      stroke="#94a3b8"
                      strokeWidth={1.2}
                      strokeDasharray="2 3"
                    />
                  )}
                  {cleanLabel.length > 0 && (
                    <text
                      x={colCenter + 14}
                      y={slotY + 3}
                      fontSize="8"
                      fill="#64748b"
                      textAnchor="start"
                      fontFamily="system-ui, -apple-system, sans-serif"
                    >
                      {cleanLabel}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Filled bar for participant score */}
            {barHeight > 0 && (
              <rect
                x={colCenter - 10}
                y={barY}
                width={20}
                height={barHeight}
                rx={3}
                fill={isHighest ? "#1a56db" : "#94a3b8"}
              />
            )}

            {/* Score number in IBM Plex Mono */}
            <text
              x={colCenter}
              y={Math.min(chartBottom - 6, Math.max(chartTop - 10, barY - 7))}
              textAnchor="middle"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="12.5"
              fontWeight="600"
              fill={isHighest ? "#1a56db" : "#334155"}
            >
              {score}
            </text>

            {/* Column Label */}
            {tactic === "HigherAuthority" ? (
              <text
                x={colCenter}
                y={chartBottom + 20}
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill="#1e293b"
                fontFamily="system-ui, -apple-system, sans-serif"
              >
                <tspan x={colCenter} dy={0}>
                  Higher
                </tspan>
                <tspan x={colCenter} dy={12}>
                  Authority
                </tspan>
              </text>
            ) : (
              <text
                x={colCenter}
                y={chartBottom + 24}
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill="#1e293b"
                fontFamily="system-ui, -apple-system, sans-serif"
              >
                {TACTIC_DISPLAY_NAMES[tactic]}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
