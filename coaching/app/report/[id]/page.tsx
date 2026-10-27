import type { CSSProperties } from "react";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { TOOL_SUITE } from "@/lib/report/toolSuite";
import { CoverWave } from "@/components/report/CoverWave";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { ReportToolbar } from "./ReportToolbar";
import { PaceChartSvg } from "@/components/coaching/PaceChartSvg";
import { BOARD_POSITIONS, CASES, LEARNING_SECTIONS, CaseChoice } from "@/lib/coaching/content";
import { CoachingScoreResult } from "@/lib/coaching/scoring";
import {
  computePaceMetrics,
  computeGuidanceResponse,
  computeJudgmentProfile,
  computeDimensionScores,
  computeArchetype,
  caseCommentary,
  JUDGMENT_TENDENCY_NARRATIVE,
  PhasePaceMetrics,
  GuidanceResponseResult,
  GuidanceProfile,
  JudgmentProfile,
  DimensionScore,
} from "@/lib/coaching/insights";
import { seedFromId, pickVariant, detectTheme } from "@/lib/coaching/narrativeEngine";
import { wordCount } from "@/lib/coaching/textQuality";
import { DisclaimerPage } from "@/components/report/closing/DisclaimerPage";
import { AboutInfopacePage } from "@/components/report/closing/AboutInfopacePage";
import { ThankYouPage } from "@/components/report/closing/ThankYouPage";
import styles from "./page.module.css";

interface PageProps {
  params: Promise<{ id: string }>;
}

interface CaseItem {
  id: number;
  name: string;
  text: string;
  choice: CaseChoice;
  label: string;
  justification: string;
}

interface LearningItem {
  key: "lp" | "kd" | "sd";
  step: string | null;
  prompt: string | null;
  title: string;
  responses: string[];
}

type FlowItem =
  | { type: "judgment-summary"; height: number }
  | { type: "judgment-case-card"; item: CaseItem; commentary: string; height: number }
  | { type: "learning-header"; height: number }
  | { type: "learning-section"; item: LearningItem; height: number };

