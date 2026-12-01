// Renders the Personality Intelligence Dashboard for each preview answer
// pattern, at desktop / tablet / phone widths, and checks it for the defects a
// screenshot alone would not catch: horizontal overflow, elements spilling
// outside their container, empty sections, and charts that failed to draw.
//
// Usage:  node scripts/check-dashboard.mjs [baseUrl]
//   SHOT_DIR=<dir>  also writes full-page screenshots
//   CASES=a,b       limit to some preview cases

import { mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";

const pw = await import(
  process.env.PLAYWRIGHT_PATH ? pathToFileURL(process.env.PLAYWRIGHT_PATH).href : "playwright"
);
const chromium = pw.chromium ?? pw.default?.chromium;
if (!chromium) throw new Error("could not resolve playwright's chromium");

const BASE = process.argv[2] || "http://localhost:3000";
const OUT = process.env.SHOT_DIR || null;
const ALL = [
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
const CASES = process.env.CASES ? process.env.CASES.split(",") : ALL;

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 1000 },
  { name: "tablet", width: 900, height: 1000 },
  { name: "phone", width: 420, height: 900 },
];

let fail = 0;
const problems = [];
const bad = (m) => {
  fail++;
  problems.push(m);
};

const browser = await chromium.launch();
const texts = {};

for (const c of CASES) {
  for (const vp of VIEWPORTS) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    const consoleErrors = [];
    page.on("pageerror", (e) => consoleErrors.push(String(e)));

    await page.goto(`${BASE}/result/preview?case=${c}`, {
      waitUntil: "networkidle",
      timeout: 90_000,
    });
    await page.waitForSelector("h1", { timeout: 30_000 });
    if (page.evaluate) {
      try {
        await page.evaluate(() => document.fonts?.ready);
      } catch {
        /* fonts are best-effort */
      }
    }

    const m = await page.evaluate(() => {
      const doc = document.documentElement;
      const body = document.body;
      // Anything whose box extends past the viewport's right edge is a
      // horizontal-overflow bug; the page should never scroll sideways.
      const vw = doc.clientWidth;
      const spillers = [];
      document.querySelectorAll("*").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return;
        if (r.right > vw + 1.5) {
          spillers.push(
            `${el.tagName.toLowerCase()}.${String(el.className || "").split(" ")[0]} right=${Math.round(r.right)}`
          );
        }
      });
      return {
        scrollW: doc.scrollWidth,
        clientW: vw,
        height: doc.scrollHeight,
        h1: (document.querySelector("h1")?.textContent || "").trim(),
        sections: document.querySelectorAll("section").length,
        svgs: document.querySelectorAll("svg").length,
        details: document.querySelectorAll("details").length,
        // The four bands, by the class prefixes the CSS module emits.
        kpis: document.querySelectorAll('[class*="kpi_"]:not([class*="kpiLabel"]):not([class*="kpiValue"]):not([class*="kpiNote"]):not([class*="kpiUnit"]):not([class*="kpiLead"])').length,
        bars: document.querySelectorAll('[class*="barsZone"]').length,
        radar: document.querySelectorAll('[class*="radarZone"]').length,
        areaRadar: document.querySelectorAll('[class*="radarWideZone"]').length,
        map: document.querySelectorAll('[class*="mapZone"]').length,
        answers: document.querySelectorAll('[class*="answersZone"]').length,
        narrow: document.querySelectorAll('[class*="scalesZone"]').length,
        thirds: document.querySelectorAll('[class*="thirdZone"]').length,
        meta: document.querySelectorAll('[class*="metaStrip"]').length,
        // identity: the text that must differ between respondents
        dynamic: Array.from(
          document.querySelectorAll(
            '[class*="findTitle"], [class*="kpiValue"], [class*="findBody"], [class*="rankName"], [class*="quadReadName"], h1, [class*="subtitle"]'
          )
        )
          .map((el) => (el.textContent || "").trim())
          .join(" | "),
        // A section with almost no text has failed to render its content.
        thin: Array.from(document.querySelectorAll("section"))
          .map((el, i) => ({ i, len: (el.innerText || "").replace(/\s+/g, " ").trim().length }))
          .filter((x) => x.len < 60),
        text: (body.innerText || "").replace(/\s+/g, " ").trim(),
        spillers: spillers.slice(0, 6),
      };
    });

    const tag = `[${c}/${vp.name}]`;
    if (m.scrollW > m.clientW + 1) {
      bad(`${tag} horizontal overflow: scrollWidth ${m.scrollW} > ${m.clientW}`);
    }
    if (m.spillers.length) bad(`${tag} elements past the right edge: ${m.spillers.join(", ")}`);
    if (!m.h1) bad(`${tag} no headline rendered`);
    // The bands, by card: dimension bars + trait triangle, behavioural radar +
    // positioning map, the eight scales, the answer grid, three prose cards.
    if (m.sections !== 9) bad(`${tag} ${m.sections} card sections, expected 9`);
    if (m.bars !== 1) bad(`${tag} ${m.bars} bar cards, expected 1`);
    if (m.radar !== 1) bad(`${tag} ${m.radar} trait-triangle cards, expected 1`);
    if (m.areaRadar !== 1) bad(`${tag} ${m.areaRadar} area-radar cards, expected 1`);
    if (m.map !== 1) bad(`${tag} ${m.map} positioning-map cards, expected 1`);
    if (m.answers !== 1) bad(`${tag} ${m.answers} answer-grid cards, expected 1`);
    if (m.narrow !== 1) bad(`${tag} ${m.narrow} scale cards, expected 1`);
    if (m.thirds !== 3) bad(`${tag} ${m.thirds} third-width cards, expected 3`);
    if (m.meta !== 1) bad(`${tag} ${m.meta} meta strips, expected 1`);
    // The CTA is the only disclosure: no drawers anywhere.
    if (m.details !== 0) bad(`${tag} ${m.details} <details> drawers, expected none`);
    if (m.svgs < 12) bad(`${tag} only ${m.svgs} charts rendered`);
    if (m.thin.length) bad(`${tag} empty section(s) at index ${m.thin.map((t) => t.i).join(", ")}`);
    if (consoleErrors.length) bad(`${tag} page error: ${consoleErrors[0].slice(0, 120)}`);

    if (vp.name === "desktop") {
      texts[c] = m.dynamic;
      console.log(
        `${tag} ok — ${m.kpis} KPIs + ${m.sections} cards, ${m.svgs} charts, ${m.height}px tall`
      );
    }

    if (OUT && vp.name !== "tablet") {
      mkdirSync(`${OUT}/${c}`, { recursive: true });
      await page.screenshot({ path: `${OUT}/${c}/${vp.name}.png`, fullPage: true });
    }
    await page.close();
  }
}

