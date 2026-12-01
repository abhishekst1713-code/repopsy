"use client";

import React, { ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { PagePositionContext, SectionPagesContext } from "./context";
import styles from "./paginator.module.css";

/**
 * A block that flows: the paginator measures it and packs as many as will
 * genuinely fit onto each page. This is the whole point of the module --
 * the previous report estimated block heights from character counts and
 * then padded every estimate by 25%, which left a quarter of most pages
 * blank. Heights here are read off the real DOM, after webfonts settle, so
 * a page is full when it is actually full.
 */
export interface FlowItem {
  kind: "flow";
  id: string;
  node: ReactNode;
  /** Blocks sharing a group are one logical card; a split shows a continuation strip. */
  group?: string;
  /** Label for that continuation strip, e.g. "Case 2 - Sally". */
  groupLabel?: string;
  /** Do not strand this block at the foot of a page without the one after it. */
  keepWithNext?: boolean;
  /** Force a fresh page before this block -- used so every Part opens one. */
  startsPage?: boolean;
  /** Registers this block's page number under this id for the contents list. */
  sectionId?: string;
}

/** A block that always occupies a whole page of its own. */
export interface PageItem {
  kind: "page";
  id: string;
  node: ReactNode;
  /** Renders edge-to-edge with no running header/footer (cover, thank-you). */
  bare?: boolean;
  sectionId?: string;
}

export type ReportItem = FlowItem | PageItem;

export interface ReportPaginatorProps {
  items: ReportItem[];
  /** Running header text on every non-bare page. */
  headerTitle: string;
  /** Left-hand footer text on every non-bare page. */
  footerNote: string;
  /** Usable vertical space between header and footer, in px. */
  contentHeight?: number;
  /** Vertical rhythm between stacked flow blocks, in px. */
  gap?: number;
}

interface LaidOutPage {
  /** Indices into `items`. A bare/full page holds exactly one. */
  itemIndices: number[];
  bare: boolean;
  /** Group carried over from the previous page, when a card was split. */
  continuedGroup: { id: string; label: string } | null;
  /** Measured height of this page's blocks, before gaps. */
  used: number;
}

/**
 * How far the gap between blocks may open up to absorb leftover space on a
 * short page. Without this a Part that only half-fills its page reads as
 * unfinished; with it, the blocks settle down the page and the page reads as
 * laid out. Capped so a two-block page never drifts into looking sparse.
 */
const MAX_GAP_BONUS = 24;

const DEFAULT_CONTENT_HEIGHT = 950;
const DEFAULT_GAP = 14;

export function ReportPaginator({
  items,
  headerTitle,
  footerNote,
  contentHeight = DEFAULT_CONTENT_HEIGHT,
  gap = DEFAULT_GAP,
}: ReportPaginatorProps) {
  const measureRef = useRef<HTMLDivElement>(null);
  const [heights, setHeights] = useState<number[] | null>(null);

  const measure = useCallback(() => {
    const host = measureRef.current;
    if (!host) return;
    const next = Array.from(host.children).map(
      (child) => (child as HTMLElement).getBoundingClientRect().height
    );
    setHeights((prev) => {
      if (prev && prev.length === next.length && prev.every((h, i) => Math.abs(h - next[i]) < 0.5)) {
        return prev;
      }
      return next;
    });
  }, []);

  // useLayoutEffect so the first measured layout is committed before the
  // browser paints -- the reader never sees an unpaginated flash.
  useLayoutEffect(() => {
    measure();
  }, [measure, items]);

  // Playfair/Inter/IBM Plex load asynchronously; text measured against
  // fallback metrics is wrong by enough to misplace a page break, so
  // re-measure once the real faces are in.
  useEffect(() => {
    let cancelled = false;
    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    if (!fonts) return;
    fonts.ready
      .then(() => {
        if (!cancelled) measure();
      })
      .catch(() => {
        /* measuring against fallback metrics still beats not rendering */
      });
    return () => {
      cancelled = true;
    };
  }, [measure]);

  const flowEntries = items
    .map((item, index) => ({ item, index }))
    .filter((entry): entry is { item: FlowItem; index: number } => entry.item.kind === "flow");

  const pages: LaidOutPage[] = [];

  if (heights && heights.length === flowEntries.length) {
    const heightOf = new Map<number, number>();
    flowEntries.forEach(({ index }, i) => heightOf.set(index, heights[i]));

    // Split the document into segments: each dedicated page is its own
    // segment, and each Part (delimited by startsPage) is one flow segment.
    const flowSegments: number[][] = [];
    const ordered: ({ kind: "page"; index: number } | { kind: "flow"; segment: number })[] = [];

    let openSegment: number[] | null = null;
    const closeSegment = () => {
      if (openSegment && openSegment.length > 0) {
        flowSegments.push(openSegment);
        ordered.push({ kind: "flow", segment: flowSegments.length - 1 });
      }
      openSegment = null;
    };

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === "page") {
        closeSegment();
        ordered.push({ kind: "page", index: i });
        continue;
      }
      if (item.startsPage) closeSegment();
      if (!openSegment) openSegment = [];
      openSegment.push(i);
    }
    closeSegment();

    for (const entry of ordered) {
      if (entry.kind === "page") {
        const item = items[entry.index] as PageItem;
        pages.push({ itemIndices: [entry.index], bare: !!item.bare, continuedGroup: null, used: 0 });
        continue;
      }
      for (const page of layOutSegment(flowSegments[entry.segment], items, heightOf, gap, contentHeight)) {
        pages.push(page);
      }
    }
  }

  const totalPages = pages.length;

  const sectionPages: Record<string, number> = {};
  pages.forEach((page, pageIdx) => {
    for (const itemIdx of page.itemIndices) {
      const sectionId = items[itemIdx].sectionId;
      if (sectionId && sectionPages[sectionId] === undefined) {
        sectionPages[sectionId] = pageIdx + 1;
      }
    }
  });

  return (
    <SectionPagesContext.Provider value={sectionPages}>
      {/* Off-screen measuring pass. Same width and typographic context as a
          real page body, so measured heights are the heights that render. */}
      <div className={styles.measureHost} aria-hidden>
        {/* `report-measure`, deliberately not `report-page`: it mirrors the
            page's typography rules so heights match, without being picked up
            by the PDF exporter's `.report-page` query as a blank extra page. */}
        <div className={`report-measure ${styles.measureInner}`} ref={measureRef}>
          {flowEntries.map(({ item }) => (
            <div key={`m-${item.id}`}>{item.node}</div>
          ))}
        </div>
      </div>

      {totalPages === 0 ? (
        <div className={styles.layoutPending}>Laying out report&hellip;</div>
      ) : (
        pages.map((page, pageIdx) => {
          const pageNumber = pageIdx + 1;
          const position = { pageNumber, totalPages };
          const single = page.itemIndices.length === 1 ? items[page.itemIndices[0]] : null;

          if (page.bare && single) {
            return (
              <PagePositionContext.Provider key={`p-${pageIdx}`} value={position}>
                {single.node}
              </PagePositionContext.Provider>
            );
          }

          return (
            <PagePositionContext.Provider key={`p-${pageIdx}`} value={position}>
              <ReportPage
                headerTitle={headerTitle}
                footerNote={footerNote}
                position={position}
                fill={page.used > 0 ? Math.round((page.used / contentHeight) * 100) : undefined}
              >
                {single && single.kind === "page" ? (
                  single.node
                ) : (
                  <>
                    {page.continuedGroup && (
                      <div className={`${styles.continued} mono`}>
                        {page.continuedGroup.label} &mdash; continued
                      </div>
                    )}
                    <div className={styles.flowStack} style={{ gap: `${pageGap(page, gap, contentHeight)}px` }}>
                      {page.itemIndices.map((itemIdx) => (
                        <div key={items[itemIdx].id}>{items[itemIdx].node}</div>
                      ))}
                    </div>
                  </>
                )}
              </ReportPage>
            </PagePositionContext.Provider>
          );
        })
      )}
    </SectionPagesContext.Provider>
  );
}

