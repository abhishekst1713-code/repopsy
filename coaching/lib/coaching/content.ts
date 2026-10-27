// Coaching — Telling versus Coaching. Content copied verbatim from the original tool
// (index.html + api/config.php). Do NOT edit wording.
// Nothing here is secret (there is no answer key), so this file may be used on the client.

export const COACHING_TOTAL_NUMBERS = 60;

// Board positions for numbers 1–60, as [left %, top %] — from the original api/config.php.
// Fixed across sessions on purpose (the original notes that randomising would invalidate retest comparisons).
export const BOARD_POSITIONS: [number, number][] = [
  [11, 13], [55, 28], [31, 32], [67, 40], [39, 23], [89, 15], [9, 44], [50, 72], [27, 88], [74, 88],
  [18, 60], [72, 52], [9, 25], [55, 34], [41, 16], [63, 11], [17, 27], [51, 40], [26, 58], [50, 80],
  [12, 88], [48, 56], [18, 46], [62, 64], [40, 40], [72, 26], [18, 18], [56, 18], [25, 36], [87, 34],
  [33, 46], [62, 75], [22, 76], [88, 58], [10, 53], [69, 48], [8, 40], [46, 34], [29, 11], [73, 16],
  [44, 31], [88, 42], [27, 51], [57, 62], [34, 76], [53, 48], [8, 76], [44, 92], [33, 40], [72, 32],
  [23, 20], [88, 24], [21, 11], [86, 10], [46, 46], [87, 88], [36, 62], [78, 76], [33, 88], [66, 88],
];

export const PHASES = {
  1: {
    name: "Phase 1 — Telling",
    instruction: "Find & click numbers 1–60 in order. No hints given.",
  },
  2: {
    name: "Phase 2 — Coaching",
    instruction: "The next number pulses to guide you.",
  },
} as const;

export const EXERCISE_TITLE = "Coaching — Telling versus Coaching";
export const EXERCISE_SUBTITLE = "Find numbers 1–60 in order · Two phases · Experience the difference";

export const CASES_HEADING = "Case Studies for Coaching or Counseling";
export const CASES_DIRECTIONS =
  "You will be working in teams of three. Each of the five case studies describe typical situations a leader or supervisor can encounter on the job. Specify what you feel is required: counseling, coaching or both. Be prepared to justify your answer.";
export const CASES_SELECT_HINT = "Select Coach, Counsel, or Both for each";

export type CaseChoice = "c" | "s" | "b"; // c = Coaching, s = Counseling, b = Both
export const CHOICE_LABELS: Record<CaseChoice, string> = {
  c: "Coaching",
  s: "Counseling",
  b: "Both",
};

export const CASES: { id: 1 | 2 | 3 | 4 | 5; name: string; text: string }[] = [
  {
    id: 1,
    name: "Miguel",
    text: "You have just hired Miguel who has a degree in Engineering. He has lots of energy and enthusiasm for his new job and is a project leader. You want him to start off right.",
  },
  {
    id: 2,
    name: "Sally",
    text: "Sally has been with your unit for one year. She has just been promoted to Marketing Manager. She has shown creativity in her marketing campaigns and lots of drive. She has extremely high standards of performance and pushes herself and others equally hard. Unfortunately, her behavior seems to have created a morale problem in her unit. She has her unit working overtime and weekends as she attempts to oversee every detail. Sally demands perfection. You have had several complaints from her employees.",
  },
  {
    id: 3,
    name: "Susan",
    text: "Susan, Supervisor of Facilities, has been working for you for three years. She has been a superstar, increasing productivity in her unit by more than 70 percent in the last year. Due to her tremendous talents in managing people you have offered her a promotion to Leader of Facilities. She has stopped by your office to talk about her fears and insecurities regarding the new position. You have no doubt that she can do it well.",
  },
  {
    id: 4,
    name: "Wei-Ling",
    text: "Wei-Ling is a production operator who has been a conscientious employee with a good track record. She shows a lot of initiative and enthusiasm for her job. She has stopped by your office to discuss a personal problem that may interfere with her job — she has just discovered that her mother has a serious illness. She is very close to her mother and seems very upset.",
  },
  {
    id: 5,
    name: "Joe",
    text: "Joe is one of your Quality Control inspectors and lately his performance has been substandard in many ways. He shows up late for work at least two days a week, is disruptive in departmental meetings and has let many defective parts pass through his work area.",
  },
];

export const LEARNING_HEADING = "My Learning from the Module";
export const LEARNING_INTRO = "Record your responses.";
export const LEARNING_INTRO_NOTE = "Record up to three responses for each section below.";

