import React from "react";
import { fmtTime } from "@/lib/coaching/scoring";

export interface PaceChartSvgProps {
  p1FoundTimes?: number[] | null;
  p2FoundTimes?: number[] | null;
  p1Secs?: number;
  p2Secs?: number;
  p1Complete?: boolean;
  p2Complete?: boolean;
  p1Formatted?: string;
  p2Formatted?: string;
  width?: number;
  height?: number;
  className?: string;
  style?: React.CSSProperties;
  theme?: "light" | "card";
  /** Phase 2 series colour. Defaults to the green used in the PDF report. */
  phase2Color?: string;
  /** Phase 1 series colour. Defaults to the slate used in the PDF report. */
  phase1Color?: string;
}

export function PaceChartSvg({
  p1FoundTimes,
  p2FoundTimes,
  p1Secs = 0,
  p2Secs = 0,
  p1Complete = false,
  p2Complete = false,
  p1Formatted,
  p2Formatted,
  width = 686,
  height = 240,
  className,
  style,
  theme = "light",
  phase2Color = "#16a34a",
  phase1Color = "#94a3b8",
}: PaceChartSvgProps) {
  // If neither phase has foundTimes, hide the chart without crashing (requirement B.1)
  const hasP1Times = Array.isArray(p1FoundTimes) && p1FoundTimes.length > 0;
  const hasP2Times = Array.isArray(p2FoundTimes) && p2FoundTimes.length > 0;

  if (!hasP1Times && !hasP2Times) {
    return null;
  }

  // Calculate actual duration in seconds for each phase
  const p1LastMs = hasP1Times ? p1FoundTimes[p1FoundTimes.length - 1] : 0;
  const p2LastMs = hasP2Times ? p2FoundTimes[p2FoundTimes.length - 1] : 0;

  const p1DurationSecs = Math.max(
    p1Secs > 0 ? p1Secs : 0,
    Math.round(p1LastMs / 1000)
  );
  const p2DurationSecs = Math.max(
    p2Secs > 0 ? p2Secs : 0,
    Math.round(p2LastMs / 1000)
  );

  // X axis goes from 0 to the longer phase (at least 10s)
  const longerPhaseSecs = Math.max(p1DurationSecs, p2DurationSecs, 10);
  const maxTimeSecs = Math.ceil(longerPhaseSecs);

  // Formatted labels for endpoints
  const p1Label = p1Formatted || (p1Complete ? fmtTime(p1DurationSecs) : "Time out");
  const p2Label = p2Formatted || (p2Complete ? fmtTime(p2DurationSecs) : "Time out");

  // Chart margins
  const marginLeft = 38;
  const marginRight = 56;
  const marginTop = 18;
  const marginBottom = 28;

  const plotWidth = Math.max(100, width - marginLeft - marginRight);
  const plotHeight = Math.max(80, height - marginTop - marginBottom);

  const getX = (sec: number): number => {
    const clamped = Math.max(0, Math.min(sec, maxTimeSecs));
    return marginLeft + (clamped / maxTimeSecs) * plotWidth;
  };

  const getY = (found: number): number => {
    const clamped = Math.max(0, Math.min(found, 60));
    return marginTop + plotHeight - (clamped / 60) * plotHeight;
  };

  // Helper to build step line path
  const buildStepLine = (
    times: number[] | null | undefined,
    totalSecs: number
  ): { pathD: string; endX: number; endY: number } => {
    if (!times || times.length === 0) {
      const startX = getX(0);
      const startY = getY(0);
      const endX = getX(totalSecs);
      return {
        pathD: `M ${startX.toFixed(1)} ${startY.toFixed(1)} L ${endX.toFixed(1)} ${startY.toFixed(1)}`,
        endX,
        endY: startY,
      };
    }

    let d = `M ${getX(0).toFixed(1)} ${getY(0).toFixed(1)}`;
    let currentFound = 0;

    for (let i = 0; i < times.length; i++) {
      const sec = times[i] / 1000;
      const nextFound = i + 1;
      const x = getX(sec);
      // Step horizontally at current found count
      d += ` L ${x.toFixed(1)} ${getY(currentFound).toFixed(1)}`;
      // Step vertically to next found count
      d += ` L ${x.toFixed(1)} ${getY(nextFound).toFixed(1)}`;
      currentFound = nextFound;
    }

    // Extend to total phase duration if beyond last found time
    const lastSec = times[times.length - 1] / 1000;
    const finalSec = Math.max(lastSec, totalSecs);
    const endX = getX(finalSec);
    const endY = getY(currentFound);
    d += ` L ${endX.toFixed(1)} ${endY.toFixed(1)}`;

    return {
      pathD: d,
      endX,
      endY,
    };
  };

  const p1Path = buildStepLine(p1FoundTimes, p1DurationSecs);
  const p2Path = buildStepLine(p2FoundTimes, p2DurationSecs);

  // Check if endpoints collide closely
  const areEndpointsColliding =
    Math.abs(p1Path.endX - p2Path.endX) < 45 &&
    Math.abs(p1Path.endY - p2Path.endY) < 18;

  // X axis tick calculation
  let stepSec = 60;
  if (maxTimeSecs <= 60) stepSec = 15;
  else if (maxTimeSecs <= 150) stepSec = 30;
  else if (maxTimeSecs <= 360) stepSec = 60;
  else if (maxTimeSecs <= 720) stepSec = 120;
  else stepSec = 180;

  const xTicks: number[] = [];
  for (let s = 0; s <= maxTimeSecs; s += stepSec) {
    xTicks.push(s);
  }
  if (
    xTicks[xTicks.length - 1] !== maxTimeSecs &&
    maxTimeSecs - xTicks[xTicks.length - 1] > stepSec * 0.4
  ) {
    xTicks.push(maxTimeSecs);
  }

  // Y axis ticks (0 to 60)
  const yTicks = [0, 10, 20, 30, 40, 50, 60];

  return (
    <div
      className={className}
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        ...style,
      }}
    >
      {/* Header with Title, Subtitle, and Legend */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          marginBottom: "8px",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <div>
          <div
            style={{
              fontSize: "13px",
              fontWeight: 700,
              color: "#0f172a",
              letterSpacing: "-0.01em",
            }}
          >
            Your pace
          </div>
          <div
            style={{
              fontSize: "10.5px",
              color: "#64748b",
              marginTop: "1px",
            }}
          >
            How many numbers you had found as time went on.
          </div>
        </div>

        {/* Small Legend */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            fontSize: "11px",
            fontWeight: 600,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span
              style={{
                display: "inline-block",
                width: "14px",
                height: "3px",
                background: phase1Color,
                borderRadius: "2px",
              }}
            />
            <span style={{ color: phase1Color }}>Phase 1 Telling</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span
              style={{
                display: "inline-block",
                width: "14px",
                height: "3px",
                background: phase2Color,
                borderRadius: "2px",
              }}
            />
            <span style={{ color: phase2Color }}>Phase 2 Coaching</span>
          </div>
        </div>
      </div>

      {/* SVG Chart */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{
          display: "block",
          width: "100%",
          height: "auto",
          maxHeight: `${height}px`,
          background: theme === "card" ? "#ffffff" : "#fcfcfd",
          border: "1.5px solid #cbd5e1",
          borderRadius: "10px",
          overflow: "visible",
        }}
      >
        {/* Horizontal Gridlines & Y Axis Ticks */}
        {yTicks.map((yVal) => {
          const y = getY(yVal);
          return (
            <g key={`y-${yVal}`}>
              <line
                x1={marginLeft}
                y1={y}
                x2={marginLeft + plotWidth}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth="1"
                strokeDasharray={yVal === 0 ? "none" : "3,3"}
              />
              <text
                x={marginLeft - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize="9.5px"
                fontFamily="Inter, -apple-system, sans-serif"
                fill="#64748b"
                fontWeight="500"
              >
                {yVal}
              </text>
            </g>
          );
        })}

        {/* Vertical Gridlines & X Axis Ticks */}
        {xTicks.map((sVal) => {
          const x = getX(sVal);
          return (
            <g key={`x-${sVal}`}>
              <line
                x1={x}
                y1={marginTop}
                x2={x}
                y2={marginTop + plotHeight}
                stroke="#f1f5f9"
                strokeWidth="1"
              />
              <text
                x={x}
                y={marginTop + plotHeight + 17}
                textAnchor="middle"
                fontSize="9.5px"
                fontFamily="var(--font-data, 'IBM Plex Mono', monospace)"
                fill="#64748b"
                fontWeight="500"
              >
                {fmtTime(sVal)}
              </text>
            </g>
          );
        })}

        {/* Left Y Axis Spine */}
        <line
          x1={marginLeft}
          y1={marginTop}
          x2={marginLeft}
          y2={marginTop + plotHeight}
          stroke="#cbd5e1"
          strokeWidth="1.5"
        />

        {/* Bottom X Axis Spine */}
        <line
          x1={marginLeft}
          y1={marginTop + plotHeight}
          x2={marginLeft + plotWidth}
          y2={marginTop + plotHeight}
          stroke="#cbd5e1"
          strokeWidth="1.5"
        />

        {/* Phase 1 Telling Step Line (Grey #94a3b8) */}
        {hasP1Times && (
          <path
            d={p1Path.pathD}
            fill="none"
            stroke={phase1Color}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Phase 2 Coaching Step Line (Green #16a34a) */}
        {hasP2Times && (
          <path
            d={p2Path.pathD}
            fill="none"
            stroke={phase2Color}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Phase 1 End Point Dot & Label */}
        {hasP1Times && (
          <g>
            <circle
              cx={p1Path.endX}
              cy={p1Path.endY}
              r="4"
              fill={phase1Color}
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            <text
              x={p1Path.endX + 6}
              y={areEndpointsColliding ? p1Path.endY - 7 : p1Path.endY + 3.5}
              fontSize="10px"
              fontFamily="var(--font-data, 'IBM Plex Mono', monospace)"
              fontWeight="600"
              fill="#64748b"
            >
              {p1Label}
            </text>
          </g>
        )}

        {/* Phase 2 End Point Dot & Label */}
        {hasP2Times && (
          <g>
            <circle
              cx={p2Path.endX}
              cy={p2Path.endY}
              r="4"
              fill={phase2Color}
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            <text
              x={p2Path.endX + 6}
              y={areEndpointsColliding ? p2Path.endY + 13 : p2Path.endY + 3.5}
              fontSize="10px"
              fontFamily="var(--font-data, 'IBM Plex Mono', monospace)"
              fontWeight="700"
              fill={phase2Color}
            >
              {p2Label}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
