/**
 * Validation harness for the Decision Making analysis engine.
 *
 * Walks the real engine along representative and randomised paths, builds the
 * analysis for each, and asserts that every generated string is complete,
 * personalised and free of template artefacts. Run with:
 *   npx tsx scripts/check-analysis.ts
 */

import assert from "node:assert";
import { DECISION_PAGES } from "../lib/decision/pages";
import {
  createInitialAnswers,
  executeMove,
  computeDecisionScores,
  type DecisionAnswers,
  type DecisionLearning,
} from "../lib/decision/engine";
import { buildDecisionAnalysis, type DecisionAnalysis } from "../lib/decision/analysis";
import { CHOICE_EVIDENCE, YN_EVIDENCE, THEME_ORDER } from "../lib/decision/evidenceMap";
import { PAGE_META } from "../lib/decision/pageMeta";

let failures = 0;
function check(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failures += 1;
    console.error(`  ✗ ${name}\n      ${(err as Error).message}`);
  }
}

/* ── 1. Coverage of the evidence map ──────────────────────────────────────── */

console.log("\n=== 1. Evidence map covers every selectable action ===");

check("every decision-page choice has an evidence entry", () => {
  const missing: string[] = [];
  for (const [key, page] of Object.entries(DECISION_PAGES)) {
    if (page.type !== "decision") continue;
    for (const ch of page.choices) {
      const k = `${key}${ch.letter.toLowerCase()}`;
      if (!CHOICE_EVIDENCE[k]) missing.push(k);
    }
  }
  assert(missing.length === 0, `missing: ${missing.join(", ")}`);
});

check("page 19 reflection routes have evidence entries keyed by destination", () => {
  const page = DECISION_PAGES[19];
  assert(page.type === "reflection");
  if (page.type !== "reflection") return;
  for (const ch of page.choices) {
    assert(CHOICE_EVIDENCE[`19>${ch.goto}`], `missing 19>${ch.goto}`);
  }
});

check("every reachable yes/no answer has an evidence entry", () => {
  const missing: string[] = [];
  for (const [key, page] of Object.entries(DECISION_PAGES)) {
    if (page.type !== "yn") continue;
    for (const ans of ["yes", "no"] as const) {
      if (!YN_EVIDENCE[`${key}${ans}`]) missing.push(`${key}${ans}`);
    }
  }
  // Page 15 is terminal_warn: "no" ends the exercise, "yes" returns.
  assert(
    YN_EVIDENCE["15yes"] && YN_EVIDENCE["15no"],
    "page 15 yes/no evidence missing"
  );
  assert(missing.length === 0, `missing: ${missing.join(", ")}`);
});

check("every page has display metadata", () => {
  for (const key of Object.keys(DECISION_PAGES)) {
    assert(PAGE_META[Number(key)], `no PAGE_META for page ${key}`);
    assert(PAGE_META[Number(key)].label.length > 2, `label too short for ${key}`);
  }
});

/* ── 2. Walking helper ────────────────────────────────────────────────────── */

type Move =
  | { kind: "goto" }
  | { kind: "choice"; letter: string; reason?: string }
  | { kind: "yn"; answer: "yes" | "no" }
  | { kind: "back" }
  | { kind: "finish"; actionPoints: [string, string, string] };

function walk(moves: Move[]): DecisionAnswers {
  let answers = createInitialAnswers();
  moves.forEach((m, i) => {
    const res = executeMove(answers, { ...m, page: answers.current } as never);
    assert(
      res.valid,
      `move ${i} (${JSON.stringify(m)}) from page ${answers.current} rejected: ${res.error}`
    );
    answers = res.answers;
  });
  return answers;
}

const LEARNING: DecisionLearning = {
  lp: [
    "I learned that I should find out the reason behind a behaviour before I decide on a consequence.",
    "Discipline without a conversation damages motivation across the whole team.",
    "A promise to review something is worthless unless a date is attached to it.",
  ],
  kd: [
    "Keep talking to the person directly instead of asking colleagues about them.",
    "Keep stating the standard clearly so everyone knows where they stand.",
    "Keep writing down what I decided and why.",
  ],
  sd: [
    "Stop assuming I know the cause of a problem before I have asked.",
    "Stop letting a repeated pattern go unmentioned because it feels minor.",
    "Stop closing a conversation without agreeing a follow-up date.",
  ],
};

