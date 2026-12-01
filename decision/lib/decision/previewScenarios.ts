// Synthetic but engine-valid decision journeys used by the development-only
// preview route and by the validation scripts. These never touch the database
// and are not reachable in production.

import {
  createInitialAnswers,
  executeMove,
  type DecisionAnswers,
  type DecisionLearning,
  type DecisionMoveInput,
} from "./engine";

type Move = Omit<DecisionMoveInput, "page">;

function walk(moves: Move[]): DecisionAnswers {
  let answers = createInitialAnswers();
  for (const m of moves) {
    const res = executeMove(answers, { ...m, page: answers.current });
    if (!res.valid) {
      throw new Error(
        `Preview scenario move ${JSON.stringify(m)} from page ${answers.current} was rejected: ${res.error}`
      );
    }
    answers = res.answers;
  }
  return answers;
}

const FULL_LEARNING: DecisionLearning = {
  lp: [
    "I learned that I reach for a consequence before I have understood what is actually causing the behaviour, and that the consequence then closes down the conversation I needed to have.",
    "A six-month drop in someone who used to perform well is information about the job, not just about the person.",
    "Promising to review something later is worth nothing unless a date goes in the diary at the time.",
  ],
  kd: [
    "Keep raising things directly with the person instead of asking their colleagues what is going on.",
    "Keep being explicit about the standard so that nobody has to guess where they stand.",
    "Keep writing down what I decided and the one factor that decided it.",
  ],
  sd: [
    "Stop assuming I already know the cause before I have asked the person.",
    "Stop letting a repeated pattern run on because mentioning it feels disproportionate.",
    "Stop ending difficult conversations without agreeing what happens next and when.",
  ],
};

const SPARSE_LEARNING: DecisionLearning = {
  lp: ["Be fair.", "", ""],
  kd: ["", "", ""],
  sd: ["Stop reacting too fast.", "", ""],
};

const EMPTY_LEARNING: DecisionLearning = {
  lp: ["", "", ""],
  kd: ["", "", ""],
  sd: ["", "", ""],
};

export interface PreviewScenario {
  key: string;
  title: string;
  description: string;
  answers: DecisionAnswers;
}

