import assert from "node:assert";
import { DECISION_PAGES, DECISION_TOTAL_PAGES } from "../lib/decision/pages";
import {
  createInitialAnswers,
  executeMove,
  validateLearningAnswers,
  type DecisionAnswers,
} from "../lib/decision/engine";

console.log("=== Testing Decision Engine Walks & Validation ===\n");

// 1. Check all gotos point to existing pages 1–23
console.log("Checking all gotos in DECISION_PAGES (pages 1–23)...");
for (const [pageKey, page] of Object.entries(DECISION_PAGES)) {
  const pageNum = Number(pageKey);
  assert(
    pageNum >= 1 && pageNum <= DECISION_TOTAL_PAGES,
    `Page number ${pageNum} out of range 1-${DECISION_TOTAL_PAGES}`
  );

  if ("goto" in page && typeof page.goto === "number") {
    assert(
      DECISION_PAGES[page.goto] !== undefined,
      `Page ${pageNum} goto ${page.goto} does not exist`
    );
  }

  if ("choices" in page && Array.isArray(page.choices)) {
    for (const ch of page.choices) {
      assert(
        DECISION_PAGES[ch.goto] !== undefined,
        `Page ${pageNum} choice "${ch.letter}" goto ${ch.goto} does not exist`
      );
    }
  }

  if (page.type === "terminal_good") {
    assert(
      DECISION_PAGES[page.back_to] !== undefined,
      `Page ${pageNum} back_to ${page.back_to} does not exist`
    );
  }

  if (page.type === "yn") {
    if (page.yes.cta.goto) {
      assert(
        DECISION_PAGES[page.yes.cta.goto] !== undefined,
        `Page ${pageNum} yes cta goto ${page.yes.cta.goto} does not exist`
      );
    }
    if (page.no.cta.goto) {
      assert(
        DECISION_PAGES[page.no.cta.goto] !== undefined,
        `Page ${pageNum} no cta goto ${page.no.cta.goto} does not exist`
      );
    }
  }
}
console.log("✓ All gotos in DECISION_PAGES point to existing pages 1–23.\n");

// Helper to do a step
function step(
  answers: DecisionAnswers,
  move: Parameters<typeof executeMove>[1]
): DecisionAnswers {
  const res = executeMove(answers, move);
  if (!res.valid) {
    throw new Error(`Move failed: ${res.error}`);
  }
  return res.answers;
}

// Walk 1: good_13
// 1 → 3(c) → 7(c) → 14(c) → 13, fill 3 action points, finish → ending {13, null}
console.log("Testing walk: good_13...");
let w1 = createInitialAnswers();
assert.strictEqual(w1.current, 1);
w1 = step(w1, { kind: "goto", page: 1 });
assert.strictEqual(w1.current, 3);
w1 = step(w1, { kind: "choice", page: 3, letter: "c", reason: "x" });
assert.strictEqual(w1.current, 7);
w1 = step(w1, { kind: "choice", page: 7, letter: "c", reason: "x" });
assert.strictEqual(w1.current, 14);
w1 = step(w1, { kind: "choice", page: 14, letter: "c", reason: "x" });
assert.strictEqual(w1.current, 13);
w1 = step(w1, {
  kind: "finish",
  page: 13,
  actionPoints: ["Action 1", "Action 2", "Action 3"],
});
assert.deepStrictEqual(w1.ending, { page: 13, answer: null });
console.log("✓ good_13 passed.\n");

// Walk 2: resign_15
// 1 → 3(a) → 4(b) → 11(c) → 15, answer NO → ending {15, "no"}
console.log("Testing walk: resign_15...");
let w2 = createInitialAnswers();
w2 = step(w2, { kind: "goto", page: 1 });
w2 = step(w2, { kind: "choice", page: 3, letter: "a", reason: "x" });
w2 = step(w2, { kind: "choice", page: 4, letter: "b", reason: "x" });
w2 = step(w2, { kind: "choice", page: 11, letter: "c", reason: "x" });
assert.strictEqual(w2.current, 15);
w2 = step(w2, { kind: "yn", page: 15, answer: "no" });
assert.deepStrictEqual(w2.ending, { page: 15, answer: "no" });
console.log("✓ resign_15 passed.\n");

