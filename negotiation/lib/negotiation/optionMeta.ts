// Negotiation Style — a plain reading of what each of the 48 options does.
//
// This file adds NO scoring. It records, for every option A-D of every
// situation, two things that can be read directly off the option's own
// wording:
//
//   does    — what the option does to the price, the terms or the timing,
//             stated as an action, not as a motive.
//   posture — which of five concession postures that action takes.
//
// Nothing here infers a personality, a motive or a cause. "Rejects the 75%
// offer with no counter-proposal" is what option 11-A says; it is not a claim
// that the respondent is inflexible. The report keeps this separation
// explicit, because the scored style key and the plain reading of the wording
// do not always agree (see DIVERGENT_OPTIONS below and SCORING_NOTES in
// ./analysis.ts).

export type Posture = "hold" | "concede" | "claim" | "trade" | "defer";

export interface PostureMeta {
  key: Posture;
  label: string;
  /** What the posture does, in one line. Printed in the report's legend. */
  definition: string;
  colour: string;
}

export const POSTURE_ORDER: Posture[] = ["hold", "claim", "trade", "concede", "defer"];

export const POSTURES: Record<Posture, PostureMeta> = {
  hold: {
    key: "hold",
    label: "Hold",
    definition: "Keeps the stated position and declines to move.",
    colour: "#1e3a8a",
  },
  claim: {
    key: "claim",
    label: "Claim",
    definition: "Moves, but prices the move in your own favour.",
    colour: "#2563eb",
  },
  trade: {
    key: "trade",
    label: "Trade",
    definition: "Moves only in exchange for a condition, a substitute or cost recovery.",
    colour: "#0d9488",
  },
  concede: {
    key: "concede",
    label: "Concede",
    definition: "Gives the other side what they asked for, at your own cost.",
    colour: "#b45309",
  },
  defer: {
    key: "defer",
    label: "Defer",
    definition: "Does not settle the point now — checks, delays or redirects.",
    colour: "#64748b",
  },
};

export interface OptionMeta {
  does: string;
  posture: Posture;
}

/** situation id -> option letter -> reading of that option. */
export const OPTION_META: Record<number, Record<"A" | "B" | "C" | "D", OptionMeta>> = {
  1: {
    A: { does: "Waits for the client to recover; sets no terms and recovers no cost.", posture: "concede" },
    B: { does: "Restates the original credit terms and rules out any change.", posture: "hold" },
    C: { does: "Grants time, but prices it well above the cost of the delay.", posture: "claim" },
    D: { does: "Grants staged time and prices it at roughly the cost of the delay.", posture: "trade" },
  },
  2: {
    A: { does: "Takes the discount request to the Finance Director before answering.", posture: "defer" },
    B: { does: "Tests the value of the promised future business before conceding anything.", posture: "trade" },
    C: { does: "Gives a large discount now against an unverified promise.", posture: "concede" },
    D: { does: "Rules out any discount outright.", posture: "hold" },
  },
  3: {
    A: { does: "Grants the 30 days and charges 2% against a 1.5% cost.", posture: "claim" },
    B: { does: "Declares the payment terms non-negotiable.", posture: "hold" },
    C: { does: "Grants the 30 days and recovers exactly the 1.5% cost.", posture: "trade" },
    D: { does: "Grants the 30 days once, at 1.7% — cost plus a small margin.", posture: "trade" },
  },
  4: {
    A: { does: "Paints the trucks and absorbs the whole cost.", posture: "concede" },
    B: { does: "Refers the pricing decision to the Finance Director.", posture: "defer" },
    C: { does: "Does the work for a token Rs. 250 across all six trucks.", posture: "trade" },
    D: { does: "Does the work and charges the full Rs. 325.", posture: "claim" },
  },
  5: {
    A: { does: "Credits the Rs. 2,500 without inspecting the items.", posture: "concede" },
    B: { does: "Lends replacement units while the faulty ones are repaired.", posture: "trade" },
    C: { does: "Holds the decision until the technical team has inspected.", posture: "defer" },
    D: { does: "Replaces both units immediately, taking the faulty ones back.", posture: "concede" },
  },
  6: {
    A: { does: "Trains on site and recovers only travel and subsistence.", posture: "trade" },
    B: { does: "Points them to the open course at the full fee.", posture: "claim" },
    C: { does: "Sends specialists to every branch at no charge.", posture: "concede" },
    D: { does: "Says on-site training is unusual and promises to check.", posture: "defer" },
  },
  7: {
    A: { does: "Substitutes hospitality worth Rs. 3,000 for the cash discount.", posture: "trade" },
    B: { does: "Declines any further concession.", posture: "hold" },
    C: { does: "Gives the cash discount asked for, at 1%.", posture: "concede" },
    D: { does: "Substitutes advertising worth Rs. 3,000 for the cash discount.", posture: "trade" },
  },
  8: {
    A: { does: "Asks passengers to absorb the downgrade in return for free drinks.", posture: "claim" },
    B: { does: "Buys seats back with Rs. 5,000 cash per passenger.", posture: "trade" },
    C: { does: "Buys seats back with a later flight — cheap to give, valued highly.", posture: "trade" },
    D: { does: "Takes no action and relies on no-shows.", posture: "defer" },
  },
  9: {
    A: { does: "Gives the full 5%, conditional on signing immediately.", posture: "trade" },
    B: { does: "Rules out any movement from the quoted price.", posture: "hold" },
    C: { does: "Halves the demand to 2.5% with nothing asked in return.", posture: "concede" },
    D: { does: "Parks the discount demand and presents the offer's value first.", posture: "defer" },
  },
  10: {
    A: { does: "Services now and charges modestly above the standard fee.", posture: "claim" },
    B: { does: "Services now at the standard fee, forgoing the scarcity premium.", posture: "concede" },
    C: { does: "Raises the fee substantially on the strength of the position.", posture: "claim" },
    D: { does: "Keeps the existing schedule and offers the slot in two months.", posture: "hold" },
  },
  11: {
    A: { does: "Rejects the 75% offer with no counter-proposal.", posture: "hold" },
    B: { does: "Accepts 75% for the exposure the contract brings.", posture: "concede" },
    C: { does: "Insists on full rates, justified by the quality of the work.", posture: "claim" },
    D: { does: "Offers a small reduction against a year of guaranteed work.", posture: "trade" },
  },
  12: {
    A: { does: "Names no price and leaves the first number to the buyer.", posture: "defer" },
    B: { does: "Asks the guide price and invites offers below it.", posture: "concede" },
    C: { does: "Asks Rs. 5,000 above the guide price, leaving room to move.", posture: "claim" },
    D: { does: "Asks the guide price and rules out offers.", posture: "hold" },
  },
};

