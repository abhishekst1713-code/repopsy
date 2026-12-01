// Influencing Tactics — report analysis checks.
// Run with: npx tsx scripts/check-analysis.ts
//
// Every figure the redesigned middle pages print is recomputed here from the
// raw answer arrays, independently of lib/influencing/analysis.ts, and the two
// are compared. The script also asserts that the legacy scoring module is
// untouched, that narratives differ between respondents, and that no forbidden
// claim-words reach the page.

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */

const Module = require("module");
const originalRequire = Module.prototype.require;
Module.prototype.require = function (id: string, ...args: any[]) {
  if (id === "server-only") return {};
  return originalRequire.apply(this, [id, ...args]);
};
try {
  const resolved = require.resolve("server-only");
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: {} } as any;
} catch {}

const { buildInfluencingAnalysis, REFERENCE_BANDS, deriveReferenceBands } = require("../lib/influencing/analysis");
const { scoreInfluencingResponses } = require("../lib/influencing/scoring");
const { TACTIC_ORDER, TACTIC_GROUPS } = require("../lib/influencing/groups");
const { INFLUENCING_STATEMENTS } = require("../lib/influencing/questions");
const { PREVIEW_PROFILES } = require("../lib/influencing/previewProfiles");

let pass = 0;
let fail = 0;
const failures: string[] = [];

