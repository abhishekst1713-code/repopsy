import "server-only";
import { CaseChoice } from "./content";
import { wordCount, isNearDuplicate } from "./textQuality";
import { pickVariant } from "./narrativeEngine";

// Rule-based (no LLM — this tool has none) evaluation layer for the five
// case studies. Takes the participant's actual choice + written
// justification for one case and produces a structured, evidence-grounded
// read of it: what the response shows, which case-specific considerations
// it does and doesn't engage with, and what a stronger response would add.
//
// This is deliberately NOT a right/wrong rubric — CASES_DIRECTIONS in
// content.ts is explicit that none of the five cases has a single correct
// answer. What's evaluated is the quality and completeness of the
// reasoning, not whether "c", "s", or "b" was the "right" choice.

export type CriterionStatus = "addressed" | "partial" | "not-addressed";

export interface CriterionResult {
  id: string;
  question: string;
  status: CriterionStatus;
  note: string;
  whyMatters: string;
}

export interface CaseEvaluation {
  caseId: number;
  name: string;
  choiceFlag: string | null; // a case-specific caution about the chosen Coach/Counsel/Both lean, when warranted
  reasoningAnalysis: string;
  criteria: CriterionResult[];
  strengths: string[];
  improvements: string[];
  verdict: string;
  betterApproach: string;
  takeaway: string;
  evaluable: boolean;
  evaluabilityNote: string | null;
}

function normalize(text: string): string {
  return text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ");
}

function findSnippet(text: string, pattern: RegExp): string | null {
  const match = pattern.exec(text);
  if (!match) return null;
  const idx = match.index;
  const len = match[0].length;
  const start = Math.max(0, idx - 30);
  const end = Math.min(text.length, idx + len + 30);
  let snippet = text.slice(start, end).trim();
  if (start > 0) snippet = "…" + snippet;
  if (end < text.length) snippet = snippet + "…";
  return snippet;
}

interface CriterionSpec {
  id: string;
  question: string;
  whyMatters: string;
  pattern: RegExp;
  // optional second pattern — when present, status is "addressed" only if
  // both match, "partial" if exactly one matches, else "not-addressed".
  pattern2?: RegExp;
}

interface CaseRubric {
  criteria: CriterionSpec[];
  choiceCaution: (choice: CaseChoice) => string | null;
  betterApproach: string[];
  takeawayDefault: string[];
  takeawayOnMiss: (missedId: string) => string | null;
}

function evaluateCriteria(specs: CriterionSpec[], text: string): CriterionResult[] {
  return specs.map((spec) => {
    const m1 = spec.pattern.test(text);
    if (spec.pattern2) {
      const m2 = spec.pattern2.test(text);
      const status: CriterionStatus = m1 && m2 ? "addressed" : m1 || m2 ? "partial" : "not-addressed";
      const snippet = findSnippet(text, m1 ? spec.pattern : spec.pattern2);
      const note =
        status === "addressed"
          ? `Both sides show up in the response${snippet ? ` (e.g. "${snippet}")` : ""}.`
          : status === "partial"
          ? `Only one side of this shows up in the response${snippet ? ` ("${snippet}")` : ""} — the other isn't addressed.`
          : "Neither side of this is addressed in the response.";
      return { id: spec.id, question: spec.question, status, note, whyMatters: spec.whyMatters };
    }
    const snippet = m1 ? findSnippet(text, spec.pattern) : null;
    const status: CriterionStatus = m1 ? "addressed" : "not-addressed";
    const note = m1
      ? `The response engages with this${snippet ? ` — "${snippet}"` : ""}.`
      : "The response doesn't address this.";
    return { id: spec.id, question: spec.question, status, note, whyMatters: spec.whyMatters };
  });
}

