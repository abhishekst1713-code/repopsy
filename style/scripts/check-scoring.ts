// scripts/check-scoring.ts — Leadership Style Scoring Check Script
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
const { computeStyleResult } = require("../lib/style/scoring");

interface TestCase {
  name: string;
  digits: string;
  expectedScenarios?: number[]; // [scen1 ... scen8]
  expectedStyles: { S1: number; S2: number; S3: number; S4: number };
  expectedTop: string[];
}

const testCases: TestCase[] = [
  {
    name: "all_4",
    digits: "444444444444444444444444",
    expectedScenarios: [12, 12, 12, 12, 12, 12, 12, 12],
    expectedStyles: { S1: 24, S2: 24, S3: 24, S4: 24 },
    expectedTop: ["S1", "S2", "S3", "S4"],
  },
  {
    name: "all_7",
    digits: "777777777777777777777777",
    expectedScenarios: [21, 21, 21, 21, 21, 21, 21, 21],
    expectedStyles: { S1: 42, S2: 42, S3: 42, S4: 42 },
    expectedTop: ["S1", "S2", "S3", "S4"],
  },
  {
    name: "all_1",
    digits: "111111111111111111111111",
    expectedScenarios: [3, 3, 3, 3, 3, 3, 3, 3],
    expectedStyles: { S1: 6, S2: 6, S3: 6, S4: 6 },
    expectedTop: ["S1", "S2", "S3", "S4"],
  },
  {
    name: "ramp",
    digits: "111222333444555666777123",
    expectedScenarios: [3, 6, 9, 12, 15, 18, 21, 6],
    expectedStyles: { S1: 9, S2: 21, S3: 33, S4: 27 },
    expectedTop: ["S3"],
  },
  {
    name: "random_seed8",
    digits: "234226112275246144444527",
    expectedScenarios: [9, 10, 4, 14, 12, 9, 12, 14],
    expectedStyles: { S1: 19, S2: 18, S3: 21, S4: 26 },
    expectedTop: ["S4"],
  },
  {
    name: "tie_s2_s4",
    digits: "111111777777444444777777",
    expectedScenarios: [3, 3, 21, 21, 12, 12, 21, 21],
    expectedStyles: { S1: 6, S2: 42, S3: 24, S4: 42 },
    expectedTop: ["S2", "S4"],
  },
];

let passedCount = 0;
let failedCount = 0;

console.log("==================================================");
console.log(" Running Leadership Style Scoring Checks");
console.log("==================================================\n");

for (const tc of testCases) {
  const result = computeStyleResult(tc.digits);

  let passed = true;
  const failureReasons: string[] = [];

  // Check scenarios if specified
  if (tc.expectedScenarios) {
    for (let s = 1; s <= 8; s++) {
      const exp = tc.expectedScenarios[s - 1];
      const act = result.scenarioTotals[s];
      if (act !== exp) {
        passed = false;
        failureReasons.push(`Scenario ${s} total: expected ${exp}, got ${act}`);
      }
    }
  }

  // Check styles
  for (const styleKey of ["S1", "S2", "S3", "S4"] as const) {
    const exp = tc.expectedStyles[styleKey];
    const act = result.styles[styleKey];
    if (act !== exp) {
      passed = false;
      failureReasons.push(`${styleKey} score: expected ${exp}, got ${act}`);
    }
  }

  // Check top
  if (JSON.stringify(result.top) !== JSON.stringify(tc.expectedTop)) {
    passed = false;
    failureReasons.push(
      `top mismatch: expected ${JSON.stringify(tc.expectedTop)}, got ${JSON.stringify(result.top)}`
    );
  }

  if (passed) {
    console.log(`✓ [PASS] ${tc.name}`);
    console.log(
      `    Styles: S1=${result.styles.S1}, S2=${result.styles.S2}, S3=${result.styles.S3}, S4=${result.styles.S4}`
    );
    console.log(`    Top: ${result.top.join(", ")}`);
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
