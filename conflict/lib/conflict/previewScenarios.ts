// Mock response patterns used ONLY by the /report/preview testing route, to
// validate the redesigned middle report pages (and verify protected pages
// are unchanged) without needing a real authenticated, completed assessment.
// Not reachable from, and does not alter, the real assessment/report flow.
import "server-only";

export interface PreviewScenario {
  slug: string;
  label: string;
  description: string;
  fullName: string;
  organization: string;
  designation: string;
  answers: Record<number, number>;
}

export const PREVIEW_SCENARIOS: PreviewScenario[] = [
  {
    slug: "all-tied-stress-test",
    label: "TEMP: all five tied (layout stress test)",
    description: "Every statement rated 3, so all five totals are tied at 9/15 — worst-case text length check.",
    fullName: "Stress Test",
    organization: "Stress Test Org",
    designation: "Stress Test Role",
    answers: Object.fromEntries(Array.from({ length: 15 }, (_, i) => [i + 1, 3])),
  },
  {
    slug: "clear-leading",
    label: "Clear leading style",
    description: "Competing clearly dominant (14/15), rest well behind.",
    fullName: "Ananya Rao",
    organization: "Northfield Logistics",
    designation: "Operations Manager",
    answers: {
      1: 5, 5: 5, 7: 4, // Competing = 14
      2: 3, 8: 3, 13: 3, // Compromising = 9
      3: 2, 11: 2, 14: 1, // Accommodating = 5
      4: 2, 9: 2, 12: 3, // Collaborating = 7
      6: 2, 10: 1, 15: 2, // Avoiding = 5
    },
  },
  {
    slug: "tied-leading",
    label: "Tied leading styles",
    description: "Collaborating and Compromising tied highest at 12/15.",
    fullName: "Daniel Fernandes",
    organization: "Harborview Health Systems",
    designation: "Clinical Project Lead",
    answers: {
      4: 4, 9: 4, 12: 4, // Collaborating = 12
      2: 4, 8: 4, 13: 4, // Compromising = 12
      1: 2, 5: 2, 7: 2, // Competing = 6
      6: 3, 10: 3, 15: 3, // Avoiding = 9
      3: 3, 11: 3, 14: 2, // Accommodating = 8
    },
  },
  {
    slug: "closely-matched",
    label: "Closely matched scores",
    description: "Single primary (Competing, 11/15) but only 1 point ahead of second place.",
    fullName: "Priya Nambiar",
    organization: "Solstice Retail Group",
    designation: "Regional Category Lead",
    answers: {
      1: 4, 5: 4, 7: 3, // Competing = 11
      4: 4, 9: 3, 12: 3, // Collaborating = 10
      6: 3, 10: 2, 15: 2, // Avoiding = 7
      3: 2, 11: 2, 14: 2, // Accommodating = 6
      2: 3, 8: 3, 13: 2, // Compromising = 8
    },
  },
  {
    slug: "high-variance",
    label: "High within-style variance",
    description: "Competing leads moderately (13/15); Collaborating's 3 items swing from 1 to 5.",
    fullName: "Michael Obi",
    organization: "Crestline Manufacturing",
    designation: "Plant Supervisor",
    answers: {
      1: 4, 5: 5, 7: 4, // Competing = 13
      4: 5, 9: 1, 12: 3, // Collaborating = 9 (range 4)
      6: 2, 10: 2, 15: 3, // Avoiding = 7
      3: 3, 11: 2, 14: 2, // Accommodating = 7
      2: 3, 8: 4, 13: 3, // Compromising = 10
    },
  },
  {
    slug: "ambiguous",
    label: "Ambiguous / weak-signal profile",
    description: "All five totals within 2 points of each other (7-9/15); no style stands out.",
    fullName: "Sarah Thompson",
    organization: "Cobalt Research Partners",
    designation: "Senior Analyst",
    answers: {
      1: 3, 5: 3, 7: 2, // Competing = 8
      4: 3, 9: 3, 12: 3, // Collaborating = 9
      6: 2, 10: 2, 15: 3, // Avoiding = 7
      3: 3, 11: 3, 14: 2, // Accommodating = 8
      2: 3, 8: 2, 13: 3, // Compromising = 8
    },
  },
];

export function findPreviewScenario(slug: string): PreviewScenario | undefined {
  return PREVIEW_SCENARIOS.find((s) => s.slug === slug);
}
