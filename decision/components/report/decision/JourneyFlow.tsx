// Decision Journey Flow — a serpentine map of the route the participant
// actually took through the scenario, including branches they abandoned.
// Pure SVG so it renders identically on screen and in the html2canvas PDF.

import React from "react";
import type { FlowNode, Tone } from "@/lib/decision/analysis";

export const TONE_COLOR: Record<Tone, { accent: string; fill: string; border: string }> = {
  good: { accent: "#0f766e", fill: "#ecfdf5", border: "#99f6e4" },
  warn: { accent: "#b91c1c", fill: "#fef2f2", border: "#fecaca" },
  severe: { accent: "#9f1239", fill: "#fff1f2", border: "#fda4af" },
  mixed: { accent: "#b45309", fill: "#fffbeb", border: "#fde68a" },
  neutral: { accent: "#1a56db", fill: "#ffffff", border: "#cbd5e1" },
};

export function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const parts = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of parts) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length <= maxChars) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = word;
    if (lines.length === maxLines) break;
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines) {
    const consumed = lines.join(" ").length;
    if (consumed < text.length - 1) {
      const last = lines[maxLines - 1];
      lines[maxLines - 1] =
        last.length > maxChars - 1 ? `${last.slice(0, maxChars - 1)}…` : `${last}…`;
    }
  }
  return lines.length ? lines : [""];
}

interface JourneyFlowProps {
  nodes: FlowNode[];
  /** Total SVG width in px. */
  width?: number;
  /** Nodes per row before the path folds back. */
  columns?: number;
  /** Compact mode drops the action line and shrinks the cards. */
  compact?: boolean;
  idPrefix?: string;
}

