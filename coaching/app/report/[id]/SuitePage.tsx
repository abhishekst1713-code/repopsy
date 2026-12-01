"use client";

import { TOOL_SUITE } from "@/lib/report/toolSuite";
import { CoverWave } from "@/components/report/CoverWave";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { usePagePosition } from "@/components/report/paginator/context";
import styles from "./page.module.css";

/**
 * PAGE 2 -- OUR PSYCHOMETRIC TOOL SUITE (PRESERVED)
 *
 * Carried over unchanged from the shared report layout used across the tool
 * suite, down to the markup and the page.module.css classes it relies on.
 * Deliberately not rebuilt against the new report design system: this page
 * is meant to look identical in every tool's report, so it stays as-is.
 *
 * The only thing taken from the new engine is the page number, read from the
 * paginator rather than hardcoded, so the folio stays correct as the body
 * length changes.
 */
export function SuitePage({ toolName }: { toolName: string }) {
  const { totalPages } = usePagePosition();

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
            <div className={styles.pageHeaderTitle}>{toolName}</div>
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
            Infopace&apos;s psychometric tools help individuals and teams understand how they manage, lead, sell,
            negotiate and decide. Each tool focuses on one area of workplace behaviour. The suite includes the
            following nine tools:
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
              const isCurrent = tool.slug === "coaching";
              return (
                <div key={tool.slug} className={`${styles.suiteRow} ${isCurrent ? styles.suiteRowCurrent : ""}`}>
                  <div className={styles.suiteBar} style={{ backgroundColor: tool.color }} />
                  <div className={styles.suiteBody}>
                    <div className={styles.suiteHeader}>
                      <span className={styles.suiteName}>{tool.name}</span>
                      {isCurrent && <span className={`${styles.suiteTag} mono`}>This report</span>}
                    </div>
                    <p className={styles.suiteDesc}>{tool.description}</p>
                    <div className={styles.suiteMeta}>{tool.meta}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className={styles.pageFooter} style={{ marginTop: "auto", paddingTop: "8px" }}>
          <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
          <div className={`${styles.pageFooterNum} mono`}>PAGE 02 / {String(totalPages).padStart(2, "0")}</div>
        </div>
      </div>
    </section>
  );
}