const EMPTY_LEARNING: DecisionLearning = {
  lp: ["", "", ""],
  kd: ["", "", ""],
  sd: ["", "", ""],
};

/* ── 3. Representative journeys ───────────────────────────────────────────── */

interface Scenario {
  name: string;
  answers: DecisionAnswers;
  expectEndingPage: number;
}

const scenarios: Scenario[] = [];

// A. Development-led path to the good ending (page 13), via 3c → 7c → 14c.
scenarios.push({
  name: "A — development-led route to the constructive ending",
  answers: walk([
    { kind: "goto" }, // page 1 -> 3
    {
      kind: "choice",
      letter: "c",
      reason:
        "I wanted to understand the cause before I reacted, because his performance has been falling for six months and the lateness is probably a symptom of something else.",
    }, // 3c -> 7
    {
      kind: "choice",
      letter: "c",
      reason:
        "His private life is not my business, so I would rather discuss his work and progress and see whether there is a problem I can help with.",
    }, // 7c -> 14
    {
      kind: "choice",
      letter: "c",
      reason:
        "He has told me he is not progressing, so the useful response is a real assignment with a date attached rather than a warning about punctuality.",
    }, // 14c -> 13
    {
      kind: "finish",
      actionPoints: [
        "Hold the planning meeting next Tuesday and agree the assignment in writing.",
        "Review progress against the plan in 30 days and record what has changed.",
        "Tell him clearly what the promotion decision depends on and when it will be reviewed.",
      ],
    },
  ]),
  expectEndingPage: 13,
});

// B. Standards-first path to the angry resignation (page 18).
scenarios.push({
  name: "B — standards-first route to the angry resignation",
  answers: walk([
    { kind: "goto" },
    {
      kind: "choice",
      letter: "a",
      reason: "Lateness cannot be tolerated. I need to get to the bottom of it today.",
    }, // 3a -> 4
    {
      kind: "choice",
      letter: "a",
      reason: "He has been late repeatedly, so a clear warning about docking is fair.",
    }, // 4a -> 6
    {
      kind: "choice",
      letter: "a",
      reason: "I warned him and he ignored it, so the deduction stands.",
    }, // 6a -> 17
    {
      kind: "choice",
      letter: "a",
      reason: "If I reverse the cut now I will never be able to enforce anything.",
    }, // 17a -> 18
    { kind: "yn", answer: "yes" },
  ]),
  expectEndingPage: 18,
});

// C. Wait-and-see path to the morale collapse (page 9).
scenarios.push({
  name: "C — wait-and-see route to the morale outcome",
  answers: walk([
    { kind: "goto" },
    { kind: "choice", letter: "b", reason: "He is reliable, probably a good reason." }, // 3b -> 5
    { kind: "choice", letter: "a", reason: "Not worth reacting to gossip." }, // 5a -> 6
    { kind: "choice", letter: "e", reason: "His reasons sounded genuine." }, // 6e -> 8
    { kind: "choice", letter: "a", reason: "Good team, they always deliver." }, // 8a -> 9
    { kind: "yn", answer: "yes" },
  ]),
  expectEndingPage: 9,
});

// D. Resignation to a competitor (page 15) with backtracking first.
scenarios.push({
  name: "D — resignation to a competitor, with a backtrack",
  answers: walk([
    { kind: "goto" },
    {
      kind: "choice",
      letter: "a",
      reason: "I will deal with it directly and immediately.",
    }, // 3a -> 4
    {
      kind: "choice",
      letter: "b",
      reason:
        "The lateness is one part of a wider decline, so I will name both and ask for improvement in both.",
    }, // 4b -> 11
    { kind: "choice", letter: "c", reason: "Rumours are constant; I ignore them." }, // 11c -> 15
    { kind: "yn", answer: "yes" }, // returns to page 11
    { kind: "choice", letter: "c", reason: "Still not worth acting on a rumour." }, // 11c -> 15
    { kind: "yn", answer: "no" }, // ends at 15
  ]),
  expectEndingPage: 15,
});

