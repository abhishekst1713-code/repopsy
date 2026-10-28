// Rule-based (no LLM) narrative engine for the Conflict-Handling Styles report.
// Everything here is a deterministic function of the respondent's own totals,
// per-item ratings and the fixed scoring key — never population norms,
// percentiles, thresholds imported from outside this exercise, or invented
// psychological claims. This file IS the graceful fallback: there is no AI
// call to fail, so report generation can never silently degrade.
import "server-only";
import type { ConflictScores } from "./scoring";
import { CONFLICT_ORDER, CONFLICT_MAPPING, type ConflictIntention } from "./scoreKey";
import { STATEMENT_EVIDENCE } from "./evidenceMap";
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
  const headline =
    primaryStyles.length > 1
      ? `A balanced profile across ${styleList(primaryStyles)} (each ${totals[primaryStyles[0]]}/15)`
      : `${primaryStyles[0]} leads your profile at ${totals[primaryStyles[0]]}/15`;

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
  const topStyle = inOrder.find((p) => p.isPrimary)!;

  if (primaryStyles.length > 1) {
    keyFindings.push(
      `Your highest scores are tied between ${styleList(primaryStyles)}, each at ${totals[primaryStyles[0]]}/15 — the three lowest-weighted statements for each of those intentions were rated similarly highly, so no single default emerged from your answers.`
    );
  } else {
    keyFindings.push(
      `${topStyle.intention} is your highest-scoring intention at ${topStyle.total}/15, ${topGap} point${topGap === 1 ? "" : "s"} ahead of the next-highest intention — your highest-rated statement in this group was "${topStyle.highestItem.text}" (rated ${topStyle.highestItem.rating}/5).`
    );
  }

  const lowestProfile = inOrder.find((p) => p.intention === lowestStyles[0])!;
  keyFindings.push(
    `${styleList(lowestStyles)} scored lowest at ${lowestProfile.total}/15, making it the approach you drew on least across these 15 statements; your lowest-rated statement overall was "${lowestProfile.lowestItem.text}" (rated ${lowestProfile.lowestItem.rating}/5).`
  );

  const mostVariedProfile = inOrder.reduce((a, b) => (b.itemRange > a.itemRange ? b : a));
  if (mostVariedProfile.itemRange >= 2) {
    keyFindings.push(
      `Within ${mostVariedProfile.intention}, your three ratings were ${wordRange(mostVariedProfile.itemRange)} (ranging from ${mostVariedProfile.lowestItem.rating} to ${mostVariedProfile.highestItem.rating} out of 5) — you rated "${mostVariedProfile.highestItem.text}" a ${mostVariedProfile.highestItem.rating} but "${mostVariedProfile.lowestItem.text}" only a ${mostVariedProfile.lowestItem.rating}, so this intention shows up unevenly depending on the specific behaviour.`
    );
  } else {
    keyFindings.push(
      `Across all five intentions, your three-item ratings were consistently close together (no intention had a within-style range over 1 point), suggesting your answers to related statements were internally steady rather than scattered.`
    );
  }

  if (signalStrength === "ambiguous") {
    keyFindings.push(
      `Your five totals span only ${totalSpread} point${totalSpread === 1 ? "" : "s"} (from ${lowestTotal} to ${Math.max(...sortedTotalsDesc)}), the narrowest possible reading from this exercise — treat any single "leading style" in this report as provisional rather than a settled default.`
    );
  } else {
    keyFindings.push(
      `Your five totals span ${totalSpread} points, from ${lowestTotal}/15 (${styleList(lowestStyles)}) up to ${Math.max(...sortedTotalsDesc)}/15 (${styleList(primaryStyles)}), giving this profile a clear enough spread to compare your intentions against one another.`
    );
  }

  const strengthMeta = STYLE_META[topStyle.intention];
  const strengthText = `Your ${topStyle.intention} score of ${topStyle.total}/15 points to a readiness to use ${strengthMeta.shortDef}; in practice that ${strengthMeta.strengths.split(",")[0]}.`;

  const tradeoffText = `The same tendency ${strengthMeta.limits.split(",")[0]} — worth watching for, since it is the direct cost of the same behaviour that is your strength.`;

  const implications: Implication[] = [
    {
      label: "Communication",
      text: `In conversation, this profile leans toward ${STYLE_META[topStyle.intention].shortDef} (${topStyle.intention}, ${topStyle.total}/15) — your highest-rated statement here was "${topStyle.highestItem.text}" (${topStyle.highestItem.rating}/5).`,
    },
    {
      label: "Disagreement",
      text: `Given a ${topStyle.total}/15 ${topStyle.intention} score, disagreements are more likely to be approached through ${STYLE_META[topStyle.intention].shortDef} than through ${STYLE_META[priorityStyle].shortDef} (your ${priorityStyle} score was ${priorityProfile.total}/15).`,
    },
    {
      label: "Negotiation",
      text: `In negotiation, this profile suggests leaning on ${STYLE_META[topStyle.intention].usefulContexts.split(",")[0]}; deliberately bringing in ${priorityStyle.toLowerCase()} (${priorityProfile.total}/15) can round out that default.`,
    },
    {
      label: "Decisions",
      text: `Decisions will tend to reflect the ${STYLE_META[topStyle.intention].axis} posture — ${STYLE_META[topStyle.intention].strengths.split(",")[0]}, with the trade-off that ${STYLE_META[topStyle.intention].limits.split(",")[0]}.`,
    },
    {
      label: "Teamwork",
      text: `On a team, this combination (${styleList(primaryStyles)} highest at ${totals[primaryStyles[0]]}/15, ${styleList(lowestStyles)} lowest at ${lowestTotal}/15) is likely to read as ${STYLE_META[topStyle.intention].workplaceImplication}.`,
    },
  ];

  const developmentPriorityText = `${priorityStyle} was your lowest-scoring intention (${priorityProfile.total}/15). Deliberately practicing ${STYLE_META[priorityStyle].shortDef} — especially the behaviour behind "${priorityProfile.lowestItem.text}" (rated ${priorityProfile.lowestItem.rating}/5) — would broaden the options available when your default approach is not the best fit.`;

  const executiveSummary: ExecutiveSummary = {
    headline,
    subhead: subheadByStrength[signalStrength],
    keyFindings: keyFindings.slice(0, 4),
    strength: { style: topStyle.intention, text: strengthText },
    tradeoff: { style: topStyle.intention, text: tradeoffText },
    implications,
    developmentPriority: { style: priorityStyle, text: developmentPriorityText },
  };

  // ---- Per-style narratives (Page 3) ----
  const styleNarratives: StyleNarrative[] = inOrder.map((sp) => {
    const meta = STYLE_META[sp.intention];
    const evidenceLine =
      sp.itemRange >= 2
        ? `Your ratings ranged from ${sp.lowestItem.rating} ("${sp.lowestItem.text}") to ${sp.highestItem.rating} ("${sp.highestItem.text}") — ${wordRange(sp.itemRange)} within this style.`
        : `Your three ratings here were ${wordRange(sp.itemRange)} (${sp.items.map((i) => i.rating).join(", ")} out of 5), so this score reflects a fairly uniform response pattern.`;
    return {
      intention: sp.intention,
      total: sp.total,
      rank: sp.rank,
      isPrimary: sp.isPrimary,
      isLowest: lowestStyles.includes(sp.intention),
      summary: `${sp.total}/15 — rank ${sp.rank} of 5 in this profile.`,
      strengths: meta.strengths,
      limits: meta.limits,
      contexts: meta.usefulContexts,
      workplaceImplication: meta.workplaceImplication,
      evidenceLine,
    };
  });

  // ---- Response Patterns (Page 4) ----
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

  // ---- Workplace Application & Development Plan (Page 5) ----
  const scenario = `Picture a disagreement with a team member about how to proceed on a shared task. Based on this profile, your first instinct is more likely to be ${STYLE_META[topStyle.intention].shortDef} (${topStyle.intention}, ${topStyle.total}/15) than ${STYLE_META[priorityStyle].shortDef} (${priorityStyle}, ${priorityProfile.total}/15). That instinct ${STYLE_META[topStyle.intention].strengths.split(",")[0]} — the open question worth asking yourself in the moment is whether this particular disagreement is one of the situations where ${STYLE_META[topStyle.intention].usefulContexts.split(",")[0]} applies, or one where ${STYLE_META[priorityStyle].usefulContexts.split(",")[0]} would serve better.`;

  const communicationRecommendations: string[] = [
    `When you notice yourself reaching for ${STYLE_META[topStyle.intention].shortDef}, pause to name the other person's underlying interest out loud before stating your own position — a direct way to borrow a ${priorityStyle} behaviour without abandoning your default.`,
    `Your highest-rated statement was "${topStyle.highestItem.text}" (${topStyle.highestItem.rating}/5) — notice when you are using exactly this behaviour, and ask whether the situation actually calls for it.`,
    `Your lowest-rated statement overall was "${lowestProfile.lowestItem.text}" (${lowestProfile.lowestItem.rating}/5) — treat this as a specific, practice-able behaviour rather than a general weakness.`,
    `In disagreements with people who outrank you or who have more context on the issue, deliberately weigh ${STYLE_META["Accommodating"].shortDef} and ${STYLE_META["Collaborating"].shortDef} against your default before responding.`,
  ];

  const developmentPriorities: string[] = [
    `Primary: ${priorityStyle} (${priorityProfile.total}/15) — ${STYLE_META[priorityStyle].shortDef}.`,
    `Secondary: keep an eye on the trade-off side of ${topStyle.intention} (${STYLE_META[topStyle.intention].limits.split(",")[0]}), since it is the natural cost of your strongest intention.`,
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
