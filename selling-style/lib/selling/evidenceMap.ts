// My Selling Style — evidence map.
//
// This is the bridge between the respondent's raw letter choices and any
// behavioural statement the report makes. For each of the 12 scenarios it
// records what the situation is actually testing, and for each of its four
// options it records:
//
//   move      — a short, neutral description of the action that option takes
//   reveals   — what choosing it indicates, phrased as behaviour, not virtue
//   dims      — fixed loadings (0-2) on the dimensions in ./dimensions
//
// Rules this file is written under:
//   1. Every `move` and `reveals` entry describes ONLY what the option text
//      itself says. Nothing is extrapolated about the person.
//   2. Loadings are authored per option and never change. Two options may
//      load on the same dimension; an option may load on none (a passive or
//      avoidant response genuinely carries little of any of these).
//   3. The style each option counts toward is NOT duplicated here. It is read
//      from SELLING_SCORE_KEY, so this file can never drift out of agreement
//      with the scoring key.
//
// SERVER ONLY — it imports the scoring key.
import "server-only";
import { SELLING_SCORE_KEY, type SellingStyleKey } from "./scoreKey";
import type { DimensionKey } from "./dimensions";
import type { SituationKey } from "./situations";

export type { SituationKey };

export type OptionLetter = "A" | "B" | "C" | "D";

export interface OptionEvidence {
  letter: OptionLetter;
  /** Short neutral description of the action. Used when quoting choices back. */
  move: string;
  /** What choosing it indicates behaviourally. Starts lower-case; completes "…indicates that". */
  reveals: string;
  dims: Partial<Record<DimensionKey, number>>;
}

export interface ScenarioEvidence {
  /** 1-based scenario number as shown to the respondent. */
  num: number;
  /** Short title for tables and callouts. */
  title: string;
  /** One line on what the scenario is testing. */
  tests: string;
  situations: SituationKey[];
  options: Record<OptionLetter, OptionEvidence>;
}

