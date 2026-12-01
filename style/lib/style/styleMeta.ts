// Fixed, non-personal reference data for the four leadership styles S1-S4 and
// the eight workplace situations in this exercise.
//
// IMPORTANT — where this comes from: nothing here is a new scoring dimension
// and nothing here is invented about the respondent. Every descriptor below is
// read off the exercise's own content (lib/style/content.ts):
//
//   * STYLE_PAIRS maps S1 -> situations 1 & 2, S2 -> 3 & 4, S3 -> 5 & 6,
//     S4 -> 7 & 8, and each situation's own title states the employee's
//     condition (new and eager, overwhelmed, skilled but unsure, able and
//     confident).
//   * The 24 statements state the behaviours each style samples ("I provide
//     concrete steps", "I listen in an accepting manner", "I let the person
//     take the lead in decision making", ...).
//   * QUADRANT_LAYOUT places S3 | S2 on the top row and S4 | S1 on the bottom
//     row, i.e. direction increases left-to-right and support increases
//     bottom-to-top — so S1 = high direction / low support, S2 = high / high,
//     S3 = low direction / high support, S4 = low / low.
//
// The style names (Directing, Coaching, Supporting, Delegating) are therefore
// labels for behaviour the statements already describe, kept alongside the
// original "Style 1..4" wording used elsewhere in the app so nothing the
// participant saw during the exercise is contradicted.
import type { StyleCode } from "./content";

export type Level = "high" | "low";

export interface StyleMeta {
  code: StyleCode;
  number: 1 | 2 | 3 | 4;
  /** Behavioural label derived from this style's six statements. */
  name: string;
  /** "Style 1" etc. — the wording used during the exercise and on the result screen. */
  displayName: string;
  direction: Level;
  support: Level;
  /** One-line description of the behaviour pattern the six statements sample. */
  summary: string;
  /** The employee condition the two situations describe. */
  employeeSituation: string;
  /** The same condition as a bare verb phrase, for "an employee who ...". */
  employeeClause: string;
  /** Three or four words naming who the style fits, for chips and badges. */
  employeeShort: string;
  /** The behaviours this style's statements actually ask about. */
  behaviours: string[];
  /** What the pattern contributes when it is used where it fits. */
  strengths: string[];
  /** What tends to happen when this pattern is applied where it does not fit. */
  limits: string[];
  /** Situation ids that make up this style's score. */
  situationIds: [number, number];
  colour: string;
}

export const STYLE_ORDER: StyleCode[] = ["S1", "S2", "S3", "S4"];

export const STYLE_META: Record<StyleCode, StyleMeta> = {
  S1: {
    code: "S1",
    number: 1,
    name: "Directing",
    displayName: "Style 1",
    direction: "high",
    support: "low",
    summary:
      "Telling people what to do and how to do it: concrete steps, specific instructions, manager-led planning and close feedback on performance.",
    employeeSituation:
      "someone who is keen to start but has little knowledge or experience of the task yet (situations 1 and 2)",
    employeeClause:
      "is keen to start but has little knowledge or experience of the task yet",
    employeeShort: "someone new to the task",
    behaviours: [
      "giving concrete steps and specific task instructions",
      "taking the lead in action planning",
      "making most of the decisions about how the task is done",
      "giving frequent feedback on performance and acknowledging early progress",
    ],
    strengths: [
      "removes ambiguity quickly for someone who does not yet know how the task works",
      "protects quality while a person is still learning the basics",
      "makes expectations and next steps explicit rather than implied",
    ],
    limits: [
      "applied to someone already competent, close instruction reads as being checked up on",
      "keeping decisions with the manager limits the practice a person needs to take decisions alone",
      "the manager becomes the bottleneck for questions the team could answer itself",
    ],
    situationIds: [1, 2],
    colour: "#1A6FC4",
  },
  S2: {
    code: "S2",
    number: 2,
    name: "Coaching",
    displayName: "Style 2",
    direction: "high",
    support: "high",
    summary:
      "Staying closely involved while a person struggles: continued feedback on progress, visible reassurance, accepting listening, and open two-way discussion of concerns and ideas.",
    employeeSituation:
      "someone who has begun to learn the task but feels overwhelmed, confused or discouraged (situations 3 and 4)",
    employeeClause:
      "has begun to learn the task but feels overwhelmed, confused or discouraged",
    employeeShort: "someone struggling or discouraged",
    behaviours: [
      "giving frequent feedback about task progress",
      "finding ways to assure the person that progress is being made",
      "offering the opportunity to discuss concerns and share ideas",
      "listening in an accepting manner and praising development so far",
    ],
    strengths: [
      "keeps a discouraged person engaged at the point where most people disengage",
      "pairs honest feedback with evidence of progress, so correction does not read as criticism",
      "surfaces the real blocker, because concerns are invited rather than waited for",
    ],
    limits: [
      "sustained high involvement is time-expensive and does not scale across a large team",
      "continuing it after confidence returns can keep a person dependent on reassurance",
      "reassurance offered too readily can soften a message that needed to stay clear",
    ],
    situationIds: [3, 4],
    colour: "#E8162B",
  },
  S3: {
    code: "S3",
    number: 3,
    name: "Supporting",
    displayName: "Style 3",
    direction: "low",
    support: "high",
    summary:
      "Acting as a sounding board rather than an instructor: encouraging self-reliant problem solving, reassuring, praising accomplishment and explaining why the task matters.",
    employeeSituation:
      "someone who has the skills and experience but is not yet confident, or has just started working independently (situations 5 and 6)",
    employeeClause:
      "has the skills and experience but is not yet confident, or has just started working independently",
    employeeShort: "someone capable but unsure",
    behaviours: [
      "serving as a sounding board for concerns and ideas",
      "encouraging self-reliant problem solving",
      "praising accomplishment and reassuring the person of success",
      "providing support while learning continues and giving a solid rationale for the task",
    ],
    strengths: [
      "builds confidence in someone capable but hesitant, without taking the task back",
      "keeps the thinking with the employee, which is how judgement develops",
      "makes the purpose of the work explicit, so decisions can be taken without checking in",
    ],
    limits: [
      "a person who genuinely lacks the skill needs instruction, and encouragement alone will not supply it",
      "readily available support can become a standing invitation to bring every decision back",
      "without clear standards, leaving someone to work it out can leave quality undefined",
    ],
    situationIds: [5, 6],
    colour: "#0D9E6E",
  },
  S4: {
    code: "S4",
    number: 4,
    name: "Delegating",
    displayName: "Style 4",
    direction: "low",
    support: "low",
    summary:
      "Handing the task over: letting the person lead decision making and goal setting, stretching them towards higher performance, and recognising and rewarding their contribution.",
    employeeSituation:
      "someone who is able, confident and already performing the task at a high level (situations 7 and 8)",
    employeeClause:
      "is able, confident and already performing the task at a high level",
    employeeShort: "someone able and confident",
    behaviours: [
      "letting the person take the lead in decision making and goal setting",
      "challenging the person to even higher levels of performance",
      "expressing appreciation for contributions to the organisation",
      "providing opportunities to share in successes and rewarding contribution",
    ],
    strengths: [
      "gives capable people the autonomy that keeps them engaged and growing",
      "frees the manager's attention for the work only the manager can do",
      "makes ownership and recognition, rather than supervision, the reason good work continues",
    ],
    limits: [
      "handing over before the skill is actually there is abdication rather than delegation",
      "autonomy without any check-in can turn into an absence of attention",
      "a stretch goal offered without support can read as pressure",
    ],
    situationIds: [7, 8],
    colour: "#F07C1A",
  },
};

