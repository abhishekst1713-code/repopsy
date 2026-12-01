"use client";

import { useSectionPages } from "@/components/report/paginator/context";
import styles from "./report.module.css";

export interface TocEntry {
  part: string;
  title: string;
  note: string;
  sectionId: string;
}

/**
 * The contents list reads page numbers out of the paginator rather than
 * being told them: which page a section opens on is only known after every
 * preceding block has been measured, so this has to resolve at render time
 * inside the paginator's tree.
 */
export function ReportToc({ entries }: { entries: TocEntry[] }) {
  const pages = useSectionPages();

  return (
    <div>
      {entries.map((entry) => {
        const page = pages[entry.sectionId];
        return (
          <div className={styles.tocRow} key={entry.sectionId}>
            <span className={`${styles.tocPart} mono`}>{entry.part}</span>
            <span>
              <span className={styles.tocTitle}>{entry.title}</span>
              <div className={styles.tocNote}>{entry.note}</div>
            </span>
            <span className={`${styles.tocPage} mono`}>
              {page ? String(page).padStart(2, "0") : "—"}
            </span>
          </div>
        );
      })}
    </div>
  );
}
