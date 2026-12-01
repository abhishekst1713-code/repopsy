// My Selling Style — the six pressure situations the report reports on.
// Each one groups two or three of the 12 scenarios that put the respondent
// under the same kind of pressure, so "behaviour under pressure" is always
// reported from the answers they actually gave in those scenarios.
//
// Display content only — safe for the client bundle.

export type SituationKey =
  | "resistance"
  | "delay"
  | "pricing"
  | "authority"
  | "objection"
  | "closing";

export interface SituationMeta {
  key: SituationKey;
  /** Section heading in the report. */
  title: string;
  /** Short label for compact UI. */
  short: string;
  /** What the grouped scenarios have in common. */
  frame: string;
}

export const SITUATION_ORDER: SituationKey[] = [
  "objection",
  "pricing",
  "delay",
  "authority",
  "resistance",
  "closing",
];

export const SITUATIONS: Record<SituationKey, SituationMeta> = {
  objection: {
    key: "objection",
    title: "When doubts and objections surface",
    short: "Objections",
    frame:
      "Three scenarios put an unresolved doubt between you and the order: an unproven performance claim, a competitor's account of your weaknesses, and a room that will not say what is holding it back.",
  },
  pricing: {
    key: "pricing",
    title: "When price is challenged",
    short: "Pricing resistance",
    frame:
      "Two scenarios put your price under direct attack — once by a buyer whose self-image depends on never paying list, and once by a long-standing client who accuses you of overcharging him.",
  },
  delay: {
    key: "delay",
    title: "When the decision is delayed",
    short: "Delayed decisions",
    frame:
      "Two scenarios give you a buyer who wants to proceed but will not decide now: one blocked by a spent budget, one by a group that cannot commit on the day.",
  },
  authority: {
    key: "authority",
    title: "When decision-making authority is unclear",
    short: "Unclear authority",
    frame:
      "Three scenarios hide the real decision-maker behind someone else — a contact waiting on his boss, a manager overstating his authority, and a secretary screening the only person who can buy.",
  },
  resistance: {
    key: "resistance",
    title: "When a customer resists or pushes back",
    short: "Customer resistance",
    frame:
      "Two scenarios open with the customer actively against you: one reciting your faults, one deflecting you to the post rather than to a meeting.",
  },
  closing: {
    key: "closing",
    title: "At the closing stage",
    short: "Closing behaviour",
    frame:
      "Three scenarios hand you an opening and a short window — a meeting running out of time, a new contact with no settled policy, and a decision-maker two feet away.",
  },
};
