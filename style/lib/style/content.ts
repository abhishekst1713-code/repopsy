// Leadership Style & Adaptability ("Your Style & Style Adaptability").
// Content copied verbatim from the original api/questions.php (scenario titles + statements)
// and index.html (scale labels, instructions, learning prompts). Do NOT edit wording.
// Nothing here is secret (each scenario's style is visible in the original), so it may be used on the client.

export type StyleCode = "S1" | "S2" | "S3" | "S4";

export type Scenario = { id: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8; title: string; statements: [string, string, string] };

// 4 pairs; each pair has two scenarios. Style Sn = sum of the 6 ratings of pair n.
export const STYLE_PAIRS: { style: StyleCode; scenarios: [Scenario, Scenario] }[] = [
  {
    style: "S1",
    scenarios: [
      {
        id: 1,
        title: "When an employee I manage demonstrates a lack of knowledge or experience but is excited to begin a new task...",
        statements: [
          "I provide concrete steps for performing the task.",
          "I provide frequent feedback on task performance.",
          "I make most of the decisions about how to perform the task.",
        ],
      },
      {
        id: 2,
        title: "When a person I manage is new to a particular task and is beginning to learn how to do it...",
        statements: [
          "I provide specific task instructions.",
          "I acknowledge the person's progress to date.",
          "I take the lead in action planning regarding the task.",
        ],
      },
    ],
  },
  {
    style: "S2",
    scenarios: [
      {
        id: 3,
        title: "When an employee feels overwhelmed and confused on a task for lack of competence...",
        statements: [
          "I provide frequent feedback on task performance",
          "I find ways to assure the person that progress is being made.",
          "I offer an opportunity to discuss concerns and shares ideas.",
        ],
      },
      {
        id: 4,
        title: "When an employee is beginning to develop new skills but is discouraged...",
        statements: [
          "I listen in an accepting manner.",
          "I continue to praise the person for development on the task so far.",
          "I provide feedback about task progress.",
        ],
      },
    ],
  },
  {
    style: "S3",
    scenarios: [
      {
        id: 5,
        title: "When an employee has skills and experience but is not confident...",
        statements: [
          "I serve as a sounding board, encouraging a discussion of concerns and ideas about the task.",
          "I encourage self-reliant problem solving with regard to the task.",
          "I provide praise for accomplishment on the task so far.",
        ],
      },
      {
        id: 6,
        title: "Once an employee has learned a task and is starting to work independently...",
        statements: [
          "I reassure the person of success on the task.",
          "I provide support while learning continues on the task.",
          "I communicate a solid rationale for the importance of the task.",
        ],
      },
    ],
  },
  {
    style: "S4",
    scenarios: [
      {
        id: 7,
        title: "When an employee has demonstrated the ability to perform a task at a high level...",
        statements: [
          "I challenge the person to even higher levels of performance on the task.",
          "I express appreciation for contributions to the organization.",
          "I let the person take the lead in decision making on the task.",
        ],
      },
      {
        id: 8,
        title: "When an employee is able to perform a task and is confident in the ability to do...",
        statements: [
          "I provide opportunities to share in successes on the task.",
          "I let the person take the lead in goal setting regarding the task.",
          "I reward their contributions to the organization through their performance on the task.",
        ],
      },
    ],
  },
];

// Rating scale 1–7 (as the original legend; decided: buttons and scoring both use 1–7).
export const SCALE: { value: 1 | 2 | 3 | 4 | 5 | 6 | 7; label: string }[] = [
  { value: 1, label: "Never" },
  { value: 2, label: "Almost Never" },
  { value: 3, label: "Infrequently" },
  { value: 4, label: "Sometimes" },
  { value: 5, label: "Frequently" },
  { value: 6, label: "Almost Always" },
  { value: 7, label: "Always" },
];

export const INSTRUCTIONS = [
  "Rate your natural behavior for each statement.",
  "Select the number that best describes you.",
];

// Quadrant layout from the original: top row Style 3 | Style 2, bottom row Style 4 | Style 1.
export const QUADRANT_LAYOUT: [[StyleCode, StyleCode], [StyleCode, StyleCode]] = [
  ["S3", "S2"],
  ["S4", "S1"],
];

export const LEARNING_HEADING = "My Learning from the Module";
export const LEARNING_SECTIONS: { key: "learn" | "keep" | "stop"; title: string }[] = [
  { key: "learn", title: "Most Significant Learning Points" },
  { key: "keep", title: '"Keep Doing" Responses' },
  { key: "stop", title: '"Stop Doing" Responses' },
];

export const TEXT_MAX_LENGTH = 2000;
