// Negotiation Style — preference bands.
//
// Kept apart from ./analysis.ts, which is server-only, so the result dashboard
// and the report can band a score the same way without pulling the whole
// analysis engine in behind it.
//
// Four styles share twelve responses, so a profile with no preference at all
// sits at 3 on every scale. The bands below are set around that mid-point.
// They are a reading aid, not a norm: this instrument has no norm group, so
// nothing here is a percentile or a comparison with other respondents.

export interface Band {
  label: string;
  /** 0 Not expressed · 1 Slight · 2 Moderate · 3 Strong · 4 Very strong. */
  level: 0 | 1 | 2 | 3 | 4;
}

export function bandFor(score: number): Band {
  if (score === 0) return { label: "Not expressed", level: 0 };
  if (score <= 2) return { label: "Slight", level: 1 };
  if (score <= 4) return { label: "Moderate", level: 2 };
  if (score <= 6) return { label: "Strong", level: 3 };
  return { label: "Very strong", level: 4 };
}