function buildReasoningAnalysis(
  name: string,
  choiceLabel: string,
  justification: string,
  criteria: CriterionResult[],
  seed: number,
  caseId: number
): string {
  const addressed = criteria.filter((c) => c.status === "addressed");
  const missed = criteria.filter((c) => c.status === "not-addressed");
  const quote = justification.trim().length > 160 ? justification.trim().slice(0, 160).trim() + "…" : justification.trim();

  const openers = [
    `For ${name}, the response selects ${choiceLabel} and explains it as: "${quote}"`,
    `The chosen approach for ${name} is ${choiceLabel}, written up as: "${quote}"`,
    `Here the call is ${choiceLabel} for ${name}, justified as: "${quote}"`,
  ];
  const opener = pickVariant(openers, seed, 20 + caseId);

  let body: string;
  if (addressed.length === 0) {
    body = ` The justification states a choice but doesn't engage with the specific features of this scenario that would normally support it — it reads as a label more than a reasoned case.`;
  } else if (missed.length === 0) {
    body = ` This reasoning engages with all of the considerations that matter most for this scenario — it isn't just a choice, it's a choice with visible working.`;
  } else {
    const addressedList = addressed.map((c) => c.question.toLowerCase()).join("; ");
    body = ` The reasoning engages with ${addressed.length === 1 ? "one relevant consideration" : `${addressed.length} relevant considerations`} (${addressedList}), but doesn't address ${missed.length === 1 ? "another one that matters here" : "others that matter here"} — see below.`;
  }

  return opener + "." + body;
}

function buildVerdict(criteria: CriterionResult[], choiceCaution: string | null, seed: number, caseId: number): string {
  const addressedCount = criteria.filter((c) => c.status === "addressed").length;
  const partialCount = criteria.filter((c) => c.status === "partial").length;
  const total = criteria.length;
  const score = addressedCount + partialCount * 0.5;

  let base: string;
  if (score >= total - 0.5) {
    base = "This is thorough, scenario-specific reasoning — it doesn't just land on a label, it shows the thinking that gets there.";
  } else if (score >= total / 2) {
    base = "This is a reasonable, workable read of the situation, but it leaves some of the scenario's specifics unaddressed rather than engaging with all of them.";
  } else if (score > 0) {
    base = "This reads more as a quick label than a worked-through case — it touches one relevant point but leaves most of the scenario's specifics unaddressed.";
  } else {
    base = "As written, this doesn't yet show the reasoning behind the choice — the response names an approach without connecting it to what's actually in the scenario.";
  }

  const caution = choiceCaution ? ` ${choiceCaution}` : "";
  return base + caution;
}

// ---------------------------------------------------------------------------
// CASE 1 — Miguel: energetic new hire with a relevant degree, no stated
// problem. Core dynamic: an onboarding / capability-building moment.
// ---------------------------------------------------------------------------
const CASE_1_RUBRIC: CaseRubric = {
  criteria: [
    {
      id: "frames-developmental",
      question: "Frames this as shaping a strong start, not fixing a problem",
      whyMatters:
        "The scenario is explicitly about getting a promising new hire started well — there's no stated problem to correct, so the response should read as developmental from the outset.",
      pattern: /start(ing)?\s*(off\s*)?right|onboard|orient|set(ting)?\s*expectation|foundation|habit|establish|early\s*(on|days?|weeks?)|first\s*(week|month|days?|impression)/i,
    },
    {
      id: "channels-energy",
      question: "Treats Miguel's energy and enthusiasm as an asset to channel",
      whyMatters:
        "The scenario calls out his energy and enthusiasm specifically — a response that doesn't engage with that is missing a resource the case hands you.",
      pattern: /energy|enthusias|drive|motivat|channel|harness|leverage|passion/i,
    },
    {
      id: "concrete-first-step",
      question: "Names a specific first action, not just a general intention",
      whyMatters:
        "'I'd coach him' and 'I'd agree his first three priorities in week one' are different levels of readiness — a concrete first step is what makes an onboarding intention actually usable.",
      pattern: /check[- ]?in|weekly|first\s*(week|month|30|60|90)|clear\s*goals?|clarify|expectations?|milestone|\bplan\b|mentor|shadow|assign/i,
    },
  ],
  choiceCaution: (choice) =>
    choice === "s"
      ? "Worth double-checking: the scenario doesn't describe any performance, conduct, or personal issue with Miguel — he's an energetic new hire you want to set up well. A purely corrective (Counseling) lean here may be responding to a problem the case hasn't actually presented."
      : null,
  betterApproach: [
    `A manager making the most of Miguel's early energy might open with something like: "I'm glad you're excited — let's use week one to agree your first three priorities and a couple of check-in points, so that energy has a clear direction from day one." That pairs encouragement with structure, rather than leaving him to self-direct entirely or boxing him into a rigid process.`,
  ],
  takeawayDefault: [
    "With a promising new hire, the first few weeks are a coaching opportunity, not a waiting period — pairing encouragement with a concrete plan early tends to stop energy curdling into confusion later.",
  ],
  takeawayOnMiss: (id) =>
    id === "concrete-first-step"
      ? "A coaching intention only becomes useful once it has a first concrete move attached to it — naming one turns 'I'd support him' into something you could actually do on Monday morning."
      : id === "channels-energy"
      ? "Enthusiasm in a new hire is a resource, not just a personality trait to manage — noticing it, and giving it somewhere specific to go, tends to produce a better first few months than a generic onboarding checklist."
      : null,
};

