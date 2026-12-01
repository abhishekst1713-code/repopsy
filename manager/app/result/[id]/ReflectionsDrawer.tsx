"use client";

import { useEffect, useState } from "react";
import { ReflectionsSection } from "./ReflectionsSection";
import styles from "./dashboard.module.css";

interface ReflectionsData {
  learning?: string[];
  keep?: string[];
  stop?: string[];
}

interface ReflectionsDrawerProps {
  id: string;
  initialReflections: ReflectionsData | null;
}

/**
 * Trigger button plus a side drawer that holds the existing reflections form.
 * The form, its fields, its optionality and its save path are untouched — this
 * only moves it off the dashboard and behind a button.
 */
export function ReflectionsDrawer({ id, initialReflections }: ReflectionsDrawerProps) {
  const [open, setOpen] = useState(false);

  const hasSaved = Boolean(
    initialReflections &&
      [
        ...(initialReflections.learning || []),
        ...(initialReflections.keep || []),
        ...(initialReflections.stop || []),
      ].some((s) => typeof s === "string" && s.trim().length > 0)
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={`${styles.secondary} ${hasSaved ? styles.secondarySaved : ""}`}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        {hasSaved && <span className={styles.savedDot} aria-hidden="true" />}
        {hasSaved ? "Reflections saved — edit" : "Add reflections (optional)"}
      </button>

      {open && (
        <div
          className={styles.drawerOverlay}
          role="dialog"
          aria-modal="true"
          aria-label="Add your reflections"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className={styles.drawerPanel}>
            <div className={styles.drawerHead}>
              <span className={styles.drawerTitle}>Your reflections</span>
              <button
                type="button"
                className={styles.drawerClose}
                onClick={() => setOpen(false)}
                aria-label="Close reflections"
              >
                ×
              </button>
            </div>
            <div className={styles.drawerScroll}>
              <ReflectionsSection id={id} initialReflections={initialReflections} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
