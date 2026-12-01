"use client";

import { useEffect, useState } from "react";

interface Row {
  page: number;
  contentH: number;
  boxH: number;
  overflow: number;
  /** Empty space between the last content block and the page footer. */
  gap: number;
  label: string;
}

/**
 * Dev-only layout probe for /report/preview?measure=1.
 *
 * Report pages are a fixed 794x1123 box with `overflow: hidden`, so content
 * that does not fit is clipped silently rather than flowing onto a new page.
 * This measures the real rendered height of each page's content against the
 * box and reports anything that overflows, or any page left suspiciously
 * empty. Results go into a <pre id="fitReport"> so a headless browser can read
 * them straight out of the DOM.
 */
export function FitProbe() {
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    let cancelled = false;

    const measure = async () => {
      if (document.fonts) {
        try {
          await document.fonts.ready;
        } catch {
          /* fonts are best-effort */
        }
      }
      await new Promise((r) => setTimeout(r, 700));
      if (cancelled) return;

      const pages = Array.from(document.querySelectorAll<HTMLElement>(".report-page"));
      const out: Row[] = pages.map((el, i) => {
        const boxH = el.clientHeight;
        const top = el.getBoundingClientRect().top;

        // Deepest rendered bottom edge inside the page, relative to the page.
        let deepest = 0;
        el.querySelectorAll<HTMLElement>("*").forEach((child) => {
          const r = child.getBoundingClientRect();
          if (r.height === 0 && r.width === 0) return;
          deepest = Math.max(deepest, r.bottom - top);
        });

        // A page whose footer is pinned to the bottom always measures "full",
        // so under-fill is found by looking for the slack above the footer.
        // Take the innermost match: every ancestor also contains this text.
        const footer = Array.from(el.querySelectorAll<HTMLElement>("div"))
          .filter((d) => /PAGE \d\d/.test(d.textContent || "") && (d.textContent || "").length < 180)
          .filter((d, _i, all) => !all.some((o) => o !== d && d.contains(o)))
          .pop();

        let gap = 0;
        if (footer) {
          const fTop = footer.getBoundingClientRect().top - top;
          let lastContent = 0;
          const stop = footer;
          el.querySelectorAll<HTMLElement>("*").forEach((child) => {
            if (stop.contains(child) || child.contains(stop)) return;
            const r = child.getBoundingClientRect();
            if (r.height === 0 && r.width === 0) return;
            lastContent = Math.max(lastContent, r.bottom - top);
          });
          gap = Math.round(fTop - lastContent);
        }

        const heading = el.querySelector("h2");
        return {
          page: i + 1,
          contentH: Math.round(deepest),
          boxH,
          overflow: Math.round(Math.max(0, deepest - boxH)),
          gap,
          label: (heading?.textContent || el.textContent || "").trim().slice(0, 46),
        };
      });

      if (!cancelled) setRows(out);
    };

    measure();
    return () => {
      cancelled = true;
    };
  }, []);

  const text = rows
    ? [
        `pages=${rows.length}`,
        ...rows.map(
          (r) =>
            `page=${String(r.page).padStart(2, "0")} content=${String(r.contentH).padStart(4)} box=${r.boxH} overflow=${String(r.overflow).padStart(4)} gapAboveFooter=${String(r.gap).padStart(4)} :: ${r.label}`
        ),
        `worstOverflow=${Math.max(0, ...rows.map((r) => r.overflow))}`,
        `worstGap=${Math.max(0, ...rows.map((r) => r.gap))}`,
        rows.some((r) => r.overflow > 0) ? "RESULT=OVERFLOW" : "RESULT=FITS",
      ].join("\n")
    : "measuring…";

  return (
    <pre
      id="fitReport"
      style={{
        position: "fixed",
        right: 8,
        bottom: 8,
        zIndex: 999,
        maxHeight: "48vh",
        overflow: "auto",
        background: "#0f172a",
        color: "#e2e8f0",
        font: "11px/1.45 ui-monospace, monospace",
        padding: "10px 12px",
        borderRadius: 8,
        margin: 0,
      }}
    >
      {text}
    </pre>
  );
}
