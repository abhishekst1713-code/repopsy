import { DECISION_PAGES } from "./pages";

export interface DecisionStep {
  at: string;
  page: number;
  kind: "choice" | "goto" | "yn" | "back" | "finish";
  letter?: string;
  goto?: number;
  reason?: string;
  answer?: "yes" | "no";
}

export interface DecisionEnding {
  page: number;
  answer: "yes" | "no" | null;
}

export interface DecisionLearning {
  lp: [string, string, string];
  kd: [string, string, string];
  sd: [string, string, string];
}

export interface DecisionAnswers {
  current: number;
  history: number[];
  steps: DecisionStep[];
  actionPoints: [string, string, string];
  page22Text: string;
  ending: DecisionEnding | null;
  learning: DecisionLearning;
}

export interface DecisionMoveInput {
  kind: "choice" | "goto" | "yn" | "back" | "finish";
  page: number;
  letter?: string;
  reason?: string;
  answer?: "yes" | "no";
  actionPoints?: [string, string, string];
  page22Text?: string;
}

export interface EngineMoveResult {
  valid: boolean;
  error?: string;
  answers: DecisionAnswers;
}

export interface DecisionScores {
  ending: DecisionEnding;
  pagesVisited: number[];
  uniquePages: number;
  decisionCount: number;
  backCount: number;
}

export function createInitialAnswers(): DecisionAnswers {
  return {
    current: 1,
    history: [],
    steps: [],
    actionPoints: ["", "", ""],
    page22Text: "",
    ending: null,
    learning: {
      lp: ["", "", ""],
      kd: ["", "", ""],
      sd: ["", "", ""],
    },
  };
}

