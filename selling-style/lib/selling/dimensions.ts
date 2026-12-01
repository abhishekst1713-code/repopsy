// My Selling Style — behavioural dimension definitions.
//
// IMPORTANT SCOPE NOTE. These are NOT independent psychometric scales and they
// are NOT normed against a population. They are a transparent re-aggregation of
// the SAME 12 choices the respondent already made: each of the 48 answer
// options carries a small, fixed set of loadings (see ./evidenceMap), and a
// dimension index is simply the share of the loading available across the 12
// scenarios that the respondent's own chosen options actually carried. Nothing
// here is inferred from anything the respondent did not choose.
//
// Consequence of that design, stated plainly in the report: an index measures
// EMPHASIS WITHIN THIS EXERCISE. It is not ability, and not standing relative
// to other people.
//
// Display content only — safe for the client bundle.

export type DimensionKey =
  | "ASSERT"
  | "EMPATHY"
  | "ADAPT"
  | "DECISION"
  | "RISK"
  | "RELATE"
  | "INFLUENCE"
  | "CLOSE";

export interface DimensionMeta {
  key: DimensionKey;
  name: string;
  /** Short label for tight chart axes. */
  axis: string;
  /** What the dimension tracks across the 12 scenarios. */
  definition: string;
  /** Behaviour implied by a high emphasis. */
  highBehaviour: string;
  /** Behaviour implied by a low emphasis — a trade-off, not a deficit. */
  lowBehaviour: string;
  /** Practical consequence in a sales conversation when this runs high. */
  highImplication: string;
  /** Practical consequence in a sales conversation when this runs low. */
  lowImplication: string;
}

export const DIMENSION_ORDER: DimensionKey[] = [
  "ASSERT",
  "CLOSE",
  "INFLUENCE",
  "DECISION",
  "ADAPT",
  "EMPATHY",
  "RELATE",
  "RISK",
];

