// scripts/check-insights.ts — validation harness for the redesigned report.
// Run with: npx tsx scripts/check-insights.ts
//
// It checks that every number the report prints or draws is the scoring
// engine's number, that the derived views (behaviour themes, direction/support
// emphasis) are arithmetically consistent with the same 24 ratings, that no
// generated sentence contains a formatting hole, and that different response
// patterns really do produce different reports.

// Mock server-only before importing the server-only modules.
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

/* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any */
const { computeStyleResult } = require("../lib/style/scoring");
const { buildStyleInsights } = require("../lib/style/insights");
const { PREVIEW_SCENARIOS } = require("../lib/style/previewScenarios");
const { STATEMENT_EVIDENCE, THEME_ORDER, THEME_MEMBERS } = require("../lib/style/evidenceMap");
const { STYLE_META, SITUATION_META } = require("../lib/style/styleMeta");
const {
  buildDashboardModel,
  toStylePoints,
  toSituationPoints,
} = require("../lib/style/dashboard");
const { STYLE_PAIRS } = require("../lib/style/content");
/* eslint-enable @typescript-eslint/no-require-imports */

type Ratings = Record<string, [number, number, number]>;

let pass = 0;
let fail = 0;
const failures: string[] = [];

function check(name: string, condition: boolean, detail = "") {
  if (condition) {
    pass += 1;
  } else {
    fail += 1;
    failures.push(`${name}${detail ? ` — ${detail}` : ""}`);
  }
}

function approx(a: number, b: number, tol = 1e-9) {
  return Math.abs(a - b) <= tol;
}

// --- 0. fixed reference data ----------------------------------------------
console.log("==================================================");
console.log(" Leadership Style report — insight & chart checks");
console.log("==================================================\n");

check("24 statements in the evidence map", STATEMENT_EVIDENCE.length === 24, `got ${STATEMENT_EVIDENCE.length}`);

const ids = new Set(STATEMENT_EVIDENCE.map((e: any) => e.id));
check("statement ids unique", ids.size === 24, `got ${ids.size}`);

const themeTotal = THEME_ORDER.reduce((s: number, t: string) => s + THEME_MEMBERS[t].length, 0);
check("every statement belongs to exactly one theme", themeTotal === 24, `themes cover ${themeTotal}`);

const styleCounts: Record<string, number> = {};
for (const ev of STATEMENT_EVIDENCE) {
  styleCounts[ev.style] = (styleCounts[ev.style] || 0) + 1;
}
check(
  "6 statements per style",
  ["S1", "S2", "S3", "S4"].every((c) => styleCounts[c] === 6),
  JSON.stringify(styleCounts)
);

// Style/situation mapping in the metadata must match the exercise content.
for (const pair of STYLE_PAIRS) {
  const metaIds = STYLE_META[pair.style].situationIds;
  const contentIds = pair.scenarios.map((s: any) => s.id);
  check(
    `${pair.style} maps to situations ${contentIds.join(" & ")}`,
    metaIds[0] === contentIds[0] && metaIds[1] === contentIds[1],
    `meta says ${metaIds.join(" & ")}`
  );
  for (const scen of pair.scenarios) {
    check(
      `situation ${scen.id} metadata names style ${pair.style}`,
      SITUATION_META[scen.id].style === pair.style,
      `meta says ${SITUATION_META[scen.id].style}`
    );
  }
}

// --- 1. per-scenario checks -----------------------------------------------
const seenHeadlines = new Set<string>();
const seenProfiles = new Set<string>();
const seenPriorities = new Set<string>();

