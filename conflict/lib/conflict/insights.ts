// Rule-based (no LLM) narrative engine for the Conflict-Handling Styles report.
// Everything here is a deterministic function of the respondent's own totals,
// per-item ratings and the fixed scoring key — never population norms,
// percentiles, thresholds imported from outside this exercise, or invented
// psychological claims. This file IS the graceful fallback: there is no AI
// call to fail, so report generation can never silently degrade.
//
// Phrasing note: sentences are written to lead with the behavioural claim and
// fold the respondent's score/rating in as a supporting, trailing detail
// (often after an em dash), rather than opening with the number and deriving
// the interpretation from it. Where more than one true way exists to phrase
// the same (always score-derived) claim, a small deterministic "variant"
// selection — seeded from the respondent's own item ids/ratings, never from
// randomness or the clock — picks among them, so phrasing varies between
// respondents without ever saying anything not traceable to their answers.
import "server-only";
import type { ConflictScores } from "./scoring";
import { CONFLICT_ORDER, CONFLICT_MAPPING, type ConflictIntention } from "./scoreKey";
import { STATEMENT_EVIDENCE, STYLE_FACET_SUMMARY } from "./evidenceMap";
import { STYLE_META, ASSERTIVENESS_PAIR, ENGAGEMENT_PAIR } from "./styleMeta";

export interface StyleItem {
  id: number;
  rating: number;
  facet: string;
  text: string;
}

export interface StyleProfile {
  intention: ConflictIntention;
  total: number;
  rank: number; // 1 = highest total; ties share a rank
  isPrimary: boolean;
  items: StyleItem[];
  itemRange: number; // max rating - min rating within this style's 3 items
  highestItem: StyleItem;
  lowestItem: StyleItem;
}

export type SignalStrength = "tied" | "clear" | "moderate" | "near-tie" | "ambiguous";

export interface Implication {
  label: string;
  text: string;
}

export interface ExecutiveSummary {
  headline: string;
  subhead: string;
  keyFindings: string[];
  strength: { style: ConflictIntention; text: string };
  tradeoff: { style: ConflictIntention; text: string };
  implications: Implication[];
  developmentPriority: { style: ConflictIntention; text: string };
}

export interface StyleNarrative {
  intention: ConflictIntention;
  total: number;
  rank: number;
  isPrimary: boolean;
  isLowest: boolean;
  summary: string;
  strengths: string;
  limits: string;
  contexts: string;
  workplaceImplication: string;
  evidenceLine: string;
}

export interface PatternEntry {
  title: string;
  evidence: string;
  interpretation: string;
  alternative: string;
  workplaceImplication: string;
  reflectionQuestion: string;
}

export interface RoadmapStep {
  week: string;
  focus: string;
  action: string;
  indicator: string;
}

export interface WorkplaceApplication {
  scenario: string;
  communicationRecommendations: string[];
  developmentPriorities: string[];
  reflectionExercises: string[];
  roadmap: RoadmapStep[];
}

export interface ConflictInsights {
  profile: StyleProfile[]; // sorted by total desc (ties keep CONFLICT_ORDER order)
  signalStrength: SignalStrength;
  topGap: number; // gap between 1st and 2nd distinct totals (0 if tied)
  totalSpread: number; // max total - min total across all 5 styles
  executiveSummary: ExecutiveSummary;
  styleNarratives: StyleNarrative[]; // in CONFLICT_ORDER
  patterns: PatternEntry[];
  workplace: WorkplaceApplication;
}

function wordRange(range: number): string {
  if (range <= 0) return "perfectly consistent";
  if (range === 1) return "fairly consistent";
  if (range === 2) return "somewhat mixed";
  return "quite mixed";
}

function styleList(styles: ConflictIntention[]): string {
  if (styles.length === 1) return styles[0];
  if (styles.length === 2) return `${styles[0]} and ${styles[1]}`;
  return `${styles.slice(0, -1).join(", ")} and ${styles[styles.length - 1]}`;
}