// E. Transfer path, ending at page 22 with the free-text answer.
scenarios.push({
  name: "E — the transfer route, ending with the pattern relocated",
  answers: (() => {
    let a = walk([
      { kind: "goto" },
      {
        kind: "choice",
        letter: "c",
        reason: "I would rather ask his colleagues quietly first.",
      }, // 3c -> 7
      {
        kind: "choice",
        letter: "c",
        reason: "I will discuss his work rather than his private life.",
      }, // 7c -> 14
      {
        kind: "choice",
        letter: "a",
        reason:
          "His record over six months is poor and he must improve before I consider promotion.",
      }, // 14a -> 21
      {
        kind: "choice",
        letter: "b",
        reason:
          "A new job will probably hold his interest, so I will not stand in the way of the transfer.",
      }, // 21b -> 22
    ]);
    const res = executeMove(a, {
      kind: "yn",
      page: 22,
      answer: "yes",
      page22Text:
        "I would tell his Manager that he is capable but needs clear goals, and that the Monday pattern was never fully resolved before the move.",
    });
    assert(res.valid, `page 22 submit rejected: ${res.error}`);
    a = res.answers;
    return a;
  })(),
  expectEndingPage: 22,
});

// F. Minimal path: one decision then a terminal warn ending.
scenarios.push({
  name: "F — minimal path, almost no evidence",
  answers: walk([
    { kind: "goto" },
    { kind: "choice", letter: "b", reason: "ok" }, // 3b -> 5
    { kind: "choice", letter: "b", reason: "ask around" }, // 5b -> 7
    { kind: "choice", letter: "b", reason: "leave it" }, // 7b -> 6
    { kind: "choice", letter: "d", reason: "ask them" }, // 6d -> 7
    { kind: "choice", letter: "b", reason: "leave it" }, // 7b -> 6
    { kind: "choice", letter: "e", reason: "fine" }, // 6e -> 8
    { kind: "choice", letter: "a", reason: "fine" }, // 8a -> 9
    { kind: "yn", answer: "no" }, // -> page 2
    { kind: "goto" }, // page 2 -> 3
    { kind: "choice", letter: "a", reason: "enough" }, // 3a -> 4
    { kind: "choice", letter: "c", reason: "ask him what is wrong" }, // 4c -> 23
    { kind: "choice", letter: "a", reason: "he promised" }, // 23a -> 5
    { kind: "choice", letter: "c", reason: "settle it" }, // 5c -> 10
    { kind: "choice", letter: "d", reason: "parties" }, // 10d -> 6
    { kind: "choice", letter: "a", reason: "dock" }, // 6a -> 17
    { kind: "choice", letter: "b", reason: "restore but warn" }, // 17b -> 19
    { kind: "choice", letter: "→" }, // 19 -> 18 (all options share the letter)
    { kind: "yn", answer: "yes" },
  ]),
  expectEndingPage: 18,
});

/* ── 4. Per-scenario assertions ───────────────────────────────────────────── */

const TEMPLATE_ARTEFACTS = [
  "undefined",
  "null",
  "NaN",
  "[object",
  "  ",
  "..",
  " .",
  "{",
  "}",
];

function allStrings(value: unknown, path = "", out: { path: string; text: string }[] = []) {
  if (typeof value === "string") {
    out.push({ path, text: value });
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => allStrings(v, `${path}[${i}]`, out));
  } else if (value && typeof value === "object") {
    Object.entries(value).forEach(([k, v]) => allStrings(v, `${path}.${k}`, out));
  }
  return out;
}

function assertClean(a: DecisionAnalysis, name: string) {
  const strings = allStrings(a);
  const bad: string[] = [];
  strings.forEach(({ path, text }) => {
    // Short identifier-ish fields are allowed to be terse.
    if (text.length < 4) return;
    TEMPLATE_ARTEFACTS.forEach((artefact) => {
      if (artefact === "null" || artefact === "undefined") {
        if (new RegExp(`\\b${artefact}\\b`).test(text)) bad.push(`${path}: "${artefact}" in "${text.slice(0, 80)}"`);
      } else if (text.includes(artefact)) {
        bad.push(`${path}: "${artefact}" in "${text.slice(0, 80)}"`);
      }
    });
    if (/\s,|\s\./.test(text)) bad.push(`${path}: stray punctuation in "${text.slice(0, 80)}"`);
  });
  assert(bad.length === 0, `${name}:\n      ${bad.slice(0, 6).join("\n      ")}`);
}

