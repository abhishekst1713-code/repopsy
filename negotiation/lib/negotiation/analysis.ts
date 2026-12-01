// Negotiation Style — report analysis engine.
//
// Everything the redesigned middle pages show is derived here. It is
// deterministic and rule-based: no model calls, no randomness, no stored
// narrative. The same 12 letters always produce the same report.
//
// It deliberately does NOT touch ./scoring.ts. That module is what the submit
// route writes to the database and what scripts/check-scoring.ts pins, so its
// totals, dominant-style pick and tie handling stay exactly as they were. The
// scores are recomputed here only to cross-check the stored row; where the two
// disagree the stored values win and `storedMismatch` is set, because the
// stored row is what the respondent was shown when they finished.
//
// The second lens this module adds — the concession posture of each chosen
// option — is defined in ./optionMeta.ts and is read off the option wording,
// not off the score key. It exists because the key and the wording do not
// always agree; see SCORING_NOTES.
import "server-only";

import { bandFor, type Band } from "./bands";
import { ROW_COLUMNS, COLUMN_STYLES, type NegStyle } from "./scoreKey";
import { NEGOTIATION_SITUATIONS } from "./situations";
import { STYLE_NAMES, STYLE_DESCRIPTIONS, STYLE_TIPS } from "./styles";
import {
  OPTION_META,
  POSTURES,
  POSTURE_ORDER,
  LEVERAGE_SITUATIONS,
  DIVERGENT_OPTIONS,
  SITUATION_GIST,
  type Posture,
} from "./optionMeta";

export type Letter = "A" | "B" | "C" | "D";

/** Re-exported so the report pages keep importing bands from one place. */
export { bandFor, type Band };

export const STYLE_ORDER: NegStyle[] = ["B", "C", "A", "N"];
export const TOTAL_SITUATIONS = 12;

/** Column position each style occupies on the original DOOR worksheet. */
export const STYLE_COLUMN: Record<NegStyle, number> = { B: 1, C: 2, A: 3, N: 4 };

export const STYLE_COLOUR: Record<NegStyle, string> = {
  B: "#1d4ed8",
  C: "#0d9488",
  A: "#b45309",
  N: "#6d28d9",
};

/** One-line account of what each style's column rewards, used in headings. */
export const STYLE_SHORT: Record<NegStyle, string> = {
  B: "Holds a steady middle line between firmness and flexibility",
  C: "Protects the relationship, often by absorbing the cost",
  A: "Pursues the result and defends your own side of the deal",
  N: "Looks for a trade that leaves both sides better off",
};

export interface ChoiceRow {
  sid: number;
  title: string;
  scenario: string;
  /** The scenario in a few words, for tables where the full text will not fit. */
  gist: string;
  letter: Letter;
  optionText: string;
  /** Style the answer key scores this option as. */
  style: NegStyle;
  styleName: string;
  /** Worksheet column, 1-4. */
  column: number;
  /** Plain reading of what the option does. */
  does: string;
  posture: Posture;
  postureLabel: string;
  /** Set when the key's style and the option's wording pull apart. */
  divergenceNote: string | null;
}

/**
 * A behavioural continuum with the respondent placed on it. Each one is read
 * off what the chosen options would actually do, not off the style key, which
 * is why the two can disagree.
 */
export interface Dimension {
  name: string;
  /** The pole at 0. */
  left: string;
  /** The pole at 100. */
  right: string;
  /** 0-100. 50 means the two poles are equally represented. */
  position: number;
  /** One line describing where the respondent sits and what it means. */
  reading: string;
}

export interface StyleRow {
  code: NegStyle;
  name: string;
  description: string;
  short: string;
  column: number;
  colour: string;
  score: number;
  /** score / 12, as a whole percentage. */
  share: number;
  /** Competition rank: ties share a rank, the next rank is skipped. */
  rank: number;
  tied: boolean;
  isTop: boolean;
  /** Situations whose chosen option scored into this style. */
  situations: number[];
  /** The respondent's own choices that scored here, for evidence. */
  evidence: ChoiceRow[];
  /** Strength band this score falls in. */
  band: Band;
  /** How this style reads in a person at this band. */
  bandNarrative: string;
}

export interface Pattern {
  title: string;
  /** What the answers show. Countable, checkable, no interpretation. */
  observation: string;
  /** A tentative reading of that observation. Always hedged. */
  reading: string;
  /** Another reading the same evidence would support. */
  alternative: string;
  /** Situations this rests on. */
  evidence: number[];
  question: string;
}

export interface PostureRow {
  key: Posture;
  label: string;
  definition: string;
  colour: string;
  count: number;
  share: number;
  situations: number[];
}

export interface WeekPlan {
  week: string;
  focus: string;
  actions: string[];
  indicator: string;
}

export interface Scenario {
  setting: string;
  prepare: string;
  say: string;
}

export interface ScoringNote {
  title: string;
  kind: "method" | "limitation";
  text: string;
}

export interface NegotiationAnalysis {
  scores: Record<NegStyle, number>;
  styleRows: StyleRow[];
  /** Highest-scoring styles, in worksheet order. More than one means a tie. */
  topStyles: NegStyle[];
  isTie: boolean;
  /** First of topStyles. Matches scoring.ts's primaryCode. */
  primary: NegStyle;
  /** Runner-up by score, or null when every style tied at the top. */
  secondary: NegStyle | null;
  maxScore: number;
  minScore: number;
  spread: number;
  /** Styles that scored nothing at all. */
  absent: NegStyle[];
  /** "concentrated" | "leaning" | "spread" — how far from even the profile is. */
  shape: "concentrated" | "leaning" | "spread";
  shapeLine: string;

  choices: ChoiceRow[];
  postureRows: PostureRow[];
  leadPostures: PostureRow[];
  unusedPostures: PostureRow[];
  /** Situations where a concession was made at all (claim, trade or concede). */
  movedCount: number;
  /** Of those, how many attached a price or a condition (claim or trade). */
  pricedCount: number;

  patterns: Pattern[];
  divergentChoices: ChoiceRow[];

  /** The four behavioural continua shown on the patterns page. */
  dimensions: Dimension[];
  /** How this profile is likely to read to the people across the table. */
  perception: string[];
  /** What the profile suggests happens when the negotiation is pushed. */
  underPressure: string;
  /** What someone sitting opposite this profile would do well to know. */
  workingWithYou: string[];

  headline: string;
  scoreLine: string;
  findings: { label: string; text: string }[];
  strengths: string[];
  tradeoffs: string[];
  priority: { title: string; why: string; firstStep: string };
  implications: { area: string; text: string }[];

  scenarios: Scenario[];
  techniques: { name: string; text: string }[];
  weeks: WeekPlan[];
  reflection: string[];
  /** The original style tips for the dominant (or tied dominant) style. */
  primaryTips: string[];
  /** Drills for the concession posture the respondent used least. */
  rangeTips: string[];

  storedMismatch: boolean;
  scoringNotes: ScoringNote[];
}

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