// Walk 3: resign_back
// 1 → 3(a) → 4(b) → 11(c) → 15, answer YES → current = 11 (back), not finished
console.log("Testing walk: resign_back...");
let w3 = createInitialAnswers();
w3 = step(w3, { kind: "goto", page: 1 });
w3 = step(w3, { kind: "choice", page: 3, letter: "a", reason: "x" });
w3 = step(w3, { kind: "choice", page: 4, letter: "b", reason: "x" });
w3 = step(w3, { kind: "choice", page: 11, letter: "c", reason: "x" });
assert.strictEqual(w3.current, 15);
w3 = step(w3, { kind: "yn", page: 15, answer: "yes" });
assert.strictEqual(w3.current, 11);
assert.strictEqual(w3.ending, null);
console.log("✓ resign_back passed.\n");

// Walk 4: serious_18
// 1 → 3(a) → 4(a) → 6(a) → 17(a) → 18, answer YES → ending {18, "yes"}; answer NO instead → current = 3
console.log("Testing walk: serious_18...");
let w4 = createInitialAnswers();
w4 = step(w4, { kind: "goto", page: 1 });
w4 = step(w4, { kind: "choice", page: 3, letter: "a", reason: "x" });
w4 = step(w4, { kind: "choice", page: 4, letter: "a", reason: "x" });
w4 = step(w4, { kind: "choice", page: 6, letter: "a", reason: "x" });
w4 = step(w4, { kind: "choice", page: 17, letter: "a", reason: "x" });
assert.strictEqual(w4.current, 18);

// Test branch answer YES
let w4Yes = step(w4, { kind: "yn", page: 18, answer: "yes" });
assert.deepStrictEqual(w4Yes.ending, { page: 18, answer: "yes" });

// Test branch answer NO instead → current = 3
let w4No = step(w4, { kind: "yn", page: 18, answer: "no" });
assert.strictEqual(w4No.current, 3);
assert.strictEqual(w4No.ending, null);
console.log("✓ serious_18 passed.\n");

// Walk 5: morale_9
// 1 → 3(b) → 5(a) → 6(e) → 8(a) → 9, answer YES → ending {9, "yes"}; answer NO instead → current = 2, then 2 → 3
console.log("Testing walk: morale_9...");
let w5 = createInitialAnswers();
w5 = step(w5, { kind: "goto", page: 1 });
w5 = step(w5, { kind: "choice", page: 3, letter: "b", reason: "x" });
w5 = step(w5, { kind: "choice", page: 5, letter: "a", reason: "x" });
w5 = step(w5, { kind: "choice", page: 6, letter: "e", reason: "x" });
w5 = step(w5, { kind: "choice", page: 8, letter: "a", reason: "x" });
assert.strictEqual(w5.current, 9);

// Test branch answer YES
let w5Yes = step(w5, { kind: "yn", page: 9, answer: "yes" });
assert.deepStrictEqual(w5Yes.ending, { page: 9, answer: "yes" });

// Test branch answer NO instead → current = 2, then 2 → 3
let w5No = step(w5, { kind: "yn", page: 9, answer: "no" });
assert.strictEqual(w5No.current, 2);
w5No = step(w5No, { kind: "goto", page: 2 });
assert.strictEqual(w5No.current, 3);
console.log("✓ morale_9 passed.\n");

// Walk 6: transfer_22
// 1 → 3(c) → 7(c) → 14(a) → 21(b) → 22, answer YES → ending {22, "yes"}; NO instead → current = 21
console.log("Testing walk: transfer_22...");
let w6 = createInitialAnswers();
w6 = step(w6, { kind: "goto", page: 1 });
w6 = step(w6, { kind: "choice", page: 3, letter: "c", reason: "x" });
w6 = step(w6, { kind: "choice", page: 7, letter: "c", reason: "x" });
w6 = step(w6, { kind: "choice", page: 14, letter: "a", reason: "x" });
w6 = step(w6, { kind: "choice", page: 21, letter: "b", reason: "x" });
assert.strictEqual(w6.current, 22);