export const SCENARIO_EVIDENCE: ScenarioEvidence[] = [
  {
    num: 1,
    title: "The spent budget",
    tests: "whether a stated six-month funding barrier is accepted, tested, or closed around",
    situations: ["delay", "closing"],
    options: {
      A: {
        letter: "A",
        move: "diarised a return visit five months out to collect the order",
        reveals:
          "you accept the constraint as given and keep the opportunity alive on the customer's calendar rather than your own",
        dims: { ADAPT: 1, CLOSE: 1, DECISION: 1 },
      },
      B: {
        letter: "B",
        move: "explored contingency funds and who else could authorise a budget",
        reveals:
          "you treat a budget statement as a problem to be investigated, and you look for authority that has not been mentioned",
        dims: { ADAPT: 2, DECISION: 2, EMPATHY: 1, INFLUENCE: 1 },
      },
      C: {
        letter: "C",
        move: "sympathised, then warned that price and delivery could not be guaranteed in five months",
        reveals:
          "you lead with understanding and attach the pressure to it, letting the consequence rather than the ask do the work",
        dims: { EMPATHY: 1, INFLUENCE: 1 },
      },
      D: {
        letter: "D",
        move: "isolated the objection, then asked for a forward-dated order",
        reveals:
          "you check whether the stated barrier is the only one and then convert it into a commitment you can book today",
        dims: { CLOSE: 2, ASSERT: 2, DECISION: 2, RISK: 1 },
      },
    },
  },
  {
    num: 2,
    title: "Unproven performance",
    tests: "how an unresolved doubt is answered when you have no reference client and full authority to act",
    situations: ["objection"],
    options: {
      A: {
        letter: "A",
        move: "offered brief reassurance and asked directly for the order",
        reveals:
          "you answer doubt with confidence rather than evidence, and you are willing to let the ask carry the risk",
        dims: { CLOSE: 2, ASSERT: 2, RISK: 1 },
      },
      B: {
        letter: "B",
        move: "removed his exposure with a money-back guarantee",
        reveals:
          "you resolve the doubt by absorbing the risk yourself rather than arguing it away",
        dims: { RISK: 2, EMPATHY: 1, CLOSE: 1 },
      },
      C: {
        letter: "C",
        move: "converted the doubt into a substantial free trial",
        reveals:
          "you restructure the decision into a smaller, reversible step rather than pressing the full one",
        dims: { ADAPT: 2, RISK: 1, INFLUENCE: 1 },
      },
      D: {
        letter: "D",
        move: "asked him to name what would satisfy him",
        reveals:
          "you hand the standard of proof to the buyer rather than deciding on his behalf what ought to convince him",
        dims: { EMPATHY: 2, ADAPT: 1, INFLUENCE: 1, RELATE: 1, DECISION: 1 },
      },
    },
  },
  {
    num: 3,
    title: "The competitor's briefing",
    tests: "how a credibility attack sourced from a departed colleague is handled in person",
    situations: ["objection", "resistance"],
    options: {
      A: {
        letter: "A",
        move: "suggested the predecessor had exaggerated and the problems were not great",
        reveals:
          "you defend the company and name the source of the attack, accepting the friction that comes with contradicting the client",
        dims: { ASSERT: 2, INFLUENCE: 1, RISK: 1 },
      },
      B: {
        letter: "B",
        move: "listened, took notes, and committed to come back after investigating",
        reveals:
          "you decline to argue from an unprepared position and convert the complaint into work you will own",
        dims: { EMPATHY: 1, RELATE: 1, DECISION: 2, ADAPT: 1 },
      },
      C: {
        letter: "C",
        move: "glossed over the criticisms and carried on as though they had not been raised",
        reveals:
          "you protect the meeting's momentum by leaving the objection unaddressed",
        dims: { ADAPT: 1 },
      },
      D: {
        letter: "D",
        move: "answered each criticism individually, one by one",
        reveals:
          "you engage every point on its merits and are willing to spend the meeting on rebuttal",
        dims: { INFLUENCE: 2, ASSERT: 1, EMPATHY: 1 },
      },
    },
  },
  {
    num: 4,
    title: "The boss in the doorway",
    tests: "what you do with sudden, unplanned access to the real decision-maker",
    situations: ["authority", "closing"],
    options: {
      A: {
        letter: "A",
        move: "thanked him, said you hoped to hear soon, and left",
        reveals:
          "you leave the initiative with the buyer rather than act on an opening you did not plan for",
        dims: { EMPATHY: 1 },
      },
      B: {
        letter: "B",
        move: "introduced yourself to the boss and gave a summarised presentation",
        reveals:
          "you take the opening immediately, accepting the risk of going over your contact's head to reach the decision",
        dims: { ASSERT: 2, CLOSE: 2, RISK: 2, INFLUENCE: 1 },
      },
      C: {
        letter: "C",
        move: "asked out loud whether this was the person he meant, and left the next move to him",
        reveals:
          "you surface the situation without forcing it, keeping your contact in control of the introduction",
        dims: { ADAPT: 2, EMPATHY: 1 },
      },
      D: {
        letter: "D",
        move: "offered to answer the boss's questions now to save your contact time later",
        reveals:
          "you frame access to the decision-maker as a service to your contact rather than a request of him",
        dims: { ADAPT: 2, INFLUENCE: 2, EMPATHY: 1, DECISION: 1, CLOSE: 1 },
      },
    },
  },
  {
    num: 5,
    title: "No discount, no deal",
    tests: "whether price is defended, re-argued, conceded or deferred against a buyer whose pride is in the bargain",
    situations: ["pricing"],
    options: {
      A: {
        letter: "A",
        move: "held the price and argued that buying cheaper is a false economy",
        reveals:
          "you meet a price demand with a position rather than a movement, and you are prepared to say he is wrong",
        dims: { ASSERT: 2, INFLUENCE: 1 },
      },
      B: {
        letter: "B",
        move: "re-stated the benefits and the value for money",
        reveals:
          "you answer a commercial demand by rebuilding the case, returning to content rather than to the person",
        dims: { INFLUENCE: 2, ADAPT: 1 },
      },
      C: {
        letter: "C",
        move: "called your sales manager to ask for a special discount",
        reveals:
          "you relieve the pressure by moving on price, and you are willing to spend internal credit to do it",
        dims: { EMPATHY: 1, RISK: 1, CLOSE: 1 },
      },
      D: {
        letter: "D",
        move: "credited him as a hard bargainer and said you needed time to consider",
        reveals:
          "you feed the buyer's self-image, decline to concede in the moment, and keep the price open",
        dims: { ADAPT: 2, EMPATHY: 2, RELATE: 1, DECISION: 1 },
      },
    },
  },
  {
    num: 6,
    title: "Borrowed authority",
    tests: "how you handle a contact who is overstating his own decision rights",
    situations: ["authority"],
    options: {
      A: {
        letter: "A",
        move: "wound the meeting up and moved to get the Distribution Director alone",
        reveals:
          "you redirect to the real authority and accept the cost of cutting the meeting short",
        dims: { ADAPT: 2, DECISION: 2, RISK: 1, CLOSE: 1 },
      },
      B: {
        letter: "B",
        move: "took an in-principle commitment, then offered to get the formal order yourself",
        reveals:
          "you let him keep the appearance of authority while you route the paperwork to whoever actually holds it",
        dims: { ADAPT: 1, EMPATHY: 1, CLOSE: 2, DECISION: 1 },
      },
      C: {
        letter: "C",
        move: "opened up the question of his reporting line and the need to meet his boss",
        reveals:
          "you name the awkward fact directly, accepting the risk that it costs you his goodwill",
        dims: { ASSERT: 2, RISK: 2, RELATE: 1, INFLUENCE: 1 },
      },
      D: {
        letter: "D",
        move: "sold hard to the Service Manager so he would carry it to his boss himself",
        reveals:
          "you work through a proxy and rely on your argument surviving a retelling you will not be present for",
        dims: { INFLUENCE: 2, RELATE: 1, EMPATHY: 1 },
      },
    },
  },
  {
    num: 7,
    title: "The meeting that never got to business",
    tests: "what you do when a hard-won meeting is running out with nothing transacted",
    situations: ["closing"],
    options: {
      A: {
        letter: "A",
        move: "kept listening on the expectation he would get to business eventually",
        reveals:
          "you give the relationship the time it asks for, and you let the buyer decide when the meeting becomes a sales call",
        dims: { EMPATHY: 1, RELATE: 1 },
      },
      B: {
        letter: "B",
        move: "closed politely, left literature, and planned to book another appointment",
        reveals:
          "you withdraw without pressing and restart the process later rather than force an outcome now",
        dims: { EMPATHY: 1, ADAPT: 1 },
      },
      C: {
        letter: "C",
        move: "called time yourself and asked him what next step he wanted",
        reveals:
          "you take control of the clock and convert a drifting meeting into a named next action",
        dims: { ASSERT: 1, DECISION: 2, CLOSE: 1, ADAPT: 1 },
      },
      D: {
        letter: "D",
        move: "asked him directly for an order",
        reveals:
          "you go to the ask without discovery, trading the chance of a no now against further drift",
        dims: { CLOSE: 2, ASSERT: 2, RISK: 2 },
      },
    },
  },
  {
    num: 8,
    title: "The room that will not decide",
    tests: "how a group's unexplained deferral after a good presentation is met",
    situations: ["delay", "objection"],
    options: {
      A: {
        letter: "A",
        move: "named the unspoken reservations and asked them to state them",
        reveals:
          "you go after the real objection, and you are willing to take responsibility for the gap in order to get it said",
        dims: { INFLUENCE: 2, DECISION: 2, EMPATHY: 1, ASSERT: 1, RISK: 1 },
      },
      B: {
        letter: "B",
        move: "closed the meeting graciously and worked your contact privately afterwards",
        reveals:
          "you move the conversation to the channel where you have standing rather than contest it in the room",
        dims: { RELATE: 2, ADAPT: 2, EMPATHY: 1 },
      },
      C: {
        letter: "C",
        move: "accepted that they needed time and waited to hear from them",
        reveals:
          "you grant the delay on their terms and hand them control of the next contact",
        dims: { EMPATHY: 1 },
      },
      D: {
        letter: "D",
        move: "cited your own schedule pressure and asked to process the order provisionally",
        reveals:
          "you manufacture a reason to act now, accepting that the device may be transparent to them",
        dims: { CLOSE: 2, ASSERT: 2, RISK: 2 },
      },
    },
  },
  {
    num: 9,
    title: "Send me something in writing",
    tests: "whether a polite brush-off on the telephone is accepted, argued, reframed or worked",
    situations: ["resistance"],
    options: {
      A: {
        letter: "A",
        move: "agreed to post a brochure and to call again in a week",
        reveals:
          "you take the instruction as given and keep the contact alive without contesting it",
        dims: { ADAPT: 1 },
      },
      B: {
        letter: "B",
        move: "argued that a brochure was no substitute for a visit",
        reveals:
          "you contradict the buyer's proposed route and make the case for your own",
        dims: { ASSERT: 2, INFLUENCE: 2 },
      },
      C: {
        letter: "C",
        move: "used his time pressure as the reason a face-to-face would be quicker",
        reveals:
          "you take the objection he gave you and turn it into the argument for the meeting",
        dims: { EMPATHY: 2, INFLUENCE: 2, ADAPT: 2, CLOSE: 1 },
      },
      D: {
        letter: "D",
        move: "ran discovery on the call, then wrote an individually tailored letter",
        reveals:
          "you comply with the stated route but do the work to make it land, rather than sending the standard pack",
        dims: { ADAPT: 2, DECISION: 2, INFLUENCE: 1, RELATE: 1 },
      },
    },
  },
  {
    num: 10,
    title: "The stand-in manager",
    tests: "what you do with a new contact who holds the account but has no settled policy",
    situations: ["closing"],
    options: {
      A: {
        letter: "A",
        move: "pressed the case for a much larger share of his business",
        reveals:
          "you read a change of contact as commercial opportunity and move on it immediately",
        dims: { CLOSE: 2, ASSERT: 2, RISK: 1 },
      },
      B: {
        letter: "B",
        move: "asked what problems the handover had caused him and offered assistance",
        reveals:
          "you diagnose his new position first and make yourself useful inside it before selling into it",
        dims: { EMPATHY: 2, RELATE: 2, ADAPT: 1, DECISION: 1, INFLUENCE: 1 },
      },
      C: {
        letter: "C",
        move: "offered to wait until he had settled in and could tell you what he wanted",
        reveals:
          "you withdraw to avoid crowding him, leaving the timing and the agenda to him",
        dims: { EMPATHY: 1 },
      },
      D: {
        letter: "D",
        move: "deliberately kept business off the table and worked purely on the relationship",
        reveals:
          "you invest the whole meeting in rapport, treating the relationship as the prerequisite rather than the by-product",
        dims: { EMPATHY: 2, RELATE: 2 },
      },
    },
  },
  {
    num: 11,
    title: "The angry quotation",
    tests: "how an accusation of bad faith over a small sum is answered under live emotional pressure",
    situations: ["pricing", "resistance"],
    options: {
      A: {
        letter: "A",
        move: "took it off the telephone and went to see him in person",
        reveals:
          "you move a hostile exchange to the channel where you can read him, and you spend your own time to do it",
        dims: { RELATE: 2, ADAPT: 2, DECISION: 2 },
      },
      B: {
        letter: "B",
        move: "apologised for your own error and credited his request for a formal quotation",
        reveals:
          "you take the blame to defuse the heat, and you are willing to lose face to keep the relationship intact",
        dims: { EMPATHY: 2, RELATE: 1, RISK: 1, ADAPT: 1 },
      },
      C: {
        letter: "C",
        move: "conceded the lower price on the grounds that the difference was insignificant",
        reveals:
          "you protect the invested time by paying for it out of margin rather than contesting the claim",
        dims: { CLOSE: 1, RISK: 1, EMPATHY: 1 },
      },
      D: {
        letter: "D",
        move: "held the line politely and confirmed the quoted figure was the agreed price",
        reveals:
          "you refuse the accusation and hold your position, accepting the friction that follows",
        dims: { ASSERT: 2, RISK: 1, INFLUENCE: 1 },
      },
    },
  },
  {
    num: 12,
    title: "The gatekeeper",
    tests: "how a screened decision-maker is reached after four failed attempts",
    situations: ["authority"],
    options: {
      A: {
        letter: "A",
        move: "wrote a private and confidential letter straight to the Director",
        reveals:
          "you route around the block rather than through it, and you are content to be discovered doing so",
        dims: { ADAPT: 2, RISK: 2, INFLUENCE: 1, DECISION: 1 },
      },
      B: {
        letter: "B",
        move: "turned up unannounced and took whatever meeting you could get",
        reveals:
          "you put yourself physically in the situation and improvise from whatever it offers",
        dims: { ASSERT: 2, RISK: 2, ADAPT: 1, DECISION: 1 },
      },
      C: {
        letter: "C",
        move: "tried once more and then insisted more forcefully with the secretary",
        reveals:
          "you escalate pressure on the obstacle itself rather than change the approach",
        dims: { ASSERT: 2, RISK: 1 },
      },
      D: {
        letter: "D",
        move: "worked the secretary as an informant and an ally, without visibly reaching past her",
        reveals:
          "you recruit the person blocking you, trading speed for a route that is likely to hold",
        dims: { RELATE: 2, EMPATHY: 2, ADAPT: 2, INFLUENCE: 1 },
      },
    },
  },
];

