import "server-only";
// Rule-based interpretation of the three written reflection sections that the
// exercise already collects ("Most Significant Learning Points", "Keep Doing"
// and "Stop Doing" responses).
//
// No LLM is involved anywhere in this report. This module does three things,
// all of them deterministic:
//
//   1. Identifies which leadership themes a participant's own words touch,
//      using keyword/pattern matching (REFLECTION_THEMES below).
//   2. Judges how specific the writing is — a reflection naming a person, a
//      behaviour or a situation can be acted on; "be a better leader" cannot.
//   3. Cross-checks each theme against the participant's own ratings. If
//      someone writes that they want to stop deciding everything themselves
//      and their decision-ownership ratings are indeed their highest, the
//      report says the two agree. If the ratings do not show that pattern,
//      the report says so rather than pretending they do.
//
// Nothing here invents motives or outcomes, and the participant's words are
// never rewritten — they are quoted verbatim in the report and interpreted
// alongside, not in place of, the quote.
import type { ThemeId } from "./evidenceMap";
import type { StyleCode } from "./content";

export type ReflectionKey = "learn" | "keep" | "stop";

export const REFLECTION_TITLES: Record<ReflectionKey, string> = {
  learn: "Most Significant Learning Points",
  keep: '"Keep Doing" Responses',
  stop: '"Stop Doing" Responses',
};

export const REFLECTION_SHORT: Record<ReflectionKey, string> = {
  learn: "learning points",
  keep: "keep-doing notes",
  stop: "stop-doing notes",
};

export interface ReflectionTheme {
  id: string;
  label: string;
  /** What this theme is about, in the report's voice. */
  gloss: string;
  pattern: RegExp;
  /** Behaviour theme in the participant's ratings that would corroborate this. */
  relatedTheme?: ThemeId;
  /** Style whose score would corroborate this. */
  relatedStyle?: StyleCode;
  /** The reading of their ratings that would agree with the reflection. */
  expect: "high" | "low";
}

