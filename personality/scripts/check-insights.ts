// "How Do Others Perceive You?" — analysis engine checks.
// Run with: npx tsx scripts/check-insights.ts
//
// Verifies, independently of the report UI:
//   * the evidence map covers all 73 statements and agrees with the scoring key
//   * lib/personality/scoring.ts is untouched — totals and percentages for
//     every preview case are recomputed here from first principles
//   * two respondents with IDENTICAL percentages but different answers get
//     materially different reports
//   * every claim on the page carries supporting statement ids, and a claim
//     labelled "direct" rests only on self-report items
//   * no forbidden clinical / typological language reaches the page
//   * across the preview set, every one of the 73 statements is reachable

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */

const Module = require("module");
const originalRequire = Module.prototype.require;
Module.prototype.require = function (id: string, ...args: any[]) {
  if (id === "server-only") return {};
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
} catch {
  /* server-only may not resolve outside next; the shim above covers it */
}

const { buildPersonalityAnalysis } = require("../lib/personality/insights");
const { scorePersonalityResponses, calculateBandScore } = require("../lib/personality/scoring");
const { PART_II_MAP, BANDS, CAT_NAMES } = require("../lib/personality/scoringConfig");
const { STATEMENT_EVIDENCE, ALL_STATEMENT_IDS } = require("../lib/personality/evidenceMap");
const { PERSONALITY_STATEMENTS } = require("../lib/personality/questions");
const {
  PREVIEW_PROFILES,
  PREVIEW_KEYS,
  responsesFor,
  totalsFor,
} = require("../lib/personality/previewProfiles");

let pass = 0;
let fail = 0;
const failures: string[] = [];

function ok(cond: boolean, label: string, detail = "") {
  if (cond) {
    pass++;
  } else {
    fail++;
    failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
  }
}

function section(name: string) {
  console.log(`\n── ${name}`);
}

/* ------------------------------------------- 1. evidence map completeness */

section("Evidence map");

ok(ALL_STATEMENT_IDS.length === 73, "evidence map covers 73 statements", `got ${ALL_STATEMENT_IDS.length}`);

const questionIds = PERSONALITY_STATEMENTS.map((s: any) => s.id).sort((a: number, b: number) => a - b);
ok(
  JSON.stringify(questionIds) === JSON.stringify(ALL_STATEMENT_IDS),
  "evidence map ids match the 73 questions exactly"
);

// `cat` on every entry must equal the scoring key, not a hand-typed copy.
const catFromKey: Record<number, string> = {};
(["A", "B", "C"] as const).forEach((c) => PART_II_MAP[c].forEach((id: number) => (catFromKey[id] = c)));
let catMismatch = 0;
for (const id of ALL_STATEMENT_IDS) {
  if (STATEMENT_EVIDENCE[id].cat !== catFromKey[id]) catMismatch++;
}
ok(catMismatch === 0, "every evidence entry's trait matches PART_II_MAP", `${catMismatch} mismatched`);

// Each of the 73 appears in exactly one category in the scoring key.
const keyCounts: Record<number, number> = {};
(["A", "B", "C"] as const).forEach((c) =>
  PART_II_MAP[c].forEach((id: number) => (keyCounts[id] = (keyCounts[id] || 0) + 1))
);
const multi = ALL_STATEMENT_IDS.filter((id: number) => (keyCounts[id] || 0) !== 1);
ok(multi.length === 0, "each statement scores toward exactly one trait", `odd ids: ${multi.join(",")}`);

let emptyClause = 0;
for (const id of ALL_STATEMENT_IDS) {
  const e = STATEMENT_EVIDENCE[id];
  if (!e.agree || !e.disagree || !e.facet || !e.domains.length) emptyClause++;
}
ok(emptyClause === 0, "every entry has facet, domains and both clauses", `${emptyClause} incomplete`);

/* --------------------------------------------- 2. scoring left untouched */

section("Scoring (must be unchanged)");

// Independent re-implementation of the lookup, to catch any drift in scoring.ts.
function bandIndependently(raw: number, bands: any[]): number {
  if (raw >= bands[0].score) return bands[0].value;
  if (raw <= bands[bands.length - 1].score) return bands[bands.length - 1].value;
  for (let i = 0; i < bands.length - 1; i++) {
    const hi = bands[i];
    const lo = bands[i + 1];
    if (raw <= hi.score && raw >= lo.score) {
      return hi.value - (hi.score - raw) * ((hi.value - lo.value) / (hi.score - lo.score));
    }
  }
  return 0;
}