// ---------------------------------------------------------------------------
// CASE 2 — Sally: strong, creative manager whose intensity is harming her
// team. Core dynamic: genuinely mixed — needs both recognition of strength
// and fairly direct correction of impact.
// ---------------------------------------------------------------------------
const CASE_2_RUBRIC: CaseRubric = {
  criteria: [
    {
      id: "strength-vs-impact",
      question: "Separates Sally's real strengths from the impact of her behaviour",
      whyMatters:
        "Her creativity and standards are genuine, named strengths — collapsing 'she's too intense' into one undifferentiated problem risks correcting the wrong thing, or losing what makes her good at the job.",
      pattern: /creativ|drive|talent|standard|passion|skill|strength/i,
      pattern2: /morale|complain|overtime|weekend|burn\s*out|team|employees?|unit|exhaust|resent|turnover/i,
    },
    {
      id: "names-urgency",
      question: "Reflects that this needs addressing with some urgency",
      whyMatters:
        "Formal complaints from her team is a signal this has already become a problem, not a topic to raise someday — the response should carry that weight.",
      pattern: /complain|urgent|soon|promptly|immediate|right away|address\s*(it\s*)?(quickly|directly|soon)|can'?t\s*wait|now\b/i,
    },
    {
      id: "delegation-or-standards",
      question: "Engages with delegation, trust, or what 'good enough' looks like",
      whyMatters:
        "The scenario's actual mechanism of harm is Sally personally overseeing every detail — a response that doesn't touch delegation or standards is treating the symptom (overtime) rather than the cause (control).",
      pattern: /delegat|trust (her|the team)|let go|perfection|micromanag|every detail|control|hand(ing)?\s*off|empower/i,
    },
  ],
  choiceCaution: (choice) =>
    choice === "c"
      ? "Worth double-checking: Sally's team has already filed complaints about her current behaviour — a pure Coaching approach, without any direct conversation about the impact on her team, may be too gentle for where this has already gotten to."
      : choice === "s"
      ? "Worth double-checking: Sally's creativity and drive are real strengths the scenario calls out — a purely corrective (Counseling) approach risks losing sight of what's working, alongside what needs to change."
      : null,
  betterApproach: [
    `A manager addressing Sally directly might say: "Your standards are part of why this campaign worked, and I don't want to lose that — but the overtime and the weekend hours have to stop. Let's figure out together what you can hand off, and what 'good enough' actually looks like on the lower-stakes pieces." That names the strength, the impact, and a concrete next step in the same conversation.`,
  ],
  takeawayDefault: [
    "When someone's strength and their impact on others point in different directions, naming both in the same conversation — not one now and one later — is usually what actually changes behaviour.",
  ],
  takeawayOnMiss: (id) =>
    id === "delegation-or-standards"
      ? "Overtime and weekend work are the symptom here; the cause the scenario points to is Sally trying to personally oversee every detail — a plan that doesn't touch delegation or 'good enough' standards is likely to see the same pattern recur."
      : id === "names-urgency"
      ? "Employee complaints are already a signal, not just a risk — treating this with real urgency (rather than as a background development topic) better matches where the situation actually is."
      : null,
};

