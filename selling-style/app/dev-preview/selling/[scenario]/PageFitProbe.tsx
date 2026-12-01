"use client";

// Measures how much vertical room each report page actually needs, and writes
// the result into the DOM so a headless browser run (chrome --headless
// --dump-dom) can read it without a CDP session.
//
// Why this is needed: .page is a hard 794x1123px box with overflow hidden. A
// section that grows past the footer clips silently — it looks correct in the
// component source and only appears in the exported PDF.
//
// How it measures: the content area is a top-aligned column flex box that is
// stretched to fill the page, so scrollHeight and clientHeight both just report
// the stretched box. The real requirement is the bottom edge of the last child
// relative to the top of the content area — that stays accurate whether the
// content is short (leaving slack) or too tall (overflowing).
//
// Renders only on the dev-preview route, never in the real report.
import { useEffect, useState } from "react";

interface Row {
  page: number;
  /** Height the content actually needs. */
  needed: number;
  /** Height available inside the page box. */
  available: number;
  /** available - needed. Negative means the page clips. */
  slack: number;
  /** Horizontal overflow of the page box, in px. The box hides both axes. */
  wide: number;
}

export function PageFitProbe({ pattern }: { pattern: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    const measure = () => {
      const pages = Array.from(document.querySelectorAll<HTMLElement>(".report-page"));

      const measured: Row[] = pages.map((page, i) => {
        // The scrollable/stretched content area differs by page template.
        const content =
          page.querySelector<HTMLElement>("[class*='pageContent']") ??
          page.querySelector<HTMLElement>("[class*='suitePageInner']") ??
          page.querySelector<HTMLElement>("[class*='aboutTopContent']") ??
          page;

        const children = Array.from(content.children) as HTMLElement[];
        const contentRect = content.getBoundingClientRect();
        const available = content.clientHeight;

        let needed = 0;
        if (children.length > 0) {
          const bottom = Math.max(
            ...children.map((c) => c.getBoundingClientRect().bottom)
          );
          needed = Math.round(bottom - contentRect.top);
        }

        // Also catch anything overflowing the page box itself (absolutely
        // positioned art, oversized images on the preserved pages).
        const pageOverflow = Math.max(0, page.scrollHeight - page.clientHeight);

        const slack = Math.round(available - needed) - pageOverflow;

        // The page box hides horizontal overflow too, so an unbreakable string
        // in a narrow column would be cut off rather than wrapped. Measure the
        // content container only: scanning every descendant also flags the
        // elements that are SUPPOSED to clip (text-overflow: ellipsis cells)
        // and the decorative wave art that deliberately bleeds off the page.
        const wide = Math.max(0, content.scrollWidth - content.clientWidth);

        return { page: i + 1, needed, available: Math.round(available), slack, wide };
      });

      setRows(measured);
    };

    // Text metrics change once the webfonts land, and that is what decides
    // whether a page overflows — so measure after fonts are ready.
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(measure)));
    } else {
      requestAnimationFrame(measure);
    }
  }, []);

  if (!rows) {
    return <div id="page-fit-probe" data-state="measuring" className="no-print" />;
  }

  const worstSlack = rows.reduce((min, r) => Math.min(min, r.slack), Number.POSITIVE_INFINITY);
  const offenders = rows.filter((r) => r.slack < 0 || r.wide > 1);
  const fits = offenders.length === 0;

  return (
    <div
      id="page-fit-probe"
      data-state="done"
      data-pattern={pattern}
      data-pages={rows.length}
      data-worst-slack={worstSlack}
      data-verdict={fits ? "FIT" : "OVERFLOW"}
      className="no-print"
      style={{
        maxWidth: 794,
        margin: "0 auto 60px",
        padding: 20,
        background: "#fff",
        border: "2px solid " + (fits ? "#15803d" : "#b91c1c"),
        borderRadius: 10,
        fontFamily: "monospace",
        fontSize: 12,
        lineHeight: 1.7,
      }}
    >
      <strong>
        PAGE-FIT {fits ? "FIT" : "OVERFLOW"} · pattern {pattern} · {rows.length} pages · tightest
        slack {worstSlack}px
      </strong>
      <div style={{ marginTop: 8 }}>
        {rows.map((r) => (
          <div key={r.page} style={{ color: r.slack < 0 ? "#b91c1c" : "#334155" }}>
            page {String(r.page).padStart(2, "0")}: needs {r.needed}px of {r.available}px, slack{" "}
            {r.slack}px, wide {r.wide}px{r.slack < 0 ? " — OVERFLOW" : ""}
            {r.wide > 1 ? " — WIDE" : ""}
          </div>
        ))}
      </div>
      {offenders.length > 0 && (
        <div style={{ marginTop: 8, color: "#b91c1c" }}>
          OFFENDING_PAGES={offenders.map((o) => o.page).join(",")}
        </div>
      )}
    </div>
  );
}
