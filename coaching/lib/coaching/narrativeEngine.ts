// Rule-based (no LLM) multi-variant content engine for the detailed report.
// Deterministically picks among several genuinely different paragraph
// variants per person (so the same person always sees the same phrasing on
// reload, but different people in the same interpretive bucket see
// different wording), and scans free-text responses for theme keywords so
// commentary can react to what someone actually wrote.

export function seedFromId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function pickVariant<T>(variants: T[], seed: number, salt: number): T {
  const idx = (seed + salt) % variants.length;
  return variants[idx];
}

export const THEME_KEYWORDS: Record<string, string[]> = {
  confidence: ["scared", "nervous", "afraid", "confiden", "insecur", "worried", "unsure", "doubt", "fear"],
  pressure: ["deadline", "rush", "overtime", "weekend", "pressure", "burnout", "demand"],
  relationship: ["team", "morale", "employee", "staff", "colleague", "manager", "unit", "complaint"],
  transition: ["new", "promot", "hired", "just started", "transition", "degree"],
  personal: ["mother", "family", "personal", "ill", "sick", "health", "upset"],
};
// Priority order when multiple themes match the same text: confidence, personal, pressure, transition, relationship.

export interface ThemeMatch {
  theme: keyof typeof THEME_KEYWORDS;
  snippet: string;
}

export function detectTheme(text: string): ThemeMatch | null {
  const lower = text.toLowerCase();
  const order: (keyof typeof THEME_KEYWORDS)[] = ["confidence", "personal", "pressure", "transition", "relationship"];
  for (const theme of order) {
    for (const kw of THEME_KEYWORDS[theme]) {
      const idx = lower.indexOf(kw);
      if (idx !== -1) {
        const start = Math.max(0, idx - 25);
        const end = Math.min(text.length, idx + kw.length + 25);
        let snippet = text.slice(start, end).trim();
        if (start > 0) snippet = "…" + snippet;
        if (end < text.length) snippet = snippet + "…";
        return { theme, snippet };
      }
    }
  }
  return null;
}

export const THEME_CLAUSES: Record<keyof typeof THEME_KEYWORDS, string[]> = {
  confidence: [
    `You picked up on a confidence/fear signal here ("{snippet}") — noticing that is itself a coaching-relevant skill, since it's often what determines whether support or correction is the right call.`,
    `Worth noting: you flagged an insecurity cue ("{snippet}") rather than only the task itself — that kind of noticing tends to separate people-aware judgment from purely task-focused judgment.`,
    `The language you used ("{snippet}") shows you were reading the emotional stakes of the situation, not just the operational ones.`,
  ],
  pressure: [
    `You also named the workload/time pressure at play ("{snippet}") — a detail that's easy to skip, and one that matters because burnout situations often get miscategorized as pure performance issues.`,
    `You flagged the pressure/deadline angle directly ("{snippet}") — that's the kind of context that usually changes whether a situation calls for a conversation about support versus a conversation about output.`,
    `Pulling out the time-pressure detail ("{snippet}") suggests you're reading causes, not just symptoms.`,
  ],
  relationship: [
    `You brought the team impact into your reasoning ("{snippet}") — looking past the individual to how a situation ripples through a group is a specifically managerial lens.`,
    `Notice that you referenced the wider team context ("{snippet}") rather than treating this as a one-person issue.`,
    `You connected this to team dynamics ("{snippet}"), which usually signals you're weighing second-order effects, not just the immediate ask.`,
  ],
  transition: [
    `You picked up on the newness of the situation ("{snippet}") — early-tenure moments like this often call for a different response than the same issue six months in, and you clearly factored that in.`,
    `Flagging that this is a new/transition situation ("{snippet}") shows you're calibrating your response to timing, not just content.`,
    `You noted the transition context ("{snippet}") explicitly — a detail that changes what "the right response" usually looks like.`,
  ],
  personal: [
    `You named the personal dimension here ("{snippet}") — recognizing when a performance-looking issue is actually a personal one is exactly the distinction this exercise is testing.`,
    `You were specific about the personal circumstance ("{snippet}") rather than treating it as background noise — that specificity usually tracks with better-calibrated responses.`,
    `Calling out the personal context directly ("{snippet}") suggests you weren't reducing this to a performance question.`,
  ],
};
