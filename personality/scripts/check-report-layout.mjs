// Renders every page of the report in a headless browser, for each preview
// answer pattern, and reports layout defects the page box would otherwise
// hide: content clipped by the fixed 794x1123 box, and pages left so empty
// they read as broken.
//
// Also diffs the protected pages (1, 2 and the last three) between answer
// patterns: their rendered text must not vary with the respondent's answers
// beyond the participant's own name and organisation on the cover.
//
// Usage:  node scripts/check-report-layout.mjs [baseUrl]
// Needs the dev server running, and playwright available via npx.

import { writeFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";

// Playwright is not a dependency of this project. Resolve it normally when it
// is installed, and otherwise accept an explicit path so the check can be run
// against a copy from `npx playwright`:
//   PLAYWRIGHT_PATH=/path/to/node_modules/playwright/index.js node scripts/...
const pw = await import(
  process.env.PLAYWRIGHT_PATH ? pathToFileURL(process.env.PLAYWRIGHT_PATH).href : "playwright"
);
// Loaded by path it comes through as CJS, where the launchers hang off default.
const chromium = pw.chromium ?? pw.default?.chromium;
if (!chromium) throw new Error("could not resolve playwright's chromium");

const BASE = process.argv[2] || "http://localhost:3099";
const OUT = process.env.SHOT_DIR || null;

const ONLY_CASES = process.env.CASES ? process.env.CASES.split(",") : null;
const ALL_CASES = [
  "dominant",
  "reserved",
  "social",
  "mixed",
  "two-way",
  "twin-a",
  "twin-b",
  "acquiescent",
  "all-agree",
  "all-disagree",
];
const CASES = ONLY_CASES ?? ALL_CASES;

const EXPECTED_PAGES = 19;
// Protected pages: the cover, the tool-suite page, and the last three.
const PROTECTED = [1, 2, 17, 18, 19];

let fail = 0;
const problems = [];
function bad(msg) {
  fail++;
  problems.push(msg);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 1400 } });

const protectedText = {};

for (const c of CASES) {
  const url = `${BASE}/report/preview?case=${c}&measure=1`;
  await page.goto(url, { waitUntil: "networkidle", timeout: 90_000 });
  await page.waitForSelector("#fitReport", { timeout: 30_000 });
  // The probe writes its first line only once it has finished measuring.
  await page.waitForFunction(
    () => !(document.querySelector("#fitReport")?.textContent || "").includes("measuring"),
    null,
    { timeout: 30_000 }
  );

  const report = await page.$eval("#fitReport", (el) => el.textContent);
  const count = await page.$$eval(".report-page", (els) => els.length);

  const head = report.split("\n")[0];
  console.log(`\n═══ ${c} ═══ (${count} pages)`);
  console.log(report);

  if (count !== EXPECTED_PAGES) bad(`[${c}] expected ${EXPECTED_PAGES} pages, rendered ${count}`);
  if (head.includes("FAIL")) bad(`[${c}] ${head}`);

  // Blank-page check: every page must carry real text.
  const empties = await page.$$eval(".report-page", (els) =>
    els
      .map((el, i) => ({ i: i + 1, len: (el.innerText || "").replace(/\s+/g, " ").trim().length }))
      .filter((r) => r.len < 120)
  );
  for (const e of empties) bad(`[${c}] page ${e.i} is effectively blank (${e.len} chars)`);

  // Footer numbering must run 01..17 in order.
  const nums = await page.$$eval(".report-page", (els) =>
    els.map((el) => {
      const m = (el.innerText || "").match(/PAGE (\d\d) \/ (\d\d)/);
      return m ? `${m[1]}/${m[2]}` : null;
    })
  );
  nums.forEach((n, i) => {
    const want = `${String(i + 1).padStart(2, "0")}/19`;
    // The cover carries no footer number by design.
    if (i === 0) return;
    if (n !== want) bad(`[${c}] page ${i + 1} footer reads ${n}, expected ${want}`);
  });

  // Capture protected-page text for the cross-case comparison.
  protectedText[c] = await page.$$eval(".report-page", (els) =>
    els.map((el) => (el.innerText || "").replace(/\s+/g, " ").trim())
  );

  if (OUT) {
    // The probe is a fixed overlay; element screenshots capture the viewport
    // region, so it has to go before the pages are shot.
    await page.evaluate(() => {
      const el = document.querySelector("#fitReport")?.parentElement;
      if (el) el.style.display = "none";
    });
    mkdirSync(`${OUT}/${c}`, { recursive: true });
    const handles = await page.$$(".report-page");
    for (let i = 0; i < handles.length; i++) {
      await handles[i].screenshot({ path: `${OUT}/${c}/p${String(i + 1).padStart(2, "0")}.png` });
    }
  }
}

/* ── protected pages must not vary with the answers ───────────────────── */

console.log(`\n═══ protected-page comparison ═══`);
const ref = CASES.includes("mixed") ? "mixed" : CASES[0];
for (const c of CASES) {
  if (c === ref) continue;
  for (const p of PROTECTED) {
    let a = protectedText[ref][p - 1];
    let b = protectedText[c][p - 1];
    if (p === 1) {
      // The cover legitimately carries the participant's own details.
      const strip = (t) =>
        t
          .replace(/Prepared for .*?By Infopace/, "Prepared for <NAME> By Infopace")
          .trim();
      a = strip(a);
      b = strip(b);
    }
    if (a !== b) {
      bad(`[${c}] protected page ${p} differs from the ${ref} rendering`);
      console.log(`  ${ref} p${p}: ${a.slice(0, 160)}`);
      console.log(`  ${c} p${p}: ${b.slice(0, 160)}`);
    }
  }
}
if (!problems.some((p) => p.includes("protected page"))) {
  console.log(`All ${PROTECTED.length} protected pages render identically across all ${CASES.length} answer patterns.`);
}

/* ── middle pages must vary ───────────────────────────────────────────── */

const MIDDLE = Array.from({ length: 13 }, (_, i) => i + 4);
const haveTwins = CASES.includes("twin-a") && CASES.includes("twin-b");
let variedPages = 0;
for (const p of haveTwins ? MIDDLE : []) {
  if (protectedText["twin-a"][p - 1] !== protectedText["twin-b"][p - 1]) variedPages++;
}
console.log(
  `\nTwins (identical scores, different answers) differ on ${variedPages} of the ${MIDDLE.length} middle pages.`
);
if (haveTwins && variedPages < 10) bad(`twins differ on only ${variedPages} of ${MIDDLE.length} middle pages`);

await browser.close();

console.log("\n" + "─".repeat(64));
if (fail) {
  console.log(`PROBLEMS (${fail}):`);
  problems.forEach((p) => console.log(`  ✗ ${p}`));
  process.exit(1);
}
console.log("Layout OK across all answer patterns.");
if (OUT) writeFileSync(`${OUT}/ok.txt`, "ok");
