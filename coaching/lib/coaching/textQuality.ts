// Lightweight heuristics to catch keyboard-mashing / gibberish in free-text
// responses (case justifications, learning reflections). No external
// dictionary — just structural signals that distinguish real sentences from
// junk like "asdfgsjjsjsmnmmammmaa". Used both client-side (live validation)
// and server-side (report text-quality scoring), so this file has no
// "server-only" import and no framework dependencies.

const VOWELS = /[aeiouAEIOU]/;

function isWordLikelyGibberish(word: string): boolean {
  const letters = word.replace(/[^a-zA-Z]/g, "");
  if (letters.length === 0) return false; // punctuation/numbers alone aren't judged here
  if (letters.length > 22) return true; // no real English word is this long
  const vowelCount = (letters.match(/[aeiouAEIOU]/g) || []).length;
  const vowelRatio = vowelCount / letters.length;
  if (letters.length >= 5 && vowelRatio < 0.15) return true; // near-impossible consonant run
  const repeatMatch = letters.match(/(.)\1{3,}/);
  if (repeatMatch) return true;
  const consonantRuns = letters.match(/[^aeiouAEIOU]+/g) || [];
  const longestConsonantRun = Math.max(0, ...consonantRuns.map((r) => r.length));
  if (longestConsonantRun >= 6) return true;
  return false;
}

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// Normalizes text for exact-duplicate comparison (case/whitespace/punctuation
// insensitive). Used to catch the same answer pasted into several fields that
// are meant to capture distinct reasoning — a real pattern seen in attempts
// where report scores were trivially inflated by reusing one response
// everywhere, rather than a difference in content.
function normalizeForCompare(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ");
}

export function isCopyOfReference(text: string, reference: string): boolean {
  const a = normalizeForCompare(text);
  const b = normalizeForCompare(reference);
  return a.length > 0 && a === b;
}

// Two responses count as "the same answer" not only when they match exactly,
// but when one is wholly contained in the other after normalization. In
// practice, duplicated answers are rarely byte-identical — e.g. the same
// sentence selected and pasted several times with the mouse, catching a
// slightly different starting point each time ("behavior seems to have...",
// "r seems to have...", "seems to have..."). A pure equality check misses
// that pattern entirely; containment catches it. The length floor avoids
// flagging two short, coincidentally overlapping answers.
export function isNearDuplicate(a: string, b: string, minLen = 15): boolean {
  const na = normalizeForCompare(a);
  const nb = normalizeForCompare(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const shorter = na.length <= nb.length ? na : nb;
  const longer = na.length <= nb.length ? nb : na;
  if (shorter.length < minLen) return false;
  return longer.includes(shorter);
}

// Counts how many non-empty responses are textually distinct from one
// another after normalization. A low distinct count relative to the number
// of non-empty responses means the same text was reused across fields that
// are supposed to hold separate answers.
export function countDistinctResponses(responses: string[]): { nonEmpty: number; distinct: number } {
  const seen = new Set<string>();
  let nonEmpty = 0;
  for (const r of responses) {
    const n = normalizeForCompare(r || "");
    if (!n) continue;
    nonEmpty++;
    seen.add(n);
  }
  return { nonEmpty, distinct: seen.size };
}

// Groups responses that are near-duplicates of one another (see
// isNearDuplicate) via simple greedy clustering — good enough at n=5-9 and
// avoids pulling in a real clustering dependency for this.
export function clusterNearDuplicates(responses: string[]): string[][] {
  const nonEmpty = responses.filter((r) => (r || "").trim().length > 0);
  const clusters: string[][] = [];
  for (const r of nonEmpty) {
    const home = clusters.find((cluster) => cluster.some((existing) => isNearDuplicate(existing, r)));
    if (home) {
      home.push(r);
    } else {
      clusters.push([r]);
    }
  }
  return clusters;
}

// A response set is "degenerate" when there are enough non-empty entries to
// expect variety, but the same (or near-same) text was reused across most of
// them.
export function isDegenerateResponseSet(responses: string[], minEntriesToJudge = 3): boolean {
  const nonEmptyCount = responses.filter((r) => (r || "").trim().length > 0).length;
  if (nonEmptyCount < minEntriesToJudge) return false;
  const clusters = clusterNearDuplicates(responses);
  const largest = Math.max(0, ...clusters.map((c) => c.length));
  return largest / nonEmptyCount > 0.5;
}

export interface TextQualityResult {
  isGibberish: boolean;
  reason?: string;
}

export function checkTextQuality(text: string, minWords: number): TextQualityResult {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return { isGibberish: false };
  }
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length < minWords) {
    return { isGibberish: true, reason: `Please write at least ${minWords} words explaining your reasoning.` };
  }
  const gibberishWords = words.filter(isWordLikelyGibberish);
  if (gibberishWords.length / words.length > 0.3) {
    return {
      isGibberish: true,
      reason: "This doesn't look like a written response — please explain your reasoning in real words.",
    };
  }
  if (!VOWELS.test(trimmed)) {
    return {
      isGibberish: true,
      reason: "This doesn't look like a written response — please explain your reasoning in real words.",
    };
  }
  return { isGibberish: false };
}
