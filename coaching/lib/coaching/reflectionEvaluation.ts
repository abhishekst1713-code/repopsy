import "server-only";
import { wordCount } from "./textQuality";
import { pickVariant } from "./narrativeEngine";

// Rule-based evaluation of the three "My Learning" sections (learning
// points, keep-doing, stop-doing). Reproducing the participant's own words
// is necessary but not sufficient — this module adds: what theme(s) the
// responses actually touch, whether they're specific/actionable or generic,
// and what a more useful version would add. No LLM is used anywhere in this
// app; this is pattern/keyword-based, same approach as narrativeEngine.ts.

export type SectionKey = "lp" | "kd" | "sd";

export interface ReflectionTheme {
  id: string;
  label: string;
}

const REFLECTION_THEMES: { id: string; label: string; pattern: RegExp }[] = [
  {
    id: "asking-not-telling",
    label: "Asking rather than telling",
    pattern: /ask(ing)?\s*(more\s*)?questions?|rather than (telling|giving (the|them) (the )?answer)|let (them|him|her)\s*(figure|work it out|find)|open[- ]?ended/i,
  },
  {
    id: "coach-vs-counsel",
    label: "Distinguishing coaching from counseling",
    pattern: /coach(ing)?\s*(vs\.?|versus|or)\s*counsel|distinguish|different(iate)?|when to (coach|counsel)|capability\s*(vs\.?|versus)\s*conduct|performance\s*(vs\.?|versus)\s*skill/i,
  },
  {
    id: "self-awareness",
    label: "Noticing a pattern in their own default behaviour",
    pattern: /notice(d)?|realis?ed|didn'?t (realize|know)|surprised (me|to)|pattern|my default|i (tend|tended) to/i,
  },
  {
    id: "guidance-value",
    label: "The value of structure or guidance",
    pattern: /guidance|direction|structure|support|check[- ]?in/i,
  },
  {
    id: "patience-pacing",
    label: "Pacing and patience",
    pattern: /patien|slow(ing)? down|\bpace\b|rush(ing)?|take (my |the )?time/i,
  },
  {
    id: "listening",
    label: "Listening before responding",
    pattern: /listen(ing)?|hear(ing)? (them|him|her) out|empath/i,
  },
];

const VAGUE_PATTERN = /\bbe (a )?better\b|\bimprove (my )?communication\b|\bwork harder\b|\btry (my )?best\b|\bdo better\b|\bbe more (effective|mindful|aware)\b/i;
const CONCRETE_VERB_PATTERN = /\b(ask|write|check|set|practice|practise|use|give|agree|schedule|pause|wait|name|identify|plan)\b/i;

function normalize(text: string): string {
  return text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ");
}

export interface ReflectionSectionEvaluation {
  key: SectionKey;
  themes: ReflectionTheme[];
  interpretation: string;
  specificity: "specific" | "mixed" | "generic";
  specificityNote: string;
  recommendation: string;
  evaluable: boolean;
  evaluabilityNote: string | null;
}

const SECTION_LABELS: Record<SectionKey, string> = {
  lp: "learning points",
  kd: "keep-doing responses",
  sd: "stop-doing responses",
};

const NO_THEME_INTERPRETATION: Record<SectionKey, string[]> = {
  lp: [
    "These responses don't clearly connect back to a specific theme from the exercise — the learning points read as generally true rather than tied to what Phase 1, Phase 2, or the case studies actually showed.",
  ],
  kd: [
    "These responses don't clearly tie back to a specific behaviour demonstrated earlier in this attempt — they read as general good intentions rather than things this exercise specifically surfaced.",
  ],
  sd: [
    "These responses don't clearly name a specific habit this exercise surfaced — they read as general self-improvement goals rather than something this attempt specifically pointed to.",
  ],
};

function buildInterpretation(key: SectionKey, themes: { id: string; label: string }[], seed: number): string {
  if (themes.length === 0) {
    return pickVariant(NO_THEME_INTERPRETATION[key], seed, 50);
  }
  const labels = themes.map((t) => t.label.toLowerCase());
  const sectionNoun = key === "lp" ? "learning" : key === "kd" ? "keep-doing" : "stop-doing";
  if (labels.length === 1) {
    return `The ${sectionNoun} responses center on ${labels[0]} — a theme that connects directly to what this exercise is designed to surface (the gap between working alone and working with guidance).`;
  }
  return `The ${sectionNoun} responses touch on ${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]} — more than one theme, which suggests the reflection drew on more than one part of the attempt rather than restating a single idea three times.`;
}