/**
 * Greedy fill of one Part's blocks into pages, never exceeding `cap`.
 * Honours keep-with-next so an introduction is never stranded alone at the
 * foot of a page, and records the group carried across a split so the next
 * page can label itself "continued".
 */
function packWithCap(
  indices: number[],
  items: ReportItem[],
  heightOf: Map<number, number>,
  gap: number,
  cap: number
): LaidOutPage[] {
  const out: LaidOutPage[] = [];
  let current: LaidOutPage | null = null;
  let used = 0;

  const flush = () => {
    if (current && current.itemIndices.length > 0) {
      current.used = used;
      out.push(current);
    }
    current = null;
    used = 0;
  };

  for (let k = 0; k < indices.length; k++) {
    const i = indices[k];
    const item = items[i] as FlowItem;
    const h = heightOf.get(i) ?? 0;

    if (!current) {
      current = { itemIndices: [], bare: false, continuedGroup: null, used: 0 };
      used = 0;
    }
    const page: LaidOutPage = current;
    const cost = page.itemIndices.length === 0 ? h : h + gap;

    let fits = used + cost <= cap;
    if (fits && item.keepWithNext) {
      const nextIdx = indices[k + 1];
      if (nextIdx !== undefined) {
        const nextH = heightOf.get(nextIdx) ?? 0;
        if (used + cost + gap + nextH > cap) fits = false;
      }
    }

    if (!fits && page.itemIndices.length > 0) {
      const prev = items[page.itemIndices[page.itemIndices.length - 1]];
      const carried =
        prev.kind === "flow" && prev.group && item.group === prev.group
          ? { id: prev.group, label: prev.groupLabel || "" }
          : null;
      flush();
      current = { itemIndices: [i], bare: false, continuedGroup: carried, used: h };
      used = h;
      continue;
    }

    page.itemIndices.push(i);
    used += cost;
  }

  flush();
  return out;
}

