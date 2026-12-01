import "server-only";
// View model for the result dashboard.
//
// The dashboard and the detailed PDF report must never disagree, so this file
// adds no interpretation of its own: it selects and shortens what
// lib/style/insights.ts has already derived from the participant's 24 ratings,
// eight situation totals and four style scores. No new dimension, no new
// threshold, no benchmark, no sample data.
import type { StyleCode } from "./content";
import { STYLE_META, SITUATION_META } from "./styleMeta";
import { THEME_META } from "./evidenceMap";
import type { StyleInsights } from "./insights";

export interface HeroChip {
  label: string;
  value: string;
}

export interface HeroStat {
  label: string;
  value: string;
  note: string;
}

export interface DashboardHero {
  /** "Dominant style", "Joint dominant styles" or "No dominant style". */
  kicker: string;
  /** The headline name(s): "Directing", or "Directing & Coaching". */
  name: string;
  codes: StyleCode[];
  scoreLabel: string;
  secondaryLine: string | null;
  description: string;
  chips: HeroChip[];
  stats: HeroStat[];
}

export interface PillarItem {
  title: string;
  /** One line of the rating evidence the finding rests on. */
  evidence: string;
}

export interface DashboardModel {
  hero: DashboardHero;
  distributionNote: string;
  radarNote: string;
  heatmapNote: string;
  strengths: PillarItem[];
  development: PillarItem[];
  dataCaveat: string | null;
}

function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] || "";
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}