export const DIMENSIONS: Record<DimensionKey, DimensionMeta> = {
  ASSERT: {
    key: "ASSERT",
    name: "Assertiveness & Confidence",
    axis: "Assertiveness",
    definition:
      "How often you chose to state a position, hold a line or take the lead in the conversation rather than soften it or hand the initiative back.",
    highBehaviour:
      "you tend to say the difficult thing out loud, and you are comfortable being the one who sets the direction of a meeting",
    lowBehaviour:
      "you tend to leave room rather than press, and you often let the buyer set the pace of the conversation",
    highImplication:
      "buyers rarely leave a meeting with you unclear about where you stand — though a buyer who needs space can experience the same directness as pressure",
    lowImplication:
      "buyers feel unhurried with you, but conversations can end without a clear position having been put on the table",
  },
  CLOSE: {
    key: "CLOSE",
    name: "Goal Orientation & Closing Behaviour",
    axis: "Closing drive",
    definition:
      "How often your chosen response moved the conversation toward a commitment — an order, a signature, a dated decision — rather than toward further discussion.",
    highBehaviour:
      "you work toward a stated commitment and you are willing to ask for it in the meeting you are already in",
    lowBehaviour:
      "you work toward understanding and goodwill first, and tend to let the commitment arrive rather than request it",
    highImplication:
      "deals in your pipeline tend to resolve rather than drift — though an early ask can close off a buyer who was not ready to be asked",
    lowImplication:
      "buyers rarely feel chased, but opportunities can stay open long past the point where a decision was available",
  },
  INFLUENCE: {
    key: "INFLUENCE",
    name: "Persuasion & Influence",
    axis: "Persuasion",
    definition:
      "How often you chose to build a case — evidence, a reframe, a benefit, a reason to act — rather than rely on the relationship or on the buyer's own momentum.",
    highBehaviour:
      "you argue a position, and you reach for a reframe when the buyer's view is in the way",
    lowBehaviour:
      "you rely on rapport and on the buyer reaching their own conclusion rather than on constructing an argument",
    highImplication:
      "you can shift a buyer who has already made up their mind — though a well-made case can feel like a rebuttal to a buyer who wanted to be heard",
    lowImplication:
      "you avoid the adversarial feel of debate, but a buyer holding a wrong assumption tends to keep it",
  },
  DECISION: {
    key: "DECISION",
    name: "Decision-Making Orientation",
    axis: "Owning the next step",
    definition:
      "How often you chose to own the next step yourself — investigate, diagnose, route around a blockage, name the next action — rather than leave the next move to the customer.",
    highBehaviour:
      "you leave situations with a specific next action that belongs to you, and you will do work to find out what is really going on before deciding",
    lowBehaviour:
      "you tend to respond to what the situation offers rather than to engineer the next step",
    highImplication:
      "opportunities keep moving because you are the one moving them, and you tend to find the real constraint earlier than most",
    lowImplication:
      "you stay responsive and easy to deal with, but momentum depends on the customer supplying it",
  },
  ADAPT: {
    key: "ADAPT",
    name: "Adaptability & Situational Awareness",
    axis: "Adaptability",
    definition:
      "How often you read the real constraint in a situation — the budget cycle, the politics, the unspoken limit on someone's authority — and changed tactic to fit it.",
    highBehaviour:
      "you adjust the approach to the situation in front of you rather than running the same play, and you notice the constraint behind what the buyer actually said",
    lowBehaviour:
      "you bring a consistent approach to each situation rather than retuning it to the context",
    highImplication:
      "you are effective in politically complex accounts where the stated obstacle is not the real one — though constant adjustment can leave your own position hard to pin down",
    lowImplication:
      "buyers get a predictable, consistent version of you, but a situation that needed a different play tends to get the standard one",
  },
  EMPATHY: {
    key: "EMPATHY",
    name: "Empathy & Interpersonal Sensitivity",
    axis: "Empathy",
    definition:
      "How often your chosen response attended to the other person's position — their pressure, their pride, their need not to lose face — before attending to the sale.",
    highBehaviour:
      "you register how a situation feels from the buyer's side, and you protect their standing in it",
    lowBehaviour:
      "you keep the conversation on the substance rather than on how the buyer is experiencing it",
    highImplication:
      "buyers under pressure tell you things they do not tell other suppliers — though their discomfort can become a reason you do not ask",
    lowImplication:
      "conversations stay efficient and task-focused, but a buyer who needed acknowledgement first may not open up",
  },
  RELATE: {
    key: "RELATE",
    name: "Relationship-Building Orientation",
    axis: "Relationship focus",
    definition:
      "How often you invested in the relationship — time, presence, trust, an ally inside the account — ahead of the immediate transaction.",
    highBehaviour:
      "you build standing inside an account, and you will spend a meeting on the relationship when the transaction could have been pushed",
    lowBehaviour:
      "you keep the relationship in service of the transaction rather than ahead of it",
    highImplication:
      "your accounts survive a change of contact, a bad quarter or a competitor's price — though relationship depth can quietly substitute for commercial progress",
    lowImplication:
      "your time goes to live opportunities, but an account can be lost when the one person who knew you leaves",
  },
  RISK: {
    key: "RISK",
    name: "Risk Tolerance & Uncertainty Handling",
    axis: "Risk tolerance",
    definition:
      "How often you accepted exposure to get an opportunity moving — a concession, an awkward conversation, going around a gatekeeper, acting before you were certain.",
    highBehaviour:
      "you will take the uncomfortable or exposed route when the safe route has stalled",
    lowBehaviour:
      "you prefer to keep the situation stable and reduce exposure before acting",
    highImplication:
      "blocked opportunities get unblocked, because you are willing to do the thing that might not work — though the same instinct produces avoidable damage to relationships and to margin",
    lowImplication:
      "you rarely create a problem that was not already there, but an opportunity that needed a bold move can sit still",
  },
};

/** Emphasis bands. Deliberately verbal, not numeric, in report prose. */
export type EmphasisBand = "pronounced" | "strong" | "moderate" | "selective" | "low";

export const EMPHASIS_LABEL: Record<EmphasisBand, string> = {
  pronounced: "Pronounced",
  strong: "Strong",
  moderate: "Moderate",
  selective: "Selective",
  low: "Low emphasis",
};

export function emphasisBand(index: number): EmphasisBand {
  if (index >= 70) return "pronounced";
  if (index >= 52) return "strong";
  if (index >= 35) return "moderate";
  if (index >= 18) return "selective";
  return "low";
}