export function JourneyFlow({
  nodes,
  width = 682,
  columns,
  compact = false,
  idPrefix = "jf",
}: JourneyFlowProps) {
  const count = nodes.length;
  const cols = columns ?? (count <= 4 ? Math.max(count, 1) : count <= 12 ? 4 : 5);
  const gapX = cols >= 5 ? 16 : 22;
  const cardW = Math.floor((width - gapX * (cols - 1)) / cols);
  const cardH = compact ? 62 : cols >= 5 ? 78 : 86;
  const gapY = 30;
  const rows = Math.max(1, Math.ceil(count / cols));
  const height = rows * cardH + (rows - 1) * gapY + 4;

  const labelChars = Math.max(12, Math.floor(cardW / 5.6));
  const actionChars = Math.max(14, Math.floor(cardW / 4.6));

  const pos = (i: number) => {
    const row = Math.floor(i / cols);
    const indexInRow = i % cols;
    const leftToRight = row % 2 === 0;
    const col = leftToRight ? indexInRow : cols - 1 - indexInRow;
    return {
      x: col * (cardW + gapX),
      y: row * (cardH + gapY),
      row,
      leftToRight,
      indexInRow,
    };
  };

  const connectors: React.ReactNode[] = [];
  for (let i = 0; i < count - 1; i++) {
    const a = pos(i);
    const b = pos(i + 1);
    const key = `${idPrefix}-c-${i}`;
    if (a.row === b.row) {
      const y = a.y + cardH / 2;
      const x1 = a.leftToRight ? a.x + cardW : a.x;
      const x2 = a.leftToRight ? b.x : b.x + cardW;
      const dir = a.leftToRight ? 1 : -1;
      connectors.push(
        <g key={key}>
          <line
            x1={x1}
            y1={y}
            x2={x2 - dir * 5}
            y2={y}
            stroke="#94a3b8"
            strokeWidth={1.4}
          />
          <polygon
            points={`${x2},${y} ${x2 - dir * 6},${y - 3.4} ${x2 - dir * 6},${y + 3.4}`}
            fill="#94a3b8"
          />
        </g>
      );
    } else {
      // Fold: drop out of the bottom of the last card in the row and come back
      // in at the top of the first card of the next row.
      const x = a.x + cardW / 2;
      const yTop = a.y + cardH;
      const yBottom = b.y;
      const bend = (yBottom - yTop) / 2;
      connectors.push(
        <g key={key}>
          <path
            d={`M ${x} ${yTop} L ${x} ${yTop + bend} L ${b.x + cardW / 2} ${yTop + bend} L ${b.x + cardW / 2} ${yBottom - 6}`}
            fill="none"
            stroke="#94a3b8"
            strokeWidth={1.4}
          />
          <polygon
            points={`${b.x + cardW / 2},${yBottom} ${b.x + cardW / 2 - 3.4},${yBottom - 6} ${b.x + cardW / 2 + 3.4},${yBottom - 6}`}
            fill="#94a3b8"
          />
        </g>
      );
    }
  }

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Your decision journey through the scenario"
      style={{ display: "block", overflow: "visible" }}
    >
      {connectors}
      {nodes.map((node, i) => {
        const p = pos(i);
        const tone = TONE_COLOR[node.tone] || TONE_COLOR.neutral;
        const muted = node.abandoned;
        const labelLines = wrapText(node.label, labelChars, compact ? 2 : 2);
        const actionLines = compact
          ? []
          : wrapText(node.actionLabel || "", actionChars, cols >= 5 ? 2 : 2);

        return (
          <g key={`${idPrefix}-n-${i}`} transform={`translate(${p.x}, ${p.y})`}>
            <rect
              width={cardW}
              height={cardH}
              rx={7}
              fill={muted ? "#f8fafc" : tone.fill}
              stroke={muted ? "#cbd5e1" : tone.border}
              strokeWidth={node.isEnding ? 1.8 : 1.1}
              strokeDasharray={muted ? "3 2.5" : undefined}
            />
            <rect width={3.5} height={cardH} rx={1.8} fill={muted ? "#94a3b8" : tone.accent} />

            <text
              x={11}
              y={14}
              fontSize={8}
              fontWeight={700}
              letterSpacing="0.08em"
              fill={muted ? "#94a3b8" : tone.accent}
              fontFamily="'IBM Plex Mono', monospace"
            >
              PAGE {node.page}
            </text>

            {node.letter && (
              <>
                <circle
                  cx={cardW - 14}
                  cy={11}
                  r={7.5}
                  fill={muted ? "#e2e8f0" : tone.accent}
                />
                <text
                  x={cardW - 14}
                  y={14.5}
                  fontSize={8.5}
                  fontWeight={700}
                  fill={muted ? "#64748b" : "#ffffff"}
                  textAnchor="middle"
                  fontFamily="'IBM Plex Mono', monospace"
                >
                  {node.letter.toUpperCase()}
                </text>
              </>
            )}
            {!node.letter && node.answer && (
              <>
                <rect
                  x={cardW - 34}
                  y={4}
                  width={28}
                  height={14}
                  rx={7}
                  fill={muted ? "#e2e8f0" : tone.accent}
                />
                <text
                  x={cardW - 20}
                  y={14}
                  fontSize={7.5}
                  fontWeight={700}
                  fill={muted ? "#64748b" : "#ffffff"}
                  textAnchor="middle"
                  fontFamily="'IBM Plex Mono', monospace"
                >
                  {node.answer.toUpperCase()}
                </text>
              </>
            )}

            {labelLines.map((line, li) => (
              <text
                key={`l-${li}`}
                x={11}
                y={28 + li * 10.5}
                fontSize={9}
                fontWeight={700}
                fill={muted ? "#94a3b8" : "#0f172a"}
                fontFamily="'Inter', sans-serif"
              >
                {line}
              </text>
            ))}

            {actionLines.map((line, li) =>
              line ? (
                <text
                  key={`a-${li}`}
                  x={11}
                  y={28 + labelLines.length * 10.5 + 9 + li * 9.5}
                  fontSize={7.8}
                  fill={muted ? "#a8b3c2" : "#475569"}
                  fontFamily="'Inter', sans-serif"
                >
                  {line}
                </text>
              ) : null
            )}

            {node.abandoned && (
              <text
                x={11}
                y={cardH - 6}
                fontSize={7.2}
                fontWeight={700}
                fill="#b45309"
                fontFamily="'IBM Plex Mono', monospace"
              >
                ↩ WENT BACK{node.returnedTo ? ` TO PG ${node.returnedTo}` : ""}
              </text>
            )}
            {node.isEnding && (
              <text
                x={cardW - 10}
                y={cardH - 6}
                fontSize={7.2}
                fontWeight={700}
                fill={tone.accent}
                textAnchor="end"
                fontFamily="'IBM Plex Mono', monospace"
              >
                EXERCISE CLOSED
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function JourneyLegend({ style }: { style?: React.CSSProperties }) {
  const items: { tone: Tone; label: string }[] = [
    { tone: "neutral", label: "Decision point" },
    { tone: "warn", label: "Escalation or consequence" },
    { tone: "good", label: "Constructive outcome" },
    { tone: "mixed", label: "Reflection point" },
  ];
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "14px",
        fontSize: "9px",
        color: "#64748b",
        ...style,
      }}
    >
      {items.map((it) => (
        <span key={it.label} style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <span
            style={{
              width: "9px",
              height: "9px",
              borderRadius: "2px",
              background: TONE_COLOR[it.tone].fill,
              border: `1.5px solid ${TONE_COLOR[it.tone].accent}`,
              display: "inline-block",
            }}
          />
          {it.label}
        </span>
      ))}
      <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
        <span
          style={{
            width: "9px",
            height: "9px",
            borderRadius: "2px",
            background: "#f8fafc",
            border: "1.5px dashed #94a3b8",
            display: "inline-block",
          }}
        />
        Branch you left and returned from
      </span>
    </div>
  );
}
