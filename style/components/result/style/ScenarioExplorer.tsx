"use client";

// Situational adaptability — the heatmap card and the scenario panel beside
// it. Both are rendered from this one component because they share a
// selection, and they are returned as a fragment so each lands in its own
// zone of the dashboard grid.
//
// Shade is a single-hue sequential ramp over the instrument's own 1–7 scale
// and the number is printed in every cell, so the chart never depends on
// colour alone. Hovering or focusing a cell explains that statement;
// selecting a row opens the whole scenario. Nothing about the employee is
// inferred — the condition shown is the wording of the scenario itself.
import React, { useState } from "react";
import type { SituationPoint } from "@/lib/style/dashboard";
import { CHART, RATING_RAMP, rampInk } from "@/components/report/style/chartTokens";
import styles from "@/app/result/[id]/dashboard.module.css";

interface Props {
  situations: SituationPoint[];
  note: string;
}

const VBW = 470;
const CELL_X = 112;
const CELL_W = 90;
const GAP = 3;
const TOTAL_X = 404;
const TOTAL_W = 62;
const HEAD = 18;
const ROW = 31;
const CELL_H = 27;

export function ScenarioExplorer({ situations, note }: Props) {
  const ordered = [...situations].sort((a, b) => a.id - b.id);
  const best = [...ordered].sort((a, b) => b.total - a.total)[0];
  const [selectedId, setSelectedId] = useState<number>(best.id);
  const [hover, setHover] = useState<{ row: number; col: number } | null>(null);

  const selected = ordered.find((s) => s.id === selectedId) || ordered[0];
  const maxTotal = Math.max(...ordered.map((s) => s.total));
  const minTotal = Math.min(...ordered.map((s) => s.total));
  const vbh = HEAD + ordered.length * ROW + 22;
  const hovered = hover ? { sit: ordered[hover.row], item: ordered[hover.row].items[hover.col] } : null;

  return (
    <>
      <div className={`${styles.card} ${styles.heatZone}`}>
        <div className={styles.cardHead}>
          <div>
            <div className={styles.cardEyebrow}>Situational adaptability</div>
            <h2 className={styles.cardTitle}>Your response across the eight situations</h2>
          </div>
          <span className={styles.cardMeta}>never → always</span>
        </div>

        <div className={`${styles.chartWrap} ${styles.heatCap}`}>
          <div className={styles.chartScroll}>
            <svg
              className={styles.chartSvg}
              viewBox={`0 0 ${VBW} ${vbh}`}
              role="img"
              aria-label="Heatmap of all 24 ratings: eight workplace situations by three statements, shaded 1 to 7, with each situation total out of 21"
            >
              {[0, 1, 2].map((c) => (
                <text
                  key={c}
                  x={CELL_X + c * (CELL_W + GAP) + CELL_W / 2}
                  y={10}
                  textAnchor="middle"
                  fontSize={8.5}
                  fontFamily={CHART.mono}
                  fontWeight={700}
                  fill={CHART.inkFaint}
                >
                  STATEMENT {c + 1}
                </text>
              ))}
              <text
                x={TOTAL_X + TOTAL_W / 2}
                y={10}
                textAnchor="middle"
                fontSize={8.5}
                fontFamily={CHART.mono}
                fontWeight={700}
                fill={CHART.inkFaint}
              >
                TOTAL / 21
              </text>

              {ordered.map((sit, r) => {
                const y = HEAD + r * ROW;
                const isSelected = sit.id === selectedId;
                return (
                  <g key={sit.id}>
                    <rect
                      x={0}
                      y={y}
                      width={VBW}
                      height={ROW - 2}
                      rx={5}
                      fill={isSelected ? "#eff6ff" : "transparent"}
                    />
                    <text
                      x={5}
                      y={y + 13}
                      fontSize={10}
                      fontFamily={CHART.sans}
                      fontWeight={isSelected ? 700 : 600}
                      fill={CHART.inkStrong}
                    >
                      {sit.id}. {sit.shortLabel}
                    </text>
                    <text x={5} y={y + 22} fontSize={8.5} fontFamily={CHART.mono} fill={CHART.inkSoft}>
                      {sit.style} · {sit.styleName}
                    </text>

                    {sit.items.map((item, c) => (
                      <g
                        key={item.id}
                        className={styles.heatCell}
                        tabIndex={0}
                        role="button"
                        aria-label={`Situation ${sit.id}, statement ${c + 1}: ${item.text}. Rated ${item.rating} of 7, ${item.scaleLabel}`}
                        onMouseEnter={() => setHover({ row: r, col: c })}
                        onMouseLeave={() => setHover(null)}
                        onFocus={() => setHover({ row: r, col: c })}
                        onBlur={() => setHover(null)}
                        onClick={() => setSelectedId(sit.id)}
                      >
                        <rect
                          x={CELL_X + c * (CELL_W + GAP)}
                          y={y + (ROW - CELL_H) / 2}
                          width={CELL_W}
                          height={CELL_H}
                          rx={3}
                          fill={RATING_RAMP[item.rating]}
                          stroke={item.rating <= 2 ? CHART.grid : "none"}
                        />
                        <text
                          x={CELL_X + c * (CELL_W + GAP) + 7}
                          y={y + ROW / 2 - 2}
                          fontSize={11.5}
                          fontWeight={700}
                          fontFamily={CHART.mono}
                          fill={rampInk(item.rating)}
                        >
                          {item.rating}
                        </text>
                        <text
                          x={CELL_X + c * (CELL_W + GAP) + 7}
                          y={y + ROW / 2 + 9}
                          fontSize={8}
                          fontFamily={CHART.sans}
                          fill={rampInk(item.rating)}
                          opacity={0.86}
                        >
                          {item.label.length > 16 ? `${item.label.slice(0, 15)}…` : item.label}
                        </text>
                      </g>
                    ))}

                    <g
                      className={styles.heatCell}
                      tabIndex={0}
                      role="button"
                      aria-label={`Open situation ${sit.id}, total ${sit.total} of 21`}
                      onClick={() => setSelectedId(sit.id)}
                      onFocus={() => setSelectedId(sit.id)}
                    >
                      <rect
                        x={TOTAL_X}
                        y={y + (ROW - CELL_H) / 2}
                        width={TOTAL_W}
                        height={CELL_H}
                        rx={3}
                        fill={sit.total === maxTotal ? "#e7f0fb" : "#f8fafc"}
                        stroke={
                          isSelected
                            ? CHART.accentDeep
                            : sit.total === maxTotal
                              ? CHART.accent
                              : sit.total === minTotal && minTotal !== maxTotal
                                ? CHART.red
                                : CHART.grid
                        }
                        strokeWidth={isSelected ? 1.8 : 1}
                      />
                      <text
                        x={TOTAL_X + TOTAL_W / 2}
                        y={y + ROW / 2 + 3.5}
                        textAnchor="middle"
                        fontSize={12}
                        fontWeight={700}
                        fontFamily={CHART.mono}
                        fill={
                          sit.total === maxTotal
                            ? CHART.accent
                            : sit.total === minTotal && minTotal !== maxTotal
                              ? CHART.red
                              : CHART.ink
                        }
                      >
                        {sit.total}
                      </text>
                    </g>
                  </g>
                );
              })}

              <text
                x={5}
                y={HEAD + ordered.length * ROW + 13}
                fontSize={8.5}
                fontFamily={CHART.mono}
                fontWeight={700}
                fill={CHART.inkFaint}
              >
                RATING
              </text>
              {[1, 2, 3, 4, 5, 6, 7].map((r, i) => (
                <g key={r}>
                  <rect
                    x={CELL_X + i * 22}
                    y={HEAD + ordered.length * ROW + 3}
                    width={20}
                    height={12}
                    rx={2}
                    fill={RATING_RAMP[r]}
                    stroke={r <= 2 ? CHART.grid : "none"}
                  />
                  <text
                    x={CELL_X + i * 22 + 10}
                    y={HEAD + ordered.length * ROW + 12}
                    textAnchor="middle"
                    fontSize={8.5}
                    fontFamily={CHART.mono}
                    fontWeight={700}
                    fill={rampInk(r)}
                  >
                    {r}
                  </text>
                </g>
              ))}
              <text
                x={CELL_X + 7 * 22 + 8}
                y={HEAD + ordered.length * ROW + 12}
                fontSize={8.5}
                fontFamily={CHART.sans}
                fill={CHART.inkSoft}
              >
                1 = Never · 7 = Always
              </text>
            </svg>
          </div>

          {hovered && hover && (
            <div
              className={styles.tooltip}
              style={{
                left: `${((CELL_X + hover.col * (CELL_W + GAP) + CELL_W / 2) / VBW) * 100}%`,
                top: `${((HEAD + hover.row * ROW - 2) / vbh) * 100}%`,
              }}
            >
              <div className={styles.tooltipTitle}>
                Situation {hovered.sit.id} · statement {hover.col + 1}
              </div>
              <div className={styles.tooltipVal}>{hovered.item.scaleLabel}</div>
              <div className={styles.tooltipBody}>&ldquo;{hovered.item.text}&rdquo;</div>
              <span className={styles.tooltipArrow} />
            </div>
          )}
        </div>

        <p className={styles.cardFoot}>{note}</p>
      </div>

      <div className={`${styles.card} ${styles.cardTinted} ${styles.panelZone}`}>
        <span className={styles.scenarioTag}>
          Situation {selected.id} of 8 · {selected.style} {selected.styleName}
        </span>
        <div className={styles.scenarioTitle}>An employee who {selected.employeeCondition}</div>
        <div className={styles.scenarioQuote}>&ldquo;{selected.title}&rdquo;</div>

        {selected.items.map((item) => (
          <div key={item.id} className={styles.scenarioStmt}>
            <span
              className={styles.scenarioSwatch}
              style={{ background: RATING_RAMP[item.rating], color: rampInk(item.rating) }}
            >
              {item.rating}
            </span>
            <span>
              {item.text} <span className={styles.scenarioScale}>({item.scaleLabel})</span>
            </span>
          </div>
        ))}

        <div className={styles.scenarioTotals}>
          <div>
            <div className={styles.cardMeta}>Your response here</div>
            <div className={styles.scenarioTotal}>
              {selected.rank === 1
                ? "Fullest"
                : selected.rank === 8
                  ? "Lightest"
                  : `${selected.rank}${selected.rank === 2 ? "nd" : selected.rank === 3 ? "rd" : "th"} fullest`}
            </div>
          </div>
          <div className={styles.scenarioAside}>
            of the eight situations
            <br />
            typically {selected.mean >= 6.5 ? "always" : selected.mean >= 5.5 ? "almost always" : selected.mean >= 4.5 ? "frequently" : selected.mean >= 3.5 ? "sometimes" : selected.mean >= 2.5 ? "infrequently" : selected.mean >= 1.5 ? "almost never" : "never"}
          </div>
        </div>

        <p className={styles.cardFoot}>
          <strong>What it asks for:</strong> {selected.demand}.
        </p>
      </div>
    </>
  );
}
