// Scoring Check Script
// Run with: npx tsx scripts/check-scoring.ts

// Mock server-only before importing scoring
const Module = require("module");
const originalRequire = Module.prototype.require;
Module.prototype.require = function (id: string, ...args: any[]) {
  if (id === "server-only") {
    return {};
  }
  return originalRequire.apply(this, [id, ...args]);
};

// Also mock in require.cache
try {
  const resolved = require.resolve("server-only");
  require.cache[resolved] = {
    id: resolved,
    filename: resolved,
    loaded: true,
    exports: {},
  } as any;
} catch {}

interface TestCase {
  name: string;
  input: string; // 64 chars of '1' and '2'
  expected1s: number;
  expected2s: number;
  expectedMax: number;
  expectedFinals: number[]; // row order: Deserter, Missionary, Autocrat, Compromiser, Bureaucrat, Developer, Ben. Autocrat, Executive
  expectedDominant: string[];
}

const testCases: TestCase[] = [
  {
    name: "all_1",
    input: "1".repeat(64),
    expected1s: 64,
    expected2s: 0,
    expectedMax: 11,
    expectedFinals: [9, 10, 9, 8, 11, 7, 8, 4],
    expectedDominant: ["Bureaucrat"],
  },
  {
    name: "all_2",
    input: "2".repeat(64),
    expected1s: 0,
    expected2s: 64,
    expectedMax: 3,
    expectedFinals: [1, 2, 1, 0, 3, -1, 0, -4],
    expectedDominant: ["Bureaucrat"],
  },
  {
    name: "alternating",
    input: "12".repeat(32),
    expected1s: 32,
    expected2s: 32,
    expectedMax: 7,
    expectedFinals: [5, 6, 5, 4, 7, 3, 4, 0],
    expectedDominant: ["Bureaucrat"],
  },
  {
    name: "random_seed42",
    input: "1211121112111121222121222222221122212111112222212212121221111111",
    expected1s: 33,
    expected2s: 31,
    expectedMax: 8,
    expectedFinals: [7, 8, 3, 2, 7, 2, 3, 3],
    expectedDominant: ["Missionary"],
  },
  {
    name: "rows_alt",
    input:
      "1".repeat(8) +
      "2".repeat(8) +
      "1".repeat(8) +
      "2".repeat(8) +
      "1".repeat(8) +
      "2".repeat(8) +
      "1".repeat(8) +
      "2".repeat(8),
    expected1s: 32,
    expected2s: 32,
    expectedMax: 11,
    expectedFinals: [9, 2, 9, 0, 11, -1, 8, -4],
    expectedDominant: ["Bureaucrat"],
  },
  {
    // Custom TIE case: Deserter (cf +1) with raw 5 = 6, Missionary (cf +2) with raw 4 = 6
    // Others raw 0 => Bureaucrat (cf +3) = 3, Developer (cf -1) = -1, Ben Autocrat (cf 0) = 0, Exec (cf -4) = -4
    // Dominant styles: ["Deserter", "Missionary"] (tie)
    name: "custom_tie_case",
    input:
      "11111222" + // row 0: Deserter raw 5 -> 5+1 = 6
      "11112222" + // row 1: Missionary raw 4 -> 4+2 = 6
      "22222222" + // row 2: Autocrat raw 0 -> 0+1 = 1
      "22222222" + // row 3: Compromiser raw 0 -> 0+0 = 0
      "22222222" + // row 4: Bureaucrat raw 0 -> 0+3 = 3
      "22222222" + // row 5: Developer raw 0 -> 0-1 = -1
      "22222222" + // row 6: Ben. Autocrat raw 0 -> 0+0 = 0
      "22222222",  // row 7: Executive raw 0 -> 0-4 = -4
    expected1s: 9,
    expected2s: 55,
    expectedMax: 6,
    expectedFinals: [6, 6, 1, 0, 3, -1, 0, -4],
    expectedDominant: ["Deserter", "Missionary"],
  },
];

async function runTests() {
  const { scoreManagerResponses } = await import("../lib/manager/scoring");

  console.log("Running Manager scoring verification tests...\n");
  let passedCount = 0;

  for (const tc of testCases) {
    const answersRecord: Record<number, number> = {};
    for (let i = 0; i < tc.input.length; i++) {
      answersRecord[i + 1] = parseInt(tc.input[i], 10);
    }

    const res = scoreManagerResponses(answersRecord);
    const finals = res.styles.map((s) => s.final);

    // Validate 1s and 2s
    if (res.total1s !== tc.expected1s || res.total2s !== tc.expected2s) {
      console.error(
        `FAIL [${tc.name}]: expected 1s=${tc.expected1s}, 2s=${tc.expected2s}, got 1s=${res.total1s}, 2s=${res.total2s}`
      );
      process.exit(1);
    }

    // Validate max score
    if (res.maxScore !== tc.expectedMax) {
      console.error(
        `FAIL [${tc.name}]: expected max=${tc.expectedMax}, got max=${res.maxScore}`
      );
      process.exit(1);
    }

    // Validate finals
    const finalsMatch = finals.every((f, idx) => f === tc.expectedFinals[idx]);
    if (!finalsMatch) {
      console.error(
        `FAIL [${tc.name}]: expected finals [${tc.expectedFinals.join(
          ", "
        )}], got [${finals.join(", ")}]`
      );
      process.exit(1);
    }

    // Validate dominant styles (case-insensitive check)
    const domUpper = res.dominant_styles.map((s) => s.toUpperCase());
    const expectedUpper = tc.expectedDominant.map((s) => s.toUpperCase());
    const domMatch =
      domUpper.length === expectedUpper.length &&
      expectedUpper.every((s) => domUpper.includes(s));

    if (!domMatch) {
      console.error(
        `FAIL [${tc.name}]: expected dominant [${tc.expectedDominant.join(
          ", "
        )}], got [${res.dominant_styles.join(", ")}]`
      );
      process.exit(1);
    }

    console.log(`✓ Passed: ${tc.name} (dominant=[${res.dominant_styles.join(", ")}], max=${res.maxScore})`);
    passedCount++;
  }

  console.log(`\nAll ${passedCount} cases passed successfully!`);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