function build(): PreviewScenario[] {
  const out: PreviewScenario[] = [];

  // 1. Development-led route to the constructive ending (page 13).
  out.push({
    key: "constructive",
    title: "Development-led route to the constructive ending",
    description: "Enquiry first, then a development assignment; ends at Page 13 with action points.",
    answers: {
      ...walk([
        { kind: "goto" },
        {
          kind: "choice",
          letter: "c",
          reason:
            "I want to understand what is actually going on before I react. His performance has been falling for six months and the Monday lateness is probably a symptom of that rather than the problem itself.",
        },
        {
          kind: "choice",
          letter: "c",
          reason:
            "What he does at the weekend is not my business. What I can legitimately raise is his work and his progress, so I would rather open that conversation and see whether there is something I can help with.",
        },
        {
          kind: "choice",
          letter: "c",
          reason:
            "He has told me he feels he is making no progress on routine assignments, so a warning about punctuality would miss the point entirely. A real assignment with a date attached answers what he actually raised.",
        },
        {
          kind: "finish",
          actionPoints: [
            "Hold the planning meeting next Tuesday and write the assignment down so we both have the same version of it.",
            "Review progress against the plan in thirty days, and hold the review whether or not anything looks wrong.",
            "Tell him plainly what the promotion decision depends on and when it will next be looked at.",
          ],
        },
      ]),
      learning: FULL_LEARNING,
    },
  });

  // 2. Standards-first route to the angry resignation (page 18).
  out.push({
    key: "escalation",
    title: "Standards-first route to the angry resignation",
    description: "Confrontation, warning, deduction, then holding the line; ends at Page 18.",
    answers: {
      ...walk([
        { kind: "goto" },
        {
          kind: "choice",
          letter: "a",
          reason:
            "Repeated lateness undermines discipline for everyone and I am not prepared to let it drift. I will deal with it today and get it settled.",
        },
        {
          kind: "choice",
          letter: "a",
          reason:
            "He has had several chances and the excuses keep coming, so a clear warning about docking is the fair next step.",
        },
        {
          kind: "choice",
          letter: "a",
          reason: "I warned him and he did it again. The deduction stands.",
        },
        {
          kind: "choice",
          letter: "a",
          reason:
            "If I reverse a pay cut the moment someone complains about it, I will never be able to enforce anything in this department again.",
        },
        { kind: "yn", answer: "yes" },
      ]),
      learning: FULL_LEARNING,
    },
  });

  // 3. Wait-and-see route to the morale outcome (page 9), sparse reasoning.
  out.push({
    key: "drift",
    title: "Wait-and-see route to the morale outcome",
    description: "Repeated deferral; ends at Page 9 with brief written reasoning.",
    answers: {
      ...walk([
        { kind: "goto" },
        { kind: "choice", letter: "b", reason: "He is normally reliable." },
        { kind: "choice", letter: "a", reason: "Gossip." },
        { kind: "choice", letter: "e", reason: "Sounded genuine." },
        { kind: "choice", letter: "a", reason: "Good team." },
        { kind: "yn", answer: "yes" },
      ]),
      learning: SPARSE_LEARNING,
    },
  });

  // 4. Resignation to a competitor (page 15), with a backtrack and no reflections.
  out.push({
    key: "attrition",
    title: "Resignation to a competitor, with a backtrack",
    description: "A branch opened and abandoned; ends at Page 15 with no reflections recorded.",
    answers: {
      ...walk([
        { kind: "goto" },
        {
          kind: "choice",
          letter: "a",
          reason: "I would rather deal with this directly and immediately than let it run on.",
        },
        {
          kind: "choice",
          letter: "b",
          reason:
            "The lateness is one visible part of a wider decline over six months, so I will name both and ask for improvement in both.",
        },
        { kind: "choice", letter: "c", reason: "Rumours are constant; acting on all of them is impossible." },
        { kind: "yn", answer: "yes" },
        { kind: "choice", letter: "c", reason: "Still not something I would act on." },
        { kind: "yn", answer: "no" },
      ]),
      learning: EMPTY_LEARNING,
      actionPoints: ["", "", ""] as [string, string, string],
    },
  });

  // 5. Transfer route (page 22) with the free-text answer, long reflections.
  out.push({
    key: "transfer",
    title: "The transfer route, with the pattern relocated",
    description: "Ends at Page 22 with the free-text answer to the receiving Manager.",
    answers: (() => {
      let a = walk([
        { kind: "goto" },
        {
          kind: "choice",
          letter: "c",
          reason: "I would rather ask his colleagues quietly first before I raise it with him.",
        },
        {
          kind: "choice",
          letter: "c",
          reason:
            "His private life is not something I can manage. His work and his progress are, so that is the conversation I will have.",
        },
        {
          kind: "choice",
          letter: "a",
          reason:
            "His record over the last six months is not good enough to support a promotion, and he needs to hear that plainly before anything else is discussed.",
        },
        {
          kind: "choice",
          letter: "b",
          reason:
            "A new job will probably hold his interest and he clearly wants the move, so I will not stand in the way of it.",
        },
      ]);
      const res = executeMove(a, {
        kind: "yn",
        page: 22,
        answer: "yes",
        page22Text:
          "I would tell his Manager that he is capable and ambitious, that the Monday pattern was never fully resolved before the move, and that it is worth agreeing clear goals with him early rather than treating the lateness as a discipline matter.",
      });
      if (!res.valid) throw new Error(res.error);
      a = res.answers;
      return { ...a, learning: FULL_LEARNING };
    })(),
  });

  // 6. A long, wandering path that exercises pagination and backtracking.
  out.push({
    key: "long",
    title: "Long wandering path with repeated backtracking",
    description: "Many decisions, two abandoned branches and a reflection-point route.",
    answers: {
      ...walk([
        { kind: "goto" },
        { kind: "choice", letter: "b", reason: "Give him the benefit of the doubt this once." },
        { kind: "choice", letter: "b", reason: "I will ask the others what they know." },
        { kind: "choice", letter: "b", reason: "It will probably sort itself out." },
        { kind: "choice", letter: "d", reason: "Ask the team again." },
        { kind: "choice", letter: "c", reason: "Better to talk to him about his work." },
        {
          kind: "choice",
          letter: "b",
          reason:
            "I will be fair to everyone else who wants promotion and revisit his case in six to nine months if he improves.",
        },
        { kind: "choice", letter: "a", reason: "I will ask him straight out what he intends to do." },
        {
          kind: "choice",
          letter: "a",
          reason: "He has denied it, so I will leave it there and remind him about punctuality.",
        },
        { kind: "goto" }, // Page 20 — the deduction is applied, then explained.
        { kind: "choice", letter: "b", reason: "Restore the pay but make the position clear." },
        { kind: "choice", letter: "→" }, // Page 19 routes to Page 18.
        { kind: "yn", answer: "no" }, // Returns to Page 3 to try another approach.
        {
          kind: "choice",
          letter: "a",
          reason: "Starting again, I will deal with it face to face immediately.",
        },
        {
          kind: "choice",
          letter: "c",
          reason:
            "I want to know whether there is a problem behind the Monday pattern, and I would rather hear it from him than from anyone else.",
        },
        {
          kind: "choice",
          letter: "b",
          reason:
            "His promise alone does not explain the drop in his work, so I will review the last six months with him properly.",
        },
        {
          kind: "choice",
          letter: "c",
          reason:
            "An assignment that develops him as a Manager answers the thing he actually raised, and it gives us both something to review against.",
        },
        {
          kind: "finish",
          actionPoints: [
            "Agree the assignment in writing at next week's meeting.",
            "Diarise a thirty-day review now rather than later.",
            "Set out what evidence would support a promotion case and when it will be considered.",
          ],
        },
      ]),
      learning: FULL_LEARNING,
    },
  });

  return out;
}

export const PREVIEW_SCENARIOS: PreviewScenario[] = build();

export function getPreviewScenario(key?: string | null): PreviewScenario {
  return (
    PREVIEW_SCENARIOS.find((s) => s.key === key) || PREVIEW_SCENARIOS[0]
  );
}
