// Labels shared by the PDF report and the result dashboard.
//
// These used to live inside app/report/[id]/ReportMiddle.tsx. The dashboard
// now draws the same behavioural areas and the same crossing, so they moved
// here: one table, read twice, and the two surfaces cannot drift apart.

/**
 * Short forms of the ten behavioural area names, for label columns and chart
 * axes where the full name does not fit. Truncating instead produced
 * "Decision-making and…", which says nothing.
 */
export const AREA_SHORT: Record<string, string> = {
  "Communication and self-expression": "Communication",
  "Decision-making and problem-solving": "Decision-making",
  "Interpersonal relationships": "Relationships",
  "Social interaction and engagement": "Social engagement",
  "Assertiveness and expressing opinions": "Assertiveness",
  "Planning, reflection and uncertainty": "Planning",
  "Composure and emotional expression": "Composure",
  "Outlook, values and beliefs": "Outlook",
  "Self-regard and reputation": "Self-regard",
  "Energy, pace and self-regulation": "Energy and pace",
};

export function areaShort(title: string): string {
  return AREA_SHORT[title] ?? title;
}

export interface QuadrantCrossing {
  key: string;
  title: string;
  xKey: string;
  yKey: string;
  quadrants: [string, string, string, string];
  reads: [string, string, string, string];
}

/**
 * Two behavioural scales crossed into a map. Quadrants are described, never
 * named as types — this instrument establishes no typology, and a type name
 * would imply one. Order is clockwise from top-left, matching QuadrantMap.
 */
export const QUADRANT_MAPS: QuadrantCrossing[] = [
  {
    key: "drive",
    title: "What you lead with, and how fast",
    xKey: "focus",
    yKey: "pace",
    quadrants: [
      "Quick and task-led",
      "Quick and people-led",
      "Considered and people-led",
      "Considered and task-led",
    ],
    reads: [
      "You move early and the work sets the agenda. Strongest where delay is the expensive thing; worth watching when people need bringing along.",
      "You move early and bring people with you. Strongest in a stalled room; worth watching that pace does not outrun the detail.",
      "You take your time and keep the relationship in view. Strongest on anything that needs buy-in; worth watching when a decision is simply overdue.",
      "You take your time and the work sets the agenda. Strongest on decisions that must hold up; worth watching that others do not read care as reluctance.",
    ],
  },
  {
    key: "voice",
    title: "How you speak, and from where",
    xKey: "directness",
    yKey: "steering",
    quadrants: [
      "Direct, and leading",
      "Tactful, and leading",
      "Tactful, and supporting",
      "Direct, and supporting",
    ],
    reads: [
      "You set the direction and say the hard thing. Nobody has to interpret you; the risk is that the room stops arguing back.",
      "You set the direction and work around the edges of a point. Easy to follow; the risk is that the hard message arrives late or softened.",
      "You work inside someone else's structure and handle people carefully. Low friction; the risk is that your view never reaches the decision.",
      "You work inside someone else's structure and still say what you think. Often the most useful voice in a room, provided it is invited.",
    ],
  },
];

/**
 * Which quadrant a pair of scale positions falls in, as an index into the
 * clockwise-from-top-left arrays above.
 */
export function quadrantIndex(x: number, y: number): 0 | 1 | 2 | 3 {
  const col = x >= 50 ? 1 : 0;
  const row = y >= 50 ? 1 : 0;
  return row === 0 ? ((col === 0 ? 0 : 1) as 0 | 1) : ((col === 0 ? 3 : 2) as 2 | 3);
}
