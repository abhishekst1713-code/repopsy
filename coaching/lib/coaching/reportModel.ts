import "server-only";

import { CaseChoice } from "./content";
import { CoachingScoreResult, fmtTime } from "./scoring";
import {
  DimensionScore,
  GuidanceResponseResult,
  JudgmentProfile,
  PhasePaceMetrics,
} from "./insights";
import { CaseEvaluation } from "./caseEvaluation";
import { ReflectionSectionEvaluation } from "./reflectionEvaluation";
import { wordCount } from "./textQuality";

/* ===========================================================================
   The report's content model.

   One module, one job: turn an attempt into the exact sentences the report
   prints. It is written against a single rule -- every claim must carry
   either a number this attempt produced or a fragment the participant
   actually wrote. Nothing here is allowed to say "shows some evidence of"
   or "may indicate": if the data cannot support a specific statement, the
   model says what is missing and why, which is a finding in its own right.

   No LLM is involved anywhere in this app; this is deterministic rule-based
   composition over the measurements in insights.ts, caseEvaluation.ts and
   reflectionEvaluation.ts.
   ========================================================================= */

export interface CaseItem {
  id: number;
  name: string;
  text: string;
  choice: CaseChoice;
  label: string;
  justification: string;
}

export interface LearningItem {
  key: "lp" | "kd" | "sd";
  title: string;
  responses: string[];
}

export interface Fact {
  label: string;
  value: string;
  note: string;
  tone?: "plain" | "accent" | "warn";
}

export interface Finding {
  claim: string;
  evidence: string;
  ref: string;
  tone: "neutral" | "good" | "warn";
}

export interface PlanStep {
  when: string;
  title: string;
  body: string;
  proof: string;
}

export interface ReportModel {
  /** One sentence a reader could repeat from memory, plus its backing. */
  headline: { claim: string; support: string };
  facts: Fact[];
  confidence: { level: "Firm" | "Partial" | "Thin"; reason: string };
  findings: Finding[];
  firstMove: { action: string; why: string; by: string };
  phaseRead: { phase: 1 | 2; verdict: string; detail: string; stats: Fact[] }[];
  transferRead: { claim: string; detail: string };
  decisionRead: { claim: string; detail: string; flags: string[] };
  reflectionRead: { claim: string; detail: string };
  strengths: { title: string; evidence: string }[];
  growth: { title: string; evidence: string; cost: string }[];
  dos: { lead: string; rest: string }[];
  donts: { lead: string; rest: string }[];
  plan: PlanStep[];
  discussion: { question: string; why: string }[];
  limits: string[];
}

/* ---- small helpers ------------------------------------------------------ */

function pct(n: number): string {
  return `${Math.abs(Math.round(n))}%`;
}

function secs(ms: number | null): string {
  if (ms === null || !isFinite(ms)) return "n/a";
  return `${(ms / 1000).toFixed(1)}s`;
}

