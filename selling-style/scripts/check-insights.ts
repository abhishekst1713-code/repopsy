// Verification harness for the interpretation layer.
//
// It asserts the properties the report depends on, over a large sample of
// answer patterns (all 4 uniform patterns, every single-swap pattern, and a
// deterministic sweep). Run with:  npx tsx scripts/check-insights.ts
//
// This checks the LAYER, not the assessment: the first assertion is that the
// four style scores still come out of the untouched scoring function and still
// sum to 12.

/* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any */
// Stub `server-only` before loading the modules under test, exactly as
// scripts/check-scoring.ts does — these modules are server-side by design.
const NodeModuleRef = require("module");
const baseRequire = NodeModuleRef.prototype.require;
NodeModuleRef.prototype.require = function (id: string, ...args: any[]) {
  if (id === "server-only") return {};
  return baseRequire.apply(this, [id, ...args]);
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

const { scoreSellingResponses: scoreResponses } = require("../lib/selling/scoring");
const { buildSellingInsights } = require("../lib/selling/insights");
const { SELLING_SCORE_KEY, SELLING_STYLE_ORDER } = require("../lib/selling/scoreKey");
const { SCENARIO_EVIDENCE, DIMENSION_MAX, OPTION_LETTERS } = require("../lib/selling/evidenceMap");
const { DIMENSION_ORDER } = require("../lib/selling/dimensions");
const { SITUATION_ORDER } = require("../lib/selling/situations");
const { SELLING_STYLES } = require("../lib/selling/styles");

type Letter = "A" | "B" | "C" | "D";
const LETTERS: Letter[] = ["A", "B", "C", "D"];

let failures = 0;
let checks = 0;

function check(condition: boolean, message: string) {
  checks++;
  if (!condition) {
    failures++;
    console.error(`  FAIL: ${message}`);
  }
}

// ---------------------------------------------------------------------------
// 1. Structural checks on the authored content
// ---------------------------------------------------------------------------
console.log("\n[1] Evidence map structure");

check(SCENARIO_EVIDENCE.length === 12, "evidence map covers 12 scenarios");
check(SELLING_SCORE_KEY.length === 12, "scoring key still covers 12 scenarios");

SCENARIO_EVIDENCE.forEach((scenario: any, i: number) => {
  check(scenario.num === i + 1, `scenario ${i + 1} numbered correctly`);
  check(scenario.situations.length > 0, `scenario ${i + 1} belongs to at least one situation`);
  OPTION_LETTERS.forEach((letter: any) => {
    const option = scenario.options[letter];
    check(!!option, `scenario ${i + 1} option ${letter} exists`);
    check(option.move.length > 10, `scenario ${i + 1}${letter} has a move description`);
    check(option.reveals.length > 20, `scenario ${i + 1}${letter} has a behavioural reading`);
    check(
      option.move === option.move.trimEnd() && !option.move.endsWith("."),
      `scenario ${i + 1}${letter} move is a clause, not a sentence`
    );
    // Loadings must be in range.
    Object.entries(option.dims).forEach(([dim, value]: [string, any]) => {
      check(
        typeof value === "number" && value >= 0 && value <= 2,
        `scenario ${i + 1}${letter} loading on ${dim} is within 0-2`
      );
      check(
        (DIMENSION_ORDER as string[]).includes(dim),
        `scenario ${i + 1}${letter} loads a known dimension (${dim})`
      );
    });
  });
});

// Every situation must be reachable, and every dimension must be scorable.
SITUATION_ORDER.forEach((key: string) => {
  const count = SCENARIO_EVIDENCE.filter((sc: any) => sc.situations.includes(key)).length;
  check(count >= 2, `situation "${key}" is covered by at least 2 scenarios (has ${count})`);
});

DIMENSION_ORDER.forEach((key: string) => {
  check(DIMENSION_MAX[key] > 0, `dimension ${key} has a non-zero available maximum`);
  check(DIMENSION_MAX[key] >= 6, `dimension ${key} has enough range to be meaningful (${DIMENSION_MAX[key]})`);
});

console.log(`    dimension maxima: ${DIMENSION_ORDER.map((k: string) => `${k}=${DIMENSION_MAX[k]}`).join(" ")}`);

// ---------------------------------------------------------------------------
// 2. The assessment itself must be untouched
// ---------------------------------------------------------------------------
console.log("\n[2] Scoring integrity (the assessment must be unchanged)");

function runPattern(answers: Letter[], label: string) {
  const base = scoreResponses(answers);
  const insights = buildSellingInsights(answers);

  // The layer must report exactly the scores the scoring function produced.
  SELLING_STYLE_ORDER.forEach((key: any) => {
    check(
      insights.scores.scores[key] === base.scores[key],
      `${label}: ${key} score matches scoring.ts (${insights.scores.scores[key]} vs ${base.scores[key]})`
    );
  });
  check(insights.scores.topKey === base.topKey, `${label}: topKey matches scoring.ts`);

  const total = SELLING_STYLE_ORDER.reduce((sum: number, k: any) => sum + base.scores[k], 0);
  check(total === 12, `${label}: the four scores still sum to 12 (got ${total})`);

  // Ranks must be complete, ordered and consistent.
  check(insights.ranks.length === 4, `${label}: four ranked styles`);
  for (let i = 1; i < insights.ranks.length; i++) {
    check(
      insights.ranks[i - 1].score >= insights.ranks[i].score,
      `${label}: ranks ordered descending`
    );
  }
  check(insights.primaryRank.key === base.topKey, `${label}: primary is the top-scoring style`);
  check(
    insights.ranks.reduce((sum: number, r: any) => sum + r.scenarios.length, 0) === 12,
    `${label}: every scenario is attributed to exactly one style`
  );

  // Dimensions must be in range and traceable.
  check(insights.dimensions.length === 8, `${label}: eight dimension readings`);
  insights.dimensions.forEach((d: any) => {
    check(d.index >= 0 && d.index <= 100, `${label}: ${d.key} index within 0-100 (got ${d.index})`);
    check(d.raw <= d.max, `${label}: ${d.key} raw does not exceed available max`);
    check(
      d.raw === 0 ? d.evidence.length === 0 : d.evidence.length > 0,
      `${label}: ${d.key} evidence present iff it scored`
    );
  });

  // Situations must all be populated with the respondent's own answers.
  check(insights.situations.length === 6, `${label}: six situation readings`);
  insights.situations.forEach((sit: any) => {
    check(sit.choices.length >= 2, `${label}: situation ${sit.key} has the respondent's choices`);
    check(sit.interpretation.length > 30, `${label}: situation ${sit.key} has an interpretation`);
    check(
      sit.choices.every((c: any) => answers[c.num - 1] === c.letter),
      `${label}: situation ${sit.key} quotes the answers actually given`
    );
  });

  // Narrative content must be non-empty everywhere the report renders it.
  check(insights.executive.headline.length > 3, `${label}: headline present`);
  check(insights.executive.summary.length > 80, `${label}: summary present`);
  check(insights.executive.keyFindings.length >= 4, `${label}: at least four findings`);
  check(
    insights.executive.keyFindings.every((f: string) => f.length > 20 && !f.includes("undefined")),
    `${label}: findings are complete sentences with no undefined`
  );
  check(insights.executive.keyCharacteristics.length >= 4, `${label}: four characteristics`);
  check(insights.strengths.length >= 3, `${label}: at least three strengths`);
  check(insights.blindSpots.length >= 3, `${label}: at least three blind spots`);
  check(
    insights.strengths.every((s: any) => s.evidence.length > 10 && !s.evidence.includes("undefined")),
    `${label}: every strength carries evidence`
  );
  check(
    insights.blindSpots.every((s: any) => s.evidence.length > 10 && !s.evidence.includes("undefined")),
    `${label}: every blind spot carries evidence`
  );
  check(insights.roadmap.length === 3, `${label}: three roadmap phases`);
  check(
    insights.roadmap.every((p: any) => p.actions.length >= 3 && p.marker.length > 10),
    `${label}: each roadmap phase has actions and a marker`
  );
  check(insights.blend !== null, `${label}: a blend reading exists for the top-two pair`);
  check(
    (insights.blend?.reading.length ?? 0) > 100,
    `${label}: blend reading is substantive`
  );
  check(insights.choices.length === 12, `${label}: twelve choice records`);
  check(
    insights.choices.every((c: any, i: number) => c.letter === answers[i] && c.num === i + 1),
    `${label}: choice records match the answers in order`
  );
  check(
    insights.choices.every((c: any) => c.styleName === SELLING_STYLES[c.style].name),
    `${label}: choice style names agree with styles.ts`
  );

  // No placeholder or template leakage anywhere in the rendered strings.
  const blob = JSON.stringify(insights);
  check(!blob.includes("undefined"), `${label}: no "undefined" in rendered content`);
  check(!blob.includes("NaN"), `${label}: no NaN in rendered content`);
  check(!/\{\{|\}\}/.test(blob), `${label}: no unexpanded template markers`);

  return insights;
}

// All-same patterns (the extremes: one style taking all 12 is impossible given
// the key, so these also prove the layer handles a lopsided profile).
LETTERS.forEach((letter) => {
  const answers = Array<Letter>(12).fill(letter);
  runPattern(answers, `all-${letter}`);
});

// Every single-position swap away from all-A: 12 x 3 = 36 patterns.
LETTERS.forEach((swap) => {
  for (let pos = 0; pos < 12; pos++) {
    const answers = Array<Letter>(12).fill("A");
    answers[pos] = swap;
    runPattern(answers, `A-with-${pos + 1}${swap}`);
  }
});

// Deterministic sweep: rotate the letter by position with varying stride, which
// produces a wide spread of score shapes including exact ties.
for (let stride = 1; stride <= 7; stride++) {
  for (let offset = 0; offset < 4; offset++) {
    const answers = Array.from(
      { length: 12 },
      (_, i) => LETTERS[(i * stride + offset) % 4]
    );
    runPattern(answers, `stride${stride}-offset${offset}`);
  }
}

// ---------------------------------------------------------------------------
// 3. Tie handling
// ---------------------------------------------------------------------------
console.log("\n[3] Tie and shape handling");

const shapes = new Set<string>();
for (let stride = 1; stride <= 7; stride++) {
  for (let offset = 0; offset < 4; offset++) {
    const answers = Array.from(
      { length: 12 },
      (_, i) => LETTERS[(i * stride + offset) % 4]
    );
    const insights = buildSellingInsights(answers);
    shapes.add(insights.shape.signal);
    if (insights.shape.signal === "tied") {
      check(
        insights.primaryRank.score === insights.secondaryRank.score,
        "tied signal really means the top two scores are equal"
      );
      check(
        insights.blend?.tied === true,
        "a tied profile gets the level reading of the combination"
      );
      check(
        insights.executive.headline.includes("/"),
        "a tied profile is headlined as a combination"
      );
    } else {
      check(
        insights.primaryRank.score > insights.secondaryRank.score,
        `non-tied signal "${insights.shape.signal}" means a strict lead`
      );
    }
  }
}
console.log(`    profile shapes produced by the sweep: ${[...shapes].sort().join(", ")}`);
check(shapes.has("tied"), "the sweep produced at least one tied profile");

// ---------------------------------------------------------------------------
// 4. Rejection of bad input
// ---------------------------------------------------------------------------
console.log("\n[4] Invalid input is rejected, not guessed at");

const badInputs: unknown[] = [
  null,
  undefined,
  {},
  [],
  Array(11).fill("A"),
  [...Array(11).fill("A"), "E"],
  [...Array(11).fill("A"), ""],
  { 0: "A" },
];

badInputs.forEach((input, i) => {
  let threw = false;
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    buildSellingInsights(input as any);
  } catch {
    threw = true;
  }
  check(threw, `bad input #${i + 1} is rejected rather than interpreted`);
});

// 1-based keys must still work (the submit route tolerates them).
const oneBased: Record<string, Letter> = {};
for (let i = 1; i <= 12; i++) oneBased[String(i)] = "B";
let oneBasedOk = true;
try {
  const insights = buildSellingInsights(oneBased);
  oneBasedOk = insights.choices.every((c: any) => c.letter === "B");
} catch {
  oneBasedOk = false;
}
check(oneBasedOk, "1-based answer keys are still accepted");

// ---------------------------------------------------------------------------
console.log(
  `\n${failures === 0 ? "PASS" : "FAIL"} — ${checks - failures}/${checks} checks passed\n`
);
process.exit(failures === 0 ? 0 : 1);
