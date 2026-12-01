import "server-only";
// Mock response patterns used ONLY by the /dev-preview testing route, so the
// redesigned middle pages can be rendered and inspected (and the protected
// pages checked against the original) without a real authenticated, completed
// assessment. Not reachable from, and does not alter, the real
// assessment/report flow, the scoring engine or the database.
//
// The set deliberately covers: a clear single dominant style, a balanced
// profile, exact ties, scale-ceiling and scale-floor answers, a profile whose
// two situations inside one style disagree sharply, very long reflections (page
// packing) and empty reflections (graceful degradation).
import type { StyleCode } from "./content";

export interface PreviewScenario {
  slug: string;
  label: string;
  description: string;
  fullName: string;
  organization: string;
  designation: string;
  /** situation id (1-8) -> the three ratings in order */
  ratings: Record<string, [number, number, number]>;
  learning: { learn: [string, string, string]; keep: [string, string, string]; stop: [string, string, string] };
}

const flat = (v: number): Record<string, [number, number, number]> =>
  Object.fromEntries(
    Array.from({ length: 8 }, (_, i) => [String(i + 1), [v, v, v] as [number, number, number]])
  );

const GENERIC_LEARNING: PreviewScenario["learning"] = {
  learn: [
    "There is no single best way to manage people — the right approach depends on how much experience the person already has with the task.",
    "I noticed that my instinct is to explain the method before anyone has asked me for it.",
    "Confidence and competence are not the same thing, and they need different responses from me.",
  ],
  keep: [
    "Keep acknowledging progress early, especially in the first two weeks of a new task.",
    "Keep being clear about what good work looks like before the work starts.",
    "Keep my weekly one-to-ones short but regular.",
  ],
  stop: [
    "Stop making the decision about how a task is done when the person could make it themselves.",
    "Stop jumping in with the answer in the first minute of a conversation.",
    "Stop assuming people know I think their work is good.",
  ],
};