// ---------------------------------------------------------------------------
// Phrasing helpers
//
// These never introduce a claim that isn't already true of the respondent's
// own answers — they only choose, deterministically, among several equally
// true ways of saying it, and they turn a raw 1-5 rating into a behavioural
// clause instead of a number.
// ---------------------------------------------------------------------------

type RatingTier = "high" | "mid" | "low";

function ratingTier(rating: number): RatingTier {
  if (rating >= 4) return "high";
  if (rating <= 2) return "low";
  return "mid";
}

const HIGH_QUALIFIERS = ["consistently", "readily", "reliably", "strongly tend to"];
const MID_QUALIFIERS = ["sometimes", "situationally", "selectively", "at least sometimes"];
const LOW_QUALIFIERS = ["rarely", "seldom", "only occasionally", "hardly ever"];

function pick<T>(bank: T[], seed: number): T {
  const i = ((seed % bank.length) + bank.length) % bank.length;
  return bank[i];
}

/**
 * Turns one specific statement + the respondent's own rating on it into a
 * second-person behavioural clause, e.g. "consistently put effort into
 * meeting what others expect of you". The qualifier (consistently / rarely /
 * etc.) is chosen from the rating tier the respondent actually gave that
 * statement; the underlying behaviour description is the fixed, non-personal
 * text from evidenceMap.ts. No part of this is invented per respondent.
 */
function behaviorClause(item: StyleItem, seed = 0): string {
  const ev = STATEMENT_EVIDENCE[item.id];
  if (!ev) return `rated "${item.text}" ${item.rating}/5`;
  const tier = ratingTier(item.rating);
  const bank = tier === "high" ? HIGH_QUALIFIERS : tier === "low" ? LOW_QUALIFIERS : MID_QUALIFIERS;
  const qualifier = pick(bank, seed + item.id * 3 + item.rating);
  return `${qualifier} ${ev.behavior}`;
}

const LEAD_OPENERS: Array<(style: string) => string> = [
  (style) => `Your responses point to ${style} as the approach you default to most often`,
  (style) => `${style} reads clearly as your go-to response to disagreement`,
  (style) => `Across these statements, ${style} is the intention you returned to most`,
  (style) => `This profile points most consistently to ${style} as your habitual response`,
];

const HEADLINE_OPENERS: Array<(style: string) => string> = [
  (style) => `${style} emerges as your default approach to disagreement`,
  (style) => `Your answers point most consistently to ${style} as how you handle disagreement`,
  (style) => `${style} stands out as the intention you reach for most often`,
  (style) => `${style} reads as your most natural response to conflict across these statements`,
];

const TIE_HEADLINE_OPENERS: Array<(styles: string) => string> = [
  (styles) => `${styles} are evenly matched as your default responses to disagreement`,
  (styles) => `No single intention leads this profile — ${styles} share the top spot`,
  (styles) => `${styles} come through as a genuine pair, not a single default`,
];

const LOW_OPENERS_SINGULAR: Array<(style: string) => string> = [
  (style) => `${style} is the approach you lean on least`,
  (style) => `${style} sits furthest from how you typically respond`,
  (style) => `Of the five intentions, ${style} shows up least in your answers`,
];

const LOW_OPENERS_PLURAL: Array<(style: string) => string> = [
  (style) => `${style} are the approaches you lean on least`,
  (style) => `${style} sit furthest from how you typically respond`,
  (style) => `Of the five intentions, ${style} show up least in your answers`,
];

function pickLowOpener(styles: ConflictIntention[], seed: number): string {
  const bank = styles.length > 1 ? LOW_OPENERS_PLURAL : LOW_OPENERS_SINGULAR;
  return pick(bank, seed)(styleList(styles));
}

