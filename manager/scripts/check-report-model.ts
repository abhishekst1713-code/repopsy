// Report-model verification.
// Run with: npx tsx scripts/check-report-model.ts
//
// Independently recomputes every number the report prints and checks it against
// what buildReportModel returns, then checks the generated narrative for empty
// strings and for text repeated between sections. It does not touch scoring.

// Mock server-only before importing anything that pulls it in
const CjsModule = require("module");
const baseRequire = CjsModule.prototype.require;
CjsModule.prototype.require = function (id: string, ...args: unknown[]) {
  if (id === "server-only") return {};
  return baseRequire.apply(this, [id, ...args]);
};

const STYLE_ORDER = [
  "Deserter",
  "Missionary",
  "Autocrat",
  "Compromiser",
  "Bureaucrat",
  "Developer",
  "Benevolent Autocrat",
  "Executive",
];
const CF = [1, 2, 1, 0, 3, -1, 0, -4];

let failures = 0;
function check(label: string, ok: boolean, detail = "") {
  if (!ok) {
    failures++;
    console.error(`  FAIL  ${label}${detail ? " — " + detail : ""}`);
  }
}

function makePatterns(): { name: string; input: string }[] {
  const out: { name: string; input: string }[] = [
    { name: "all_1", input: "1".repeat(64) },
    { name: "all_2", input: "2".repeat(64) },
    { name: "alternating", input: "12".repeat(32) },
    {
      name: "rows_alt",
      input: Array.from({ length: 8 }, (_, r) => (r % 2 === 0 ? "1" : "2").repeat(8)).join(""),
    },
    {
      name: "two_way_tie",
      input: "11111222" + "11112222" + "2".repeat(48),
    },
    {
      name: "four_way_tie",
      input:
        "11112222" + "2".repeat(8) + "11112222" + "2".repeat(8) + "11222222" + "2".repeat(8) +
        "11111222" + "2".repeat(8),
    },
    {
      name: "near_miss",
      input:
        "11112222" + "11112222" + "11112222" + "11111222" + "11222222" + "11111122" + "11111222" +
        "11111111",
    },
    {
      name: "executive_max",
      input: "2".repeat(40) + "21222222" + "2".repeat(8) + "1".repeat(8),
    },
  ];
  // Deterministic pseudo-random profiles
  let seed = 20261029;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 60; i++) {
    const bias = 0.25 + (i % 7) * 0.08;
    out.push({
      name: `random_${i}`,
      input: Array.from({ length: 64 }, () => (rand() < bias ? "1" : "2")).join(""),
    });
  }
  return out;
}