export const PREVIEW_SCENARIOS: PreviewScenario[] = [
  {
    slug: "clear-directing",
    label: "Clear dominant style (S1 Directing)",
    description: "Directing well ahead, Delegating lightest — the over-direction flags should fire.",
    fullName: "Ananya Rao",
    organization: "Northfield Logistics",
    designation: "Operations Manager",
    ratings: {
      "1": [7, 6, 7],
      "2": [7, 5, 6],
      "3": [5, 4, 3],
      "4": [4, 4, 5],
      "5": [3, 3, 4],
      "6": [4, 4, 5],
      "7": [3, 4, 2],
      "8": [3, 2, 3],
    },
    learning: GENERIC_LEARNING,
  },
  {
    slug: "clear-delegating",
    label: "Clear dominant style (S4 Delegating)",
    description: "Delegating highest, Directing lightest — the early-handover flag should fire.",
    fullName: "Michael Osei",
    organization: "Brightline Digital",
    designation: "Head of Engineering",
    ratings: {
      "1": [3, 4, 2],
      "2": [3, 5, 2],
      "3": [4, 5, 5],
      "4": [5, 5, 4],
      "5": [6, 6, 5],
      "6": [5, 5, 6],
      "7": [7, 7, 6],
      "8": [7, 6, 7],
    },
    learning: {
      learn: [
        "A new starter reads being left alone as a lack of interest, not as trust — I had not separated those two.",
        "Giving someone the goal without the first three steps is not delegation if they have never done the task.",
        "I rely on people telling me when they are stuck, and the people least able to do the task are least likely to say so.",
      ],
      keep: [
        "Keep handing real decisions to the people who have earned them.",
        "Keep saying out loud what someone's contribution was worth to the team.",
        "Keep out of the detail once someone has shown they can run it.",
      ],
      stop: [
        "Stop assuming silence means progress.",
        "Stop skipping the briefing because I find it tedious.",
        "Stop setting a stretch goal before I have checked the person has what they need.",
      ],
    },
  },
  {
    slug: "coaching-lead-uneven",
    label: "S2 Coaching leads, with a wide pair gap",
    description:
      "Coaching highest, but situations 1 and 2 (same readiness level) differ by 9 points — tests the consistency analysis.",
    fullName: "Priya Natarajan",
    organization: "Gatewell Health",
    designation: "Clinical Services Lead",
    ratings: {
      "1": [7, 6, 7],
      "2": [4, 4, 3],
      "3": [7, 7, 6],
      "4": [6, 7, 7],
      "5": [5, 4, 6],
      "6": [5, 5, 5],
      "7": [4, 6, 3],
      "8": [5, 3, 5],
    },
    learning: {
      learn: [
        "I stay closest to people when they are struggling, and I ease off at exactly the point where they start to succeed.",
        "Listening without fixing is harder than it sounds.",
        "",
      ],
      keep: [
        "Keep checking in on the people who have gone quiet.",
        "Keep praising specific things rather than saying good work.",
        "Keep making time for the difficult conversations early.",
      ],
      stop: ["Stop finishing people's sentences.", "Stop rescuing.", "be better at delegation"],
    },
  },
  {
    slug: "balanced-all-four",
    label: "Perfectly balanced (all statements rated 4)",
    description:
      "Every style tied at 24/42 — tests the all-tied headline, the flat-profile note and the layout with no dominant style.",
    fullName: "Stress Test Balanced",
    organization: "Stress Test Org",
    designation: "Stress Test Role",
    ratings: flat(4),
    learning: GENERIC_LEARNING,
  },
  {
    slug: "scale-ceiling",
    label: "Scale ceiling (everything rated 7)",
    description: "All 24 statements at 7 — tests the ceiling caveat and the all-tied path.",
    fullName: "Stress Test Ceiling",
    organization: "Stress Test Org",
    designation: "Stress Test Role",
    ratings: flat(7),
    learning: GENERIC_LEARNING,
  },
  {
    slug: "scale-floor",
    label: "Scale floor (everything rated 1)",
    description: "All 24 statements at 1 — tests the floor caveat and minimum-length bars.",
    fullName: "Stress Test Floor",
    organization: "Stress Test Org",
    designation: "Stress Test Role",
    ratings: flat(1),
    learning: GENERIC_LEARNING,
  },
  {
    slug: "tie-s2-s4",
    label: "Exact tie at the top (S2 and S4)",
    description: "Two styles share 36/42 — tests joint-dominant wording and chart emphasis on two bars.",
    fullName: "Daniel Whitmore",
    organization: "Arclight Manufacturing",
    designation: "Plant Manager",
    ratings: {
      "1": [5, 5, 4],
      "2": [4, 5, 4],
      "3": [6, 6, 6],
      "4": [6, 6, 6],
      "5": [5, 5, 5],
      "6": [5, 5, 4],
      "7": [6, 6, 6],
      "8": [6, 6, 6],
    },
    learning: GENERIC_LEARNING,
  },
  {
    slug: "near-tie",
    label: "Near-tie (one point between first and second)",
    description: "Tests the near-tie signal wording and the joint-preference framing.",
    fullName: "Sofia Marchetti",
    organization: "Vireo Partners",
    designation: "Associate Director",
    ratings: {
      "1": [5, 6, 5],
      "2": [5, 5, 5],
      "3": [6, 5, 6],
      "4": [5, 5, 5],
      "5": [4, 4, 5],
      "6": [4, 5, 4],
      "7": [4, 5, 4],
      "8": [4, 4, 4],
    },
    learning: GENERIC_LEARNING,
  },
  {
    slug: "long-reflections",
    label: "Very long reflections (page packing stress test)",
    description:
      "Nine long written answers — tests that the reflection pages paginate instead of clipping.",
    fullName: "Stress Test Longform",
    organization: "Stress Test Org",
    designation: "Stress Test Role",
    ratings: {
      "1": [6, 5, 6],
      "2": [5, 6, 5],
      "3": [4, 5, 4],
      "4": [4, 4, 5],
      "5": [3, 4, 3],
      "6": [4, 3, 4],
      "7": [5, 6, 4],
      "8": [5, 5, 5],
    },
    learning: {
      learn: [
        "The most significant thing I took from this module is that the approach I have been using with everyone on my team is the approach that suits roughly a quarter of them, and I had never separated the question of whether somebody can do a task from the question of whether they believe they can do it. I have been treating hesitation as a skills problem and responding with more instruction, which is exactly the wrong response for somebody who already knows how to do the work and simply wants to know that I think they will manage it.",
        "The second thing is about the sequence rather than the styles. The four situations move in an order, and people move through that order on every new task, not once in their career. Somebody who is experienced and confident on one piece of work is a complete beginner on the next one, and the mistake I keep making is carrying the style I have settled into with a person across into territory where it does not apply, because it has become a relationship habit rather than a response to a task.",
        "The third point is more uncomfortable. When I read the statements about letting somebody else take the lead in decision making and in goal setting, I noticed that I rated them lower than almost anything else, and my first instinct was that it was because the work is too important to risk. That may be true some of the time, but it is also the answer I would expect to give if I simply liked being the person who decides, and I do not currently have a way of telling those two explanations apart.",
      ],
      keep: [
        "I want to keep the habit of naming progress specifically rather than generally, because the one thing I have done consistently well is noticing when somebody has moved forward on something difficult and telling them what exactly it was that improved, rather than offering a general compliment that could apply to anybody.",
        "I want to keep setting out the standard before the work starts rather than discovering a disagreement about quality at the end of it, which is a habit I picked up after a project went badly two years ago and which has saved a great deal of rework since.",
        "I want to keep the weekly fifteen-minute conversations with each person even in the weeks where everything appears to be running smoothly, because the value of them has never been the status update and has always been that the difficult thing gets mentioned in week one instead of week six.",
      ],
      stop: [
        "I want to stop answering the question that has been asked of me in the first thirty seconds. Almost every time somebody capable brings me a problem I supply a solution, and I can see now that each time I do that I remove the piece of practice they needed, and I also lose the chance to find out how they were thinking about it.",
        "I want to stop holding on to decisions about method. There are at least four recurring decisions that reach me every week that any one of three people could make better than I do, and the only reason they still reach me is that they always have.",
        "I want to stop assuming that because I can see somebody is doing well, they know that I can see it.",
      ],
    },
  },
  {
    slug: "empty-reflections",
    label: "Empty / unusable reflections",
    description:
      "Blank and one-word written answers — tests that the reflection pages degrade gracefully and say so.",
    fullName: "Stress Test Blank",
    organization: "Stress Test Org",
    designation: "Stress Test Role",
    ratings: {
      "1": [4, 6, 3],
      "2": [5, 6, 4],
      "3": [6, 7, 5],
      "4": [7, 6, 6],
      "5": [5, 4, 6],
      "6": [6, 5, 4],
      "7": [3, 5, 2],
      "8": [4, 2, 4],
    },
    learning: {
      learn: ["ok", "", "ok"],
      keep: ["good", "good", ""],
      stop: ["", "", "na"],
    },
  },
];

export function findPreviewScenario(slug: string): PreviewScenario | undefined {
  return PREVIEW_SCENARIOS.find((s) => s.slug === slug);
}

export const PREVIEW_STYLE_CODES: StyleCode[] = ["S1", "S2", "S3", "S4"];
