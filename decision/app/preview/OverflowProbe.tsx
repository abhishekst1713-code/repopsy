"use client";

// DEVELOPMENT-ONLY layout probe. Measures every rendered .report-page for
// clipped content, blank pages and elements that escape the page box, then
// publishes the result on <body data-layout-report> so a headless browser run
// can read it, and shows it on screen for manual inspection.

import { useEffect, useState } from "react";

interface PageReport {
  page: number;
  section: string;
  overflowPx: number;
  contentOverflowPx: number;
  unusedPx: number;
  escapedElements: string[];
  textLength: number;
  blank: boolean;
}

/** Decorative artwork is deliberately bled past the page edge and clipped. */
const DECORATIVE_TAGS = new Set([
  "svg",
  "path",
  "g",
  "circle",
  "rect",
  "polygon",
  "polyline",
  "line",
  "defs",
  "lineargradient",
  "stop",
  "img",
  "image",
]);

export function OverflowProbe() {
  const [report, setReport] = useState<PageReport[] | null>(null);

  useEffect(() => {
    let cancelled = false;

    const measure = () => {
      const pages = Array.from(
        document.querySelectorAll<HTMLElement>(".report-page")
      );
      const results: PageReport[] = pages.map((pageEl, i) => {
        const pageRect = pageEl.getBoundingClientRect();
        const overflowPx = Math.max(0, pageEl.scrollHeight - pageEl.clientHeight);

        // The flex content column inside each page, where clipping shows up.
        const contentEls = Array.from(
          pageEl.querySelectorAll<HTMLElement>("div")
        ).filter((d) => d.className && /content/i.test(String(d.className)));
        const contentOverflowPx = contentEls.reduce(
          (max, el) => Math.max(max, el.scrollHeight - el.clientHeight),
          0
        );
        // Space a reader sees as blank at the foot of the page.
        const unusedPx = contentEls.reduce(
          (max, el) => Math.max(max, el.clientHeight - el.scrollHeight),
          0
        );

        const escapedElements: string[] = [];
        Array.from(pageEl.querySelectorAll<HTMLElement>("*")).forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) return;
          const tag = el.tagName.toLowerCase();
          if (DECORATIVE_TAGS.has(tag)) return;
          // Only text that a reader would lose counts as clipping.
          const text = (el.textContent || "").trim();
          if (!text) return;
          const bottomOver = r.bottom - pageRect.bottom;
          const rightOver = r.right - pageRect.right;
          if (bottomOver > 2 || rightOver > 2) {
            const cls = String(el.className || "").split(" ")[0];
            escapedElements.push(
              `${tag}${cls ? `.${cls}` : ""} +${Math.round(Math.max(bottomOver, rightOver))}px`
            );
          }
        });

        const textLength = (pageEl.innerText || "").replace(/\s+/g, " ").trim().length;
        const sectionEl = pageEl.querySelector<HTMLElement>('[class*="headerSection"]');
        const section = (sectionEl?.textContent || "").trim();

        return {
          page: i + 1,
          section,
          overflowPx,
          contentOverflowPx,
          unusedPx,
          escapedElements: escapedElements.slice(0, 6),
          textLength,
          blank: textLength < 120,
        };
      });

      if (cancelled) return;
      setReport(results);
      document.body.setAttribute("data-layout-report", JSON.stringify(results));
      document.body.setAttribute("data-layout-pages", String(results.length));
    };

    const run = async () => {
      if (document.fonts && document.fonts.ready) {
        try {
          await document.fonts.ready;
        } catch {
          /* fonts API unavailable */
        }
      }
      // Two frames so SVG text metrics have settled.
      requestAnimationFrame(() => requestAnimationFrame(measure));
    };

    run();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!report) return null;

  const problems = report.filter(
    (r) =>
      r.overflowPx > 2 ||
      r.contentOverflowPx > 2 ||
      r.escapedElements.length > 0 ||
      r.blank
  );

  return (
    <div
      className="no-print"
      style={{
        position: "fixed",
        right: 12,
        bottom: 12,
        zIndex: 9999,
        maxWidth: 380,
        maxHeight: "46vh",
        overflow: "auto",
        background: problems.length ? "#7f1d1d" : "#064e3b",
        color: "#fff",
        borderRadius: 10,
        padding: "10px 13px",
        fontSize: 11.5,
        lineHeight: 1.5,
        boxShadow: "0 10px 30px rgba(0,0,0,.3)",
      }}
    >
      <strong>
        Layout probe — {report.length} pages,{" "}
        {problems.length === 0 ? "no issues" : `${problems.length} with issues`}
      </strong>
      {problems.map((p) => (
        <div key={p.page} style={{ marginTop: 6 }}>
          Page {p.page}: {p.blank ? "BLANK " : ""}
          {p.overflowPx > 2 ? `page +${p.overflowPx}px ` : ""}
          {p.contentOverflowPx > 2 ? `content +${p.contentOverflowPx}px ` : ""}
          {p.escapedElements.length ? p.escapedElements.join(", ") : ""}
        </div>
      ))}
    </div>
  );
}