const REFLECTION_THEMES: ReflectionTheme[] = [
  {
    id: "adapt-to-person",
    label: "Matching style to the person and the situation",
    gloss: "matching your approach to the person's stage rather than using one approach for everyone",
    pattern:
      /adapt|flex(ible|ibility)?|situational|one size|different (people|employees|staff|approach|style)|depend(s|ing) on|accordin?g to (the )?(person|situation|individual)|vary|tailor|readiness|development level|not (the )?same (for|approach)/i,
    expect: "high",
  },
  {
    id: "delegate-more",
    label: "Handing over decisions and goals",
    gloss: "letting capable people own the decision rather than the task only",
    pattern:
      /delegat|hand(ing)? (it |them |over)|let (them|him|her|people|others)\s*(take|lead|decide|own|run)|empower|give (them|more) (autonomy|ownership|freedom|space|responsib)|step back|trust (them|people|my team)|own(ership)? of (the )?(decision|goal)/i,
    relatedTheme: "autonomy",
    expect: "low",
  },
  {
    id: "stop-over-directing",
    label: "Easing off instruction and control",
    gloss: "pulling back from supplying the method when the person already has it",
    pattern:
      /micro[- ]?manag|over[- ]?(direct|instruct|control|involv)|stop (telling|instructing|controlling|deciding|doing it (for|myself))|spoon[- ]?feed|hand[- ]?hold|too (much )?(direct|control|involved|hands[- ]?on)|interfer|take over|do(ing)? it myself|solv(e|ing) (it|everything|their problems) (for|myself)|jump(ing)? in (with|to)/i,
    relatedTheme: "ownership",
    expect: "high",
  },
  {
    id: "ask-not-tell",
    label: "Asking before telling",
    gloss: "opening with a question rather than an instruction",
    pattern:
      /ask(ing)? (more |better |open )?questions?|rather than (telling|instructing)|instead of (telling|giving (the |them )?(the )?answer)|open[- ]?ended|let (them|him|her) (figure|work (it )?out|think)|not (jump|rush) to (the )?(answer|solution)/i,
    relatedTheme: "participation",
    expect: "high",
  },
  {
    id: "listening",
    label: "Listening and inviting concerns",
    gloss: "hearing the other person's read of the task before responding",
    pattern:
      /listen|hear (them|him|her|people) out|interrupt|let (them|people) (speak|finish|talk)|empath|acknowledge (their|the) (concern|feeling|view)|two[- ]?way|sounding board|invite (concern|idea|input|feedback)/i,
    relatedTheme: "participation",
    expect: "high",
  },
  {
    id: "feedback",
    label: "Giving feedback more usefully",
    gloss: "making performance feedback regular, specific and timely",
    pattern:
      /feedback|check[- ]?in|one[- ]?(to|on)[- ]?one|1[- ]?(to|on)[- ]?1|follow[- ]?up|review (progress|performance)|tell (them|people) (how|where) they (are|stand)|constructive|correct(ing|ion)?/i,
    relatedTheme: "feedback",
    expect: "high",
  },
  {
    id: "recognition",
    label: "Recognition, praise and appreciation",
    gloss: "naming good work out loud rather than assuming it is known",
    pattern:
      /praise|recogni[sz]|appreciat|acknowledg(e|ing) (effort|work|progress|contribution)|celebrat|thank|credit|encourag|motivat|reward/i,
    relatedTheme: "encouragement",
    expect: "high",
  },
  {
    id: "clarity",
    label: "Clarity of expectations and purpose",
    gloss: "making the task, the standard and the reason explicit",
    pattern:
      /clear(er|ly|ity)?|expectation|clarif|specific (instruction|step|direction)|set (the )?(standard|goal|context)|explain (why|the (reason|rationale|purpose))|align(ment)?|brief(ing)?|define/i,
    relatedTheme: "direction",
    expect: "high",
  },
  {
    id: "patience",
    label: "Pace and patience",
    gloss: "allowing learning to take the time it takes",
    pattern:
      /patien|impatien|slow(ing)? down|rush(ing|ed)?|\bpace\b|take (my |the )?time|give (them |it )?time|not (be )?(so )?quick/i,
    expect: "high",
  },
  {
    id: "support-confidence",
    label: "Building confidence in capable people",
    gloss: "reassurance and encouragement for someone who can do the work but doubts it",
    pattern:
      /confiden|reassur|self[- ]?belief|doubt|nervous|anxious|hesitant|afraid|safe (space|to fail)|psychological safety|build (them|their) up/i,
    relatedTheme: "encouragement",
    relatedStyle: "S3",
    expect: "high",
  },
  {
    id: "self-awareness",
    label: "Noticing their own default pattern",
    gloss: "recognising the style you fall back on without choosing it",
    pattern:
      /my default|i (tend|tended|used) to|realis|realiz|noticed|surprised|didn'?t (know|realise|realize)|became aware|aware (that|of)|my (own )?(style|habit|pattern|instinct|tendency)|reflect(ion|ed)? on (my|myself)|blind spot/i,
    expect: "high",
  },
  {
    id: "coaching-struggler",
    label: "Staying with someone who is struggling",
    gloss: "keeping involvement high exactly when a learner loses confidence",
    pattern:
      /struggl|overwhelm|discourag|demotivat|confus|stuck|give up|quit|frustrat|handhold through|stay (close|with (them|him|her))/i,
    relatedStyle: "S2",
    expect: "high",
  },
];

export interface SectionItem {
  /** 1-based position as the participant entered it. */
  position: number;
  text: string;
  wordCount: number;
  /** Themes this entry touches. */
  themeIds: string[];
  /** Too short / repeated to interpret on its own. */
  thin: boolean;
}

export type Specificity = "specific" | "mixed" | "general";

export interface ThemeFinding {
  theme: ReflectionTheme;
  /** Which entries (1-3) raised it, within this section. */
  positions: number[];
}

