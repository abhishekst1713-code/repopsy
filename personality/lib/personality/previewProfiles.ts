// Mock answer sets used ONLY by the /report/preview testing route and by
// scripts/check-insights.ts, to validate the redesigned middle pages (and
// confirm the protected pages are untouched) without needing a real
// authenticated, completed attempt. Not reachable from, and does not alter,
// the live assessment or report flow.
//
// `twin-a` and `twin-b` are the important pair: they are built to produce
// IDENTICAL raw totals and therefore identical percentages on every one of the
// three traits, from substantially different individual answers. If the report
// reads the same for both, the analysis engine is still a scorecard.
import "server-only";
import { PART_II_MAP } from "./scoringConfig";

export interface PreviewProfile {
  label: string;
  description: string;
  fullName: string;
  organization: string;
  designation: string;
  /** Statement ids answered Agree. Everything else is Disagree. */
  agree: number[];
}

const ALL_IDS = Array.from({ length: 73 }, (_, i) => i + 1);

/** Expand an Agree-id list into the stored { "1": 0|1, ... } response map. */
export function responsesFor(agree: number[]): Record<number, number> {
  const set = new Set(agree);
  return Object.fromEntries(ALL_IDS.map((id) => [id, set.has(id) ? 1 : 0]));
}

/** Raw totals a case will produce, for assertions in the check script. */
export function totalsFor(agree: number[]): { A: number; B: number; C: number } {
  const set = new Set(agree);
  return {
    A: PART_II_MAP.A.filter((id) => set.has(id)).length,
    B: PART_II_MAP.B.filter((id) => set.has(id)).length,
    C: PART_II_MAP.C.filter((id) => set.has(id)).length,
  };
}

export const PREVIEW_PROFILES: Record<string, PreviewProfile> = {
  dominant: {
    label: "Strong Dominant",
    description: "A 17 / B 6 / C 5 — a clearly single-peaked, forceful profile.",
    fullName: "Ravi Menon",
    organization: "Northfield Logistics",
    designation: "Regional Operations Head",
    agree: [
      // A (17)
      1, 5, 9, 12, 13, 17, 18, 21, 22, 24, 28, 36, 39, 47, 60, 63, 71,
      // B (6)
      3, 26, 38, 41, 48, 64,
      // C (5)
      2, 8, 19, 25, 44,
    ],
  },

  reserved: {
    label: "Strong Reserved",
    description: "A 7 / B 19 / C 6 — reflective, structured, low on both other traits.",
    fullName: "Anita Desai",
    organization: "Harborview Health Systems",
    designation: "Clinical Quality Lead",
    agree: [
      // B (19)
      3, 4, 7, 11, 20, 23, 26, 29, 30, 33, 34, 35, 38, 40, 41, 48, 59, 70, 73,
      // A (7)
      10, 15, 17, 46, 49, 66, 67,
      // C (6)
      6, 16, 27, 31, 52, 55,
    ],
  },

  social: {
    label: "Strong Social",
    description: "A 10 / B 10 / C 14 — warm, expressive, relationship-led.",
    fullName: "Thomas Abraham",
    organization: "Crestline Advisory",
    designation: "Client Partner",
    agree: [
      // C (14)
      2, 6, 8, 14, 19, 25, 27, 31, 37, 44, 45, 50, 54, 61,
      // A (10)
      5, 10, 15, 36, 42, 47, 53, 56, 63, 65,
      // B (10)
      7, 23, 30, 34, 38, 43, 48, 59, 64, 72,
    ],
  },

  mixed: {
    label: "Mixed / situational",
    description: "A 15 / B 16 / C 11 — all three within the instrument's 20-point adaptive band.",
    fullName: "Jordan Alvarez",
    organization: "Meridian Health Systems",
    designation: "Regional Operations Manager",
    agree: [
      // A (15)
      1, 9, 12, 22, 36, 39, 42, 46, 47, 49, 53, 56, 63, 65, 67,
      // B (16)
      3, 7, 20, 23, 26, 29, 30, 34, 38, 40, 41, 43, 48, 59, 64, 72,
      // C (11)
      2, 6, 8, 31, 37, 44, 45, 50, 52, 54, 61,
    ],
  },

  "two-way": {
    label: "Two-handed (Reserved + Social)",
    description: "A 10 / B 17 / C 12 — two traits tied at the top, one well behind.",
    fullName: "Leila Haddad",
    organization: "Ardent Manufacturing",
    designation: "Head of Process Improvement",
    agree: [
      // B (17)
      3, 4, 7, 20, 23, 26, 29, 30, 33, 34, 35, 40, 43, 57, 59, 70, 73,
      // C (12)
      6, 16, 27, 31, 37, 45, 50, 51, 52, 54, 61, 62,
      // A (10)
      10, 15, 32, 46, 49, 53, 56, 66, 67, 69,
    ],
  },

  "twin-a": {
    label: "Twin A — directive",
    description:
      "A 15 / B 16 / C 11, identical to Twin B, built from forceful, fast-moving answers.",
    fullName: "Samuel Oyelaran",
    organization: "Vantage Infrastructure",
    designation: "Programme Director",
    agree: [
      // A (15)
      1, 5, 9, 12, 13, 17, 18, 21, 22, 24, 28, 60, 63, 66, 71,
      // B (16)
      3, 4, 11, 20, 23, 26, 29, 30, 33, 35, 38, 41, 48, 57, 70, 73,
      // C (11)
      8, 14, 16, 19, 25, 27, 31, 51, 55, 62, 68,
    ],
  },

  "twin-b": {
    label: "Twin B — facilitative",
    description:
      "A 15 / B 16 / C 11, identical to Twin A, built from patient, relationship-led answers.",
    fullName: "Grace Whitfield",
    organization: "Vantage Infrastructure",
    designation: "Programme Director",
    agree: [
      // A (15)
      10, 15, 32, 36, 39, 42, 46, 47, 49, 53, 56, 58, 65, 67, 69,
      // B (16)
      7, 11, 20, 23, 26, 34, 35, 38, 40, 43, 48, 59, 64, 70, 72, 73,
      // C (11)
      6, 16, 37, 44, 45, 50, 51, 52, 54, 61, 68,
    ],
  },

  acquiescent: {
    label: "Weak signal — agrees with almost everything",
    description:
      "68 of 73 Agree. The pattern is too uniform to read style differences from, and the report has to say so.",
    fullName: "Pat Sutherland",
    organization: "Stress Test Org",
    designation: "Stress Test Role",
    agree: ALL_IDS.filter((id) => ![11, 16, 29, 55, 69].includes(id)),
  },

  "all-agree": {
    label: "TEMP: all 73 Agree (layout stress test)",
    description: "Worst case for text length — every rule that fires on an Agree fires.",
    fullName: "Stress Test",
    organization: "Stress Test Org",
    designation: "Stress Test Role",
    agree: ALL_IDS,
  },

  "all-disagree": {
    label: "TEMP: all 73 Disagree (layout stress test)",
    description: "Worst case for sparseness — every total is zero.",
    fullName: "Stress Test",
    organization: "Stress Test Org",
    designation: "Stress Test Role",
    agree: [],
  },
};

export const PREVIEW_KEYS = Object.keys(PREVIEW_PROFILES);
