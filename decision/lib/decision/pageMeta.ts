// Short, neutral descriptors for each page of the Decision Making exercise.
// These are presentation labels for the result dashboard and the report only.
// They do NOT change scenario wording, branching or stored responses.

export type PageRole =
  | "briefing"
  | "decision"
  | "development"
  | "escalation"
  | "consequence"
  | "outcome"
  | "reflection";

export interface PageMeta {
  /** Short title used on journey nodes and analysis cards (3–7 words). */
  label: string;
  /** One-line statement of what the situation presents to the manager. */
  situation: string;
  role: PageRole;
}

export const PAGE_META: Record<number, PageMeta> = {
  1: {
    label: "The situation",
    situation: "A capable Senior Executive whose performance has slipped and who is repeatedly late on Mondays.",
    role: "briefing",
  },
  2: {
    label: "Instruction check",
    situation: "A reminder that the exercise is navigated by decision, not in page order.",
    role: "briefing",
  },
  3: {
    label: "First response to the lateness",
    situation: "He has not arrived; you must decide how to handle him when he does.",
    role: "decision",
  },
  4: {
    label: "After his explanation",
    situation: "He apologises and offers a mechanical reason for being forty minutes late.",
    role: "decision",
  },
  5: {
    label: "A colleague calls you weak",
    situation: "The lateness is being discussed in the cafeteria and your handling of it is being judged.",
    role: "decision",
  },
  6: {
    label: "Late again the next Monday",
    situation: "The pattern repeats in full view of the team.",
    role: "escalation",
  },
  7: {
    label: "What a friend tells you",
    situation: "Second-hand information attributes the lateness to heavy weekend socialising.",
    role: "decision",
  },
  8: {
    label: "The pattern spreads",
    situation: "Others begin arriving late and leaving early without permission.",
    role: "escalation",
  },
  9: {
    label: "Morale and your own review",
    situation: "Two people resign citing low morale, and your Manager questions your discipline and leadership.",
    role: "consequence",
  },
  10: {
    label: "He raises the forgotten promotion",
    situation: "He rejects the party explanation and says a promotion discussion was never followed up.",
    role: "decision",
  },
  11: {
    label: "Grapevine: an outside offer",
    situation: "You hear he may be applying for a Manager role with a competitor.",
    role: "decision",
  },
  12: {
    label: "He denies the rumour",
    situation: "He explains the offer was a joke at a party and says he would job-hunt openly.",
    role: "decision",
  },
  13: {
    label: "A joint development plan",
    situation: "A work plan is agreed, he commits to punctuality, and the situation is resolved constructively.",
    role: "outcome",
  },
  14: {
    label: "Review of work and motivation",
    situation: "He denies the performance fall but admits his motivation has dropped.",
    role: "decision",
  },
  15: {
    label: "He resigns for a competitor",
    situation: "He leaves for a Manager role elsewhere, saying he could not see a career path with you.",
    role: "outcome",
  },
  16: {
    label: "Short improvement, then rumour",
    situation: "Punctuality and performance lift briefly before another outside-offer rumour reaches you.",
    role: "decision",
  },
  17: {
    label: "He protests the pay cut",
    situation: "He cites unpaid work at home and overtime and asks for the deduction to be reversed.",
    role: "escalation",
  },
  18: {
    label: "Angry resignation and open letter",
    situation: "He resigns on the spot and publicly accuses you of acting like a dictator.",
    role: "outcome",
  },
  19: {
    label: "If he is late again",
    situation: "A pause to decide what you would actually do at the next repetition.",
    role: "reflection",
  },
  20: {
    label: "Docked without discussion",
    situation: "The deduction is applied first and explained afterwards.",
    role: "consequence",
  },
  21: {
    label: "He asks for a transfer",
    situation: "He requests a move to Marketing where he believes promotion is more likely.",
    role: "decision",
  },
  22: {
    label: "Transferred — lateness continues",
    situation: "Months later, his new Manager reports the same Monday lateness.",
    role: "outcome",
  },
  23: {
    label: "He promises to be punctual",
    situation: "His reasons sound genuine and he commits to arriving on time from now on.",
    role: "decision",
  },
};

export function pageLabel(page: number): string {
  return PAGE_META[page]?.label || `Page ${page}`;
}

export function pageSituation(page: number): string {
  return PAGE_META[page]?.situation || "";
}
