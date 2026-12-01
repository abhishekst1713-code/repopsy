// The full Decision Making report document: cover, tool-suite page, the
// redesigned analytical middle pages, and the three locked closing pages.
//
// Page 1 (cover), page 2 (tool suite) and the final three pages are preserved
// exactly as they were; only the middle section is produced from the analysis.

import React from "react";
import { CoverWave } from "@/components/report/CoverWave";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { ToolSuitePage } from "@/components/report/suite/ToolSuitePage";
import { DisclaimerPage } from "@/components/report/closing/DisclaimerPage";
import { AboutInfopacePage } from "@/components/report/closing/AboutInfopacePage";
import { ThankYouPage } from "@/components/report/closing/ThankYouPage";
import type {
  DecisionAnalysis,
  EvidenceItem,
  Finding,
  PeopleFinding,
  Priority,
  ReflectionLink,
  ThemeFinding,
} from "@/lib/decision/analysis";
import {
  DecisionReportPage,
  ExecutiveSummarySection,
  ApproachSection,
  JourneySection,
  DecisionsSectionHead,
  TurningPointsBlock,
  DecisionCard,
  PatternsBlock,
  FindingsSection,
  ThemeMapSection,
  PeopleSection,
  PrioritiesSection,
  RoadmapSection,
  ReflectionsSection,
  TOOL_NAME,
  type FindingBlock,
} from "./ReportSections";
import coverStyles from "./cover.module.css";

/* ── Middle-page descriptors ──────────────────────────────────────────── */

export type MiddlePage =
  | { kind: "exec" }
  | { kind: "approach" }
  | { kind: "journey" }
  | {
      kind: "decisions";
      showHead: boolean;
      turningPoints: boolean;
      items: EvidenceItem[];
      patterns: boolean;
    }
  | {
      kind: "findings";
      showHead: boolean;
      blocks: FindingBlock[];
      coverageNotes?: string[];
    }
  | { kind: "themes"; showHead: boolean; items: ThemeFinding[] }
  | {
      kind: "people";
      showHead: boolean;
      items: PeopleFinding[];
      synthesis?: string;
    }
  | { kind: "priorities"; showHead: boolean; items: Priority[] }
  | { kind: "roadmap" }
  | {
      kind: "reflections";
      showHead: boolean;
      synthesis?: string;
      links: ReflectionLink[];
    };

export const SECTION_LABEL: Record<MiddlePage["kind"], string> = {
  exec: "Executive summary",
  approach: "Decision-making approach",
  journey: "The decision journey",
  decisions: "Analysis of decisions",
  findings: "Strengths & gaps",
  themes: "Decision theme map",
  people: "People management",
  priorities: "Development priorities",
  roadmap: "30-day roadmap",
  reflections: "Personal reflections",
};

/* ── Pagination ───────────────────────────────────────────────────────────
   Blocks are flowed across pages so that no page is left nearly empty: the
   minimum page count is found greedily, then the blocks are distributed
   evenly across exactly that many pages. A section needing two pages puts
   roughly half its content on each rather than leaving an orphan behind.
   ───────────────────────────────────────────────────────────────────────── */

/** Usable content height inside one page, in the same px units as the estimates. */
const PAGE_BUDGET = 950;

/** Height of a section heading block (eyebrow, title, rule, lead paragraph). */
const HEAD_H = 122;

const lines = (text: string | undefined, charsPerLine: number, lineHeight: number) =>
  text ? Math.ceil(text.length / charsPerLine) * lineHeight : 0;

function greedyPageCount(
  heights: number[],
  firstBudget: number,
  laterBudget: number
): number {
  if (heights.length === 0) return 1;
  let count = 1;
  let used = 0;
  let budget = firstBudget;
  heights.forEach((h) => {
    if (used > 0 && used + h > budget) {
      count += 1;
      used = h;
      budget = laterBudget;
    } else {
      used += h;
    }
  });
  return count;
}

function balancedPages<T>(
  items: T[],
  estimate: (item: T) => number,
  firstBudget: number,
  laterBudget: number = PAGE_BUDGET
): T[][] {
  if (items.length === 0) return [[]];
  const heights = items.map(estimate);
  const pageCount = greedyPageCount(heights, firstBudget, laterBudget);
  if (pageCount === 1) return [items];

  const pages: T[][] = [];
  let idx = 0;

  for (let page = 0; page < pageCount; page++) {
    const budget = page === 0 ? firstBudget : laterBudget;
    const pagesLeft = pageCount - page;
    const remainingHeight = heights.slice(idx).reduce((sum, h) => sum + h, 0);
    const target = remainingHeight / pagesLeft;

    const current: T[] = [];
    let used = 0;

    while (idx < items.length) {
      const h = heights[idx];
      const itemsLeft = items.length - idx;
      // Every later page needs at least one block of its own.
      if (current.length > 0 && itemsLeft <= pagesLeft - 1) break;
      // Never exceed what the page can physically hold.
      if (current.length > 0 && used + h > budget) break;
      // Otherwise aim for an even split across the pages that remain.
      if (current.length > 0 && used + h > target * 1.1 && itemsLeft > pagesLeft - 1) {
        break;
      }
      current.push(items[idx]);
      used += h;
      idx += 1;
    }

    pages.push(current);
  }

  while (idx < items.length) {
    pages[pages.length - 1].push(items[idx]);
    idx += 1;
  }

  return pages.filter((pg, i) => pg.length > 0 || i === 0);
}

