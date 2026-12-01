import React from "react";
import { BOARD_POSITIONS } from "@/lib/coaching/content";

export interface BoardProgressSvgProps {
  /** How many of the 60 numbers were reached in this run. */
  found: number;
  width?: number;
  height?: number;
  accent?: string;
}

/**
 * The 60-number board at report scale, with everything reached in a run
 * filled in and the route between them traced. Two of these side by side
 * show the shape of an attempt at a glance -- where someone got to, and how
 * much of the board they were still searching when the clock stopped.
 */
export function BoardProgressSvg({
  found,
  width = 318,
  height = 196,
  accent = "#1a56db",
}: BoardProgressSvgProps) {
  const reached = Math.max(0, Math.min(60, found));

  let path = "";
  for (let n = 1; n <= reached; n++) {
    const pos = BOARD_POSITIONS[n - 1];
    if (!pos) continue;
    const x = ((pos[0] / 100) * width).toFixed(1);
    const y = ((pos[1] / 100) * height).toFixed(1);
    path += n === 1 ? `M ${x} ${y}` : ` L ${x} ${y}`;
  }

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ display: "block", width: "100%", height: "auto", borderRadius: "7px", background: "#fcfdff" }}
    >
      {reached >= 2 && <path d={path} fill="none" stroke={accent} strokeWidth="1.2" strokeDasharray="3,3" opacity="0.65" />}
      {Array.from({ length: 60 }, (_, i) => i + 1).map((n) => {
        const pos = BOARD_POSITIONS[n - 1];
        if (!pos) return null;
        const cx = (pos[0] / 100) * width;
        const cy = (pos[1] / 100) * height;
        const isFound = n <= reached;
        return (
          <circle
            key={n}
            cx={cx}
            cy={cy}
            r={isFound ? 3.4 : 2.6}
            fill={isFound ? accent : "#ffffff"}
            stroke={isFound ? accent : "#cbd5e1"}
            strokeWidth="1"
          />
        );
      })}
    </svg>
  );
}