export interface SituationMeta {
  id: number;
  style: StyleCode;
  /** Short label for charts and tables. */
  shortLabel: string;
  /** The employee's condition, taken from the situation's own title. */
  employeeCondition: string;
  /** What this situation asks of the manager. */
  demand: string;
}

export const SITUATION_META: Record<number, SituationMeta> = {
  1: {
    id: 1,
    style: "S1",
    shortLabel: "New & eager",
    employeeCondition: "lacks knowledge or experience but is excited to begin",
    demand: "supplying structure and decisions while enthusiasm is high and capability is not there yet",
  },
  2: {
    id: 2,
    style: "S1",
    shortLabel: "Starting to learn",
    employeeCondition: "is new to the task and beginning to learn how to do it",
    demand: "giving specific instruction and leading the planning, while acknowledging early progress",
  },
  3: {
    id: 3,
    style: "S2",
    shortLabel: "Overwhelmed",
    employeeCondition: "feels overwhelmed and confused for lack of competence",
    demand: "staying close with feedback, reassurance and open discussion of what is going wrong",
  },
  4: {
    id: 4,
    style: "S2",
    shortLabel: "Discouraged",
    employeeCondition: "is beginning to develop new skills but is discouraged",
    demand: "listening without judgement and keeping visible credit on the progress already made",
  },
  5: {
    id: 5,
    style: "S3",
    shortLabel: "Skilled, unsure",
    employeeCondition: "has skills and experience but is not confident",
    demand: "handing the thinking back while staying available as a sounding board",
  },
  6: {
    id: 6,
    style: "S3",
    shortLabel: "Newly independent",
    employeeCondition: "has learned the task and is starting to work independently",
    demand: "reassurance, continued support and a clear rationale rather than instruction",
  },
  7: {
    id: 7,
    style: "S4",
    shortLabel: "High performer",
    employeeCondition: "has demonstrated the ability to perform the task at a high level",
    demand: "letting the person decide, stretching them further and naming the contribution",
  },
  8: {
    id: 8,
    style: "S4",
    shortLabel: "Able & confident",
    employeeCondition: "is able to perform the task and is confident in the ability to do it",
    demand: "handing over goal setting and making recognition and reward visible",
  },
};

/** Development level of the employee described by each pair of situations. */
export const READINESS_BY_STYLE: Record<StyleCode, string> = {
  S1: "low competence, high willingness",
  S2: "some competence, low or falling confidence",
  S3: "high competence, variable confidence",
  S4: "high competence, high confidence",
};

export function styleLabel(code: StyleCode): string {
  const m = STYLE_META[code];
  return `${m.displayName} · ${m.name}`;
}

export function styleShort(code: StyleCode): string {
  return `${STYLE_META[code].name} (${code})`;
}