for (const key of PREVIEW_KEYS) {
  const prof = PREVIEW_PROFILES[key];
  const responses = responsesFor(prof.agree);
  const expected = totalsFor(prof.agree);
  const scored = scorePersonalityResponses({ responses });

  ok(
    scored.totals.A === expected.A && scored.totals.B === expected.B && scored.totals.C === expected.C,
    `[${key}] totals recomputed independently match`,
    `scoring=${JSON.stringify(scored.totals)} expected=${JSON.stringify(expected)}`
  );

  (["A", "B", "C"] as const).forEach((c) => {
    const mine = bandIndependently(expected[c], BANDS[c]);
    ok(
      Math.abs(scored.percentages[c] - mine) < 1e-9,
      `[${key}] ${CAT_NAMES[c]} percentage matches the band table`,
      `scoring=${scored.percentages[c]} independent=${mine}`
    );
  });

  // The public band helper must behave identically too.
  ok(
    Math.abs(calculateBandScore(expected.A, BANDS.A) - bandIndependently(expected.A, BANDS.A)) < 1e-9,
    `[${key}] calculateBandScore agrees on A`
  );
}

/* ---------------------------------- 3. analysis runs on every preview case */

section("Analysis output");

const analyses: Record<string, any> = {};

for (const key of PREVIEW_KEYS) {
  const prof = PREVIEW_PROFILES[key];
  const responses = responsesFor(prof.agree);
  const scored = scorePersonalityResponses({ responses });
  const a = buildPersonalityAnalysis({ responses }, scored.percentages);
  analyses[key] = a;

  ok(a.domains.length === 9, `[${key}] all nine behavioural domains present`, `${a.domains.length}`);
  ok(
    a.domains.every((d: any) => d.signals.length >= 1),
    `[${key}] every domain produced at least one reading`,
    a.domains.filter((d: any) => !d.signals.length).map((d: any) => d.domain).join(",")
  );
  ok(a.priorities.length >= 1 && a.priorities.length <= 3, `[${key}] 1-3 development priorities`);
  ok(a.roadmap.length === 4, `[${key}] 30-day roadmap has four weeks`);
  ok(a.scenarios.length === 3, `[${key}] three workplace scenarios`);
  ok(
    a.summary.headline.length > 10 && a.summary.overview.length > 80,
    `[${key}] executive summary populated`
  );
  ok(a.summary.distinctive.length >= 3, `[${key}] distinctive characteristics found`, `${a.summary.distinctive.length}`);
  ok(
    a.strengths.length + a.blindSpots.length + a.tensions.length >= 2,
    `[${key}] at least two evidence-backed findings`,
    `s=${a.strengths.length} b=${a.blindSpots.length} t=${a.tensions.length}`
  );

  // Percentages on the analysis must be exactly what scoring produced.
  (["A", "B", "C"] as const).forEach((c) => {
    ok(
      a.traits[c].pct === scored.percentages[c],
      `[${key}] analysis passes ${CAT_NAMES[c]} percentage through unchanged`
    );
    ok(
      a.traits[c].raw === scored.totals[c],
      `[${key}] analysis raw total for ${CAT_NAMES[c]} matches scoring`
    );
  });
}

/* ---------------------------- 4. identical scores, different reports */

section("Twin test — same scores, different answers");

const ta = analyses["twin-a"];
const tb = analyses["twin-b"];

(["A", "B", "C"] as const).forEach((c) => {
  ok(
    ta.traits[c].pct === tb.traits[c].pct && ta.traits[c].raw === tb.traits[c].raw,
    `twins score identically on ${CAT_NAMES[c]}`,
    `${ta.traits[c].raw}/${ta.traits[c].pct} vs ${tb.traits[c].raw}/${tb.traits[c].pct}`
  );
});

const aAgree = new Set(PREVIEW_PROFILES["twin-a"].agree);
const bAgree = new Set(PREVIEW_PROFILES["twin-b"].agree);
const differing = ALL_STATEMENT_IDS.filter((id: number) => aAgree.has(id) !== bAgree.has(id));
ok(differing.length >= 30, "twins differ on at least 30 individual answers", `${differing.length}`);