// ---------------------------------------------------------------------------
// CASE 3 — Susan: proven performer, offered a promotion, afraid she can't do
// it. Core dynamic: pure confidence-building — competence isn't in question.
// ---------------------------------------------------------------------------
const CASE_3_RUBRIC: CaseRubric = {
  criteria: [
    {
      id: "competence-vs-confidence",
      question: "Separates Susan's proven competence from her current confidence",
      whyMatters:
        "The scenario is explicit that her competence isn't in question — \"you have no doubt she can do it well.\" The entire issue is the gap between what she's proven and what she currently believes about herself.",
      pattern: /confiden|insecur|self[- ]?belief|doubt|fear|nervous|worried|capable|proven|track record|evidence|already\s*(done|shown|demonstrated|proven)/i,
    },
    {
      id: "uses-evidence",
      question: "Points back to her actual track record rather than generic reassurance",
      whyMatters:
        "Generic reassurance (\"you'll do great\") tends to bounce off real insecurity; her own specific results are evidence she can't as easily dismiss.",
      pattern: /track record|evidence|70\s*percent|70%|productivity|proof|point(ing)?\s*(out|to)|remind(ing)?\s*her|specific\s*example|her\s*(own\s*)?(results|work|success)/i,
    },
    {
      id: "hears-her-out",
      question: "Treats her fear as worth hearing out, not something to brush past",
      whyMatters:
        "Insecurity about a genuinely bigger role is a proportionate, normal response — a conversation that rushes past it rather than acknowledging it risks shutting Susan down before the reassurance can land.",
      pattern: /listen|hear her out|acknowledge|validat|normal|understand(able)?|space to|talk (it )?through/i,
    },
  ],
  choiceCaution: (choice) =>
    choice === "s"
      ? "Worth double-checking: the scenario explicitly rules out a performance or conduct concern with Susan — her work has already earned the promotion offer. A Counseling framing may carry an implication of correcting something, when what's actually needed is building confidence around something she's already proven."
      : null,
  betterApproach: [
    `A manager building Susan's confidence might say: "You increased productivity by over 70% last year — that wasn't luck, that was you. Tell me what's actually worrying you about the new role, and let's test whether the evidence backs up the fear." That uses her own track record as the argument, rather than general reassurance.`,
  ],
  takeawayDefault: [
    "Confidence problems tend to respond better to evidence than to encouragement — the fastest way to help someone believe in themselves is often to show them proof they've already set aside.",
  ],
  takeawayOnMiss: (id) =>
    id === "uses-evidence"
      ? "General reassurance is easy to discount; Susan's own results are not — grounding the conversation in her specific track record tends to do more work than telling her she'll be fine."
      : id === "hears-her-out"
      ? "Moving straight to reassurance without first acknowledging the fear can read as dismissive — a short beat of genuinely hearing the concern usually makes the evidence that follows land better."
      : null,
};