export function executeMove(
  answers: DecisionAnswers,
  input: DecisionMoveInput,
  nowIso: string = new Date().toISOString()
): EngineMoveResult {
  if (input.page !== answers.current) {
    return {
      valid: false,
      error: `Move page ${input.page} does not match current page ${answers.current}`,
      answers,
    };
  }

  const pageConfig = DECISION_PAGES[answers.current];
  if (!pageConfig) {
    return {
      valid: false,
      error: `Page ${answers.current} not found in scenario`,
      answers,
    };
  }

  // Preserve actionPoints and page22Text if provided in input
  let updatedActionPoints: [string, string, string] = [
    answers.actionPoints?.[0] || "",
    answers.actionPoints?.[1] || "",
    answers.actionPoints?.[2] || "",
  ];
  if (Array.isArray(input.actionPoints) && input.actionPoints.length === 3) {
    updatedActionPoints = [
      String(input.actionPoints[0] || ""),
      String(input.actionPoints[1] || ""),
      String(input.actionPoints[2] || ""),
    ];
  }

  let updatedPage22Text = answers.page22Text || "";
  if (typeof input.page22Text === "string") {
    updatedPage22Text = input.page22Text;
  }

  // 1. Kind "back" is allowed from any page as long as history has items
  if (input.kind === "back") {
    if (!answers.history || answers.history.length === 0) {
      return {
        valid: false,
        error: "Cannot go back: no previous page in history",
        answers,
      };
    }
    const prevPage = answers.history[answers.history.length - 1];
    const newHistory = answers.history.slice(0, -1);
    const step: DecisionStep = {
      at: nowIso,
      page: answers.current,
      kind: "back",
      goto: prevPage,
    };

    return {
      valid: true,
      answers: {
        ...answers,
        current: prevPage,
        history: newHistory,
        steps: [...answers.steps, step],
        actionPoints: updatedActionPoints,
        page22Text: updatedPage22Text,
        ending: null,
      },
    };
  }

  // 2. Situation, warning, passthrough -> move to goto
  if (
    pageConfig.type === "situation" ||
    pageConfig.type === "warning" ||
    pageConfig.type === "passthrough"
  ) {
    if (input.kind !== "goto") {
      return {
        valid: false,
        error: `Page ${answers.current} (${pageConfig.type}) expects kind "goto"`,
        answers,
      };
    }

    const target = pageConfig.goto;
    const step: DecisionStep = {
      at: nowIso,
      page: answers.current,
      kind: "goto",
      goto: target,
    };

    return {
      valid: true,
      answers: {
        ...answers,
        current: target,
        history: [...answers.history, answers.current],
        steps: [...answers.steps, step],
        actionPoints: updatedActionPoints,
        page22Text: updatedPage22Text,
      },
    };
  }

  // 3. Decision pages
  if (pageConfig.type === "decision") {
    if (input.kind !== "choice") {
      return {
        valid: false,
        error: `Page ${answers.current} is a decision point and expects kind "choice"`,
        answers,
      };
    }

    const choice = pageConfig.choices.find(
      (c) => c.letter.toLowerCase() === input.letter?.toLowerCase()
    );
    if (!choice) {
      return {
        valid: false,
        error: `Choice "${input.letter}" is not available on page ${answers.current}`,
        answers,
      };
    }

    const reason = typeof input.reason === "string" ? input.reason.trim() : "";
    if (reason.length === 0) {
      return {
        valid: false,
        error: `Reason for choice "${choice.letter}" on page ${answers.current} cannot be empty`,
        answers,
      };
    }
    if (reason.length > 2000) {
      return {
        valid: false,
        error: `Reason exceeds 2000 characters limit`,
        answers,
      };
    }

    const target = choice.goto;
    const step: DecisionStep = {
      at: nowIso,
      page: answers.current,
      kind: "choice",
      letter: choice.letter,
      goto: target,
      reason,
    };

    return {
      valid: true,
      answers: {
        ...answers,
        current: target,
        history: [...answers.history, answers.current],
        steps: [...answers.steps, step],
        actionPoints: updatedActionPoints,
        page22Text: updatedPage22Text,
      },
    };
  }

  // 4. Reflection pages (choices require no reason)
  if (pageConfig.type === "reflection") {
    if (input.kind !== "choice") {
      return {
        valid: false,
        error: `Page ${answers.current} is a reflection point and expects kind "choice"`,
        answers,
      };
    }

    // Match by letter or index or goto if arrow "→"
    let choice = pageConfig.choices.find(
      (c) => c.letter === input.letter
    );
    if (!choice && pageConfig.choices.length > 0) {
      // If client supplied letter matching or goto matching
      choice = pageConfig.choices.find(
        (c) => String(c.goto) === String(input.letter)
      );
    }
    if (!choice) {
      return {
        valid: false,
        error: `Choice "${input.letter}" not found on page ${answers.current}`,
        answers,
      };
    }

    const target = choice.goto;
    const step: DecisionStep = {
      at: nowIso,
      page: answers.current,
      kind: "choice",
      letter: choice.letter,
      goto: target,
      reason: input.reason?.trim() || undefined,
    };

    return {
      valid: true,
      answers: {
        ...answers,
        current: target,
        history: [...answers.history, answers.current],
        steps: [...answers.steps, step],
        actionPoints: updatedActionPoints,
        page22Text: updatedPage22Text,
      },
    };
  }

  // 5. Terminal good (Page 13)
  if (pageConfig.type === "terminal_good") {
    if (input.kind === "finish") {
      const ap = updatedActionPoints;
      if (
        !ap[0]?.trim() ||
        !ap[1]?.trim() ||
        !ap[2]?.trim()
      ) {
        return {
          valid: false,
          error: "All 3 action points must be filled to finish on page 13",
          answers,
        };
      }

      const step: DecisionStep = {
        at: nowIso,
        page: 13,
        kind: "finish",
      };

      return {
        valid: true,
        answers: {
          ...answers,
          ending: { page: 13, answer: null },
          steps: [...answers.steps, step],
          actionPoints: [ap[0].trim(), ap[1].trim(), ap[2].trim()],
          page22Text: updatedPage22Text,
        },
      };
    }

    if (input.kind === "goto" || input.kind === "choice") {
      const target = pageConfig.back_to; // 12
      const step: DecisionStep = {
        at: nowIso,
        page: 13,
        kind: "goto",
        goto: target,
      };

      return {
        valid: true,
        answers: {
          ...answers,
          current: target,
          history: [...answers.history, 13],
          steps: [...answers.steps, step],
          actionPoints: updatedActionPoints,
          page22Text: updatedPage22Text,
        },
      };
    }

    return {
      valid: false,
      error: `Invalid kind "${input.kind}" on page 13 (expected "finish" or "goto")`,
      answers,
    };
  }

  // 6. Terminal warn (Page 15)
  if (pageConfig.type === "terminal_warn") {
    if (input.kind !== "yn") {
      return {
        valid: false,
        error: `Page 15 expects kind "yn"`,
        answers,
      };
    }
    const answer = input.answer?.toLowerCase();
    if (answer !== "yes" && answer !== "no") {
      return {
        valid: false,
        error: `Invalid answer "${input.answer}" on page 15 (expected "yes" or "no")`,
        answers,
      };
    }

    if (answer === "no") {
      const step: DecisionStep = {
        at: nowIso,
        page: 15,
        kind: "yn",
        answer: "no",
      };
      return {
        valid: true,
        answers: {
          ...answers,
          ending: { page: 15, answer: "no" },
          steps: [...answers.steps, step],
          actionPoints: updatedActionPoints,
          page22Text: updatedPage22Text,
        },
      };
    }

    // answer === "yes" -> go back to previous page in history
    if (!answers.history || answers.history.length === 0) {
      return {
        valid: false,
        error: "Cannot go back from page 15: history is empty",
        answers,
      };
    }
    const prevPage = answers.history[answers.history.length - 1];
    const newHistory = answers.history.slice(0, -1);
    const step: DecisionStep = {
      at: nowIso,
      page: 15,
      kind: "yn",
      answer: "yes",
      goto: prevPage,
    };

    return {
      valid: true,
      answers: {
        ...answers,
        current: prevPage,
        history: newHistory,
        steps: [...answers.steps, step],
        actionPoints: updatedActionPoints,
        page22Text: updatedPage22Text,
      },
    };
  }

  // 7. Y/N pages (Pages 9, 18, 22)
  if (pageConfig.type === "yn") {
    if (input.kind !== "yn") {
      return {
        valid: false,
        error: `Page ${answers.current} expects kind "yn"`,
        answers,
      };
    }

    const answer = input.answer?.toLowerCase();
    if (answer !== "yes" && answer !== "no") {
      return {
        valid: false,
        error: `Invalid answer "${input.answer}" on page ${answers.current}`,
        answers,
      };
    }

    const branch = pageConfig[answer as "yes" | "no"];
    if (!branch) {
      return {
        valid: false,
        error: `No branch defined for "${answer}" on page ${answers.current}`,
        answers,
      };
    }

    if (branch.cta.action === "showLearning") {
      const step: DecisionStep = {
        at: nowIso,
        page: answers.current,
        kind: "yn",
        answer: answer as "yes" | "no",
      };

      return {
        valid: true,
        answers: {
          ...answers,
          ending: { page: answers.current, answer: answer as "yes" | "no" },
          steps: [...answers.steps, step],
          actionPoints: updatedActionPoints,
          page22Text: updatedPage22Text,
        },
      };
    }

    if (typeof branch.cta.goto === "number") {
      const target = branch.cta.goto;
      const step: DecisionStep = {
        at: nowIso,
        page: answers.current,
        kind: "yn",
        answer: answer as "yes" | "no",
        goto: target,
      };

      return {
        valid: true,
        answers: {
          ...answers,
          current: target,
          history: [...answers.history, answers.current],
          steps: [...answers.steps, step],
          actionPoints: updatedActionPoints,
          page22Text: updatedPage22Text,
        },
      };
    }

    return {
      valid: false,
      error: `Branch configuration error on page ${answers.current}`,
      answers,
    };
  }

  return {
    valid: false,
    error: `Unhandled page type ${(pageConfig as { type: string }).type}`,
    answers,
  };
}

