// Influencing Tactics — psychometric interpretation layer.
//
// ./analysis.ts is descriptive: it reports means, ranks, bands and deltas. This
// module sits on top of it and answers the next question — what does a profile
// of this shape mean?
//
// The instrument is Kipnis, Schmidt & Wilkinson's Profiles of Organizational
// Influence Strategies. The seven tactics and the two-column
// initial/under-resistance design are theirs, so the constructs below are taken
// from that literature rather than invented here:
//
//   - tactic families (Falbe & Yukl 1992): soft / rational / hard
//   - profile elevation, scatter and shape — the standard way any multi-scale
//     profile is read before individual scales are discussed
//   - the four influence styles Kipnis & Schmidt describe
//   - the shift between the two columns, read as an escalation pattern
//
// What this module deliberately does NOT do is claim normative standing. There
// is no reference sample behind these ratings, so nothing here is a percentile
// and nobody is "above average". Every cut-point is either the instrument's own
// printed cut-point or a stated property of the 1-5 rating scale the respondent
// answered on. The style match is reported with its evidence, a confidence and
// the runner-up it was chosen over — never as a verdict.
import "server-only";
import type { TacticKey } from "./groups";
import type { InfluencingAnalysis, TacticAnalysis, Level } from "./analysis";

/** The finished analysis minus this layer, which is what the builders below
 *  read. Keeping it separate stops the two types referring to each other. */
export type AnalysisCore = Omit<InfluencingAnalysis, "interpretation">;

export type TacticFamily = "soft" | "rational" | "hard";
export type InfluenceStyle = "tactician" | "shotgun" | "ingratiator" | "bystander" | "mixed";
export type EscalationPattern = "escalates" | "broadens" | "persists" | "withdraws" | "holds";
export type Confidence = "clear" | "moderate" | "tentative";
export type Reliability = "firm" | "adequate" | "thin";
export type ScatterLabel = "highly differentiated" | "differentiated" | "even" | "flat";

/**
 * Falbe & Yukl's three-way split of influence tactics.
 *
 * Note that Coalition sits in `hard` here while ./analysis.ts counts it among
 * its PERSUASION_TACTICS. The two groupings answer different questions and the
 * report says so where both appear: analysis.ts splits tactics by whether they
 * give someone a reason to agree or raise the cost of refusing, which puts
 * Coalition with persuasion; the family split below follows the published
 * taxonomy, where bringing others in to add weight is a hard tactic because the
 * leverage is numbers rather than argument.
 */
export const TACTIC_FAMILY: Record<TacticKey, TacticFamily> = {
  Friendliness: "soft",
  Reason: "rational",
  Bargaining: "rational",
  Assertiveness: "hard",
  Sanctions: "hard",
  HigherAuthority: "hard",
  Coalition: "hard",
};

export const FAMILY_LABEL: Record<TacticFamily, string> = {
  soft: "Soft tactics",
  rational: "Rational tactics",
  hard: "Hard tactics",
};

export const FAMILY_DEFINITION: Record<TacticFamily, string> = {
  soft: "Working through the relationship — warmth, goodwill and a favourable impression built before the request is made.",
  rational: "Working through the merits — evidence, argument and the exchange of something of value for agreement.",
  hard: "Working through leverage — insistence, consequence, authority or numbers brought to bear on the decision.",
};

export interface FamilyProfile {
  family: TacticFamily;
  label: string;
  definition: string;
  tactics: TacticKey[];
  tacticLabels: string[];
  meanI: number;
  meanII: number;
  delta: number;
  levelI: Level;
  /** This family's share of all rating mass in column I, 0-1. */
  shareI: number;
  shareII: number;
  /** The share this family would take if every statement were rated
   *  identically -- simply its size as a fraction of the seven tactics. Share
   *  is only meaningful read against this, because the families hold 1, 2 and
   *  4 tactics; 33% each is NOT the neutral point. */
  baselineShare: number;
  /** shareI - baselineShare: over- or under-weighted against an even profile. */
  tiltI: number;
}

export interface StyleMatch {
  style: InfluenceStyle;
  label: string;
  /** Kipnis & Schmidt's description of the pattern, not of the person. */
  definition: string;
  confidence: Confidence;
  /** Why this profile matched, in behavioural terms. */
  rationale: string;
  /** The figures behind the match, kept separate from the reading. */
  metrics: string;
  /** The style considered next, and what separated it. */
  runnerUp: string;
  /** What this match cannot settle. */
  caution: string;
}