function assessSpecificity(responses: string[]): { level: "specific" | "mixed" | "generic"; note: string } {
  const assessments = responses.map((r) => {
    if (!r.trim()) return "empty";
    const vague = VAGUE_PATTERN.test(r);
    const concrete = CONCRETE_VERB_PATTERN.test(r) || wordCount(r) >= 12;
    if (vague && !concrete) return "generic";
    if (concrete) return "specific";
    return wordCount(r) >= 6 ? "specific" : "generic";
  });
  const specificCount = assessments.filter((a) => a === "specific").length;
  const generic = assessments.filter((a) => a === "generic").length;

  if (specificCount === responses.length) {
    return {
      level: "specific",
      note: "All three responses name something concrete enough to act on — a specific behaviour, situation, or action, not just a general intention.",
    };
  }
  if (specificCount === 0) {
    return {
      level: "generic",
      note: `All three responses stay at a general level ("${generic > 0 ? "be better" : "a broad intention"}" rather than a specific action) — useful as a direction, but not yet specific enough to notice whether it actually happened.`,
    };
  }
  return {
    level: "mixed",
    note: `${specificCount} of ${responses.length} responses name something concrete enough to act on; the rest stay general — worth tightening those into something as specific as the others.`,
  };
}

function buildRecommendation(key: SectionKey, specificity: "specific" | "mixed" | "generic", seed: number): string {
  if (specificity === "specific") {
    const variants: Record<SectionKey, string[]> = {
      lp: ["Since these are already specific, the next step is simply using them — revisit this list in a few weeks and check which one actually changed how you worked, not just whether you remembered it."],
      kd: ["Since these are already specific, the useful next step is making them visible to someone else (a manager, a peer) who can notice whether they're actually still happening in a month."],
      sd: ["Since these are already specific, the next step is naming a trigger for each — the moment right before the habit usually happens — so there's something concrete to interrupt."],
    };
    return pickVariant(variants[key], seed, 55);
  }
  const variants: Record<SectionKey, string[]> = {
    lp: ["A more useful version would name a specific moment or situation each learning point applies to — 'before giving advice' is more usable than 'communication matters.'"],
    kd: ["A more useful version would name the exact behaviour and when it happens — 'asking what their plan is before I weigh in' rather than 'being supportive.'"],
    sd: ["A more useful version would name the exact trigger moment for the habit to stop — 'jumping in within the first 10 seconds of silence' rather than 'being too directive.'"],
  };
  return pickVariant(variants[key], seed, 56);
}

export function evaluateReflectionSection(
  key: SectionKey,
  responses: string[],
  allSectionResponses: { key: SectionKey; text: string }[],
  seed: number
): ReflectionSectionEvaluation {
  const nonEmpty = responses.filter((r) => r.trim());
  const normalized = nonEmpty.map(normalize);
  const uniqueWithinSection = new Set(normalized).size;

  // A section where all three responses are identical, or where this
  // section's responses duplicate another section's, can't be read as three
  // distinct reflections -- or even as this section's own reflection.
  const duplicatesOtherSection = nonEmpty.length > 0 && allSectionResponses.some(
    (o) => o.key !== key && normalize(o.text) === normalized[0] && normalized.every((n) => n === normalized[0])
  );
  const allIdenticalWithinSection = nonEmpty.length >= 2 && uniqueWithinSection === 1;

  if (nonEmpty.length === 0) {
    return {
      key,
      themes: [],
      interpretation: "",
      specificity: "generic",
      specificityNote: "",
      recommendation: "",
      evaluable: false,
      evaluabilityNote: `No ${SECTION_LABELS[key]} were recorded for this attempt.`,
    };
  }

  if (duplicatesOtherSection || allIdenticalWithinSection) {
    const note = duplicatesOtherSection
      ? `The ${SECTION_LABELS[key]} recorded here are identical to the text saved in another section, so they can't be read as this section's own reflection — whichever field this was actually meant for, it isn't distinguishable from the data.`
      : `All three ${SECTION_LABELS[key]} are the same text repeated — there's one response here, not three, so the "up to three responses" intent of this section can't be assessed.`;
    return {
      key,
      themes: [],
      interpretation: "",
      specificity: "generic",
      specificityNote: "",
      recommendation: "",
      evaluable: false,
      evaluabilityNote: note,
    };
  }

  const combinedText = nonEmpty.join(" ");
  const themes = REFLECTION_THEMES.filter((t) => t.pattern.test(combinedText)).map((t) => ({ id: t.id, label: t.label }));
  const interpretation = buildInterpretation(key, themes, seed);
  const { level, note } = assessSpecificity(responses);
  const recommendation = buildRecommendation(key, level, seed);

  return {
    key,
    themes,
    interpretation,
    specificity: level,
    specificityNote: note,
    recommendation,
    evaluable: true,
    evaluabilityNote: null,
  };
}