export const OPTION_LETTERS: OptionLetter[] = ["A", "B", "C", "D"];

/** The style an option counts toward, read from the scoring key (never duplicated). */
export function styleForOption(scenarioIndex: number, letter: OptionLetter): SellingStyleKey {
  return SELLING_SCORE_KEY[scenarioIndex][letter];
}

/**
 * Maximum loading available to the respondent on each dimension — i.e. the best
 * they could have scored by choosing, in every scenario, the option that loads
 * that dimension most heavily. Dimension indices are expressed against this, so
 * an index of 100 means "chose the heaviest-loading option every single time".
 */
export const DIMENSION_MAX: Record<DimensionKey, number> = (() => {
  const max = {
    ASSERT: 0,
    EMPATHY: 0,
    ADAPT: 0,
    DECISION: 0,
    RISK: 0,
    RELATE: 0,
    INFLUENCE: 0,
    CLOSE: 0,
  } as Record<DimensionKey, number>;

  for (const scenario of SCENARIO_EVIDENCE) {
    for (const key of Object.keys(max) as DimensionKey[]) {
      let best = 0;
      for (const letter of OPTION_LETTERS) {
        best = Math.max(best, scenario.options[letter].dims[key] ?? 0);
      }
      max[key] += best;
    }
  }

  return max;
})();