function estimateDecisionCard(item: EvidenceItem): number {
  return (
    76 +
    lines(item.situation, 104, 14) +
    lines(item.actionLabel, 66, 16) +
    lines(item.reason, 92, 15) +
    lines(item.observation, 92, 15) +
    lines(item.implication, 92, 15) +
    lines(item.alternative, 92, 15)
  );
}

function estimatePriority(p: Priority): number {
  return (
    60 +
    lines(p.title, 60, 16) +
    lines(p.rationale, 100, 16) +
    p.actions.reduce((sum, a) => sum + Math.max(16, lines(a, 104, 15)), 0)
  );
}

function estimateFinding(f: Finding): number {
  return (
    26 +
    lines(f.title, 58, 16) +
    lines(f.body, 94, 16) +
    (f.quote ? 20 + lines(f.quote.text, 88, 16) : 0) +
    (f.pages.length ? 20 : 0)
  );
}

function estimatePeople(p: PeopleFinding): number {
  return 40 + lines(p.title, 56, 16) + lines(p.body, 92, 16) + (p.pages.length ? 22 : 0);
}

function estimateTheme(t: ThemeFinding): number {
  return 32 + lines(t.summary, 88, 15);
}

function estimateReflection(l: ReflectionLink): number {
  const left = lines(l.text, 54, 15);
  const right = 20 + lines(l.connection, 54, 15) + (l.pages.length ? 18 : 0);
  return 18 + Math.max(left, right, 40);
}

/** Blocks that make up the "analysis of managerial decisions" section. */
type DecisionBlock =
  | { block: "turning" }
  | { block: "card"; item: EvidenceItem }
  | { block: "patterns" };

/** A group header costs roughly this much on the page it opens. */
const GROUP_HEAD_H = 40;