/* ── the dashboard must individualise, exactly as the report does ──────── */

if (CASES.includes("twin-a") && CASES.includes("twin-b")) {
  const sa = new Set(
    texts["twin-a"].split(/(?<=[.?!])\s+/).map((s) => s.trim()).filter((s) => s.length > 25)
  );
  const sb = new Set(
    texts["twin-b"].split(/(?<=[.?!])\s+/).map((s) => s.trim()).filter((s) => s.length > 25)
  );
  const shared = [...sa].filter((s) => sb.has(s));
  const overlap = shared.length / Math.max(sa.size, sb.size);
  console.log(
    `\nTwins (identical scores, different answers) share ${(overlap * 100).toFixed(1)}% of dashboard sentences.`
  );
  if (overlap > 0.25) bad(`twins share ${(overlap * 100).toFixed(1)}% of their varying content`);
}

const uniq = new Set(Object.values(texts));
if (uniq.size !== Object.keys(texts).length) {
  bad(`only ${uniq.size} distinct dashboards across ${Object.keys(texts).length} answer patterns`);
}

await browser.close();

console.log("\n" + "─".repeat(64));
if (fail) {
  console.log(`PROBLEMS (${fail}):`);
  problems.forEach((p) => console.log(`  x ${p}`));
  process.exit(1);
}
console.log("Dashboard OK at every width, for every answer pattern.");