export function computeDecisionScores(answers: DecisionAnswers): DecisionScores {
  if (!answers.ending) {
    throw new Error("Cannot compute scores: ending is not set");
  }

  const pagesVisited = [...answers.history, answers.current];
  const uniquePages = Array.from(new Set(pagesVisited)).length;
  const decisionCount = answers.steps.filter((s) => s.kind === "choice").length;
  const backCount = answers.steps.filter(
    (s) => s.kind === "back" || (s.page === 15 && s.kind === "yn" && s.answer === "yes")
  ).length;

  return {
    ending: answers.ending,
    pagesVisited,
    uniquePages,
    decisionCount,
    backCount,
  };
}

export function validateLearningAnswers(learning: DecisionLearning): {
  valid: boolean;
  missing: string[];
} {
  const missing: string[] = [];
  const sections: { key: keyof DecisionLearning; name: string }[] = [
    { key: "lp", name: 'Most Significant "learning points"' },
    { key: "kd", name: 'Most Significant "Keep Doing" Responses' },
    { key: "sd", name: 'Most Significant "Stop Doing" Responses' },
  ];

  for (const { key, name } of sections) {
    const list = learning ? learning[key] : undefined;
    for (let i = 0; i < 3; i++) {
      if (!list || !list[i] || !String(list[i]).trim()) {
        missing.push(`${name} item ${i + 1}`);
      }
    }
  }

  return {
    valid: missing.length === 0,
    missing,
  };
}
