// SHARED CLOSING PAGE — identical across all 9 psychometric tools. Do not edit; copy from the reference tool only.

import React from "react";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import styles from "./closing.module.css";

interface ClosingPageProps {
  pageNumber: number;
  totalPages: number;
  toolName: string;
}

export function AboutInfopacePage({ pageNumber, totalPages }: ClosingPageProps) {
  return (
    <section className={`report-page ${styles.page}`}>
      <div className={styles.aboutTopContent}>
        <div style={{ marginBottom: "12px" }}>
          <InfopaceLogo height={30} width={70} />
        </div>

        <h2 className={`${styles.pageHeading} serif`} style={{ fontSize: "28px", marginBottom: "8px" }}>
          About <span style={{ color: "#1a56db" }}>Infopace</span>
        </h2>

        <div className={styles.aboutIntroText}>
          <p>
            Infopace Management Pvt. Ltd is a Bengaluru-based strategic change management and business transformation company established in 1999, providing advisory and technology-driven solutions that help businesses improve operational efficiency, accelerate growth and adapt to changing market conditions.
          </p>
          <p>
            Our approach combines deep sector expertise with data-driven methodology — every engagement begins with understanding the specific operational and market context a client is working within, rather than applying a generic playbook. This is the same philosophy behind our psychometric tools: structured and built to reflect the individual, not a template.
          </p>
        </div>

        <div className={styles.aboutSectionTitle}>What We Do</div>
        <div className={styles.servicesGrid}>
          <div className={styles.serviceCol}>
            {[
              "Growth Acceleration Partner",
              "Global Capabilities Center",
              "Strategic Change Management",
              "Strategic Investment and Funding",
              "Data Analytics Solutions",
              "Digital Transformation",
            ].map((s) => (
              <div key={s} className={styles.serviceItem}>
                <div className={styles.serviceDot} />
                <span>{s}</span>
              </div>
            ))}
          </div>
          <div className={styles.serviceCol}>
            {[
              "AI-Enabled Solutions",
              "Enabling the Entrepreneurial Ecosystem",
              "Go To Market Strategy and Research",
              "Market Access and Readiness",
              "Pivoting and Repurposing Businesses",
              "Radical Innovation",
            ].map((s) => (
              <div key={s} className={styles.serviceItem}>
                <div className={styles.serviceDot} />
                <span>{s}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.aboutSectionTitle} style={{ marginTop: "8px" }}>Industries We Serve</div>
        <div className={styles.chipsWrapper} style={{ marginBottom: "8px" }}>
          {[
            "Automobile",
            "Education",
            "Health Care",
            "ITES",
            "Information Technology",
            "Manufacturing",
            "Retail",
            "Telecom",
            "Energy",
            "NGO",
            "Food Processing",
            "Agritech",
            "Aerospace",
            "Semiconductor",
            "ESDM",
          ].map((ind) => (
            <span key={ind} className={styles.chip}>
              {ind}
            </span>
          ))}
        </div>

        <div className={styles.statsRow} style={{ marginBottom: "14px" }}>
          <div className={styles.statBox}>
            <div className={`${styles.statNumber} mono`}>200+</div>
            <div className={styles.statLabel}>Specialists, avg. 7 years expertise</div>
          </div>
          <div className={styles.statBox}>
            <div className={`${styles.statNumber} mono`}>850+</div>
            <div className={styles.statLabel}>Long-lasting client partnerships</div>
          </div>
          <div className={styles.statBox}>
            <div className={`${styles.statNumber} mono`}>7000+</div>
            <div className={styles.statLabel}>Projects in business transformation</div>
          </div>
        </div>
      </div>

      {/* Full-bleed building photo band */}
      <div className={styles.buildingPhotoBand}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/report-assets/about-building.jpg"
          alt="Infopace Building"
          width={794}
          height={494}
          style={{
            width: "794px",
            height: "494px",
            display: "block",
            marginTop: "-70px",
          }}
        />
      </div>

      {/* Footer */}
      <div className={styles.aboutPageFooter}>
        <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
        <div className={`${styles.pageFooterNum} mono`}>
          PAGE {String(pageNumber).padStart(2, "0")} / {String(totalPages).padStart(2, "0")}
        </div>
      </div>
    </section>
  );
}
