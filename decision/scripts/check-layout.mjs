/**
 * Headless-Chrome layout check for the Decision Making report.
 *
 * Loads the dev-only preview route for each synthetic journey, waits for the
 * in-page OverflowProbe to measure every rendered A4 page, and reports any
 * page that is blank, clipped, or has content escaping the page box.
 *
 * Usage:  node scripts/check-layout.mjs [--port 3131] [--shots <dir>]
 */

import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, readFile, rm, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const run = promisify(execFile);

const CHROME_CANDIDATES = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];

const args = process.argv.slice(2);
const port = Number(args[args.indexOf("--port") + 1]) || 3131;
const shotsArg = args.indexOf("--shots");
const shotsDir = shotsArg !== -1 ? args[shotsArg + 1] : null;

const SCENARIOS = ["constructive", "escalation", "drift", "attrition", "transfer", "long"];

async function findChrome() {
  const { existsSync } = await import("node:fs");
  for (const c of CHROME_CANDIDATES) {
    if (existsSync(c)) return c;
  }
  throw new Error("No Chrome or Edge binary found for the layout check.");
}

async function dumpDom(chrome, url, profileDir) {
  const { stdout } = await run(
    chrome,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--hide-scrollbars",
      "--run-all-compositor-stages-before-draw",
      "--virtual-time-budget=30000",
      `--user-data-dir=${profileDir}`,
      "--window-size=1600,1200",
      "--dump-dom",
      url,
    ],
    { maxBuffer: 1024 * 1024 * 200 }
  );
  return stdout;
}

async function screenshot(chrome, url, out, profileDir, size = "794,1123") {
  await run(
    chrome,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--hide-scrollbars",
      "--run-all-compositor-stages-before-draw",
      "--virtual-time-budget=20000",
      `--user-data-dir=${profileDir}`,
      `--window-size=${size}`,
      `--screenshot=${out}`,
      url,
    ],
    { maxBuffer: 1024 * 1024 * 50 }
  );
}

function extractReport(dom) {
  const match = dom.match(/data-layout-report="([^"]*)"/);
  if (!match) return null;
  const decoded = match[1]
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x27;/g, "'");
  try {
    return JSON.parse(decoded);
  } catch (err) {
    return { parseError: String(err), raw: decoded.slice(0, 400) };
  }
}

const chrome = await findChrome();
const profileDir = await mkdtemp(path.join(tmpdir(), "dm-layout-"));
if (shotsDir) await mkdir(shotsDir, { recursive: true });

let failures = 0;
let totalPages = 0;
let sparseTotal = 0;

try {
  for (const scenario of SCENARIOS) {
    const url = `http://localhost:${port}/preview/report?s=${scenario}`;

    // The first load of a route in dev may still be compiling when Chrome's
    // virtual clock runs out, so a missing report is retried once.
    let report = null;
    for (let attempt = 0; attempt < 2 && !Array.isArray(report); attempt++) {
      const dom = await dumpDom(chrome, url, profileDir);
      report = extractReport(dom);
    }

    if (!report || !Array.isArray(report)) {
      console.error(`✗ ${scenario}: layout probe produced no report`);
      failures += 1;
      continue;
    }

    totalPages += report.length;

    const problems = report.filter(
      (p) =>
        p.blank ||
        p.overflowPx > 2 ||
        p.contentOverflowPx > 2 ||
        p.escapedElements.length > 0
    );

    // Pages more than two-thirds empty read as padding rather than design.
    const sparse = report.filter(
      (p) => !problems.includes(p) && p.unusedPx > 620
    );
    if (sparse.length) {
      sparseTotal += sparse.length;
      sparse.forEach((p) =>
        console.log(
          `    note  page ${p.page} [${p.section || "?"}] is ${p.unusedPx}px short of full`
        )
      );
    }

    if (problems.length === 0) {
      console.log(`✓ ${scenario}: ${report.length} pages, no clipping, no blanks`);
    } else {
      failures += problems.length;
      console.error(`✗ ${scenario}: ${report.length} pages, ${problems.length} with issues`);
      problems.forEach((p) => {
        console.error(
          `    page ${p.page} [${p.section || "?"}]: ${[
            p.blank ? `BLANK (text length ${p.textLength})` : "",
            p.overflowPx > 2 ? `page overflow +${p.overflowPx}px` : "",
            p.contentOverflowPx > 2 ? `content clipped +${p.contentOverflowPx}px` : "",
            p.escapedElements.length ? `escaped: ${p.escapedElements.join("; ")}` : "",
          ]
            .filter(Boolean)
            .join(" · ")}`
        );
      });
    }

    if (shotsDir) {
      for (let i = 1; i <= report.length; i++) {
        const out = path.join(shotsDir, `${scenario}-p${String(i).padStart(2, "0")}.png`);
        await screenshot(chrome, `${url}&only=${i}`, out, profileDir);
      }
    }
  }

  if (shotsDir) {
    await screenshot(
      chrome,
      `http://localhost:${port}/preview/result?s=constructive`,
      path.join(shotsDir, "dashboard-constructive.png"),
      profileDir,
      "1600,1150"
    );
    await screenshot(
      chrome,
      `http://localhost:${port}/preview/result?s=escalation`,
      path.join(shotsDir, "dashboard-escalation.png"),
      profileDir,
      "1600,1150"
    );
    await screenshot(
      chrome,
      `http://localhost:${port}/preview/result?s=long`,
      path.join(shotsDir, "dashboard-narrow.png"),
      profileDir,
      "900,1500"
    );
    console.log(`\nScreenshots written to ${shotsDir}`);
  }
} finally {
  await rm(profileDir, { recursive: true, force: true }).catch(() => {});
}

console.log(
  `\n${failures === 0 ? `✓ Layout check passed across ${totalPages} rendered pages.` : `✗ ${failures} layout problem(s).`}`
);
process.exit(failures === 0 ? 0 : 1);