for (const scenario of PREVIEW_SCENARIOS) {
  const ratings: Ratings = scenario.ratings;
  const engine = computeStyleResult(ratings);
  const insights = buildStyleInsights({
    ratings,
    styles: engine.styles,
    scenarioTotals: engine.scenarioTotals,
    top: engine.top,
    learning: scenario.learning,
  });
  const tag = scenario.slug;

  // Style scores shown anywhere in the report are the engine's scores.
  for (const sv of insights.styles) {
    check(`[${tag}] ${sv.code} score matches engine`, sv.score === engine.styles[sv.code], `${sv.score} vs ${engine.styles[sv.code]}`);
    check(
      `[${tag}] ${sv.code} mean = score / 6`,
      approx(sv.mean, engine.styles[sv.code] / 6),
      `${sv.mean}`
    );
    // The style score must equal the sum of its two situation totals.
    const pairSum = sv.situations.reduce((s: number, x: any) => s + x.total, 0);
    check(`[${tag}] ${sv.code} = sum of its two situation totals`, pairSum === sv.score, `${pairSum} vs ${sv.score}`);
    check(
      `[${tag}] ${sv.code} pair gap`,
      sv.pairGap === Math.abs(sv.situations[0].total - sv.situations[1].total)
    );
  }

  // Situation totals and the heatmap cells are the engine's values.
  for (const sit of insights.situations) {
    check(
      `[${tag}] situation ${sit.id} total matches engine`,
      sit.total === engine.scenarioTotals[sit.id],
      `${sit.total} vs ${engine.scenarioTotals[sit.id]}`
    );
    const cellSum = sit.items.reduce((s: number, i: any) => s + i.rating, 0);
    check(`[${tag}] situation ${sit.id} cells sum to its total`, cellSum === sit.total, `${cellSum} vs ${sit.total}`);
    sit.items.forEach((item: any, idx: number) => {
      check(
        `[${tag}] situation ${sit.id} statement ${idx + 1} cell = submitted rating`,
        item.rating === ratings[String(sit.id)][idx]
      );
      check(
        `[${tag}] situation ${sit.id} statement ${idx + 1} rating in range`,
        item.rating >= 1 && item.rating <= 7
      );
    });
  }

  // Dominant styles: the report must report exactly what the engine stored.
  check(
    `[${tag}] dominant styles match engine`,
    JSON.stringify(insights.top) === JSON.stringify(engine.top),
    `${insights.top} vs ${engine.top}`
  );
  const maxScore = Math.max(...Object.values(engine.styles).map(Number));
  check(
    `[${tag}] every tied top style is reported`,
    insights.styles.filter((s: any) => s.score === maxScore).every((s: any) => s.isTop)
  );

  // Totals and own-mean.
  const sumAll = Object.values(engine.scenarioTotals).reduce((a, b) => Number(a) + Number(b), 0);
  check(`[${tag}] total rating = sum of situation totals`, insights.totalRating === sumAll, `${insights.totalRating} vs ${sumAll}`);
  check(`[${tag}] own mean = total / 24`, approx(insights.ownMean, Number(sumAll) / 24));

  // Theme means are plain means of the member statements.
  let themeWeighted = 0;
  for (const tv of insights.themes) {
    const members = THEME_MEMBERS[tv.id];
    check(`[${tag}] theme ${tv.id} member count`, tv.memberCount === members.length);
    const manual =
      tv.items.reduce((s: number, i: any) => s + i.rating, 0) / tv.items.length;
    check(`[${tag}] theme ${tv.id} mean is the plain mean`, approx(tv.mean, manual), `${tv.mean} vs ${manual}`);
    check(
      `[${tag}] theme ${tv.id} delta vs own average`,
      approx(tv.deltaOwn, tv.mean - insights.ownMean)
    );
    themeWeighted += tv.mean * tv.memberCount;
  }
  check(
    `[${tag}] theme means reconstruct the 24 ratings`,
    approx(themeWeighted, insights.totalRating, 1e-6),
    `${themeWeighted} vs ${insights.totalRating}`
  );

  // Direction / support emphasis formulas.
  const s = engine.styles;
  check(`[${tag}] directive emphasis = (S1+S2)/2`, approx(insights.emphasis.directive, (s.S1 + s.S2) / 2));
  check(`[${tag}] supportive emphasis = (S2+S3)/2`, approx(insights.emphasis.supportive, (s.S2 + s.S3) / 2));
  check(
    `[${tag}] autonomy emphasis = (S3+S4)/2`,
    approx(insights.emphasis.autonomyGranting, (s.S3 + s.S4) / 2)
  );
  check(`[${tag}] task-only emphasis = (S1+S4)/2`, approx(insights.emphasis.taskOnly, (s.S1 + s.S4) / 2));
  check(
    `[${tag}] quadrant x = ((S1+S2)-(S3+S4))/72`,
    approx(insights.emphasis.x, (s.S1 + s.S2 - s.S3 - s.S4) / 72)
  );
  check(
    `[${tag}] quadrant y = ((S2+S3)-(S1+S4))/72`,
    approx(insights.emphasis.y, (s.S2 + s.S3 - s.S1 - s.S4) / 72)
  );
  check(
    `[${tag}] quadrant marker inside the plot`,
    Math.abs(insights.emphasis.x) <= 1 && Math.abs(insights.emphasis.y) <= 1
  );

  // Spread / top gap.
  const scores = ["S1", "S2", "S3", "S4"].map((c) => Number(s[c])).sort((a, b) => b - a);
  check(`[${tag}] spread = max - min`, insights.spread === scores[0] - scores[3]);
  const distinct = Array.from(new Set(scores));
  check(
    `[${tag}] top gap = first distinct - second distinct`,
    insights.topGap === (distinct.length > 1 ? distinct[0] - distinct[1] : 0)
  );

  // Narrative integrity: no formatting holes, no invented comparison language.
  const prose: string[] = [
    insights.headline,
    insights.subhead,
    insights.profileParagraph,
    insights.adaptabilityParagraph,
    insights.consistencyNote,
    insights.reflectionSynthesis,
    ...insights.keyInsights.map((i: any) => `${i.label} ${i.text}`),
    ...insights.patterns.flatMap((p: any) => [p.title, p.observed, p.reading]),
    ...insights.intendedVsObserved.map((i: any) => i.text),
    ...insights.strengths.flatMap((x: any) => [x.title, x.observed, x.why]),
    ...insights.blindSpots.flatMap((x: any) => [x.title, x.observed, x.reading, x.question]),
    ...insights.tradeoffs.map((t: any) => `${t.label} ${t.text}`),
    ...insights.implications.map((t: any) => `${t.label} ${t.text}`),
    ...insights.reflectionPrompts,
    ...insights.reflectionBridges.map((b: any) => b.text),
    ...insights.priorities.flatMap((p: any) => [p.title, p.why, p.indicator, ...p.actions]),
    ...insights.exercises.flatMap((e: any) => [e.title, e.how, e.cadence]),
    ...insights.roadmap.flatMap((w: any) => [w.label, w.focus, w.indicator, ...w.actions]),
  ];

  for (const text of prose) {
    check(`[${tag}] no empty generated string`, typeof text === "string" && text.trim().length > 0, `"${text}"`);
    check(`[${tag}] no NaN/undefined in prose`, !/NaN|undefined|null/.test(text), text.slice(0, 120));
    check(`[${tag}] no unresolved template`, !/\$\{|\{\{/.test(text), text.slice(0, 120));
    check(`[${tag}] no double spaces`, !/ {2}/.test(text), text.slice(0, 120));
  }

  // The report must never claim a population comparison it cannot make.
  const joined = prose.join(" ").toLowerCase();
  for (const banned of [
    "percentile",
    "benchmark",
    "norm group",
    "compared to other managers",
    "population",
    "average manager",
    "clinically",
    "diagnos",
  ]) {
    check(`[${tag}] no "${banned}" claim`, !joined.includes(banned));
  }

  // Development plan sanity.
  check(`[${tag}] 2-3 development priorities`, insights.priorities.length >= 2 && insights.priorities.length <= 3, `${insights.priorities.length}`);
  check(`[${tag}] priorities ranked 1..n`, insights.priorities.every((p: any, i: number) => p.rank === i + 1));
  check(`[${tag}] every priority has actions`, insights.priorities.every((p: any) => p.actions.length >= 2));
  check(`[${tag}] roadmap has 4 weeks`, insights.roadmap.length === 4);
  check(
    `[${tag}] every roadmap week has an indicator`,
    insights.roadmap.every((w: any) => w.indicator && w.actions.length >= 2)
  );
  check(`[${tag}] 3 strengths or more`, insights.strengths.length >= 3);
  check(`[${tag}] exactly 3 blind spots`, insights.blindSpots.length === 3, `${insights.blindSpots.length}`);
  check(`[${tag}] 3 reflection sections analysed`, insights.reflections.sections.length === 3);
  check(`[${tag}] 3 reflection bridges`, insights.reflectionBridges.length === 3);

  // ---- result dashboard view model -------------------------------------
  const model = buildDashboardModel(insights);
  const stylePoints = toStylePoints(insights);
  const situationPoints = toSituationPoints(insights);

  check(`[${tag}] dashboard: 4 style points`, stylePoints.length === 4);
  for (const sp of stylePoints) {
    check(
      `[${tag}] dashboard: ${sp.code} point matches the engine`,
      sp.score === engine.styles[sp.code] && approx(sp.mean, engine.styles[sp.code] / 6)
    );
  }
  check(
    `[${tag}] dashboard: exactly the engine's dominant styles are flagged`,
    stylePoints.filter((p: any) => p.isTop).map((p: any) => p.code).join(",") ===
      engine.top.join(",")
  );
  check(`[${tag}] dashboard: 8 situation points`, situationPoints.length === 8);
  for (const sp of situationPoints) {
    check(
      `[${tag}] dashboard: situation ${sp.id} total matches the engine`,
      sp.total === engine.scenarioTotals[sp.id]
    );
    check(
      `[${tag}] dashboard: situation ${sp.id} has its 3 statements`,
      sp.items.length === 3 && sp.items.every((i: any) => i.text && i.scaleLabel)
    );
  }
  check(
    `[${tag}] dashboard: hero names the engine's dominant styles`,
    insights.top.length === 4 || model.hero.codes.join(",") === engine.top.join(",")
  );
  check(
    `[${tag}] dashboard: three strengths and three development items`,
    model.strengths.length === 3 && model.development.length === 3,
    `${model.strengths.length}/${model.development.length}`
  );
  check(
    `[${tag}] dashboard: every pillar item carries its evidence`,
    [...model.strengths, ...model.development].every(
      (x: any) => x.title.trim().length > 0 && x.evidence.trim().length > 0
    )
  );
  check(`[${tag}] dashboard: 4 KPI tiles`, model.hero.stats.length === 4);

  const dashProse: string[] = [
    model.hero.kicker,
    model.hero.name,
    model.hero.scoreLabel,
    model.hero.description,
    model.distributionNote,
    model.radarNote,
    model.heatmapNote,
    ...model.hero.chips.flatMap((c: any) => [c.label, c.value]),
    ...model.hero.stats.flatMap((s: any) => [s.label, s.value, s.note]),
    ...model.strengths.flatMap((x: any) => [x.title, x.evidence]),
    ...model.development.flatMap((x: any) => [x.title, x.evidence]),
  ];
  for (const text of dashProse) {
    check(`[${tag}] dashboard: no empty string`, typeof text === "string" && text.trim().length > 0);
    check(`[${tag}] dashboard: no NaN/undefined`, !/NaN|undefined|null/.test(text), text.slice(0, 100));
    check(`[${tag}] dashboard: no unresolved template`, !/\$\{|\{\{/.test(text), text.slice(0, 100));
  }
  const dashJoined = dashProse.join(" ").toLowerCase();
  for (const banned of ["percentile", "benchmark", "compared to other managers", "average manager"]) {
    check(`[${tag}] dashboard: no "${banned}" claim`, !dashJoined.includes(banned));
  }

  // Tie handling must never describe one of several joint-highest styles as
  // leading the others.
  const tiedAtTop = Object.values(engine.styles).filter((v) => Number(v) === maxScore).length;
  if (tiedAtTop > 1 && tiedAtTop < 4) {
    check(`[${tag}] two-way tie reports signal "tied"`, insights.signal === "tied", insights.signal);
    check(
      `[${tag}] tie subhead names every tied style`,
      engine.top.every((c: string) => insights.subhead.includes(STYLE_META[c].name)),
      insights.subhead
    );
    check(
      `[${tag}] tie subhead does not claim a single leader`,
      !/leads your next-highest/.test(insights.subhead),
      insights.subhead
    );
    check(
      `[${tag}] dashboard hero kicker reflects the tie`,
      model.hero.kicker.toLowerCase().includes("joint"),
      model.hero.kicker
    );
  }
  if (tiedAtTop === 1) {
    check(`[${tag}] single leader is not reported as tied`, insights.signal !== "tied");
  }

  // Determinism.
  const again = buildStyleInsights({
    ratings,
    styles: engine.styles,
    scenarioTotals: engine.scenarioTotals,
    top: engine.top,
    learning: scenario.learning,
  });
  check(`[${tag}] identical answers produce an identical report`, JSON.stringify(again) === JSON.stringify(insights));

  seenHeadlines.add(insights.headline);
  seenProfiles.add(insights.profileParagraph);
  seenPriorities.add(insights.priorities.map((p: any) => p.title).join("|"));

  console.log(
    `• ${tag.padEnd(22)} S1 ${String(s.S1).padStart(2)} S2 ${String(s.S2).padStart(2)} S3 ${String(
      s.S3
    ).padStart(2)} S4 ${String(s.S4).padStart(2)}  top ${engine.top.join("+")}  flags ${insights.flags.length}  priorities ${insights.priorities.length}  reflection pages n/a`
  );
}

// --- 2. different patterns must give different reports ---------------------
check(
  "different response patterns produce different profile narratives",
  seenProfiles.size >= PREVIEW_SCENARIOS.length - 2,
  `${seenProfiles.size} distinct profiles across ${PREVIEW_SCENARIOS.length} scenarios`
);
check(
  "different response patterns produce more than one development plan",
  seenPriorities.size >= 3,
  `${seenPriorities.size} distinct priority sets`
);
check("more than one headline across the set", seenHeadlines.size >= 3, `${seenHeadlines.size}`);

// --- 3. two profiles with the same totals but different items --------------
// Same style totals, different statement-level answers: the totals pages must
// agree and the statement-level narrative must not.
const flatPattern: Ratings = {
  "1": [4, 4, 4],
  "2": [4, 4, 4],
  "3": [4, 4, 4],
  "4": [4, 4, 4],
  "5": [4, 4, 4],
  "6": [4, 4, 4],
  "7": [4, 4, 4],
  "8": [4, 4, 4],
};
const spikyPattern: Ratings = {
  "1": [7, 4, 1],
  "2": [1, 4, 7],
  "3": [7, 4, 1],
  "4": [1, 4, 7],
  "5": [7, 4, 1],
  "6": [1, 4, 7],
  "7": [7, 4, 1],
  "8": [1, 4, 7],
};
const flatEngine = computeStyleResult(flatPattern);
const spikyEngine = computeStyleResult(spikyPattern);
check(
  "control pair has identical style totals",
  JSON.stringify(flatEngine.styles) === JSON.stringify(spikyEngine.styles),
  `${JSON.stringify(flatEngine.styles)} vs ${JSON.stringify(spikyEngine.styles)}`
);
const flatIns = buildStyleInsights({
  ratings: flatPattern,
  styles: flatEngine.styles,
  scenarioTotals: flatEngine.scenarioTotals,
  top: flatEngine.top,
  learning: { learn: ["a", "b", "c"], keep: ["a", "b", "c"], stop: ["a", "b", "c"] },
});
const spikyIns = buildStyleInsights({
  ratings: spikyPattern,
  styles: spikyEngine.styles,
  scenarioTotals: spikyEngine.scenarioTotals,
  top: spikyEngine.top,
  learning: { learn: ["a", "b", "c"], keep: ["a", "b", "c"], stop: ["a", "b", "c"] },
});
check(
  "identical totals + different statements => different report text",
  flatIns.patterns[2].observed !== spikyIns.patterns[2].observed &&
    JSON.stringify(flatIns.themes.map((t: any) => t.mean)) !==
      JSON.stringify(spikyIns.themes.map((t: any) => t.mean))
);
check(
  "theme means differ for the control pair",
  spikyIns.rankedThemes[0].mean !== spikyIns.rankedThemes[5].mean
);

// --- 4. missing / malformed input -----------------------------------------
const emptyIns = buildStyleInsights({ ratings: {}, learning: {} });
check("handles missing ratings without throwing", emptyIns.styles.length === 4);
check("missing ratings fall back to the scale minimum", emptyIns.totalRating === 24, `${emptyIns.totalRating}`);
check("handles missing reflections", emptyIns.reflections.sections.length === 3);

console.log("\n==================================================");
console.log(`Summary: ${pass} passed, ${fail} failed`);
console.log("==================================================");
if (fail > 0) {
  console.error("\nFailures:");
  for (const f of failures.slice(0, 40)) console.error(`  ✗ ${f}`);
  if (failures.length > 40) console.error(`  … and ${failures.length - 40} more`);
  process.exit(1);
}
process.exit(0);

// Marks this file as a module so its top-level declarations do not collide
// with the other check script in the same folder.
export {};
