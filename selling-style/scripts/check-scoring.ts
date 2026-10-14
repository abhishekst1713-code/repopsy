// Selling Style Scoring Check Script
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

const { scoreSellingResponses } = require("../lib/selling/scoring");
type SellingAnswerLetter = "A" | "B" | "C" | "D";

interface TestCase {
  name: string;
  input: string; // 12 characters of A, B, C, D
  expectedScores: { AM: number; AD: number; ADV: number; SA: number };
  expectedTop: string;
  expectedSorted?: string[];
}

const testCases: TestCase[] = [
  {
    name: "all_A",
    input: "AAAAAAAAAAAA",
    expectedScores: { AM: 5, AD: 4, ADV: 2, SA: 1 },
    expectedTop: "AM",
  },
  {
    name: "all_B",
    input: "BBBBBBBBBBBB",
    expectedScores: { SA: 5, ADV: 4, AM: 2, AD: 1 },
    expectedTop: "SA",
  },
  {
    name: "all_C",
    input: "CCCCCCCCCCCC",
    expectedScores: { AD: 6, SA: 3, ADV: 2, AM: 1 },
    expectedTop: "AD",
  },
  {
    name: "all_D",
    input: "DDDDDDDDDDDD",
    expectedScores: { AM: 4, ADV: 4, SA: 3, AD: 1 },
    expectedTop: "AM",
  },
  {
    name: "ABCD_cycle",
    input: "ABCDABCDABCD",
    expectedScores: { AD: 4, ADV: 3, SA: 3, AM: 2 },
    expectedTop: "AD",
    expectedSorted: ["AD", "ADV", "SA", "AM"],
  },
  {
    name: "random_seed7",
    input: "DABCDDDDABCD",
    expectedScores: { ADV: 5, AM: 4, AD: 3, SA: 0 },
    expectedTop: "ADV",
  },
];

console.log("Running My Selling Style scoring test suite...\n");

let passed = 0;
let failed = 0;

for (const tc of testCases) {
  const answers = tc.input.split("") as SellingAnswerLetter[];
  const result = scoreSellingResponses(answers);

  let match = true;
  const errors: string[] = [];

  for (const [key, expectedVal] of Object.entries(tc.expectedScores)) {
    const actualVal = result.scores[key as keyof typeof result.scores];
    if (actualVal !== expectedVal) {
      match = false;
      errors.push(`Score for ${key}: expected ${expectedVal}, got ${actualVal}`);
    }
  }

  if (result.topKey !== tc.expectedTop) {
    match = false;
    errors.push(`Top style: expected ${tc.expectedTop}, got ${result.topKey}`);
  }

  if (result.dominant_styles[0] !== tc.expectedTop) {
    match = false;
    errors.push(`Dominant styles: expected [${tc.expectedTop}], got [${result.dominant_styles.join(", ")}]`);
  }

  if (tc.expectedSorted) {
    const actualSorted = result.sorted.join(",");
    const expectedSortedStr = tc.expectedSorted.join(",");
    if (actualSorted !== expectedSortedStr) {
      match = false;
      errors.push(`Sorted order: expected [${expectedSortedStr}], got [${actualSorted}]`);
    }
  }

  if (match) {
    passed++;
    console.log(`✓ PASS: ${tc.name}`);
    console.log(`  Input: ${tc.input}`);
    console.log(
      `  Scores: AM=${result.scores.AM}, AD=${result.scores.AD}, ADV=${result.scores.ADV}, SA=${result.scores.SA} | Top: ${result.topKey}`
    );
    console.log(`  Sorted: ${result.sorted.join(", ")}\n`);
  } else {
    failed++;
    console.error(`✗ FAIL: ${tc.name}`);
    console.error(`  Input: ${tc.input}`);
    errors.forEach((e) => console.error(`  - ${e}`));
    console.log();
  }
}

console.log(`Summary: ${passed} passed, ${failed} failed out of ${testCases.length} tests.`);

if (failed > 0) {
  process.exit(1);
} else {
  console.log("\nAll scoring tests passed successfully!");
}
