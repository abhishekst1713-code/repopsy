// Negotiation Style — the result dashboard's colour scale.
//
// Kept in its own module rather than in ./charts.tsx because charts.tsx is a
// "use client" boundary: a plain value exported from a client module and
// imported by a server component arrives as a client reference, not as the
// value, so indexing it silently yields undefined. The bar fills were
// rendering transparent for exactly that reason.
//
// One hue only. Every colour here is a step on the same blue scale (H ~220,
// --b50 is the brand base #1a56db) that dashboard.module.css declares, and
// rank is carried by depth of blue: the leading style is the darkest step.

export const B = {
  b00: "#ffffff",
  b05: "#f4f8ff",
  b10: "#e7effd",
  b20: "#d2e2fb",
  b30: "#aec9f7",
  b40: "#7ba6ef",
  b50: "#1a56db",
  b60: "#1546b4",
  b70: "#103790",
  b90: "#05163a",
  ink2: "#334f74",
  ink3: "#6181a8",
  grid: "rgba(17, 68, 160, 0.16)",
} as const;

/** Depth of blue by rank: the leader darkest, the lowest score palest. */
export const RANK_FILL = [B.b70, B.b50, B.b40, B.b30];