export interface ReflectionSectionAnalysis {
  key: ReflectionKey;
  title: string;
  items: SectionItem[];
  findings: ThemeFinding[];
  specificity: Specificity;
  specificityNote: string;
  /** Interpretation of what the section says, in the report's voice. */
  interpretation: string;
  /** Present only when the section is empty or unusable. */
  unusable: string | null;
}

export interface ReflectionAnalysis {
  sections: ReflectionSectionAnalysis[];
  /** Theme ids raised anywhere in the three sections. */
  allThemeIds: string[];
  /** Themes raised in more than one section — the participant's own through-line. */
  recurringThemeIds: string[];
  totalWords: number;
  anyContent: boolean;
}

const VAGUE =
  /\b(be (a )?better|do better|improve (my )?(self|communication|leadership|skills?)|work harder|try (my )?best|be more (effective|positive|professional|mindful)|good leader|everything|nothing)\b/i;
const CONCRETE_VERB =
  /\b(ask|asked|write|wrote|check|set|schedule|practice|practise|use|give|gave|agree|pause|wait|name|identify|plan|delegate|listen|explain|review|stop|start|begin|meet|share|record|track|allow|hand|let)\b/i;
const SPECIFIC_CONTEXT =
  /\b(my (team|report|manager|staff|colleague)|team member|junior|senior|new (joiner|hire|starter)|project|meeting|one[- ]?(to|on)[- ]?one|weekly|daily|monthly|deadline|client|shift|situation \d|style \d|s[1-4]\b)/i;

export function wordCount(text: string): number {
  const t = text.trim();
  if (!t) return 0;
  return t.split(/\s+/).length;
}

function normalise(text: string): string {
  return text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ");
}

function assessSpecificity(items: SectionItem[], raw: string): {
  level: Specificity;
  note: string;
} {
  const usable = items.filter((i) => !i.thin);
  if (usable.length === 0) {
    return {
      level: "general",
      note: "There is not enough written here to work with — a sentence per point would make these usable later.",
    };
  }
  const hasContext = SPECIFIC_CONTEXT.test(raw);
  const hasVerb = CONCRETE_VERB.test(raw);
  const vague = VAGUE.test(raw);
  const avgWords = usable.reduce((s, i) => s + i.wordCount, 0) / usable.length;

  if (hasContext && hasVerb && avgWords >= 8 && !vague) {
    return {
      level: "specific",
      note: "These are written specifically enough to be acted on — they name a behaviour and a context, not an intention.",
    };
  }
  if ((hasVerb && avgWords >= 6) || hasContext) {
    return {
      level: "mixed",
      note: "These name real behaviours but leave the occasion open. Adding when and with whom turns each one into something you can check at the end of a week.",
    };
  }
  return {
    level: "general",
    note: "These read as intentions rather than actions. The test of a usable note is whether someone else could tell, a week later, whether you did it.",
  };
}

function listLabels(findings: ThemeFinding[], limit = 3): string {
  const labels = findings.slice(0, limit).map((f) => f.theme.gloss);
  if (labels.length === 0) return "";
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return `${labels.slice(0, -1).join("; ")}; and ${labels[labels.length - 1]}`;
}

const LEARN_OPENERS = [
  "What you took from the module centres on",
  "Your learning points converge on",
  "The learning you recorded is mostly about",
];
const KEEP_OPENERS = [
  "What you want to protect is",
  "The behaviour you intend to keep is",
  "You chose to carry forward",
];
const STOP_OPENERS = [
  "What you want to stop is",
  "The habit you have decided to interrupt is",
  "You singled out, as the thing to drop,",
];

function openerFor(key: ReflectionKey, seed: number): string {
  const bank = key === "learn" ? LEARN_OPENERS : key === "keep" ? KEEP_OPENERS : STOP_OPENERS;
  return bank[((seed % bank.length) + bank.length) % bank.length];
}

