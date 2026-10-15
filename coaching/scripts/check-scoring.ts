// scripts/check-scoring.ts — Coaching Scoring Check Script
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
const { computeCoachingResult, getResultSentence, fmtTime } = require("../lib/coaching/scoring");

interface TestCase {
  name: string;
  p1Secs: number;
  p1Complete: boolean;
  p2Secs: number;
  p2Complete: boolean;
  expectedDiff: number;
  expectedFaster: string;
  expectedP1Time?: string;
  expectedP2Time?: string;
}

const testCases: TestCase[] = [
  {
    name: "coaching_fast",
    p1Secs: 300,
    p1Complete: true,
    p2Secs: 120,
    p2Complete: true,
    expectedDiff: 180,
    expectedFaster: "coaching",
    expectedP1Time: "5:00",
    expectedP2Time: "2:00",
  },
  {
    name: "telling_fast",
    p1Secs: 120,
    p1Complete: true,
    p2Secs: 220,
    p2Complete: true,
    expectedDiff: -100,
    expectedFaster: "telling",
    expectedP1Time: "2:00",
    expectedP2Time: "3:40",
  },
  {
    name: "comparable",
    p1Secs: 300,
    p1Complete: true,
    p2Secs: 280,
    p2Complete: true,
    expectedDiff: 20,
    expectedFaster: "comparable",
  },
  {
    name: "band_min10",
    p1Secs: 40,
    p1Complete: true,
    p2Secs: 48,
    p2Complete: true,
    expectedDiff: -8,
    expectedFaster: "comparable",
  },
  {
    name: "band_edge",
    p1Secs: 200,
    p1Complete: true,
    p2Secs: 180,
    p2Complete: true,
    expectedDiff: 20,
    expectedFaster: "comparable",
  },
  {
    name: "p2_timeout",
    p1Secs: 400,
    p1Complete: true,
    p2Secs: 0,
    p2Complete: false,
    expectedDiff: 400,
    expectedFaster: "incomplete",
  },
  {
    name: "both_zero",
    p1Secs: 0,
    p1Complete: true,
    p2Secs: 0,
    p2Complete: true,
    expectedDiff: 0,
    expectedFaster: "comparable",
  },
];

console.log("=== CHECKING COACHING SCORING LOGIC ===\n");
let passed = 0;
let failed = 0;

for (const tc of testCases) {
  const res = computeCoachingResult({
    p1Secs: tc.p1Secs,
    p1Complete: tc.p1Complete,
    p2Secs: tc.p2Secs,
    p2Complete: tc.p2Complete,
  });

  const diffOk = res.diffSecs === tc.expectedDiff;
  const fasterOk = res.fasterPhase === tc.expectedFaster;
  const p1TimeOk = tc.expectedP1Time ? res.p1Formatted === tc.expectedP1Time : true;
  const p2TimeOk = tc.expectedP2Time ? res.p2Formatted === tc.expectedP2Time : true;

  if (diffOk && fasterOk && p1TimeOk && p2TimeOk) {
    console.log(`✓ ${tc.name} passed (diff: ${res.diffSecs}, faster: ${res.fasterPhase})`);
    passed++;
  } else {
    console.error(`✗ ${tc.name} FAILED!`);
    console.error(`  Expected diff: ${tc.expectedDiff}, got: ${res.diffSecs}`);
    console.error(`  Expected faster: ${tc.expectedFaster}, got: ${res.fasterPhase}`);
    if (tc.expectedP1Time) console.error(`  Expected P1 time: ${tc.expectedP1Time}, got: ${res.p1Formatted}`);
    if (tc.expectedP2Time) console.error(`  Expected P2 time: ${tc.expectedP2Time}, got: ${res.p2Formatted}`);
    failed++;
  }
}

console.log("\n=== CHECKING RESULT SENTENCES ===");
const sentenceChecks = [
  {
    phase: "coaching",
    diff: 180,
    expected: "Phase 2 (Coaching) was faster by 3:00.",
  },
  {
    phase: "telling",
    diff: -100,
    expected: "Phase 1 (Telling) was faster by 1:40.",
  },
  {
    phase: "comparable",
    diff: 20,
    expected: "Both phases took about the same time (a difference within 10% of Phase 1, or 10 seconds).",
  },
  {
    phase: "incomplete",
    diff: 400,
    expected: "One or both phases were not completed, so the times cannot be compared.",
  },
];

for (const sc of sentenceChecks) {
  const sentence = getResultSentence(sc.phase, sc.diff);
  if (sentence === sc.expected) {
    console.log(`✓ Sentence for "${sc.phase}": "${sentence}"`);
    passed++;
  } else {
    console.error(`✗ Sentence for "${sc.phase}" FAILED!`);
    console.error(`  Expected: "${sc.expected}"`);
    console.error(`  Got:      "${sentence}"`);
    failed++;
  }
}

console.log(`\nResults: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log("All scoring and sentence tests PASSED successfully!\n");
}