export interface ProfileShape {
  /** Mean of the seven tactic means. How much influencing behaviour is
   *  reported overall, irrespective of which tactic carries it. */
  elevationI: number;
  elevationII: number;
  elevationDelta: number;
  elevationLevel: Level;
  /** Population SD of the seven tactic means: how selective the repertoire is. */
  scatterI: number;
  scatterII: number;
  scatterLabel: ScatterLabel;
  /** Families ordered by column I mean, highest first. */
  dominantFamily: TacticFamily;
  shapeLine: string;
}

export interface EscalationProfile {
  pattern: EscalationPattern;
  label: string;
  summary: string;
  metrics: string;
  hardDelta: number;
  rationalDelta: number;
  softDelta: number;
  breadthDelta: number;
}

export interface PrecisionNote {
  key: TacticKey;
  label: string;
  itemCount: number;
  /** Mean movement produced by a single rating point: 1 / itemCount. */
  resolution: number;
  reliability: Reliability;
}

export interface Interpretation {
  shape: ProfileShape;
  families: FamilyProfile[];
  byFamily: Record<TacticFamily, FamilyProfile>;
  style: StyleMatch;
  escalation: EscalationProfile;
  precision: PrecisionNote[];
  /** Limits that apply to this interpretation for this respondent. */
  caveats: string[];
}

// ---------------------------------------------------------------------------
// Scale-anchored helpers
// ---------------------------------------------------------------------------

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Same thresholds as analysis.ts levelFor, kept local so the two modules do
 *  not have to import each other's internals. */
function levelFor(m: number): Level {
  if (m >= 4.25) return "very high";
  if (m >= 3.5) return "high";
  if (m >= 2.5) return "moderate";
  if (m >= 1.75) return "low";
  return "very low";
}

