// My Selling Style — interpretation of the top-two style COMBINATION.
//
// The report never presents the highest-scoring style alone. Where two styles
// are close, the combination is what actually describes the person, so each of
// the six possible pairs has an interpretation written for it — once with the
// first style leading, once with the second — plus a reading for the case where
// the two are tied.
//
// Display content only — safe for the client bundle.

import type { SellingStyleKey } from "./styles";

export interface BlendMeta {
  /** Name for the combination, used as a sub-headline. */
  title: string;
  /** What the pairing means when the first-listed style leads. */
  leadFirst: string;
  /** What the pairing means when the second-listed style leads. */
  leadSecond: string;
  /** Reading when the two are level. */
  tied: string;
  /** The tension the combination creates, which the reader should watch. */
  tension: string;
}

function pairId(a: SellingStyleKey, b: SellingStyleKey): string {
  return [a, b].sort().join("-");
}

const BLENDS: Record<string, BlendMeta> = {
  // AD–AM : Adaptive Diplomat + Assertive Closer
  "AD-AM": {
    title: "Commercial urgency with political footwork",
    leadSecond:
      "Your drive to a decision leads, and your situational reading supports it. You push for commitment, but you choose the route to it with some care — reading who really decides and what the situation will allow before you apply pressure. This is an effective combination in competitive accounts: you move faster than a purely consultative seller and you are harder to block than a purely direct one.",
    leadFirst:
      "Your situational reading leads, with real closing drive behind it. You find the route first and then move on it decisively, which means you are rarely stalled by the obvious obstacle and rarely slow once you have found the way round it. Buyers tend to experience you as resourceful rather than pushy.",
    tied:
      "These two run level in your answers: you are as likely to engineer a route as to press directly, and you switch between them by situation rather than by habit. That range is genuinely useful. The thing to watch is consistency — a buyer who meets the direct version and then the diplomatic one may not be sure which is you.",
    tension:
      "Both of these move fast, and neither spends much time on diagnosis. The combination is strongest where you already understand the market and weakest where the buyer's problem is not what it appears to be.",
  },
  // ADV–AM : Trusted Advisor + Assertive Closer
  "ADV-AM": {
    title: "Consultative depth with commercial urgency",
    leadSecond:
      "Your closing drive leads, with genuine diagnostic instinct behind it. You ask for the decision, but you have usually done the work to know whether you should — which makes your directness credible rather than merely forceful. This is a strong commercial combination, and the one most likely to be trusted by buyers who dislike being sold to.",
    leadFirst:
      "Your diagnostic instinct leads, with real willingness to ask. You establish the problem properly and then move to a decision rather than waiting for fit to become self-evident — which is the combination that resolves the classic advisory weakness of long, well-understood, undecided opportunities.",
    tied:
      "These two run level in your answers: you investigate and you ask, in roughly equal measure. That is the most commercially balanced pairing available in this exercise. The risk is not in either behaviour but in the switch — deciding, in the moment, whether this situation needs another question or the question.",
    tension:
      "One of these wants more information and the other wants a decision. Expect to feel that pull in the middle of a sale; the useful discipline is deciding in advance what you need to know in order to ask.",
  },
  // AM–SA : Assertive Closer + Sympathetic Partner
  "AM-SA": {
    title: "Direct drive with a strong relational brake",
    leadFirst:
      "Your drive to a decision leads, with real interpersonal sensitivity underneath it. You will press, but you notice the cost of pressing and you pull back when a relationship is at stake. Buyers get a seller who is clear about what they want and who does not run over them to get it.",
    leadSecond:
      "Your relational instinct leads, with genuine closing capability in reserve. You protect the relationship first and the commercial position second, but — unlike a purely accommodating seller — you can and do ask when it matters. The development task is making that capability available on purpose rather than occasionally.",
    tied:
      "These two run level in your answers, and they are the most directly opposed pair in this exercise. You press and you accommodate in roughly equal measure, which can look inconsistent from the buyer's side: firm on one occasion, yielding on the next, with no visible rule.",
    tension:
      "This is the sharpest internal tension of any pairing here: one instinct creates pressure and the other removes it. Decide the position before the conversation, because deciding it during the conversation is how concessions happen.",
  },
  // AD–ADV : Adaptive Diplomat + Trusted Advisor
  "AD-ADV": {
    title: "Situational reading with diagnostic depth",
    leadFirst:
      "Your situational reading leads, supported by real diagnostic instinct. You work out both what the situation will allow and what the buyer actually needs, which makes you formidable in complex, multi-stakeholder accounts where the stated obstacle is never the real one.",
    leadSecond:
      "Your diagnostic instinct leads, with strong political literacy behind it. You establish the real problem and you know who has to agree before anything can happen — the combination that avoids the classic advisory failure of selling a perfect answer to someone who cannot buy it.",
    tied:
      "These two run level in your answers: you investigate the problem and you read the politics, in roughly equal measure. In complex sales this is the most capable diagnostic pairing available. It is also the slowest.",
    tension:
      "Neither of these pushes for a decision. Together they produce an extremely well-understood opportunity that may have no date on it — the pairing most at risk of a long, friendly, unresolved sales cycle.",
  },
  // AD–SA : Adaptive Diplomat + Sympathetic Partner
  "AD-SA": {
    title: "Low-friction influence through people",
    leadFirst:
      "Your situational reading leads, with genuine warmth behind it. You work through people rather than past them, and they help you because they want to. Gatekeepers, influencers and difficult contacts are where this combination is strongest.",
    leadSecond:
      "Your relational instinct leads, with real tactical awareness behind it. You build standing first and then use it intelligently, choosing the moment and the route rather than relying on goodwill alone.",
    tied:
      "These two run level in your answers: you adapt and you accommodate in roughly equal measure. Almost nobody finds you difficult to deal with, which is a genuine commercial asset and a hard pattern to convert into decisions.",
    tension:
      "Neither of these asks. This is the pairing most likely to produce warm, accessible, long-running relationships with no commitment in them — and the one where a single, plainly-stated ask would change the most.",
  },
  // ADV–SA : Trusted Advisor + Sympathetic Partner
  "ADV-SA": {
    title: "Trusted counsel built on genuine care",
    leadFirst:
      "Your diagnostic instinct leads, with real warmth behind it. Clients treat you as both expert and ally, which is the most durable relationship position in this exercise — difficult for a competitor to displace on price, specification or service.",
    leadSecond:
      "Your relational instinct leads, with genuine expertise behind it. You earn trust first and demonstrate competence second, which works well with cautious buyers and more slowly with ones who want the credentials up front.",
    tied:
      "These two run level in your answers: you diagnose and you accommodate in roughly equal measure. Your clients are likely to be loyal, candid and long-standing.",
    tension:
      "Neither of these creates urgency, and both are comfortable taking work away rather than asking for a decision. Expect long cycles and an optimistic forecast; the corrective is a date agreed with the buyer at the first meeting.",
  },
};

export type BlendLead = "first" | "second" | "tied";

export interface ResolvedBlend extends Omit<BlendMeta, "leadFirst" | "leadSecond" | "tied"> {
  /** The interpretation that applies to this respondent's ordering. */
  reading: string;
  tied: boolean;
}

/**
 * Resolve the combination for a primary and secondary style. `tied` selects the
 * level reading rather than an ordered one.
 */
export function resolveBlend(
  primary: SellingStyleKey,
  secondary: SellingStyleKey,
  tied: boolean
): ResolvedBlend | null {
  const meta = BLENDS[pairId(primary, secondary)];
  if (!meta) return null;

  // In the pair id the two keys are sorted, so "first" means the
  // alphabetically-earlier key leads.
  const sorted = [primary, secondary].sort();
  const reading = tied
    ? meta.tied
    : sorted[0] === primary
      ? meta.leadFirst
      : meta.leadSecond;

  return { title: meta.title, reading, tension: meta.tension, tied };
}