export const LEARNING_SECTIONS: { key: "lp" | "kd" | "sd"; step: string | null; prompt: string | null; title: string }[] = [
  { key: "lp", step: null, prompt: null, title: 'Most Significant "learning points"' },
  {
    key: "kd",
    step: "Step Two:",
    prompt: "Identify what it is that you want to keep doing as a result of this Module. Record your responses.",
    title: 'Most Significant "Keep Doing" Responses',
  },
  {
    key: "sd",
    step: "Step Three:",
    prompt: "Identify what it is that you want to stop doing as a result of this Module. Record your responses.",
    title: 'Most Significant "Stop Doing" Responses',
  },
];

export const TEXT_MAX_LENGTH = 2000;

// Pre-phase instruction screens. New content (not part of the original tool),
// written to orient participants before each phase — purpose, exact task, and
// what to expect — rather than relying on the short in-board instruction line.
export type GuideKey = "phase1" | "phase2" | "cases" | "learning";

export interface PhaseGuideContent {
  eyebrow: string;
  title: string;
  purpose: string;
  whatYoullDo: string[];
  goodToKnow: string[];
  cta: string;
}

export const PHASE_GUIDES: Record<GuideKey, PhaseGuideContent> = {
  phase1: {
    eyebrow: "Before You Begin · Phase 1",
    title: "Telling",
    purpose:
      'This phase measures how you perform a search task entirely on your own, with no guidance or feedback along the way — the "Telling" condition in this exercise.',
    whatYoullDo: [
      "A board will appear with 60 numbered circles scattered across fixed positions.",
      "Locate and click the numbers in strict ascending order, starting at 1 and ending at 60.",
      "No number is highlighted or hinted at any point — you have to search for each one yourself.",
      "Only the correct next number responds to a click; clicking out of sequence does nothing.",
    ],
    goodToKnow: [
      'A single 15-minute timer governs Phase 1 and Phase 2 together. It starts the moment you click "Start Phase 1" below and will not pause once begun.',
      "There's no reward for rushing — work at the pace that feels natural. What matters is how this experience compares to Phase 2.",
    ],
    cta: "I'm ready — Start Phase 1",
  },
  phase2: {
    eyebrow: "Before You Begin · Phase 2",
    title: "Coaching",
    purpose:
      'This phase repeats the identical search task, but this time with guidance provided at every step — the "Coaching" condition. The comparison between your two times is the point of the exercise.',
    whatYoullDo: [
      "The same 60 numbers appear in the exact same positions as Phase 1.",
      "The number you need to click next will pulse on the board, so you always know where to look.",
      "Click the numbers in order, 1 through 60, exactly as before.",
    ],
    goodToKnow: [
      "Your shared timer is already running and carries over from Phase 1 — it does not reset.",
      "Notice how the guidance changes your pace, effort, and confidence compared to Phase 1. You'll be asked to reflect on this shortly.",
    ],
    cta: "I'm ready — Start Phase 2",
  },
  cases: {
    eyebrow: "Before You Begin · Case Studies",
    title: "Applying the Distinction",
    purpose:
      "Having just experienced both approaches firsthand, you'll now apply the same judgment to realistic workplace situations — deciding when a leader should coach, counsel, or do both.",
    whatYoullDo: [
      "Review five short case studies, each describing an employee in a specific situation.",
      "For each case, decide whether it calls for Coaching (building skill, confidence, or potential), Counseling (addressing a performance, conduct, or personal issue), or Both.",
      "Write a brief justification for your choice — this is required before you can move on.",
    ],
    goodToKnow: [
      "There's no single correct answer for every case; what's being assessed is the clarity of your reasoning, not just the label you pick.",
      "Your responses are saved automatically as you type.",
    ],
    cta: "Begin Case Studies",
  },
  learning: {
    eyebrow: "Before You Begin · My Learning",
    title: "Consolidating the Experience",
    purpose:
      "Reflection is what turns an experience into lasting change. This final step asks you to translate what Phase 1, Phase 2, and the case studies revealed about telling versus coaching into specific, actionable takeaways.",
    whatYoullDo: [
      "Complete three short sections: your key learning points, what you want to keep doing, and what you want to stop doing.",
      "Provide up to three responses in each section — all three are required to submit.",
    ],
    goodToKnow: [
      'Be specific and action-oriented. "Ask more questions before giving answers" is more useful than "be a better coach."',
      "Once you submit, your responses are final and you'll be taken straight to your results.",
    ],
    cta: "Continue to My Learning",
  },
};
