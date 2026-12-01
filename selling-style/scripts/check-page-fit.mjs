// Page-fit check for the My Selling Style report.
//
// Each report page is a hard 794x1123px box with `overflow: hidden`, so a
// section that grows past the footer clips silently — it looks correct in the
// component source and only shows up in the exported PDF. This renders the real
// report in headless Chrome through the dev-preview route and fails if any page
// overflows.
//
// Prerequisite: `npm run dev` on the port given by --port (default 3000).
// Usage: node scripts/check-page-fit.mjs [--port 3000] [--pattern ABCDABCDABCD]
//
// It reads the measurements out of the rendered DOM (via --dump-dom) rather
// than a CDP session, so it needs nothing but a Chrome binary.

import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { promisify } from "node:util";

const run = promisify(execFile);

const CHROME_CANDIDATES = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];

// Patterns chosen to exercise the layout extremes rather than to be realistic:
// the uniform ones give the most lopsided style scores, `tied` forces the
// longest blend reading, and `mixed`/`spread` make the most situations diverge
// from the primary style, which adds a callout to every situation block.
const PATTERNS = ["all-a", "all-b", "all-c", "all-d", "tied", "mixed", "spread"];

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const port = arg("port", "3000");
const only = arg("pattern", null);
const verbose = process.argv.includes("--verbose");

// --sweep adds a deterministic sweep of answer patterns on top of the named
// extremes. Page height is driven by how long the authored text for the primary
// style is and by how many situations diverge from it (each divergence adds a
// callout), so the sweep is there to vary both across all four styles.
const LETTERS = ["A", "B", "C", "D"];
function sweepPatterns() {
  const out = new Set();
  for (let stride = 1; stride <= 7; stride++) {
    for (let offset = 0; offset < 4; offset++) {
      out.add(
        Array.from({ length: 12 }, (_, i) => LETTERS[(i * stride + offset) % 4]).join("")
      );
    }
  }
  // Single-swap patterns: a lopsided profile with one divergent situation.
  for (const swap of LETTERS) {
    for (const pos of [0, 5, 11]) {
      const a = Array(12).fill("A");
      a[pos] = swap;
      out.add(a.join(""));
    }
  }
  return [...out];
}

const patterns = only
  ? [only]
  : process.argv.includes("--sweep")
    ? [...PATTERNS, ...sweepPatterns()]
    : PATTERNS;

// Sub-pixel tolerance. getBoundingClientRect returns fractional values and the
// page boxes have 1px borders, so a page can measure 1px "over" while being
// exactly right. Anything beyond this is a real clip.
const TOLERANCE_PX = 2;

const chrome = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!chrome) {
  console.error("No Chrome or Edge binary found. Checked:\n  " + CHROME_CANDIDATES.join("\n  "));
  process.exit(2);
}

async function measure(pattern) {
  const url = `http://localhost:${port}/dev-preview/selling/${pattern}?measure=1`;
  const { stdout } = await run(
    chrome,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--hide-scrollbars",
      // The report is authored against a 794px-wide page; force that viewport
      // so text wraps exactly as it will in the PDF.
      "--window-size=900,1200",
      "--virtual-time-budget=20000",
      "--run-all-compositor-stages-before-draw",
      "--dump-dom",
      url,
    ],
    { maxBuffer: 64 * 1024 * 1024, timeout: 120000 }
  );

  const probe = stdout.match(/<div id="page-fit-probe"[^>]*>/);
  if (!probe) {
    return { pattern, error: "probe element not found — did the page render?" };
  }
  const tag = probe[0];
  const attr = (name) => {
    const m = tag.match(new RegExp(`data-${name}="([^"]*)"`));
    return m ? m[1] : null;
  };

  if (attr("state") !== "done") {
    return { pattern, error: `probe did not finish measuring (state=${attr("state")})` };
  }

  // Per-page lines, e.g. "page 07: needs 913px of 1041px, slack 128px"
  const lines = [
    ...stdout.matchAll(/page (\d+): needs (-?\d+)px of (-?\d+)px, slack (-?\d+)px, wide (\d+)px/g),
  ].map((m) => ({
    page: Number(m[1]),
    needed: Number(m[2]),
    available: Number(m[3]),
    slack: Number(m[4]),
    wide: Number(m[5]),
  }));

  return {
    pattern,
    pages: Number(attr("pages")),
    verdict: attr("verdict"),
    worstSlack: Number(attr("worst-slack")),
    lines,
  };
}

// Chrome intermittently fails to launch when it is started many times in a row
// (--sweep launches it 30+ times), and a failed launch is not a layout failure:
// it produces no measurement at all. Retry a launch or probe failure a few times
// before treating it as real, so the verdict reports page fit rather than process
// flakiness.
const ATTEMPTS = 3;

async function measureWithRetry(pattern) {
  let last;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const result = await measure(pattern);
      if (!result.error) return result;
      last = result.error;
    } catch (err) {
      last = err.message.split("\n")[0];
    }
    if (attempt < ATTEMPTS) {
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
  }
  return { pattern, error: `${last} (after ${ATTEMPTS} attempts)` };
}

let failed = false;
console.log(`\nPage-fit check — ${chrome.split(/[/\\]/).pop()} · localhost:${port}\n`);

for (const pattern of patterns) {
  const result = await measureWithRetry(pattern);

  if (result.error) {
    console.error(`  ${pattern.padEnd(13)} ERROR  ${result.error}`);
    failed = true;
    continue;
  }

  const considered = result.lines.filter((l) => l.slack >= -TOLERANCE_PX);
  const tightest = (considered.length ? considered : result.lines).reduce(
    (a, b) => (b.slack < a.slack ? b : a)
  );
  const clipped = result.lines.filter((l) => l.slack < -TOLERANCE_PX || l.wide > 1);
  const ok = clipped.length === 0;
  if (!ok) failed = true;

  console.log(
    `  ${pattern.padEnd(13)} ${ok ? "FIT     " : "OVERFLOW"} ${result.pages} pages · ` +
      `tightest page ${tightest.page} with ${tightest.slack}px slack`
  );

  if (verbose) {
    for (const line of result.lines) {
      console.log(
        `             page ${String(line.page).padStart(2, "0")}: needs ${line.needed}px of ` +
          `${line.available}px · slack ${line.slack}px · wide ${line.wide}px` +
          `${line.slack < -TOLERANCE_PX ? "  <-- OVERFLOW" : ""}${line.wide > 1 ? "  <-- WIDE" : ""}`
      );
    }
  } else {
    for (const line of result.lines) {
      if (line.slack < -TOLERANCE_PX || line.wide > 1) {
        console.log(
          `             page ${line.page}: needs ${line.needed}px of ${line.available}px` +
            (line.slack < -TOLERANCE_PX ? ` — OVERFLOWS by ${-line.slack}px` : "") +
            (line.wide > 1 ? ` — ${line.wide}px WIDER than the page` : "")
        );
      }
    }
  }
}

console.log(`\n${failed ? "FAIL" : "PASS"} — page fit\n`);
process.exit(failed ? 1 : 0);
