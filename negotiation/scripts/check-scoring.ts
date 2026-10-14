// scripts/check-scoring.ts — Negotiation Style Scoring Check Script
// Run with: npx tsx scripts/check-scoring.ts

// Mock server-only before importing scoring module
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Module = require("module");
const originalRequire = Module.prototype.require;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
Module.prototype.require = function (id: string, ...args: any[]) {
  if (id === "server-only") {
    return {};
  }
  return originalRequire.apply(this, [id, ...args]);
};

try {
  const resolved = require.resolve("server-only");
  require.cache[resolved] = {
    id: resolved,
    filename: resolved,
    loaded: true,
    exports: {},
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } as any;
} catch {}

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { scoreNegotiationResponses } = require("../lib/negotiation/scoring");

interface TestCase {
  name: string;
  letters: string;
  expectedScores: { B: number; C: number; A: number; N: number };
  expectedPrimary: string;
  expectedSecondary: string;
  expectedTitle: string;
  expectedScoreText: string;
}

const testCases: TestCase[] = [
  {
    name: "all_A",
    letters: "AAAAAAAAAAAA",
    expectedScores: { C: 4, B: 3, N: 3, A: 2 },
    expectedPrimary: "C",
    expectedSecondary: "B",
    expectedTitle: "Dominant style: Comforting (C)",
    expectedScoreText: "4 of 12",
  },
  {
    name: "all_B",
    letters: "BBBBBBBBBBBB",
    expectedScores: { C: 5, B: 4, N: 2, A: 1 },
    expectedPrimary: "C",
    expectedSecondary: "B",
    expectedTitle: "Dominant style: Comforting (C)",
    expectedScoreText: "5 of 12",
  },
  {
    name: "all_C",
    letters: "CCCCCCCCCCCC",
    expectedScores: { A: 5, N: 4, C: 2, B: 1 },
    expectedPrimary: "A",
    expectedSecondary: "N",
    expectedTitle: "Dominant style: Assertive (A)",
    expectedScoreText: "5 of 12",
  },
  {
    name: "all_D",
    letters: "DDDDDDDDDDDD",
    expectedScores: { B: 4, A: 4, N: 3, C: 1 },
    expectedPrimary: "B",
    expectedSecondary: "A",
    expectedTitle: "Blended style: Balanced (B), Assertive (A)",
    expectedScoreText: "4 of 12 each",
  },
  {
    name: "ABCD_cycle",
    letters: "ABCDABCDABCD",
    expectedScores: { A: 5, C: 3, N: 3, B: 1 },
    expectedPrimary: "A",
    expectedSecondary: "C",
    expectedTitle: "Dominant style: Assertive (A)",
    expectedScoreText: "5 of 12",
  },
  {
    name: "random_seed5",
    letters: "DCDBCCABAADC",
    expectedScores: { C: 5, N: 3, B: 2, A: 2 },
    expectedPrimary: "C",
    expectedSecondary: "N",
    expectedTitle: "Dominant style: Comforting (C)",
    expectedScoreText: "5 of 12",
  },
];

const EXPECTED_ALL_C_SUMMARY =
  "You are primarily: A — Assertive negotiator with a strong N — Collaborative tendency. Meaning — you push for a result confidently and take the lead in discussions, but also show a collaborative side in some situations. You are not too accommodating (Comforting) and least likely to be compromising (Balanced) unless needed.";

function lettersToAnswers(letters: string): Record<string, string> {
  const answers: Record<string, string> = {};
  for (let i = 0; i < letters.length; i++) {
    answers[String(i + 1)] = letters[i];
  }
  return answers;
}

function normalizeWhitespace(str: string): string {
  return str.replace(/\s+/g, " ").trim();
}

let passedCount = 0;
let failedCount = 0;

console.log("==================================================");
console.log(" Running Negotiation Style Scoring Checks");
console.log("==================================================\n");

for (const tc of testCases) {
  const answers = lettersToAnswers(tc.letters);
  const result = scoreNegotiationResponses(answers);

  let passed = true;
  const failureReasons: string[] = [];

  // Check scores
  for (const [style, expectedVal] of Object.entries(tc.expectedScores)) {
    if (result.scores[style] !== expectedVal) {
      passed = false;
      failureReasons.push(
        `Score for ${style}: expected ${expectedVal}, got ${result.scores[style]}`
      );
    }
  }

  // Check primary
  if (result.primaryCode !== tc.expectedPrimary) {
    passed = false;
    failureReasons.push(
      `Primary: expected ${tc.expectedPrimary}, got ${result.primaryCode}`
    );
  }

  // Check secondary
  if (result.secondaryCode !== tc.expectedSecondary) {
    passed = false;
    failureReasons.push(
      `Secondary: expected ${tc.expectedSecondary}, got ${result.secondaryCode}`
    );
  }

  // Check title
  if (result.label.title !== tc.expectedTitle) {
    passed = false;
    failureReasons.push(
      `Title: expected "${tc.expectedTitle}", got "${result.label.title}"`
    );
  }

  // Check scoreText
  if (result.label.scoreText !== tc.expectedScoreText) {
    passed = false;
    failureReasons.push(
      `ScoreText: expected "${tc.expectedScoreText}", got "${result.label.scoreText}"`
    );
  }

  if (passed) {
    console.log(`✓ [PASS] ${tc.name} (${tc.letters})`);
    console.log(`    Scores: B=${result.scores.B}, C=${result.scores.C}, A=${result.scores.A}, N=${result.scores.N}`);
    console.log(`    Primary: ${result.primaryCode}, Secondary: ${result.secondaryCode}`);
    console.log(`    Label: "${result.label.title}" ${result.label.scoreText}`);
    passedCount++;
  } else {
    console.error(`✗ [FAIL] ${tc.name} (${tc.letters})`);
    for (const reason of failureReasons) {
      console.error(`    - ${reason}`);
    }
    failedCount++;
  }
}

// Check summary for all_C
console.log("\n--- Checking all_C Summary text ---");
const allCAnswers = lettersToAnswers("CCCCCCCCCCCC");
const allCResult = scoreNegotiationResponses(allCAnswers);
const actualSummary = normalizeWhitespace(allCResult.summary.fullText);
const expectedSummary = normalizeWhitespace(EXPECTED_ALL_C_SUMMARY);

if (actualSummary === expectedSummary) {
  console.log("✓ [PASS] all_C summary matches exactly!");
  console.log(`    "${actualSummary}"`);
  passedCount++;
} else {
  console.error("✗ [FAIL] all_C summary mismatch!");
  console.error(`  Expected: "${expectedSummary}"`);
  console.error(`  Got:      "${actualSummary}"`);
  failedCount++;
}

console.log("\n==================================================");
console.log(`Summary: ${passedCount} passed, ${failedCount} failed`);
console.log("==================================================");

if (failedCount > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
