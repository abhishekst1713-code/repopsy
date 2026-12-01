// Statement-level reference data: one entry per statement in the exercise
// (8 situations x 3 statements = 24), plus the six cross-cutting behaviour
// themes those statements fall into.
//
// This file adds NO scoring. It is a lookup table that lets the report quote a
// participant's own rating of a specific statement as a behavioural clause
// ("you consistently spell out concrete steps — 7/7 on situation 1,
// statement 1") instead of printing a bare number, and it records which
// statements share a behavioural theme so the report can describe feedback,
// encouragement, participation, task guidance and autonomy — the behaviours
// the brief asks about — using only the ratings already collected.
//
// Theme membership is read off the statements themselves (see each entry's
// `theme`), every statement belongs to exactly one theme, and all 24 are
// assigned. Theme values shown in the report are plain means of the
// participant's own 1-7 ratings on the member statements, with the member
// count always shown, never a norm, percentile or benchmark.
import type { StyleCode } from "./content";

export type ThemeId =
  | "direction"
  | "ownership"
  | "feedback"
  | "encouragement"
  | "participation"
  | "autonomy";

export interface StatementEvidence {
  /** "1.1" = situation 1, statement 1. */
  id: string;
  situation: number;
  index: 0 | 1 | 2;
  style: StyleCode;
  /** Chart/table label, 2-3 words. */
  label: string;
  /** Second-person verb phrase, usable after a qualifier ("rarely ..."). */
  behaviour: string;
  theme: ThemeId;
}

function sid(situation: number, index: 0 | 1 | 2): string {
  return `${situation}.${index + 1}`;
}

const RAW: Array<{
  situation: number;
  index: 0 | 1 | 2;
  style: StyleCode;
  label: string;
  behaviour: string;
  theme: ThemeId;
}> = [
  // Situation 1 — new, eager, no experience (S1)
  { situation: 1, index: 0, style: "S1", label: "Concrete steps", behaviour: "spell out concrete steps for performing a task", theme: "direction" },
  { situation: 1, index: 1, style: "S1", label: "Frequent feedback", behaviour: "give frequent feedback on how a new task is going", theme: "feedback" },
  { situation: 1, index: 2, style: "S1", label: "Decides the how", behaviour: "keep most decisions about how the work is done with yourself", theme: "ownership" },
  // Situation 2 — new to the task, beginning to learn (S1)
  { situation: 2, index: 0, style: "S1", label: "Specific instructions", behaviour: "give specific task instructions", theme: "direction" },
  { situation: 2, index: 1, style: "S1", label: "Acknowledges progress", behaviour: "acknowledge the progress a learner has made so far", theme: "encouragement" },
  { situation: 2, index: 2, style: "S1", label: "Leads planning", behaviour: "take the lead in action planning", theme: "ownership" },
  // Situation 3 — overwhelmed and confused (S2)
  { situation: 3, index: 0, style: "S2", label: "Feedback while stuck", behaviour: "keep feeding back on performance while someone is struggling", theme: "feedback" },
  { situation: 3, index: 1, style: "S2", label: "Assures progress", behaviour: "find ways to show an overwhelmed person that progress is being made", theme: "encouragement" },
  { situation: 3, index: 2, style: "S2", label: "Invites concerns", behaviour: "offer the chance to talk through concerns and share ideas", theme: "participation" },
  // Situation 4 — developing skills but discouraged (S2)
  { situation: 4, index: 0, style: "S2", label: "Accepting listening", behaviour: "listen in an accepting manner", theme: "participation" },
  { situation: 4, index: 1, style: "S2", label: "Sustained praise", behaviour: "keep praising the development a discouraged person has already shown", theme: "encouragement" },
  { situation: 4, index: 2, style: "S2", label: "Progress feedback", behaviour: "give feedback about task progress", theme: "feedback" },
  // Situation 5 — skilled but not confident (S3)
  { situation: 5, index: 0, style: "S3", label: "Sounding board", behaviour: "act as a sounding board for someone's concerns and ideas", theme: "participation" },
  { situation: 5, index: 1, style: "S3", label: "Self-reliance", behaviour: "push problem solving back to the person", theme: "autonomy" },
  { situation: 5, index: 2, style: "S3", label: "Praises accomplishment", behaviour: "praise what has been accomplished so far", theme: "encouragement" },
  // Situation 6 — learned the task, starting to work independently (S3)
  { situation: 6, index: 0, style: "S3", label: "Reassurance", behaviour: "reassure someone that they will succeed", theme: "encouragement" },
  { situation: 6, index: 1, style: "S3", label: "Continued support", behaviour: "stay available with support while learning continues", theme: "participation" },
  { situation: 6, index: 2, style: "S3", label: "Rationale", behaviour: "explain why the task matters", theme: "direction" },
  // Situation 7 — performing at a high level (S4)
  { situation: 7, index: 0, style: "S4", label: "Stretch", behaviour: "challenge a strong performer to go further", theme: "autonomy" },
  { situation: 7, index: 1, style: "S4", label: "Appreciation", behaviour: "say out loud what someone's contribution is worth", theme: "encouragement" },
  { situation: 7, index: 2, style: "S4", label: "Hands over decisions", behaviour: "let the person take the lead in decision making", theme: "autonomy" },
  // Situation 8 — able and confident (S4)
  { situation: 8, index: 0, style: "S4", label: "Shares success", behaviour: "create opportunities to share in success", theme: "encouragement" },
  { situation: 8, index: 1, style: "S4", label: "Hands over goals", behaviour: "let the person take the lead in goal setting", theme: "autonomy" },
  { situation: 8, index: 2, style: "S4", label: "Rewards contribution", behaviour: "reward contribution to the organisation", theme: "encouragement" },
];

