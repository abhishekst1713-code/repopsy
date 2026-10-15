// scripts/check-scoring.ts — Conflict Resolution Scoring Check Script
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
const { scoreConflictResponses } = require("../lib/conflict/scoring");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { CONFLICT_ORDER } = require("../lib/conflict/scoreKey");

interface TestCase {
  name: string;
  digits: string;
  expectedTotals: [number, number, number, number, number]; // in CONFLICT_ORDER
  expectedRows?: number[][];
  expectedPrimaryText: string;
}

const testCases: TestCase[] = [
  {
    name: "all_3",
    digits: "333333333333333",
    expectedTotals: [9, 9, 9, 9, 9],
    expectedPrimaryText:
      "Balanced Conflict-Handling Style: Competing & Collaborating & Avoiding & Accommodating & Compromising",
  },
  {
    name: "all_5",
    digits: "555555555555555",
    expectedTotals: [15, 15, 15, 15, 15],
    expectedPrimaryText:
      "Balanced Conflict-Handling Style: Competing & Collaborating & Avoiding & Accommodating & Compromising",
  },
  {
    name: "cycle",
    digits: "123451234512345",
    expectedTotals: [8, 10, 11, 8, 8],
    expectedRows: [
      [1, 4, 1, 3, 2],
      [5, 4, 5, 1, 3],
      [2, 2, 5, 4, 3],
    ],
    expectedPrimaryText: "Primary Conflict-Handling Intention: Avoiding",
  },
  {
    name: "random_seed4",
    digits: "152452523242141",
    expectedTotals: [11, 9, 5, 10, 8],
    expectedRows: [
      [1, 4, 2, 2, 5],
      [5, 3, 2, 4, 2],
      [5, 2, 1, 4, 1],
    ],
    expectedPrimaryText: "Primary Conflict-Handling Intention: Competing",
  },
  {
    name: "random_seed17",
    digits: "512315443135332",
    expectedTotals: [10, 11, 8, 8, 8],
    expectedRows: [
      [5, 3, 5, 2, 1],
      [1, 3, 1, 3, 4],
      [4, 5, 2, 3, 3],
    ],
    expectedPrimaryText: "Primary Conflict-Handling Intention: Collaborating",
  },
  {
    name: "three_way_tie",
    digits: "111511151151111",
    expectedTotals: [3, 7, 3, 7, 7],
    expectedPrimaryText:
      "Balanced Conflict-Handling Style: Collaborating & Accommodating & Compromising",
  },
];

function digitsToAnswers(digits: string): Record<string, number> {
  const answers: Record<string, number> = {};
  for (let i = 0; i < digits.length; i++) {
    answers[String(i + 1)] = parseInt(digits[i], 10);
  }
  return answers;
}

let passedCount = 0;
let failedCount = 0;

console.log("==================================================");
console.log(" Running Conflict Resolution Scoring Checks");
console.log("==================================================\n");

for (const tc of testCases) {
  const answers = digitsToAnswers(tc.digits);
  const result = scoreConflictResponses(answers);

  let passed = true;
  const failureReasons: string[] = [];

  // Check totals in CONFLICT_ORDER
  CONFLICT_ORDER.forEach((cat: string, index: number) => {
    const expectedVal = tc.expectedTotals[index];
    const actualVal = result.totals[cat];
    if (actualVal !== expectedVal) {
      passed = false;
      failureReasons.push(
        `Total for ${cat}: expected ${expectedVal}, got ${actualVal}`
      );
    }
  });

  // Check rows if provided
  if (tc.expectedRows) {
    if (JSON.stringify(result.rows) !== JSON.stringify(tc.expectedRows)) {
      passed = false;
      failureReasons.push(
        `Rows mismatch:\n  expected: ${JSON.stringify(tc.expectedRows)}\n  got:      ${JSON.stringify(result.rows)}`
      );
    }
  }

  // Check primaryText
  if (result.primaryText !== tc.expectedPrimaryText) {
    passed = false;
    failureReasons.push(
      `primaryText mismatch:\n  expected: "${tc.expectedPrimaryText}"\n  got:      "${result.primaryText}"`
    );
  }

  if (passed) {
    console.log(`✓ [PASS] ${tc.name}`);
    console.log(
      `    Totals: Competing=${result.totals.Competing}, Collaborating=${result.totals.Collaborating}, Avoiding=${result.totals.Avoiding}, Accommodating=${result.totals.Accommodating}, Compromising=${result.totals.Compromising}`
    );
    console.log(`    PrimaryText: ${result.primaryText}`);
    if (result.rows) {
      console.log(`    Rows: ${JSON.stringify(result.rows)}`);
    }
    passedCount++;
  } else {
    console.error(`✗ [FAIL] ${tc.name}`);
    for (const reason of failureReasons) {
      console.error(`    - ${reason}`);
    }
    failedCount++;
  }
}

console.log("\n==================================================");
console.log(`Summary: ${passedCount} passed, ${failedCount} failed`);
console.log("==================================================");

if (failedCount > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