function clip(text: string, max: number): string {
  const clean = text.trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("; "));
  if (stop > max * 0.5) return cut.slice(0, stop + 1);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > 0 ? space : max)}…`;
}

export function buildDashboardModel(insights: StyleInsights): DashboardModel {
  const { styles, ranked, top } = insights;
  const byCode = (code: StyleCode) => styles.find((s) => s.code === code)!;

  const maxScore = ranked[0].score;
  const dominant = top.map((c) => byCode(c));
  const first = dominant[0] || ranked[0];
  const secondary = ranked.find((s) => s.score < maxScore) || null;
  const allTied = top.length === 4;

  const strongest = insights.rankedSituations[0];
  const lightest = insights.rankedSituations[insights.rankedSituations.length - 1];
  const situationRange = strongest.total - lightest.total;

  // ---- hero ---------------------------------------------------------------
  const kicker = allTied
    ? "No dominant style"
    : top.length > 1
      ? "Joint dominant styles"
      : "Dominant leadership style";

  const name = allTied
    ? "All four styles level"
    : joinNames(dominant.map((d) => d.meta.name));

  const secondaryLine = allTied
    ? null
    : secondary
      ? `Secondary style · ${secondary.meta.displayName} (${secondary.meta.name}) at ${secondary.score}/42`
      : null;

  const description = allTied
    ? `Your four approaches came out identical, so this assessment cannot name a preference. What it can show is whether your behaviour moved at all between the eight employee situations — which is where the rest of this dashboard is worth your attention.`
    : `${first.meta.summary} In your own answers this shows up most as "${first.highest.text.replace(/\.$/, "")}" — something you say you do ${first.highest.scaleLabel.toLowerCase()}${secondary ? `. It is backed by ${secondary.meta.name.toLowerCase()} behaviour: ${secondary.meta.behaviours[0]}` : ""}. ${insights.subhead}`;

  // Characteristics come from the dominant style's own statements — from every
  // joint-dominant style when the top score is shared, so a tie is not
  // described using only one of the tied styles.
  const chipSource = dominant.length > 0 ? dominant : [first];
  const chipItems = chipSource
    .flatMap((d) => d.items)
    .sort((a, b) => b.rating - a.rating || a.id.localeCompare(b.id))
    .slice(0, 3);
  const chips: HeroChip[] = chipItems.map((item) => ({
    label: item.label,
    value: item.scaleLabel.toLowerCase(),
  }));
  if (allTied) {
    chips.push({
      label: "Fits every employee state equally — which is the finding",
      value: "situations 1–8",
    });
  } else if (chipSource.length <= 2) {
    for (const d of chipSource) {
      chips.push({
        label: `Fits ${d.meta.employeeShort}`,
        value: `situations ${d.meta.situationIds.join(" & ")}`,
      });
    }
  } else {
    chips.push({
      label: `Fits ${chipSource.length} very different employee states`,
      value: `${chipSource.map((d) => d.code).join(" · ")}`,
    });
  }

  const flexWord = {
    even: "all four used at a similar rate",
    broad: "a mild preference, broad repertoire",
    differentiated: "a visible preference, all four in use",
    concentrated: "concentrated in part of the model",
  }[insights.flexibility];

  const stats: HeroStat[] = [
    {
      label: allTied ? "Dominant style" : top.length > 1 ? "Joint dominant" : "Dominant style",
      value: allTied ? "None — all level" : joinNames(dominant.map((d) => d.meta.name)),
      note: allTied
        ? "no approach stands out from the others"
        : `${dominant.map((d) => d.meta.displayName).join(" & ")} · ${maxScore} of a possible 42`,
    },
    {
      label: "Secondary style",
      value: secondary ? secondary.meta.name : "—",
      note: secondary
        ? `${secondary.meta.displayName} · ${secondary.score} of a possible 42`
        : "no approach sat below the highest",
    },
    {
      label: "Repertoire",
      value:
        insights.flexibility === "even"
          ? "Even"
          : insights.flexibility === "broad"
            ? "Broad"
            : insights.flexibility === "differentiated"
              ? "Defined"
              : "Concentrated",
      note: flexWord,
    },
    {
      label: "Range across situations",
      value:
        situationRange === 0
          ? "None"
          : situationRange >= 8
            ? "Wide"
            : situationRange >= 4
              ? "Moderate"
              : "Narrow",
      note: `fullest response to situation ${strongest.id}, lightest to situation ${lightest.id}`,
    },
  ];

  // ---- chart notes --------------------------------------------------------
  const distributionNote = allTied
    ? `Every approach came out level, so no bar stands out. Each bar sums the six statements that measure that approach.`
    : `${joinNames(dominant.map((d) => d.meta.name))} ${top.length > 1 ? "carry your profile jointly" : "is the approach you bring most readily"}${secondary ? `, ahead of ${secondary.meta.name.toLowerCase()}` : ""}. Each bar sums the six statements that measure that approach, so the axis starts at the lowest the scale allows.`;

  const radarNote = `Pulling right means more direction, pulling up more support. The dashed ring marks your own overall level — a shape close to it is an even repertoire, a spike a concentrated one.`;

  const heatmapNote = situationRange === 0
    ? `All eight situations drew the same response, so your reported behaviour did not change as the employee changed.`
    : `You respond most fully to the employee in situation ${strongest.id} and most lightly to the one in situation ${lightest.id}. ${insights.consistencyNote}`;

  // ---- strengths & development -------------------------------------------
  // Three per column, one line of evidence each: the dashboard states the
  // finding and the rating behind it, and the report carries the reasoning.
  const strengths: PillarItem[] = insights.strengths.slice(0, 3).map((s) => ({
    title: s.title,
    evidence: clip(s.observed, 175),
  }));

  const development: PillarItem[] = insights.blindSpots.slice(0, 3).map((b) => ({
    title: b.title,
    evidence: clip(b.observed, 175),
  }));

  return {
    hero: {
      kicker,
      name,
      codes: allTied ? (["S1", "S2", "S3", "S4"] as StyleCode[]) : top,
      scoreLabel: `${maxScore}/42`,
      secondaryLine,
      description,
      chips,
      stats,
    },
    distributionNote,
    radarNote,
    heatmapNote,
    strengths,
    development,
    dataCaveat: insights.dataCaveat,
  };
}

/** Plain, serialisable props for the client chart components. */
export interface StylePoint {
  code: StyleCode;
  name: string;
  displayName: string;
  score: number;
  mean: number;
  rank: number;
  isTop: boolean;
  isSecondary: boolean;
  direction: "high" | "low";
  support: "high" | "low";
  summary: string;
  situationIds: [number, number];
}

export interface SituationPoint {
  id: number;
  style: StyleCode;
  styleName: string;
  shortLabel: string;
  employeeCondition: string;
  demand: string;
  title: string;
  total: number;
  mean: number;
  rank: number;
  items: { id: string; label: string; text: string; rating: number; scaleLabel: string; theme: string }[];
}

export function toStylePoints(insights: StyleInsights): StylePoint[] {
  const maxScore = insights.ranked[0].score;
  const secondScore = insights.ranked.find((s) => s.score < maxScore)?.score ?? null;
  return insights.styles.map((s) => ({
    code: s.code,
    name: s.meta.name,
    displayName: s.meta.displayName,
    score: s.score,
    mean: s.mean,
    rank: s.rank,
    isTop: s.score === maxScore,
    isSecondary: secondScore !== null && s.score === secondScore,
    direction: s.meta.direction,
    support: s.meta.support,
    summary: s.meta.summary,
    situationIds: s.meta.situationIds,
  }));
}

export function toSituationPoints(insights: StyleInsights): SituationPoint[] {
  return insights.situations.map((sit) => ({
    id: sit.id,
    style: sit.style,
    styleName: STYLE_META[sit.style].name,
    shortLabel: sit.shortLabel,
    employeeCondition: SITUATION_META[sit.id].employeeCondition,
    demand: sit.demand,
    title: sit.title,
    total: sit.total,
    mean: sit.mean,
    rank: sit.rank,
    items: sit.items.map((i) => ({
      id: i.id,
      label: i.label,
      text: i.text,
      rating: i.rating,
      scaleLabel: i.scaleLabel,
      theme: THEME_META[i.theme].short,
    })),
  }));
}

