// scripts/check-analysis.ts — verification for the redesigned report's
// analysis engine. Run with: npx tsx scripts/check-analysis.ts
//
// This checks the analysis independently of the code that produced it: every
// count quoted in the report is recomputed here straight from the 12 answer
// letters and the answer key, and compared. It also pins the analysis against
// lib/negotiation/scoring.ts, which is the module the submit route writes to
// the database, so a drift between what is stored and what is shown fails.

// Mock server-only before importing the modules under test.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Module = require("module");
const originalRequire = Module.prototype.require;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
Module.prototype.require = function (id: string, ...args: any[]) {
  if (id === "server-only") return {};
  return originalRequire.apply(this, [id, ...args]);
};

/* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any */
const { buildNegotiationAnalysis } = require("../lib/negotiation/analysis");
const { scoreNegotiationResponses } = require("../lib/negotiation/scoring");
const { ROW_COLUMNS, COLUMN_STYLES } = require("../lib/negotiation/scoreKey");
const { OPTION_META, POSTURE_ORDER, DIVERGENT_OPTIONS } = require("../lib/negotiation/optionMeta");
const { NEGOTIATION_SITUATIONS } = require("../lib/negotiation/situations");
const { PREVIEW_CASES, toAnswers } = require("../lib/negotiation/previewCases");
/* eslint-enable @typescript-eslint/no-require-imports */

const STYLES = ["B", "C", "A", "N"] as const;
type Style = (typeof STYLES)[number];

let failures = 0;
let checks = 0;