/** "a, b and c" / "a or b" — a readable list, not a join. */
function words(items: string[], conj = "and"): string {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} ${conj} ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} ${conj} ${items[items.length - 1]}`;
}

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

function pct(n: number, of: number): number {
  return of === 0 ? 0 : Math.round((n / of) * 100);
}

/* ------------------------------------------------------------------ */
/* interpretation layer                                                */
/* ------------------------------------------------------------------ */

/** How each style reads in a person who scores high, mid or low on it. */
const BAND_NARRATIVE: Record<NegStyle, { high: string; mid: string; low: string }> = {
  B: {
    high: "An even-handed approach is central to how you negotiate. You look for the settlement both sides can live with and are unlikely to let a discussion turn into a contest. People tend to find you reasonable and steady to deal with.",
    mid: "You can take the even-handed line when the situation calls for it, without it being your default. Where the gap is small you will meet in the middle; you do not reach for the midpoint automatically.",
    low: "Splitting the difference is not how you resolve things. You are more likely to argue a position or restructure the deal than settle on the midpoint — which protects you from conceding out of habit, and can make agreement slower to reach.",
  },
  C: {
    high: "The relationship carries real weight in your decisions. You read how the other side is placed and will absorb a cost to keep things on good terms. People are likely to describe you as fair and easy to deal with — and, in time, as someone whose goodwill can be counted on a little too readily.",
    mid: "You take the other party's position into account without being governed by it. Where the relationship matters you will give ground; where it does not, you are content to hold your own line.",
    low: "You keep the relationship and the terms apart. You are unlikely to soften a position because the other side is under pressure, which keeps your terms consistent — and can read as detachment at moments when visible flexibility would have been worth more than the sum in dispute.",
  },
  A: {
    high: "You negotiate to win the point. You say what you want early, defend your own side of the deal and are comfortable with the other party knowing exactly where you stand. That gets results, and it means the impression you leave is decided more by how you say things than by what you ask for.",
    mid: "You will press your case when it matters without making every negotiation a contest. You can hold your ground, and you appear to choose when to.",
    low: "Pressing hard for your own side is not your instinct. You are unlikely to be experienced as aggressive — and equally unlikely to claim value that was there to be claimed, particularly when the other party opens confidently.",
  },
  N: {
    high: "You treat a negotiation as a problem with more than one variable in it. You look for the exchange, the substitute or the condition that leaves both sides better off, and you will keep a conversation open rather than reduce it to a single number. This is the most durable of the four approaches, and it is clearly yours.",
    mid: "You will look for a trade when one is available, without it being the first thing you reach for. Given more than price to work with, you tend to use it.",
    low: "Building a deal out — conditions, substitutes, staged terms — is not where you naturally go. You are more likely to answer the request as it was put. That is quicker, and it leaves value unclaimed wherever a trade existed.",
  },
};

function bandNarrativeFor(code: NegStyle, level: Band["level"]): string {
  const n = BAND_NARRATIVE[code];
  return level >= 3 ? n.high : level === 2 ? n.mid : n.low;
}

/** First impression each dominant style tends to leave. */
const STYLE_PERCEPTION: Record<NegStyle, string> = {
  B: "Even-handed and hard to provoke. People expect a reasonable hearing from you, and usually get one.",
  C: "Approachable and considerate. The other side generally comes away from a negotiation with you feeling well treated.",
  A: "Clear and direct. People know your position early and rarely have to guess what you want.",
  N: "Constructive and inventive. Counterparts tend to find that talking to you opens options rather than closing them.",
};

/** What the habitual concession move adds to that impression. */
const POSTURE_PERCEPTION: Record<Posture, string> = {
  hold: "Your terms are taken seriously, because you do not move them casually. The cost is being read as immovable before your alternative has been heard.",
  claim: "You come across as someone who knows what their flexibility is worth. Where the other side is under pressure, that can be heard as using the moment rather than covering a cost.",
  trade: "You come across as someone who deals rather than dictates, which keeps conversations alive even when the numbers start far apart.",
  concede: "You are easy to deal with, and people notice. Over time, ease can quietly become what is expected of you rather than what is appreciated.",
  defer: "You come across as careful rather than hasty. Used often, it also leaves the other side setting the pace.",
};

/** What the habitual move suggests happens when the negotiation is pushed. */
const POSTURE_PRESSURE: Record<Posture, string> = {
  hold: "Under pressure your instinct is to restate rather than reshape. You are unlikely to be talked out of a position you have thought through — and equally unlikely to notice the moment the other side stopped looking for a way through.",
  claim: "Under pressure you reach for the number. Being able to say what something costs keeps you calm in a conversation that unsettles most people, and it can make a negotiation feel transactional to someone who came in expecting a discussion.",
  trade: "Under pressure you reach for another variable rather than another concession. That keeps you in conversations a firmer negotiator would already be out of — and it means you rarely walk away, including on the occasions when walking away was the better move.",
  concede: "Under pressure you tend to resolve the discomfort rather than the disagreement. The point gets settled quickly, and it settles closer to their position than to yours.",
  defer: "Under pressure you buy time rather than commit. That keeps you out of promises made in the heat of a moment, and it means the decisive part of a negotiation often happens when you are not in the room.",
};

/** What a counterpart should know, given the respondent's primary style. */
const STYLE_ADVICE: Record<NegStyle, string> = {
  B: "Bring a proposal that is visibly fair rather than one you mean to be negotiated down from. An opening pitched a long way from the middle will be read as a tactic, and it costs credibility you then have to buy back.",
  C: "Say plainly what you need and why you need it. A stated need will be met more readily than a bargained one — and if you press an advantage here you will get it, along with a quieter relationship afterwards.",
  A: "Arrive with your position worked out and your reasoning ready. A case that is argued will be respected; one that is merely implied will not. Do not expect a silence to be filled on your behalf.",
  N: "Bring more than one variable. Given something to trade, this is a counterpart who will build a better deal than you asked for; given a single number, you waste the thing they are best at.",
};

/** What the habitual concession move means for the person opposite. */
const POSTURE_ADVICE: Record<Posture, string> = {
  hold: "Do not read a firm no as the end of the conversation. Ask instead what would have to be true for the answer to change — this is someone who moves on reasons rather than on pressure.",
  claim: "Expect a price on anything you ask for. Work out before you start which of your requests are worth paying for and which you can drop without losing anything.",
  trade: "Have your own list of what you can give before you arrive. This is a counterpart who will look for an exchange, and an unprepared one simply ends up giving more than they meant to.",
  concede: "Take some care here. Agreement comes more readily than argument, which means you can carry a point you did not deserve and pay for it later in the relationship rather than in the deal.",
  defer: "Settle at the start who decides and by when. Otherwise the conversation closes without a decision in it and reopens on their timing rather than yours.",
};

/**
 * What a strong preference for each move suggests about the person, as
 * distinct from what it does to the deal. These lead the patterns page: the
 * counts behind them are shown underneath, as the evidence rather than the
 * finding.
 */
const POSTURE_PSYCH: Record<Posture, string> = {
  hold: "Repeating a position this often usually points to something being protected rather than something being calculated — most often the sense that your terms are reasonable and should not need defending twice. It is a quiet kind of confidence, and it holds until the moment the other side needs a reason rather than a repetition.",
  claim: "Reaching for the number this consistently suggests you are comfortable making value explicit, which most people are not. What is worth watching is whether the figure is doing a job a conversation could do: a price is easier to state than a disagreement.",
  trade: "Looking for the exchange this often suggests you experience a negotiation as a problem to be solved rather than a contest to be won. That is the most durable of the four dispositions — and the one most likely to concede in small, reasonable increments, because each one felt like progress.",
  concede: "A pattern this strong is rarely about the money. More often it is about what an unresolved disagreement feels like to sit in. Settling quickly restores the relationship to comfort, and does it at your own expense, which is why the cost accumulates quietly rather than announcing itself.",
  defer: "Stepping out of the moment this consistently suggests you would rather be right later than quick now. The instinct protects you from commitments made under pressure. Its cost is that the decisive part of a negotiation keeps happening while you are out of the room.",
};

/** Each posture as a subject, for the sentence that opens a pattern. */
const POSTURE_NOUN: Record<Posture, string> = {
  hold: "Holding the line",
  claim: "Pricing what you give",
  trade: "Trading",
  concede: "Conceding",
  defer: "Deferring",
};

/** Each posture as a gerund, so the definition can be read into a sentence. */
const POSTURE_GERUND: Record<Posture, string> = {
  hold: "holding the position you stated and declining to move from it",
  claim: "moving, but pricing the move in your own favour",
  trade: "moving only in exchange for a condition, a substitute or cost recovery",
  concede: "giving the other side what they asked for, at your own cost",
  defer: "not settling the point in the room — checking, delaying or redirecting instead",
};

/** Each posture as a verb phrase, for sentences the short label cannot carry. */
const POSTURE_VERB: Record<Posture, string> = {
  hold: "held a position and left it there",
  claim: "moved and priced the move in your own favour",
  trade: "made your movement conditional on something coming back",
  concede: "simply gave the other side what they had asked for",
  defer: "took a decision away rather than settling it",
};

/** Where a position on a continuum falls, as a five-step reading. */
function poleOf(position: number): 0 | 1 | 2 | 3 | 4 {
  if (position <= 20) return 0;
  if (position <= 42) return 1;
  if (position < 58) return 2;
  if (position < 80) return 3;
  return 4;
}

/* ------------------------------------------------------------------ */
/* the engine                                                          */
/* ------------------------------------------------------------------ */

export function buildNegotiationAnalysis(
  answersInput: unknown,
  stored?: { scores?: Partial<Record<NegStyle, number>> | null }
): NegotiationAnalysis | null {
  const raw = (answersInput ?? {}) as Record<string | number, unknown>;

  // Read the 12 answers. A report can only be built from a complete sheet;
  // anything else returns null and the page falls back to its plain view.
  const letters: Record<number, Letter> = {};
  for (let sid = 1; sid <= TOTAL_SITUATIONS; sid++) {
    const v = raw[sid] ?? raw[String(sid)];
    if (typeof v !== "string") return null;
    const L = v.trim().toUpperCase();
    if (L !== "A" && L !== "B" && L !== "C" && L !== "D") return null;
    letters[sid] = L;
  }

  /* --- choices and scores ------------------------------------------ */

  const choices: ChoiceRow[] = [];
  const computed: Record<NegStyle, number> = { B: 0, C: 0, A: 0, N: 0 };

  for (const sit of NEGOTIATION_SITUATIONS) {
    const letter = letters[sit.id];
    const colIndex = ROW_COLUMNS[sit.id].indexOf(letter);
    const style = COLUMN_STYLES[colIndex];
    computed[style] += 1;

    const meta = OPTION_META[sit.id][letter];
    const divergence = DIVERGENT_OPTIONS.find((d) => d.sid === sit.id && d.letter === letter);

    choices.push({
      sid: sit.id,
      title: sit.title,
      scenario: sit.text,
      gist: SITUATION_GIST[sit.id],
      letter,
      optionText: sit.options[letter],
      style,
      styleName: STYLE_NAMES[style],
      column: colIndex + 1,
      does: meta.does,
      posture: meta.posture,
      postureLabel: POSTURES[meta.posture].label,
      divergenceNote: divergence ? divergence.note : null,
    });
  }

  // The stored row is the source of truth for the numbers on the page.
  const scores: Record<NegStyle, number> = { B: 0, C: 0, A: 0, N: 0 };
  let storedMismatch = false;
  for (const code of STYLE_ORDER) {
    const s = stored?.scores?.[code];
    if (typeof s === "number") {
      scores[code] = s;
      if (s !== computed[code]) storedMismatch = true;
    } else {
      scores[code] = computed[code];
    }
  }

  /* --- style rows --------------------------------------------------- */

  const maxScore = Math.max(...STYLE_ORDER.map((c) => scores[c]));
  const minScore = Math.min(...STYLE_ORDER.map((c) => scores[c]));
  const topStyles = STYLE_ORDER.filter((c) => scores[c] === maxScore);
  const isTie = topStyles.length > 1;
  const primary = topStyles[0];

  const byScore = [...STYLE_ORDER].sort((a, b) => {
    const d = scores[b] - scores[a];
    return d !== 0 ? d : STYLE_ORDER.indexOf(a) - STYLE_ORDER.indexOf(b);
  });
  const secondary = byScore.find((c) => scores[c] < maxScore) ?? null;

  const styleRows: StyleRow[] = byScore.map((code) => {
    const score = scores[code];
    const evidence = choices.filter((c) => c.style === code);
    return {
      code,
      name: STYLE_NAMES[code],
      description: STYLE_DESCRIPTIONS[code],
      short: STYLE_SHORT[code],
      column: STYLE_COLUMN[code],
      colour: STYLE_COLOUR[code],
      score,
      share: pct(score, TOTAL_SITUATIONS),
      rank: STYLE_ORDER.filter((o) => scores[o] > score).length + 1,
      tied: STYLE_ORDER.some((o) => o !== code && scores[o] === score),
      isTop: score === maxScore,
      situations: evidence.map((e) => e.sid),
      evidence,
      band: bandFor(score),
      bandNarrative: bandNarrativeFor(code, bandFor(score).level),
    };
  });

  const absent = STYLE_ORDER.filter((c) => scores[c] === 0);
  const spread = maxScore - minScore;

  const shape: NegotiationAnalysis["shape"] =
    maxScore >= 7 ? "concentrated" : maxScore >= 5 ? "leaning" : "spread";

  const shapeLine = isTie
    ? `Your profile has more than one centre of gravity: ${words(topStyles.map((c) => STYLE_NAMES[c]))} each drew ${maxScore} of your 12 responses, so no single approach can fairly be called your default.`
    : shape === "concentrated"
      ? `You have a well-defined negotiating preference: ${maxScore} of the 12 situations drew the same kind of response from you, which points to a settled habit rather than a case-by-case decision.`
      : shape === "leaning"
        ? `You lean towards one approach without being fixed in it — ${maxScore} of your 12 responses shared a style, and the rest were spread across the others.`
        : `You adapt rather than default: no single approach accounted for more than ${maxScore} of your 12 responses, so the situation in front of you appears to shape your response as much as any standing preference does.`;

  /* --- postures ------------------------------------------------------ */

  const postureRows: PostureRow[] = POSTURE_ORDER.map((key) => {
    const hits = choices.filter((c) => c.posture === key);
    return {
      key,
      label: POSTURES[key].label,
      definition: POSTURES[key].definition,
      colour: POSTURES[key].colour,
      count: hits.length,
      share: pct(hits.length, TOTAL_SITUATIONS),
      situations: hits.map((h) => h.sid),
    };
  });

  const maxPosture = Math.max(...postureRows.map((p) => p.count));
  const leadPostures = postureRows.filter((p) => p.count === maxPosture);
  const unusedPostures = postureRows.filter((p) => p.count === 0);

  const moved = choices.filter(
    (c) => c.posture === "claim" || c.posture === "trade" || c.posture === "concede"
  );
  const priced = moved.filter((c) => c.posture === "claim" || c.posture === "trade");
  const movedCount = moved.length;
  const pricedCount = priced.length;

  const counts: Record<Posture, number> = {
    hold: postureRows.find((p) => p.key === "hold")!.count,
    claim: postureRows.find((p) => p.key === "claim")!.count,
    trade: postureRows.find((p) => p.key === "trade")!.count,
    concede: postureRows.find((p) => p.key === "concede")!.count,
    defer: postureRows.find((p) => p.key === "defer")!.count,
  };
  const sitsFor = (p: Posture) => postureRows.find((r) => r.key === p)!.situations;

  /* --- behavioural continua ------------------------------------------ */
  // Four bipolar scales, each read off what the chosen options would do at
  // the table rather than off the style key. position is 0-100, where 0 is
  // the left-hand pole and 100 the right-hand one; 50 means the two poles are
  // equally represented. A scale with no evidence either way sits at 50.

  const place = (left: number, right: number) =>
    left + right === 0 ? 50 : Math.round((right / (left + right)) * 100);

  const DIMENSION_READINGS: { name: string; left: string; right: string; pos: number; says: string[] }[] = [
    {
      name: "Asserting and accommodating",
      left: "Protects own position",
      right: "Accommodates the other side",
      pos: place(counts.hold + counts.claim, counts.concede),
      says: [
        "Almost everything you do protects your own side of the deal. Very little is given on the other party's account alone.",
        "You lean towards protecting your own position, and give ground mainly where you judge it has been earned.",
        "You defend your own position and accommodate the other side in roughly equal measure.",
        "You lean towards accommodating the other side, and will carry a cost yourself to do it.",
        "Almost everything you do accommodates the other side. Your own position is rarely the thing you end up defending.",
      ],
    },
    {
      name: "Firmness and movement",
      left: "Keeps terms as stated",
      right: "Moves from the opening",
      pos: place(counts.hold, movedCount),
      says: [
        "You very rarely move from where you opened, so the terms you state are read as the terms you mean.",
        "You hold more often than you move, which means a shift from you carries weight when it comes.",
        "You hold and you move in about equal measure, so your response is hard to predict from one meeting to the next.",
        "You move more often than you hold, so your opening tends to be read as a starting figure rather than a position.",
        "You almost always move from where you opened, which gives the other side little reason to treat your first number as real.",
      ],
    },
    {
      name: "Giving and exchanging",
      left: "Gives without a return",
      right: "Attaches a price or condition",
      pos: place(counts.concede, counts.trade + counts.claim),
      says: [
        "What you give, you give outright. Almost none of your movement asks for anything back.",
        "More of your movement is given than exchanged, so a good deal of its value passes unnoticed.",
        "You divide evenly between giving outright and asking for something in return.",
        "Most of what you give carries a condition, a substitute or a cost recovery with it.",
        "Virtually nothing leaves your side of the table without a return attached to it.",
      ],
    },
    {
      name: "Where the decision lands",
      left: "Taken away to decide",
      right: "Settled in the conversation",
      pos: place(counts.defer, TOTAL_SITUATIONS - counts.defer),
      says: [
        "Almost nothing is settled while you are still in the room.",
        "You refer, check or delay a sizeable share of what is put to you.",
        "You settle about half of it on the spot and take the rest away.",
        "You settle most points in the conversation itself rather than referring them on.",
        "You settle virtually everything in the room. That is decisive, and it leaves little room for a second look.",
      ],
    },
  ];

  const dimensions: Dimension[] = DIMENSION_READINGS.map((d) => ({
    name: d.name,
    left: d.left,
    right: d.right,
    position: d.pos,
    reading: d.says[poleOf(d.pos)],
  }));


  /* --- how the profile reads to other people ------------------------- */

  const lead = leadPostures[0];

  const perception: string[] = [
    isTie
      ? topStyles.map((c) => STYLE_PERCEPTION[c]).join(" ")
      : STYLE_PERCEPTION[primary],
    POSTURE_PERCEPTION[lead.key],
    spread >= 5
      ? "Because one approach carries so much of your profile, anyone who negotiates with you more than once will learn to predict you. That is an asset in a long relationship and a liability opposite a practised counterpart."
      : spread <= 2
        ? "Because no single approach dominates, you are harder to read. The question worth asking is whether that variety is chosen in advance or whether it follows whatever the other person opens with."
        : "You have a recognisable way of working with enough variation in it that you are not entirely predictable.",
  ];

  const underPressure = POSTURE_PRESSURE[lead.key];

  const workingWithYou: string[] = [
    STYLE_ADVICE[primary],
    POSTURE_ADVICE[lead.key],
    absent.length > 0
      ? `A ${STYLE_NAMES[absent[0]]} approach is unlikely to land. Across twelve varied situations it was never used once, so if that is your own default, expect to do most of the translating yourself.`
      : `No approach is missing from this range, so expect to be met in whatever register you open in. That makes your own opening the more consequential decision of the two.`,
  ];

  /* --- patterns ------------------------------------------------------ */

  const patterns: Pattern[] = [];

  // 1. The leading posture. Always present.
  patterns.push({
    title:
      leadPostures.length === 1
        ? `${POSTURE_NOUN[lead.key]} is your most frequent response`
        : `No single response dominates`,
    observation:
      leadPostures.length === 1
        ? `Your most frequent response is ${POSTURE_GERUND[lead.key]}. It accounts for ${lead.count} of your twelve, more than any other single response.`
        : `No one move carries your profile: you ${leadPostures.map((p) => p.label.toLowerCase()).join(" and ")} about as readily as each other, ${maxPosture} times each.`,
    reading:
      leadPostures.length === 1
        ? POSTURE_PSYCH[lead.key]
        : `No single move carrying the profile suggests you read each situation on its own terms rather than running a default. Whether that is judgement or simply a tendency to follow the other person's opening is the one question this exercise cannot settle for you.`,
    alternative:
      leadPostures.length === 1
        ? `It may equally be that these particular scenarios happened to suit that move, and a different set would draw a different balance.`
        : `It may equally be that the twelve scenarios pulled in different enough directions that no pattern could form.`,
    evidence: leadPostures.length === 1 ? lead.situations : [],
    question:
      leadPostures.length === 1
        ? `When did you last use a move other than ${lead.label.toLowerCase()} in a negotiation that mattered?`
        : `Looking back, do you choose your approach deliberately, or does it follow the other person's opening?`,
  });

  // 2. Whether concessions were priced.
  if (movedCount > 0) {
    const free = movedCount - pricedCount;
    patterns.push({
      title:
        pricedCount >= free
          ? "You attach a price to most of what you give"
          : "Much of what you give is given free",
      observation:
        free === 0
          ? `You shifted from your opening position in ${movedCount} of the twelve situations, and every one of those shifts carried a price, a condition or a substitute with it. Nothing was given away free.`
          : pricedCount === 0
            ? `You shifted from your opening position in ${movedCount} of the twelve situations, and not one of those shifts asked for anything in return.`
            : `You shifted from your opening position in ${movedCount} of the twelve situations. ${pricedCount} of those shifts carried a price, a condition or a substitute; ${free} did not.`,
      reading:
        pricedCount >= free
          ? `Attaching a condition to what you give is, psychologically, a way of moving without losing standing: you concede the point without conceding your position in the room. It also keeps your flexibility legible as flexibility rather than as retreat.`
          : `Giving without asking is usually generosity rather than carelessness, but the other side has no way to tell the difference. What they experience is a new baseline, and the next request starts from there rather than from where you began.`,
      evidence: moved.map((c) => c.sid),
      alternative: `Several of these scenarios give a specific cost figure, so this split may partly reflect how comfortable you are working with the numbers rather than a general stance on concessions.`,
      question:
        pricedCount >= free
          ? `Is there a relationship where pricing every concession has cost you goodwill?`
          : `What would you have asked for in return, if you had decided to ask?`,
    });
  }

  // 3. Behaviour when the balance of power is explicit.
  const strongChoices = choices.filter((c) => (LEVERAGE_SITUATIONS.strong as readonly number[]).includes(c.sid));
  const weakChoices = choices.filter((c) => (LEVERAGE_SITUATIONS.weak as readonly number[]).includes(c.sid));
  const strongClaims = strongChoices.filter((c) => c.posture === "claim").length;
  const weakConcedes = weakChoices.filter((c) => c.posture === "concede").length;
  patterns.push({
    title: "What you do when the balance of power is stated",
    observation: `Two of the scenarios hand you the stronger hand — the only free capacity in a market where every competitor is full, and a sale where you set the asking price. Two put you on the weaker side — a buyer who will not open talks without a discount, and a large builder offering 75% of your rates. You pressed for extra value in ${strongClaims === 0 ? "neither" : strongClaims === 1 ? "one" : "both"} of the two strong positions, and gave ground in ${weakConcedes === 0 ? "neither" : weakConcedes === 1 ? "one" : "both"} of the two weak ones.`,
    reading:
      strongClaims >= 1 && weakConcedes >= 1
        ? `Your position moves with the balance of power, as most people's does. What distinguishes this is that you appear to notice the shift and act on it rather than being carried by it — a usable kind of self-awareness, provided you also notice when the other side is reading you the same way.`
        : strongClaims === 0 && weakConcedes === 0
          ? `Holding the same line whether you are strong or weak suggests your position comes from what you believe is fair rather than from what you judge you could extract. That makes you predictable in the way that builds trust, and expensive in a way you may not be counting.`
          : strongClaims >= 1
            ? `You press an advantage when you have one and hold your line when you do not. Read generously that is consistency; read less generously it is a stance that costs the other side when you are strong and costs you nothing when you are weak.`
            : `You left the advantage you had unused, and gave ground where you had none. That combination usually comes from discomfort with the asymmetry itself rather than from a judgement about either deal.`,
    alternative: `Four situations is a small base. Reading these as a rule about leverage goes further than four answers can carry on their own.`,
    evidence: [...(LEVERAGE_SITUATIONS.strong as readonly number[]), ...(LEVERAGE_SITUATIONS.weak as readonly number[])],
    question: `In your last negotiation, did you know before it started who held the stronger position — and did it change what you asked for?`,
  });

  // 4. Long relationships at stake.
  const relChoices = choices.filter((c) => (LEVERAGE_SITUATIONS.relationship as readonly number[]).includes(c.sid));
  const relConcedes = relChoices.filter((c) => c.posture === "concede").length;
  const relHolds = relChoices.filter((c) => c.posture === "hold").length;
  if (relConcedes >= 2 || relHolds >= 2) {
    patterns.push({
      title:
        relConcedes >= 2
          ? "Standing relationships draw concessions from you"
          : "Standing relationships do not soften your terms",
      observation: `Three of the scenarios put an established client in front of you — one hit by a fire, one who has always paid on time, one disputing faulty goods. You ${relConcedes >= 2 ? `gave ground in ${relConcedes} of the three` : `held your terms in ${relHolds} of the three`}.`,
      reading:
        relConcedes >= 2
          ? `Where a relationship has history, the calculation changes for you: the cost of the concession is weighed against something that never appears on the invoice. That is a real judgement rather than a failure of nerve. Its risk is that the other side files it as the new normal rather than as a favour.`
          : `You appear to hold the terms and the relationship as separate things, which spares you the resentment that comes from giving ground and regretting it afterwards. The price is that consistency of this kind has to be said out loud, or it reads as indifference.`,
      alternative: `Each of these three scenarios also names a cost or a fault, so the answers may reflect a judgement about who should bear that cost rather than a view about the relationship.`,
      evidence: [...(LEVERAGE_SITUATIONS.relationship as readonly number[])],
      question:
        relConcedes >= 2
          ? `Which of your current clients has come to expect a concession that started as a one-off?`
          : `Which relationship would benefit most from one visible, deliberate flexibility?`,
    });
  }

  // 5. Deferring the decision.
  if (counts.defer >= 3) {
    patterns.push({
      title: "You often do not settle the point in the room",
      observation: `In ${counts.defer} of the twelve situations you chose to check with someone else, wait for more information, or redirect the conversation rather than settle the point there and then.`,
      reading: `Stepping out of the moment this often suggests the pressure of the room affects you more than the substance of the deal does. Sometimes the information you leave to collect is the real reason; sometimes it is the acceptable one. Only you can tell which, and the distinction is worth making honestly.`,
      alternative: `Several of these options route the decision to a Finance Director, so this may reflect a real authority limit rather than a preference for delay.`,
      evidence: sitsFor("defer"),
      question: `Of the last three negotiations you paused, how many came back to you on better terms?`,
    });
  }

  // 6. The exact-cost item. Situation 3 states the cost of the concession.
  const s3 = choices.find((c) => c.sid === 3)!;
  const s3Reading: Record<Letter, string> = {
    A: "charging 2% against a stated 1.5% cost — recovering the cost and 0.5 points beyond it",
    B: "declining the request and keeping the existing terms",
    C: "charging 1.5% — recovering the cost of the concession exactly, and nothing more",
    D: "charging 1.7% — the cost of the concession, plus a small margin",
  };
  patterns.push({
    title: "The one item where the cost is given to you",
    observation: `One scenario is the only one that tells you what a concession actually costs: 1.5% for 30 extra days of credit. You answered it by ${s3Reading[s3.letter]}.`,
    reading:
      s3.letter === "B"
        ? `With the cost known and fully recoverable, declining says the terms themselves matter to you beyond their cash value — that what is being asked for reads to you as a precedent rather than a price.`
        : s3.letter === "C"
          ? `Recovering exactly the cost and nothing more is a fairness instinct: you are willing to be made whole, and unwilling to profit from someone else's need. It is principled, and it means you are never paid for the flexibility itself.`
          : `Pricing above the stated cost treats your flexibility as a thing of value rather than an overhead to be recovered. That is commercially sound, and it rests entirely on tone — the same number reads as fair or as opportunistic depending on whether the reason is said out loud.`,
    alternative: `This rests on one item. It shows how you handled a single priced concession, not how you price concessions in general.`,
    evidence: [3],
    question: `In your own deals, do you know what your common concessions actually cost — or are they priced by feel?`,
  });

  // 7. Styles that never appeared.
  if (absent.length > 0) {
    patterns.push({
      title: `${absent.length === 1 ? "An approach you never reached for" : `${absent.length} approaches you never reached for`}`,
      observation: `Across all twelve situations you never once responded in a ${words(absent.map((c) => STYLE_NAMES[c]), "or")} way.`,
      reading: `Over twelve varied situations that suggests this is not a response that comes naturally to you — which matters most on the day the approach you do favour stops working.`,
      alternative: `It may be narrower than that. Each situation offered only one option of each kind, so you may have been turning down a handful of particular wordings rather than the approach behind them.`,
      evidence: [],
      question: `Read the ${STYLE_NAMES[absent[0]]} option in two or three situations. Was there one you nearly chose?`,
    });
  }

  /* --- divergences the respondent actually hit ----------------------- */

  const divergentChoices = choices.filter((c) => c.divergenceNote !== null);

  /* --- executive summary --------------------------------------------- */

  const headline = isTie
    ? `Equally primary: ${words(topStyles.map((c) => STYLE_NAMES[c]))}`
    : `Primary style: ${STYLE_NAMES[primary]}`;

  const scoreLine = isTie
    ? `${maxScore} of 12 each · ${styleRows.map((r) => `${r.code} ${r.score}`).join(" · ")}`
    : `${maxScore} of 12 · ${styleRows.map((r) => `${r.code} ${r.score}`).join(" · ")}`;

  const findings: { label: string; text: string }[] = [];

  const topBand = bandFor(maxScore);

  findings.push({
    label: isTie ? "Your primary styles" : "Your primary style",
    text: isTie
      ? `${words(topStyles.map((c) => STYLE_NAMES[c]))} came through equally strongly — a ${topBand.label.toLowerCase()} preference for each. ${bandNarrativeFor(primary, topBand.level)} Which of the two appears is likely to depend on how a situation reads to you at the time.`
      : `${STYLE_NAMES[primary]} — a ${topBand.label.toLowerCase()} preference. ${bandNarrativeFor(primary, topBand.level)}`,
  });

  const supportRow = styleRows.find((r) => r.code !== primary && r.score > 0) ?? null;
  findings.push({
    label: supportRow ? (supportRow.isTop ? (topStyles.length > 2 ? "Equally present" : "Its equal partner") : "What supports it") : "Nothing in reserve",
    text: !supportRow
      ? `No second approach registered at all. Across twelve varied situations every response you gave came from one style, which is an unusually narrow range and worth testing before you rely on it.`
      : supportRow.isTop
        ? topStyles.length > 2
          ? `${supportRow.name} is one of ${topStyles.length} styles standing level with each other, so none of them leads. ${supportRow.bandNarrative} The rest are set out scale by scale on the page after next.`
          : `${supportRow.name} stands level with it rather than behind it, so this profile has two centres of gravity rather than one. ${supportRow.bandNarrative}`
        : `${supportRow.name} sits behind it at a ${supportRow.band.label.toLowerCase()} level — the approach you fall back on when the first one does not fit. ${supportRow.bandNarrative}`,
  });

  findings.push({
    label: "Under pressure",
    text: underPressure,
  });

  if (divergentChoices.length > 0) {
    findings.push({
      label: "One caution",
      text: `On ${divergentChoices.length === 1 ? "one item" : `${divergentChoices.length} items`} the style the original answer key assigns to your response does not match what that response actually says. Your profile keeps those points exactly as the key awards them, but where the two disagree, what you chose to do is the better guide to how you negotiate than the label attached to it.`,
    });
  } else {
    findings.push({
      label: "Consistency",
      text: `On every item you answered, the style the answer key assigns and the plain reading of what you chose point the same way. Nothing in this profile rests on a label that your own response contradicts.`,
    });
  }

  /* --- strengths and trade-offs, driven by posture not label --------- */

  const strengths: string[] = [];
  const tradeoffs: string[] = [];

  if (counts.trade >= 3) {
    strengths.push(`You look for an exchange rather than a straight yes or no. Where you give ground, something tends to come back with it — a condition, a substitute or the cost recovered.`);
  }
  if (counts.hold >= 3) {
    strengths.push(`You can decline without softening the message. That keeps your terms credible when they are tested, and means the other side has little reason to probe them twice.`);
  }
  if (counts.claim >= 3) {
    strengths.push(`You are willing to put a value on your own side of the deal rather than leaving it to be assumed. When you move, you know what the movement is worth.`);
  }
  if (counts.concede >= 3) {
    strengths.push(`You remove friction quickly. Where a relationship matters more than the sum in dispute, that instinct protects something a harder line would put at risk.`);
  }
  if (counts.defer >= 2) {
    strengths.push(`You are prepared to slow a decision down rather than answer under pressure, which keeps you out of commitments made to end a conversation.`);
  }
  if (spread <= 2) {
    strengths.push(`You are not locked into one approach. With only ${spread} ${plural(spread, "point", "points")} between your strongest and weakest preference, you can change tack rather than run the same play regardless of who is across the table.`);
  }
  if (strengths.length === 0) {
    strengths.push(`Your responses drew on ${postureRows.filter((p) => p.count > 0).length} of the five ways of handling a concession, which points to range rather than a single habit.`);
  }

  if (counts.concede >= 4) {
    tradeoffs.push(`Giving without asking has a cumulative cost. Each unpriced concession quietly resets what the other side treats as your starting point, so the next request begins from there.`);
  }
  if (counts.hold >= 4) {
    tradeoffs.push(`Holding this readily risks ending conversations that a counter-offer would have kept open. Several of the positions you took close the discussion rather than redirect it.`);
  }
  if (counts.claim >= 4) {
    tradeoffs.push(`Pricing consistently in your own favour can win the deal in front of you and still cost the one after it, particularly where the other side can see that your advantage was temporary.`);
  }
  if (counts.defer >= 3) {
    tradeoffs.push(`Deferring leaves the initiative with the other side. The point still has to be settled, and it is usually settled on their timing rather than yours.`);
  }
  if (counts.trade >= 5) {
    tradeoffs.push(`A strong preference for trading can turn into movement for its own sake. Trading only works as a discipline if there is a floor below which you will not go.`);
  }
  if (unusedPostures.length > 0) {
    tradeoffs.push(`You never once ${unusedPostures.map((p) => POSTURE_VERB[p.key]).join(", nor ")}. Over twelve varied situations, that narrows what is available to you on the day your usual response stops working.`);
  }
  if (tradeoffs.length === 0) {
    tradeoffs.push(`No one habit appears often enough to carry an obvious cost. An even spread can also mean your approach is being set by the other person's opening rather than chosen in advance.`);
  }

  /* --- the one development priority ---------------------------------- */

  type PriorityKey = "price" | "counter" | "relate" | "decide" | "floor" | "range";
  let priorityKey: PriorityKey;
  if (counts.concede >= 4) priorityKey = "price";
  else if (counts.hold >= 4) priorityKey = "counter";
  else if (counts.claim >= 4) priorityKey = "relate";
  else if (counts.defer >= 3) priorityKey = "decide";
  else if (counts.trade >= 5) priorityKey = "floor";
  else priorityKey = "range";

  const PRIORITIES: Record<PriorityKey, { title: string; why: string; firstStep: string }> = {
    price: {
      title: "Put a price on what you give away",
      why: `${counts.concede} of your twelve responses give the other side what they asked for with nothing attached. The concession itself is often the right call; what is missing is the exchange. An unpriced concession is invisible to the other side as a concession, so it buys no credit and quietly sets a lower baseline for the next conversation.`,
      firstStep: `Before your next negotiation, write down the three things you are most likely to be asked for and what each one costs you. Decide in advance what you will ask for in return — it does not have to be money.`,
    },
    counter: {
      title: "Turn a refusal into a counter-offer",
      why: `${counts.hold} of your twelve responses hold the stated position. Holding is a real strength when your terms are right, but a refusal that names no alternative ends the conversation instead of redirecting it — and several of the positions you took do exactly that.`,
      firstStep: `For one week, never say no on its own. Every time you decline, follow it in the same breath with "what I could do is…" — even if the alternative is small.`,
    },
    relate: {
      title: "Keep the relationship intact while you claim value",
      why: `${counts.claim} of your twelve responses move, but price the move in your own favour. That protects margin. The risk is in how it reads: where the other side is genuinely under pressure, a premium above your cost can be heard as using the moment rather than covering it.`,
      firstStep: `In your next deal, state the cost you are covering out loud before you state the price. "This costs us roughly X, so I need Y" is the same number with a different meaning.`,
    },
    decide: {
      title: "Settle more of it in the room",
      why: `In ${counts.defer} of the twelve situations you chose to check, wait or redirect rather than close the point. Sometimes that is correct. Repeated, it hands the other side both the initiative and the timing, and the answer you eventually give is rarely better than the one you could have given at the time.`,
      firstStep: `Before your next negotiation, agree your own authority limit in writing — the figure below which you do not need to ask anyone. Then use it.`,
    },
    floor: {
      title: "Set a floor before you start trading",
      why: `${counts.trade} of your twelve responses look for an exchange. This is the most durable of the five ways of giving ground, and it is clearly your habit. Its failure mode is drift: a negotiator who can always find a trade can be moved a long way in small, individually reasonable steps.`,
      firstStep: `Write your walk-away point down before the conversation, not during it. Then write the one thing you will not trade for anything, and tell your own side what it is.`,
    },
    range: {
      title: "Choose your approach instead of matching theirs",
      why: `Your responses spread fairly evenly across the five ways of giving ground, with no single move used more than ${maxPosture} times. Range is an asset. The open question is whether the variety is deliberate — chosen for each situation — or whether it follows whatever the other person opened with.`,
      firstStep: `Before your next three negotiations, write one sentence in advance: "My opening posture here is ___, because ___." Afterwards, check whether you kept to it.`,
    },
  };
  const priority = PRIORITIES[priorityKey];

  /* --- implications --------------------------------------------------- */

  const implications: { area: string; text: string }[] = [
    {
      area: "Negotiation",
      text:
        counts.trade >= counts.concede
          ? `You tend to produce structured outcomes — conditions, substitutes and staged terms rather than a flat yes or no. Expect to do well wherever there is more than one variable on the table, and less well where price is the only thing in play.`
          : `You tend to answer the request as it was put rather than restructure it. That closes deals quickly; it also means the variables sitting around the price mostly go unused.`,
    },
    {
      area: "Decision-making",
      text:
        counts.defer >= 3
          ? `You gather information or escalate rather than commit on the spot. In a role with clear authority that reads as diligence; where speed is the binding constraint, it is where the delay comes from.`
          : `You settle most things in the moment rather than referring or delaying them. That suits fast-moving work, and makes it worth being deliberate about which decisions genuinely do need more information first.`,
    },
    {
      area: "Conflict management",
      text:
        counts.hold >= 3
          ? `Where positions clash, you tend to restate your own. That is clear and predictable to deal with, and it works best paired with an explicit alternative so the conversation still has somewhere to go.`
          : `You rarely meet a clash by restating your position. Disagreements around you are likely to stay comfortable; the risk is that a position you should have defended gets traded away in the interest of keeping things moving.`,
    },
    {
      area: "Professional relationships",
      text:
        relConcedes >= 2
          ? `Where a long-standing client is involved, you give ground. Loyalty like that is noticed — and in time it is also expected, which makes the first refusal harder than it ever needed to be.`
          : `Where a long-standing client is involved, you keep your terms largely intact. Consistency is its own form of respect, provided the reasoning behind it is said out loud rather than left to be inferred.`,
    },
  ];

  /* --- development plan ------------------------------------------------ */

  const SCENARIO_LIBRARY: Record<PriorityKey, Scenario[]> = {
    price: [
      {
        setting: "A long-standing supplier asks for a 30-day extension on payment terms.",
        prepare: "Work out the cost of the extension to you before the call — the way Situation 3 states it as 1.5%.",
        say: "\"We can do the 30 days. It costs us about X, so I'd want to hold the current volume commitment in exchange.\"",
      },
      {
        setting: "A client asks for one more thing after the deal is essentially agreed.",
        prepare: "Decide in advance which late request you will grant and what it buys you.",
        say: "\"I can include that. In return I'd like us to sign this week rather than next.\"",
      },
      {
        setting: "An internal team asks you to absorb work outside your remit.",
        prepare: "Name the cost in time, not in willingness.",
        say: "\"That's about two days of my team's week. I can cover it if we move the other deadline.\"",
      },
    ],
    counter: [
      {
        setting: "A buyer opens well below your rates, as in Situation 11.",
        prepare: "Decide the lowest acceptable structure — not just the lowest number — before you answer.",
        say: "\"I can't do 75%. What I could do is 90% with a twelve-month commitment.\"",
      },
      {
        setting: "A client presses for a final concession before signing.",
        prepare: "Hold two non-cash substitutes ready, as Situation 7 offers.",
        say: "\"I'm at my limit on price. I can add the training days instead — that's worth more to you than the 1%.\"",
      },
      {
        setting: "A colleague pushes a deadline you cannot meet.",
        prepare: "Separate what is fixed from what is negotiable, and say which is which.",
        say: "\"The date is fixed. The scope isn't — tell me which half you need first.\"",
      },
    ],
    relate: [
      {
        setting: "A client in genuine difficulty asks for more time, as in Situation 1.",
        prepare: "Separate covering your cost from profiting on their position.",
        say: "\"Here's what the delay costs us. I'll cover that and nothing more — let's stage it over three months.\"",
      },
      {
        setting: "You hold the only available capacity and the client needs it urgently.",
        prepare: "Decide your premium before you know how desperate they are.",
        say: "\"Our rate for an emergency slot is X — it's the same for everyone, this week or next.\"",
      },
      {
        setting: "A renewal where you have the stronger position.",
        prepare: "Lead with what they gain, then the number.",
        say: "\"We're increasing by 6%. Here's the service change that goes with it.\"",
      },
    ],
    decide: [
      {
        setting: "A buyer wants an answer on a discount in the meeting itself.",
        prepare: "Know your authority limit before you walk in.",
        say: "\"I can approve up to 3% myself. Let's work inside that and close it now.\"",
      },
      {
        setting: "A quality complaint arrives mid-deal, as in Situation 5.",
        prepare: "Decide what you will settle immediately and what genuinely needs inspection.",
        say: "\"I'll replace both units today. The inspection carries on, but it won't hold you up.\"",
      },
      {
        setting: "A counterpart asks a question you did not prepare for.",
        prepare: "Have a holding answer that still moves things forward.",
        say: "\"I'll confirm the figure by five. On the principle — yes, we can structure it that way.\"",
      },
    ],
    floor: [
      {
        setting: "A negotiation that has run through several rounds of small concessions.",
        prepare: "Write your walk-away point down before the first round, not the fourth.",
        say: "\"I've moved three times now. This is where I stop — and I'd rather tell you that than keep inching.\"",
      },
      {
        setting: "A buyer who treats every agreement as the opening of the next round.",
        prepare: "Decide the one term you will not trade, and say so early.",
        say: "\"Payment terms aren't available. Everything else we can look at.\"",
      },
      {
        setting: "An internal stakeholder keeps reopening a settled point.",
        prepare: "Record what was agreed and what it cost, in writing, the same day.",
        say: "\"We settled this at X last month in exchange for Y. Reopening it reopens both.\"",
      },
    ],
    range: [
      {
        setting: "A negotiation where you genuinely do not know the other side's position.",
        prepare: "Choose your opening posture deliberately and write down why.",
        say: "\"Before we talk numbers — what does a good outcome look like from where you sit?\"",
      },
      {
        setting: "A repeat counterpart who knows how you usually respond.",
        prepare: "Pick the posture you used least in this assessment and use it once.",
        say: "\"I'm going to do something different this time and hold on this one point.\"",
      },
      {
        setting: "A high-stakes deal with more than one variable.",
        prepare: "List every variable other than price before you start.",
        say: "\"Price is one of four things here. Let's agree the other three first.\"",
      },
    ],
  };

  const scenarios = SCENARIO_LIBRARY[priorityKey];

  const techniques: { name: string; text: string }[] = [
    {
      name: "Name the cost, then the price",
      text: "Saying what a concession costs you before you say what you will charge turns a demand into an explanation. Situation 3 is the model: the cost is 1.5%, so any figure you name has a reason attached to it.",
    },
    {
      name: "Conditional language",
      text: "\"If you can do X, then I can do Y.\" The conditional keeps the concession attached to its return, and withdraws cleanly if the return does not come.",
    },
    {
      name: "Substitute before you discount",
      text: "Situation 7 offers hospitality or advertising worth Rs. 3,000 instead of cash. A substitute that costs you less than it is worth to them is the cheapest concession available.",
    },
    {
      name: counts.hold >= 4 ? "Decline with a door open" : "Say the limit out loud",
      text:
        counts.hold >= 4
          ? "Pair every no with the nearest yes you can offer. \"Not at that price — at this one\" keeps the negotiation alive without moving your position."
          : "Tell the other side where your limit is before you reach it. A limit announced in advance is a position; one announced under pressure sounds like a tactic.",
    },
  ];

  const WEEK_PLANS: Record<PriorityKey, WeekPlan[]> = {
    price: [
      { week: "Week 1", focus: "Find out what you give away", actions: ["List every concession you made in the last month and what you asked for in return.", "Put a rupee or hour figure against each one."], indicator: "A written list with a cost against every line." },
      { week: "Week 2", focus: "Attach one condition", actions: ["In every negotiation this week, attach one condition to one concession.", "Note how the other side reacted."], indicator: "At least three concessions given with an explicit return attached." },
      { week: "Week 3", focus: "Prepare the exchange in advance", actions: ["Before each meeting, write the three likely asks and your return for each.", "Use the prepared return at least once per meeting."], indicator: "Prepared exchanges used in most meetings, not improvised." },
      { week: "Week 4", focus: "Review what it bought", actions: ["Compare this month's outcomes with last month's on the same kind of deal.", "Identify one relationship where pricing concessions changed the dynamic."], indicator: "You can name a deal that closed on better terms than it would have." },
    ],
    counter: [
      { week: "Week 1", focus: "Notice the closed no", actions: ["Count how many times you decline without offering an alternative.", "Write down what the alternative could have been each time."], indicator: "An honest count, and an alternative written for each." },
      { week: "Week 2", focus: "Never decline alone", actions: ["Follow every no with \"what I could do is…\" in the same breath.", "Prepare two substitutes you can offer instead of price."], indicator: "No refusal this week left the table without an alternative." },
      { week: "Week 3", focus: "Open the counter earlier", actions: ["Put your alternative on the table before the other side pushes.", "Say which terms are fixed and which are not, at the start."], indicator: "At least two negotiations where you named the flexible terms first." },
      { week: "Week 4", focus: "Check what stayed open", actions: ["Review the conversations that would previously have ended.", "Identify one that is still live because of a counter-offer."], indicator: "A named deal kept alive by a counter rather than a refusal." },
    ],
    relate: [
      { week: "Week 1", focus: "Hear how your pricing lands", actions: ["Review three recent deals where you priced above cost.", "Write how the other side would describe your position."], indicator: "Three written accounts from the other side's view." },
      { week: "Week 2", focus: "Lead with the reason", actions: ["State the cost you are covering before you state the price.", "Do this in every negotiation this week."], indicator: "Every price this week was preceded by its reason." },
      { week: "Week 3", focus: "Separate pressure from opportunity", actions: ["Identify a counterpart currently under strain.", "Price that deal as you would if they were not."], indicator: "One deal priced independently of the other side's difficulty." },
      { week: "Week 4", focus: "Test the relationship", actions: ["Ask one long-standing client how they would describe negotiating with you.", "Note anything that surprises you."], indicator: "Direct feedback received, and one change identified." },
    ],
    decide: [
      { week: "Week 1", focus: "Map your real authority", actions: ["Write down what you can approve without asking anyone.", "Confirm it with whoever owns the limit."], indicator: "A written, confirmed authority limit." },
      { week: "Week 2", focus: "Decide inside the limit", actions: ["Settle every point that falls inside your limit in the meeting itself.", "Log anything you deferred and why."], indicator: "A deferral log with a genuine reason on every line." },
      { week: "Week 3", focus: "Shorten the loop", actions: ["Where you must check, give a time and keep it.", "Give a provisional answer on the principle while the detail is confirmed."], indicator: "Every deferral carried a deadline, and every deadline held." },
      { week: "Week 4", focus: "Measure the cost of waiting", actions: ["Review the deferrals from weeks 2 and 3.", "Count how many came back on better terms than were available at the time."], indicator: "A number you can state — and act on." },
    ],
    floor: [
      { week: "Week 1", focus: "Write the floor down", actions: ["For each live negotiation, write the walk-away point before the next round.", "Name the one term that is not available at any price."], indicator: "A written floor for every live deal." },
      { week: "Week 2", focus: "Say it out loud", actions: ["Tell your own side what the floor is, so it is not moved for you.", "State the non-negotiable term early in at least one negotiation."], indicator: "The floor is known to your side in writing." },
      { week: "Week 3", focus: "Count the rounds", actions: ["Track how many times you move in a single negotiation.", "Stop at the number you decided in advance."], indicator: "No negotiation went past its planned number of moves." },
      { week: "Week 4", focus: "Review the drift", actions: ["Compare final terms with your written floor on every deal closed this month.", "Identify where small steps added up further than intended."], indicator: "Every closed deal landed at or above its written floor." },
    ],
    range: [
      { week: "Week 1", focus: "Name your opening", actions: ["Before each negotiation, write: \"My opening posture is ___, because ___.\"", "Afterwards, note whether you kept to it."], indicator: "A written opening posture for every negotiation this week." },
      { week: "Week 2", focus: "Use the one you avoid", actions: [`Use ${unusedPostures.length > 0 ? unusedPostures[0].label.toLowerCase() : "your least-used posture"} deliberately at least once.`, "Note what it felt like and what happened."], indicator: "The least-used posture used once, on purpose." },
      { week: "Week 3", focus: "Stop matching", actions: ["Notice when your approach is following the other person's opening.", "Change it deliberately in one negotiation."], indicator: "One negotiation where your posture differed from theirs by choice." },
      { week: "Week 4", focus: "Review the range", actions: ["Count which postures you used across the month.", "Identify the situation type where your default serves you worst."], indicator: "A posture count for the month, and one named weak spot." },
    ],
  };
  const weeks = WEEK_PLANS[priorityKey];

  const reflection: string[] = [
    patterns[0].question,
    ...patterns.slice(1, 4).map((p) => p.question),
  ];

  // The original per-style tips, kept from the first version of this report.
  // On a tie they are interleaved so neither tied style is presented as the
  // real answer, which is the same reason the tie is flagged in SCORING_NOTES.
  const primaryTips: string[] = isTie
    ? topStyles.flatMap((code) => (STYLE_TIPS[code] || []).slice(0, Math.max(1, Math.ceil(3 / topStyles.length))))
    : [...(STYLE_TIPS[primary] || [])];

  // The posture used least is the cheapest place to add range. Where several
  // went unused, the first in the hold -> claim -> trade -> concede -> defer
  // order is picked so the choice is reproducible.
  const leastPosture: Posture =
    unusedPostures.length > 0
      ? unusedPostures[0].key
      : [...postureRows].sort(
          (x, y) => x.count - y.count || POSTURE_ORDER.indexOf(x.key) - POSTURE_ORDER.indexOf(y.key)
        )[0].key;

  const RANGE_DRILLS: Record<Posture, string[]> = {
    hold: [
      "Pick one term in your next negotiation and decide, before it starts, that it is not available.",
      "Say it plainly and once: \"That one I can't move on.\" Then stop talking.",
      "Afterwards, note whether holding that single term cost you the deal — it usually does not.",
    ],
    claim: [
      "Identify one thing you currently give away that has a real cost, and work out the number.",
      "Charge it once, at cost, and say what the cost is as you do.",
      "Note how the other side responded. A priced concession is usually accepted without comment.",
    ],
    trade: [
      "Before your next concession, write the sentence \"if you can ___, then I can ___.\"",
      "Use it once, exactly as written, rather than improvising the exchange.",
      "If the return does not come, withdraw the concession — that is what makes a trade a trade.",
    ],
    concede: [
      "Find one point where the amount in dispute is smaller than the relationship.",
      "Settle it fully and immediately, without conditions, and say you are doing so deliberately.",
      "Watch what it buys. Used rarely and visibly, a straight concession carries weight.",
    ],
    defer: [
      "Notice one decision you are about to make under time pressure with incomplete information.",
      "Say \"I'll come back to you by ___\" and give a real time, rather than answering on the spot.",
      "Keep that time. A deferral that slips becomes an answer the other side writes for you.",
    ],
  };
  const rangeTips = [
    `You ${counts[leastPosture] === 0 ? "never once" : `only ${counts[leastPosture] === 1 ? "once" : `${counts[leastPosture]} times`}`} ${POSTURE_VERB[leastPosture]}, which makes this the cheapest place to add range.`,
    ...RANGE_DRILLS[leastPosture],
  ];

  /* --- scoring notes ----------------------------------------------------- */

  const scoringNotes: ScoringNote[] = [
    {
      title: "Preference, not ability",
      kind: "method",
      text: `Every situation offers one response written in each of the four styles, so the four totals always add to twelve. What the profile reports is which approaches you lean towards — not how well you negotiate. A strong preference is not a strength and a weak one is not a deficit.`,
    },
    {
      title: "The four scales move against each other",
      kind: "limitation",
      text: `Because each situation makes you choose, a point on one scale is a point unavailable to another. The four cannot rise or fall together, so every band describes a relative emphasis within your own profile rather than an absolute quantity of the style.`,
    },
    {
      title: "The bands are not percentiles",
      kind: "limitation",
      text: `They are set around three, where a profile with no preference at all would sit — not against other respondents. No norm group exists for this instrument, so no percentile is shown, and nothing here establishes that one style produces better outcomes than another.`,
    },
    {
      title: "A self-report, taken once",
      kind: "limitation",
      text: `This records how you said you would respond to twelve written scenarios on one occasion. Measures of this kind capture intention more faithfully than behaviour. Read it as a well-evidenced hypothesis about yourself — one your own experience is entitled to overrule.`,
    },
    ...(isTie
      ? [
          {
            title: "Your tie is not a ranking",
            kind: "limitation" as const,
            text: `${words(topStyles.map((c) => STYLE_NAMES[c]))} reached the same total. The stored result names the earliest in the instrument's own order — Balanced, Comforting, Assertive, then Negotiator / Collaborative — but that is a convention of the worksheet. Read them as equally primary.`,
          },
        ]
      : []),
    {
      title: "A few responses contradict their own label",
      kind: "limitation",
      text: `Read against the four definitions, ${DIVERGENT_OPTIONS.length} of the 48 available responses are scored as a style their wording contradicts. The original key is left exactly as it is, so your totals are unchanged — but this report also reads every response by what it would actually do, and flags any of yours that are affected.`,
    },
  ];

  return {
    scores,
    styleRows,
    topStyles,
    isTie,
    primary,
    secondary,
    maxScore,
    minScore,
    spread,
    absent,
    shape,
    shapeLine,
    choices,
    postureRows,
    leadPostures,
    unusedPostures,
    movedCount,
    pricedCount,
    patterns,
    divergentChoices,
    dimensions,
    perception,
    underPressure,
    workingWithYou,
    headline,
    scoreLine,
    findings,
    strengths,
    tradeoffs,
    priority,
    implications,
    scenarios,
    techniques,
    weeks,
    reflection,
    primaryTips,
    rangeTips,
    storedMismatch,
    scoringNotes,
  };
}

/** Re-exported so the report can show the original tips alongside the plan. */
export { STYLE_TIPS };
