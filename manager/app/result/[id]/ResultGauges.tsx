"use client";

import styles from "./page.module.css";
import { MORE_EFFECTIVE_STYLES, LESS_EFFECTIVE_STYLES } from "@/lib/manager/styles";

interface StyleScoreData {
  name: string;
  row: number;
  raw: number;
  final: number;
  isDominant: boolean;
  effectiveness: "more" | "less";
}

interface ResultGaugesProps {
  stylesData: StyleScoreData[];
}

export function ResultGauges({ stylesData }: ResultGaugesProps) {
  const minVal = -4;
  const maxVal = 11;
  const range = maxVal - minVal; // 15
  const zeroPct = ((0 - minVal) / range) * 100; // 26.6667%

  const moreEffective = stylesData.filter((s) =>
    (MORE_EFFECTIVE_STYLES as readonly string[]).includes(s.name)
  );
  const lessEffective = stylesData.filter((s) =>
    (LESS_EFFECTIVE_STYLES as readonly string[]).includes(s.name)
  );

  const renderGauge = (item: StyleScoreData) => {
    const val = item.final;
    let barLeft = zeroPct;
    let barWidth = 0;

    if (val >= 0) {
      barLeft = zeroPct;
      barWidth = (val / range) * 100;
    } else {
      const leftVal = ((val - minVal) / range) * 100;
      barLeft = leftVal;
      barWidth = (Math.abs(val) / range) * 100;
    }

    return (
      <div key={item.name} className={styles.gaugeRow}>
        <div className={styles.gaugeLabelCol}>
          <span
            className={`${styles.styleName} ${
              item.isDominant ? styles.dominantStyleName : ""
            }`}
          >
            {item.name}
          </span>
          {item.isDominant && (
            <span className={styles.dominantTag}>Dominant</span>
          )}
        </div>

        <div className={styles.gaugeTrackContainer}>
          <div className={styles.gaugeTrack}>
            {/* Ticks from -4 to 11 */}
            {Array.from({ length: 16 }, (_, i) => {
              const tickVal = minVal + i;
              const tickPct = (i / range) * 100;
              const isZero = tickVal === 0;
              return (
                <div
                  key={tickVal}
                  className={`${styles.tick} ${isZero ? styles.zeroTick : ""}`}
                  style={{ left: `${tickPct}%` }}
                />
              );
            })}

            {/* Zero line */}
            <div
              className={styles.zeroLine}
              style={{ left: `${zeroPct}%` }}
            />

            {/* Filled bar */}
            <div
              className={`${styles.gaugeBar} ${
                item.isDominant ? styles.dominantBar : styles.regularBar
              }`}
              style={{
                left: `${barLeft}%`,
                width: `${barWidth}%`,
              }}
            />
          </div>
        </div>

        <div className={styles.gaugeScoreCol}>
          <span
            className={`${styles.scoreNumber} data-mono ${
              item.isDominant ? styles.dominantScore : ""
            }`}
          >
            {val > 0 ? `+${val}` : val}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className={styles.gaugesContainer}>
      {/* Shared Scale Axis Header */}
      <div className={styles.scaleHeader}>
        <div className={styles.gaugeLabelCol} />
        <div className={styles.scaleAxis}>
          {Array.from({ length: 16 }, (_, i) => {
            const tickVal = minVal + i;
            const tickPct = (i / range) * 100;
            const showLabel = tickVal % 2 === 0 || tickVal === 0 || tickVal === -4 || tickVal === 11;
            return (
              <span
                key={tickVal}
                className={`${styles.scaleNum} data-mono ${
                  tickVal === 0 ? styles.scaleZero : ""
                }`}
                style={{ left: `${tickPct}%` }}
              >
                {showLabel ? tickVal : ""}
              </span>
            );
          })}
        </div>
        <div className={styles.gaugeScoreCol} />
      </div>

      {/* More effective styles */}
      <div className={styles.groupBlock}>
        <h3 className={styles.groupTitle}>More Effective Styles</h3>
        <div className={styles.groupGauges}>{moreEffective.map(renderGauge)}</div>
      </div>

      {/* Less effective styles */}
      <div className={styles.groupBlock} style={{ marginTop: "24px" }}>
        <h3 className={styles.groupTitle}>Less Effective Styles</h3>
        <div className={styles.groupGauges}>{lessEffective.map(renderGauge)}</div>
      </div>
    </div>
  );
}
