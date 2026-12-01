// Decision Pattern Matrix — which behavioural theme each of the participant's
// own decisions spoke to, and in which direction. Every cell is derived from a
// recorded choice; an empty cell means that decision said nothing about that
// theme, not that the participant scored low on it.

import React from "react";
import type { EvidenceItem, ThemeFinding } from "@/lib/decision/analysis";
import type { Direction, ThemeKey } from "@/lib/decision/evidenceMap";

const DIRECTION_STYLE: Record<Direction, { fill: string; stroke: string; glyph: string }> = {
  strength: { fill: "#0f766e", stroke: "#0f766e", glyph: "+" },
  gap: { fill: "#fde8e8", stroke: "#b91c1c", glyph: "−" },
  mixed: { fill: "#fef3c7", stroke: "#b45309", glyph: "~" },
};

interface ThemeMatrixProps {
  evidence: EvidenceItem[];
  themes: ThemeFinding[];
  width?: number;
  labelWidth?: number;
  rowHeight?: number;
}

export function ThemeMatrix({
  evidence,
  themes,
  width = 682,
  labelWidth = 186,
  rowHeight = 22,
}: ThemeMatrixProps) {
  const cols = evidence.length;
  if (cols === 0) {
    return (
      <div
        style={{
          border: "1px dashed #cbd5e1",
          borderRadius: "8px",
          padding: "16px",
          fontSize: "10.5px",
          color: "#64748b",
          background: "#f8fafc",
        }}
      >
        No analysable decisions were recorded, so there is nothing to map here.
      </div>
    );
  }

  const headerH = 30;
  const gridW = width - labelWidth;
  const cellW = gridW / cols;
  const height = headerH + themes.length * rowHeight + 2;

  const lookup = (theme: ThemeKey, idx: number): Direction | null => {
    const sig = evidence[idx].signals.find((s) => s.theme === theme);
    return sig ? sig.direction : null;
  };

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Decision pattern matrix"
      style={{ display: "block" }}
    >
      {/* Column headers — one per decision, in the order they were taken */}
      {evidence.map((item, i) => (
        <g key={`h-${i}`} transform={`translate(${labelWidth + i * cellW}, 0)`}>
          <text
            x={cellW / 2}
            y={12}
            fontSize={7.5}
            fontWeight={700}
            fill="#1a56db"
            textAnchor="middle"
            fontFamily="'IBM Plex Mono', monospace"
          >
            P{item.page}
          </text>
          <text
            x={cellW / 2}
            y={22}
            fontSize={7.5}
            fontWeight={700}
            fill="#64748b"
            textAnchor="middle"
            fontFamily="'IBM Plex Mono', monospace"
          >
            {item.letter ? item.letter.toUpperCase() : item.answer ? item.answer.charAt(0).toUpperCase() : "·"}
          </text>
        </g>
      ))}
      <line
        x1={labelWidth - 8}
        y1={headerH - 4}
        x2={width}
        y2={headerH - 4}
        stroke="#cbd5e1"
        strokeWidth={1}
      />

      {themes.map((theme, r) => {
        const y = headerH + r * rowHeight;
        return (
          <g key={theme.key}>
            {r % 2 === 1 && (
              <rect
                x={0}
                y={y - 2}
                width={width}
                height={rowHeight}
                fill="#f8fafc"
              />
            )}
            <text
              x={0}
              y={y + rowHeight / 2 + 1}
              fontSize={8.6}
              fill="#0f172a"
              fontFamily="'Inter', sans-serif"
            >
              {theme.title.length > 34 ? `${theme.title.slice(0, 33)}…` : theme.title}
            </text>
            {evidence.map((_, c) => {
              const dir = lookup(theme.key, c);
              const cx = labelWidth + c * cellW + cellW / 2;
              const cy = y + rowHeight / 2 - 1;
              if (!dir) {
                return (
                  <circle
                    key={`c-${r}-${c}`}
                    cx={cx}
                    cy={cy}
                    r={1.6}
                    fill="#e2e8f0"
                  />
                );
              }
              const st = DIRECTION_STYLE[dir];
              return (
                <g key={`c-${r}-${c}`}>
                  <rect
                    x={cx - 7}
                    y={cy - 7}
                    width={14}
                    height={14}
                    rx={3.5}
                    fill={st.fill}
                    stroke={st.stroke}
                    strokeWidth={1}
                  />
                  <text
                    x={cx}
                    y={cy + 3.6}
                    fontSize={9}
                    fontWeight={700}
                    textAnchor="middle"
                    fill={dir === "strength" ? "#ffffff" : st.stroke}
                    fontFamily="'IBM Plex Mono', monospace"
                  >
                    {st.glyph}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

export function ThemeMatrixLegend({ style }: { style?: React.CSSProperties }) {
  const items: { dir: Direction; label: string }[] = [
    { dir: "strength", label: "the decision worked for this theme" },
    { dir: "gap", label: "the decision left this theme exposed" },
    { dir: "mixed", label: "evidence cuts both ways" },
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
        <span key={it.dir} style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <span
            style={{
              width: "11px",
              height: "11px",
              borderRadius: "3px",
              background: DIRECTION_STYLE[it.dir].fill,
              border: `1px solid ${DIRECTION_STYLE[it.dir].stroke}`,
              display: "inline-block",
            }}
          />
          {it.label}
        </span>
      ))}
      <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
        <span
          style={{
            width: "5px",
            height: "5px",
            borderRadius: "50%",
            background: "#e2e8f0",
            display: "inline-block",
            margin: "0 3px",
          }}
        />
        this decision said nothing about the theme
      </span>
    </div>
  );
}