function buildInterpretation(
  key: ReflectionKey,
  findings: ThemeFinding[],
  items: SectionItem[],
  seed: number
): string {
  const usable = items.filter((i) => !i.thin);
  if (usable.length === 0) {
    return `This section was left too brief to interpret. Returning to it later — one full sentence per line — would give you something to measure the next thirty days against.`;
  }
  if (findings.length === 0) {
    const perSection: Record<ReflectionKey, string> = {
      learn:
        "Your learning points do not settle on one of the themes this exercise examines — they read as general observations rather than something your own ratings pointed to. Reading them next to the style analysis in this report is likely to sharpen them.",
      keep:
        "What you want to keep doing is not tied to a specific behaviour from the eight situations, so it will be hard to tell later whether you kept it. Naming the situation it applies to would fix that.",
      stop:
        "What you want to stop is written as a general intention rather than a specific habit, which makes it difficult to notice when it happens. The behaviours in this report that you rated highest are the most likely candidates.",
    };
    return perSection[key];
  }

  const opener = openerFor(key, seed);
  const body = listLabels(findings);
  const spread = findings.filter((f) => f.positions.length > 1);
  const depth =
    spread.length > 0
      ? ` You returned to the same idea in more than one line, which usually means it is the one that actually landed.`
      : findings.length >= 3
        ? ` Each line goes somewhere different, so this is a broad set of intentions rather than a single focus.`
        : "";

  return `${opener} ${body}.${depth}`;
}

export function analyseReflections(learning: {
  learn?: (string | null | undefined)[];
  keep?: (string | null | undefined)[];
  stop?: (string | null | undefined)[];
}): ReflectionAnalysis {
  const keys: ReflectionKey[] = ["learn", "keep", "stop"];
  const sections: ReflectionSectionAnalysis[] = [];
  const themeCount = new Map<string, Set<ReflectionKey>>();
  let totalWords = 0;

  for (const key of keys) {
    const rawList = learning[key] || [];
    const seen = new Set<string>();
    const items: SectionItem[] = [];

    for (let i = 0; i < 3; i++) {
      const text = (typeof rawList[i] === "string" ? (rawList[i] as string) : "").trim();
      const wc = wordCount(text);
      const norm = normalise(text);
      const duplicate = norm.length > 0 && seen.has(norm);
      if (norm) seen.add(norm);
      const thin = wc < 3 || duplicate;
      const themeIds = text
        ? REFLECTION_THEMES.filter((t) => t.pattern.test(text)).map((t) => t.id)
        : [];
      items.push({ position: i + 1, text, wordCount: wc, themeIds, thin });
      totalWords += wc;
    }

    const raw = items.map((i) => i.text).join(" · ");
    const findings: ThemeFinding[] = [];
    for (const theme of REFLECTION_THEMES) {
      const positions = items.filter((i) => i.themeIds.includes(theme.id)).map((i) => i.position);
      if (positions.length > 0) {
        findings.push({ theme, positions });
        if (!themeCount.has(theme.id)) themeCount.set(theme.id, new Set());
        themeCount.get(theme.id)!.add(key);
      }
    }
    // Most-mentioned themes first, then declaration order.
    findings.sort((a, b) => b.positions.length - a.positions.length);

    const spec = assessSpecificity(items, raw);
    const seed = items.reduce((s, i) => s + i.wordCount * i.position, 0);
    const hasAnyText = items.some((i) => i.text.length > 0);

    sections.push({
      key,
      title: REFLECTION_TITLES[key],
      items,
      findings,
      specificity: spec.level,
      specificityNote: spec.note,
      interpretation: buildInterpretation(key, findings, items, seed),
      unusable: hasAnyText ? null : "No responses were recorded in this section.",
    });
  }

  const allThemeIds = Array.from(themeCount.keys());
  const recurringThemeIds = allThemeIds.filter((id) => (themeCount.get(id)?.size || 0) > 1);

  return {
    sections,
    allThemeIds,
    recurringThemeIds,
    totalWords,
    anyContent: totalWords > 0,
  };
}

export function reflectionThemeById(id: string): ReflectionTheme | undefined {
  return REFLECTION_THEMES.find((t) => t.id === id);
}

export { REFLECTION_THEMES };