/**
 * Lays one Part out across the fewest pages it needs, then evens the fill
 * across those pages.
 *
 * Greedy packing alone produces runs like 92% / 62%: it crams the first page
 * and leaves the spill looking abandoned. Since the page count is already
 * fixed by the greedy pass, tightening the cap until the page count is about
 * to rise costs nothing and spreads the same blocks evenly instead.
 */
function layOutSegment(
  indices: number[],
  items: ReportItem[],
  heightOf: Map<number, number>,
  gap: number,
  contentHeight: number
): LaidOutPage[] {
  const baseline = packWithCap(indices, items, heightOf, gap, contentHeight);
  if (baseline.length <= 1) return baseline;

  const tallest = indices.reduce((max, i) => Math.max(max, heightOf.get(i) ?? 0), 0);
  let lo = Math.ceil(tallest);
  let hi = Math.floor(contentHeight);
  let best = baseline;

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const trial = packWithCap(indices, items, heightOf, gap, mid);
    if (trial.length <= baseline.length) {
      best = trial;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }

  // Capping evens the early pages but the remainder still lands on the last
  // one, which is how a Part ends on a page holding a single short block.
  // Walk backwards pulling blocks down while that genuinely reduces the
  // imbalance between a page and the one before it.
  // Judge each candidate move against the spread of the whole Part, not just
  // the two pages either side of it. Pairwise comparison stalls on runs of
  // three or more pages, where a block has to travel across two boundaries
  // before the fill evens out, and each individual hop looks like no gain.
  const spread = () => {
    const mean = best.reduce((sum, pg) => sum + pg.used, 0) / best.length;
    return best.reduce((sum, pg) => sum + (pg.used - mean) ** 2, 0);
  };

  for (let pass = 0; pass < 24; pass++) {
    let changed = false;

    for (let i = 1; i < best.length; i++) {
      const prev = best[i - 1];
      const cur = best[i];
      const before = spread();

      if (prev.itemIndices.length > 1) {
        const moving = prev.itemIndices[prev.itemIndices.length - 1];
        const h = (heightOf.get(moving) ?? 0) + gap;
        if (cur.used + h <= contentHeight) {
          prev.used -= h;
          cur.used += h;
          if (spread() < before) {
            prev.itemIndices.pop();
            cur.itemIndices.unshift(moving);
            changed = true;
            continue;
          }
          prev.used += h;
          cur.used -= h;
        }
      }

      if (cur.itemIndices.length > 1) {
        const moving = cur.itemIndices[0];
        const h = (heightOf.get(moving) ?? 0) + gap;
        if (prev.used + h <= contentHeight) {
          prev.used += h;
          cur.used -= h;
          if (spread() < before) {
            cur.itemIndices.shift();
            prev.itemIndices.push(moving);
            changed = true;
            continue;
          }
          prev.used -= h;
          cur.used += h;
        }
      }
    }

    if (!changed) break;
  }

  // Continuation labels depend on which block now opens each page.
  for (let i = 1; i < best.length; i++) {
    const prevLast = items[best[i - 1].itemIndices[best[i - 1].itemIndices.length - 1]];
    const curFirst = items[best[i].itemIndices[0]];
    best[i].continuedGroup =
      prevLast.kind === "flow" &&
      curFirst.kind === "flow" &&
      prevLast.group &&
      prevLast.group === curFirst.group
        ? { id: prevLast.group, label: prevLast.groupLabel || "" }
        : null;
  }

  return best;
}

/**
 * Opens the gaps on a page that did not fill, up to MAX_GAP_BONUS, so the
 * blocks settle down the page instead of bunching at the top over a hole.
 * Pages that are already full keep the base rhythm.
 */
function pageGap(page: LaidOutPage, baseGap: number, contentHeight: number): number {
  const slots = page.itemIndices.length - 1;
  if (slots < 1) return baseGap;
  const leftover = contentHeight - page.used;
  if (leftover <= 0) return baseGap;
  return baseGap + Math.min(MAX_GAP_BONUS, leftover / slots);
}

function ReportPage({
  headerTitle,
  footerNote,
  position,
  fill,
  children,
}: {
  headerTitle: string;
  footerNote: string;
  position: { pageNumber: number; totalPages: number };
  /** Percentage of the page body its blocks occupy -- inert, for layout QA. */
  fill?: number;
  children: ReactNode;
}) {
  return (
    <section className={`report-page ${styles.page}`} data-fill={fill}>
      <div className={styles.pageInner}>
        <header className={styles.runningHead}>
          <InfopaceLogo height={24} width={56} />
          <span className={`${styles.runningHeadTitle} mono`}>{headerTitle}</span>
        </header>

        <div className={styles.pageBody}>{children}</div>

        <footer className={styles.runningFoot}>
          <span>{footerNote}</span>
          <span className={`${styles.folio} mono`}>
            {String(position.pageNumber).padStart(2, "0")} / {String(position.totalPages).padStart(2, "0")}
          </span>
        </footer>
      </div>
    </section>
  );
}