export const STATEMENT_EVIDENCE: StatementEvidence[] = RAW.map((r) => ({
  ...r,
  id: sid(r.situation, r.index),
}));

export const EVIDENCE_BY_ID: Record<string, StatementEvidence> = Object.fromEntries(
  STATEMENT_EVIDENCE.map((e) => [e.id, e])
);

export function evidenceFor(situation: number, index: number): StatementEvidence {
  return EVIDENCE_BY_ID[`${situation}.${index + 1}`];
}

export interface ThemeMeta {
  id: ThemeId;
  label: string;
  /** Short chart label. */
  short: string;
  /** What the member statements have in common. */
  definition: string;
  /** Reading when the participant rates these statements high relative to their own average. */
  highReading: string;
  /** Reading when the participant rates these statements low relative to their own average. */
  lowReading: string;
  /** Self-reflection prompt tied to this theme. */
  prompt: string;
  colour: string;
}

export const THEME_ORDER: ThemeId[] = [
  "direction",
  "ownership",
  "feedback",
  "encouragement",
  "participation",
  "autonomy",
];

export const THEME_META: Record<ThemeId, ThemeMeta> = {
  direction: {
    id: "direction",
    label: "Task guidance & clarity",
    short: "Task guidance",
    definition:
      "giving concrete steps, specific instructions and a clear rationale for the task",
    highReading:
      "people are unlikely to be unclear about what you want or why it matters; clarity is something you supply before it is asked for",
    lowReading:
      "you leave the how of a task fairly open, which suits experienced people but can leave a beginner guessing",
    prompt:
      "When did you last watch someone guess at a step you could have named in one sentence?",
    colour: "#1A6FC4",
  },
  ownership: {
    id: "ownership",
    label: "Decision ownership (yours)",
    short: "You decide",
    definition:
      "keeping decisions about how the work is done, and the lead in action planning, with yourself",
    highReading:
      "you hold the planning and the method, which keeps work predictable and keeps you central to it",
    lowReading:
      "you do not instinctively take the method and the plan away from people, even early on",
    prompt:
      "Which decision that you currently make could someone on your team make with one short briefing?",
    colour: "#0D2B52",
  },
  feedback: {
    id: "feedback",
    label: "Performance feedback",
    short: "Feedback",
    definition: "frequent feedback on task performance and progress",
    highReading:
      "people get a read on their performance from you often, so course corrections arrive while they still matter",
    lowReading:
      "feedback is not your most frequent behaviour, so people may be working on an older picture of how they are doing",
    prompt:
      "Who on your team could not tell you, today, what you think of their current work?",
    colour: "#4A9FE0",
  },
  encouragement: {
    id: "encouragement",
    label: "Encouragement & recognition",
    short: "Encouragement",
    definition:
      "acknowledging progress, praising development, reassuring, appreciating and rewarding contribution",
    highReading:
      "effort and progress get named rather than assumed, which is what keeps people going through the difficult middle of a task",
    lowReading:
      "recognition is the behaviour you reach for least, so good work may be registering with you without reaching the person who did it",
    prompt:
      "What progress have you noticed this month and not said out loud?",
    colour: "#0D9E6E",
  },
  participation: {
    id: "participation",
    label: "Participation & listening",
    short: "Participation",
    definition:
      "inviting concerns, listening acceptingly, acting as a sounding board and staying available while learning continues",
    highReading:
      "you make room for the other person's view of the task, so problems tend to reach you as information rather than as surprises",
    lowReading:
      "you spend less of your attention drawing out what the other person thinks, so you may be working from your own read of the situation",
    prompt:
      "In your last difficult conversation, who did most of the talking?",
    colour: "#6B3FA0",
  },
  autonomy: {
    id: "autonomy",
    label: "Autonomy & shared leadership",
    short: "Autonomy",
    definition:
      "pushing problem solving back, stretching people, and handing over decisions and goal setting",
    highReading:
      "capable people get real control of decisions and goals, which is what turns competence into ownership",
    lowReading:
      "handing over decisions and goals is the behaviour you report least, so capable people may still be operating inside your frame",
    prompt:
      "What would your most capable report do differently if the decision were genuinely theirs?",
    colour: "#F07C1A",
  },
};

export const THEME_MEMBERS: Record<ThemeId, string[]> = THEME_ORDER.reduce(
  (acc, theme) => {
    acc[theme] = STATEMENT_EVIDENCE.filter((e) => e.theme === theme).map((e) => e.id);
    return acc;
  },
  {} as Record<ThemeId, string[]>
);

/**
 * Two themes that sit in direct behavioural tension: the manager keeping the
 * decision versus handing it over. Both are measured by statements the
 * participant rated, so the comparison is between their own answers.
 */
export const CONTRAST_PAIR: { a: ThemeId; b: ThemeId } = {
  a: "ownership",
  b: "autonomy",
};