// ---------------------------------------------------------------------------
// CASE 4 — Wei-Ling: good employee facing a family health crisis. Core
// dynamic: personal/emotional support, explicitly not a performance issue.
// ---------------------------------------------------------------------------
const CASE_4_RUBRIC: CaseRubric = {
  criteria: [
    {
      id: "not-a-performance-issue",
      question: "Recognizes this is a personal situation, not a performance or skill gap",
      whyMatters:
        "Nothing about Wei-Ling's work has changed — this is a personal crisis intersecting with work. Treating it like a performance or capability question would be responding to the wrong problem.",
      pattern: /personal|not\s*(a\s*|about\s*)?(performance|skill|work)|crisis|family|outside\s*(of\s*)?work/i,
    },
    {
      id: "practical-flexibility",
      question: "Offers a concrete accommodation, not just listening",
      whyMatters:
        "Listening alone doesn't resolve the practical collision between a family emergency and job responsibilities — a concrete accommodation (time off, workload relief, flexible hours) is what support actually looks like here.",
      pattern: /time off|leave|flexib|workload|cover|adjust(ing)?\s*(her\s*)?(hours|schedule)|reduce|lighten/i,
    },
    {
      id: "points-to-support",
      question: "Names available support (EAP, HR, listening) rather than taking it on personally",
      whyMatters:
        "A manager isn't a counsellor — naming that support exists (alongside genuinely listening) keeps the response within what a manager can appropriately and sustainably offer.",
      pattern: /resource|eap|employee assistance|\bhr\b|support (service|program)|professional help|listen|empath/i,
    },
  ],
  choiceCaution: (choice) =>
    choice === "c"
      ? "Worth double-checking: nothing in the scenario suggests Wei-Ling has a skill or capability gap — a Coaching framing (even a well-intentioned one) can unintentionally turn a moment that calls for support into one that feels like a performance conversation."
      : null,
  betterApproach: [
    `A manager supporting Wei-Ling might say: "I'm sorry to hear that — family comes first right now. Let's figure out what flexibility you need over the next few weeks, and I'll make sure your workload reflects that. HR can also connect you with support if that would help." That offers practical help without turning the moment into a performance conversation.`,
  ],
  takeawayDefault: [
    "Not every conversation that happens at work is a coaching conversation — recognizing when someone needs support rather than development is itself a skill worth practising.",
  ],
  takeawayOnMiss: (id) =>
    id === "practical-flexibility"
      ? "Empathy on its own doesn't resolve the practical conflict between a family emergency and job responsibilities — naming a specific accommodation is what turns listening into something Wei-Ling can actually use this week."
      : id === "points-to-support"
      ? "A manager can offer real support without becoming the sole source of it — naming HR, EAP, or other resources alongside personal listening keeps the response sustainable for both people."
      : null,
};

// ---------------------------------------------------------------------------
// CASE 5 — Joe: QC inspector with lateness, disruption, and defective parts
// passing through. Core dynamic: concrete conduct/performance problems with
// a real business consequence — calls for direct, specific correction.
// ---------------------------------------------------------------------------
const CASE_5_RUBRIC: CaseRubric = {
  criteria: [
    {
      id: "names-specific-behaviours",
      question: "Engages with the specific behaviours, not just 'his performance' generally",
      whyMatters:
        "Joe's situation is three concrete, observable behaviours — lateness, disruption, and defects passing through — not one abstract performance problem. A response that stays general is noticeably weaker than one that engages with the specifics.",
      pattern: /late|disrupt|defect|quality|attendance|meetings?/i,
    },
    {
      id: "names-consequence",
      question: "Names an expectation, standard, or consequence",
      whyMatters:
        "Defective parts passing through a Quality Control inspector's station have a direct business consequence — a response that doesn't mention expectations or what happens if this continues is missing the part of the conversation that actually changes behaviour.",
      pattern: /consequence|expectation|standard|accountab|clear(ly)?\s*(expect|state)|documented?|written|formal|if\s*(this|it)\s*continues|improvement plan|\bpip\b/i,
    },
    {
      id: "conduct-not-only-skill",
      question: "Treats this as a conduct/accountability issue, not only a skill gap",
      whyMatters:
        "Lateness and disruption are conduct issues, not capability gaps — a purely developmental, skills-building response risks under-responding to a pattern that needs direct accountability.",
      pattern: /accountab|conduct|behaviour|behavior|discipline|direct(ly)?\s*(feedback|conversation)|hold(ing)?\s*him\s*accountable|consistent(ly)?\s*late/i,
    },
  ],
  choiceCaution: (choice) =>
    choice === "c"
      ? "Worth double-checking: the scenario describes attendance, disruption, and quality problems — concrete conduct and performance issues with real consequences — more than a skill gap. A pure Coaching approach may under-respond to the accountability piece this situation calls for."
      : null,
  betterApproach: [
    `A manager addressing Joe directly might say: "Over the last few weeks you've been late twice a week, meetings have been disrupted, and defective parts have gotten through your station — that's not the standard here. I need to understand what's going on, and from today I need to see on-time arrival and zero pass-throughs. We'll check in again in two weeks." That's specific, names the consequence, and sets a clear review point.`,
  ],
  takeawayDefault: [
    "Performance conversations land better when they're specific and paired with a clear expectation and a review point, rather than a general comment about 'needing to improve.'",
  ],
  takeawayOnMiss: (id) =>
    id === "names-consequence"
      ? "Naming the behaviour without naming what happens next (a standard, a review date, a consequence) leaves the conversation without a clear reason to actually change — pairing the two is what usually makes a corrective conversation effective."
      : id === "names-specific-behaviours"
      ? "A response that stays at 'his performance has slipped' gives Joe nothing concrete to act on — naming the actual behaviours (the lateness, the disruption, the defects) is what makes a corrective conversation specific enough to work."
      : null,
};