export function buildMiddlePages(a: DecisionAnalysis): MiddlePage[] {
  const pages: MiddlePage[] = [
    { kind: "exec" },
    { kind: "approach" },
    { kind: "journey" },
  ];

  /* Analysis of managerial decisions: the turning-point block, one card per
     decision, and the recurring-pattern block, flowed together. */
  const turningH =
    a.turningPoints.length === 0
      ? 0
      : 40 +
        a.turningPoints.reduce((sum, t) => sum + 32 + lines(t.consequence, 100, 14), 0);
  const patternsH =
    40 + a.patterns.reduce((sum, pat) => sum + 36 + lines(pat.body, 100, 14), 0);

  const decisionBlocks: DecisionBlock[] = [
    ...(a.turningPoints.length > 0 ? [{ block: "turning" as const }] : []),
    ...a.evidence.map((item) => ({ block: "card" as const, item })),
    { block: "patterns" as const },
  ];

  const estimateDecisionBlock = (b: DecisionBlock) =>
    b.block === "turning"
      ? turningH
      : b.block === "patterns"
        ? patternsH
        : estimateDecisionCard(b.item);

  balancedPages(
    decisionBlocks,
    estimateDecisionBlock,
    PAGE_BUDGET - HEAD_H
  ).forEach((blocks, i) =>
    pages.push({
      kind: "decisions",
      showHead: i === 0,
      turningPoints: blocks.some((b) => b.block === "turning"),
      items: blocks
        .filter((b): b is { block: "card"; item: EvidenceItem } => b.block === "card")
        .map((b) => b.item),
      patterns: blocks.some((b) => b.block === "patterns"),
    })
  );

  /* Strengths and behavioural gaps flow as one section so that two short
     lists share their pages evenly instead of leaving an orphan. */
  const coverageH =
    a.coverage.notes.length > 0 ? 36 + lines(a.coverage.notes.join(" "), 100, 15) : 0;

  const findingBlocks: FindingBlock[] = [
    ...a.strengths.map((finding, index) => ({
      group: "strengths" as const,
      finding,
      index,
    })),
    ...a.reflections.map((finding, index) => ({
      group: "gaps" as const,
      finding,
      index,
    })),
    ...(coverageH > 0 ? [{ group: "coverage" as const }] : []),
  ];

  const estimateFindingBlock = (b: FindingBlock, i: number) => {
    if (b.group === "coverage") return coverageH;
    const opensGroup = i === 0 || findingBlocks[i - 1].group !== b.group;
    return estimateFinding(b.finding) + (opensGroup ? GROUP_HEAD_H : 0);
  };

  const blockHeights = findingBlocks.map(estimateFindingBlock);

  balancedPages(
    findingBlocks,
    (b) => blockHeights[findingBlocks.indexOf(b)],
    PAGE_BUDGET - HEAD_H
  ).forEach((blocks, i) =>
    pages.push({
      kind: "findings",
      showHead: i === 0,
      blocks,
      coverageNotes: blocks.some((b) => b.group === "coverage")
        ? a.coverage.notes
        : undefined,
    })
  );

  // Decision theme map — the matrix and legend sit above the first batch of rows.
  const matrixH = 30 + a.themes.length * 22 + 2 + 24 + 12;
  balancedPages(
    a.themes,
    estimateTheme,
    PAGE_BUDGET - HEAD_H - matrixH - 26,
    PAGE_BUDGET - 26
  ).forEach((items, i) => pages.push({ kind: "themes", showHead: i === 0, items }));

  // People management, with the closing synthesis on the last of its pages.
  const peoplePages = balancedPages(
    a.people,
    estimatePeople,
    PAGE_BUDGET - HEAD_H - 90
  );
  peoplePages.forEach((items, i) =>
    pages.push({
      kind: "people",
      showHead: i === 0,
      items,
      synthesis: i === peoplePages.length - 1 ? a.peopleSynthesis : undefined,
    })
  );

  // Development priorities.
  balancedPages(a.priorities, estimatePriority, PAGE_BUDGET - HEAD_H).forEach(
    (items, i) => pages.push({ kind: "priorities", showHead: i === 0, items })
  );

  pages.push({ kind: "roadmap" });

  // Personal reflections, with the synthesis callout above the first batch.
  const synthH = 48 + lines(a.reflectionSynthesis, 104, 15);
  balancedPages(
    a.reflectionLinks,
    estimateReflection,
    PAGE_BUDGET - HEAD_H - synthH
  ).forEach((links, i) =>
    pages.push({
      kind: "reflections",
      showHead: i === 0,
      synthesis: i === 0 ? a.reflectionSynthesis : undefined,
      links,
    })
  );

  return pages;
}

export function buildReadingGuide(
  middlePages: MiddlePage[]
): { page: number; label: string }[] {
  const firstPageOf = (kind: MiddlePage["kind"]) => {
    const idx = middlePages.findIndex((p) => p.kind === kind);
    return idx === -1 ? null : 3 + idx;
  };

  const raw: { page: number | null; label: string }[] = [
    { page: firstPageOf("exec"), label: "Executive summary" },
    { page: firstPageOf("approach"), label: "Your decision-making approach" },
    {
      page: firstPageOf("journey"),
      label: "The decision journey & analysis of your decisions",
    },
    {
      page: firstPageOf("findings"),
      label: "Managerial strengths and behavioural gaps",
    },
    {
      page: firstPageOf("themes"),
      label: "Decision theme map & people management",
    },
    {
      page: firstPageOf("priorities"),
      label: "Development priorities & 30-day roadmap",
    },
    { page: firstPageOf("reflections"), label: "Personal reflections" },
    { page: 3 + middlePages.length, label: "Disclaimer, Privacy and Terms" },
    { page: 3 + middlePages.length + 1, label: "About Infopace" },
    { page: 3 + middlePages.length + 2, label: "Thank You" },
  ];

  const pageMap = new Map<number, string[]>();
  raw.forEach(({ page, label }) => {
    if (page === null) return;
    const existing = pageMap.get(page) || [];
    existing.push(label);
    pageMap.set(page, existing);
  });

  return Array.from(pageMap.entries())
    .sort(([x], [y]) => x - y)
    .map(([page, labels]) => ({ page, label: labels.join(" · ") }));
}

/* ── Document ─────────────────────────────────────────────────────────── */

export interface ReportProfile {
  full_name: string;
  organization?: string | null;
  designation?: string | null;
}