/** Population SD. The seven tactics are the whole profile, not a sample of it. */
function sd(values: number[]): number {
  if (values.length === 0) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function scatterLabelFor(s: number): ScatterLabel {
  if (s >= 0.75) return "highly differentiated";
  if (s >= 0.45) return "differentiated";
  if (s >= 0.25) return "even";
  return "flat";
}

function reliabilityFor(itemCount: number): Reliability {
  if (itemCount >= 6) return "firm";
  if (itemCount >= 4) return "adequate";
  return "thin";
}

const fmt = (n: number) => n.toFixed(2);
const signed = (n: number) => (n > 0 ? `+${n.toFixed(2)}` : n.toFixed(2));

// ---------------------------------------------------------------------------
// Families
// ---------------------------------------------------------------------------

function buildFamilies(tactics: TacticAnalysis[]): FamilyProfile[] {
  const totalI = tactics.reduce((a, t) => a + t.meanI, 0);
  const totalII = tactics.reduce((a, t) => a + t.meanII, 0);

  const order: TacticFamily[] = ["soft", "rational", "hard"];
  return order.map((family) => {
    const members = tactics.filter((t) => TACTIC_FAMILY[t.key] === family);
    const sumI = members.reduce((a, t) => a + t.meanI, 0);
    const sumII = members.reduce((a, t) => a + t.meanII, 0);
    const meanI = round2(sumI / members.length);
    const meanII = round2(sumII / members.length);
    return {
      family,
      label: FAMILY_LABEL[family],
      definition: FAMILY_DEFINITION[family],
      tactics: members.map((t) => t.key),
      tacticLabels: members.map((t) => t.label),
      meanI,
      meanII,
      delta: round2(meanII - meanI),
      levelI: levelFor(meanI),
      shareI: totalI > 0 ? round2(sumI / totalI) : 0,
      shareII: totalII > 0 ? round2(sumII / totalII) : 0,
      baselineShare: round2(members.length / tactics.length),
      tiltI: totalI > 0 ? round2(sumI / totalI - members.length / tactics.length) : 0,
    };
  });
}

// ---------------------------------------------------------------------------
// Influence style
// ---------------------------------------------------------------------------

const STYLE_LABEL: Record<InfluenceStyle, string> = {
  tactician: "Tactician",
  shotgun: "Shotgun",
  ingratiator: "Ingratiator",
  bystander: "Bystander",
  mixed: "No single pattern",
};

const STYLE_DEFINITION: Record<InfluenceStyle, string> = {
  tactician:
    "Influence carried mainly by reasoning. The case is built before the request is made, and argument does the work that pressure does for others.",
  shotgun:
    "A high level of influencing activity spread across most of the repertoire. Many tactics are in play at once rather than one being selected for the situation.",
  ingratiator:
    "Influence carried mainly by goodwill. The relationship is warmed first, and the request travels on the strength of it.",
  bystander:
    "Little reported use of any tactic. The pattern describes someone who rarely presses a case through the behaviours this instrument measures.",
  mixed:
    "The profile does not sit cleanly in any one of the four described patterns. Two or more carry comparable weight, which is a common and unremarkable result.",
};

const STYLE_CAUTION: Record<InfluenceStyle, string> = {
  tactician:
    "A reasoning-led profile says nothing about whether the reasoning persuades anyone. The instrument records which tactic is reached for, not how well it lands.",
  shotgun:
    "Breadth here is reported breadth. It can mean a wide repertoire genuinely available, or a readiness to rate many statements highly; the two look identical on this evidence.",
  ingratiator:
    "Warmth rated highly is not the same as warmth that is read as genuine by the people on the receiving end, which this instrument cannot see.",
  bystander:
    "Low ratings throughout can mean influencing is rarely needed in the role, a reluctance to claim behaviours, or genuinely low use. These cannot be separated here.",
  mixed:
    "A mixed result is a statement about the fit of four summary patterns, not about the clarity of the profile itself. The per-tactic readings remain the dependable part.",
};

interface StyleEvaluation {
  style: InfluenceStyle;
  matched: boolean;
  rationale: string;
  metrics: string;
  /** Distance from the nearest decision boundary, used for confidence. */
  margin: number;
}

/**
 * Kipnis & Schmidt derived their four styles from how much influencing activity
 * a respondent reports and which tactic carries it. The rules below reproduce
 * that reading from the figures this engine already computes. They are applied
 * in order and the first match wins, with `mixed` as the honest fallback rather
 * than forcing every profile into one of four boxes.
 */
function matchStyle(
  a: AnalysisCore,
  shape: ProfileShape,
  families: Record<TacticFamily, FamilyProfile>
): StyleMatch {
  const byMean = a.byMeanI;
  const top = byMean[0];
  const second = byMean[1];
  const topMargin = round2(top.meanI - second.meanI);
  const reason = a.byKey.Reason;
  const friendliness = a.byKey.Friendliness;

  const evaluations: StyleEvaluation[] = [
    {
      style: "bystander",
      matched: shape.elevationI < 2.5,
      rationale: `Across all seven tactics your ratings average ${fmt(
        shape.elevationI
      )} — below the "occasionally" anchor on the scale you answered on. Little of this repertoire is reported as being in regular use.`,
      metrics: `Profile elevation ${fmt(shape.elevationI)} / 5.00 · highest tactic ${top.label} at ${fmt(top.meanI)}`,
      margin: round2(2.5 - shape.elevationI),
    },
    {
      style: "shotgun",
      matched: shape.elevationI >= 3.5 && a.breadthI >= 5,
      rationale: `Your ratings average ${fmt(shape.elevationI)} across all seven tactics, with ${
        a.breadthI
      } of 7 at 3.0 or above. That is a high overall level of influencing activity carried by most of the repertoire at once rather than by one selected tactic.`,
      metrics: `Profile elevation ${fmt(shape.elevationI)} / 5.00 · ${a.breadthI} of 7 tactics at 3.0+ · scatter ${fmt(
        shape.scatterI
      )}`,
      margin: Math.min(round2(shape.elevationI - 3.5), round2((a.breadthI - 5) / 2)),
    },
    {
      style: "tactician",
      matched: reason.rankI === 1 && reason.meanI >= 3.5,
      rationale: `Reason is your highest-rated tactic at ${fmt(
        reason.meanI
      )}, in a profile that is otherwise selective rather than uniformly high. Influence is carried by the case you build.`,
      metrics: `Reason ${fmt(reason.meanI)} / 5.00, rank 1 of 7 · profile elevation ${fmt(
        shape.elevationI
      )} · next tactic ${second.label} at ${fmt(second.meanI)}`,
      margin: Math.min(round2(reason.meanI - 3.5), Math.max(topMargin, 0)),
    },
    {
      style: "ingratiator",
      matched: friendliness.rankI === 1 && friendliness.meanI >= 3.5,
      rationale: `Friendliness is your highest-rated tactic at ${fmt(
        friendliness.meanI
      )}. Goodwill is established first and the request travels on it.`,
      metrics: `Friendliness ${fmt(friendliness.meanI)} / 5.00, rank 1 of 7 · soft family ${fmt(
        families.soft.meanI
      )} · profile elevation ${fmt(shape.elevationI)}`,
      margin: Math.min(round2(friendliness.meanI - 3.5), Math.max(topMargin, 0)),
    },
  ];

  const hit = evaluations.find((e) => e.matched);

  // Confidence reflects how far the profile sits from the boundary it was
  // judged against, lowered whenever the response pattern itself is weak
  // evidence. A tie at the top of the profile is the usual reason a clear
  // arithmetic match still gets reported tentatively.
  const weakEvidence =
    a.dataQuality.weakDifferentiationI || a.dataQuality.flatI || !a.dataQuality.complete;

  let confidence: Confidence;
  if (!hit) {
    confidence = "moderate";
  } else if (weakEvidence || top.tiedI) {
    confidence = "tentative";
  } else if (hit.margin >= 0.35) {
    confidence = "clear";
  } else if (hit.margin >= 0.12) {
    confidence = "moderate";
  } else {
    confidence = "tentative";
  }

  if (!hit) {
    const nearest = evaluations
      .slice()
      .sort((x, y) => y.margin - x.margin)
      .find(() => true)!;
    return {
      style: "mixed",
      label: STYLE_LABEL.mixed,
      definition: STYLE_DEFINITION.mixed,
      confidence,
      rationale: `Your highest tactic is ${top.label} at ${fmt(top.meanI)}, with ${
        second.label
      } close behind at ${fmt(second.meanI)} and overall elevation of ${fmt(
        shape.elevationI
      )}. That combination does not meet the conditions for any one of the four described patterns.`,
      metrics: `Profile elevation ${fmt(shape.elevationI)} / 5.00 · scatter ${fmt(shape.scatterI)} · ${
        a.breadthI
      } of 7 tactics at 3.0+`,
      runnerUp: `Closest was ${STYLE_LABEL[nearest.style]}, which this profile misses on its defining condition.`,
      caution: STYLE_CAUTION.mixed,
    };
  }

  const others = evaluations.filter((e) => e.style !== hit.style).sort((x, y) => y.margin - x.margin);
  const runnerUp = others[0];

  return {
    style: hit.style,
    label: STYLE_LABEL[hit.style],
    definition: STYLE_DEFINITION[hit.style],
    confidence,
    rationale: hit.rationale,
    metrics: hit.metrics,
    runnerUp: `${STYLE_LABEL[runnerUp.style]} was the next closest reading of the same figures.`,
    caution: STYLE_CAUTION[hit.style],
  };
}

// ---------------------------------------------------------------------------
// Escalation between the two columns
// ---------------------------------------------------------------------------

const ESCALATION_LABEL: Record<EscalationPattern, string> = {
  escalates: "Escalates",
  broadens: "Broadens",
  persists: "Persists",
  withdraws: "Withdraws",
  holds: "Holds steady",
};

function buildEscalation(
  a: AnalysisCore,
  shape: ProfileShape,
  families: Record<TacticFamily, FamilyProfile>
): EscalationProfile {
  const hardDelta = families.hard.delta;
  const rationalDelta = families.rational.delta;
  const softDelta = families.soft.delta;
  const breadthDelta = a.breadthII - a.breadthI;
  const overall = shape.elevationDelta;

  let pattern: EscalationPattern;
  let summary: string;

  if (overall <= -0.3) {
    pattern = "withdraws";
    summary = `When a colleague pushes back your reported use of these tactics falls rather than rises — overall ${signed(
      overall
    )} across the seven. Resistance reads here as a signal to ease off rather than to press.`;
  } else if (hardDelta >= 0.4) {
    pattern = "escalates";
    summary = `Resistance moves you toward leverage. The hard tactics — ${families.hard.tacticLabels.join(
      ", "
    )} — rise ${signed(hardDelta)} between your first approach and your response to pushback, the largest family movement in your profile.`;
  } else if (breadthDelta >= 2 || (overall >= 0.3 && hardDelta < 0.4)) {
    pattern = "broadens";
    summary = `Resistance widens your repertoire rather than hardening it. ${
      breadthDelta >= 2
        ? `${a.breadthII} of 7 tactics are at 3.0 or above once you meet pushback, against ${a.breadthI} at the outset.`
        : `Overall use rises ${signed(overall)} without the hard tactics carrying the increase.`
    }`;
  } else if (overall >= 0.15) {
    pattern = "persists";
    summary = `You stay with what you opened with and apply more of it. Overall use rises ${signed(
      overall
    )} while the shape of the profile holds, so pushback changes the intensity rather than the method.`;
  } else {
    pattern = "holds";
    summary = `Your two columns are close. Overall use moves ${signed(
      overall
    )} between the first approach and the response to resistance, so the same repertoire is reported in both situations.`;
  }

  return {
    pattern,
    label: ESCALATION_LABEL[pattern],
    summary,
    metrics: `Soft ${signed(softDelta)} · Rational ${signed(rationalDelta)} · Hard ${signed(
      hardDelta
    )} · tactics at 3.0+ ${a.breadthI} → ${a.breadthII}`,
    hardDelta,
    rationalDelta,
    softDelta,
    breadthDelta,
  };
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

export function buildInterpretation(a: AnalysisCore): Interpretation {
  const means = a.tactics.map((t) => t.meanI);
  const meansII = a.tactics.map((t) => t.meanII);

  const elevationI = round2(means.reduce((x, y) => x + y, 0) / means.length);
  const elevationII = round2(meansII.reduce((x, y) => x + y, 0) / meansII.length);
  const scatterI = round2(sd(means));
  const scatterII = round2(sd(meansII));

  const familyList = buildFamilies(a.tactics);
  const byFamily = familyList.reduce((acc, f) => {
    acc[f.family] = f;
    return acc;
  }, {} as Record<TacticFamily, FamilyProfile>);

  const dominant = familyList.slice().sort((x, y) => y.meanI - x.meanI)[0];
  const scatterLabel = scatterLabelFor(scatterI);

  const shape: ProfileShape = {
    elevationI,
    elevationII,
    elevationDelta: round2(elevationII - elevationI),
    elevationLevel: levelFor(elevationI),
    scatterI,
    scatterII,
    scatterLabel,
    dominantFamily: dominant.family,
    shapeLine: `A ${scatterLabel} profile at ${levelFor(
      elevationI
    )} overall elevation, weighted toward ${dominant.label.toLowerCase()}.`,
  };

  const style = matchStyle(a, shape, byFamily);
  const escalation = buildEscalation(a, shape, byFamily);

  const precision: PrecisionNote[] = a.tactics.map((t) => ({
    key: t.key,
    label: t.label,
    itemCount: t.itemCount,
    resolution: round2(t.resolution),
    reliability: reliabilityFor(t.itemCount),
  }));

  // Limits that apply to this particular respondent, stated on the page rather
  // than left for the reader to infer.
  const caveats: string[] = [
    "These readings describe a pattern in self-reported behaviour. They are not a measure of how effective any tactic is for you, which this instrument does not ask about.",
    "No reference sample sits behind these figures. Nothing here is a percentile, and no tactic is high or low relative to other people — only relative to the scale's own anchors and the instrument's printed cut-points.",
  ];

  const thin = precision.filter((p) => p.reliability === "thin");
  if (thin.length > 0) {
    caveats.push(
      `${thin
        .map((p) => p.label)
        .join(" and ")} rest${thin.length === 1 ? "s" : ""} on ${
        thin.length === 1 ? `only ${thin[0].itemCount} statements` : "three statements or fewer"
      }, so a single rating moves the figure further there than elsewhere. Readings involving ${
        thin.length === 1 ? "it" : "them"
      } carry correspondingly less weight.`
    );
  }
  if (style.confidence === "tentative") {
    caveats.push(
      "The style match above is reported tentatively: either the profile sits close to a boundary between patterns, or the ratings do not differentiate sharply enough for the match to be firm."
    );
  }
  if (a.dataQuality.identicalColumns) {
    caveats.push(
      "Both columns were rated identically, so nothing in this report about movement under resistance can be read as a finding about you."
    );
  }

  return { shape, families: familyList, byFamily, style, escalation, precision, caveats };
}

export { STYLE_LABEL, STYLE_DEFINITION };
