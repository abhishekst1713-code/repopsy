// Question-to-behaviour evidence map for the Conflict-Handling Styles assessment.
// Purely descriptive: for each of the 15 statements, what specific facet of the
// parent style it captures, and the underlying behaviour it probes. No
// population norms, no thresholds borrowed from outside this exercise — only
// the 1-5 rating scale the respondent used.
//
// `behavior` is deliberately written as a second-person, base-verb-form clause
// (e.g. "hold your ground once you've taken a side") rather than a full
// sentence. insights.ts combines it with a frequency qualifier drawn from the
// respondent's own rating on that statement (high/mid/low) — e.g. "you
// consistently hold your ground..." or "you rarely hold your ground..." — so
// the behavioural claim always leads and the rating supplies the qualifier,
// instead of the rating narrating itself.
import "server-only";
import type { ConflictIntention } from "./scoreKey";

export interface StatementEvidence {
  id: number;
  intention: ConflictIntention;
  facet: string; // the specific behaviour this item probes, within its style
  behavior: string; // second-person, base-verb-form description of that behaviour
}

export const STATEMENT_EVIDENCE: Record<number, StatementEvidence> = {
  1: {
    id: 1,
    intention: "Competing",
    facet: "persuasive assertion",
    behavior: "make the case for your own position to bring others around to it",
  },
  5: {
    id: 5,
    intention: "Competing",
    facet: "firmness / resolve",
    behavior: "hold your ground on an issue once you've taken a side",
  },
  7: {
    id: 7,
    intention: "Competing",
    facet: "attachment to own solution",
    behavior: "stay anchored to a solution once you've proposed it",
  },
  2: {
    id: 2,
    intention: "Compromising",
    facet: "negotiated middle ground",
    behavior: "negotiate toward a workable middle position",
  },
  8: {
    id: 8,
    intention: "Compromising",
    facet: "give-and-take",
    behavior: "trade concessions to reach a settlement both sides can live with",
  },
  13: {
    id: 13,
    intention: "Compromising",
    facet: "deadlock-breaking proposal",
    behavior: "step in with a middle-ground proposal to break a stalemate",
  },
  3: {
    id: 3,
    intention: "Accommodating",
    facet: "expectation-satisfying",
    behavior: "put effort into meeting what others expect of you",
  },
  11: {
    id: 11,
    intention: "Accommodating",
    facet: "wish-accommodation",
    behavior: "adjust your own position to accommodate what others want",
  },
  14: {
    id: 14,
    intention: "Accommodating",
    facet: "going along with others",
    behavior: "go along with what others suggest rather than push back",
  },
  4: {
    id: 4,
    intention: "Collaborating",
    facet: "joint investigation",
    behavior: "dig into an issue together with the other person to find a solution you both accept",
  },
  9: {
    id: 9,
    intention: "Collaborating",
    facet: "information exchange",
    behavior: "share information openly so the problem can be worked through jointly",
  },
  12: {
    id: 12,
    intention: "Collaborating",
    facet: "surfacing concerns openly",
    behavior: "bring concerns out into the open rather than sit on them",
  },
  6: {
    id: 6,
    intention: "Avoiding",
    facet: "spotlight avoidance",
    behavior: "stay out of the spotlight and keep a disagreement to yourself",
  },
  10: {
    id: 10,
    intention: "Avoiding",
    facet: "discussion avoidance",
    behavior: "steer clear of an open discussion of the difference",
  },
  15: {
    id: 15,
    intention: "Avoiding",
    facet: "controlling feelings via silence",
    behavior: "stay quiet about a disagreement specifically to keep hard feelings from surfacing",
  },
};

export const STYLE_FACET_SUMMARY: Record<ConflictIntention, string> = {
  Competing: "persuasive assertion, firmness, and attachment to one's own solution",
  Collaborating: "joint investigation, information exchange, and surfacing concerns openly",
  Avoiding: "spotlight avoidance, discussion avoidance, and managing feelings through silence",
  Accommodating: "satisfying expectations, accommodating wishes, and going along with others",
  Compromising: "negotiating middle ground, give-and-take, and breaking deadlocks",
};