console.log("\n=== 2. Representative journeys ===");

const built: { name: string; analysis: DecisionAnalysis }[] = [];

scenarios.forEach((sc) => {
  console.log(`\n${sc.name}`);

  check("the engine recorded an ending", () => {
    assert(sc.answers.ending, "no ending recorded");
    assert.equal(sc.answers.ending!.page, sc.expectEndingPage);
  });

  const withLearning: DecisionAnswers = { ...sc.answers, learning: LEARNING };
  const scores = computeDecisionScores(withLearning);
  const analysis = buildDecisionAnalysis(withLearning, scores.ending);
  built.push({ name: sc.name, analysis });

  check("journey nodes were produced and end on the ending page", () => {
    assert(analysis.journey.nodes.length > 0, "no nodes");
    const last = analysis.journey.nodes[analysis.journey.nodes.length - 1];
    assert.equal(last.page, sc.expectEndingPage, `last node is page ${last.page}`);
    assert(last.isEnding, "last node not flagged as the ending");
  });

  check("all eight behavioural themes are reported with a status", () => {
    assert.equal(analysis.themes.length, THEME_ORDER.length);
    analysis.themes.forEach((t) => {
      assert(t.status.length > 0, `${t.key} has no status`);
      assert(t.summary.length > 30, `${t.key} summary too short: ${t.summary}`);
      if (t.observations === 0) {
        assert(
          t.status === "Not evidenced in this path",
          `${t.key} has no observations but status ${t.status}`
        );
        assert(
          /not provide enough information|did not require/.test(t.summary),
          `${t.key} untested theme must say so: ${t.summary}`
        );
      }
    });
  });

  check("executive profile is populated", () => {
    assert(analysis.profile.headline.length > 20, "headline too short");
    assert(analysis.profile.subline.includes("Page"), "subline lacks the ending page");
    assert(analysis.profile.interpretation.length >= 2, "interpretation too thin");
    analysis.profile.interpretation.forEach((p) =>
      assert(p.length > 60, `interpretation paragraph too short: ${p}`)
    );
    assert(analysis.profile.tendencies.length >= 1, "no tendencies");
    assert(analysis.profile.managerialSummary.length > 80, "managerial summary too short");
  });

  check("strengths and reflection areas are present and evidence-linked", () => {
    assert(analysis.strengths.length >= 1 && analysis.strengths.length <= 4);
    assert(analysis.reflections.length >= 1 && analysis.reflections.length <= 4);
    [...analysis.strengths, ...analysis.reflections].forEach((f) => {
      assert(f.title.length > 8, `finding title too short: ${f.title}`);
      assert(f.body.length > 80, `finding body too short: ${f.body}`);
    });
  });

  check("no quotation of the participant's reasoning is repeated", () => {
    const quotes = [...analysis.strengths, ...analysis.reflections]
      .map((f) => f.quote?.text)
      .filter((t): t is string => Boolean(t));
    const seen = new Set<string>();
    quotes.forEach((q) => {
      assert(!seen.has(q), `quote reused across findings: "${q.slice(0, 60)}"`);
      seen.add(q);
    });
  });

  check("3–5 development priorities, each with concrete actions", () => {
    assert(
      analysis.priorities.length >= 3 && analysis.priorities.length <= 5,
      `got ${analysis.priorities.length}`
    );
    analysis.priorities.forEach((p) => {
      assert(p.actions.length >= 3, `priority "${p.title}" has ${p.actions.length} actions`);
      assert(p.rationale.length > 50, `priority "${p.title}" rationale too short`);
    });
  });

  check("30-day roadmap has four weeks with actions and indicators", () => {
    assert.equal(analysis.roadmap.length, 4);
    analysis.roadmap.forEach((w) => {
      assert(w.actions.length >= 3, `${w.week} has ${w.actions.length} actions`);
      assert(w.indicators.length >= 2, `${w.week} has ${w.indicators.length} indicators`);
      w.actions.forEach((a) => assert(a.trim().length > 30, `${w.week} action too short: ${a}`));
    });
  });

  check("people-management section covers five areas and flags gaps honestly", () => {
    assert.equal(analysis.people.length, 5);
    analysis.people.forEach((p) => {
      assert(p.body.length > 80, `${p.key} body too short`);
      if (!p.evidenced) {
        assert(
          /contains no|no decision|no direct|did not|cannot say|not the one/i.test(p.body),
          `${p.key} unevidenced area must say so: ${p.body}`
        );
      }
    });
  });

  check("reflections are connected to the path, not reproduced", () => {
    assert(analysis.reflectionLinks.length >= 9, `got ${analysis.reflectionLinks.length}`);
    analysis.reflectionLinks.forEach((l) => {
      assert(l.connection.length > 60, `connection too short for "${l.text.slice(0, 40)}"`);
      assert(l.connection !== l.text, "connection merely repeats the reflection");
    });
    assert(analysis.reflectionSynthesis.length > 150, "synthesis too short");
  });

  check("outcome narrative matches the ending reached", () => {
    assert.equal(analysis.outcome.page, sc.expectEndingPage);
    assert(analysis.outcome.statement.length > 60, "outcome statement too short");
    assert(analysis.outcome.reading.length > 60, "outcome reading too short");
  });

  check("no scores, percentages or rankings appear in the generated text", () => {
    const strings = allStrings(analysis);
    const offenders = strings.filter(({ text }) =>
      /\b\d{1,3}\s?%|percentile|\bscore[sd]?\b|\branked?\b|\brating\b|out of 10|\/10\b/i.test(text)
    );
    assert(
      offenders.length === 0,
      offenders.map((o) => `${o.path}: ${o.text.slice(0, 90)}`).join("\n      ")
    );
  });

  check("generated text contains no template artefacts", () => assertClean(analysis, sc.name));

  check("turning points and patterns are populated", () => {
    assert(analysis.turningPoints.length >= 1, "no turning points");
    analysis.turningPoints.forEach((t) =>
      assert(t.consequence.length > 60, `turning point ${t.page} consequence too short`)
    );
    assert(analysis.patterns.length >= 1, "no patterns");
  });

  check("approach narrative tendency table covers six tendencies", () => {
    assert.equal(analysis.approachNarrative.tendencyTable.length, 6);
    analysis.approachNarrative.tendencyTable.forEach((row) => {
      assert(row.note.length > 30, `${row.label} note too short`);
      if (row.observed === "Not evidenced") {
        assert(row.pages.length === 0, `${row.label} says not evidenced but cites pages`);
      } else {
        assert(row.pages.length > 0, `${row.label} is evidenced but cites no pages`);
      }
    });
    assert(analysis.approachNarrative.problems.length > 80);
    assert(analysis.approachNarrative.interpreting.length > 80);
  });
});

