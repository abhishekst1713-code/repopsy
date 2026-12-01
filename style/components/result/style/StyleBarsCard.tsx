"use client";

// Four-style distribution — the dashboard's main comparison card.
//
// One series of four magnitudes, so one hue at two steps: brand blue for the
// highest score(s), a recessive step of the same hue for the rest. The
// emphasis is restated by the chip inside the bar and by the value at the end
// of every row, so nothing depends on colour alone.
//
// The axis starts at 6 because six statements rated 1–7 cannot total less;
// the baseline tick says so rather than implying an unreachable zero.
import React, { useState } from "react";
import type { StylePoint } from "@/lib/style/dashboard";
import { CHART, barPath } from "@/components/report/style/chartTokens";
import styles from "@/app/result/[id]/dashboard.module.css";

interface Props {
  points: StylePoint[];
  note: string;
}

const MIN = 6;
const MAX = 42;
const TICKS = [6, 12, 18, 24, 30, 36, 42];
const VBW = 560;
const ROW = 38;
const LABEL_W = 152;
const VALUE_W = 56;
const AXIS = 20;

export function StyleBarsCard({ points, note }: Props) {
  const [active, setActive] = useState<number | null>(null);

  const plotX = LABEL_W;
  const plotW = VBW - LABEL_W - VALUE_W;
  const vbh = points.length * ROW + AXIS;
  const xFor = (v: number) => plotX + ((v - MIN) / (MAX - MIN)) * plotW;

  return (
    <div className={styles.card}>
      <div className={styles.cardHead}>
        <div>
          <div className={styles.cardEyebrow}>Style breakdown</div>
          <h2 className={styles.cardTitle}>Four leadership styles</h2>
        </div>
        <span className={styles.cardMeta}>out of 42</span>
      </div>

      <div className={`${styles.chartWrap} ${styles.barsCap} ${styles.centreBody}`}>
        <div className={styles.chartScroll}>
          <svg
            className={styles.chartSvg}
            viewBox={`0 0 ${VBW} ${vbh}`}
            role="img"
            aria-label="Horizontal bar chart comparing the four leadership style scores on a 6 to 42 scale"
          >
            {TICKS.map((t) => (
              <line
                key={t}
                x1={xFor(t)}
                y1={2}
                x2={xFor(t)}
                y2={points.length * ROW - 4}
                stroke={t === MIN ? CHART.axis : CHART.grid}
                strokeWidth={1}
              />
            ))}

            {points.map((p, i) => {
              const y = i * ROW;
              const barH = 17;
              const barY = y + (ROW - barH) / 2 - 2;
              const w = Math.max(2, xFor(p.score) - plotX);
              return (
                <g
                  key={p.code}
                  className={styles.hitRow}
                  tabIndex={0}
                  role="button"
                  aria-label={`${p.displayName} ${p.name}, ${p.score} out of 42, rank ${p.rank} of 4`}
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                >
                  <rect x={0} y={y} width={VBW} height={ROW - 2} fill="transparent" rx={6} />
                  <text
                    x={0}
                    y={barY + barH / 2 + 4}
                    fontSize={13}
                    fontFamily={CHART.sans}
                    fontWeight={p.isTop ? 700 : 500}
                    fill={p.isTop ? CHART.inkStrong : CHART.inkMid}
                  >
                    {p.displayName} · {p.name}
                  </text>
                  <path
                    d={barPath(plotX, barY, w, barH)}
                    fill={p.isTop ? CHART.accent : CHART.series}
                    opacity={active === i ? 0.86 : 1}
                  />
                  {(p.isTop || p.isSecondary) && w > 92 && (
                    <text
                      x={plotX + w - 8}
                      y={barY + barH / 2 + 3.4}
                      textAnchor="end"
                      fontSize={9}
                      fontFamily={CHART.mono}
                      fontWeight={700}
                      letterSpacing="0.08em"
                      fill={p.isTop ? "#ffffff" : "#0f2b4a"}
                    >
                      {p.isTop ? "HIGHEST" : "SECONDARY"}
                    </text>
                  )}
                  <text
                    x={VBW}
                    y={barY + barH / 2 + 4}
                    textAnchor="end"
                    fontSize={12.5}
                    fontFamily={CHART.mono}
                    fontWeight={p.isTop ? 700 : 500}
                    fill={p.isTop ? CHART.inkStrong : CHART.inkSoft}
                  >
                    {p.score}/42
                  </text>
                </g>
              );
            })}

            {TICKS.map((t) => (
              <text
                key={`t${t}`}
                x={xFor(t)}
                y={points.length * ROW + 11}
                textAnchor={t === MIN ? "start" : t === MAX ? "end" : "middle"}
                fontSize={9.5}
                fontFamily={CHART.mono}
                fill={CHART.inkFaint}
              >
                {t === MIN ? "6 (min)" : t}
              </text>
            ))}
          </svg>
        </div>

        {active !== null && (
          <div
            className={styles.tooltip}
            style={{
              left: `${(xFor(points[active].score) / VBW) * 100}%`,
              top: `${((active * ROW + 4) / vbh) * 100}%`,
            }}
          >
            <div className={styles.tooltipTitle}>
              {points[active].displayName} · {points[active].name}
            </div>
            <div className={styles.tooltipVal}>
              {points[active].score} of a possible 42
            </div>
            <div className={styles.tooltipBody}>
              Situations {points[active].situationIds.join(" & ")} ·{" "}
              {points[active].direction === "high" ? "high direction" : "low direction"},{" "}
              {points[active].support === "high" ? "high support" : "low support"}
            </div>
            <span className={styles.tooltipArrow} />
          </div>
        )}
      </div>

      <p className={styles.cardFoot}>{note}</p>
    </div>
  );
}