// Helper to render an SVG number board for the report
// Stacking order: next on top, unfound (lower above higher), found at bottom
function ReportBoardSvg({
  title = "The board (same in both phases)",
  foundCount,
  pathColor = "#0D2B52",
  width = 686,
  height = 386,
  label,
  labelColor,
  marginBottom = "10px",
}: {
  title?: string;
  foundCount: number;
  pathColor?: string;
  width?: number;
  height?: number;
  label?: string;
  labelColor?: string;
  marginBottom?: string;
}) {
  // Stacking order: next on top (1000), unfound lower numbers above higher ones (500 + (60 - num)), found at bottom (100 + (60 - num))
  const getReportNumberZIndex = (num: number, found: number): number => {
    const nextNum = found < 60 ? found + 1 : -1;
    if (num === nextNum) return 1000;
    if (num > found) return 500 + (60 - num);
    return 100 + (60 - num);
  };

  // Build dashed path connecting found numbers 1..foundCount
  let pathD = "";
  for (let num = 1; num <= foundCount; num++) {
    const pos = BOARD_POSITIONS[num - 1];
    if (!pos) continue;
    const px = (pos[0] / 100) * width;
    const py = (pos[1] / 100) * height;
    if (num === 1) {
      pathD += `M ${px.toFixed(1)} ${py.toFixed(1)}`;
    } else {
      pathD += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
    }
  }

  // Sort numbers 1..60 by z-index ascending so higher z-index is rendered later (on top in SVG)
  const numbers = Array.from({ length: 60 }, (_, i) => i + 1).sort(
    (a, b) => getReportNumberZIndex(a, foundCount) - getReportNumberZIndex(b, foundCount)
  );

  return (
    <div style={{ width: "100%", marginBottom }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: "5px",
        }}
      >
        <div
          style={{
            fontSize: "12px",
            fontWeight: 700,
            color: "#0f172a",
          }}
        >
          {title}
        </div>
        {label && (
          <div
            className="mono"
            style={{
              fontSize: "10.5px",
              fontWeight: 600,
              color: labelColor || "#64748b",
            }}
          >
            {label}
          </div>
        )}
      </div>

      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{
          display: "block",
          width: "100%",
          height: "auto",
          maxHeight: `${height}px`,
          background: "#fafafa",
          border: "1.5px solid #cbd5e1",
          borderRadius: "10px",
          overflow: "hidden",
        }}
      >
        {/* Dashed path connecting found numbers */}
        {foundCount >= 2 && (
          <path
            d={pathD}
            fill="none"
            stroke={pathColor}
            strokeWidth="2"
            strokeDasharray="6,4"
          />
        )}

        {/* 60 numbers rendered in stacking order */}
        {numbers.map((num) => {
          const pos = BOARD_POSITIONS[num - 1];
          if (!pos) return null;
          const cx = (pos[0] / 100) * width;
          const cy = (pos[1] / 100) * height;
          const isFound = num <= foundCount;
          const isNext = num === foundCount + 1 && foundCount < 60;

          return (
            <g key={num} transform={`translate(${cx}, ${cy})`}>
              <circle
                r="11"
                fill={isFound ? "#0D2B52" : "#ffffff"}
                stroke={isFound ? "#0D2B52" : isNext ? pathColor : "rgba(0,0,0,0.2)"}
                strokeWidth={isNext ? "2" : "1"}
              />
              <text
                y="3.5"
                textAnchor="middle"
                fill={isFound ? "#ffffff" : "#1e293b"}
                fontSize={num < 10 ? "10px" : "9.5px"}
                fontFamily="Inter, -apple-system, sans-serif"
                fontWeight="600"
              >
                {num}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ============================================================
// Interpretive copy helpers — every sentence below is derived from this
// attempt's own captured numbers (phase times, pace data, choices, word
// counts). No population benchmarks or external norms are referenced.
// ============================================================

// Phase 1 / Phase 2 deep-dive narrative — shared builder, bucketed by trend,
// with 3 genuinely different paragraph variants per bucket so the same
// person always sees the same phrasing (deterministic on seed) but people in
// the same bucket don't all read the same sentence. Each variant weaves the
// trend together with firstFindLatencyMs ("orientation time").
function consistencyLabel(pace: PhasePaceMetrics): string {
  if (pace.consistencyRatio === null) return "not enough pace data to call its consistency either way";
  if (pace.consistencyRatio < 0.4) return "a fairly steady pace";
  if (pace.consistencyRatio < 0.8) return "a moderately uneven pace";
  return "a quite uneven pace";
}

const TREND_VARIANTS: Record<
  "accelerating" | "decelerating" | "steady",
  (phaseLabel: string, latencySecs: string) => string[]
> = {
  accelerating: (phaseLabel, latencySecs) => [
    `You took about ${latencySecs}s to find the first number, then your pace picked up from there — the back half of this ${phaseLabel} run was noticeably faster than the front half. That shape usually means you spent the opening stretch building a search strategy rather than starting with one ready-made.`,
    `Your ${phaseLabel} run got faster as it went, after an opening orientation of roughly ${latencySecs}s. Rather than reading this as "slow start", it's closer to: you tested an approach early, then committed once it was working.`,
    `The clearest pattern in your ${phaseLabel} data is a late surge — you were meaningfully quicker per number in the second half than the first, after ${latencySecs}s getting oriented. That's consistent with someone who improves through doing, not through up-front planning.`,
  ],
  decelerating: (phaseLabel, latencySecs) => [
    `You took about ${latencySecs}s to get oriented, then your pace eased off from there — the back half of this ${phaseLabel} run ran slower than the front half. That shape is common when either fatigue sets in or the remaining numbers were simply harder to spot.`,
    `After an opening orientation of roughly ${latencySecs}s, your ${phaseLabel} pace cooled in the second half. That's not unusual on a visual search task like this — it can mean the easy-to-spot numbers went early and what was left took more scanning.`,
    `The clearest pattern in your ${phaseLabel} data is a slowdown — you were quicker per number in the first half than the second, after ${latencySecs}s getting oriented. Worth reading as fatigue or a tougher remaining search rather than a dip in effort.`,
  ],
  steady: (phaseLabel, latencySecs) => [
    `You took about ${latencySecs}s to find the first number, and from there your ${phaseLabel} pace barely moved — no big surge, no real slowdown, just a steady, repeatable rhythm end to end. That's actually the less common shape; most attempts speed up or fade somewhere in the middle.`,
    `After ${latencySecs}s getting oriented, your ${phaseLabel} pace held level for the rest of the run. Where many attempts show a clear speeding-up or slowing-down pattern, yours didn't — a sign of a consistent working method rather than one that depends on warming up or running out of steam.`,
    `Your ${phaseLabel} run is notable mainly for what it doesn't show: no acceleration, no fatigue-driven slowdown — just an even pace from about ${latencySecs}s in to the end. That kind of flatness is harder to produce than it sounds.`,
  ],
};

function buildPhaseNarrative(phaseLabel: string, pace: PhasePaceMetrics, seed: number, salt: number): string {
  if (pace.trend === "insufficient-data") {
    return `Not enough pace data was recorded in ${phaseLabel} to characterize a trend.`;
  }
  const latencySecs = pace.firstFindLatencyMs !== null ? (pace.firstFindLatencyMs / 1000).toFixed(1) : "an unrecorded time";
  const variants = TREND_VARIANTS[pace.trend](phaseLabel, latencySecs);
  return pickVariant(variants, seed, salt);
}

// Rule 4 cross-reference for the Phase 2 page: explicitly names Phase 1's own
// trend/consistency and contrasts this attempt against it.
function phaseContrastClause(p1Pace: PhasePaceMetrics, p2Pace: PhasePaceMetrics): string {
  const p1Label = consistencyLabel(p1Pace);
  const sameShape = p2Pace.trend === p1Pace.trend;
  const shapeClause = sameShape ? "a similar shape" : "a different shape";
  const meaning = sameShape
    ? "which suggests this pacing pattern is more about how you work than about whether guidance was present"
    : "which suggests the guidance in Phase 2 changed not just your speed but the shape of how you got there";
  return `Compared with Phase 1 (${p1Pace.trend}, ${p1Label}), this attempt was ${shapeClause} — ${meaning}.`;
}

const SLII_MAP: Record<GuidanceProfile, string> = {
  "guidance-accelerated":
    "In Situational Leadership II terms, this attempt aligns more with a directing-to-coaching style being genuinely useful to you right now than with pure delegation.",
  "high-independence":
    "In Situational Leadership II terms, this attempt aligns more with a supporting-to-delegating style than with close direction.",
  "independent-preferring":
    "In Situational Leadership II terms, this attempt may align with a delegating style being a better fit than directive guidance, at least for tasks like this one.",
  incomplete:
    "Because one or both phases weren't completed, this attempt doesn't give enough signal to map onto a Situational Leadership II style with any confidence.",
};

// Executive Summary verdict (salt=1): 3 structurally different ways to weave
// the guidance-response numbers and the judgment-pattern numbers into one
// paragraph — different opening, different connective tissue, not the same
// skeleton with numbers swapped in.
function guidanceClauseForVerdict(scoreData: CoachingScoreResult, guidance: GuidanceResponseResult, band: number): string {
  if (guidance.profile === "incomplete") {
    return "one or both timed phases weren't completed, so a clear guidance-response pattern can't be established";
  }
  const diff = Math.abs(scoreData.diffSecs);
  const pct = Math.abs(guidance.speedImprovementPct ?? 0);
  if (guidance.profile === "guidance-accelerated") {
    return `Phase 2 came in ${diff} second${diff === 1 ? "" : "s"} faster than Phase 1 (a ${pct}% gap, outside this exercise's own ${band}-second threshold)`;
  }
  if (guidance.profile === "independent-preferring") {
    return `Phase 1 was actually ${diff} second${diff === 1 ? "" : "s"} faster than Phase 2 (a ${pct}% gap, outside this exercise's own ${band}-second threshold) — an unusual reversal`;
  }
  return `Phase 1 and Phase 2 finished within ${band} seconds of each other (a ${pct}% gap) — inside this exercise's own threshold for a meaningful difference`;
}

function judgmentClauseForVerdict(judgment: JudgmentProfile): string {
  if (judgment.tendency === "coaching-leaning") {
    return `you chose Coaching ${judgment.nCoach} of 5 times across the case studies, a clear lean toward developmental responses`;
  }
  if (judgment.tendency === "counseling-leaning") {
    return `you chose Counseling ${judgment.nCounsel} of 5 times across the case studies, a clear lean toward direct, corrective responses`;
  }
  if (judgment.tendency === "integrative") {
    return `you chose Both ${judgment.nBoth} times across the case studies, showing comfort holding developmental and corrective responses together`;
  }
  return `your case-study choices split fairly evenly — Coaching ${judgment.nCoach}, Counseling ${judgment.nCounsel}, Both ${judgment.nBoth} — without one default standing out`;
}

function buildVerdict(
  scoreData: CoachingScoreResult,
  guidance: GuidanceResponseResult,
  judgment: JudgmentProfile,
  band: number,
  seed: number
): string {
  const g = guidanceClauseForVerdict(scoreData, guidance, band);
  const j = judgmentClauseForVerdict(judgment);
  const variants = [
    `${g.charAt(0).toUpperCase()}${g.slice(1)}. On the people-judgment side, ${j}. Read together, this attempt says as much about how you move through a task as it does about how you read a room.`,
    `Start with the case studies: ${j}. Now put that next to the number exercise, where ${g}. The two halves of this attempt are telling a consistent story about where you lean by default.`,
    `Two signals from this attempt stand out side by side: a number-exercise result where ${g}, and a case-study pattern where ${j}. Neither one alone would tell you much — together, they sketch a working style.`,
  ];
  return pickVariant(variants, seed, 1);
}

// Your Guidance Response Profile (salt=4): bucketed by profile, split further
// by magnitude for guidance-accelerated. 3 real paragraph variants per
// bucket, each weaving speedImprovementPct together with a consistency
// clause (pace steadiness) rather than one metric per sentence.
function consistencyClauseFor(guidance: GuidanceResponseResult): string {
  if (guidance.consistencyDeltaPct === null) {
    return "There wasn't enough pace data to say whether your rhythm also got steadier, but the speed difference alone is the headline here.";
  }
  if (guidance.consistencyDeltaPct > 15) {
    return "Your rhythm changed just as much as your speed: the stop-start pattern from Phase 1 gave way to something close to a steady clip once the next number was shown to you.";
  }
  return "Interestingly, your rhythm stayed about as variable in Phase 2 as it was in Phase 1 — the guidance bought you speed, not necessarily a steadier process.";
}

type GuidanceBucket = "accel-large" | "accel-moderate" | "high-independence" | "independent-preferring" | "incomplete";

function guidanceBucketOf(guidance: GuidanceResponseResult): GuidanceBucket {
  if (guidance.profile === "incomplete") return "incomplete";
  if (guidance.profile === "high-independence") return "high-independence";
  if (guidance.profile === "independent-preferring") return "independent-preferring";
  const pct = guidance.speedImprovementPct ?? 0;
  return pct >= 40 ? "accel-large" : "accel-moderate";
}

const GUIDANCE_VARIANTS: Record<Exclude<GuidanceBucket, "incomplete">, (pct: number, cc: string) => string[]> = {
  "accel-large": (pct, cc) => [
    `You weren't a little faster with guidance — ${pct}% faster, well past the margin this exercise treats as meaningful. ${cc} On a task like this, that combination points toward a working style that converts clear direction into real speed, not a weakness, just a signal about where you do your best work.`,
    `The gap between your two attempts wasn't subtle: guidance cut your time by ${pct}%. ${cc} In Situational Leadership II terms, this profile tends to respond best to a Coaching-style approach — direction paired with explanation, rather than being left to find your own way.`,
    `${pct}% is a large enough gap that it's worth taking seriously rather than writing off as a lucky run. ${cc} What this usually means in practice: strong execution capability that's partly gated behind knowing the next step, rather than having to discover it yourself.`,
  ],
  "accel-moderate": (pct, cc) => [
    `Guidance made a real difference, not a dramatic one — you were ${pct}% faster in Phase 2, just over the margin this exercise treats as meaningful. ${cc} That's consistent with someone who benefits from direction without being fully dependent on it.`,
    `Phase 2 came in ${pct}% quicker than Phase 1 — a noticeable gap, if not a huge one. ${cc} In Situational Leadership II terms, this sits closer to a Coaching style being useful than a Directing one being essential.`,
    `A ${pct}% speed gain from guidance is real, even if it's not the biggest swing this report can show. ${cc} It suggests clear direction helps you move faster without being the only thing standing between you and a good pace.`,
  ],
  "high-independence": (pct, cc) => [
    `Phase 1 and Phase 2 landed within the exercise's own band for "no meaningful difference" — a gap of only ${pct}%. That's notable on its own: the guidance in Phase 2 didn't unlock much extra speed, because you were already operating near your own ceiling without it. ${cc}`,
    `The headline here isn't a big number — it's the absence of one. A ${pct}% difference sits inside the range this exercise treats as noise, which means the guided cue added little you weren't already doing for yourself. ${cc}`,
    `You moved almost as fast without help as with it (${pct}% difference, within this exercise's own "no real difference" band). In Situational Leadership II terms, that aligns more with a Delegating or Supporting profile for this kind of task than a Directing one. ${cc}`,
  ],
  "independent-preferring": (pct) => [
    `Unusually, Phase 1 came in faster than Phase 2 by ${pct}% — outside the exercise's own band for a real difference. Worth treating as a prompt for reflection rather than a fixed trait: it can mean the visual guidance competed with an already-working personal strategy on the second run, or that fatigue or distraction crept in by then.`,
    `Here's the pattern reversed from what guidance is supposed to do: you were ${pct}% faster working it out yourself. That doesn't mean guidance hurts you in general — it's one data point — but it's worth asking yourself, next time someone offers direction mid-task, whether it actually matched how you were already solving the problem.`,
    `A ${pct}% edge for the unguided attempt is large enough to be a real signal, not noise. One explanation worth considering honestly: the external cue arrived after you'd already built your own rhythm in Phase 1, and switching tracks cost you more than it saved.`,
  ],
};

function buildGuidanceNarrative(guidance: GuidanceResponseResult, seed: number): string {
  const bucket = guidanceBucketOf(guidance);
  if (bucket === "incomplete") {
    return "One or both timed phases weren't completed, so a guidance-response pattern can't be computed from this attempt.";
  }
  const pct = Math.abs(guidance.speedImprovementPct ?? 0);
  const cc = consistencyClauseFor(guidance);
  const variants = GUIDANCE_VARIANTS[bucket](pct, cc);
  return pickVariant(variants, seed, 4);
}

// Do's and Don'ts (salt=8 Do / salt=18 Don't): branches on the PAIR of
// strongest + weakest dimension, not either alone. Each of the 5 possible
// "this dimension is the strength" banks and 5 "this dimension is the
// weakness" banks explicitly names BOTH dimensions' labels and scores, so
// the sentence is pair-aware without needing all 20 ordered pairs spelled
// out verbatim — and still varies across two people who land on the exact
// same pair, since the variant pick is salted by their own seed.
interface PairCtx {
  strongLabel: string;
  strongScore: number;
  weakLabel: string;
  weakScore: number;
}

const DO_VARIANTS: Record<DimensionScore["key"], (ctx: PairCtx) => string[]> = {
  "independent-execution": (ctx) => [
    `Your strength here is ${ctx.strongLabel} (${ctx.strongScore}/100) — trust your own first pass on unfamiliar tasks rather than waiting for direction, especially since ${ctx.weakLabel} is currently your growth edge at ${ctx.weakScore}/100 and won't be solved by more guidance alone.`,
    `At ${ctx.strongScore}/100, ${ctx.strongLabel} means you don't need much runway to get moving solo — lean on that, and treat the ${ctx.weakScore}/100 in ${ctx.weakLabel} as a separate thing to work on, not a reason to doubt your independent instincts.`,
    `Keep starting tasks the way you ran Phase 1: on your own terms. ${ctx.strongLabel} at ${ctx.strongScore}/100 is strong enough to trust, even while ${ctx.weakLabel} (${ctx.weakScore}/100) gets separate attention.`,
  ],
  "guidance-responsiveness": (ctx) => [
    `Your strength is ${ctx.strongLabel} (${ctx.strongScore}/100) — ask for a quick check-in or direction on unfamiliar tasks, since this attempt shows you convert guidance into real speed; just don't expect that same lift to show up in your ${ctx.weakLabel} work (${ctx.weakScore}/100).`,
    `At ${ctx.strongScore}/100, ${ctx.strongLabel} is your edge — use it by asking for direction early rather than late. That's a different muscle than ${ctx.weakLabel}, which sits at ${ctx.weakScore}/100 and needs its own attention.`,
    `Keep seeking guidance proactively — at ${ctx.strongScore}/100 in ${ctx.strongLabel}, you clearly put it to use. Pair that habit with a separate plan for ${ctx.weakLabel} (${ctx.weakScore}/100), since the two don't move together.`,
  ],
  "pace-consistency": (ctx) => [
    `Your strength is ${ctx.strongLabel} (${ctx.strongScore}/100) — a steady rhythm is a real asset on longer tasks; use it to set a reliable pace for others, even while ${ctx.weakLabel} (${ctx.weakScore}/100) is still developing.`,
    `At ${ctx.strongScore}/100, ${ctx.strongLabel} means you rarely swing between bursts and stalls — that's worth naming out loud in team settings, separately from the work still needed on ${ctx.weakLabel} (${ctx.weakScore}/100).`,
    `Keep the even, repeatable rhythm that earned you ${ctx.strongScore}/100 in ${ctx.strongLabel} — it's a dependable asset, distinct from the ${ctx.weakScore}/100 in ${ctx.weakLabel} that's worth separate attention.`,
  ],
  "diagnostic-clarity": (ctx) => [
    `Your strength is ${ctx.strongLabel} (${ctx.strongScore}/100) — keep writing out specific evidence behind people-decisions; it's a skill that transfers well beyond this exercise, unlike ${ctx.weakLabel} (${ctx.weakScore}/100), which needs its own practice.`,
    `At ${ctx.strongScore}/100, ${ctx.strongLabel} is where you're clearest — keep naming the specific behavior behind a call, not just the label, while treating ${ctx.weakLabel} (${ctx.weakScore}/100) as a separate area to build.`,
    `Your justifications already show real reasoning (${ctx.strongLabel}, ${ctx.strongScore}/100) — keep that habit visible to others, even as ${ctx.weakLabel} (${ctx.weakScore}/100) gets worked on separately.`,
  ],
  "reflective-capacity": (ctx) => [
    `Your strength is ${ctx.strongLabel} (${ctx.strongScore}/100) — keep writing genuine, detailed reflections; that habit is doing real work, separate from ${ctx.weakLabel} (${ctx.weakScore}/100), which needs its own plan.`,
    `At ${ctx.strongScore}/100, ${ctx.strongLabel} shows you reflect past the obvious first answer — protect that habit, and treat ${ctx.weakLabel} (${ctx.weakScore}/100) as a distinct area to build rather than something reflection alone will fix.`,
    `Your learning responses already go beyond generic statements (${ctx.strongLabel}, ${ctx.strongScore}/100) — keep that up, independent of the separate work ${ctx.weakLabel} (${ctx.weakScore}/100) still needs.`,
  ],
};

const DONT_VARIANTS: Record<DimensionScore["key"], (ctx: PairCtx) => string[]> = {
  "independent-execution": (ctx) => [
    `Don't assume a ${ctx.weakScore}/100 in ${ctx.weakLabel} means low capability overall — your ${ctx.strongScore}/100 in ${ctx.strongLabel} shows the capability is there; this is about the unguided opening stretch specifically.`,
    `Don't let the ${ctx.weakScore}/100 in ${ctx.weakLabel} go unaddressed just because ${ctx.strongLabel} is strong (${ctx.strongScore}/100) — the two measure different moments of the same task.`,
    `Don't skip a short orientation step on solo tasks just because it feels slow in the moment — at ${ctx.weakScore}/100, ${ctx.weakLabel} is where this attempt lost the most ground, even with ${ctx.strongLabel} at ${ctx.strongScore}/100.`,
  ],
  "guidance-responsiveness": (ctx) => [
    `Don't assume guidance alone will lift your pace next time — at ${ctx.weakScore}/100, ${ctx.weakLabel} suggests direction didn't translate into much extra speed here, even with ${ctx.strongLabel} at ${ctx.strongScore}/100.`,
    `Don't take ${ctx.strongScore}/100 in ${ctx.strongLabel} as a sign that guidance will automatically help everywhere — ${ctx.weakLabel} at ${ctx.weakScore}/100 says otherwise for this kind of task.`,
    `Don't default to your own approach regardless of the direction given — ${ctx.weakLabel} at ${ctx.weakScore}/100 is the clearest sign that guidance isn't fully landing yet, ${ctx.strongLabel} notwithstanding (${ctx.strongScore}/100).`,
  ],
  "pace-consistency": (ctx) => [
    `Don't ignore an uneven pace as just "how you work" — at ${ctx.weakScore}/100, ${ctx.weakLabel} is a real signal worth naming, even while ${ctx.strongLabel} sits at a strong ${ctx.strongScore}/100.`,
    `Don't let ${ctx.strongLabel}'s strong ${ctx.strongScore}/100 distract from the ${ctx.weakScore}/100 in ${ctx.weakLabel} — a steady process and a strong skill aren't the same thing.`,
    `Don't push through sharp pace swings without noticing them — ${ctx.weakLabel} at ${ctx.weakScore}/100 shows they're happening, regardless of the ${ctx.strongScore}/100 in ${ctx.strongLabel}.`,
  ],
  "diagnostic-clarity": (ctx) => [
    `Don't settle for a one-line justification when a case has real nuance — at ${ctx.weakScore}/100, ${ctx.weakLabel} is your growth edge, even with ${ctx.strongLabel} at ${ctx.strongScore}/100.`,
    `Don't let a strong ${ctx.strongScore}/100 in ${ctx.strongLabel} stand in for clear reasoning elsewhere — ${ctx.weakLabel} at ${ctx.weakScore}/100 needs its own attention.`,
    `Don't assume your reasoning is obvious to a reader just because it's obvious to you — ${ctx.weakLabel} at ${ctx.weakScore}/100 suggests otherwise, separate from your ${ctx.strongScore}/100 in ${ctx.strongLabel}.`,
  ],
  "reflective-capacity": (ctx) => [
    `Don't treat the reflection step as a formality — at ${ctx.weakScore}/100, ${ctx.weakLabel} is where this attempt has the most room to grow, even alongside a ${ctx.strongScore}/100 in ${ctx.strongLabel}.`,
    `Don't stop at the first answer that comes to mind — ${ctx.weakLabel} at ${ctx.weakScore}/100 suggests there's more available, regardless of the strong ${ctx.strongScore}/100 in ${ctx.strongLabel}.`,
    `Don't let a strong ${ctx.strongScore}/100 in ${ctx.strongLabel} substitute for depth in reflection — ${ctx.weakLabel} at ${ctx.weakScore}/100 is a separate thing worth its own effort.`,
  ],
};

function buildDosAndDonts(
  guidance: GuidanceResponseResult,
  judgment: JudgmentProfile,
  strongestDim: (DimensionScore & { score: number }) | null,
  weakestDim: (DimensionScore & { score: number }) | null,
  seed: number
): { dos: string[]; donts: string[] } {
  const dos: string[] = [];
  const donts: string[] = [];

  // Primary, pair-aware bullet — driven by the actual top-two dimensions.
  if (strongestDim && weakestDim && strongestDim.key !== weakestDim.key) {
    const pairCtx: PairCtx = {
      strongLabel: strongestDim.label,
      strongScore: strongestDim.score,
      weakLabel: weakestDim.label,
      weakScore: weakestDim.score,
    };
    dos.push(pickVariant(DO_VARIANTS[strongestDim.key](pairCtx), seed, 8));
    donts.push(pickVariant(DONT_VARIANTS[weakestDim.key](pairCtx), seed, 18));
  }

  if (guidance.profile === "guidance-accelerated") {
    dos.push(
      "Ask for a quick check-in or direction early on unfamiliar tasks — this attempt shows you convert guidance into real speed."
    );
    donts.push(
      "Don't assume you should always work it out alone first — on this kind of task, that cost you time compared to being guided."
    );
  } else if (guidance.profile === "high-independence") {
    dos.push(
      "Trust your own first pass on unfamiliar tasks — your independent pace here was close to your guided pace."
    );
    donts.push(
      "Don't wait for detailed direction before starting — on this kind of task it added little, based on this attempt."
    );
  } else if (guidance.profile === "independent-preferring") {
    dos.push(
      "Notice when guidance is slowing you down rather than helping, and say so rather than silently complying."
    );
    donts.push("Don't treat this single result as proof you never need guidance — one attempt isn't a fixed trait.");
  } else {
    dos.push(
      "Complete both phases of an exercise like this fully next time, so a guidance-response pattern can actually be read."
    );
    donts.push("Don't draw conclusions about your independence or guidance-responsiveness from an incomplete attempt.");
  }

  if (judgment.tendency === "coaching-leaning") {
    dos.push(
      "Keep defaulting to development and capability-building when a situation is ambiguous — it's a real pattern in your case choices."
    );
    donts.push("Don't default to coaching when the situation is actually about conduct or performance that needs direct correction.");
  } else if (judgment.tendency === "counseling-leaning") {
    dos.push("Keep naming performance and conduct issues directly rather than avoiding them.");
    donts.push("Don't default to correction when someone is actually asking for development or confidence-building support.");
  } else if (judgment.tendency === "integrative") {
    dos.push(
      "Keep holding both the developmental and corrective angle when a situation is genuinely mixed — your case choices show comfort with that complexity."
    );
    donts.push("Don't let 'it's both' become a way to avoid picking a clear first move when one is actually needed.");
  } else {
    dos.push("Keep deciding case-by-case rather than applying one default response to every people situation.");
    donts.push("Don't let a lack of a strong pattern become indecision — each case still deserves a clear read.");
  }

  return { dos, donts };
}

interface DevelopmentAction {
  action: string;
  why: string;
  how: string;
  obstacle: string;
}

const ACTION_PLANS: Record<DimensionScore["key"], DevelopmentAction[]> = {
  "independent-execution": [
    {
      action:
        "Before starting an unfamiliar task, give yourself a fixed short window (e.g. 60–90 seconds) to orient before committing to an approach.",
      why: "A clear orientation window turns 'figuring out where to start' into a bounded step instead of something that silently eats into your total time.",
      how: "You'll notice you spend less time circling back to re-scan or re-read before actually making progress.",
      obstacle:
        "The instinct to just start moving can make a deliberate pause feel like it's slowing you down, even though it usually speeds up the whole task.",
    },
    {
      action: "When working solo, narrate your plan to yourself (or write it down) in one sentence before you begin.",
      why: "Externalizing a plan — even briefly — catches an unclear approach before you've sunk time into it.",
      how: "You'll be able to point to a one-line plan at the start of a task, not just a result at the end.",
      obstacle: "It can feel like an unnecessary extra step when the task seems simple at first glance.",
    },
    {
      action: "After finishing a solo task, spend one minute noting what slowed you down before moving to the next thing.",
      why: "Without this, the same friction point tends to repeat quietly across future solo tasks.",
      how: "Your notes will start naming the same one or two friction points, which is the first sign you've found the real lever.",
      obstacle: "It's easy to skip this step once a task is 'done' and move straight to the next thing.",
    },
  ],
  "guidance-responsiveness": [
    {
      action: "When someone gives you direction, explicitly restate it back in your own words before acting on it.",
      why: "This attempt suggests guidance isn't fully converting into pace — restating it is a simple way to make sure it's actually landing.",
      how: "You'll catch yourself asking fewer follow-up or clarifying questions partway through the task.",
      obstacle: "Restating guidance can feel redundant, especially when you think you already understood it.",
    },
    {
      action: "Ask one clarifying question before starting, even when the direction given seems complete.",
      why: "A single well-placed question often surfaces the gap between what was said and what you actually needed to know.",
      how: "You'll notice fewer mid-task course corrections once you start the work.",
      obstacle: "Asking a question can feel like it signals you didn't understand, when it usually does the opposite.",
    },
    {
      action: "After a guided task, compare how you actually worked against what the guidance suggested.",
      why: "This turns a one-off guided experience into a repeatable habit of actually using direction, rather than defaulting to your own approach regardless.",
      how: "Over a few tasks, your actual approach and the guidance given will start to visibly converge.",
      obstacle: "It takes a deliberate pause after the task is already 'done' to look back and compare.",
    },
  ],
  "pace-consistency": [
    {
      action: "Break a longer task into small, similarly-sized chunks and check your pace after each one.",
      why: "Checking in regularly surfaces an uneven pace while there's still time to adjust, instead of only noticing it at the end.",
      how: "Your per-chunk times will start to look more similar to each other over a session.",
      obstacle: "It's tempting to push through in one long stretch instead of pausing to check.",
    },
    {
      action: "When you notice yourself speeding up or slowing down sharply, name out loud (or in a note) what just changed.",
      why: "Most pace swings have an identifiable trigger — noticing it is the first step to managing it.",
      how: "You'll be able to name the one or two triggers that most often shift your pace.",
      obstacle: "Sharp pace changes often happen without much conscious awareness in the moment.",
    },
    {
      action: "Set a steady target pace before starting a task, rather than just aiming to finish.",
      why: "A pace target gives you something concrete to hold yourself to, rather than only noticing speed after the fact.",
      how: "Your actual pace will start tracking closer to your stated target across attempts.",
      obstacle: "Without a clock or counter in front of you, it's easy to lose track of pace mid-task.",
    },
  ],
  "diagnostic-clarity": [
    {
      action: "For your next few people-related decisions, write down the specific evidence behind your call before acting on it.",
      why: "This attempt's justifications were on the shorter side — writing out the evidence forces the reasoning to actually surface.",
      how: "Your written justifications will start running two or three sentences rather than one short line.",
      obstacle: "When a decision feels obvious in the moment, writing out the 'why' can feel like unnecessary extra work.",
    },
    {
      action:
        "Before labeling a situation as needing coaching, counseling, or both, name the specific behavior or signal driving that call.",
      why: "A specific behavior is far more useful to a manager or coach than a general label.",
      how: "You'll notice your justifications naming a concrete action or comment rather than a general impression.",
      obstacle: "General impressions form faster than specific evidence, so it takes extra effort to dig for the latter.",
    },
    {
      action: "Ask a colleague to read one of your justifications and tell you what's unclear.",
      why: "A second reader quickly reveals which parts of your reasoning you've only explained to yourself.",
      how: "Their follow-up questions will get shorter and less frequent over a few rounds.",
      obstacle: "Sharing half-formed reasoning with someone else can feel exposing at first.",
    },
  ],
  "reflective-capacity": [
    {
      action: "After any learning experience, write three responses instead of stopping at one.",
      why: "This attempt's reflections were relatively brief — a forced third response usually surfaces the least obvious, most useful insight.",
      how: "Your third response will start containing something you hadn't thought of when you wrote the first one.",
      obstacle: "The first response that comes to mind often feels like 'enough,' making the second and third feel optional.",
    },
    {
      action: "Replace general statements like 'be a better coach' with one specific, observable behavior to start or stop.",
      why: "Specific behaviors are what actually change; general intentions tend to quietly fade.",
      how: "You'll be able to name the exact moment you did (or didn't do) the behavior, not just a general sense of progress.",
      obstacle: "Specific behaviors take more thought to identify than general aspirations.",
    },
    {
      action: "Revisit your learning responses from this exercise again in two weeks and add to them.",
      why: "A second look, once the exercise itself isn't fresh, often adds a layer of reflection the first pass misses.",
      how: "Your updated response will reference something concrete that's happened since, not just the exercise itself.",
      obstacle: "Once an exercise is submitted, it's easy to consider the reflection 'finished' and never revisit it.",
    },
  ],
};

const FALLBACK_ACTIONS: DevelopmentAction[] = [
  {
    action: "Retake both timed phases to completion in a single sitting.",
    why: "A guidance-response pattern can only be read when both the independent and guided phases are finished.",
    how: "You'll see a Phase 1 and Phase 2 time side by side instead of a 'Time out' marker.",
    obstacle: "Finding 15 uninterrupted minutes can be the main barrier to a complete attempt.",
  },
  {
    action: "Answer all five case studies with a choice and a short justification.",
    why: "Partial case-study data limits how clearly your judgment pattern across Coaching, Counseling and Both can be read.",
    how: "You'll be able to point to a clear Coach / Counsel / Both split across all five cases.",
    obstacle: "Later cases can get rushed once earlier ones have taken a while.",
  },
  {
    action: "Fill in all nine learning responses with specific, concrete detail.",
    why: "Brief or missing reflections leave this report with less of your own material to work from.",
    how: "You'll have three distinct responses in each of the three learning sections.",
    obstacle: "The reflection step at the end of an exercise is easy to rush through.",
  },
];

// Strengths & Growth Edge (salt=6 Strength / salt=7 Growth Edge): 3 real
// variants per dimension, each combining the score with a concrete piece of
// evidence already computed elsewhere in the report, and — for every
// dimension — an explicit, named callback to the earlier report section that
// evidence came from (Rule 4).
interface DimContext {
  avgJustificationWords: number;
  avgLearningWords: number;
  guidanceSpeedPct: number | null;
  p1Time: string;
  p2Time: string;
}

const STRENGTH_VARIANTS: Record<DimensionScore["key"], (score: number, ctx: DimContext) => string[]> = {
  "independent-execution": (score, ctx) => [
    `At ${score}/100, Independent Execution is your clearest strength here. Your Phase 1 deep-dive above showed a time of ${ctx.p1Time} on the no-guidance run — real comfort working things out before any direction is given, not just adequate performance under pressure.`,
    `Independent Execution leads your five-dimension read at ${score}/100. The ${ctx.p1Time} you posted in Phase 1 (covered in the Phase 1 deep-dive earlier in this report), completed with zero guidance, is the concrete evidence behind that score, not an abstract rating.`,
    `Your strongest score, at ${score}/100, is Independent Execution — and it's backed by a specific number already shown in your Phase 1 deep-dive: a ${ctx.p1Time} time with no cues of any kind. That's a capability shown, not claimed.`,
  ],
  "guidance-responsiveness": (score, ctx) => [
    `Guidance Responsiveness is your strongest dimension at ${score}/100 — and as your Guidance Response Profile above showed, a ${Math.abs(ctx.guidanceSpeedPct ?? 0)}% speed gain once direction arrived is exactly what's driving that score.`,
    `At ${score}/100, Guidance Responsiveness leads the pack. That number isn't abstract: it's the same ${Math.abs(ctx.guidanceSpeedPct ?? 0)}% jump from Phase 1 to Phase 2 your Guidance Response Profile already walked through.`,
    `Your highest score, ${score}/100, sits in Guidance Responsiveness — the direct result of converting the ${Math.abs(ctx.guidanceSpeedPct ?? 0)}% gap between Phase 1 and Phase 2 (covered earlier in your Guidance Response Profile) into real pace.`,
  ],
  "pace-consistency": (score, ctx) => [
    `Pace Consistency tops your dimension scores at ${score}/100. Both your Phase 1 and Phase 2 deep-dives above pointed the same way: a rhythm that held steady (${ctx.p1Time} and ${ctx.p2Time}) rather than swinging between bursts and stalls.`,
    `At ${score}/100, Pace Consistency is your clearest strength — the even, repeatable rhythm flagged in both phase deep-dives earlier in this report is what that score is built from.`,
    `Your top score, ${score}/100, belongs to Pace Consistency. That's not a guess: it's the same steady-pace pattern your Phase 1 and Phase 2 sections above both independently showed.`,
  ],
  "diagnostic-clarity": (score, ctx) => [
    `Diagnostic Clarity is your strongest dimension at ${score}/100 — as the Judgment Pattern section earlier in this report showed, your five case justifications averaged ${ctx.avgJustificationWords.toFixed(1)} words apiece, real reasoning behind each Coach / Counsel / Both call rather than a quick label.`,
    `At ${score}/100, Diagnostic Clarity leads your scores. The Judgment Pattern section above already showed the evidence: justifications averaging ${ctx.avgJustificationWords.toFixed(1)} words — enough to actually see your reasoning, not just your conclusion.`,
    `Your highest score, ${score}/100, is Diagnostic Clarity — earned by the same justifications covered in your Judgment Pattern section earlier, averaging ${ctx.avgJustificationWords.toFixed(1)} words apiece rather than one-line labels.`,
  ],
  "reflective-capacity": (score, ctx) => [
    `Reflective Capacity is your strongest dimension at ${score}/100 — as the Your Reflection, Reflected Back section earlier in this report showed, your nine learning responses averaged ${ctx.avgLearningWords.toFixed(1)} words, genuine reflection rather than generic statements.`,
    `At ${score}/100, Reflective Capacity leads the field. The responses quoted back to you earlier, in Your Reflection, Reflected Back, averaged ${ctx.avgLearningWords.toFixed(1)} words each — which is what's actually driving that number.`,
    `Your top score, ${score}/100, sits in Reflective Capacity — backed by the same nine responses shown in Your Reflection, Reflected Back above, averaging ${ctx.avgLearningWords.toFixed(1)} words per response.`,
  ],
};

const GROWTH_VARIANTS: Record<DimensionScore["key"], (score: number, ctx: DimContext) => string[]> = {
  "independent-execution": (score, ctx) => [
    `At ${score}/100, Independent Execution is where this attempt has the most room to grow. Your Phase 1 deep-dive above showed a time of ${ctx.p1Time}, posted with zero guidance — not a verdict on ability, just a sign that the opening, unguided stretch of a task is currently where you lose the most time.`,
    `Independent Execution sits lowest at ${score}/100. The concrete number behind that, already shown in your Phase 1 deep-dive, is a ${ctx.p1Time} time — worth treating as a starting point to work from, not a ceiling.`,
    `Your growth edge, at ${score}/100, is Independent Execution — visible directly in the ${ctx.p1Time} covered in your Phase 1 deep-dive above. Closing that gap starts with the opening minute of any solo task, not the whole task.`,
  ],
  "guidance-responsiveness": (score, ctx) => [
    `Guidance Responsiveness is your growth edge at ${score}/100 — as your Guidance Response Profile above showed, only a ${Math.abs(ctx.guidanceSpeedPct ?? 0)}% gap between Phase 1 and Phase 2 means direction didn't translate into much extra speed this time.`,
    `At ${score}/100, Guidance Responsiveness has the most room to grow. That score traces straight back to the ${Math.abs(ctx.guidanceSpeedPct ?? 0)}% Phase 1-to-Phase 2 gap already covered in your Guidance Response Profile — worth noticing whether guidance is being fully used when it's offered.`,
    `Your lowest score, ${score}/100, is Guidance Responsiveness. The ${Math.abs(ctx.guidanceSpeedPct ?? 0)}% speed difference from your Guidance Response Profile above is modest enough that it's worth asking whether you default to your own approach regardless of the direction given.`,
  ],
  "pace-consistency": (score, ctx) => [
    `Pace Consistency is your growth edge at ${score}/100 — the uneven rhythm flagged in your Phase 1 and Phase 2 deep-dives above (${ctx.p1Time} and ${ctx.p2Time}, with bursts followed by stalls rather than a level pace) is what's driving that number.`,
    `At ${score}/100, Pace Consistency has the most room to grow. Both phase deep-dives earlier in this report pointed to the same thing: momentum that comes and goes rather than a steady working rhythm.`,
    `Your lowest score, ${score}/100, sits in Pace Consistency — visible in the uneven pace already described in your Phase 1 and Phase 2 sections above.`,
  ],
  "diagnostic-clarity": (score, ctx) => [
    `Diagnostic Clarity is your growth edge at ${score}/100 — as the Judgment Pattern section earlier in this report showed, your five case justifications averaged only ${ctx.avgJustificationWords.toFixed(1)} words apiece, short enough to leave less for a manager or coach to go on.`,
    `At ${score}/100, Diagnostic Clarity has the most room to grow. The Judgment Pattern section above already showed it: justifications averaging just ${ctx.avgJustificationWords.toFixed(1)} words each, short enough that the reasoning behind your choice isn't always visible.`,
    `Your lowest score, ${score}/100, is Diagnostic Clarity — a direct result of the justifications covered in your Judgment Pattern section, averaging ${ctx.avgJustificationWords.toFixed(1)} words apiece. A sentence or two more per case would move this number.`,
  ],
  "reflective-capacity": (score, ctx) => [
    `Reflective Capacity is your growth edge at ${score}/100 — as the Your Reflection, Reflected Back section earlier in this report showed, your nine learning responses averaged only ${ctx.avgLearningWords.toFixed(1)} words, brief enough that there's likely more insight available than what's been captured so far.`,
    `At ${score}/100, Reflective Capacity has the most room to grow. The responses quoted back to you in Your Reflection, Reflected Back averaged just ${ctx.avgLearningWords.toFixed(1)} words each — short responses tend to stop at the first, most obvious thought.`,
    `Your lowest score, ${score}/100, sits in Reflective Capacity — built from the same nine responses shown in Your Reflection, Reflected Back above, averaging ${ctx.avgLearningWords.toFixed(1)} words apiece. Pushing for a third, less-obvious response per section is the fastest way to move this number.`,
  ],
};

function buildStrengthText(dim: DimensionScore & { score: number }, ctx: DimContext, seed: number): string {
  return pickVariant(STRENGTH_VARIANTS[dim.key](dim.score, ctx), seed, 6);
}

function buildGrowthText(dim: DimensionScore & { score: number }, ctx: DimContext, seed: number): string {
  return pickVariant(GROWTH_VARIANTS[dim.key](dim.score, ctx), seed, 7);
}

// Development Plan (Rule 4 cross-reference): names the Executive Summary's
// own checklist score, and — on the first action only, when available — a
// specific quote already surfaced in the Judgment Pattern section.
function renderWhy(rationale: string, dimLabel: string, score: number, crossRef: string): string {
  return `At ${score}/100 on the Five-Dimension Checklist in your Executive Summary above, ${dimLabel} is why this action is on your plan. ${rationale}${crossRef}`;
}

function findFirstThemeAcrossCases(caseItems: CaseItem[]): { caseId: number; snippet: string } | null {
  for (const c of caseItems) {
    const match = detectTheme(c.justification);
    if (match) return { caseId: c.id, snippet: match.snippet };
  }
  return null;
}

function bandChipStyle(band: DimensionScore["band"]): CSSProperties {
  if (band === "Strong") {
    return { background: "#ecfdf5", border: "1px solid #bbf7d0", color: "#15803d" };
  }
  if (band === "Moderate") {
    return { background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1d4ed8" };
  }
  if (band === "Developing") {
    return { background: "#fff7ed", border: "1px solid #fed7aa", color: "#c2410c" };
  }
  return { background: "#f8fafc", border: "1px solid #e2e8f0", color: "#64748b" };
}

export default async function ReportPage({ params }: PageProps) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  // Fetch profile and assessment in parallel
  const [profileRes, assessmentRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, organization, designation")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("assessment_coaching")
      .select("id, user_id, status, completed_at, scores, dominant_styles, answers, created_at")
      .eq("id", id)
      .eq("user_id", user.id)
      .single(),
  ]);

  const profile = profileRes.data;
  if (!profile) {
    redirect("/onboarding");
  }

  const { data: assessment, error } = assessmentRes;
  if (error || !assessment) {
    notFound();
  }

  if (assessment.status !== "completed") {
    redirect("/dashboard");
  }

  // Deterministic per-person seed for the multi-variant narrative engine —
  // same person always sees the same phrasing on reload, different people
  // see different variants within the same interpretive bucket.
  const seed = seedFromId(assessment.id);

  const scoreData = (assessment.scores || {}) as CoachingScoreResult;
  const p1Time = scoreData.p1Formatted || "Time out";
  const p2Time = scoreData.p2Formatted || "Time out";
  const p1Found = scoreData.p1Found ?? (scoreData.p1Complete ? 60 : 0);
  const p2Found = scoreData.p2Found ?? (scoreData.p2Complete ? 60 : 0);

  // Pace data
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawAnswers = (assessment.answers || {}) as Record<string, any>;
  const p1FoundTimes = (rawAnswers.phase1?.foundTimes as number[] | undefined) || null;
  const p2FoundTimes = (rawAnswers.phase2?.foundTimes as number[] | undefined) || null;
  const hasPaceData =
    (Array.isArray(p1FoundTimes) && p1FoundTimes.length > 0) ||
    (Array.isArray(p2FoundTimes) && p2FoundTimes.length > 0);

  const savedCases = scoreData.cases || {};
  const caseItems: CaseItem[] = CASES.map((c) => {
    const entry = savedCases[String(c.id)] || savedCases[c.id] || {};
    return {
      id: c.id,
      name: c.name,
      text: c.text,
      choice: entry.choice || "c",
      label:
        entry.label ||
        (entry.choice === "c"
          ? "Coaching"
          : entry.choice === "s"
          ? "Counseling"
          : "Both"),
      justification: entry.justification || "",
    };
  });

  const rawLearning = assessment.answers?.learning || {};
  const learningSections: LearningItem[] = LEARNING_SECTIONS.map((sec) => {
    const list = rawLearning[sec.key] || [];
    return {
      key: sec.key,
      step: sec.step,
      prompt: sec.prompt,
      title: sec.title,
      responses: [list[0] || "", list[1] || "", list[2] || ""],
    };
  });

  const completionDate =
    assessment.completed_at || assessment.created_at || new Date().toISOString();
  const formattedDate = new Date(completionDate).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // ============================================================
  // Interpretive layer — all derived from this attempt's own data
  // ============================================================
  const p1Pace = computePaceMetrics(p1FoundTimes);
  const p2Pace = computePaceMetrics(p2FoundTimes);
  const guidance = computeGuidanceResponse(
    scoreData.p1Secs,
    scoreData.p2Secs,
    scoreData.p1Complete,
    scoreData.p2Complete,
    p1Pace,
    p2Pace
  );
  const judgment = computeJudgmentProfile(caseItems.map((c) => c.choice));

  const totalJustWords = caseItems.reduce((sum, c) => sum + wordCount(c.justification), 0);
  const avgJustificationWords = caseItems.length > 0 ? totalJustWords / caseItems.length : 0;

  const allLearningResponses = learningSections.flatMap((sec) => sec.responses);
  const totalLearningWords = allLearningResponses.reduce((sum, r) => sum + wordCount(r), 0);
  const avgLearningWords = allLearningResponses.length > 0 ? totalLearningWords / allLearningResponses.length : 0;

  const dimensionScores = computeDimensionScores({
    p1Secs: scoreData.p1Secs,
    p2Secs: scoreData.p2Secs,
    p1Complete: scoreData.p1Complete,
    p2Complete: scoreData.p2Complete,
    p1Found,
    p1Pace,
    p2Pace,
    guidance,
    avgJustificationWords,
    avgLearningWords,
  });

  const archetype = computeArchetype(guidance.profile, judgment.tendency);

  const nonNullDims = dimensionScores.filter(
    (d): d is DimensionScore & { score: number } => d.score !== null
  );
  const compositeScore =
    nonNullDims.length > 0
      ? Math.round(nonNullDims.reduce((sum, d) => sum + d.score, 0) / nonNullDims.length)
      : null;

  const strengthDim = nonNullDims.length > 0 ? nonNullDims.reduce((a, b) => (b.score > a.score ? b : a)) : null;
  const growthDimRaw = nonNullDims.length > 0 ? nonNullDims.reduce((a, b) => (b.score < a.score ? b : a)) : null;
  const growthDim = nonNullDims.length < 2 ? null : growthDimRaw;

  const band = Math.max(10, Math.round(scoreData.p1Secs * 0.1));
  const verdictText = buildVerdict(scoreData, guidance, judgment, band, seed);
  const dosDonts = buildDosAndDonts(guidance, judgment, strengthDim, growthDim, seed);
  const developmentActions = growthDim ? ACTION_PLANS[growthDim.key] : FALLBACK_ACTIONS;
  const developmentPlanLabel = growthDim ? growthDim.label : "Completing the exercise";
  const developmentScore = growthDim ? growthDim.score : compositeScore ?? 0;

  const dimCtx: DimContext = {
    avgJustificationWords,
    avgLearningWords,
    guidanceSpeedPct: guidance.speedImprovementPct,
    p1Time,
    p2Time,
  };

  const guidanceNarrative = buildGuidanceNarrative(guidance, seed);
  const phase1Narrative = buildPhaseNarrative("Phase 1", p1Pace, seed, 2);
  const phase2Narrative = `${buildPhaseNarrative("Phase 2", p2Pace, seed, 3)} ${phaseContrastClause(p1Pace, p2Pace)}`;

  // Rule 4 cross-reference for the Development Plan: the first case (in
  // order) whose justification matched a theme keyword, quoted back by name.
  const themeCallback = findFirstThemeAcrossCases(caseItems);
  const crossRefSuffix = themeCallback
    ? ` It's also worth noting that elsewhere in this attempt — in your Case ${themeCallback.caseId} justification — you wrote "${themeCallback.snippet}", which shows the same kind of close attention this plan is asking you to bring to your own pace and reasoning.`
    : "";

  const devPlanIntroVariants = [
    `Three actions tied to ${developmentPlanLabel} — the dimension with the most room to grow from this attempt.`,
    `${developmentPlanLabel} came out lowest on your five-dimension read, so these three actions are built around closing that specific gap.`,
    `These three actions all target the same place: ${developmentPlanLabel}, the dimension with the most room to grow from this attempt.`,
  ];
  const devPlanIntro = pickVariant(devPlanIntroVariants, seed, 9);

  // ============================================================
  // Deterministic Height-Based Pagination for Flowing Pages
  // ============================================================
  const allFlowItems: FlowItem[] = [];

  // 1. Judgment Pattern Summary
  allFlowItems.push({
    type: "judgment-summary",
    height: 155,
  });

  // 2. 5 Judgment Case Commentary Cards
  for (const c of caseItems) {
    const commentary = caseCommentary(c.choice, c.name, c.justification, seed, c.id);
    const lines = Math.ceil(commentary.length / 95) || 1;
    const estHeight = 100 + lines * 20;
    allFlowItems.push({
      type: "judgment-case-card",
      item: c,
      commentary,
      height: estHeight,
    });
  }

  // 3. Learning Header
  allFlowItems.push({
    type: "learning-header",
    height: 70,
  });

  // 4. 3 Learning Sections
  for (const sec of learningSections) {
    let respLinesTotal = 0;
    for (const r of sec.responses) {
      respLinesTotal += Math.ceil((r?.length || 0) / 100) || 1;
    }
    const estHeight = 85 + sec.responses.length * 36 + respLinesTotal * 20;
    allFlowItems.push({
      type: "learning-section",
      item: sec,
      height: estHeight,
    });
  }

  // Pack items into pages (usable height ~900px)
  const PAGE_USABLE_HEIGHT = 900;
  const flowPages: FlowItem[][] = [];
  let currentGroup: FlowItem[] = [];
  let currentHeight = 0;

  for (const item of allFlowItems) {
    if (currentGroup.length === 0) {
      currentGroup.push(item);
      currentHeight = item.height;
    } else if (currentHeight + item.height + 18 <= PAGE_USABLE_HEIGHT) {
      currentGroup.push(item);
      currentHeight += item.height + 18;
    } else {
      flowPages.push(currentGroup);
      currentGroup = [item];
      currentHeight = item.height;
    }
  }
  if (currentGroup.length > 0) {
    flowPages.push(currentGroup);
  }

  const flowPageCount = flowPages.length;

  // Fixed pages before the flow: Cover(1), Suite(2), Executive Summary(3),
  // Science(4), Phase1 Deep-Dive(5), Phase2 Deep-Dive(6), Guidance Profile(7)
  const FIXED_BEFORE_FLOW = 7;
  const judgmentStartPage = FIXED_BEFORE_FLOW + 1; // judgment-summary is always first flow item

  // Determine which page number "Your Reflection, Reflected Back" starts on
  let learningStartPage = judgmentStartPage;
  for (let pIdx = 0; pIdx < flowPages.length; pIdx++) {
    const pageItems = flowPages[pIdx];
    if (pageItems.some((it) => it.type === "learning-header" || it.type === "learning-section")) {
      learningStartPage = FIXED_BEFORE_FLOW + 1 + pIdx;
      break;
    }
  }

  // Fixed pages after the flow: Strengths & Growth Edge, Do's & Don'ts,
  // Development Plan, Report Limits
  const strengthsPageNum = FIXED_BEFORE_FLOW + flowPageCount + 1;
  const dosDontsPageNum = FIXED_BEFORE_FLOW + flowPageCount + 2;
  const devPlanPageNum = FIXED_BEFORE_FLOW + flowPageCount + 3;
  const limitsPageNum = FIXED_BEFORE_FLOW + flowPageCount + 4;

  const disclaimerPageNum = limitsPageNum + 1;
  const aboutPageNum = limitsPageNum + 2;
  const thankYouPageNum = limitsPageNum + 3;
  const totalPages = thankYouPageNum;

  const tocItems = [
    { page: 3, title: "Executive summary: composite score, archetype and verdict" },
    { page: 4, title: "The science behind this exercise: how it is designed to work" },
    { page: 5, title: "Phase 1 deep-dive: Telling — pace and orientation time" },
    { page: 6, title: "Phase 2 deep-dive: Coaching — pace and the contrast with Phase 1" },
    { page: 7, title: "Your guidance response profile: speed, consistency and style read" },
    { page: judgmentStartPage, title: "Judgment pattern across the five case studies" },
    { page: learningStartPage, title: "Your reflection, reflected back — in your own words" },
    { page: strengthsPageNum, title: "Strengths & growth edge" },
    { page: dosDontsPageNum, title: "Do's and don'ts" },
    { page: devPlanPageNum, title: "Your development plan" },
    { page: limitsPageNum, title: "A note on this report's limits" },
    { page: disclaimerPageNum, title: "Disclaimer, Privacy and Terms" },
    { page: aboutPageNum, title: "About Infopace and company overview" },
    { page: thankYouPageNum, title: "Thank you and contact information" },
  ];

  return (
    <div className={styles.reportViewport}>
      <ReportToolbar
        id={assessment.id}
        fullName={profile.full_name}
        completionDateIso={completionDate}
      />

      <div className={styles.pagesWrapper}>
        {/* ================= PAGE 1: COVER ================= */}
        <section className={`report-page ${styles.page} ${styles.coverPage}`}>
          <div className={styles.coverTop}>
            <div style={{ marginBottom: "28px" }}>
              <InfopaceLogo height={44} width={103} />
            </div>
            <div className={`${styles.coverEyebrow} mono`}>
              Psychometric report
            </div>
            <div className={`${styles.coverTitlePrimary} serif`}>Coaching: Telling</div>
            <div className={`${styles.coverTitleAccent} serif`}>vs Coaching</div>
            <div className={styles.coverSubtitle}>Workshop exercise report</div>
          </div>

          <div className={styles.coverWaveWrapper}>
            <CoverWave width="100%" height="100%" />
          </div>

          <div className={styles.coverBottom}>
            <div className={`${styles.coverMeta} mono`}>
              Prepared for {profile.full_name}
              <br />
              {profile.organization && <span>{profile.organization} · </span>}
              {profile.designation && <span>{profile.designation} · </span>}
              Completed {formattedDate}
              <br />
              By Infopace Management Pvt. Ltd.
            </div>
            <div className={`${styles.coverYear} mono`}>{new Date().getFullYear()}</div>
          </div>
        </section>

        {/* ================= PAGE 2: OUR PSYCHOMETRIC TOOL SUITE ================= */}
        <section className={`report-page ${styles.page}`}>
          <div className={styles.closingWaveTopRight}>
            <div className={styles.closingWaveInner}>
              <CoverWave width={760} height={480} />
            </div>
          </div>

          <div className={styles.suitePageInner}>
            <div>
              <div style={{ marginBottom: "12px" }}>
                <InfopaceLogo height={30} width={70} />
              </div>

              <div
                className={`${styles.eyebrow} mono`}
                style={{
                  fontSize: "11px",
                  letterSpacing: ".16em",
                  textTransform: "uppercase",
                  color: "#1a56db",
                  fontWeight: 600,
                  marginBottom: "4px",
                }}
              >
                Company overview
              </div>

              <h2
                className={`${styles.pageHeading} serif`}
                style={{ fontSize: "28px", fontWeight: 700, color: "#061228", marginBottom: "6px" }}
              >
                Our Psychometric Tool Suite
              </h2>

              <p
                style={{
                  fontSize: "11px",
                  color: "#334155",
                  lineHeight: 1.55,
                  marginBottom: "8px",
                  textAlign: "left",
                }}
              >
                Infopace&apos;s psychometric tools help individuals and teams understand how they manage, lead, sell, negotiate and decide. Each tool focuses on one area of workplace behaviour. The suite includes the following nine tools:
              </p>

              <div
                className="mono"
                style={{
                  fontSize: "9.5px",
                  letterSpacing: ".14em",
                  textTransform: "uppercase",
                  color: "#94a3b8",
                  fontWeight: 700,
                  marginBottom: "4px",
                }}
              >
                The suite
              </div>

              <div className={styles.suiteList}>
                {TOOL_SUITE.map((tool) => {
                  const isCurrent = tool.slug === "coaching";
                  return (
                    <div
                      key={tool.slug}
                      className={`${styles.suiteRow} ${isCurrent ? styles.suiteRowCurrent : ""}`}
                    >
                      <div
                        className={styles.suiteBar}
                        style={{ backgroundColor: tool.color }}
                      />
                      <div className={styles.suiteBody}>
                        <div className={styles.suiteHeader}>
                          <span className={styles.suiteName}>{tool.name}</span>
                          {isCurrent && (
                            <span className={`${styles.suiteTag} mono`}>This report</span>
                          )}
                        </div>
                        <p className={styles.suiteDesc}>{tool.description}</p>
                        <div className={styles.suiteMeta}>{tool.meta}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* How to read this report box */}
            <div className={styles.suiteTocBox}>
              <div className={styles.suiteTocTitle}>How to read this report</div>
              <div className={styles.suiteTocList}>
                {tocItems.map((item) => (
                  <div key={item.title} className={styles.suiteTocItem}>
                    <span className={styles.suiteTocPage}>
                      PAGE {String(item.page).padStart(2, "0")}
                    </span>
                    <span>{item.title}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.pageFooter} style={{ marginTop: "auto", paddingTop: "8px" }}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 02 / {String(totalPages).padStart(2, "0")}
              </div>
            </div>
          </div>
        </section>

        {/* ================= PAGE 3: EXECUTIVE SUMMARY ================= */}
        <section className={`report-page ${styles.page}`}>
          <div className={styles.pageInner}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={26} width={62} />
              <div className={styles.pageHeaderTitle}>Coaching: Telling vs Coaching</div>
            </div>

            <div style={{ margin: "10px 0" }}>
              <div
                className={`${styles.eyebrow} mono`}
                style={{ fontSize: "9px", color: "#1d4ed8", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".12em", marginBottom: "2px" }}
              >
                Executive Summary
              </div>
              <h2 className="serif" style={{ fontSize: "22px", fontWeight: 700, color: "#0f172a", marginBottom: "2px" }}>
                What This Attempt Shows
              </h2>
              <p style={{ fontSize: "10.5px", color: "#64748b", margin: 0, lineHeight: 1.4 }}>
                A single composite read drawn from your own timings, choices and written responses in this attempt.
              </p>
            </div>

            <div style={{ display: "flex", gap: "14px", marginBottom: "12px" }}>
              <div
                style={{
                  background: "linear-gradient(135deg, #0D2B52 0%, #1d4ed8 100%)",
                  borderRadius: "12px",
                  padding: "16px 20px",
                  minWidth: "140px",
                  textAlign: "center",
                  color: "#ffffff",
                }}
              >
                <div className="mono" style={{ fontSize: "9px", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".1em", opacity: 0.85 }}>
                  Composite score
                </div>
                <div className="mono" style={{ fontSize: "38px", fontWeight: 700, lineHeight: 1.1, marginTop: "2px" }}>
                  {compositeScore !== null ? compositeScore : "—"}
                </div>
                <div style={{ fontSize: "9.5px", opacity: 0.85 }}>out of 100</div>
              </div>

              <div
                style={{
                  flex: 1,
                  background: "#f8fafc",
                  border: "1.5px solid #cbd5e1",
                  borderRadius: "12px",
                  padding: "14px 18px",
                }}
              >
                <div className="mono" style={{ fontSize: "9px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: ".1em", marginBottom: "3px" }}>
                  Your archetype
                </div>
                <div style={{ fontSize: "17px", fontWeight: 700, color: "#0f172a", marginBottom: "4px" }}>
                  {archetype.name}
                </div>
                <div style={{ fontSize: "11.5px", color: "#334155", lineHeight: 1.5 }}>
                  {archetype.description}
                </div>
              </div>
            </div>

            <div
              style={{
                background: "linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)",
                border: "1.5px solid #bfdbfe",
                borderRadius: "10px",
                padding: "12px 16px",
                marginBottom: "12px",
              }}
            >
              <div className="mono" style={{ fontSize: "9px", fontWeight: 700, color: "#1e40af", textTransform: "uppercase", letterSpacing: ".1em", marginBottom: "4px" }}>
                The verdict
              </div>
              <div style={{ fontSize: "11.5px", color: "#1e3a8a", lineHeight: 1.55 }}>{verdictText}</div>
            </div>

            <div>
              <div className="mono" style={{ fontSize: "9px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: ".1em", marginBottom: "6px" }}>
                Five-dimension checklist
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
                {dimensionScores.map((d) => (
                  <div
                    key={d.key}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                      padding: "8px 14px",
                    }}
                  >
                    <span style={{ fontSize: "12.5px", fontWeight: 600, color: "#0f172a" }}>{d.label}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span className="mono" style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                        {d.score !== null ? `${d.score}/100` : "Not enough data"}
                      </span>
                      {d.band && (
                        <span
                          className="mono"
                          style={{
                            fontSize: "9.5px",
                            fontWeight: 700,
                            padding: "2px 9px",
                            borderRadius: "10px",
                            ...bandChipStyle(d.band),
                          }}
                        >
                          {d.band}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.pageFooter}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 03 / {String(totalPages).padStart(2, "0")}
              </div>
            </div>
          </div>
        </section>

        {/* ================= PAGE 4: THE SCIENCE BEHIND THIS EXERCISE ================= */}
        <section className={`report-page ${styles.page}`}>
          <div className={styles.pageInner}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={26} width={62} />
              <div className={styles.pageHeaderTitle}>Coaching: Telling vs Coaching</div>
            </div>

            <div style={{ margin: "10px 0" }}>
              <div
                className={`${styles.eyebrow} mono`}
                style={{ fontSize: "9px", color: "#1d4ed8", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".12em", marginBottom: "2px" }}
              >
                How This Exercise Is Built
              </div>
              <h2 className="serif" style={{ fontSize: "22px", fontWeight: 700, color: "#0f172a", marginBottom: "2px" }}>
                The Science Behind This Exercise
              </h2>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "12px", color: "#334155", lineHeight: 1.65 }}>
              <p style={{ margin: 0 }}>
                This exercise is structured around <strong>Kolb&apos;s Experiential Learning Cycle</strong>, which argues that durable learning comes from
                moving through four stages rather than from instruction alone. Phase 1 — working the board with no guidance — is your <strong>Concrete Experience</strong>:
                an unassisted, first-hand encounter with the task. Phase 2, where the next number is shown to you, functions as a form of{" "}
                <strong>reflecting-in-action</strong>: you experience the task again, but this time with real-time structure shaping how you move through it.
                The case studies that follow ask you to step back and generalize — Kolb&apos;s <strong>Abstract Conceptualization</strong> stage — by applying
                the coach-versus-counsel distinction to situations you didn&apos;t just live through. Finally, the development plan in this report is designed
                to function as your <strong>Active Experimentation</strong>: specific behaviors to try out, not just read about.
              </p>
              <p style={{ margin: 0 }}>
                The comparison between Phase 1 and Phase 2 is read through a second lens: <strong>Self-Determination Theory&apos;s</strong> tension between
                autonomy and structure. Self-Determination Theory holds that people are motivated by a mix of autonomy (acting on your own terms), competence
                (feeling capable), and relatedness — and that too little structure can leave competence under-supported, while too much can crowd out
                autonomy. Your Phase 1 time reflects how you perform when autonomy is maximal and structure is absent; your Phase 2 time reflects what
                happens when structure — in the form of guidance — is added back in.
              </p>
              <p style={{ margin: 0 }}>
                Neither phase is &quot;better&quot; in the abstract — the exercise simply makes the trade-off visible. How much structure helped you, and how
                much you already brought on your own, is the real signal this report is built to surface, and it is the thread that connects the number
                exercise to the case-study judgment calls and the development plan that follow.
              </p>
            </div>

            <div className={styles.pageFooter}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 04 / {String(totalPages).padStart(2, "0")}
              </div>
            </div>
          </div>
        </section>

        {/* ================= PAGE 5: PHASE 1 DEEP-DIVE ================= */}
        <section className={`report-page ${styles.page}`}>
          <div className={styles.pageInner}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={26} width={62} />
              <div className={styles.pageHeaderTitle}>Coaching: Telling vs Coaching</div>
            </div>

            <div style={{ margin: "10px 0 8px" }}>
              <div
                className={`${styles.eyebrow} mono`}
                style={{ fontSize: "9px", color: "#1d4ed8", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".12em", marginBottom: "2px" }}
              >
                Deep-Dive · Phase 1
              </div>
              <h2 className="serif" style={{ fontSize: "22px", fontWeight: 700, color: "#0f172a", marginBottom: "2px" }}>
                Telling — Working Without Guidance
              </h2>
              <p style={{ fontSize: "10.5px", color: "#64748b", margin: 0 }}>
                {p1Time} · {p1Found} / 60 found
              </p>
            </div>

            <ReportBoardSvg
              title="Phase 1 path"
              foundCount={p1Found}
              pathColor="#0D2B52"
              width={686}
              height={330}
              label={!scoreData.p1Complete ? `${p1Found} / 60 (not completed)` : undefined}
              labelColor="#dc2626"
              marginBottom="10px"
            />

            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "10px 16px" }}>
              <div className="mono" style={{ fontSize: "9px", fontWeight: 700, color: "#1e40af", textTransform: "uppercase", letterSpacing: ".1em", marginBottom: "4px" }}>
                What your pace suggests
              </div>
              <p style={{ fontSize: "11.5px", color: "#334155", lineHeight: 1.55, margin: 0 }}>
                {phase1Narrative}
              </p>
            </div>

            <div className={styles.pageFooter}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 05 / {String(totalPages).padStart(2, "0")}
              </div>
            </div>
          </div>
        </section>

        {/* ================= PAGE 6: PHASE 2 DEEP-DIVE ================= */}
        <section className={`report-page ${styles.page}`}>
          <div className={styles.pageInner}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={26} width={62} />
              <div className={styles.pageHeaderTitle}>Coaching: Telling vs Coaching</div>
            </div>

            <div style={{ margin: "10px 0 8px" }}>
              <div
                className={`${styles.eyebrow} mono`}
                style={{ fontSize: "9px", color: "#1d4ed8", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".12em", marginBottom: "2px" }}
              >
                Deep-Dive · Phase 2
              </div>
              <h2 className="serif" style={{ fontSize: "22px", fontWeight: 700, color: "#0f172a", marginBottom: "2px" }}>
                Coaching — Working With Guidance
              </h2>
              <p style={{ fontSize: "10.5px", color: "#64748b", margin: 0 }}>
                {p2Time} · {p2Found} / 60 found
              </p>
            </div>

            <ReportBoardSvg
              title="Phase 2 path"
              foundCount={p2Found}
              pathColor="#16a34a"
              width={686}
              height={330}
              label={!scoreData.p2Complete ? `${p2Found} / 60 (not completed)` : undefined}
              labelColor="#dc2626"
              marginBottom="10px"
            />

            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "10px 16px" }}>
              <div className="mono" style={{ fontSize: "9px", fontWeight: 700, color: "#15803d", textTransform: "uppercase", letterSpacing: ".1em", marginBottom: "4px" }}>
                What your pace suggests
              </div>
              <p style={{ fontSize: "11.5px", color: "#334155", lineHeight: 1.55, margin: 0 }}>
                {phase2Narrative}
              </p>
            </div>

            <div className={styles.pageFooter}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 06 / {String(totalPages).padStart(2, "0")}
              </div>
            </div>
          </div>
        </section>

        {/* ================= PAGE 7: YOUR GUIDANCE RESPONSE PROFILE ================= */}
        <section className={`report-page ${styles.page}`}>
          <div className={styles.pageInner}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={26} width={62} />
              <div className={styles.pageHeaderTitle}>Coaching: Telling vs Coaching</div>
            </div>

            <div style={{ margin: "10px 0 8px" }}>
              <div
                className={`${styles.eyebrow} mono`}
                style={{ fontSize: "9px", color: "#1d4ed8", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".12em", marginBottom: "2px" }}
              >
                Part 1 · Synthesis
              </div>
              <h2 className="serif" style={{ fontSize: "22px", fontWeight: 700, color: "#0f172a", marginBottom: "2px" }}>
                Your Guidance Response Profile
              </h2>
            </div>

            <div
              style={{
                background: "linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)",
                border: "1.5px solid #bfdbfe",
                borderRadius: "10px",
                padding: "12px 16px",
                marginBottom: "10px",
              }}
            >
              <p style={{ fontSize: "12px", color: "#1e3a8a", lineHeight: 1.6, margin: 0 }}>{guidanceNarrative}</p>
            </div>

            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "10px 16px", marginBottom: "10px" }}>
              <div className="mono" style={{ fontSize: "9px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: ".1em", marginBottom: "4px" }}>
                Reading this through Situational Leadership II
              </div>
              <p style={{ fontSize: "11.5px", color: "#334155", lineHeight: 1.55, margin: 0 }}>{SLII_MAP[guidance.profile]}</p>
            </div>

            {hasPaceData && (
              <PaceChartSvg
                p1FoundTimes={p1FoundTimes}
                p2FoundTimes={p2FoundTimes}
                p1Secs={scoreData.p1Secs}
                p2Secs={scoreData.p2Secs}
                p1Complete={scoreData.p1Complete}
                p2Complete={scoreData.p2Complete}
                p1Formatted={p1Time}
                p2Formatted={p2Time}
                width={686}
                height={230}
                style={{ flex: "1 1 auto", minHeight: "180px" }}
              />
            )}

            <div className={styles.pageFooter}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE 07 / {String(totalPages).padStart(2, "0")}
              </div>
            </div>
          </div>
        </section>

        {/* ================= FLOWING PAGES: JUDGMENT PATTERN & REFLECTION ================= */}
        {flowPages.map((pageItems, pIdx) => {
          const currentPageNum = FIXED_BEFORE_FLOW + 1 + pIdx;
          const formattedPageNum = `PAGE ${String(currentPageNum).padStart(2, "0")} / ${String(
            totalPages
          ).padStart(2, "0")}`;

          return (
            <section key={currentPageNum} className={`report-page ${styles.page}`}>
              <div
                className={styles.pageInner}
                style={{
                  padding: "36px 54px 30px",
                  display: "flex",
                  flexDirection: "column",
                  height: "100%",
                  boxSizing: "border-box",
                }}
              >
                {/* Header */}
                <div className={styles.pageHeader}>
                  <InfopaceLogo height={28} width={65} />
                  <div className={styles.pageHeaderTitle}>Coaching: Telling vs Coaching</div>
                </div>

                {/* Content Items on this page */}
                <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginTop: "12px" }}>
                  {pageItems.map((item, itemIdx) => {
                    if (item.type === "judgment-summary") {
                      return (
                        <div key="judgment-summary" style={{ marginBottom: "6px" }}>
                          <div
                            className={`${styles.eyebrow} mono`}
                            style={{
                              fontSize: "9.5px",
                              color: "#1d4ed8",
                              fontWeight: 700,
                              textTransform: "uppercase",
                              letterSpacing: ".12em",
                              marginBottom: "3px",
                            }}
                          >
                            Part 2 · Judgment Pattern
                          </div>
                          <h2
                            className="serif"
                            style={{
                              fontSize: "22px",
                              fontWeight: 700,
                              color: "#0f172a",
                              marginBottom: "6px",
                            }}
                          >
                            Judgment Pattern Across the Five Case Studies
                          </h2>
                          <div
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #e2e8f0",
                              borderRadius: "8px",
                              padding: "8px 12px",
                              fontSize: "11.5px",
                              color: "#475569",
                              lineHeight: 1.5,
                            }}
                          >
                            Across the five case studies you chose Coaching {judgment.nCoach} time
                            {judgment.nCoach === 1 ? "" : "s"}, Counseling {judgment.nCounsel} time
                            {judgment.nCounsel === 1 ? "" : "s"}, and Both {judgment.nBoth} time
                            {judgment.nBoth === 1 ? "" : "s"}.{JUDGMENT_TENDENCY_NARRATIVE[judgment.tendency]} None of
                            these choices are scored as correct or incorrect — the exercise itself has no single
                            right answer for any case.
                          </div>
                        </div>
                      );
                    }

                    if (item.type === "judgment-case-card") {
                      const c = item.item;
                      const chipBg = c.choice === "c" ? "#eff6ff" : c.choice === "s" ? "#f0fdf4" : "#faf5ff";
                      const chipBorder = c.choice === "c" ? "#bfdbfe" : c.choice === "s" ? "#bbf7d0" : "#e9d5ff";
                      const chipColor = c.choice === "c" ? "#1e40af" : c.choice === "s" ? "#15803d" : "#7e22ce";

                      return (
                        <div
                          key={`judgment-case-${c.id}`}
                          style={{
                            background: "#ffffff",
                            border: "1.5px solid #e2e8f0",
                            borderRadius: "10px",
                            padding: "12px 18px",
                            boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                            <div>
                              <span
                                className="mono"
                                style={{ fontSize: "10px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", marginRight: "8px" }}
                              >
                                Case {c.id}
                              </span>
                              <span style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a" }}>{c.name}</span>
                            </div>
                            <span
                              style={{
                                background: chipBg,
                                border: `1px solid ${chipBorder}`,
                                color: chipColor,
                                padding: "2px 10px",
                                borderRadius: "12px",
                                fontSize: "11px",
                                fontWeight: 700,
                              }}
                            >
                              {c.label}
                            </span>
                          </div>
                          <div style={{ fontSize: "12px", lineHeight: 1.55, color: "#334155" }}>{item.commentary}</div>
                        </div>
                      );
                    }

                    if (item.type === "learning-header") {
                      return (
                        <div key={`learning-hdr-${itemIdx}`} style={{ marginTop: "6px", marginBottom: "4px" }}>
                          <div
                            className={`${styles.eyebrow} mono`}
                            style={{
                              fontSize: "9.5px",
                              color: "#1d4ed8",
                              fontWeight: 700,
                              textTransform: "uppercase",
                              letterSpacing: ".12em",
                              marginBottom: "3px",
                            }}
                          >
                            Part 3 · Reflections
                          </div>
                          <h2
                            className="serif"
                            style={{
                              fontSize: "22px",
                              fontWeight: 700,
                              color: "#0f172a",
                              marginBottom: "3px",
                            }}
                          >
                            Your Reflection, Reflected Back
                          </h2>
                          <p style={{ fontSize: "11px", color: "#64748b", margin: 0 }}>
                            The responses below are shown exactly as you wrote them.
                          </p>
                        </div>
                      );
                    }

                    if (item.type === "learning-section") {
                      const sec = item.item;
                      return (
                        <div
                          key={`learn-${sec.key}`}
                          style={{
                            background: "#ffffff",
                            border: "1.5px solid #e2e8f0",
                            borderRadius: "10px",
                            padding: "14px 18px",
                            boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                          }}
                        >
                          <div style={{ marginBottom: "10px" }}>
                            {sec.step && (
                              <div
                                className="mono"
                                style={{
                                  fontSize: "9.5px",
                                  fontWeight: 700,
                                  color: "#1e40af",
                                  textTransform: "uppercase",
                                  letterSpacing: ".08em",
                                  marginBottom: "2px",
                                }}
                              >
                                {sec.step}
                              </div>
                            )}
                            <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#0f172a" }}>{sec.title}</div>
                            {sec.prompt && (
                              <div style={{ fontSize: "11.5px", color: "#64748b", marginTop: "2px" }}>{sec.prompt}</div>
                            )}
                          </div>

                          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                            {sec.responses.map((resp, rIdx) => (
                              <div
                                key={rIdx}
                                style={{
                                  background: "#f8fafc",
                                  border: "1px solid #f1f5f9",
                                  borderRadius: "6px",
                                  padding: "6px 12px",
                                }}
                              >
                                <div
                                  className="mono"
                                  style={{
                                    fontSize: "9px",
                                    fontWeight: 700,
                                    color: "#64748b",
                                    textTransform: "uppercase",
                                    letterSpacing: ".06em",
                                    marginBottom: "2px",
                                  }}
                                >
                                  Response {rIdx + 1}
                                </div>
                                <div
                                  style={{
                                    fontSize: "12px",
                                    lineHeight: 1.5,
                                    color: "#1e293b",
                                    whiteSpace: "pre-wrap",
                                    wordBreak: "break-word",
                                  }}
                                >
                                  {resp}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }

                    return null;
                  })}
                </div>

                {/* Footer */}
                <div className={styles.pageFooter} style={{ marginTop: "auto", paddingTop: "12px" }}>
                  <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
                  <div className={`${styles.pageFooterNum} mono`}>{formattedPageNum}</div>
                </div>
              </div>
            </section>
          );
        })}

        {/* ================= STRENGTHS & GROWTH EDGE ================= */}
        <section className={`report-page ${styles.page}`}>
          <div className={styles.pageInner}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={26} width={62} />
              <div className={styles.pageHeaderTitle}>Coaching: Telling vs Coaching</div>
            </div>

            <div style={{ margin: "10px 0 8px" }}>
              <div
                className={`${styles.eyebrow} mono`}
                style={{ fontSize: "9px", color: "#1d4ed8", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".12em", marginBottom: "2px" }}
              >
                Part 4 · Synthesis
              </div>
              <h2 className="serif" style={{ fontSize: "22px", fontWeight: 700, color: "#0f172a", marginBottom: "2px" }}>
                Strengths &amp; Growth Edge
              </h2>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ background: "#ecfdf5", border: "1.5px solid #bbf7d0", borderRadius: "10px", padding: "14px 18px" }}>
                <div className="mono" style={{ fontSize: "9px", fontWeight: 700, color: "#15803d", textTransform: "uppercase", letterSpacing: ".1em", marginBottom: "6px" }}>
                  Strength
                </div>
                {strengthDim ? (
                  <>
                    <div style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a", marginBottom: "4px" }}>{strengthDim.label}</div>
                    <p style={{ fontSize: "12px", color: "#14532d", lineHeight: 1.6, margin: 0 }}>
                      {buildStrengthText(strengthDim, dimCtx, seed)}
                    </p>
                  </>
                ) : (
                  <p style={{ fontSize: "12px", color: "#14532d", lineHeight: 1.6, margin: 0 }}>
                    Not enough data was captured in this attempt to identify a clear strength across the five dimensions.
                  </p>
                )}
              </div>

              <div style={{ background: "#fff7ed", border: "1.5px solid #fed7aa", borderRadius: "10px", padding: "14px 18px" }}>
                <div className="mono" style={{ fontSize: "9px", fontWeight: 700, color: "#c2410c", textTransform: "uppercase", letterSpacing: ".1em", marginBottom: "6px" }}>
                  Growth edge
                </div>
                {growthDim ? (
                  <>
                    <div style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a", marginBottom: "4px" }}>{growthDim.label}</div>
                    <p style={{ fontSize: "12px", color: "#7c2d12", lineHeight: 1.6, margin: 0 }}>
                      {buildGrowthText(growthDim, dimCtx, seed)}
                    </p>
                  </>
                ) : (
                  <p style={{ fontSize: "12px", color: "#7c2d12", lineHeight: 1.6, margin: 0 }}>
                    There&apos;s only one reliable signal in this attempt, so a distinct growth edge can&apos;t be isolated
                    yet — a fuller attempt would make this clearer.
                  </p>
                )}
              </div>
            </div>

            <div className={styles.pageFooter}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE {String(strengthsPageNum).padStart(2, "0")} / {String(totalPages).padStart(2, "0")}
              </div>
            </div>
          </div>
        </section>

        {/* ================= DO'S AND DON'TS ================= */}
        <section className={`report-page ${styles.page}`}>
          <div className={styles.pageInner}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={26} width={62} />
              <div className={styles.pageHeaderTitle}>Coaching: Telling vs Coaching</div>
            </div>

            <div style={{ margin: "10px 0 8px" }}>
              <div
                className={`${styles.eyebrow} mono`}
                style={{ fontSize: "9px", color: "#1d4ed8", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".12em", marginBottom: "2px" }}
              >
                Part 5 · Synthesis
              </div>
              <h2 className="serif" style={{ fontSize: "22px", fontWeight: 700, color: "#0f172a", marginBottom: "2px" }}>
                Do&apos;s and Don&apos;ts
              </h2>
              <p style={{ fontSize: "10.5px", color: "#64748b", margin: 0 }}>
                Drawn directly from your guidance-response profile and your judgment pattern in this attempt.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div style={{ background: "#ecfdf5", border: "1.5px solid #bbf7d0", borderRadius: "10px", padding: "14px 18px" }}>
                <div className="mono" style={{ fontSize: "9.5px", fontWeight: 700, color: "#15803d", textTransform: "uppercase", letterSpacing: ".1em", marginBottom: "8px" }}>
                  Do
                </div>
                <ul style={{ margin: 0, paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "9px" }}>
                  {dosDonts.dos.map((d, idx) => (
                    <li key={idx} style={{ fontSize: "12px", color: "#14532d", lineHeight: 1.55 }}>
                      {d}
                    </li>
                  ))}
                </ul>
              </div>

              <div style={{ background: "#fef2f2", border: "1.5px solid #fecaca", borderRadius: "10px", padding: "14px 18px" }}>
                <div className="mono" style={{ fontSize: "9.5px", fontWeight: 700, color: "#b91c1c", textTransform: "uppercase", letterSpacing: ".1em", marginBottom: "8px" }}>
                  Don&apos;t
                </div>
                <ul style={{ margin: 0, paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "9px" }}>
                  {dosDonts.donts.map((d, idx) => (
                    <li key={idx} style={{ fontSize: "12px", color: "#7f1d1d", lineHeight: 1.55 }}>
                      {d}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className={styles.pageFooter}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE {String(dosDontsPageNum).padStart(2, "0")} / {String(totalPages).padStart(2, "0")}
              </div>
            </div>
          </div>
        </section>

        {/* ================= YOUR DEVELOPMENT PLAN ================= */}
        <section className={`report-page ${styles.page}`}>
          <div className={styles.pageInner}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={26} width={62} />
              <div className={styles.pageHeaderTitle}>Coaching: Telling vs Coaching</div>
            </div>

            <div style={{ margin: "10px 0 8px" }}>
              <div
                className={`${styles.eyebrow} mono`}
                style={{ fontSize: "9px", color: "#1d4ed8", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".12em", marginBottom: "2px" }}
              >
                Part 6 · Action
              </div>
              <h2 className="serif" style={{ fontSize: "22px", fontWeight: 700, color: "#0f172a", marginBottom: "2px" }}>
                Your Development Plan
              </h2>
              <p style={{ fontSize: "10.5px", color: "#64748b", margin: 0 }}>{devPlanIntro}</p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {developmentActions.map((a, idx) => (
                <div key={idx} style={{ background: "#ffffff", border: "1.5px solid #e2e8f0", borderRadius: "10px", padding: "12px 16px" }}>
                  <div style={{ display: "flex", gap: "10px", alignItems: "flex-start", marginBottom: "6px" }}>
                    <div
                      className="mono"
                      style={{
                        background: "#0D2B52",
                        color: "#ffffff",
                        width: "20px",
                        height: "20px",
                        borderRadius: "50%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "11px",
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {idx + 1}
                    </div>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a", lineHeight: 1.4 }}>{a.action}</div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px", paddingLeft: "30px" }}>
                    <div style={{ fontSize: "11px", color: "#334155", lineHeight: 1.5 }}>
                      <strong style={{ color: "#1e40af" }}>Why it matters: </strong>
                      {renderWhy(a.why, developmentPlanLabel, developmentScore, idx === 0 ? crossRefSuffix : "")}
                    </div>
                    <div style={{ fontSize: "11px", color: "#334155", lineHeight: 1.5 }}>
                      <strong style={{ color: "#15803d" }}>How you&apos;ll know it&apos;s working: </strong>
                      {a.how}
                    </div>
                    <div style={{ fontSize: "11px", color: "#334155", lineHeight: 1.5 }}>
                      <strong style={{ color: "#b45309" }}>Likely obstacle: </strong>
                      {a.obstacle}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className={styles.pageFooter}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE {String(devPlanPageNum).padStart(2, "0")} / {String(totalPages).padStart(2, "0")}
              </div>
            </div>
          </div>
        </section>

        {/* ================= A NOTE ON THIS REPORT'S LIMITS ================= */}
        <section className={`report-page ${styles.page}`}>
          <div className={styles.pageInner}>
            <div className={styles.pageHeader}>
              <InfopaceLogo height={26} width={62} />
              <div className={styles.pageHeaderTitle}>Coaching: Telling vs Coaching</div>
            </div>

            <div style={{ margin: "10px 0 8px" }}>
              <div
                className={`${styles.eyebrow} mono`}
                style={{ fontSize: "9px", color: "#1d4ed8", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".12em", marginBottom: "2px" }}
              >
                Honesty Note
              </div>
              <h2 className="serif" style={{ fontSize: "22px", fontWeight: 700, color: "#0f172a", marginBottom: "2px" }}>
                A Note on This Report&apos;s Limits
              </h2>
            </div>

            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "16px 20px" }}>
              <p style={{ fontSize: "12px", color: "#334155", lineHeight: 1.65, margin: 0 }}>
                Everything in this report is based on a single attempt at a roughly 15-minute exercise. The patterns
                described here — your pace, your guidance response, your case-study choices, your written reflections
                — are directional signals worth discussing with a coach or manager, not a definitive psychological
                diagnosis. A single attempt can be affected by distraction, time pressure, unfamiliarity with the
                interface, or simply having an off day, and none of those factors can be separated out from the
                numbers alone. Treat this report as a conversation starter, not a verdict.
              </p>
            </div>

            <div className={styles.pageFooter}>
              <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
              <div className={`${styles.pageFooterNum} mono`}>
                PAGE {String(limitsPageNum).padStart(2, "0")} / {String(totalPages).padStart(2, "0")}
              </div>
            </div>
          </div>
        </section>

        {/* ================= CLOSING PAGES ================= */}
        <DisclaimerPage
          pageNumber={disclaimerPageNum}
          totalPages={totalPages}
          toolName="Coaching: Telling vs Coaching"
        />

        <AboutInfopacePage
          pageNumber={aboutPageNum}
          totalPages={totalPages}
          toolName="Coaching: Telling vs Coaching"
        />

        <ThankYouPage
          pageNumber={thankYouPageNum}
          totalPages={totalPages}
          toolName="Coaching: Telling vs Coaching"
        />
      </div>
    </div>
  );
}
