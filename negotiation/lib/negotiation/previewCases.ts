// Response sets used by /report/preview and scripts/check-analysis.ts.
//
// These are fabricated answer sheets for exercising layout and every branch of
// the analysis engine. They are never read by the live report, which only ever
// uses a respondent's own stored answers.
//
// Between them they cover: a clear dominant style, a two-way tie, a four-way
// tie, closely matched totals, two different answer sheets that produce
// identical totals, every one of the six development-priority branches, and
// the extremes where three of the four columns score nothing.

export interface PreviewCase {
  label: string;
  /** What this sheet is here to exercise. */
  covers: string;
  /** One letter per situation, 1-12. */
  letters: string;
}

export const PREVIEW_CASES: Record<string, PreviewCase> = {
  dominant: {
    label: "Clear dominant — Negotiator 7 of 12",
    covers: "single dominant style, trade-led profile, 'set a floor' priority",
    letters: "DBCCBADADBCC",
  },
  tieTwo: {
    label: "Two-way tie — Balanced 6, Comforting 6",
    covers: "tied dominant styles, two empty columns, 'decide in the room' priority",
    letters: "BABBCDABBBBB",
  },
  tieFourA: {
    label: "Four-way tie — 3 / 3 / 3 / 3 (sheet A)",
    covers: "every column tied; even posture spread; 'choose your approach' priority",
    letters: "AABCDABCBBCC",
  },
  tieFourB: {
    label: "Four-way tie — 3 / 3 / 3 / 3 (sheet B)",
    covers: "identical totals to sheet A from different answers; 'counter-offer' priority",
    letters: "DBBDBBBBBABD",
  },
  close: {
    label: "Closely matched — 4 / 3 / 3 / 2",
    covers: "narrow spread, no tie, 'settle it in the room' priority",
    letters: "BABBACADCADA",
  },
  conceding: {
    label: "Comforting 8 of 12",
    covers: "concession-led profile, 'put a price on it' priority",
    letters: "ACDAACABDDCA",
  },
  claiming: {
    label: "Assertive 8 of 12",
    covers: "value-claiming profile, 'keep the relationship' priority",
    letters: "CDADDBCDDDBA",
  },
  allBalanced: {
    label: "Extreme — Balanced 12 of 12",
    covers: "three empty columns, hold-led, maximum concentration",
    letters: "BABBCDBADDAD",
  },
  allNegotiator: {
    label: "Extreme — Negotiator 12 of 12",
    covers: "three empty columns, trade-led, no concessions given free",
    letters: "DBCCBADCACDA",
  },
};

/** Turns a 12-letter string into the answers shape the report stores. */
export function toAnswers(letters: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 1; i <= 12; i++) out[String(i)] = letters[i - 1];
  return out;
}
