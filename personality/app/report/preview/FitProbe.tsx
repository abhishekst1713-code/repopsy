"use client";

import { useEffect, useState } from "react";

interface Row {
  page: number;
  contentH: number;
  boxH: number;
  overflow: number;
  /** Empty space between the last content block and the page footer. */
  gap: number;
  /** Largest empty band anywhere between content blocks. */
  hole: number;
  /** Pages whose whitespace is deliberate (cover, closing) are not judged. */
  free: boolean;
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
      await new Promise((r) => setTimeout(r, 600));
      if (cancelled) return;

      const pages = Array.from(document.querySelectorAll<HTMLElement>(".report-page"));
      const out: Row[] = pages.map((el, i) => {
        const boxH = el.clientHeight;
        // Deepest rendered bottom edge inside the page, relative to the page's
        // CONTENT box. clientHeight excludes borders, so the origin has to skip
        // them too (clientTop) -- the cover page has a 1px border and otherwise
        // reports a phantom 1px overflow on every run.
        const top = el.getBoundingClientRect().top + el.clientTop;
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
          .filter((d) => /PAGE \d\d/.test(d.textContent || "") && (d.textContent || "").length < 160)
          .filter((d, _i, all) => !all.some((o) => o !== d && d.contains(o)))
          .pop();
        let gap = 0;
        let hole = 0;
        if (footer) {
          const fTop = footer.getBoundingClientRect().top - top;
          // Only leaf elements count as content here. The body column is a
          // flex row stretched to fill the page, so its own bottom edge always
          // sits just above the footer; counting containers would report every
          // page as full and hide genuine under-fill.
          const spans: [number, number][] = [];
          el.querySelectorAll<HTMLElement>("*").forEach((child) => {
            if (footer.contains(child) || child.contains(footer)) return;
            if (child.childElementCount > 0) return;
            const r = child.getBoundingClientRect();
            if (r.height === 0 && r.width === 0) return;
            const b = r.bottom - top;
            if (b <= fTop + 1) spans.push([r.top - top, b]);
          });

          const lastContent = spans.reduce((m, sp) => Math.max(m, sp[1]), 0);
          gap = Math.round(fTop - lastContent);

          // A page whose closing panel is pinned to the bottom reports a tiny
          // `gap` however empty its middle is, so also find the largest band of
          // whitespace between content blocks. Merge the leaf spans into solid
          // runs, then measure the biggest hole between consecutive runs.
          spans.sort((p, q) => p[0] - q[0]);
          const merged: [number, number][] = [];
          for (const sp of spans) {
            const last = merged[merged.length - 1];
            if (last && sp[0] <= last[1]) last[1] = Math.max(last[1], sp[1]);
            else merged.push([sp[0], sp[1]]);
          }
          for (let i = 1; i < merged.length; i++) {
            hole = Math.max(hole, Math.round(merged[i][0] - merged[i - 1][1]));
          }
          hole = Math.max(hole, gap);
        }

        const heading = el.querySelector("h2");
        return {
          page: i + 1,
          contentH: Math.round(deepest),
          boxH,
          overflow: Math.round(deepest - boxH),
          gap,
          hole,
          free: el.getAttribute("data-fit") === "free",
          label: (heading?.textContent || el.textContent || "").trim().slice(0, 44),
        };
      });
      if (!cancelled) setRows(out);
    };

    measure();
    return () => {
      cancelled = true;
    };
  }, []);

  // Clipping is a hard failure anywhere. Under-fill is only meaningful on
  // pages meant to be dense, so the cover and the closing page sit it out.
  // Content on the middle pages is generated and varies in length between
  // profiles, so the threshold is set to catch a page that reads as broken,
  // not to demand a full page in every case -- squeezing for that would risk
  // clipping on the longest profiles, which is the worse failure.
  const SPARSE_AT = 240;
  const worst = rows ? Math.max(...rows.map((r) => r.overflow)) : 0;
  const slack = rows ? Math.max(0, ...rows.filter((r) => !r.free).map((r) => r.hole)) : 0;

  return (
    <div
      className="no-print"
      style={{
        position: "fixed",
        right: 12,
        bottom: 12,
        zIndex: 999,
        background: "#0f172a",
        color: "#e2e8f0",
        padding: "10px 14px",
        borderRadius: 8,
        fontFamily: "monospace",
        fontSize: 11,
        maxHeight: "60vh",
        overflow: "auto",
        boxShadow: "0 8px 30px rgba(0,0,0,.35)",
      }}
    >
      <pre id="fitReport" style={{ margin: 0 }}>
        {rows === null
          ? "FIT: measuring…"
          : [
              `FIT: ${rows.length} pages, worst overflow ${worst}px, worst hole ${slack}px — ${
                worst > 0 || slack > SPARSE_AT ? "FAIL" : "OK"
              }`,
              ...rows.map(
                (r) =>
                  `p${String(r.page).padStart(2, "0")} box=${r.boxH} over=${String(r.overflow).padStart(5)} gap=${String(r.gap).padStart(4)} hole=${String(r.hole).padStart(4)} ${
                    r.overflow > 0 ? "CLIPPED" : r.free ? "free" : r.hole > SPARSE_AT ? "SPARSE" : "ok"
                  }  ${r.label}`
              ),
            ].join("\n")}
      </pre>
    </div>
  );
}
