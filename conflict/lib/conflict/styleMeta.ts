// General, non-personalized reference descriptions of the five conflict-handling
// intentions (Thomas-Kilmann-style conflict modes). These are standard
// descriptions of what each mode generally offers and costs — not a claim
// about any individual respondent. Personalization happens in insights.ts by
// wrapping these around the respondent's actual scores and answers.
import "server-only";
import type { ConflictIntention } from "./scoreKey";

export interface StyleMeta {
  intention: ConflictIntention;
  axis: string; // assertiveness/cooperativeness framing
  shortDef: string;
  strengths: string;
  limits: string;
  usefulContexts: string;
  workplaceImplication: string;
  // Additive, second-person-ready counterparts of the fields above, used by
  // insights.ts when building sentences of the form "you {strengthClause}" /
  // "you {limitClause}" / "a situation where {contextClause}". `strengths`,
  // `limits` and `usefulContexts` stay as comma-joined descriptive prose
  // (rendered standalone after a "Strengths:" / "Limits:" / "Useful when:"
  // label on the Style-by-Style page), so they are written in a mix of forms
  // that doesn't always agree grammatically with a "you ___" subject or with
  // "a situation where ___ applies". These three fields carry the same,
  // already-true content rewritten as plain base-verb-form clauses (for
  // strengthClause/limitClause) or situation clauses (for contextClause) so
  // they can be embedded safely in either sentence shape.
  strengthClause: string;
  limitClause: string;
  contextClause: string;
}

export const STYLE_META: Record<ConflictIntention, StyleMeta> = {
  Competing: {
    intention: "Competing",
    axis: "assertive, uncooperative",
    shortDef: "pursuing one's own position without yielding ground",
    strengths:
      "can act quickly and decisively, stands firm on points that matter, and protects important interests when time or principle leaves little room to negotiate",
    limits:
      "can crowd out other people's input, strain working relationships if used by default, and foreclose better solutions that collaborative discussion might surface",
    usefulContexts:
      "emergencies that need a fast call, unpopular decisions that still need implementing, and situations where someone may otherwise take advantage of a more yielding stance",
    workplaceImplication:
      "decisions move quickly, but deliberately creating space for dissent becomes important so other views are not simply overridden",
    strengthClause: "act quickly and decisively, and stand firm on points that genuinely matter",
    limitClause: "crowd out other people's input when this becomes the default rather than the exception",
    contextClause: "time or principle leaves little room to negotiate",
  },
  Collaborating: {
    intention: "Collaborating",
    axis: "assertive, cooperative",
    shortDef: "working with others to find a solution that fully satisfies both sides",
    strengths:
      "tends to produce durable solutions that integrate different perspectives, builds buy-in, and surfaces the underlying issue rather than just its symptoms",
    limits:
      "takes more time and energy than other approaches, can stall when a fast decision is actually needed, and depends on a counterpart who is also willing to engage openly",
    usefulContexts:
      "complex problems where more than one interest is legitimate, and situations where both the quality of the outcome and the long-term relationship matter",
    workplaceImplication:
      "most effective where trust and candor already exist on the team; less efficient as a default when a quick call is genuinely all that is needed",
    strengthClause: "work through an issue until you reach a solution that genuinely satisfies both sides",
    limitClause: "spend more time and energy reaching a decision than a given situation may actually need",
    contextClause: "the problem is complex enough that more than one interest is legitimately at stake",
  },
  Avoiding: {
    intention: "Avoiding",
    axis: "unassertive, uncooperative",
    shortDef: "sidestepping or postponing the disagreement",
    strengths:
      "lets emotional temperature drop before it clouds judgement, keeps energy for the issues that matter more, and avoids conflict that would cost more than it is worth",
    limits:
      "unresolved issues can resurface later, can be read by others as disengagement, and the cost of postponing a real disagreement does not disappear — it accumulates",
    usefulContexts:
      "genuinely trivial issues, moments when more information or a cooling-off period is needed, and situations where confronting the issue head-on would cost more than it would gain",
    workplaceImplication:
      "useful for triage and short-term de-escalation, but risky as the default response whenever a disagreement is substantive",
    strengthClause: "let emotional temperature drop before it clouds anyone's judgement",
    limitClause: "let a real disagreement sit unresolved until it resurfaces later, often at a worse moment",
    contextClause: "the issue is genuinely minor or more information or a cooling-off period is needed first",
  },
  Accommodating: {
    intention: "Accommodating",
    axis: "unassertive, cooperative",
    shortDef: "setting aside one's own position to satisfy another party's",
    strengths:
      "preserves harmony, builds goodwill that can be drawn on later, and makes sense when the other party has more at stake or more expertise on the specific issue",
    limits:
      "one's own interests or expertise can go unvoiced, repeated accommodation without reciprocity can build quiet resentment, and it can be read as lacking conviction",
    usefulContexts:
      "when the issue matters substantially more to the other party, when preserving the relationship outweighs the specific outcome, and when conceding signals good faith",
    workplaceImplication:
      "a stabilizing style for the team, but it benefits from an occasional, deliberate assertive counterbalance on issues that genuinely matter to the individual",
    strengthClause: "set your own position aside to preserve the relationship and build goodwill you can draw on later",
    limitClause: "leave your own interests or expertise unvoiced",
    contextClause: "the issue matters substantially more to the other party than it does to you",
  },
  Compromising: {
    intention: "Compromising",
    axis: "intermediate on both assertiveness and cooperativeness",
    shortDef: "trading concessions to reach a workable middle position",
    strengths:
      "produces a timely, workable outcome under time pressure and works well when two parties with roughly equal standing need to move forward",
    limits:
      "can settle for an outcome that does not fully satisfy either side, and can be reached for as a shortcut past the deeper problem-solving that collaborating offers",
    usefulContexts:
      "deadlocks between parties of comparable power, temporary settlements under a deadline, and as a fallback when a fully collaborative solution is not reachable",
    workplaceImplication:
      "a practical, fast default under pressure, but is not a substitute for collaborative problem-solving when the issue is consequential enough to warrant the extra time",
    strengthClause: "find a timely, workable middle ground even under real time pressure",
    limitClause: "settle for an outcome that doesn't fully satisfy either side",
    contextClause: "two parties of roughly equal standing need to move forward quickly",
  },
};

// Opposed-axis pairings used to describe meaningful score relationships on
// Response Patterns page. These are descriptive axis pairs from the model
// itself (assertiveness and engagement), not claims unique to this respondent.
export const ASSERTIVENESS_PAIR: [ConflictIntention, ConflictIntention] = ["Competing", "Accommodating"];
export const ENGAGEMENT_PAIR: [ConflictIntention, ConflictIntention] = ["Collaborating", "Avoiding"];