/* ── 5. Degenerate and missing-data cases ────────────────────────────────── */

console.log("\n=== 3. Missing and incomplete data ===");

check("no reflections recorded at all", () => {
  const a = { ...scenarios[0].answers, learning: EMPTY_LEARNING, actionPoints: ["", "", ""] as [string, string, string], page22Text: "" };
  const analysis = buildDecisionAnalysis(a as DecisionAnswers, a.ending);
  assert.equal(analysis.reflectionLinks.length, 0);
  assert(
    /No reflections were recorded/.test(analysis.reflectionSynthesis),
    `synthesis did not acknowledge absence: ${analysis.reflectionSynthesis}`
  );
  assertClean(analysis, "no reflections");
});

check("no written reasoning recorded", () => {
  const stripped: DecisionAnswers = {
    ...scenarios[0].answers,
    learning: LEARNING,
    steps: scenarios[0].answers.steps.map((s) => ({ ...s, reason: undefined })),
  };
  const analysis = buildDecisionAnalysis(stripped, stripped.ending);
  assert.equal(analysis.reasoning.recorded, 0);
  assert.equal(analysis.reasoning.depth, "none");
  assert(
    analysis.coverage.notes.some((n) => /No written reasoning/.test(n)),
    "coverage did not flag missing reasoning"
  );
  assert(
    /without written reasoning/i.test(analysis.approachNarrative.interpreting),
    "approach narrative did not acknowledge missing reasoning"
  );
  assertClean(analysis, "no reasoning");
});