function check(name: string, cond: boolean, detail = "") {
  if (cond) {
    pass++;
  } else {
    fail++;
    failures.push(`${name}${detail ? ` — ${detail}` : ""}`);
  }
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const NO_LEGACY = { highestI: null, highestII: null, lowestI: null, lowestII: null, flexI: 0, flexII: 0 };

// ---------------------------------------------------------------------------
console.log("1. Instrument structure\n");

const total = TACTIC_ORDER.reduce((s: number, g: string) => s + TACTIC_GROUPS[g].length, 0);
check("all 33 statements are mapped exactly once", total === 33, `got ${total}`);
const seen = new Set<number>();
let dupes = 0;
for (const g of TACTIC_ORDER) for (const q of TACTIC_GROUPS[g]) { if (seen.has(q)) dupes++; seen.add(q); }
check("no statement belongs to two tactics", dupes === 0, `${dupes} duplicates`);
check("statement text present for all 33", INFLUENCING_STATEMENTS.length === 33 && INFLUENCING_STATEMENTS.every((t: string) => t && t.length > 20));

// Reference bands must match the dotted lines on the instrument's profile sheet.
const EXPECTED_BANDS: Record<string, { high: number; low: number }> = {
  Friendliness: { high: 18, low: 14 },
  Bargaining: { high: 12, low: 8.5 },
  Reason: { high: 15, low: 12 },
  Assertiveness: { high: 18, low: 14.5 },
  Sanctions: { high: 7.5, low: 5.5 },
  HigherAuthority: { high: 7.5, low: 5.5 },
  Coalition: { high: 6, low: 3.5 },
};
for (const g of TACTIC_ORDER) {
  const got = deriveReferenceBands(g);
  const want = EXPECTED_BANDS[g];
  check(
    `reference band for ${g} derived from the profile sheet`,
    got.high === want.high && got.low === want.low,
    `got ${got.high}/${got.low}, expected ${want.high}/${want.low}`
  );
  check(`${g} band cut-points sit inside its possible range`, want.low >= TACTIC_GROUPS[g].length && want.high <= TACTIC_GROUPS[g].length * 5);
}

// ---------------------------------------------------------------------------
console.log("\n2. Arithmetic, recomputed independently for every preview profile\n");

const keys = Object.keys(PREVIEW_PROFILES);
for (const k of keys) {
  const p = PREVIEW_PROFILES[k];
  const a = buildInfluencingAnalysis({ I: p.I, II: p.II }, NO_LEGACY);

  for (const g of TACTIC_ORDER) {
    const qs: number[] = TACTIC_GROUPS[g];
    const vI = qs.map((q) => p.I[q - 1]).filter((v: any) => Number.isInteger(v));
    const vII = qs.map((q) => p.II[q - 1]).filter((v: any) => Number.isInteger(v));
    const rawI = vI.reduce((s: number, v: number) => s + v, 0);
    const rawII = vII.reduce((s: number, v: number) => s + v, 0);
    const meanI = round2(vI.length ? rawI / vI.length : 0);
    const meanII = round2(vII.length ? rawII / vII.length : 0);
    const t = a.byKey[g];
    check(`[${k}] ${g} raw I`, t.rawI === rawI, `${t.rawI} vs ${rawI}`);
    check(`[${k}] ${g} raw II`, t.rawII === rawII, `${t.rawII} vs ${rawII}`);
    check(`[${k}] ${g} mean I`, t.meanI === meanI, `${t.meanI} vs ${meanI}`);
    check(`[${k}] ${g} mean II`, t.meanII === meanII, `${t.meanII} vs ${meanII}`);
    check(`[${k}] ${g} delta`, t.deltaMean === round2(meanII - meanI));
    check(`[${k}] ${g} max`, t.maxRaw === qs.length * 5);
    check(`[${k}] ${g} mean is within scale`, t.meanI >= 1 && t.meanI <= 5 && t.meanII >= 1 && t.meanII <= 5, `${t.meanI}/${t.meanII}`);
    // Missing ratings must be excluded, never counted as zero.
    check(`[${k}] ${g} mean excludes missing ratings`, vI.length === 0 || t.meanI === round2(rawI / vI.length));
  }

  // Ranking: competition ranks on mean, ties sharing a rank.
  const sortedI = TACTIC_ORDER.map((g: string) => a.byKey[g]).sort((x: any, y: any) => y.meanI - x.meanI);
  let expectedRank = 1;
  for (let i = 0; i < sortedI.length; i++) {
    if (i > 0 && sortedI[i].meanI !== sortedI[i - 1].meanI) expectedRank = i + 1;
    check(`[${k}] rank I for ${sortedI[i].key}`, sortedI[i].rankI === expectedRank, `${sortedI[i].rankI} vs ${expectedRank}`);
  }
  check(`[${k}] leadI is rank 1 and highest mean`, a.leadI.every((t: any) => t.rankI === 1 && t.meanI === sortedI[0].meanI));
  check(`[${k}] tie flag matches an actual tie`, a.leadI.length > 1 ? a.leadI.every((t: any) => t.tiedI) : true);

  // Derived indices.
  const press = round2((a.byKey.Assertiveness.meanI + a.byKey.Sanctions.meanI + a.byKey.HigherAuthority.meanI) / 3);
  check(`[${k}] pressure index I`, a.pressureI === press, `${a.pressureI} vs ${press}`);
  const breadth = TACTIC_ORDER.filter((g: string) => a.byKey[g].meanI >= 3).length;
  check(`[${k}] breadth I`, a.breadthI === breadth);
  const means = TACTIC_ORDER.map((g: string) => a.byKey[g].meanI);
  check(`[${k}] range I`, a.rangeI === round2(Math.max(...means) - Math.min(...means)));

  // Evidence traceability: every quoted statement must exist, be in the tactic
  // it is cited under, and carry the rating the report prints.
  for (const f of a.findings) {
    for (const e of f.evidence) {
      check(`[${k}] evidence Q${e.q} text matches the instrument`, e.text === INFLUENCING_STATEMENTS[e.q - 1]);
      check(`[${k}] evidence Q${e.q} rI matches the answer sheet`, e.rI === (p.I[e.q - 1] ?? 0), `${e.rI} vs ${p.I[e.q - 1]}`);
      check(`[${k}] evidence Q${e.q} rII matches the answer sheet`, e.rII === (p.II[e.q - 1] ?? 0));
    }
    check(`[${k}] finding "${f.id}" cites at least one statement`, f.evidence.length >= 1);
    for (const field of ["observation", "interpretation", "implication", "uncertainty", "application"]) {
      check(`[${k}] finding "${f.id}" has ${field}`, typeof (f as any)[field] === "string" && (f as any)[field].length > 20);
    }
  }

  // Missing data must be surfaced, not silently absorbed.
  const missing = p.I.filter((v: any) => v === null).length + p.II.filter((v: any) => v === null).length;
  check(`[${k}] missing ratings reported`, missing === 0 ? a.dataQuality.complete : !a.dataQuality.complete && a.dataQuality.cautions.length > 0);

  // Development target must never be a coercive tactic.
  check(`[${k}] development priority is not Sanctions`, a.development.priorityTactic.key !== "Sanctions", a.development.priorityTactic.key);
  check(`[${k}] roadmap has 4 weeks with an indicator each`, a.development.roadmap.length === 4 && a.development.roadmap.every((w: any) => w.action.length > 20 && w.indicator.length > 10));
  check(`[${k}] no unsubstituted placeholders`, !JSON.stringify(a.development).includes("{lead"));
  check(`[${k}] two or three scenarios produced`, a.scenarios.length >= 2 && a.scenarios.length <= 3 && a.scenarios.every((s: any) => s.evidenceNote.length > 20));
}

// ---------------------------------------------------------------------------
console.log("\n3. Legacy scoring is untouched\n");

for (const k of keys) {
  const p = PREVIEW_PROFILES[k];
  if (p.I.includes(null) || p.II.includes(null)) continue; // scoring rejects gaps by design
  const legacy = scoreInfluencingResponses({ I: p.I, II: p.II });
  const a = buildInfluencingAnalysis({ I: p.I, II: p.II }, NO_LEGACY);
  for (const g of TACTIC_ORDER) {
    check(`[${k}] ${g} raw I matches the stored scoring`, legacy.totalsI[g] === a.byKey[g].rawI, `${legacy.totalsI[g]} vs ${a.byKey[g].rawI}`);
    check(`[${k}] ${g} raw II matches the stored scoring`, legacy.totalsII[g] === a.byKey[g].rawII);
  }
}
// scoring.ts must still reject an incomplete sheet exactly as before.
let threw = false;
try { scoreInfluencingResponses({ I: Array(33).fill(3), II: PREVIEW_PROFILES.missing.II }); } catch { threw = true; }
check("stored scoring still rejects incomplete answers", threw);
// ...while the report survives them.
let survived = true;
try { buildInfluencingAnalysis({ I: PREVIEW_PROFILES.missing.I, II: PREVIEW_PROFILES.missing.II }, NO_LEGACY); } catch { survived = false; }
check("report analysis survives incomplete answers", survived);
let survivedEmpty = true;
try {
  const a = buildInfluencingAnalysis(undefined, NO_LEGACY);
  survivedEmpty = a.dataQuality.cautions.length > 0;
} catch { survivedEmpty = false; }
check("report analysis survives entirely absent answers", survivedEmpty);

// ---------------------------------------------------------------------------
console.log("\n4. Different answers produce different analysis\n");

const narratives = new Map<string, string>();
for (const k of keys) {
  const p = PREVIEW_PROFILES[k];
  const a = buildInfluencingAnalysis({ I: p.I, II: p.II }, NO_LEGACY);
  narratives.set(k, JSON.stringify([a.summary, a.findings.map((f: any) => f.observation), a.development.watchFor]));
}
const uniq = new Set(narratives.values());
check("every preview profile gets a distinct narrative", uniq.size === keys.length, `${uniq.size} distinct of ${keys.length}`);

// Same leading tactic, different answers, must still differ.
const base = PREVIEW_PROFILES.sameLead;
const variantI = base.I.slice();
variantI[6] = 5; variantI[12] = 5; variantI[14] = 4; // raise Sanctions, keep Friendliness leading
const v1 = buildInfluencingAnalysis({ I: base.I, II: base.II }, NO_LEGACY);
const v2 = buildInfluencingAnalysis({ I: variantI, II: base.II }, NO_LEGACY);
check("same leading tactic, different answers -> same lead", v1.leadI[0].key === v2.leadI[0].key, `${v1.leadI[0].key} vs ${v2.leadI[0].key}`);
check(
  "same leading tactic, different answers -> different analysis",
  JSON.stringify(v1.summary) !== JSON.stringify(v2.summary) || JSON.stringify(v1.development.watchFor) !== JSON.stringify(v2.development.watchFor)
);

// One rating changed must move the figure it feeds.
const tweaked = base.I.slice();
tweaked[2] = (base.I[2] as number) === 5 ? 1 : 5; // Q3, Reason
const vT = buildInfluencingAnalysis({ I: tweaked, II: base.II }, NO_LEGACY);
check("changing one rating changes that tactic's mean", vT.byKey.Reason.meanI !== v1.byKey.Reason.meanI);
check("changing one rating leaves other tactics alone", vT.byKey.Sanctions.meanI === v1.byKey.Sanctions.meanI);

// Determinism.
const d1 = JSON.stringify(buildInfluencingAnalysis({ I: base.I, II: base.II }, NO_LEGACY));
const d2 = JSON.stringify(buildInfluencingAnalysis({ I: base.I, II: base.II }, NO_LEGACY));
check("analysis is deterministic", d1 === d2);

// ---------------------------------------------------------------------------
console.log("\n5. No fabricated claims reach the page\n");

// Words that would imply a benchmark, a statistical test or a diagnosis.
const BANNED = [
  /\bpercentile\b/i,
  /\bbenchmark/i,
  /\bnorm(ed|ative) sample\b/i,
  /\bstatistically significant\b/i,
  /\bp\s*[<=]\s*0?\.\d/i,
  /\bpersonality (type|trait)\b/i,
  /\byou are (an?|the) \w+ (type|personality)\b/i,
  /\bproves?\b/i,
  /\bclearly shows that you\b/i,
  /\bmanipulative\b/i,
  /\bbull(y|ying)\b/i,
  /\btoxic\b/i,
  /\bbetter than (most|average)\b/i,
  /\babove average\b/i,
  /\bIQ\b/,
];
for (const k of keys) {
  const p = PREVIEW_PROFILES[k];
  const a = buildInfluencingAnalysis({ I: p.I, II: p.II }, NO_LEGACY);
  const text = JSON.stringify([a.summary, a.findings, a.development, a.scenarios, a.dataQuality]);
  for (const re of BANNED) {
    check(`[${k}] narrative avoids ${re}`, !re.test(text), (text.match(re) || [""])[0]);
  }
  // Every number printed in the summary must be one that appears in the data.
  const nums = (JSON.stringify(a.summary).match(/\d+\.\d\d/g) || []).map(Number);
  const legit = new Set<number>();
  for (const g of TACTIC_ORDER) {
    legit.add(a.byKey[g].meanI); legit.add(a.byKey[g].meanII);
    legit.add(Math.abs(a.byKey[g].deltaMean)); legit.add(a.byKey[g].resolution);
  }
  legit.add(a.rangeI); legit.add(a.rangeII); legit.add(a.pressureI); legit.add(a.pressureII);
  legit.add(a.persuasionI); legit.add(a.persuasionII); legit.add(Math.abs(a.pressureDelta));
  legit.add(a.overallMeanI); legit.add(a.overallMeanII); legit.add(3.0);
  for (const g of TACTIC_ORDER) {
    for (const h of TACTIC_ORDER) legit.add(round2(Math.abs(a.byKey[g].meanI - a.byKey[h].meanI)));
  }
  const stray = nums.filter((n) => ![...legit].some((l) => Math.abs(l - n) < 0.005));
  check(`[${k}] every decimal in the summary traces to the data`, stray.length === 0, `stray: ${stray.join(", ")}`);
}

// Sanctions must never be framed as a strength or a development target.
for (const k of keys) {
  const p = PREVIEW_PROFILES[k];
  const a = buildInfluencingAnalysis({ I: p.I, II: p.II }, NO_LEGACY);
  check(`[${k}] Sanctions never named as the potential strength`, !/^Sanctions/.test(a.summary.strength), a.summary.strength.slice(0, 40));
  check(`[${k}] development priority never Sanctions`, !/^Sanctions —/.test(a.summary.developmentPriority));
}

// ---------------------------------------------------------------------------
console.log(`\nResults: ${pass} passed, ${fail} failed\n`);
if (fail > 0) {
  for (const f of failures.slice(0, 40)) console.error(`  ✗ ${f}`);
  if (failures.length > 40) console.error(`  … and ${failures.length - 40} more`);
  process.exit(1);
}
console.log("All analysis checks passed.");

export {};