/**
 * A short, neutral label for each situation — the scenario's own facts in a
 * handful of words. Used where the full scenario text would crowd a table.
 * These restate the situation; they add no interpretation.
 */
export const SITUATION_GIST: Record<number, string> = {
  1: "Loyal client stops paying after a fire",
  2: "Discount asked for against promised future business",
  3: "Prompt payer asks for 30 days' extra credit",
  4: "Buyer wants your name painted on six trucks",
  5: "Two items reported faulty on a repeat order",
  6: "Software client asks for on-site training",
  7: "One last concession before a contract is signed",
  8: "Business class overbooked, economy has room",
  9: "Buyer demands 5% before talks begin",
  10: "Competitors are full; you have spare capacity",
  11: "Big builder offers 75% of your rates",
  12: "Setting the asking price for your own car",
};

/**
 * Situations whose scenario explicitly fixes the balance of power, which makes
 * the choice made there more informative than an average item.
 */
export const LEVERAGE_SITUATIONS = {
  /** You hold the stronger hand: scarce capacity, or you set the asking price. */
  strong: [10, 12],
  /** The other side holds the stronger hand, or your own position is weak. */
  weak: [9, 11],
  /** A long-standing relationship is explicitly at stake. */
  relationship: [1, 3, 5],
} as const;

/**
 * Options where the style the answer key scores does not match a plain reading
 * of the option's own wording. Listed so the report can say so where one of
 * them is the respondent's own answer, instead of describing their choice with
 * a label that contradicts what they picked.
 *
 * Derived by reading each option against the four style definitions in
 * ./styles.ts. The answer key itself is untouched.
 */
export const DIVERGENT_OPTIONS: { sid: number; letter: "A" | "B" | "C" | "D"; note: string }[] = [
  { sid: 1, letter: "B", note: "Scored as Balanced, but the option rules out negotiation entirely." },
  { sid: 3, letter: "B", note: "Scored as Balanced, but the option declares the terms non-negotiable." },
  { sid: 5, letter: "D", note: "Scored as Assertive, though the option gives a full, immediate remedy." },
  { sid: 7, letter: "B", note: "Scored as Balanced, but the option refuses any further concession." },
  { sid: 8, letter: "D", note: "Scored as Assertive, though the option takes no action at all." },
  { sid: 9, letter: "B", note: "Scored as Comforting, but the option rules out any movement on price." },
  { sid: 10, letter: "C", note: "Scored as Negotiator, though the option raises the fee unilaterally." },
  { sid: 11, letter: "A", note: "Scored as Balanced, but the option rejects the offer outright." },
  { sid: 12, letter: "D", note: "Scored as Balanced, but the option rules out offers." },
];