function corpus(x: any): string {
  return [
    x.summary.headline,
    x.summary.overview,
    x.summary.interaction,
    x.summary.interpersonal,
    x.summary.priority,
    ...x.summary.distinctive.map((d: any) => d.claim),
    ...x.domains.flatMap((d: any) => [d.lede, ...d.signals.map((s: any) => s.text)]),
    ...x.strengths.map((f: any) => `${f.title} ${f.evidence} ${f.interpretation}`),
    ...x.blindSpots.map((f: any) => `${f.title} ${f.evidence} ${f.interpretation}`),
    ...x.tensions.map((f: any) => `${f.title} ${f.evidence} ${f.interpretation}`),
    ...x.priorities.map((p: any) => `${p.title} ${p.rationale} ${p.practices.join(" ")}`),
    ...x.roadmap.flatMap((w: any) => [w.focus, ...w.actions, w.indicator]),
    ...x.scenarios.map((s: any) => `${s.title} ${s.setup} ${s.likely} ${s.tryInstead}`),
  ].join("\n");
}

function sentences(x: any): Set<string> {
  return new Set(
    corpus(x)
      .split(/(?<=[.?!])\s+|\n/)
      .map((s) => s.trim())
      .filter((s) => s.length > 25)
  );
}

const sa = sentences(ta);
const sb = sentences(tb);
const shared = [...sa].filter((s) => sb.has(s));
const overlap = shared.length / Math.max(sa.size, sb.size);
ok(
  overlap < 0.3,
  "twins share less than 30% of their report sentences",
  `overlap ${(overlap * 100).toFixed(1)}% (${shared.length} of ${Math.max(sa.size, sb.size)})`
);

const titlesA = new Set<string>([
  ...ta.strengths.map((f: any) => f.title),
  ...ta.blindSpots.map((f: any) => f.title),
  ...ta.tensions.map((f: any) => f.title),
]);
const titlesB = new Set<string>([
  ...tb.strengths.map((f: any) => f.title),
  ...tb.blindSpots.map((f: any) => f.title),
  ...tb.tensions.map((f: any) => f.title),
]);
const sharedTitles = [...titlesA].filter((t) => titlesB.has(t));
const titleOverlap = sharedTitles.length / Math.max(titlesA.size, titlesB.size);
ok(
  titleOverlap <= 0.2,
  "twins share at most a fifth of their findings",
  `${sharedTitles.length}/${Math.max(titlesA.size, titlesB.size)} — ${sharedTitles.join(" | ") || "none"}`
);

// Every pair of cases must differ, not just the twins.
let identicalPairs = 0;
for (let i = 0; i < PREVIEW_KEYS.length; i++) {
  for (let j = i + 1; j < PREVIEW_KEYS.length; j++) {
    if (corpus(analyses[PREVIEW_KEYS[i]]) === corpus(analyses[PREVIEW_KEYS[j]])) identicalPairs++;
  }
}
ok(identicalPairs === 0, "no two preview cases produce an identical report", `${identicalPairs} identical pairs`);

/* ------------------------------------------- 5. evidence discipline */

section("Evidence discipline");

for (const key of PREVIEW_KEYS) {
  const a = analyses[key];
  const findings = [...a.strengths, ...a.blindSpots, ...a.tensions];

  ok(
    findings.every((f: any) => f.ids.length >= 1),
    `[${key}] every finding cites at least one statement`
  );

  // A finding labelled "direct" may rest ONLY on self-report items.
  const badDirect = findings.filter(
    (f: any) =>
      f.confidence === "direct" &&
      f.ids.some((id: number) => STATEMENT_EVIDENCE[id].kind !== "self-report")
  );
  ok(
    badDirect.length === 0,
    `[${key}] no "direct" finding rests on an opinion item`,
    badDirect.map((f: any) => f.title).join(", ")
  );

  // A finding resting only on opinion/recollection must be a hypothesis.
  const badHypo = findings.filter(
    (f: any) =>
      f.ids.length > 0 &&
      f.ids.every((id: number) => STATEMENT_EVIDENCE[id].kind !== "self-report") &&
      f.confidence !== "hypothesis"
  );
  ok(badHypo.length === 0, `[${key}] opinion-only findings are labelled as hypotheses`, badHypo.map((f: any) => f.title).join(", "));

  // Same rule for the domain signals that carry the deep interpretation.
  const sig = a.domains.flatMap((d: any) => d.signals);
  const badSig = sig.filter(
    (s: any) =>
      s.confidence === "direct" &&
      s.ids.some((id: number) => STATEMENT_EVIDENCE[id].kind !== "self-report")
  );
  ok(badSig.length === 0, `[${key}] no "direct" domain signal rests on an opinion item`);

  // Every cited id is a real statement.
  const unknown = a.citedIds.filter((id: number) => !STATEMENT_EVIDENCE[id]);
  ok(unknown.length === 0, `[${key}] all cited ids are real statements`, unknown.join(","));

  // The evidence sentence must quote the respondent's ACTUAL answer direction.
  let wrongDirection = 0;
  for (const f of findings) {
    for (const id of f.ids) {
      const agreed = a.items[id].agreed;
      const quoted = f.evidence.includes(`(${id})`);
      if (!quoted) continue;
      const beforeId = f.evidence.slice(0, f.evidence.indexOf(`(${id})`));
      const lastAgreed = beforeId.lastIndexOf("You agreed") >= 0 || beforeId.lastIndexOf("you agreed") >= 0;
      const lastDisagreed =
        beforeId.lastIndexOf("ou disagreed") > Math.max(beforeId.lastIndexOf("You agreed"), beforeId.lastIndexOf("you agreed"));
      const saysAgreed = lastAgreed && !lastDisagreed;
      if (saysAgreed !== agreed) wrongDirection++;
    }
  }
  ok(wrongDirection === 0, `[${key}] evidence sentences state the answer actually given`, `${wrongDirection} wrong`);
}

