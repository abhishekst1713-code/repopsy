// Prints the full generated report text for one preview profile, so the prose
// can be read and judged outside the page layout.
// Run with: npx tsx scripts/dump-report.ts <case>   (see previewProfiles.ts)

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
const Module = require("module");
const orig = Module.prototype.require;
Module.prototype.require = function (id: string, ...a: any[]) {
  if (id === "server-only") return {};
  return orig.apply(this, [id, ...a]);
};

const { buildPersonalityAnalysis } = require("../lib/personality/insights");
const { scorePersonalityResponses } = require("../lib/personality/scoring");
const { PREVIEW_PROFILES, responsesFor } = require("../lib/personality/previewProfiles");

const key = process.argv[2] || "mixed";
const p = PREVIEW_PROFILES[key];
if (!p) {
  console.error(`unknown case "${key}" — try: ${Object.keys(PREVIEW_PROFILES).join(", ")}`);
  process.exit(1);
}
const responses = responsesFor(p.agree);
const s = scorePersonalityResponses({ responses });
const a = buildPersonalityAnalysis({ responses }, s.percentages);

const pc = (c: "A" | "B" | "C") => `${a.traits[c].raw}/${a.traits[c].max} = ${Math.round(a.traits[c].pct)}%`;
console.log(`### ${key} — ${p.fullName}`);
console.log(`A ${pc("A")} | B ${pc("B")} | C ${pc("C")}`);
console.log(`SHAPE: ${a.shapeText}`);
console.log(`\nHEADLINE: ${a.summary.headline}`);
console.log(`\nOVERVIEW: ${a.summary.overview}`);
console.log(`\nINTERACTION: ${a.summary.interaction}`);
console.log(`\nDISTINCTIVE:`);
a.summary.distinctive.forEach((d: any) => console.log(`  [${d.id}] ${d.claim}`));
console.log(`\nSUMMARY STRENGTHS:`);
a.summary.strengths.forEach((x: any) => console.log(`  ${x.title} — ${x.text}`));
console.log(`\nSUMMARY TRADE-OFFS:`);
a.summary.tradeoffs.forEach((x: any) => console.log(`  ${x.title} — ${x.text}`));
console.log(`\nINTERPERSONAL: ${a.summary.interpersonal}`);
console.log(`\nTOP PRIORITY: ${a.summary.priority}`);

console.log(`\n--- DOMAINS (${a.domains.length}) ---`);
a.domains.forEach((d: any) => {
  console.log(`\n## ${d.title}  [intensity ${(d.intensity * 100).toFixed(0)}%]`);
  console.log(`   ${d.lede}`);
  d.signals.forEach((sg: any) => console.log(`   . (${sg.confidence}; ${sg.ids.join(",")}) ${sg.text}`));
});

console.log(`\n--- VALUES / OUTLOOK ---`);
a.values.forEach((v: any) => console.log(`\n## ${v.label} [${v.endorsed.length}/${v.ids.length}]\n   ${v.reading}`));

console.log(
  `\n--- FINDINGS: ${a.strengths.length} strengths / ${a.blindSpots.length} blind spots / ${a.tensions.length} tensions ---`
);
[...a.strengths, ...a.blindSpots, ...a.tensions].forEach((f: any) => {
  console.log(`\n## [${f.kind}/${f.confidence}] ${f.title}`);
  console.log(`   EVIDENCE:    ${f.evidence}`);
  console.log(`   READING:     ${f.interpretation}`);
  console.log(`   ALTERNATIVE: ${f.alternative}`);
  console.log(`   IMPLICATION: ${f.implication}`);
  if (f.whereItHelps) console.log(`   WHERE:       ${f.whereItHelps}`);
  console.log(`   ASK:         ${f.reflection}`);
});

console.log(`\n--- PRIORITIES ---`);
a.priorities.forEach((pr: any, i: number) => {
  console.log(`\n${i + 1}. ${pr.title}  (${pr.confidence}; ids ${pr.ids.join(",") || "—"})`);
  console.log(`   ${pr.rationale}`);
  pr.practices.forEach((x: string) => console.log(`   - ${x}`));
  console.log(`   INDICATOR: ${pr.indicator}`);
});

console.log(`\n--- 30-DAY ROADMAP ---`);
a.roadmap.forEach((w: any) => {
  console.log(`\nWeek ${w.week}: ${w.focus}`);
  w.actions.forEach((x: string) => console.log(`   - ${x}`));
  console.log(`   > ${w.indicator}`);
});

console.log(`\n--- SCENARIOS ---`);
a.scenarios.forEach((sc: any) =>
  console.log(`\n## ${sc.title}\n   SETUP:   ${sc.setup}\n   LIKELY:  ${sc.likely}\n   INSTEAD: ${sc.tryInstead}`)
);

console.log(`\n--- REFLECTION QUESTIONS ---`);
a.reflections.forEach((r: string) => console.log(`   ? ${r}`));

console.log(`\nCITED: ${a.citedIds.length} of 73 statements`);

// Standalone CJS script: this marks the file as a module so its top-level
// declarations do not collide with the other scripts under tsc.
export {};
