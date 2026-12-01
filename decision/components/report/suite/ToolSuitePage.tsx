// SHARED TOOL-SUITE PAGE — identical across all 9 psychometric tools. Do not edit; copy from the reference tool only.

import React from "react";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { CoverWave } from "@/components/report/CoverWave";
import { TOOL_SUITE } from "@/lib/report/toolSuite";
import styles from "./ToolSuitePage.module.css";

export interface ReadingGuideItem {
  page: number;
  label: string;
}

export interface ToolSuitePageProps {
  currentSlug: string;
  readingGuide: ReadingGuideItem[];
  pageNumber?: number;
  totalPages: number;
}

export function ToolSuitePage({
  currentSlug,
  readingGuide,
  pageNumber = 2,
  totalPages,
}: ToolSuitePageProps) {
  const currentTool = TOOL_SUITE.find(
    (t) => t.slug === currentSlug || (t.slug === "decision" && currentSlug === "decision-making")
  );
  const headerTitle = currentTool ? currentTool.name.toUpperCase() : "PSYCHOMETRIC TOOL SUITE";

  return (
    <section className={`report-page ${styles.page}`}>
      <div className={styles.closingWaveTopRight}>
        <div className={styles.closingWaveInner}>
          <CoverWave width={760} height={480} />
        </div>
      </div>

      <div className={styles.suitePageInner}>
        <div>
          <div className={styles.pageHeader} style={{ marginBottom: "14px" }}>
            <InfopaceLogo height={30} width={70} />
            <div className={styles.pageHeaderTitle}>{headerTitle}</div>
          </div>

          <div
            className={`${styles.eyebrow} mono`}
            style={{
              fontSize: "11px",
              letterSpacing: ".16em",
              textTransform: "uppercase",
              color: "#1a56db",
              fontWeight: 600,
              marginBottom: "4px",
            }}
          >
            Company overview
          </div>

          <h2
            className={`${styles.pageHeading} serif`}
            style={{ fontSize: "28px", fontWeight: 700, color: "#061228", marginBottom: "6px" }}
          >
            Our Psychometric Tool Suite
          </h2>

          <p
            style={{
              fontSize: "11px",
              color: "#334155",
              lineHeight: 1.55,
              marginBottom: "8px",
              textAlign: "left",
            }}
          >
            Infopace&apos;s psychometric tools help individuals and teams understand how they manage, lead, sell, negotiate and decide. Each tool focuses on one area of workplace behaviour. The suite includes the following nine tools:
          </p>

          <div
            className="mono"
            style={{
              fontSize: "9.5px",
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "#94a3b8",
              fontWeight: 700,
              marginBottom: "4px",
            }}
          >
            The suite
          </div>

          <div className={styles.suiteList}>
            {TOOL_SUITE.map((tool) => {
              const isCurrent =
                tool.slug === currentSlug ||
                (tool.slug === "decision" && (currentSlug === "decision-making" || currentSlug === "decision"));
              return (
                <div
                  key={tool.slug}
                  className={`${styles.suiteRow} ${isCurrent ? styles.suiteRowCurrent : ""}`}
                >
                  <div
                    className={styles.suiteBar}
                    style={{ backgroundColor: tool.color }}
                  />
                  <div className={styles.suiteBody}>
                    <div className={styles.suiteHeader}>
                      <span className={styles.suiteName}>{tool.name}</span>
                      {isCurrent && (
                        <span className={`${styles.suiteTag} mono`}>This report</span>
                      )}
                    </div>
                    <p className={styles.suiteDesc}>{tool.description}</p>
                    <div className={styles.suiteMeta}>{tool.meta}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* How to read this report box */}
        <div className={styles.suiteTocBox}>
          <div className={styles.suiteTocTitle}>How to read this report</div>
          <div className={styles.suiteTocList}>
            {readingGuide.map((item, guideIdx) => (
              <div key={`guide-${guideIdx}-${item.page}`} className={styles.suiteTocItem}>
                <span className={styles.suiteTocPage}>
                  PAGE {String(item.page).padStart(2, "0")}
                </span>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.pageFooter} style={{ marginTop: "auto", paddingTop: "8px" }}>
          <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
          <div className={`${styles.pageFooterNum} mono`}>
            PAGE {String(pageNumber).padStart(2, "0")} / {String(totalPages).padStart(2, "0")}
          </div>
        </div>
      </div>
    </section>
  );
}