/* --------------------------------------------- 6. forbidden claims */

section("No unsupported claims");

const FORBIDDEN = [
  "diagnos",
  "disorder",
  "clinical",
  "patholog",
  "neurotic",
  "psychopath",
  "narcissis",
  "iq ",
  "intelligence quotient",
  "emotional intelligence",
  "personality type",
  "your type is",
  "myers",
  "big five",
  "percentile",
  "compared to the population",
  "national average",
  "scientifically proven",
  "proves that you",
  "mental health",
  "therapy",
];

for (const key of PREVIEW_KEYS) {
  const text = corpus(analyses[key]).toLowerCase();
  const hits = FORBIDDEN.filter((w) => text.includes(w));
  ok(hits.length === 0, `[${key}] no forbidden claim language`, hits.join(", "));
}

/* ------------------------------------------- 7. coverage of all 73 */

section("Statement coverage");

const citedAnywhere = new Set<number>();
for (const key of PREVIEW_KEYS) {
  analyses[key].citedIds.forEach((id: number) => citedAnywhere.add(id));
}
const neverCited = ALL_STATEMENT_IDS.filter((id: number) => !citedAnywhere.has(id));
ok(
  neverCited.length === 0,
  "every one of the 73 statements is reachable by the engine",
  `never cited: ${neverCited.join(", ")}`
);

// And each individual report must itself draw on a decent spread of items.
for (const key of PREVIEW_KEYS) {
  const n = analyses[key].citedIds.length;
  ok(n >= 25, `[${key}] report cites at least 25 distinct statements`, `${n}`);
}

/* --------------------------------------------- 8. determinism */

section("Determinism");

for (const key of PREVIEW_KEYS.slice(0, 4)) {
  const responses = responsesFor(PREVIEW_PROFILES[key].agree);
  const scored = scorePersonalityResponses({ responses });
  const one = corpus(buildPersonalityAnalysis({ responses }, scored.percentages));
  const two = corpus(buildPersonalityAnalysis({ responses }, scored.percentages));
  ok(one === two, `[${key}] the same answers always produce the same report`);
}

/* ------------------------------------------------- 9. data quality */

section("Weak-signal handling");

ok(
  analyses["acquiescent"].dataQuality.uniform === true &&
    typeof analyses["acquiescent"].dataQuality.caution === "string",
  "an almost-all-Agree pattern is flagged and cautioned"
);
ok(
  analyses["all-agree"].dataQuality.uniform === true,
  "an all-Agree pattern is flagged as uniform"
);
ok(
  analyses["all-disagree"].dataQuality.uniform === true,
  "an all-Disagree pattern is flagged as uniform"
);
ok(
  analyses["mixed"].dataQuality.uniform === false && analyses["mixed"].dataQuality.caution === null,
  "a normal mixed pattern is not cautioned"
);
ok(analyses["mixed"].dataQuality.adaptive === true, "a <20-point spread is marked situational");
ok(analyses["dominant"].dataQuality.adaptive === false, "a wide spread is not marked situational");

/* ---------------------------------------------------------- summary */

console.log("\n" + "─".repeat(64));
if (fail > 0) {
  console.log(`FAILURES (${fail}):`);
  failures.forEach((f) => console.log(`  ✗ ${f}`));
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);

// Standalone CJS script: this marks the file as a module so its top-level
// declarations do not collide with the other scripts under tsc.
export {};