async function main() {
  const { scoreManagerResponses } = await import("../lib/manager/scoring");
  const { buildReportModel } = await import("../lib/manager/reportModel");
  const { MANAGER_PAIRS } = await import("../lib/manager/questions");

  const patterns = makePatterns();
  console.log(`Verifying report model across ${patterns.length} response patterns...\n`);

  let tieCount = 0;
  const dominanceTally: Record<string, number> = {};

  for (const { name, input } of patterns) {
    const answers: Record<number, number> = {};
    for (let i = 0; i < 64; i++) answers[i + 1] = Number(input[i]);

    const scores = scoreManagerResponses(answers);
    const model = buildReportModel(scores, scores.dominant_styles);
    if (!model) {
      check(`[${name}] model built`, false);
      continue;
    }

    // --- independent recomputation from the raw answer string --------------
    const expectedRaw = STYLE_ORDER.map((_, r) =>
      input.slice(r * 8, r * 8 + 8).split("").filter((c) => c === "1").length
    );
    const expectedCol = STYLE_ORDER.map(
      (_, c) => Array.from({ length: 8 }, (_, r) => input[r * 8 + c]).filter((v) => v === "2").length
    );
    const expectedFinal = expectedRaw.map((v, i) => v + CF[i]);
    const expectedMax = Math.max(...expectedFinal);
    const expectedDominant = STYLE_ORDER.filter((_, i) => expectedFinal[i] === expectedMax);

    for (const st of model.styles) {
      const i = STYLE_ORDER.indexOf(st.name);
      check(`[${name}] ${st.name} raw`, st.raw === expectedRaw[i], `${st.raw} vs ${expectedRaw[i]}`);
      check(`[${name}] ${st.name} cf`, st.cf === CF[i], `${st.cf} vs ${CF[i]}`);
      check(
        `[${name}] ${st.name} final`,
        st.final === expectedFinal[i],
        `${st.final} vs ${expectedFinal[i]}`
      );
      check(
        `[${name}] ${st.name} column endorsements`,
        st.colEndorsed === expectedCol[i],
        `${st.colEndorsed} vs ${expectedCol[i]}`
      );
      check(
        `[${name}] ${st.name} combined`,
        st.combined === st.rowEndorsed + st.colEndorsed,
        `${st.combined}`
      );
      check(`[${name}] ${st.name} combined <= 16`, st.combined >= 0 && st.combined <= 16);
    }

    // The combined view must be ipsative: every answer credits exactly one style.
    const combinedTotal = model.styles.reduce((a, st) => a + st.combined, 0);
    check(`[${name}] combined totals sum to 64`, combinedTotal === 64, `${combinedTotal}`);

    check(
      `[${name}] dominant styles match scoring`,
      model.dominant.map((d) => d.name).sort().join("|") === expectedDominant.sort().join("|"),
      `${model.dominant.map((d) => d.name)} vs ${expectedDominant}`
    );
    check(`[${name}] maxFinal`, model.maxFinal === expectedMax, `${model.maxFinal}`);
    check(
      `[${name}] totals`,
      model.total1s + model.total2s === 64 && model.total1s === expectedRaw.reduce((a, b) => a + b, 0)
    );

    // --- quoted statements must be statements the respondent really chose ---
    for (const st of model.styles) {
      for (const ev of st.chosen) {
        const idx = ev.pair - 1;
        check(
          `[${name}] ${st.name} quote pair ${ev.pair} was chosen`,
          input[idx] === String(ev.option),
          `answer ${input[idx]}, claimed option ${ev.option}`
        );
        check(
          `[${name}] ${st.name} quote text matches pair ${ev.pair}`,
          ev.text === MANAGER_PAIRS[idx][ev.option - 1]
        );
      }
      for (const ev of st.declined) {
        check(
          `[${name}] ${st.name} declined pair ${ev.pair} was not chosen`,
          input[ev.pair - 1] !== String(ev.option)
        );
      }
    }

    // --- quadrant arithmetic ------------------------------------------------
    const quadTotal = model.quadrants.reduce((a, q) => a + q.score, 0);
    check(`[${name}] quadrants sum to 64`, quadTotal === 64, `${quadTotal}`);
    check(
      `[${name}] effectiveness split sums to 64`,
      model.moreSum + model.lessSum === 64,
      `${model.moreSum}+${model.lessSum}`
    );

    // --- ranking arithmetic -------------------------------------------------
    for (const r of model.ranking) {
      check(
        `[${name}] ${r.name} needRaw`,
        r.needRaw === model.maxFinal - r.cf + 1 && r.delta === r.needRaw - r.raw
      );
      check(`[${name}] ${r.name} reachable flag`, r.reachable === r.needRaw <= 8);
    }

    // --- narrative sanity ---------------------------------------------------
    const strings: { where: string; text: string }[] = [
      { where: "headline", text: model.headline },
      { where: "profileParagraph", text: model.profileParagraph },
      { where: "practiceParagraph", text: model.practiceParagraph },
      { where: "priority.title", text: model.priority.title },
      { where: "priority.rationale", text: model.priority.rationale },
      { where: "rankingNote", text: model.rankingNote },
      { where: "scenario.likely", text: model.scenario.likely },
      { where: "scenario.alternative", text: model.scenario.alternative },
      ...model.strengths.map((x, i) => ({ where: `strength[${i}]`, text: x.text })),
      ...model.limitations.map((x, i) => ({ where: `limitation[${i}]`, text: x.text })),
      ...model.implications.map((x) => ({ where: `implication:${x.area}`, text: x.text })),
      ...model.findings.flatMap((f) => [
        { where: `finding${f.n}.evidence`, text: f.evidence },
        { where: `finding${f.n}.reading`, text: f.reading },
        { where: `finding${f.n}.implication`, text: f.implication },
        { where: `finding${f.n}.caution`, text: f.caution },
        { where: `finding${f.n}.prompt`, text: f.prompt },
      ]),
      ...model.matrix.flatMap((r, i) => [
        { where: `matrix[${i}].observation`, text: r.observation },
        { where: `matrix[${i}].suggests`, text: r.suggests },
        { where: `matrix[${i}].action`, text: r.action },
      ]),
      ...model.reflectionQuestions.map((q, i) => ({ where: `question[${i}]`, text: q })),
      ...model.roadmap.flatMap((w) => [
        { where: `${w.label}.indicator`, text: w.indicator },
        ...w.actions.map((a, i) => ({ where: `${w.label}.action[${i}]`, text: a })),
      ]),
    ];

    for (const { where, text } of strings) {
      check(`[${name}] ${where} non-empty`, typeof text === "string" && text.trim().length > 12);
      check(
        `[${name}] ${where} has no unresolved template`,
        !text.includes("undefined") && !text.includes("[object") && !text.includes("NaN"),
        text.slice(0, 90)
      );
    }

    // Repeated prose between the findings and the implications table was a real
    // defect; keep it from coming back.
    const findingImplications = model.findings.map((f) => f.implication);
    const tableImplications = model.implications.map((r) => r.text);
    for (const fi of findingImplications) {
      check(
        `[${name}] finding implication not copied from the table`,
        !tableImplications.includes(fi),
        fi.slice(0, 70)
      );
    }
    const matrixObs = model.matrix.map((r) => r.suggests);
    check(
      `[${name}] evidence matrix rows are distinct`,
      new Set(matrixObs).size === matrixObs.length
    );
    check(
      `[${name}] priority actions are distinct`,
      new Set(model.priority.actions).size === model.priority.actions.length
    );

    // --- psychometric interpretation layer ---------------------------------
    const ip = model.interpretation;
    check(`[${name}] four profile indices`, ip.indices.length === 4);
    check(
      `[${name}] index levels are words, not figures`,
      ip.indices.every((ix) => /^[A-Za-z][A-Za-z -]*$/.test(ix.level)),
      ip.indices.map((ix) => ix.level).join(", ")
    );
    check(
      `[${name}] every style has an interpretation`,
      STYLE_ORDER.every((n) => Boolean(ip.styleNotes[n]?.statement))
    );
    check(
      `[${name}] style bands agree with the model`,
      model.styles.every((st) => ip.styleNotes[st.name].band === st.band)
    );
    check(`[${name}] three themes`, ip.themes.length === 3);
    check(`[${name}] at least one derailer`, ip.derailers.length >= 1);
    check(`[${name}] three relationship readings`, ip.relationships.length === 3);
    check(`[${name}] confidence points`, ip.confidence.points.length >= 3);

    // The pressure summary must not repeat a derailer card word for word.
    check(
      `[${name}] pressure summary is not copied from a derailer`,
      !ip.derailers.some((d) => d.text.includes(ip.underPressure.split(". ")[0])),
      ip.underPressure.slice(0, 80)
    );

    // The whole point of the layer: interpretation describes behaviour, and
    // never recites a raw score, a correction factor or a choice count. Digits
    // belong on the two technical-record pages only.
    const interpretiveProse = [
      ...ip.indices.map((ix) => ix.statement),
      ...ip.themes.flatMap((t) => [t.title, t.text]),
      ...ip.derailers.flatMap((d) => [d.title, d.text]),
      ...ip.relationships.flatMap((r) => [r.title, r.text]),
      ...Object.values(ip.styleNotes).flatMap((sn) => [
        sn.statement,
        sn.experienced,
        sn.pressure,
        sn.bandMeaning,
      ]),
      ip.underPressure,
      ip.bandKey,
      ...ip.confidence.points,
    ];
    for (const text of interpretiveProse) {
      check(
        `[${name}] interpretive prose carries no figures`,
        !/\d/.test(text),
        text.slice(0, 80)
      );
      check(
        `[${name}] interpretive prose has no unresolved template`,
        !text.includes("undefined") && !text.includes("[object") && !text.includes("NaN"),
        text.slice(0, 80)
      );
    }

    // --- bookkeeping --------------------------------------------------------
    if (model.isTie) tieCount++;
    for (const d of model.dominant) {
      dominanceTally[d.name] = (dominanceTally[d.name] || 0) + 1 / model.dominant.length;
    }
  }

  console.log(`Patterns with a tied dominant style: ${tieCount} of ${patterns.length}`);
  console.log("Dominance distribution across these patterns:");
  for (const n of STYLE_ORDER) {
    console.log(`  ${n.padEnd(20)} ${(dominanceTally[n] || 0).toFixed(1)}`);
  }

  if (failures > 0) {
    console.error(`\n${failures} check(s) failed.`);
    process.exit(1);
  }
  console.log("\nAll report-model checks passed.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