/** A short, quotable fragment of what someone wrote, cut at a word boundary. */
export function fragment(text: string, maxLen = 92): string {
  const trimmed = (text || "").trim().replace(/\s+/g, " ");
  if (!trimmed) return "";
  if (trimmed.length <= maxLen) return trimmed;
  const cut = trimmed.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 20 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

function listCases(ids: number[]): string {
  if (ids.length === 0) return "";
  if (ids.length === 1) return `Case ${ids[0]}`;
  return `Cases ${ids.slice(0, -1).join(", ")} and ${ids[ids.length - 1]}`;
}

export interface ReportModelInput {
  scoreData: CoachingScoreResult;
  p1Found: number;
  p2Found: number;
  p1Pace: PhasePaceMetrics;
  p2Pace: PhasePaceMetrics;
  guidance: GuidanceResponseResult;
  judgment: JudgmentProfile;
  caseItems: CaseItem[];
  caseEvaluations: CaseEvaluation[];
  learningItems: LearningItem[];
  reflectionEvaluations: ReflectionSectionEvaluation[];
  dimensions: DimensionScore[];
  justificationIssue: string | null;
  learningIssue: string | null;
}

export function buildReportModel(input: ReportModelInput): ReportModel {
  const {
    scoreData,
    p1Found,
    p2Found,
    p1Pace,
    p2Pace,
    guidance,
    judgment,
    caseItems,
    caseEvaluations,
    learningItems,
    reflectionEvaluations,
    dimensions,
  } = input;

  const p1Done = !!scoreData.p1Complete;
  const p2Done = !!scoreData.p2Complete;
  const bothDone = p1Done && p2Done;
  const p1Time = p1Done ? scoreData.p1Formatted || fmtTime(scoreData.p1Secs) : "not finished";
  const p2Time = p2Done ? scoreData.p2Formatted || fmtTime(scoreData.p2Secs) : "not finished";

  /* ---- what can actually be read from the written work ------------------ */

  const evaluableCases = caseEvaluations.filter((e) => e.evaluable);
  const unevaluableCases = caseEvaluations.filter((e) => !e.evaluable);
  const totalCriteria = evaluableCases.reduce((n, e) => n + e.criteria.length, 0);
  const addressedCriteria = evaluableCases.reduce(
    (n, e) => n + e.criteria.filter((c) => c.status === "addressed").length,
    0
  );
  const partialCriteria = evaluableCases.reduce(
    (n, e) => n + e.criteria.filter((c) => c.status === "partial").length,
    0
  );
  const flaggedCases = evaluableCases.filter((e) => e.choiceFlag);

  const evaluableReflections = reflectionEvaluations.filter((e) => e.evaluable);
  const specificReflections = evaluableReflections.filter((e) => e.specificity === "specific");

  const justWords = caseItems.map((c) => wordCount(c.justification));
  const totalJustWords = justWords.reduce((a, b) => a + b, 0);
  const medianJustWords =
    justWords.length > 0 ? [...justWords].sort((a, b) => a - b)[Math.floor(justWords.length / 2)] : 0;

  const learningResponses = learningItems.flatMap((s) => s.responses).filter((r) => r.trim());
  const learningWords = learningResponses.reduce((n, r) => n + wordCount(r), 0);

  const textShape: "full" | "partial" | "none" =
    evaluableCases.length === 0
      ? "none"
      : evaluableCases.length === caseItems.length
      ? "full"
      : "partial";

  /* ---- headline --------------------------------------------------------- */

  const speedPct = guidance.speedImprovementPct;
  const diffAbs = Math.abs(scoreData.p1Secs - scoreData.p2Secs);

  let claim: string;
  if (bothDone && guidance.profile === "guidance-accelerated" && speedPct !== null) {
    claim = `Guidance took the same task from ${p1Time} to ${p2Time} — ${pct(speedPct)} faster, on a board you had already seen once.`;
  } else if (bothDone && guidance.profile === "high-independence") {
    claim = `Guided and unguided runs finished within ${fmtTime(diffAbs)} of each other — on this task, being told where to look barely moved your time.`;
  } else if (bothDone && guidance.profile === "independent-preferring" && speedPct !== null) {
    claim = `You were ${pct(speedPct)} slower with guidance than without it — the pulsing cue cost you time rather than saving it.`;
  } else if (!p1Done && !p2Done) {
    claim = `The clock ran out on both phases — Phase 1 stopped at ${p1Found}/60 and Phase 2 at ${p2Found}/60 — so this attempt has no speed comparison to read.`;
  } else if (!p1Done) {
    claim = `Phase 1 ran out of time at ${p1Found}/60, so the guided run has nothing to be compared against.`;
  } else {
    claim = `Phase 2 ran out of time at ${p2Found}/60, so the guided run has nothing to be compared against.`;
  }

  let support: string;
  if (textShape === "none") {
    support = `The written half of the attempt did not survive review either: none of the five case justifications could be read as reasoning about its case${
      totalJustWords > 0 ? ` (${totalJustWords} words were recorded across the five, but not as original reasoning)` : ""
    }. What follows reports your five choices and the ${learningResponses.length} reflection ${plural(
      learningResponses.length,
      "response",
      "responses"
    )}, and is explicit about everything it cannot conclude.`;
  } else if (textShape === "partial") {
    support = `Of the five case justifications, ${evaluableCases.length} could be evaluated and ${unevaluableCases.length} could not; within the ${evaluableCases.length} that could, ${addressedCriteria} of ${totalCriteria} case-specific considerations were addressed. ${specificReflections.length} of ${evaluableReflections.length} reflection sections named something concrete enough to act on.`;
  } else {
    support = `Your five written justifications engaged ${addressedCriteria} of ${totalCriteria} case-specific considerations (${partialCriteria} more partially), at a median of ${medianJustWords} words each, and ${specificReflections.length} of ${evaluableReflections.length} reflection sections named something concrete enough to act on.`;
  }

  /* ---- fact strip ------------------------------------------------------- */

  const facts: Fact[] = [
    {
      label: "Phase 1 · unguided",
      value: p1Done ? p1Time : `${p1Found}/60`,
      note: p1Done ? "all 60 found" : "clock expired",
      tone: p1Done ? "plain" : "warn",
    },
    {
      label: "Phase 2 · guided",
      value: p2Done ? p2Time : `${p2Found}/60`,
      note: p2Done ? "all 60 found" : "clock expired",
      tone: p2Done ? "plain" : "warn",
    },
    {
      label: "Guidance effect",
      value: bothDone && speedPct !== null ? `${speedPct > 0 ? "−" : "+"}${pct(speedPct)}` : "—",
      note: bothDone ? (speedPct !== null && speedPct > 0 ? "time saved" : "time added") : "needs both phases",
      tone: bothDone ? "accent" : "warn",
    },
    {
      label: "Written evidence",
      value: `${evaluableCases.length}/5`,
      note: "justifications readable",
      tone: evaluableCases.length === 5 ? "plain" : "warn",
    },
  ];

  /* ---- confidence ------------------------------------------------------- */

  const missingSignals: string[] = [];
  if (!p1Done) missingSignals.push("Phase 1 timing");
  if (!p2Done) missingSignals.push("Phase 2 timing");
  if (textShape !== "full") missingSignals.push(`${unevaluableCases.length} of 5 case justifications`);
  if (evaluableReflections.length < reflectionEvaluations.length) {
    missingSignals.push(
      `${reflectionEvaluations.length - evaluableReflections.length} of ${reflectionEvaluations.length} reflection sections`
    );
  }

  const level: ReportModel["confidence"]["level"] =
    missingSignals.length === 0 ? "Firm" : missingSignals.length <= 2 ? "Partial" : "Thin";

  const confidence = {
    level,
    reason:
      missingSignals.length === 0
        ? "Every input this report reads was captured: both phase times, all five justifications and all nine reflection responses. Conclusions below are limited by the exercise itself, not by missing data."
        : `This read is missing ${missingSignals.join(", ")}. Anything depending on ${
            missingSignals.length === 1 ? "that" : "those"
          } is reported as unavailable below rather than estimated — a withheld number is more useful here than a confident guess.`,
  };

  /* ---- findings --------------------------------------------------------- */

  const findings: Finding[] = [];

  // 1 -- the experiment itself
  if (bothDone && speedPct !== null && guidance.profile === "guidance-accelerated") {
    findings.push({
      claim: "Direction changes your output measurably, and you take it without friction.",
      evidence: `Same 60 targets, same positions: ${p1Time} unguided against ${p2Time} guided, a saving of ${fmtTime(
        diffAbs
      )}.${
        guidance.consistencyDeltaPct !== null
          ? ` Your find-to-find rhythm also became ${pct(guidance.consistencyDeltaPct)} ${
              guidance.consistencyDeltaPct > 0 ? "steadier" : "more erratic"
            } once the cue appeared.`
          : ""
      }`,
      ref: "Evidence: the two runs",
      tone: "good",
    });
  } else if (bothDone && guidance.profile === "high-independence") {
    findings.push({
      claim: "You work at close to your guided speed without guidance — which is a cost as well as a strength.",
      evidence: `${p1Time} unguided against ${p2Time} guided is a gap of ${fmtTime(
        diffAbs
      )}, inside this exercise's own ten-per-cent band. You are inexpensive to manage; the risk is assuming the people you manage are too.`,
      ref: "Evidence: the two runs",
      tone: "neutral",
    });
  } else if (bothDone && guidance.profile === "independent-preferring") {
    findings.push({
      claim: "Guidance slowed you down — worth examining, not filing away.",
      evidence: `${p2Time} guided against ${p1Time} unguided. Following a cue you did not set means working at its pace, and in this run yours was quicker. That is a real pattern to notice in how you receive direction.`,
      ref: "Evidence: the two runs",
      tone: "warn",
    });
  } else {
    findings.push({
      claim: "The central comparison of this exercise never happened, so nothing here speaks to how you respond to guidance.",
      evidence: `${
        !p1Done && !p2Done
          ? `Phase 1 ended at ${p1Found}/60 and Phase 2 at ${p2Found}/60 when the shared 15-minute clock expired.`
          : !p1Done
          ? `Phase 1 ended at ${p1Found}/60, so there is no unguided baseline to compare the guided run against.`
          : `Phase 2 ended at ${p2Found}/60, so there is no guided run to compare the baseline against.`
      } Telling-versus-coaching is measured by the difference between two completed runs; with one missing there is no difference to measure.`,
      ref: "Evidence: the two runs",
      tone: "warn",
    });
  }

  // 2 -- the five decisions
  const leanLabel =
    judgment.tendency === "coaching-leaning"
      ? "developmental"
      : judgment.tendency === "counseling-leaning"
      ? "corrective"
      : judgment.tendency === "integrative"
      ? "combined"
      : "mixed";

  if (textShape === "none") {
    findings.push({
      claim: `Your five choices lean ${leanLabel}, but the reasoning behind them was not recorded.`,
      evidence: `You chose Coaching ${judgment.nCoach}×, Counseling ${judgment.nCounsel}× and Both ${judgment.nBoth}×. Every justification field, however, holds a copy of the scenario it was answering rather than a reason — so the pattern below is a tally of buttons pressed, not a read of judgment.`,
      ref: "Part 2: the five decisions",
      tone: "warn",
    });
  } else {
    const ratio = totalCriteria > 0 ? addressedCriteria / totalCriteria : 0;
    findings.push({
      claim:
        ratio >= 0.7
          ? `Your reasoning is specific to each case, not a single rule applied five times.`
          : ratio >= 0.4
          ? `Your choices are sound; the written reasoning behind them stops short of the specifics.`
          : `The choices are made, but the reasoning stays at the level of a label.`,
      evidence: `Across ${evaluableCases.length} readable ${plural(
        evaluableCases.length,
        "justification",
        "justifications"
      )} you addressed ${addressedCriteria} of ${totalCriteria} considerations the scenarios turn on${
        partialCriteria > 0 ? `, with ${partialCriteria} touched on one side only` : ""
      }. Choice split: ${judgment.nCoach} Coaching, ${judgment.nCounsel} Counseling, ${judgment.nBoth} Both.${
        flaggedCases.length > 0
          ? ` ${listCases(flaggedCases.map((f) => f.caseId))} ${plural(
              flaggedCases.length,
              "carries",
              "carry"
            )} a lean worth re-checking against what the scenario actually describes.`
          : ""
      }`,
      ref: "Part 2: the five decisions",
      tone: ratio >= 0.7 ? "good" : "neutral",
    });
  }

  // 3 -- the reflection, or the biggest hole
  if (evaluableReflections.length === 0) {
    findings.push({
      claim: "The reflection step produced no usable material to act on.",
      evidence: `None of the three sections could be read as three distinct responses${
        learningWords > 0 ? ` (${learningWords} words were recorded)` : ""
      }. Reflection is the step that converts an exercise into changed behaviour; skipped or duplicated, the experience stays an experience.`,
      ref: "Part 3: your reflection",
      tone: "warn",
    });
  } else if (specificReflections.length === evaluableReflections.length) {
    const sample = learningResponses.find((r) => wordCount(r) >= 8);
    findings.push({
      claim: "Your reflection is already specific enough to be checked against in a month.",
      evidence: `${specificReflections.length} of ${evaluableReflections.length} sections name a concrete behaviour rather than a general intention${
        sample ? ` — for example, "${fragment(sample, 86)}"` : ""
      }. That is the rarest of the three outputs here, and the one most likely to still matter in six weeks.`,
      ref: "Part 3: your reflection",
      tone: "good",
    });
  } else {
    findings.push({
      claim: "Half the reflection is actionable; the rest is still at the level of intention.",
      evidence: `${specificReflections.length} of ${evaluableReflections.length} sections name something concrete. The others state a direction without naming the moment it applies to, which is the difference between a note you can act on and one you will reread and agree with.`,
      ref: "Part 3: your reflection",
      tone: "neutral",
    });
  }

  /* ---- first move ------------------------------------------------------- */

  const weakest = dimensions
    .filter((d): d is DimensionScore & { score: number } => d.score !== null)
    .reduce<(DimensionScore & { score: number }) | null>(
      (lowest, d) => (lowest === null || d.score < lowest.score ? d : lowest),
      null
    );

  let firstMove: ReportModel["firstMove"];
  if (!bothDone) {
    firstMove = {
      action: "Run the two phases again, uninterrupted, in one 15-minute sitting.",
      why: `This report is thin for one reason: the comparison it exists to make never completed${
        !p1Done && !p2Done ? "" : p1Done ? " (Phase 2 expired)" : " (Phase 1 expired)"
      }. A clean pair of runs turns four of the five dimensions here from estimates and blanks into readings.`,
      by: "Before the next workshop session",
    };
  } else if (textShape !== "full") {
    firstMove = {
      action: "Rewrite the unreadable case justifications in your own words — two sentences each is enough.",
      why: `${unevaluableCases.length} of 5 ${plural(
        unevaluableCases.length,
        "justification holds",
        "justifications hold"
      )} copied or duplicated text, so your decision-making is currently being scored on button presses alone. Two original sentences per case changes what this report can see.`,
      by: "This week, while the cases are still fresh",
    };
  } else if (weakest && weakest.key === "diagnostic-clarity") {
    firstMove = {
      action: "On your next real people decision, write the three things that make it that decision before you act.",
      why: `Your justifications ran a median of ${medianJustWords} words and addressed ${addressedCriteria} of ${totalCriteria} considerations. Writing the specifics first is what moves a choice from instinct you trust to reasoning you can hand to someone else.`,
      by: "At the next one-to-one you have to prepare for",
    };
  } else if (weakest && weakest.key === "reflective-capacity") {
    firstMove = {
      action: "Put one date in your calendar to reread your keep-doing and stop-doing lists.",
      why: "Your reflections exist and are usable; what they lack is a moment of reckoning. A single scheduled reread is the cheapest intervention available here and the one most often skipped.",
      by: "Six weeks from today",
    };
  } else {
    firstMove = {
      action: "Pick the one person you currently over-direct and hand them a decision this week.",
      why: `Your guided run was ${
        speedPct !== null ? pct(speedPct) : "measurably"
      } faster than your unguided one, which is exactly what good direction does for someone else. The skill this exercise tests is knowing when to withhold it.`,
      by: "Within seven days",
    };
  }

  /* ---- per-phase read --------------------------------------------------- */

  const phaseRead: ReportModel["phaseRead"] = [1, 2].map((n) => {
    const isP1 = n === 1;
    const done = isP1 ? p1Done : p2Done;
    const found = isP1 ? p1Found : p2Found;
    const time = isP1 ? p1Time : p2Time;
    const pace = isP1 ? p1Pace : p2Pace;

    const stats: Fact[] = [
      { label: "Result", value: done ? time : `${found}/60`, note: done ? "completed" : "timed out" },
      {
        label: "Avg find-to-find",
        value: secs(pace.avgIntervalMs),
        note: pace.avgIntervalMs === null ? "too few finds" : "per number",
      },
      {
        label: "First find",
        value: secs(pace.firstFindLatencyMs),
        note: "orientation time",
      },
      {
        label: "Rhythm",
        value:
          pace.trend === "insufficient-data"
            ? "—"
            : pace.trend === "accelerating"
            ? "Speeding up"
            : pace.trend === "decelerating"
            ? "Slowing"
            : "Even",
        note:
          pace.consistencyRatio === null
            ? "not measurable"
            : `variance ${pace.consistencyRatio.toFixed(2)}`,
      },
    ];

    let verdict: string;
    let detail: string;

    if (!done) {
      verdict = `Stopped at ${found} of 60.`;
      detail = isP1
        ? `The unguided run is the baseline everything else is measured against, and it did not produce one. ${
            found === 0
              ? "No numbers were registered at all, which usually means the phase was opened but not worked."
              : `${found} ${plural(found, "number was", "numbers were")} found before the shared clock expired.`
          }`
        : `The guided run is the half of the exercise that demonstrates what direction does. ${
            found === 0
              ? "With nothing registered, the demonstration did not take place."
              : `${found} of 60 were found before time ran out.`
          }`;
    } else {
      verdict = `${time} — all 60 found.`;
      const rhythm =
        pace.trend === "accelerating"
          ? "you got quicker as you went, which usually means you found a scanning method partway through and then trusted it"
          : pace.trend === "decelerating"
          ? "you slowed as you went, the signature of search fatigue rather than of a method breaking down"
          : "your pace held even end to end, which points to a method chosen early and kept";
      detail = isP1
        ? `With no cue, every number costs a search. You spent ${secs(
            pace.firstFindLatencyMs
          )} on the first one — orientation, not performance — and then averaged ${secs(
            pace.avgIntervalMs
          )} per find. Across the run, ${rhythm}.`
        : `With the next number pulsing, the search cost drops to near zero and what is left is pure execution: ${secs(
            pace.avgIntervalMs
          )} per find, against ${secs(p1Pace.avgIntervalMs)} unguided. Across the run, ${rhythm}.`;
    }

    return { phase: n as 1 | 2, verdict, detail, stats };
  });

  /* ---- what the transfer means ------------------------------------------ */

  const transferRead = bothDone
    ? {
        claim:
          guidance.profile === "guidance-accelerated"
            ? `Guidance is worth ${fmtTime(diffAbs)} per run to you.`
            : guidance.profile === "high-independence"
            ? `Guidance is worth almost nothing to you on this task.`
            : `Guidance cost you ${fmtTime(diffAbs)} on this task.`,
        detail:
          guidance.profile === "guidance-accelerated"
            ? `The board never changed. The only difference between ${p1Time} and ${p2Time} was being shown where to look next, and it bought you ${pct(
                speedPct ?? 0
              )} of your own time back. The managerial point is not that you respond well to help — most people do — but that the size of the effect is the size of the cost you impose when you withhold it from someone who is still searching.`
            : guidance.profile === "high-independence"
            ? `Finishing within ${fmtTime(
                diffAbs
              )} of your guided time means you had already built a search method that worked, and the cue had little left to add. That makes you cheap to manage. It also makes you a predictable source of under-direction: the help you did not need is easy to assume nobody needs.`
            : `Being slower with the cue than without it is unusual and worth sitting with. The common cause is that following someone else's sequence means abandoning your own, and switching costs more than it saves. The managerial read: direction given at the wrong grain can slow a competent person down, and this run is a small demonstration of it.`,
      }
    : {
        claim: "No transfer effect can be reported from this attempt.",
        detail: `The exercise measures one thing — the difference between doing a task unaided and doing it with step-by-step direction. ${
          !p1Done && !p2Done
            ? "Neither run completed"
            : !p1Done
            ? "The unguided run did not complete"
            : "The guided run did not complete"
        }, so there is no difference to report. This is stated rather than estimated: a modelled figure here would be a guess wearing a number's clothes.`,
      };

  /* ---- decisions -------------------------------------------------------- */

  const decisionRead = {
    claim:
      judgment.tendency === "coaching-leaning"
        ? `You reach for development first: ${judgment.nCoach} of 5 cases read as capability-building.`
        : judgment.tendency === "counseling-leaning"
        ? `You reach for correction first: ${judgment.nCounsel} of 5 cases read as issues to address.`
        : judgment.tendency === "integrative"
        ? `You resist single-lever answers: ${judgment.nBoth} of 5 cases were marked as needing both.`
        : `You split the five cases evenly rather than applying one default.`,
    detail:
      textShape === "none"
        ? `That lean is drawn from the choices alone. The five justification fields hold scenario text rather than reasoning, so there is no way to tell whether the pattern reflects a considered position or five quick calls.`
        : `Of the ${evaluableCases.length} ${plural(
            evaluableCases.length,
            "justification",
            "justifications"
          )} that could be read, the reasoning addressed ${addressedCriteria} of ${totalCriteria} case-specific considerations${
            partialCriteria > 0 ? `, and touched ${partialCriteria} more on one side only` : ""
          }. None of the five cases has a single correct answer — what is assessed on the pages that follow is whether the reasoning engages with what makes each situation that situation.`,
    flags: flaggedCases.map((f) => `Case ${f.caseId} — ${f.name}: ${f.choiceFlag}`),
  };

  /* ---- reflection ------------------------------------------------------- */

  const reflectionRead = {
    claim:
      evaluableReflections.length === 0
        ? "No reflection could be read from this attempt."
        : specificReflections.length === evaluableReflections.length
        ? `All ${evaluableReflections.length} sections are specific enough to act on.`
        : `${specificReflections.length} of ${evaluableReflections.length} sections are specific enough to act on.`,
    detail:
      evaluableReflections.length === 0
        ? "Each of the three sections asks for three distinct responses. Where the same text appears across the fields, or where a section is empty, there is nothing to evaluate — this is reported rather than scored around."
        : `Each response below is reproduced exactly as written, with what it points to and what a more usable version of it would name. Across the three sections, ${learningResponses.length} ${plural(
            learningResponses.length,
            "response was",
            "responses were"
          )} recorded, totalling ${learningWords} words.`,
  };

  /* ---- strengths and growth --------------------------------------------- */

  const strengths: ReportModel["strengths"] = [];
  const growth: ReportModel["growth"] = [];

  if (bothDone && guidance.profile === "guidance-accelerated") {
    strengths.push({
      title: "You convert direction into output without resistance",
      evidence: `${pct(speedPct ?? 0)} faster on an identical board the moment a cue was available — no visible cost to being guided.`,
    });
  }
  if (bothDone && guidance.profile === "high-independence") {
    strengths.push({
      title: "You build a working method without being given one",
      evidence: `Your unguided time (${p1Time}) landed within ${fmtTime(diffAbs)} of your guided time (${p2Time}).`,
    });
  }
  if (p1Done && p1Pace.trend === "accelerating") {
    strengths.push({
      title: "You improve mid-task rather than after it",
      evidence: `Your find-to-find interval in Phase 1 dropped measurably between the first and second half of the run.`,
    });
  }
  if (p1Pace.consistencyRatio !== null && p1Pace.consistencyRatio < 0.6) {
    strengths.push({
      title: "You hold a steady working rhythm under time pressure",
      evidence: `Phase 1 interval variance of ${p1Pace.consistencyRatio.toFixed(
        2
      )} — low scatter between consecutive finds, with a clock running.`,
    });
  }
  if (evaluableCases.length > 0 && totalCriteria > 0 && addressedCriteria / totalCriteria >= 0.6) {
    const best = [...evaluableCases].sort(
      (a, b) =>
        b.criteria.filter((c) => c.status === "addressed").length -
        a.criteria.filter((c) => c.status === "addressed").length
    )[0];
    strengths.push({
      title: "Your written reasoning engages with case specifics",
      evidence: `${addressedCriteria} of ${totalCriteria} considerations addressed across the readable justifications; Case ${best.caseId} (${best.name}) was the strongest.`,
    });
  }
  if (specificReflections.length > 0) {
    strengths.push({
      title: "Your reflection names behaviour, not intention",
      evidence: `${specificReflections.length} of ${evaluableReflections.length} sections name something concrete enough that someone else could notice whether it happened.`,
    });
  }

  if (!bothDone) {
    growth.push({
      title: "Finishing the exercise end to end",
      evidence: `${
        !p1Done && !p2Done ? "Both phases" : !p1Done ? "Phase 1" : "Phase 2"
      } expired against the shared 15-minute clock.`,
      cost: "Four of the five dimensions on this report are blank or provisional as a direct result.",
    });
  }
  if (textShape !== "full") {
    growth.push({
      title: "Writing reasoning rather than restating the situation",
      evidence: `${unevaluableCases.length} of 5 justifications repeat the scenario or duplicate another case's text.`,
      cost: "A decision without stated reasoning cannot be reviewed, taught, or defended later — by you or by anyone reading this.",
    });
  }
  if (textShape === "full" && totalCriteria > 0 && addressedCriteria / totalCriteria < 0.7) {
    const worst = [...evaluableCases].sort(
      (a, b) =>
        a.criteria.filter((c) => c.status === "addressed").length -
        b.criteria.filter((c) => c.status === "addressed").length
    )[0];
    growth.push({
      title: "Covering the considerations a case actually turns on",
      evidence: `${totalCriteria - addressedCriteria} of ${totalCriteria} considerations went unaddressed; Case ${worst.caseId} (${worst.name}) was the thinnest.`,
      cost: "The considerations most often skipped are the ones that decide whether a conversation changes anything.",
    });
  }
  if (evaluableReflections.length > specificReflections.length) {
    growth.push({
      title: "Turning intentions into named moments",
      evidence: `${evaluableReflections.length - specificReflections.length} of ${evaluableReflections.length} sections state a direction without naming when it applies.`,
      cost: "An intention with no trigger attached is indistinguishable, six weeks later, from not having had it.",
    });
  }
  if (bothDone && guidance.profile === "high-independence") {
    growth.push({
      title: "Noticing when others need what you did not",
      evidence: `Guidance changed your time by only ${fmtTime(diffAbs)} — you are an unreliable instrument for judging how much it helps someone else.`,
      cost: "Under-direction reads as trust to the manager giving it and as abandonment to the person receiving it.",
    });
  }

  /* ---- do / don't ------------------------------------------------------- */

  const dos: ReportModel["dos"] = [];
  const donts: ReportModel["donts"] = [];

  if (judgment.tendency === "coaching-leaning") {
    dos.push({
      lead: "Keep leading with capability.",
      rest: `${judgment.nCoach} of your 5 calls framed the situation as something to build rather than something to fix — the harder default to hold, and usually the right one.`,
    });
    donts.push({
      lead: "Don't coach a conduct problem.",
      rest: "Repeated lateness, disruption and defects getting through are accountability matters. Development language applied to them reads as permission.",
    });
  } else if (judgment.tendency === "counseling-leaning") {
    dos.push({
      lead: "Keep being willing to name the problem.",
      rest: `${judgment.nCounsel} of your 5 calls went to direct address. Most managers avoid this conversation; being able to open it is a real asset.`,
    });
    donts.push({
      lead: "Don't correct what is only unfamiliar.",
      rest: "A new hire finding their feet, or a proven performer who is nervous, has nothing to correct. Correction there teaches them to hide the uncertainty instead of raise it.",
    });
  } else {
    dos.push({
      lead: "Keep holding both levers at once.",
      rest: `You marked ${judgment.nBoth} ${plural(
        judgment.nBoth,
        "case",
        "cases"
      )} as needing support and correction together — most situations genuinely are both, and saying so is harder than picking a side.`,
    });
    donts.push({
      lead: "Don't let \"both\" become \"neither\".",
      rest: "Naming two needs and then sequencing neither of them is the most common way a balanced read turns into an unchanged situation. Decide which one opens the conversation.",
    });
  }

  dos.push({
    lead: "Separate the strength from its impact.",
    rest: "When someone's best quality is also what is hurting the team, both belong in the same conversation. Splitting them across two conversations loses one of them.",
  });
  dos.push({
    lead: "Attach a date to every development conversation.",
    rest: "A review point is what distinguishes a decision from a hope. It also makes the next conversation easy to open.",
  });

  if (bothDone && guidance.profile === "guidance-accelerated") {
    dos.push({
      lead: "Give the cue early with people who are still searching.",
      rest: `Guidance was worth ${fmtTime(diffAbs)} to you on a task you had already done once. Withheld, that is what it costs someone else.`,
    });
  } else if (bothDone) {
    dos.push({
      lead: "Ask what support looks like rather than inferring it.",
      rest: `Guidance changed your own time by ${fmtTime(
        diffAbs
      )}, so your instinct for how much others need it is calibrated to an unusual baseline.`,
    });
  } else {
    dos.push({
      lead: "Finish the exercise before drawing on it.",
      rest: "The comparison this module is built on needs two completed runs. Until then, treat the sections above as provisional.",
    });
  }

  donts.push({
    lead: "Don't let a justification restate the scenario.",
    rest: "\"She has high standards and pushes people hard\" is the case, not a reason. The reason is what you concluded from it.",
  });
  donts.push({
    lead: "Don't substitute reassurance for evidence.",
    rest: "Telling a competent, frightened person they will be fine rarely lands. Their own results, quoted back to them, do.",
  });

  /* ---- 30/60/90 --------------------------------------------------------- */

  const planFocus = !bothDone
    ? "completing the attempt"
    : textShape !== "full"
    ? "written reasoning"
    : weakest
    ? weakest.label.toLowerCase()
    : "applying the distinction";

  const plan: PlanStep[] = [
    {
      when: "Days 1–30",
      title: firstMove.action,
      body: firstMove.why,
      proof: `Done when: ${
        !bothDone
          ? "both phases show a completed time rather than an expiry."
          : textShape !== "full"
          ? "all five justifications read as reasoning you wrote, not scenario text."
          : "you have one written decision, from real work, naming three specifics before the call."
      }`,
    },
    {
      when: "Days 31–60",
      title: "Run one real conversation in each mode, deliberately.",
      body: `Pick one person who needs capability built and one situation that needs addressing, and handle them as different conversations on purpose — different openings, different questions, different endings. The point of ${planFocus} is not knowing the distinction; it is being able to feel which one you are in while you are in it.`,
      proof: "Done when: you can name, for each, which mode you chose and the sentence you opened with.",
    },
    {
      when: "Days 61–90",
      title: "Ask the other side whether it landed.",
      body: `Return to both people and ask one question: "Was that useful, and what would have made it more so?" Self-assessment on this module measures intention. The only read on effect comes from the person who received it.`,
      proof: "Done when: you have one piece of feedback that surprised you, written down.",
    },
  ];

  /* ---- discussion guide -------------------------------------------------- */

  const discussion: ReportModel["discussion"] = [];

  if (bothDone) {
    discussion.push({
      question: `Your two runs differed by ${fmtTime(diffAbs)}. What did the guided one feel like that the unguided one didn't?`,
      why: "The felt difference — relief, impatience, constraint — is usually a better predictor of managerial behaviour than the time itself.",
    });
  } else {
    discussion.push({
      question: "What got in the way of finishing the two runs?",
      why: "Time, attention, setup and interruption are all different answers, and only one of them is about the exercise.",
    });
  }

  discussion.push({
    question: `You called ${judgment.nCoach} cases coaching, ${judgment.nCounsel} counseling and ${judgment.nBoth} both. Which was the closest call, and what tipped it?`,
    why: "The marginal case is where a default actually shows. The obvious ones reveal nothing.",
  });

  if (flaggedCases.length > 0) {
    const f = flaggedCases[0];
    discussion.push({
      question: `In Case ${f.caseId} (${f.name}) you chose ${
        caseItems.find((c) => c.id === f.caseId)?.label ?? "that approach"
      }. What in the scenario pointed you there?`,
      why: "This case carries a lean the scenario does not obviously support — worth hearing the reasoning before accepting or challenging it.",
    });
  }

  if (unevaluableCases.length > 0) {
    discussion.push({
      question: `${unevaluableCases.length} of your five justifications could not be read as reasoning. Say out loud now what you would have written for one of them.`,
      why: "Spoken reasoning is usually available even when written reasoning was not captured — and this is the fastest way to recover it.",
    });
  }

  discussion.push({
    question: "Who on your team is currently searching without a cue, and what would the cue be?",
    why: "This is the whole module in one question. If the answer is specific, the exercise transferred.",
  });

  // A debrief needs enough to fill a session; these only run when the
  // attempt-specific questions above did not already produce five.
  const spareQuestions: ReportModel["discussion"] = [
    {
      question: `Of the five cases, which would you answer differently now that you have read them back?`,
      why: "Changing an answer after seeing the reasoning laid out is the clearest evidence that the distinction landed.",
    },
    {
      question:
        evaluableReflections.length > 0
          ? `You recorded ${learningResponses.length} reflection ${plural(
              learningResponses.length,
              "response",
              "responses"
            )}. Which single one would you be willing to be held to in six weeks?`
          : "If you had written one thing you would stop doing after this module, what would it have been?",
      why: "Commitment narrows under questioning. The one that survives being picked out is usually the only real one.",
    },
    {
      question: "When someone on your team asks you a question they could answer themselves, what do you currently do?",
      why: "The answer is the participant's actual default, independent of anything this exercise measured.",
    },
  ];
  for (const q of spareQuestions) {
    if (discussion.length >= 5) break;
    discussion.push(q);
  }

  /* ---- limits ------------------------------------------------------------ */

  const limits = [
    "This is one sitting of roughly fifteen minutes, scored against itself. There is no norm group, no population percentile and no comparison to anyone else's attempt — every number here is internal to your own data.",
    "The number-board task measures visual search under a clock. It is a vivid demonstration of what direction does to effort; it is not a measure of intelligence, management ability or potential, and nothing here should be read as one.",
    "Written responses are assessed by pattern-matching rules, not by a human reader and not by a language model. The rules can recognise that a consideration was addressed; they cannot judge whether addressing it was wise.",
    "The five cases have no answer key. CASES_DIRECTIONS in this module states plainly that counseling, coaching or both may each be defensible — what is evaluated is the completeness of the reasoning, never the letter chosen.",
    "Scores depending on free text are partly length-sensitive. A short, excellent answer can read lower here than a long, average one, which is a known limitation of rule-based scoring and the reason every score is shown next to its evidence.",
  ];

  if (!bothDone || textShape !== "full") {
    limits.push(
      `This particular attempt is additionally limited: ${missingSignals.join(
        ", "
      )} ${plural(missingSignals.length, "is", "are")} missing. Treat the sections above as a partial record rather than a profile.`
    );
  }

  return {
    headline: { claim, support },
    facts,
    confidence,
    findings,
    firstMove,
    phaseRead,
    transferRead,
    decisionRead,
    reflectionRead,
    strengths: strengths.slice(0, 4),
    growth: growth.slice(0, 4),
    dos: dos.slice(0, 4),
    donts: donts.slice(0, 4),
    plan,
    discussion: discussion.slice(0, 5),
    limits,
  };
}
