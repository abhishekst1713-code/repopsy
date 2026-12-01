// Situational adaptability heatmap — every one of the 24 ratings, laid out as
// the exercise collects them: eight situations (rows, in the order they were
// answered) by three statements (columns), grouped into the four style pairs.
//
// Fill is a single-hue sequential ramp over the instrument's own 1-7 scale, so
// the shade is the rating and nothing else; the number is printed in every cell
// as well, so the chart never depends on colour alone. Adjacent cells are
// separated by a 2px gap in the surface colour rather than by borders.
//
// The right-hand column is the situation total (3-21) exactly as the scoring
// engine computes it — the sum of that row's three ratings.
import React from "react";
import type { SituationView, StyleView } from "@/lib/style/insights";
import { CHART, RATING_RAMP, rampInk } from "./chartTokens";

interface Props {
  situations: SituationView[];
  styles: StyleView[];
  width?: number;
}

export function AdaptabilityHeatmap({ situations, styles, width = 564 }: Props) {
  const sitX = 72;
  const cellX = 230;
  const cellW = 82;
  const cellGap = 2;
  const totalX = 492;
  const totalW = 68;
  const headerH = 22;
  const rowH = 32;
  const cellH = 28;
  const legendH = 34;
  const rows = situations.length;
  const height = headerH + rows * rowH + legendH;
  const maxTotal = Math.max(...situations.map((s) => s.total));
  const minTotal = Math.min(...situations.map((s) => s.total));

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label="Heatmap of all 24 ratings: eight workplace situations by three statements, shaded by rating from 1 to 7, with each situation's total out of 21"
    >
      {/* column headers */}
      {[0, 1, 2].map((c) => (
        <text
          key={c}
          x={cellX + c * (cellW + cellGap) + cellW / 2}
          y={14}
          textAnchor="middle"
          fontSize={9}
          fontFamily={CHART.mono}
          fontWeight={700}
          fill={CHART.inkFaint}
        >
          {`STATEMENT ${c + 1}`}
        </text>
      ))}
      <text
        x={totalX + totalW / 2}
        y={14}
        textAnchor="middle"
        fontSize={9}
        fontFamily={CHART.mono}
        fontWeight={700}
        fill={CHART.inkFaint}
      >
        TOTAL / 21
      </text>

      {/* style group brackets */}
      {styles.map((sv, gi) => {
        const yTop = headerH + gi * 2 * rowH;
        return (
          <g key={sv.code}>
            <rect x={0} y={yTop + 2} width={3} height={rowH * 2 - 6} rx={1.5} fill={CHART.accent} />
            <text
              x={9}
              y={yTop + rowH - 10}
              fontSize={10}
              fontFamily={CHART.sans}
              fontWeight={700}
              fill={CHART.inkStrong}
            >
              {sv.code}
            </text>
            <text
              x={9}
              y={yTop + rowH + 1}
              fontSize={9}
              fontFamily={CHART.sans}
              fontWeight={600}
              fill={CHART.inkMid}
            >
              {sv.meta.name}
            </text>
            <text
              x={9}
              y={yTop + rowH + 12}
              fontSize={9}
              fontFamily={CHART.mono}
              fill={CHART.inkSoft}
            >
              {sv.score}/42
            </text>
          </g>
        );
      })}

      {situations.map((sit, i) => {
        const y = headerH + i * rowH;
        const isMax = sit.total === maxTotal;
        const isMin = sit.total === minTotal && minTotal !== maxTotal;
        return (
          <g key={sit.id}>
            <text
              x={sitX}
              y={y + 13}
              fontSize={10.5}
              fontFamily={CHART.sans}
              fontWeight={600}
              fill={CHART.inkStrong}
            >
              {`${sit.id}. ${sit.shortLabel}`}
            </text>
            <text x={sitX} y={y + 23} fontSize={9} fontFamily={CHART.sans} fill={CHART.inkSoft}>
              {STAGE_LABEL[sit.id]}
            </text>

            {sit.items.map((item, c) => {
              const x = cellX + c * (cellW + cellGap);
              return (
                <g key={item.id}>
                  <rect
                    x={x}
                    y={y + (rowH - cellH) / 2}
                    width={cellW}
                    height={cellH}
                    rx={2}
                    fill={RATING_RAMP[item.rating]}
                  />
                  <text
                    x={x + 7}
                    y={y + rowH / 2 - 2}
                    fontSize={12}
                    fontWeight={700}
                    fontFamily={CHART.mono}
                    fill={rampInk(item.rating)}
                  >
                    {item.rating}
                  </text>
                  <text
                    x={x + 7}
                    y={y + rowH / 2 + 8}
                    fontSize={8}
                    fontFamily={CHART.sans}
                    fill={rampInk(item.rating)}
                    opacity={0.85}
                  >
                    {truncate(item.label, 15)}
                  </text>
                </g>
              );
            })}

            <rect
              x={totalX}
              y={y + (rowH - cellH) / 2}
              width={totalW}
              height={cellH}
              rx={2}
              fill={isMax ? "#EAF2FB" : CHART.panel}
              stroke={isMax ? CHART.accent : isMin ? CHART.red : CHART.grid}
              strokeWidth={isMax || isMin ? 1.4 : 1}
            />
            <text
              x={totalX + 10}
              y={y + rowH / 2 + 3.5}
              fontSize={12.5}
              fontWeight={700}
              fontFamily={CHART.mono}
              fill={isMax ? CHART.accent : isMin ? CHART.red : CHART.ink}
            >
              {sit.total}
            </text>
            <text
              x={totalX + totalW - 6}
              y={y + rowH / 2 + 3.5}
              textAnchor="end"
              fontSize={8.5}
              fontFamily={CHART.sans}
              fontWeight={700}
              fill={isMax ? CHART.accent : isMin ? CHART.red : CHART.inkFaint}
            >
              {isMax ? "HIGHEST" : isMin ? "LIGHTEST" : ""}
            </text>
          </g>
        );
      })}

      {/* legend: the 1-7 ramp with the instrument's own anchors */}
      <g>
        <text
          x={sitX}
          y={headerH + rows * rowH + 14}
          fontSize={9}
          fontFamily={CHART.mono}
          fontWeight={700}
          fill={CHART.inkFaint}
        >
          RATING
        </text>
        {[1, 2, 3, 4, 5, 6, 7].map((r, i) => (
          <g key={r}>
            <rect
              x={cellX + i * 26}
              y={headerH + rows * rowH + 4}
              width={24}
              height={13}
              rx={2}
              fill={RATING_RAMP[r]}
              stroke={r <= 2 ? CHART.grid : "none"}
              strokeWidth={1}
            />
            <text
              x={cellX + i * 26 + 12}
              y={headerH + rows * rowH + 27}
              textAnchor="middle"
              fontSize={8.5}
              fontFamily={CHART.mono}
              fill={CHART.inkSoft}
            >
              {r}
            </text>
          </g>
        ))}
        <text
          x={cellX + 7 * 26 + 6}
          y={headerH + rows * rowH + 13}
          fontSize={8.5}
          fontFamily={CHART.sans}
          fill={CHART.inkSoft}
        >
          1 = Never
        </text>
        <text
          x={cellX + 7 * 26 + 6}
          y={headerH + rows * rowH + 24}
          fontSize={8.5}
          fontFamily={CHART.sans}
          fill={CHART.inkSoft}
        >
          7 = Always
        </text>
      </g>
    </svg>
  );
}

const STAGE_LABEL: Record<number, string> = {
  1: "no experience yet, keen",
  2: "beginning to learn",
  3: "overwhelmed, not yet able",
  4: "learning, discouraged",
  5: "able, not confident",
  6: "working independently",
  7: "performing at a high level",
  8: "able and confident",
};

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
