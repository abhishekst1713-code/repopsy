// scripts/check-scoring.ts — Personality Scoring Check Script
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
const { scorePersonalityResponses } = require("../lib/personality/scoring");

interface TestCase {
  name: string;
  bits: string;
  expectedTotals: { A: number; B: number; C: number };
  expectedPercentages: { A: number; B: number; C: number };
  expectedTopTrait: string;
  expectedTopPctRounded?: number;
  expectedDiffRounded?: number;
  expectedExplanationSubstrings?: string[];
  notExpectedExplanationSubstrings?: string[];
  expectedSolutionTags: string[];
}

const testCases: TestCase[] = [
  {
    name: "all_agree",
    bits: "1111111111111111111111111111111111111111111111111111111111111111111111111",
    expectedTotals: { A: 30, B: 23, C: 20 },
    expectedPercentages: { A: 100, B: 100, C: 100 },
    expectedTopTrait: "Dominant",
    expectedExplanationSubstrings: ["Situational/Adaptive"],
    expectedSolutionTags: ["Dominant high", "Reserved high", "Social high"],
  },
  {
    name: "all_disagree",
    bits: "0000000000000000000000000000000000000000000000000000000000000000000000000",
    expectedTotals: { A: 0, B: 0, C: 0 },
    expectedPercentages: { A: 0, B: 0, C: 0 },
    expectedTopTrait: "Dominant",
    expectedTopPctRounded: 0,
    expectedExplanationSubstrings: ["Situational/Adaptive"],
    expectedSolutionTags: ["Dominant low", "Reserved low", "Social low"],
  },
  {
    name: "alternating",
    bits: "1010101010101010101010101010101010101010101010101010101010101010101010101",
    expectedTotals: { A: 16, B: 12, C: 9 },
    expectedPercentages: { A: 70, B: 23.333333333333332, C: 40 },
    expectedTopTrait: "Dominant",
    expectedTopPctRounded: 70,
    expectedDiffRounded: 47,
    expectedExplanationSubstrings: [
      "is 47%",
      "The band between 60% and 70% is treated as a NEUTRAL ZONE.",
    ],
    expectedSolutionTags: ["Dominant high", "Reserved low", "Social low"],
  },
  {
    name: "random_seed3",
    bits: "0011000111011101100001100010000101101001100101011110100111000100010011001",
    expectedTotals: { A: 14, B: 11, C: 9 },
    expectedPercentages: {
      A: 53.333333333333336,
      B: 16.666666666666668,
      C: 40,
    },
    expectedTopTrait: "Dominant",
    expectedTopPctRounded: 53,
    expectedDiffRounded: 37,
    expectedExplanationSubstrings: ["is 37%"],
    notExpectedExplanationSubstrings: ["NEUTRAL ZONE"],
    expectedSolutionTags: ["Reserved low", "Social low"],
  },
  {
    name: "random_seed9",
    bits: "0001001011001001011110000100010000000010111101100110110111000100001100000",
    expectedTotals: { A: 13, B: 8, C: 8 },
    expectedPercentages: {
      A: 46.666666666666664,
      B: 6,
      C: 30,
    },
    expectedTopTrait: "Dominant",
    expectedTopPctRounded: 47,
    expectedDiffRounded: 41,
    expectedExplanationSubstrings: ["is 41%"],
    expectedSolutionTags: ["Reserved low", "Social low"],
  },
];

function bitsToResponses(bits: string): Record<string, number> {
  const responses: Record<string, number> = {};
  for (let i = 0; i < bits.length; i++) {
    responses[String(i + 1)] = parseInt(bits[i], 10);
  }
  return responses;
}

let passedCount = 0;
let failedCount = 0;

console.log("==================================================");
console.log(" Running Personality Scoring Checks");
console.log("==================================================\n");

for (const tc of testCases) {
  const responses = bitsToResponses(tc.bits);
  const input = {
    responses,
  };

  const result = scorePersonalityResponses(input);

  let passed = true;
  const failureReasons: string[] = [];

  // Check totals
  for (const [cat, expectedVal] of Object.entries(tc.expectedTotals)) {
    if (result.totals[cat] !== expectedVal) {
      passed = false;
      failureReasons.push(
        `Total for ${cat}: expected ${expectedVal}, got ${result.totals[cat]}`
      );
    }
  }

  // Check percentages (with tolerance 0.0001)
  for (const [cat, expectedVal] of Object.entries(tc.expectedPercentages)) {
    const diff = Math.abs(result.percentages[cat] - expectedVal);
    if (diff > 0.0001) {
      passed = false;
      failureReasons.push(
        `Percentage for ${cat}: expected ${expectedVal}, got ${result.percentages[cat]} (diff: ${diff})`
      );
    }
  }

  // Check top trait
  if (result.topName !== tc.expectedTopTrait) {
    passed = false;
    failureReasons.push(
      `Top trait: expected ${tc.expectedTopTrait}, got ${result.topName}`
    );
  }

  // Check top pct rounded if specified
  if (tc.expectedTopPctRounded != null) {
    const rounded = Math.round(result.percentages[result.topCat]);
    if (rounded !== tc.expectedTopPctRounded) {
      passed = false;
      failureReasons.push(
        `Rounded top percentage: expected ${tc.expectedTopPctRounded}, got ${rounded}`
      );
    }
  }

  // Check dynamic explanation substrings
  if (tc.expectedExplanationSubstrings) {
    for (const sub of tc.expectedExplanationSubstrings) {
      if (!result.interpretation.dynamicExplanation.includes(sub)) {
        passed = false;
        failureReasons.push(
          `Dynamic explanation missing expected substring: "${sub}". Got: "${result.interpretation.dynamicExplanation}"`
        );
      }
    }
  }

  if (tc.notExpectedExplanationSubstrings) {
    for (const sub of tc.notExpectedExplanationSubstrings) {
      if (result.interpretation.dynamicExplanation.includes(sub)) {
        passed = false;
        failureReasons.push(
          `Dynamic explanation should NOT contain: "${sub}". Got: "${result.interpretation.dynamicExplanation}"`
        );
      }
    }
  }

  // Check solution tags
  const actualTags = (result.solutions || []).map((s: { tag: string }) => s.tag);
  for (const expTag of tc.expectedSolutionTags) {
    if (!actualTags.includes(expTag)) {
      passed = false;
      failureReasons.push(
        `Solutions missing expected tag: "${expTag}". Got: ${JSON.stringify(
          actualTags
        )}`
      );
    }
  }

  if (passed) {
    console.log(`✓ [PASS] ${tc.name}`);
    console.log(
      `    Totals: A=${result.totals.A}, B=${result.totals.B}, C=${result.totals.C}`
    );
    console.log(
      `    Percentages: A=${result.percentages.A.toFixed(1)}%, B=${result.percentages.B.toFixed(1)}%, C=${result.percentages.C.toFixed(1)}%`
    );
    console.log(
      `    Top: ${result.topName} (${Math.round(result.percentages[result.topCat])}%)`
    );
    console.log(`    Solutions: ${actualTags.join(", ")}`);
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

// Standalone CJS script: this marks the file as a module so its top-level
// declarations do not collide with the other scripts under tsc.
export {};