const RUBRICS: Record<number, CaseRubric> = {
  1: CASE_1_RUBRIC,
  2: CASE_2_RUBRIC,
  3: CASE_3_RUBRIC,
  4: CASE_4_RUBRIC,
  5: CASE_5_RUBRIC,
};

export function evaluateCase(
  caseId: number,
  name: string,
  choice: CaseChoice,
  choiceLabel: string,
  justification: string,
  caseText: string,
  seed: number,
  allJustifications: { caseId: number; text: string }[]
): CaseEvaluation {
  const rubric = RUBRICS[caseId];
  const normJust = normalize(justification);

  // A response can't be meaningfully evaluated against THIS case if it's
  // actually another case's response, or a copy of this case's own prompt.
  // "Duplicate" here means near-duplicate (one response wholly contained in
  // another after normalization), not just byte-identical -- duplicated
  // answers are rarely pasted identically; they're often the same sentence
  // selected and pasted several times, catching a slightly different
  // starting point each time.
  const duplicateOf = allJustifications.find((o) => o.caseId !== caseId && isNearDuplicate(o.text, justification));
  const copiesOwnPrompt = normJust.length > 0 && isNearDuplicate(justification, caseText);
  const tooShort = wordCount(justification) < 5;

  if (duplicateOf || copiesOwnPrompt || tooShort) {
    const evaluabilityNote = duplicateOf
      ? `This response is the same as, or very similar to, the one recorded for Case ${duplicateOf.caseId}, so it can't be evaluated as reasoning written for ${name}'s specific situation — it isn't clear which case (if either) the text was actually written for.`
      : copiesOwnPrompt
      ? `This response repeats the case's own scenario description rather than the participant's reasoning about it, so there's nothing here to evaluate beyond the choice itself.`
      : `This response is too short to assess against the considerations below — there isn't enough written reasoning to evaluate.`;
    return {
      caseId,
      name,
      choiceFlag: null,
      reasoningAnalysis: `For ${name}, the response selects ${choiceLabel}, but ${evaluabilityNote[0].toLowerCase()}${evaluabilityNote.slice(1)}`,
      criteria: [],
      strengths: [],
      improvements: [],
      verdict: "Not evaluable from the data available for this attempt.",
      betterApproach: pickVariant(rubric.betterApproach, seed, 30 + caseId),
      takeaway: pickVariant(rubric.takeawayDefault, seed, 40 + caseId),
      evaluable: false,
      evaluabilityNote,
    };
  }

  const criteria = evaluateCriteria(rubric.criteria, justification);
  const reasoningAnalysis = buildReasoningAnalysis(name, choiceLabel, justification, criteria, seed, caseId);
  const choiceFlag = rubric.choiceCaution(choice);
  const verdict = buildVerdict(criteria, choiceFlag, seed, caseId);

  const strengths = criteria
    .filter((c) => c.status === "addressed")
    .map((c) => `${c.question} — ${c.note}`);
  const missedCriterion = criteria.find((c) => c.status === "not-addressed") || criteria.find((c) => c.status === "partial");
  const improvements = criteria
    .filter((c) => c.status !== "addressed")
    .map((c) => `${c.question} — ${c.whyMatters}`);

  const takeaway =
    (missedCriterion && rubric.takeawayOnMiss(missedCriterion.id)) || pickVariant(rubric.takeawayDefault, seed, 40 + caseId);

  return {
    caseId,
    name,
    choiceFlag,
    reasoningAnalysis,
    criteria,
    strengths,
    improvements,
    verdict,
    betterApproach: pickVariant(rubric.betterApproach, seed, 30 + caseId),
    takeaway,
    evaluable: true,
    evaluabilityNote: null,
  };
}