check("empty answers object does not crash", () => {
  const empty = createInitialAnswers();
  const analysis = buildDecisionAnalysis(empty, { page: 13, answer: null });
  assert(analysis.journey.nodes.length >= 1, "no nodes for an empty path");
  assert(analysis.coverage.sufficient === false);
  assert(analysis.priorities.length >= 3);
  assertClean(analysis, "empty answers");
});

check("legacy reflections payload shape is normalised", () => {
  const analysis = buildDecisionAnalysis(
    { ...scenarios[0].answers, learning: undefined as unknown as DecisionLearning },
    scenarios[0].answers.ending,
    { learning_points: ["I should ask before I decide."], keep_doing: ["Keep records."], stop_doing: [] }
  );
  assert(
    analysis.reflectionLinks.length === 5,
    `expected 5 links (3 action points + 2 legacy learning items), got ${analysis.reflectionLinks.length}`
  );
});

/* ── 6. Randomised walks ─────────────────────────────────────────────────── */

console.log("\n=== 4. Randomised walks across the whole scenario graph ===");

let seed = 20261104;
function rand() {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
}

const REASON_POOL = [
  "",
  "Because I need to understand the cause before I act on it.",
  "Discipline matters and the team is watching how I handle this.",
  "I want to help him recover his motivation and his performance.",
  "ok",
  "I will ask his colleagues what is really going on, then decide what to do about the pattern and the performance drop.",
];

const endingsSeen = new Map<number, number>();
let randomRuns = 0;
let randomFailures: string[] = [];

for (let run = 0; run < 600; run++) {
  let answers = createInitialAnswers();
  let guard = 0;
  while (!answers.ending && guard < 90) {
    guard += 1;
    const page = DECISION_PAGES[answers.current];
    if (!page) break;

    let move: Record<string, unknown> | null = null;

    if (page.type === "situation" || page.type === "warning" || page.type === "passthrough") {
      move = { kind: "goto", page: answers.current };
    } else if (page.type === "decision" || page.type === "reflection") {
      const ch = page.choices[Math.floor(rand() * page.choices.length)];
      move = {
        kind: "choice",
        page: answers.current,
        letter: ch.letter,
        reason: REASON_POOL[Math.floor(rand() * REASON_POOL.length)] || "a reason",
      };
    } else if (page.type === "terminal_good") {
      move =
        rand() < 0.75
          ? {
              kind: "finish",
              page: answers.current,
              actionPoints: [
                "Hold the planning meeting next week.",
                "Review progress in thirty days.",
                "Clarify what the promotion depends on.",
              ],
            }
          : { kind: "goto", page: answers.current };
    } else if (page.type === "terminal_warn" || page.type === "yn") {
      const answer = rand() < 0.5 ? "yes" : "no";
      move = {
        kind: "yn",
        page: answers.current,
        answer,
        ...(answers.current === 22
          ? { page22Text: "I told his Manager that the pattern was never resolved before the move." }
          : {}),
      };
    }

    if (!move) break;
    const res = executeMove(answers, move as never);
    if (!res.valid) {
      // A rejected move means the walk has reached a dead end for this generator.
      break;
    }
    answers = res.answers;

    // Occasionally back out of a branch.
    if (!answers.ending && answers.history.length > 1 && rand() < 0.07) {
      const back = executeMove(answers, { kind: "back", page: answers.current });
      if (back.valid) answers = back.answers;
    }
  }

  if (!answers.ending) continue;
  randomRuns += 1;
  endingsSeen.set(answers.ending.page, (endingsSeen.get(answers.ending.page) || 0) + 1);

  const withLearning: DecisionAnswers = {
    ...answers,
    learning: rand() < 0.5 ? LEARNING : EMPTY_LEARNING,
  };

  try {
    const analysis = buildDecisionAnalysis(withLearning, withLearning.ending);
    assert(analysis.profile.headline.length > 20, "headline");
    assert(analysis.themes.length === 8, "themes");
    assert(analysis.priorities.length >= 3 && analysis.priorities.length <= 5, "priorities");
    assert(analysis.roadmap.length === 4, "roadmap");
    assert(analysis.people.length === 5, "people");
    assertClean(analysis, `random run ${run}`);
  } catch (err) {
    randomFailures.push(`run ${run} (ending ${answers.ending.page}): ${(err as Error).message}`);
  }
}

