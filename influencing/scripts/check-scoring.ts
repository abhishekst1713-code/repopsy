// Influencing Tactics Scoring Check Script
// Run with: npx tsx scripts/check-scoring.ts

// Mock server-only before importing scoring module
const Module = require("module");
const originalRequire = Module.prototype.require;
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
  } as any;
} catch {}

const { scoreInfluencingResponses } = require("../lib/influencing/scoring");
const { TACTIC_ORDER } = require("../lib/influencing/groups");

interface TestCase {
  name: string;
  inputI: string;
  inputII: string;
  expectedTotalsI: number[];
  expectedTotalsII: number[];
  expectedHighestI: { tactic: string; score: number };
  expectedHighestII: { tactic: string; score: number };
  expectedLowestI: { tactic: string; score: number };
  expectedLowestII: { tactic: string; score: number };
  expectedFlexI: number;
  expectedFlexII: number;
}

const testCases: TestCase[] = [
  {
    name: "all5_all5",
    inputI: "555555555555555555555555555555555",
    inputII: "555555555555555555555555555555555",
    expectedTotalsI: [30, 25, 20, 35, 25, 20, 10],
    expectedTotalsII: [30, 25, 20, 35, 25, 20, 10],
    expectedHighestI: { tactic: "Assertiveness", score: 35 },
    expectedHighestII: { tactic: "Assertiveness", score: 35 },
    expectedLowestI: { tactic: "Coalition", score: 10 },
    expectedLowestII: { tactic: "Coalition", score: 10 },
    expectedFlexI: 21,
    expectedFlexII: 21,
  },
  {
    name: "all1_all3",
    inputI: "111111111111111111111111111111111",
    inputII: "333333333333333333333333333333333",
    expectedTotalsI: [6, 5, 4, 7, 5, 4, 2],
    expectedTotalsII: [18, 15, 12, 21, 15, 12, 6],
    expectedHighestI: { tactic: "Assertiveness", score: 7 },
    expectedHighestII: { tactic: "Assertiveness", score: 21 },
    expectedLowestI: { tactic: "Coalition", score: 2 },
    expectedLowestII: { tactic: "Coalition", score: 6 },
    expectedFlexI: 21,
    expectedFlexII: 21,
  },
  {
    name: "cycle",
    inputI: "123451234512345123451234512345123",
    inputII: "543215432154321543215432154321543",
    expectedTotalsI: [13, 21, 10, 19, 19, 9, 5],
    expectedTotalsII: [23, 9, 14, 23, 11, 15, 7],
    expectedHighestI: { tactic: "Bargaining", score: 21 },
    expectedHighestII: { tactic: "Friendliness", score: 23 },
    expectedLowestI: { tactic: "Coalition", score: 5 },
    expectedLowestII: { tactic: "Coalition", score: 7 },
    expectedFlexI: 27,
    expectedFlexII: 26,
  },
  {
    name: "random_seed11",
    inputI: "214233154444321114415451332241152",
    inputII: "533131511235432211522342143153354",
    expectedTotalsI: [14, 14, 14, 21, 12, 14, 3],
    expectedTotalsII: [16, 16, 11, 15, 17, 11, 7],
    expectedHighestI: { tactic: "Assertiveness", score: 21 },
    expectedHighestII: { tactic: "Sanctions", score: 17 },
    expectedLowestI: { tactic: "Coalition", score: 3 },
    expectedLowestII: { tactic: "Coalition", score: 7 },
    expectedFlexI: 23,
    expectedFlexII: 20,
  },
  {
    name: "random_seed23",
    inputI: "221351441521422542542424532441453",
    inputII: "233232333451123412252522115235554",
    expectedTotalsI: [17, 18, 9, 22, 19, 11, 6],
    expectedTotalsII: [20, 19, 12, 19, 11, 11, 4],
    expectedHighestI: { tactic: "Assertiveness", score: 22 },
    expectedHighestII: { tactic: "Friendliness", score: 20 },
    expectedLowestI: { tactic: "Coalition", score: 6 },
    expectedLowestII: { tactic: "Coalition", score: 4 },
    expectedFlexI: 25,
    expectedFlexII: 27,
  },
];

console.log("Running Influencing Tactics scoring test suite...\n");

let passed = 0;
let failed = 0;

for (const tc of testCases) {
  const answersI = tc.inputI.split("").map(Number);
  const answersII = tc.inputII.split("").map(Number);

  const result = scoreInfluencingResponses({ I: answersI, II: answersII });

  let match = true;
  const errors: string[] = [];

  // Check totals I
  const actualTotalsI = TACTIC_ORDER.map((g: string) => result.totalsI[g]);
  for (let i = 0; i < TACTIC_ORDER.length; i++) {
    if (actualTotalsI[i] !== tc.expectedTotalsI[i]) {
      match = false;
      errors.push(`Totals I for ${TACTIC_ORDER[i]}: expected ${tc.expectedTotalsI[i]}, got ${actualTotalsI[i]}`);
    }
  }

  // Check totals II
  const actualTotalsII = TACTIC_ORDER.map((g: string) => result.totalsII[g]);
  for (let i = 0; i < TACTIC_ORDER.length; i++) {
    if (actualTotalsII[i] !== tc.expectedTotalsII[i]) {
      match = false;
      errors.push(`Totals II for ${TACTIC_ORDER[i]}: expected ${tc.expectedTotalsII[i]}, got ${actualTotalsII[i]}`);
    }
  }

  // Check Highest I
  if (result.highestI.name !== tc.expectedHighestI.tactic || result.highestI.score !== tc.expectedHighestI.score) {
    match = false;
    errors.push(
      `Highest I: expected ${tc.expectedHighestI.tactic} (${tc.expectedHighestI.score}), got ${result.highestI.name} (${result.highestI.score})`
    );
  }

  // Check Highest II
  if (result.highestII.name !== tc.expectedHighestII.tactic || result.highestII.score !== tc.expectedHighestII.score) {
    match = false;
    errors.push(
      `Highest II: expected ${tc.expectedHighestII.tactic} (${tc.expectedHighestII.score}), got ${result.highestII.name} (${result.highestII.score})`
    );
  }

  // Check Lowest I
  if (result.lowestI.name !== tc.expectedLowestI.tactic || result.lowestI.score !== tc.expectedLowestI.score) {
    match = false;
    errors.push(
      `Lowest I: expected ${tc.expectedLowestI.tactic} (${tc.expectedLowestI.score}), got ${result.lowestI.name} (${result.lowestI.score})`
    );
  }

  // Check Lowest II
  if (result.lowestII.name !== tc.expectedLowestII.tactic || result.lowestII.score !== tc.expectedLowestII.score) {
    match = false;
    errors.push(
      `Lowest II: expected ${tc.expectedLowestII.tactic} (${tc.expectedLowestII.score}), got ${result.lowestII.name} (${result.lowestII.score})`
    );
  }

  // Check Flex I
  if (result.flexI !== tc.expectedFlexI) {
    match = false;
    errors.push(`Flex I: expected ${tc.expectedFlexI}, got ${result.flexI}`);
  }

  // Check Flex II
  if (result.flexII !== tc.expectedFlexII) {
    match = false;
    errors.push(`Flex II: expected ${tc.expectedFlexII}, got ${result.flexII}`);
  }

  if (match) {
    console.log(`✓ PASS: ${tc.name}`);
    passed++;
  } else {
    console.error(`✗ FAIL: ${tc.name}`);
    for (const err of errors) {
      console.error(`    ${err}`);
    }
    failed++;
  }
}

console.log(`\nResults: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
