// SHARED CLOSING PAGE — identical across all 9 psychometric tools. Do not edit; copy from the reference tool only.

import React from "react";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import styles from "./closing.module.css";

interface ClosingPageProps {
  pageNumber: number;
  totalPages: number;
  toolName: string;
}

export function DisclaimerPage({ pageNumber, totalPages, toolName }: ClosingPageProps) {
  return (
    <section className={`report-page ${styles.page}`}>
      <div
        className={styles.pageInner}
        style={{
          padding: "16mm 16mm 12mm",
          display: "flex",
          flexDirection: "column",
          height: "100%",
        }}
      >
        <div className={styles.pageHeader}>
          <InfopaceLogo height={30} width={70} />
          <div className={styles.pageHeaderTitle}>{toolName}</div>
        </div>

        <div style={{ margin: "14px 0" }}>
          <div
            className={`${styles.eyebrow} mono`}
            style={{
              fontSize: "10px",
              color: "#1a56db",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: ".12em",
              marginBottom: "4px",
            }}
          >
            Legal &amp; Compliance
          </div>
          <h2
            className="serif"
            style={{
              fontSize: "24px",
              fontWeight: 700,
              color: "#061228",
              marginBottom: "4px",
            }}
          >
            Disclaimer, Privacy and Terms
          </h2>
        </div>

        <div className={styles.termsCardsWrapper}>
          <div className={styles.termsCardRow}>
            <div className={styles.termsIcon} style={{ background: "#eff6ff", color: "#1d4ed8" }}>
              ⚖
            </div>
            <div className={styles.termsBody}>
              <div className={`${styles.termsTitle} serif`}>Disclaimer</div>
              <div className={styles.termsText}>
                <p>
                  This report has been generated based on the responses submitted by the participant during the exercise. It is designed solely as a self-awareness and professional development tool and should not be used as the definitive or sole factor in high-stakes personnel decisions.
                </p>
                <p>
                  Infopace Management Pvt. Ltd. makes no warranties, expressed or implied, regarding the predictive accuracy of the exercise for specific job performance or business outcomes. The findings should be interpreted in combination with other qualitative and quantitative evaluations.
                </p>
              </div>
            </div>
          </div>

          <div className={styles.termsCardRow}>
            <div className={styles.termsIcon} style={{ background: "#ecfdf5", color: "#047857" }}>
              🔒
            </div>
            <div className={styles.termsBody}>
              <div className={`${styles.termsTitle} serif`}>Privacy Policy</div>
              <div className={styles.termsText}>
                <p>
                  All information shared during the exercise is handled with confidentiality and used solely for generating personalized profile reports and improving the quality of the psychometric platform.
                </p>
                <p>
                  User data is processed securely and is not shared with third parties without consent, except where required by applicable law.
                </p>
              </div>
            </div>
          </div>

          <div className={styles.termsCardRow}>
            <div className={styles.termsIcon} style={{ background: "#eff6ff", color: "#1d4ed8" }}>
              📄
            </div>
            <div className={styles.termsBody}>
              <div className={`${styles.termsTitle} serif`}>Terms and Conditions</div>
              <div className={styles.termsText}>
                <p>
                  By using Infopace&apos;s psychometric tools, users acknowledge that the exercise results are generated based on the information they provide and the evaluation methodology. The reports are intended to support decision-making and should not be considered a substitute for professional legal, financial, or business advice.
                </p>
                <p>
                  Users are responsible for ensuring the accuracy of the information submitted and for any decisions or actions taken based on the report. Infopace does not guarantee specific outcomes.
                </p>
                <p>
                  All psychometric content, methodologies, reports, and related intellectual property remain the exclusive property of Infopace and may not be copied, reproduced, modified, or distributed without prior written consent.
                </p>
              </div>
            </div>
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