export function buildConflictInsights(
  scores: ConflictScores,
  statementMap: Map<number, string>
): ConflictInsights {
  const { totals, primaryStyles } = scores;

  // ---- Build per-style profiles ----
  const sortedTotalsDesc = CONFLICT_ORDER.map((i) => totals[i] || 0)
    .slice()
    .sort((a, b) => b - a);
  const distinctTotalsDesc = Array.from(new Set(sortedTotalsDesc));

  const rankOf = (total: number) => distinctTotalsDesc.indexOf(total) + 1;

  const profile: StyleProfile[] = CONFLICT_ORDER.map((intention) => {
    const total = totals[intention] || 0;
    const qIds = CONFLICT_MAPPING[intention];
    const items: StyleItem[] = qIds.map((id) => {
      const ev = STATEMENT_EVIDENCE[id];
      // rows are stored row-major in scores.rows; recompute rating directly from totals breakdown
      return {
        id,
        rating: 0, // filled below once we have raw rows access
        facet: ev?.facet || "",
        text: statementMap.get(id) || "",
      };
    });
    return {
      intention,
      total,
      rank: rankOf(total),
      isPrimary: primaryStyles.includes(intention),
      items,
      itemRange: 0,
      highestItem: items[0],
      lowestItem: items[0],
    };
  }).sort((a, b) => a.rank - b.rank || CONFLICT_ORDER.indexOf(a.intention) - CONFLICT_ORDER.indexOf(b.intention));

  // Fill item ratings from scores.rows (rows[r][c], c = column index in CONFLICT_ORDER, r = row 0-2)
  for (const sp of profile) {
    const c = CONFLICT_ORDER.indexOf(sp.intention);
    const qIds = CONFLICT_MAPPING[sp.intention];
    sp.items = qIds.map((id, r) => {
      const rating = Number(scores.rows?.[r]?.[c]) || 0;
      const ev = STATEMENT_EVIDENCE[id];
      return { id, rating, facet: ev?.facet || "", text: statementMap.get(id) || "" };
    });
    const ratings = sp.items.map((it) => it.rating);
    sp.itemRange = Math.max(...ratings) - Math.min(...ratings);
    sp.highestItem = sp.items.reduce((a, b) => (b.rating > a.rating ? b : a));
    sp.lowestItem = sp.items.reduce((a, b) => (b.rating < a.rating ? b : a));
  }

  const byIntention = new Map(profile.map((p) => [p.intention, p]));
  const inOrder = CONFLICT_ORDER.map((i) => byIntention.get(i)!);

  const topGap = distinctTotalsDesc.length > 1 ? distinctTotalsDesc[0] - distinctTotalsDesc[1] : 0;
  const totalSpread = Math.max(...sortedTotalsDesc) - Math.min(...sortedTotalsDesc);

  let signalStrength: SignalStrength;
  if (primaryStyles.length > 1) {
    signalStrength = "tied";
  } else if (totalSpread <= 2) {
    signalStrength = "ambiguous";
  } else if (topGap >= 4) {
    signalStrength = "clear";
  } else if (topGap >= 2) {
    signalStrength = "moderate";
  } else {
    signalStrength = "near-tie";
  }

  const lowestTotal = Math.min(...sortedTotalsDesc);
  const lowestStyles = CONFLICT_ORDER.filter((i) => (totals[i] || 0) === lowestTotal);
  // Development priority: the lowest-scoring style not already primary (fallback to first lowest).
  const priorityStyle = lowestStyles.find((s) => !primaryStyles.includes(s)) || lowestStyles[0];
  const priorityProfile = byIntention.get(priorityStyle)!;

  // ---- Executive summary ----
  const topStyle = inOrder.find((p) => p.isPrimary)!;
  const headlineSeed = topStyle.total + topStyle.highestItem.id;

  const headline =
    primaryStyles.length > 1
      ? `${pick(TIE_HEADLINE_OPENERS, headlineSeed)(styleList(primaryStyles))} — each scored ${
          totals[primaryStyles[0]]
        }/15.`
      : `${pick(HEADLINE_OPENERS, headlineSeed)(primaryStyles[0])} — scored ${
          topStyle.total
        }/15, the highest of your five intentions.`;

  const subheadByStrength: Record<SignalStrength, string> = {
    tied:
      "Two or more intentions scored identically, so this profile reflects a genuine balance between them rather than one dominant default.",
    clear:
      "The lead over the next-highest intention is pronounced, suggesting a consistent default across the scenarios this exercise describes.",
    moderate:
      "There is a visible lead, though the second-highest intention remains an active part of how you approach disagreement.",
    "near-tie":
      "The top intention leads by only a narrow margin, so at least two approaches appear close to equally available to you.",
    ambiguous:
      "All five totals sit close together, so this exercise did not surface one intention that clearly stands out from the rest.",
  };

  const keyFindings: string[] = [];

  if (primaryStyles.length > 1) {
    keyFindings.push(
      `${styleList(primaryStyles)} emerged as an evenly matched pair rather than a single clear default — each scored ${
        totals[primaryStyles[0]]
      }/15, with the statements behind both intentions rated similarly highly across the board, so no one approach pulled ahead in your answers.`
    );
  } else {
    const seed = topStyle.total * 7 + topStyle.highestItem.id;
    keyFindings.push(
      `${pick(LEAD_OPENERS, seed)(topStyle.intention)} — you ${behaviorClause(
        topStyle.highestItem,
        seed
      )}, most visible in how strongly you endorsed "${topStyle.highestItem.text}" (${
        topStyle.highestItem.rating
      }/5). It leads the next-highest intention by ${topGap} point${topGap === 1 ? "" : "s"}.`
    );
  }

  const lowestProfile = inOrder.find((p) => p.intention === lowestStyles[0])!;
  {
    const seed = lowestProfile.total * 5 + lowestProfile.lowestItem.id;
    keyFindings.push(
      `${pickLowOpener(lowestStyles, seed)} across these 15 statements — you ${behaviorClause(
        lowestProfile.lowestItem,
        seed
      )}, reflected in your lowest rating overall on "${lowestProfile.lowestItem.text}" (${
        lowestProfile.lowestItem.rating
      }/5).`
    );
  }

  const mostVariedProfile = inOrder.reduce((a, b) => (b.itemRange > a.itemRange ? b : a));
  if (mostVariedProfile.itemRange >= 2) {
    const seed = mostVariedProfile.total + mostVariedProfile.highestItem.id;
    keyFindings.push(
      `Within ${mostVariedProfile.intention}, your answers diverge depending on the specific behaviour involved — you ${behaviorClause(
        mostVariedProfile.highestItem,
        seed
      )} ("${mostVariedProfile.highestItem.text}", ${mostVariedProfile.highestItem.rating}/5) but ${behaviorClause(
        mostVariedProfile.lowestItem,
        seed + 11
      )} ("${mostVariedProfile.lowestItem.text}", ${mostVariedProfile.lowestItem.rating}/5) — a ${wordRange(
        mostVariedProfile.itemRange
      )} spread that means the ${mostVariedProfile.total}/15 total blends two different tendencies rather than one uniform habit.`
    );
  } else {
    keyFindings.push(
      `Your answers were internally steady across all five intentions — no style showed a within-style range greater than 1 point, suggesting you responded to the specific behaviour behind each statement consistently rather than being swayed by its exact wording.`
    );
  }

  if (totalSpread === 0) {
    keyFindings.push(
      `All five intentions scored identically at ${lowestTotal}/15, so these answers carry no information about a leading style at all — every approach in this report is equally available to you by this measure, and any ranking elsewhere is an artefact of tie-breaking, not a real difference in your responses.`
    );
  } else if (signalStrength === "ambiguous") {
    keyFindings.push(
      `No single intention clearly leads this profile — your five totals span only ${totalSpread} point${
        totalSpread === 1 ? "" : "s"
      } (from ${lowestTotal} to ${Math.max(...sortedTotalsDesc)}/15), suggesting your response to a given disagreement depends more on its specifics than on one fixed habit. Treat any "leading style" named elsewhere in this report as provisional rather than a settled default.`
    );
  } else {
    keyFindings.push(
      `Your five intentions are clearly differentiated rather than bunched together — scores span ${totalSpread} points, from ${styleList(
        lowestStyles
      )} at ${lowestTotal}/15 up to ${styleList(primaryStyles)} at ${Math.max(
        ...sortedTotalsDesc
      )}/15, wide enough to read real differences in how available each approach is to you.`
    );
  }

  const strengthMeta = STYLE_META[topStyle.intention];
  const strengthText = `${topStyle.intention} is where this profile is strongest: ${
    strengthMeta.shortDef
  } — in practice, that means you ${strengthMeta.strengthClause}. It is your highest-scoring intention, at ${
    topStyle.total
  }/15.`;

  const tradeoffText = `The flip side of that same strength is that you ${
    strengthMeta.limitClause
  } — worth watching for, since it is the direct cost of what makes ${topStyle.intention} work for you.`;

  const implications: Implication[] = [
    {
      label: "Communication",
      text: `In everyday conversation, you default to ${
        STYLE_META[topStyle.intention].shortDef
      } — most visible in how strongly you endorsed "${topStyle.highestItem.text}" (${
        topStyle.highestItem.rating
      }/5), your highest-rated statement in this profile. This register shows up as your ${
        topStyle.intention
      } default.`,
    },
    {
      label: "Disagreement",
      text: `When a disagreement surfaces, you're more likely to reach for ${
        STYLE_META[topStyle.intention].shortDef
      } than for ${STYLE_META[priorityStyle].shortDef} — ${
        topStyle.intention
      } is your strongest intention, while ${priorityStyle} sits at the other end of this profile.`,
    },
    {
      label: "Negotiation",
      text: `In negotiation, expect to lean on your ${
        topStyle.intention
      } default — well suited to situations where ${
        STYLE_META[topStyle.intention].contextClause
      }. Deliberately drawing on ${priorityStyle.toLowerCase()} — your least-used intention — can round out that default when the situation calls for it.`,
    },
    {
      label: "Decisions",
      text: `Decisions guided by this profile tend to carry the ${
        STYLE_META[topStyle.intention].axis
      } character of your leading intention — you ${
        STYLE_META[topStyle.intention].strengthClause
      }, though the trade-off is that you ${STYLE_META[topStyle.intention].limitClause}.`,
    },
    {
      label: "Teamwork",
      text: `On a team, this combination — ${styleList(primaryStyles)} leading, ${styleList(
        lowestStyles
      )} trailing — carries a fairly predictable workplace signature. At work: ${
        STYLE_META[topStyle.intention].workplaceImplication
      }.`,
    },
  ];

  const developmentPriorityText = `${priorityStyle} is the intention you draw on least — ${
    STYLE_META[priorityStyle].shortDef
  }, a muscle this profile suggests is underused. Deliberately practicing it, especially the behaviour behind "${
    priorityProfile.lowestItem.text
  }" (rated ${priorityProfile.lowestItem.rating}/5), would broaden the options available when your default approach isn't the best fit.`;

  const executiveSummary: ExecutiveSummary = {
    headline,
    subhead: subheadByStrength[signalStrength],
    keyFindings: keyFindings.slice(0, 4),
    strength: { style: topStyle.intention, text: strengthText },
    tradeoff: { style: topStyle.intention, text: tradeoffText },
    implications,
    developmentPriority: { style: priorityStyle, text: developmentPriorityText },
  };

  // ---- Per-style narratives (Page 9) ----
  const styleNarratives: StyleNarrative[] = inOrder.map((sp) => {
    const meta = STYLE_META[sp.intention];
    const seed = sp.total + sp.highestItem.id;
    const evidenceLine =
      sp.itemRange >= 2
        ? `Within ${sp.intention}, you ${behaviorClause(sp.highestItem, seed)} ("${sp.highestItem.text}", ${
            sp.highestItem.rating
          }/5) but ${behaviorClause(sp.lowestItem, seed + 11)} ("${sp.lowestItem.text}", ${
            sp.lowestItem.rating
          }/5) — a ${wordRange(sp.itemRange)} spread within this style.`
        : `You rated all three ${sp.intention} statements ${wordRange(sp.itemRange)} (${sp.items
            .map((i) => i.rating)
            .join(", ")} out of 5) — a fairly uniform pattern across the behaviours this intention covers.`;
    return {
      intention: sp.intention,
      total: sp.total,
      rank: sp.rank,
      isPrimary: sp.isPrimary,
      isLowest: lowestStyles.includes(sp.intention),
      summary: `Ranked ${sp.rank} of 5 in this profile, at ${sp.total}/15, covering ${
        STYLE_FACET_SUMMARY[sp.intention]
      }.`,
      strengths: meta.strengths,
      limits: meta.limits,
      contexts: meta.usefulContexts,
      workplaceImplication: meta.workplaceImplication,
      evidenceLine,
    };
  });

  // ---- Response Patterns (Page 10-11) ----
  const patterns: PatternEntry[] = [];

  // 1. Assertiveness axis: Competing vs Accommodating
  {
    const [a, b] = ASSERTIVENESS_PAIR;
    const pa = byIntention.get(a)!;
    const pb = byIntention.get(b)!;
    const diff = Math.abs(pa.total - pb.total);
    const higher = pa.total >= pb.total ? pa : pb;
    const lower = pa.total >= pb.total ? pb : pa;
    const close = diff <= 2;
    patterns.push({
      title: close
        ? `${a} and ${b} scores are closely balanced`
        : `${higher.intention} outweighs ${lower.intention} on the assertiveness axis`,
      evidence: `${a}: ${pa.total}/15. ${b}: ${pb.total}/15 (difference of ${diff} point${diff === 1 ? "" : "s"}).`,
      interpretation: close
        ? `Observed pattern: your scores on pursuing your own position (${a}) and yielding to others' (${b}) sit close together, so neither a strongly assertive nor a strongly yielding default stands out from these answers.`
        : `Observed pattern: you rated ${a}-type statements ${higher === pa ? "higher" : "lower"} than ${b}-type statements. Tentative interpretation: this suggests a lean toward ${higher.intention === a ? "holding your own position" : "yielding to others' positions"} when a disagreement puts those two options against each other.`,
      alternative: `An alternative reading: the gap may reflect the specific scenarios these statements describe (e.g. workplace disagreements with team members) rather than a general trait, and could look different in a different context (e.g. with a manager vs. a peer).`,
      workplaceImplication: close
        ? `In practice, expect your response to this axis to depend more on the specific situation than on a fixed default.`
        : `In practice, colleagues may come to expect ${higher.intention === a ? "a fairly firm starting position from you" : "a willingness from you to adapt to their preference"} in disagreements.`,
      reflectionQuestion: `Think of your last two disagreements at work: did you lean toward asserting your view or accommodating the other person's — and did that match what the situation actually called for?`,
    });
  }

  // 2. Engagement axis: Collaborating vs Avoiding
  {
    const [a, b] = ENGAGEMENT_PAIR;
    const pa = byIntention.get(a)!;
    const pb = byIntention.get(b)!;
    const diff = Math.abs(pa.total - pb.total);
    const higher = pa.total >= pb.total ? pa : pb;
    const lower = pa.total >= pb.total ? pb : pa;
    const close = diff <= 2;
    patterns.push({
      title: close
        ? `${a} and ${b} scores are closely balanced`
        : `${higher.intention} outweighs ${lower.intention} on engaging with the issue`,
      evidence: `${a}: ${pa.total}/15. ${b}: ${pb.total}/15 (difference of ${diff} point${diff === 1 ? "" : "s"}).`,
      interpretation: close
        ? `Observed pattern: your willingness to engage openly (${a}) and your tendency to sidestep the issue (${b}) are close in score, so engagement with conflict may depend heavily on the specific issue rather than following one pattern.`
        : `Observed pattern: ${higher.intention} outscored ${lower.intention} by ${diff} points. Tentative interpretation: this points toward ${higher.intention === a ? "engaging directly with disagreements rather than sidestepping them" : "sidestepping disagreements more often than engaging with them directly"}.`,
      alternative: `An alternative reading: a higher Avoiding score does not necessarily mean conflict-averse in general — it may reflect selective avoidance of low-stakes disagreements while still engaging on issues that matter more.`,
      workplaceImplication: `${higher.intention === a ? "Colleagues may rely on you to raise issues directly rather than let them linger." : "Issues you rate as low-stakes may go unaddressed for longer than a counterpart expects, which is worth flagging explicitly rather than leaving implicit."}`,
      reflectionQuestion: `Is there a disagreement you have been putting off? What would change if you raised it directly this week instead of waiting?`,
    });
  }

  // 3. Within-style variance spotlight (always generated; magnitude-aware wording)
  {
    const sp = mostVariedProfile;
    patterns.push({
      title:
        sp.itemRange >= 2
          ? `${sp.intention} shows the most internal variation in your answers`
          : `Your answers were internally consistent across all five intentions`,
      evidence:
        sp.itemRange >= 2
          ? `Within ${sp.intention}: "${sp.highestItem.text}" rated ${sp.highestItem.rating}/5, vs. "${sp.lowestItem.text}" rated ${sp.lowestItem.rating}/5.`
          : `The largest within-style range across all five intentions was ${sp.itemRange} point${sp.itemRange === 1 ? "" : "s"} (in ${sp.intention}).`,
      interpretation:
        sp.itemRange >= 2
          ? `Observed pattern: not every statement within ${sp.intention} was rated the same way. Tentative interpretation: the overall ${sp.intention} score (${sp.total}/15) is a sum, and sums can mask real differences between its specific behaviours — in your case, ${sp.highestItem.facet} rated noticeably higher than ${sp.lowestItem.facet}.`
          : `Observed pattern: every intention's three items were rated within a narrow band. Tentative interpretation: your responses reflect a stable self-view across related statements rather than situational swings, at least as captured by this exercise.`,
      alternative: `An alternative reading: within-style variation here is descriptive, not a sign of inconsistency — the three statements in a style probe related but distinct behaviours, and real people reasonably rate them differently.`,
      workplaceImplication:
        sp.itemRange >= 2
          ? `Treat the ${sp.intention} total as an average, not a single behaviour — you may draw more heavily on ${sp.highestItem.facet} than on ${sp.lowestItem.facet} in practice.`
          : `Your overall style totals are likely a fair summary of the specific behaviours behind them, since the components agreed closely.`,
      reflectionQuestion: `Which specific behaviour inside your top intention do you rely on most — and is there a related behaviour in that same style you underuse?`,
    });
  }

  // 4. Compromising relative to the leading style (always generated)
  {
    const compromising = byIntention.get("Compromising")!;
    const diff = topStyle.total - compromising.total;
    const isLead = topStyle.intention === "Compromising";
    patterns.push({
      title: isLead
        ? "Compromising is itself your leading intention"
        : diff <= 2
        ? `Compromising sits close behind ${topStyle.intention}`
        : `Compromising sits well behind ${topStyle.intention}`,
      evidence: `${topStyle.intention}: ${topStyle.total}/15. Compromising: ${compromising.total}/15.`,
      interpretation: isLead
        ? `Observed pattern: your highest score is Compromising itself, so quick, workable middle-ground outcomes are already your most readily available response to disagreement.`
        : diff <= 2
        ? `Observed pattern: Compromising is close behind your leading intention. Tentative interpretation: when your primary approach (${topStyle.intention}) is not available or not working, a middle-ground settlement appears to be your next most comfortable fallback.`
        : `Observed pattern: Compromising sits a clear distance behind your leading intention. Tentative interpretation: a quick middle-ground settlement is less habitual for you than ${STYLE_META[topStyle.intention].shortDef} — useful to know before assuming "just split the difference" is an easy fallback.`,
      alternative: `An alternative reading: a lower Compromising score can also reflect a preference for fuller resolution (Collaborating) over a quicker partial one, rather than discomfort with negotiation itself.`,
      workplaceImplication: `Before a deadline forces a trade-off, it is worth checking whether a collaborative solution was actually explored, or whether compromise was reached for out of habit.`,
      reflectionQuestion: `In your most recent compromise, did both sides genuinely explore a fuller solution first, or did you settle for the middle ground to save time?`,
    });
  }

  // ---- Workplace Application & Development Plan (Page 12) ----
  const scenario = `Picture a disagreement with a team member about how to proceed on a shared task. Based on this profile, your first instinct is more likely to be ${
    STYLE_META[topStyle.intention].shortDef
  } than ${STYLE_META[priorityStyle].shortDef} — ${topStyle.intention} is your strongest intention (${
    topStyle.total
  }/15), ${priorityStyle} your least-used (${priorityProfile.total}/15). That instinct lets you ${
    STYLE_META[topStyle.intention].strengthClause
  } — the question worth asking yourself in the moment is whether this particular situation is one where ${
    STYLE_META[topStyle.intention].contextClause
  }, or one where ${STYLE_META[priorityStyle].contextClause} would serve you better.`;

  const communicationRecommendations: string[] = [
    `When you notice yourself reaching for ${
      STYLE_META[topStyle.intention].shortDef
    }, pause to name the other person's underlying interest out loud before stating your own position — a direct way to borrow a ${priorityStyle} behaviour without abandoning your default.`,
    `You ${behaviorClause(topStyle.highestItem)} more strongly than anything else in this assessment ("${
      topStyle.highestItem.text
    }", ${topStyle.highestItem.rating}/5) — notice when you are using exactly this behaviour, and ask whether the situation actually calls for it.`,
    `At the other end of this profile, you ${behaviorClause(lowestProfile.lowestItem, 3)} ("${
      lowestProfile.lowestItem.text
    }", ${lowestProfile.lowestItem.rating}/5) — treat this as one specific, practice-able behaviour rather than a general weakness.`,
    `In disagreements with people who outrank you or who have more context on the issue, deliberately weigh ${STYLE_META["Accommodating"].shortDef} and ${STYLE_META["Collaborating"].shortDef} against your default before responding.`,
  ];

  const developmentPriorities: string[] = [
    `Primary: build up ${priorityStyle} — ${
      STYLE_META[priorityStyle].shortDef
    }, currently the intention you draw on least, at ${priorityProfile.total}/15.`,
    `Secondary: watch the trade-off side of your ${topStyle.intention} default — you ${
      STYLE_META[topStyle.intention].limitClause
    }, the natural cost of your strongest intention.`,
  ];

  const reflectionExercises: string[] = [
    `Before your next disagreement, predict in one sentence which of the five intentions you expect to default to — then check afterward whether you did.`,
    `Recall a recent disagreement where ${priorityStyle} would have been the better fit. What specifically held you back from using it?`,
    `Ask one colleague how they experienced your approach in a recent disagreement, and compare it with how you experienced it yourself.`,
  ];

  const roadmap: RoadmapStep[] = [
    {
      week: "Week 1 — Notice",
      focus: `Observe your default`,
      action: `In your next three disagreements, note afterward which intention you leaned on, using this report's five categories.`,
      indicator: `A short written log of 3 instances, each tagged with an intention.`,
    },
    {
      week: "Week 2 — Practice",
      focus: `Apply ${priorityStyle} deliberately`,
      action: `Choose one lower-stakes disagreement and deliberately practice ${STYLE_META[priorityStyle].shortDef}, especially the behaviour behind "${priorityProfile.lowestItem.text}"`,
      indicator: `One documented instance of deliberately using ${priorityStyle} instead of your default.`,
    },
    {
      week: "Week 3 — Calibrate",
      focus: `Get outside feedback`,
      action: `Ask a trusted colleague how they experienced your handling of a recent disagreement.`,
      indicator: `One completed feedback conversation, with the specific feedback noted.`,
    },
    {
      week: "Week 4 — Review",
      focus: `Compare before and after`,
      action: `Re-read your Week 1 log and compare it with how you handled a disagreement in Week 4.`,
      indicator: `A brief written comparison identifying what changed, if anything.`,
    },
  ];

  const workplace: WorkplaceApplication = {
    scenario,
    communicationRecommendations,
    developmentPriorities,
    reflectionExercises,
    roadmap,
  };

  return {
    profile,
    signalStrength,
    topGap,
    totalSpread,
    executiveSummary,
    styleNarratives,
    patterns,
    workplace,
  };
}