// Test branch answer YES (with page22 text)
let w6Yes = step(w6, {
  kind: "yn",
  page: 22,
  answer: "yes",
  page22Text: "I will discuss it with the Marketing Manager.",
});
assert.deepStrictEqual(w6Yes.ending, { page: 22, answer: "yes" });
assert.strictEqual(
  w6Yes.page22Text,
  "I will discuss it with the Marketing Manager."
);

// Test branch answer NO instead → current = 21
let w6No = step(w6, { kind: "yn", page: 22, answer: "no" });
assert.strictEqual(w6No.current, 21);
assert.strictEqual(w6No.ending, null);
console.log("✓ transfer_22 passed.\n");

// Walk 7: reject cases
// on page 3 choose letter "d" → rejected; on page 4 choose "a" with empty reason → rejected; finishing 13 with an empty action point → rejected
console.log("Testing walk: reject cases...");
let r1 = createInitialAnswers();
r1 = step(r1, { kind: "goto", page: 1 });
assert.strictEqual(r1.current, 3);

// page 3 choice "d" -> rejected
const rRes1 = executeMove(r1, { kind: "choice", page: 3, letter: "d", reason: "x" });
assert.strictEqual(rRes1.valid, false, "Expected choice d on page 3 to be rejected");

// navigate to page 4
r1 = step(r1, { kind: "choice", page: 3, letter: "a", reason: "x" });
assert.strictEqual(r1.current, 4);

// page 4 choice "a" with empty reason -> rejected
const rRes2 = executeMove(r1, { kind: "choice", page: 4, letter: "a", reason: "" });
assert.strictEqual(rRes2.valid, false, "Expected empty reason on page 4 to be rejected");

const rRes2Spaces = executeMove(r1, { kind: "choice", page: 4, letter: "a", reason: "   " });
assert.strictEqual(rRes2Spaces.valid, false, "Expected whitespace-only reason on page 4 to be rejected");

// navigate to page 13 and attempt finish with empty action points
let rPage13 = createInitialAnswers();
rPage13 = step(rPage13, { kind: "goto", page: 1 });
rPage13 = step(rPage13, { kind: "choice", page: 3, letter: "c", reason: "x" });
rPage13 = step(rPage13, { kind: "choice", page: 7, letter: "c", reason: "x" });
rPage13 = step(rPage13, { kind: "choice", page: 14, letter: "c", reason: "x" });
assert.strictEqual(rPage13.current, 13);

const rRes3Empty1 = executeMove(rPage13, {
  kind: "finish",
  page: 13,
  actionPoints: ["", "Action 2", "Action 3"],
});
assert.strictEqual(rRes3Empty1.valid, false, "Expected empty action point 1 to be rejected");

const rRes3Empty2 = executeMove(rPage13, {
  kind: "finish",
  page: 13,
  actionPoints: ["Action 1", "   ", "Action 3"],
});
// learning answers validation
const validLearning = {
  lp: ["Point 1", "Point 2", "Point 3"] as [string, string, string],
  kd: ["Keep 1", "Keep 2", "Keep 3"] as [string, string, string],
  sd: ["Stop 1", "Stop 2", "Stop 3"] as [string, string, string],
};
assert.strictEqual(validateLearningAnswers(validLearning).valid, true);

// whitespace-only item must be rejected after trimming
const invalidLearning = {
  lp: ["Point 1", "   ", "Point 3"] as [string, string, string],
  kd: ["Keep 1", "Keep 2", "Keep 3"] as [string, string, string],
  sd: ["Stop 1", "Stop 2", "Stop 3"] as [string, string, string],
};
assert.strictEqual(validateLearningAnswers(invalidLearning).valid, false);

// test back step goto recording
let backTest = createInitialAnswers();
backTest = step(backTest, { kind: "goto", page: 1 });
backTest = step(backTest, { kind: "choice", page: 3, letter: "a", reason: "x" });
assert.strictEqual(backTest.current, 4);
backTest = step(backTest, { kind: "back", page: 4 });
assert.strictEqual(backTest.current, 3);
const lastStep = backTest.steps[backTest.steps.length - 1];
assert.strictEqual(lastStep.kind, "back");
assert.strictEqual(lastStep.goto, 3);

console.log("✓ All reject cases verified successfully.\n");

console.log("🎉 ALL ENGINE WALKS AND CHECKS PASSED!");