check(`${randomRuns} randomised journeys produced a clean analysis`, () => {
  assert(randomRuns > 200, `only ${randomRuns} runs reached an ending`);
  assert(
    randomFailures.length === 0,
    `${randomFailures.length} failures:\n      ${randomFailures.slice(0, 5).join("\n      ")}`
  );
});

check("randomised walks reached every ending page", () => {
  const expected = [9, 13, 15, 18, 22];
  const missing = expected.filter((p) => !endingsSeen.has(p));
  assert(missing.length === 0, `endings never reached: ${missing.join(", ")}`);
});

/* ── 7. Different participants get different reports ─────────────────────── */

console.log("\n=== 5. Personalisation ===");

check("different decision paths produce materially different reports", () => {
  const signatures = built.map(({ name, analysis }) => ({
    name,
    sig: JSON.stringify([
      analysis.profile.headline,
      analysis.profile.interpretation,
      analysis.themes.map((t) => t.status),
      analysis.priorities.map((p) => p.title),
      analysis.strengths.map((s) => s.title),
      analysis.reflections.map((r) => r.title),
    ]),
  }));
  const seen = new Map<string, string>();
  signatures.forEach(({ name, sig }) => {
    const dup = seen.get(sig);
    assert(!dup, `identical report content for "${name}" and "${dup}"`);
    seen.set(sig, name);
  });
});

check("headlines vary across the representative paths", () => {
  const heads = new Set(built.map((b) => b.analysis.profile.headline));
  assert(heads.size >= 3, `only ${heads.size} distinct headlines across ${built.length} paths`);
});

check("theme statuses vary across the representative paths", () => {
  const rows = built.map((b) => b.analysis.themes.map((t) => t.status).join("|"));
  assert(new Set(rows).size === rows.length, "two paths produced identical theme statuses");
});

/* ── 8. Sample output for manual inspection ──────────────────────────────── */

if (process.argv.includes("--print")) {
  built.forEach(({ name, analysis }) => {
    console.log(`\n\n${"=".repeat(78)}\n${name}\n${"=".repeat(78)}`);
    console.log(`HEADLINE: ${analysis.profile.headline}`);
    console.log(`SUBLINE:  ${analysis.profile.subline}\n`);
    analysis.profile.interpretation.forEach((p) => console.log(`  ${p}\n`));
    console.log("TENDENCIES:");
    analysis.profile.tendencies.forEach((t) => console.log(`  • ${t.label} — ${t.detail}`));
    console.log("\nTHEMES:");
    analysis.themes.forEach((t) => console.log(`  [${t.status}] ${t.title}\n      ${t.summary}`));
    console.log("\nSTRENGTHS:");
    analysis.strengths.forEach((s) => console.log(`  • ${s.title}\n      ${s.body}`));
    console.log("\nREFLECTION AREAS:");
    analysis.reflections.forEach((s) => console.log(`  • ${s.title}\n      ${s.body}`));
    console.log("\nPRIORITIES:");
    analysis.priorities.forEach((p) => console.log(`  • ${p.title}\n      ${p.rationale}`));
    console.log("\nPEOPLE MANAGEMENT:");
    analysis.people.forEach((p) => console.log(`  • ${p.title} [${p.evidenced ? "evidenced" : "not evidenced"}]\n      ${p.body}`));
    console.log("\nCOVERAGE:");
    analysis.coverage.notes.forEach((n) => console.log(`  ! ${n}`));
  });
}

console.log(
  `\n${failures === 0 ? "✓ All analysis checks passed." : `✗ ${failures} check(s) failed.`}\n`
);
process.exit(failures === 0 ? 0 : 1);

