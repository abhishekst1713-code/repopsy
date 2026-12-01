// Shared visual tokens for the Leadership Style report charts.
//
// Encoding decisions (deliberate, not cosmetic):
//   * Style scores, situation totals and theme means are all MAGNITUDES of the
//     same measure, so they use one hue at two steps — a recessive step for the
//     series and the brand blue for the value being emphasised — never four
//     categorical hues, and never a hue chosen by rank.
//   * Rating values 1-7 use a single-hue sequential ramp (light -> dark), the
//     correct encoding for an ordered magnitude. There is no rainbow and no
//     diverging palette, because a 1-7 frequency scale has no meaningful
//     midpoint to diverge from.
//   * Red is reserved as an accent for one thing only: the marker showing where
//     the participant's own profile sits, and "watch" markers. It is never a
//     series colour.
//   * Axis, grid and label text always use ink tokens, never a data colour.
//
// Charts here are rendered to a print page and rasterised into a PDF, so there
// is no hover layer available: every chart therefore carries direct labels and
// its exact values also appear in the response-record table at the back of the
// report, which is the chart's table view.

export const CHART = {
  surface: "#ffffff",
  panel: "#f8fafc",
  grid: "#e6edf6",
  axis: "#cbd5e1",
  inkStrong: "#061228",
  ink: "#1e293b",
  inkMid: "#475569",
  inkSoft: "#64748b",
  inkFaint: "#94a3b8",
  /** Brand blue — the emphasised value. */
  accent: "#1A6FC4",
  accentDeep: "#0D2B52",
  /** Recessive step of the same hue — the rest of the series. */
  series: "#9DC2E6",
  seriesSoft: "#CFE1F3",
  /** Restrained red accent, used only for the participant position / watch marks. */
  red: "#E8162B",
  redSoft: "#FDE7E9",
  sans: "Inter, sans-serif",
  mono: "IBM Plex Mono, monospace",
  serif: "Playfair Display, serif",
} as const;

/**
 * Sequential single-hue ramp for a 1-7 rating. Light -> dark, monotonic in
 * lightness so the order is readable in greyscale and for colour-vision
 * deficiency; index 0 is unused so RATING_RAMP[r] reads naturally.
 */
export const RATING_RAMP: string[] = [
  "#ffffff",
  "#F2F7FC",
  "#DCE9F7",
  "#BFD9F0",
  "#95BFE6",
  "#5F9BD6",
  "#2E78BF",
  "#14508F",
];

/** Ink for text sitting inside a ramp cell, chosen by the cell's luminance. */
export function rampInk(rating: number): string {
  return rating >= 5 ? "#ffffff" : "#0f2b4a";
}

/** A rect whose data end is rounded 4px and whose baseline end is square. */
export function barPath(
  x: number,
  y: number,
  w: number,
  h: number,
  r = 4
): string {
  const rr = Math.max(0, Math.min(r, w, h / 2));
  if (w <= 0.01) return "";
  return [
    `M ${x} ${y}`,
    `H ${x + w - rr}`,
    `A ${rr} ${rr} 0 0 1 ${x + w} ${y + rr}`,
    `V ${y + h - rr}`,
    `A ${rr} ${rr} 0 0 1 ${x + w - rr} ${y + h}`,
    `H ${x}`,
    "Z",
  ].join(" ");
}
