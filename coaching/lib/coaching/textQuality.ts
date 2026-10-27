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