export function DecisionReportDocument({
  analysis,
  profile,
  formattedDate,
  onlyPage,
}: {
  analysis: DecisionAnalysis;
  profile: ReportProfile;
  formattedDate: string;
  /** 1-based page number; when given, only that page is rendered (preview use). */
  onlyPage?: number;
}) {
  const middlePages = buildMiddlePages(analysis);
  const totalPages = 2 + middlePages.length + 3;
  const readingGuide = buildReadingGuide(middlePages);
  const show = (n: number) => onlyPage === undefined || onlyPage === n;

  return (
    <>
      {/* ================= PAGE 1: COVER (preserved) ================= */}
      {show(1) && (
        <section className={`report-page ${coverStyles.page} ${coverStyles.coverPage}`}>
          <div className={coverStyles.coverTop}>
            <div style={{ marginBottom: "28px" }}>
              <InfopaceLogo height={44} width={103} />
            </div>
            <div className={`${coverStyles.coverEyebrow} mono`}>Psychometric report</div>
            <div className={`${coverStyles.coverTitlePrimary} serif`}>Exercise on</div>
            <div className={`${coverStyles.coverTitleAccent} serif`}>Decision Making</div>
            <div className={coverStyles.coverSubtitle}>
              A branching scenario on managing people
            </div>
          </div>

          <div className={coverStyles.coverWaveWrapper}>
            <CoverWave width="100%" height="100%" />
          </div>

          <div className={coverStyles.coverBottom}>
            <div className={`${coverStyles.coverMeta} mono`}>
              Prepared for {profile.full_name}
              <br />
              {profile.organization && <span>{profile.organization} · </span>}
              {profile.designation && <span>{profile.designation} · </span>}
              Completed {formattedDate}
              <br />
              By Infopace Management Pvt. Ltd.
            </div>
            <div className={`${coverStyles.coverYear} mono`}>
              {new Date().getFullYear()}
            </div>
          </div>
        </section>
      )}

      {/* ================= PAGE 2: TOOL SUITE (preserved) ================= */}
      {show(2) && (
        <ToolSuitePage
          currentSlug="decision"
          readingGuide={readingGuide}
          pageNumber={2}
          totalPages={totalPages}
        />
      )}

      {/* ================= REDESIGNED MIDDLE PAGES ================= */}
      {middlePages.map((mp, idx) => {
        const pageNumber = 3 + idx;
        if (!show(pageNumber)) return null;
        return (
          <DecisionReportPage
            key={`mid-${idx}-${mp.kind}`}
            pageNumber={pageNumber}
            totalPages={totalPages}
            sectionLabel={SECTION_LABEL[mp.kind]}
          >
            {mp.kind === "exec" && <ExecutiveSummarySection a={analysis} />}
            {mp.kind === "approach" && <ApproachSection a={analysis} />}
            {mp.kind === "journey" && <JourneySection a={analysis} />}

            {mp.kind === "decisions" && (
              <>
                {mp.showHead && <DecisionsSectionHead />}
                {mp.turningPoints && analysis.turningPoints.length > 0 && (
                  <TurningPointsBlock points={analysis.turningPoints} />
                )}
                {mp.items.map((item) => (
                  <DecisionCard
                    key={`dc-${item.stepIndex}`}
                    item={item}
                    index={analysis.evidence.indexOf(item) + 1}
                  />
                ))}
                {mp.patterns && <PatternsBlock patterns={analysis.patterns} />}
              </>
            )}

            {mp.kind === "findings" && (
              <FindingsSection
                blocks={mp.blocks}
                showHead={mp.showHead}
                coverageNotes={mp.coverageNotes}
              />
            )}
            {mp.kind === "themes" && (
              <ThemeMapSection
                a={analysis}
                themes={mp.items}
                showHead={mp.showHead}
              />
            )}
            {mp.kind === "people" && (
              <PeopleSection
                people={mp.items}
                showHead={mp.showHead}
                startIndex={analysis.people.indexOf(mp.items[0])}
                synthesis={mp.synthesis}
              />
            )}

            {mp.kind === "priorities" && (
              <PrioritiesSection
                priorities={mp.items}
                showHead={mp.showHead}
                startIndex={analysis.priorities.indexOf(mp.items[0])}
              />
            )}

            {mp.kind === "roadmap" && <RoadmapSection a={analysis} />}

            {mp.kind === "reflections" && (
              <ReflectionsSection
                links={mp.links}
                synthesis={mp.synthesis}
                showHead={mp.showHead}
              />
            )}
          </DecisionReportPage>
        );
      })}

      {/* ================= CLOSING PAGES (preserved, locked) ================= */}
      {show(3 + middlePages.length) && (
        <DisclaimerPage
          pageNumber={3 + middlePages.length}
          totalPages={totalPages}
          toolName={TOOL_NAME}
        />
      )}
      {show(3 + middlePages.length + 1) && (
        <AboutInfopacePage
          pageNumber={3 + middlePages.length + 1}
          totalPages={totalPages}
          toolName={TOOL_NAME}
        />
      )}
      {show(3 + middlePages.length + 2) && (
        <ThankYouPage
          pageNumber={3 + middlePages.length + 2}
          totalPages={totalPages}
          toolName={TOOL_NAME}
        />
      )}
    </>
  );
}