function check(cond: boolean, label: string, detail = "") {
  checks++;
  if (!cond) {
    failures++;
    console.error(`  FAIL  ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

/** Recomputes everything the report quotes, straight from the letters. */
function independent(letters: string) {
  const scores: Record<Style, number> = { B: 0, C: 0, A: 0, N: 0 };
  const postures: Record<string, number> = { hold: 0, claim: 0, trade: 0, concede: 0, defer: 0 };
  const styleSits: Record<Style, number[]> = { B: [], C: [], A: [], N: [] };
  const postureSits: Record<string, number[]> = { hold: [], claim: [], trade: [], concede: [], defer: [] };
  let divergent = 0;

  for (let sid = 1; sid <= 12; sid++) {
    const L = letters[sid - 1];
    const style = COLUMN_STYLES[ROW_COLUMNS[sid].indexOf(L)] as Style;
    scores[style]++;
    styleSits[style].push(sid);
    const p = OPTION_META[sid][L].posture;
    postures[p]++;
    postureSits[p].push(sid);
    if (DIVERGENT_OPTIONS.some((d: any) => d.sid === sid && d.letter === L)) divergent++;
  }
  const moved = postures.claim + postures.trade + postures.concede;
  const priced = postures.claim + postures.trade;
  const max = Math.max(...STYLES.map((s) => scores[s]));
  const min = Math.min(...STYLES.map((s) => scores[s]));
  return { scores, postures, styleSits, postureSits, moved, priced, max, min, divergent };
}

function sameNums(a: number[], b: number[]) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Pulls every "Situation N" / "Situations N, M and K" reference out of text. */
function citedSituations(text: string): number[] {
  const out: number[] = [];
  const re = /Situations?\s+((?:\d+(?:,\s*)?(?:\s*and\s*)?)+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    for (const n of m[1].matchAll(/\d+/g)) out.push(Number(n[0]));
  }
  return out;
}

function verify(name: string, letters: string, verbose: boolean) {
  const answers = toAnswers(letters);
  const scored = scoreNegotiationResponses(answers);
  const a = buildNegotiationAnalysis(answers, { scores: scored.scores });
  const exp = independent(letters);

  if (!a) {
    check(false, `${name}: analysis returned null for a complete sheet`);
    return;
  }

  // --- scores agree with both the independent count and scoring.ts ---
  for (const s of STYLES) {
    check(a.scores[s] === exp.scores[s], `${name}: score ${s}`, `report ${a.scores[s]} vs recount ${exp.scores[s]}`);
    check(scored.scores[s] === exp.scores[s], `${name}: scoring.ts score ${s}`, `${scored.scores[s]} vs ${exp.scores[s]}`);
  }
  const sum = STYLES.reduce((t, s) => t + a.scores[s], 0);
  check(sum === 12, `${name}: scores sum to 12`, `got ${sum}`);
  check(!a.storedMismatch, `${name}: no stored/recomputed mismatch`);

  // --- dominant style and tie handling match scoring.ts ---
  check(
    sameNums(a.topStyles.map((c: Style) => STYLES.indexOf(c)), scored.topStyles.map((c: Style) => STYLES.indexOf(c))),
    `${name}: topStyles match scoring.ts`,
    `${a.topStyles} vs ${scored.topStyles}`
  );
  check(a.primary === scored.primaryCode, `${name}: primary matches scoring.ts`, `${a.primary} vs ${scored.primaryCode}`);
  check(a.isTie === (scored.topStyles.length > 1), `${name}: isTie flag`, `${a.isTie} vs ${scored.topStyles.length} top styles`);
  check(a.maxScore === exp.max, `${name}: maxScore`);
  check(a.minScore === exp.min, `${name}: minScore`);
  check(a.spread === exp.max - exp.min, `${name}: spread`);
  if (a.secondary !== null) {
    check(a.scores[a.secondary] < a.maxScore, `${name}: secondary scores below the top`);
  } else {
    check(a.topStyles.length === 4, `${name}: null secondary only on a four-way tie`);
  }

  // --- style rows: ranks, shares, evidence ---
  for (const row of a.styleRows) {
    const code = row.code as Style;
    const expRank = STYLES.filter((o) => exp.scores[o] > exp.scores[code]).length + 1;
    check(row.rank === expRank, `${name}: rank for ${code}`, `${row.rank} vs ${expRank}`);
    check(row.score === exp.scores[code], `${name}: styleRow score ${code}`);
    check(row.share === Math.round((exp.scores[code] / 12) * 100), `${name}: share ${code}`);
    check(sameNums(row.situations, exp.styleSits[code]), `${name}: situations for ${code}`, `${row.situations} vs ${exp.styleSits[code]}`);
    check(row.evidence.length === row.score, `${name}: evidence count for ${row.code}`);
    check(row.isTop === (row.score === exp.max), `${name}: isTop for ${row.code}`);
    for (const e of row.evidence) {
      check(e.style === row.code, `${name}: evidence row ${e.sid} filed under ${row.code}`);
    }
  }
  check(a.styleRows.length === 4, `${name}: four style rows`);
  check(
    sameNums(a.absent.map((c: Style) => exp.scores[c]), a.absent.map(() => 0)),
    `${name}: absent styles really scored 0`
  );
  check(
    a.absent.length === STYLES.filter((s) => exp.scores[s] === 0).length,
    `${name}: absent count`
  );

  // --- choices: every row traceable to the real situation and option ---
  check(a.choices.length === 12, `${name}: twelve choice rows`);
  for (const c of a.choices) {
    const sit = NEGOTIATION_SITUATIONS.find((s: any) => s.id === c.sid);
    check(!!sit, `${name}: choice ${c.sid} maps to a real situation`);
    check(c.letter === letters[c.sid - 1], `${name}: choice ${c.sid} letter`);
    check(c.optionText === sit.options[c.letter], `${name}: choice ${c.sid} quotes the real option text`);
    check(c.scenario === sit.text, `${name}: choice ${c.sid} quotes the real scenario`);
    check(c.style === COLUMN_STYLES[ROW_COLUMNS[c.sid].indexOf(c.letter)], `${name}: choice ${c.sid} style`);
    check(c.column === ROW_COLUMNS[c.sid].indexOf(c.letter) + 1, `${name}: choice ${c.sid} column`);
    check(c.posture === OPTION_META[c.sid][c.letter].posture, `${name}: choice ${c.sid} posture`);
    check(c.does === OPTION_META[c.sid][c.letter].does, `${name}: choice ${c.sid} reading`);
    check(!!c.does && c.does.length > 10, `${name}: choice ${c.sid} has a reading`);
  }

  // --- postures ---
  const pSum = a.postureRows.reduce((t: number, p: any) => t + p.count, 0);
  check(pSum === 12, `${name}: posture counts sum to 12`, `got ${pSum}`);
  check(a.postureRows.length === POSTURE_ORDER.length, `${name}: all postures listed`);
  for (const p of a.postureRows) {
    check(p.count === exp.postures[p.key], `${name}: posture count ${p.key}`, `${p.count} vs ${exp.postures[p.key]}`);
    check(sameNums(p.situations, exp.postureSits[p.key]), `${name}: posture situations ${p.key}`);
  }
  check(a.movedCount === exp.moved, `${name}: movedCount`, `${a.movedCount} vs ${exp.moved}`);
  check(a.pricedCount === exp.priced, `${name}: pricedCount`, `${a.pricedCount} vs ${exp.priced}`);
  check(a.pricedCount <= a.movedCount, `${name}: priced <= moved`);
  const leadMax = Math.max(...a.postureRows.map((p: any) => p.count));
  check(a.leadPostures.every((p: any) => p.count === leadMax), `${name}: leadPostures all at the max`);
  check(a.unusedPostures.every((p: any) => p.count === 0), `${name}: unusedPostures really unused`);

  // --- divergences ---
  check(a.divergentChoices.length === exp.divergent, `${name}: divergent choice count`, `${a.divergentChoices.length} vs ${exp.divergent}`);
  for (const d of a.divergentChoices) {
    check(d.divergenceNote !== null, `${name}: divergent choice ${d.sid} carries a note`);
  }

  // --- narrative integrity: no empty text, no template leakage ---
  const texts: string[] = [
    a.headline,
    a.scoreLine,
    a.shapeLine,
    a.priority.title,
    a.priority.why,
    a.priority.firstStep,
    ...a.findings.flatMap((f: any) => [f.label, f.text]),
    ...a.strengths,
    ...a.tradeoffs,
    ...a.implications.map((i: any) => i.text),
    ...a.patterns.flatMap((p: any) => [p.title, p.observation, p.reading, p.alternative, p.question]),
    ...a.scenarios.flatMap((s: any) => [s.setting, s.prepare, s.say]),
    ...a.techniques.map((t: any) => t.text),
    ...a.weeks.flatMap((w: any) => [w.focus, w.indicator, ...w.actions]),
    ...a.reflection,
    ...a.scoringNotes.map((n: any) => n.text),
    a.underPressure,
    ...a.perception,
    ...a.workingWithYou,
    ...a.dimensions.flatMap((d: any) => [d.name, d.left, d.right, d.reading]),
    ...a.styleRows.flatMap((r: any) => [r.band.label, r.bandNarrative]),
  ];
  for (const t of texts) {
    check(typeof t === "string" && t.trim().length > 0, `${name}: no empty narrative string`);
    check(!/undefined|NaN|\[object|\$\{/.test(t), `${name}: no template leakage`, t.slice(0, 90));
    check(!/\bnone\b\)/.test(t), `${name}: no empty situation list rendered as "none)"`, t.slice(0, 120));
  }

  // --- every situation number the narrative cites is a real situation ---
  for (const t of texts) {
    for (const n of citedSituations(t)) {
      check(n >= 1 && n <= 12, `${name}: cited situation in range`, `cited ${n} in "${t.slice(0, 70)}"`);
    }
  }

  // --- bands and continua ---
  check(a.styleRows.length === 4, `${name}: four style rows`);
  for (const r of a.styleRows) {
    const expected =
      r.score === 0 ? 0 : r.score <= 2 ? 1 : r.score <= 4 ? 2 : r.score <= 6 ? 3 : 4;
    check(r.band.level === expected, `${name}: band level for ${r.code}`, `${r.band.level} vs ${expected} at score ${r.score}`);
  }
  // A higher score must never land in a lower band than a lower score.
  const ordered = [...a.styleRows].sort((x: any, y: any) => x.score - y.score);
  for (let i = 1; i < ordered.length; i++) {
    check(ordered[i].band.level >= ordered[i - 1].band.level, `${name}: bands rise with score`);
  }
  check(a.dimensions.length === 4, `${name}: four behavioural continua`, `got ${a.dimensions.length}`);
  for (const d of a.dimensions) {
    check(
      Number.isInteger(d.position) && d.position >= 0 && d.position <= 100,
      `${name}: continuum ${d.name} position in range`,
      `${d.position}`
    );
  }
  check(a.perception.length === 3, `${name}: three perception lines`);
  check(a.workingWithYou.length === 3, `${name}: three counterpart notes`);

  // --- pattern evidence points at situations that exist ---
  check(a.patterns.length >= 4, `${name}: at least four patterns`, `got ${a.patterns.length}`);
  for (const p of a.patterns) {
    for (const sid of p.evidence) {
      check(sid >= 1 && sid <= 12, `${name}: pattern evidence in range`);
    }
  }

  // --- plan shape ---
  check(a.weeks.length === 4, `${name}: four-week roadmap`);
  check(a.scenarios.length === 3, `${name}: three scenarios`);
  check(a.techniques.length === 4, `${name}: four techniques`);
  check(a.strengths.length >= 1, `${name}: at least one strength`);
  check(a.tradeoffs.length >= 1, `${name}: at least one trade-off`);
  check(a.reflection.length >= 3, `${name}: at least three reflection questions`);
  check(a.scoringNotes.length >= 5, `${name}: scoring notes present`);
  for (const w of a.weeks) check(w.actions.length >= 2, `${name}: ${w.week} has actions`);

  if (verbose) {
    const sc = STYLES.map((s) => `${s}${a.scores[s]}`).join(" ");
    const po = a.postureRows.map((p: any) => `${p.label[0]}${p.count}`).join(" ");
    console.log(
      `  ${name.padEnd(16)} ${letters}  ${sc}  [${po}]  ${a.isTie ? "TIE" : "   "}  priority: ${a.priority.title}`
    );
  }
  return a;
}

/* ------------------------------------------------------------------ */

console.log("\n=== Named preview cases ===");
const seen = new Map<string, string[]>();
for (const key of Object.keys(PREVIEW_CASES)) {
  const c = PREVIEW_CASES[key];
  check(c.letters.length === 12, `${key}: twelve letters`);
  const a = verify(key, c.letters, true);
  if (a) {
    const arr = seen.get(a.priority.title) || [];
    arr.push(key);
    seen.set(a.priority.title, arr);
  }
}

console.log("\n=== Priority branches covered ===");
for (const [title, keys] of seen) console.log(`  ${title}  <- ${keys.join(", ")}`);
check(seen.size >= 5, "preview cases cover at least five priority branches", `covered ${seen.size}`);

console.log("\n=== Identical totals from different answers ===");
{
  const A = buildNegotiationAnalysis(toAnswers(PREVIEW_CASES.tieFourA.letters), null);
  const B = buildNegotiationAnalysis(toAnswers(PREVIEW_CASES.tieFourB.letters), null);
  check(
    STYLES.every((s) => A.scores[s] === B.scores[s]),
    "sheets A and B really do score the same"
  );
  check(A.priority.title !== B.priority.title, "same totals, different development priority");
  check(
    A.dimensions.some((d: any, i: number) => d.position !== B.dimensions[i].position),
    "same totals, different behavioural continua"
  );
  check(
    A.patterns[0].observation !== B.patterns[0].observation,
    "same totals, different leading-response pattern"
  );
  console.log(`  A: ${STYLES.map((s) => `${s}${A.scores[s]}`).join(" ")} -> ${A.priority.title}`);
  console.log(`  B: ${STYLES.map((s) => `${s}${B.scores[s]}`).join(" ")} -> ${B.priority.title}`);
}

console.log("\n=== Malformed input is refused ===");
check(buildNegotiationAnalysis({}, null) === null, "empty answers -> null");
check(buildNegotiationAnalysis({ 1: "A" }, null) === null, "partial answers -> null");
check(buildNegotiationAnalysis(toAnswers("AAAAAAAAAAA" + "E"), null) === null, "invalid letter -> null");
check(buildNegotiationAnalysis(null, null) === null, "null answers -> null");
check(buildNegotiationAnalysis(toAnswers("aabbccddaabb"), null) !== null, "lowercase accepted");

console.log("\n=== Random sweep (deterministic) ===");
{
  let seed = 20261029;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const L4 = ["A", "B", "C", "D"];
  const N = 25000;
  const branches = new Set<string>();
  for (let i = 0; i < N; i++) {
    let letters = "";
    for (let j = 0; j < 12; j++) letters += L4[Math.floor(rnd() * 4)];
    const a = verify(`rand#${i}`, letters, false);
    if (a) branches.add(a.priority.title);
    if (failures > 0) {
      console.error(`  stopped at sheet ${letters}`);
      break;
    }
  }
  console.log(`  ${N} sheets checked; ${branches.size} distinct priorities reached`);
  check(branches.size === 6, "random sweep reaches all six priority branches", `got ${branches.size}`);
}

console.log(`\n${failures === 0 ? "PASS" : "FAIL"} — ${checks - failures}/${checks} checks passed`);
process.exit(failures === 0 ? 0 : 1);

export {};
