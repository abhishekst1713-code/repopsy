// Question-to-behaviour evidence map for the Conflict-Handling Styles assessment.
// Purely descriptive: for each of the 15 statements, what specific facet of the
// parent style it captures, and what a high vs. low rating on THAT statement
// suggests. No population norms, no thresholds borrowed from outside this
// exercise — only the 1-5 rating scale the respondent used.
import "server-only";
import type { ConflictIntention } from "./scoreKey";

export interface StatementEvidence {
  id: number;
  intention: ConflictIntention;
  facet: string; // the specific behaviour this item probes, within its style
  highMeaning: string; // what rating this item 4-5 tends to indicate
  lowMeaning: string; // what rating this item 1-2 tends to indicate
}

export const STATEMENT_EVIDENCE: Record<number, StatementEvidence> = {
  1: {
    id: 1,
    intention: "Competing",
    facet: "persuasive assertion",
    highMeaning: "actively argues the merits of their own position to move others toward it",
    lowMeaning: "rarely leads with a case for their own position",
  },
  5: {
    id: 5,
    intention: "Competing",
    facet: "firmness / resolve",
    highMeaning: "holds their ground on an issue once they have taken a side",
    lowMeaning: "is quick to loosen their grip on a position once it is challenged",
  },
  7: {
    id: 7,
    intention: "Competing",
    facet: "attachment to own solution",
    highMeaning: "tends to stay anchored to a solution they have already proposed",
    lowMeaning: "lets go of a proposed solution relatively easily",
  },
  2: {
    id: 2,
    intention: "Compromising",
    facet: "negotiated middle ground",
    highMeaning: "actively negotiates toward a workable middle position",
    lowMeaning: "rarely initiates a negotiation toward a middle position",
  },
  8: {
    id: 8,
    intention: "Compromising",
    facet: "give-and-take",
    highMeaning: "readily trades concessions to reach a mutual settlement",
    lowMeaning: "is reluctant to trade concessions",
  },
  13: {
    id: 13,
    intention: "Compromising",
    facet: "deadlock-breaking proposal",
    highMeaning: "proactively proposes a middle ground specifically to break a stalemate",
    lowMeaning: "rarely steps in to propose a way out of a stalemate",
  },
  3: {
    id: 3,
    intention: "Accommodating",
    facet: "expectation-satisfying",
    highMeaning: "puts effort into meeting what others expect of them",
    lowMeaning: "gives limited weight to others' expectations",
  },
  11: {
    id: 11,
    intention: "Accommodating",
    facet: "wish-accommodation",
    highMeaning: "adjusts their own position to accommodate what others want",
    lowMeaning: "rarely adjusts their position to suit others' wishes",
  },
  14: {
    id: 14,
    intention: "Accommodating",
    facet: "going along with others",
    highMeaning: "is willing to go along with others' suggestions",
    lowMeaning: "seldom simply goes along with what others suggest",
  },
  4: {
    id: 4,
    intention: "Collaborating",
    facet: "joint investigation",
    highMeaning: "investigates an issue together with others to find a solution both sides accept",
    lowMeaning: "rarely invests in jointly investigating an issue before deciding",
  },
  9: {
    id: 9,
    intention: "Collaborating",
    facet: "information exchange",
    highMeaning: "exchanges accurate information openly so the problem can be solved jointly",
    lowMeaning: "shares less information when working through a disagreement",
  },
  12: {
    id: 12,
    intention: "Collaborating",
    facet: "surfacing concerns openly",
    highMeaning: "brings all concerns into the open so they can be resolved together",
    lowMeaning: "keeps more concerns unspoken rather than surfacing them",
  },
  6: {
    id: 6,
    intention: "Avoiding",
    facet: "spotlight avoidance",
    highMeaning: "actively avoids being put on the spot and keeps conflict to themselves",
    lowMeaning: "is comfortable being put on the spot over a disagreement",
  },
  10: {
    id: 10,
    intention: "Avoiding",
    facet: "discussion avoidance",
    highMeaning: "avoids open discussion of differences with others",
    lowMeaning: "is willing to discuss differences openly",
  },
  15: {
    id: 15,
    intention: "Avoiding",
    facet: "controlling feelings via silence",
    highMeaning: "keeps disagreements private specifically to control hard feelings",
    lowMeaning: "does not rely on silence to manage hard feelings",
  },
};

export const STYLE_FACET_SUMMARY: Record<ConflictIntention, string> = {
  Competing: "persuasive assertion, firmness, and attachment to one's own solution",
  Collaborating: "joint investigation, information exchange, and surfacing concerns openly",
  Avoiding: "spotlight avoidance, discussion avoidance, and managing feelings through silence",
  Accommodating: "satisfying expectations, accommodating wishes, and going along with others",
  Compromising: "negotiating middle ground, give-and-take, and breaking deadlocks",
};
