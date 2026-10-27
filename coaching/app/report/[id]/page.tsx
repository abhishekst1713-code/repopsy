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

function trendSentence(trend: PhasePaceMetrics["trend"], phaseLabel: string): string {
  switch (trend) {
    case "accelerating":
      return `In ${phaseLabel}, you found a rhythm partway through — your later numbers came faster than your earlier ones.`;
    case "decelerating":
      return `In ${phaseLabel}, you slowed in the back half, which can reflect fatigue or a harder remaining search.`;
    case "steady":
      return `In ${phaseLabel}, you held a consistent pace throughout, without a clear speeding-up or slowing-down pattern.`;
    case "insufficient-data":
    default:
      return `In ${phaseLabel}, not enough pace data was recorded to characterize a trend.`;
  }
}

function orientationSentence(pace: PhasePaceMetrics, phaseLabel: string): string {
  if (pace.firstFindLatencyMs === null) {
    return `No orientation-time data was recorded for ${phaseLabel}.`;
  }
  const secs = (pace.firstFindLatencyMs / 1000).toFixed(1);
  return `Your orientation time — the time before you found the very first number — was ${secs} seconds in ${phaseLabel}.`;
}

function phaseContrastSentence(p1Pace: PhasePaceMetrics, p2Pace: PhasePaceMetrics): string {
  let consistencyClause =
    "a pace-consistency comparison isn't available because one or both phases didn't record enough pace data";
  if (p1Pace.consistencyRatio !== null && p2Pace.consistencyRatio !== null) {
    if (p2Pace.consistencyRatio < p1Pace.consistencyRatio * 0.9) {
      consistencyClause = "your pace was noticeably steadier here than in Phase 1";
    } else if (p2Pace.consistencyRatio > p1Pace.consistencyRatio * 1.1) {
      consistencyClause = "your pace was less steady here than in Phase 1";
    } else {
      consistencyClause = "your pace was about as steady here as it was in Phase 1";
    }
  }

  const trendClause =
    p1Pace.trend === p2Pace.trend && p1Pace.trend !== "insufficient-data"
      ? `the same ${p1Pace.trend} pattern as Phase 1`
      : `a different pace pattern (${p2Pace.trend}) than Phase 1 (${p1Pace.trend})`;

  return `Compared to Phase 1, ${consistencyClause}, and Phase 2 showed ${trendClause}.`;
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

function buildVerdict(
  scoreData: CoachingScoreResult,
  guidance: GuidanceResponseResult,
  judgment: JudgmentProfile,
  band: number
): string {
  const sentences: string[] = [];

  if (guidance.profile === "incomplete") {
    sentences.push(
      "Because one or both timed phases weren't completed, this attempt can't establish a clear guidance-response pattern."
    );
  } else {
    const diff = Math.abs(scoreData.diffSecs);
    if (guidance.profile === "guidance-accelerated") {
      sentences.push(
        `Phase 2 was ${diff} second${diff === 1 ? "" : "s"} faster than Phase 1 (a ${Math.abs(
          guidance.speedImprovementPct ?? 0
        )}% difference), outside the exercise's own ${band}-second threshold — suggesting guidance measurably changed your pace on this task.`
      );
    } else if (guidance.profile === "independent-preferring") {
      sentences.push(
        `Phase 1 was ${diff} second${diff === 1 ? "" : "s"} faster than Phase 2, outside the exercise's own ${band}-second threshold — an unusual result worth exploring rather than treating as a fixed trait.`
      );
    } else {
      sentences.push(
        `Phase 1 and Phase 2 finished within ${band} seconds of each other, inside the exercise's own threshold for a meaningful difference — suggesting guidance didn't change your pace much on this particular task.`
      );
    }
  }

  if (judgment.tendency === "coaching-leaning") {
    sentences.push(
      `Across the five case studies, you chose Coaching ${judgment.nCoach} out of 5 times, suggesting a default toward developmental responses when a people situation is ambiguous.`
    );
  } else if (judgment.tendency === "counseling-leaning") {
    sentences.push(
      `Across the five case studies, you chose Counseling ${judgment.nCounsel} out of 5 times, suggesting a default toward direct, corrective responses when a people situation is ambiguous.`
    );
  } else if (judgment.tendency === "integrative") {
    sentences.push(
      `Across the five case studies, you chose Both ${judgment.nBoth} times, suggesting comfort holding developmental and corrective responses at once rather than reducing a situation to one lever.`
    );
  } else {
    sentences.push(
      `Across the five case studies, your choices were fairly evenly split between Coaching (${judgment.nCoach}), Counseling (${judgment.nCounsel}) and Both (${judgment.nBoth}), without one default response standing out.`
    );
  }

  return sentences.join(" ");
}

function buildDosAndDonts(
  guidance: GuidanceResponseResult,
  judgment: JudgmentProfile,
  dimensions: DimensionScore[]
): { dos: string[]; donts: string[] } {
  const dos: string[] = [];
  const donts: string[] = [];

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

  const developing = dimensions.filter(
    (d): d is DimensionScore & { score: number } => d.band === "Developing" && d.score !== null
  );
  if (developing.length > 0) {
    const worst = developing.reduce((a, b) => (b.score < a.score ? b : a));
    switch (worst.key) {
      case "independent-execution":
        dos.push("Build in a short checkpoint for yourself on solo tasks before committing to an approach.");
        donts.push("Don't assume a slower independent pace means low capability — it may just mean this task benefits from an early checkpoint.");
        break;
      case "guidance-responsiveness":
        dos.push("Ask explicitly what 'done well' looks like before starting, even when guidance is available.");
        donts.push("Don't assume guidance alone will lift your pace — on this attempt it made less difference than it typically does.");
        break;
      case "pace-consistency":
        dos.push("Notice when your pace is swinging a lot within a single task, and treat that as a signal worth naming.");
        donts.push("Don't ignore an uneven pace as just 'how you work' without checking what's driving it.");
        break;
      case "diagnostic-clarity":
        dos.push("Write a sentence or two more in your justifications — longer reasoning in this attempt tracked with clearer diagnostic thinking.");
        donts.push("Don't settle for a one-line justification when a case genuinely has some nuance to it.");
        break;
      case "reflective-capacity":
        dos.push("Push past the first, most obvious answer when reflecting — your shorter reflections here left less to work with.");
        donts.push("Don't treat the reflection step as a formality to get through quickly.");
        break;
    }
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

const DIMENSION_STRENGTH_COPY: Record<DimensionScore["key"], (score: number) => string> = {
  "independent-execution": (score) =>
    `At ${score}/100, Independent Execution stands out as your strongest dimension in this attempt. You moved through Phase 1 — the no-guidance condition — at a pace that suggests real comfort working things out on your own before any direction is given.`,
  "guidance-responsiveness": (score) =>
    `At ${score}/100, Guidance Responsiveness is your strongest dimension here. When direction was introduced in Phase 2, you converted it into a real, measurable gain in pace rather than treating it as background noise.`,
  "pace-consistency": (score) =>
    `At ${score}/100, Pace Consistency is your strongest dimension in this attempt. Your rate of finding numbers stayed steady rather than swinging between bursts and stalls, which suggests a controlled, even way of working through a task.`,
  "diagnostic-clarity": (score) =>
    `At ${score}/100, Diagnostic Clarity is your strongest dimension here. Your case-study justifications were detailed enough to show real reasoning behind each Coach / Counsel / Both call, not just a quick label.`,
  "reflective-capacity": (score) =>
    `At ${score}/100, Reflective Capacity is your strongest dimension in this attempt. Your learning responses went beyond generic statements and gave enough detail to suggest genuine reflection on the exercise.`,
};

const DIMENSION_GROWTH_COPY: Record<DimensionScore["key"], (score: number) => string> = {
  "independent-execution": (score) =>
    `At ${score}/100, Independent Execution is the area with the most room to grow from this attempt. Phase 1 took noticeably longer relative to the exercise's own pacing — not a verdict on your ability, but a signal that working without early direction may currently cost you time on tasks like this.`,
  "guidance-responsiveness": (score) =>
    `At ${score}/100, Guidance Responsiveness is the area with the most room to grow from this attempt. Having clear direction in Phase 2 didn't translate into much of a pace gain — worth noticing whether you're fully using guidance when it's offered, or defaulting to your own approach regardless.`,
  "pace-consistency": (score) =>
    `At ${score}/100, Pace Consistency is the area with the most room to grow from this attempt. Your pace moved unevenly through the task, which can reflect momentum that comes and goes rather than a steady working rhythm.`,
  "diagnostic-clarity": (score) =>
    `At ${score}/100, Diagnostic Clarity is the area with the most room to grow from this attempt. Your case-study justifications were on the shorter side, which leaves less for a manager or coach to go on when trying to understand your reasoning.`,
  "reflective-capacity": (score) =>
    `At ${score}/100, Reflective Capacity is the area with the most room to grow from this attempt. Your learning responses were relatively brief, which may mean there's more insight available from this exercise than what's been captured so far.`,
};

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
  const verdictText = buildVerdict(scoreData, guidance, judgment, band);
  const dosDonts = buildDosAndDonts(guidance, judgment, dimensionScores);
  const developmentActions = growthDim ? ACTION_PLANS[growthDim.key] : FALLBACK_ACTIONS;
  const developmentPlanLabel = growthDim ? growthDim.label : "Completing the exercise";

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
    const commentary = caseCommentary(c.choice, c.name, c.justification);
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
                {trendSentence(p1Pace.trend, "Phase 1")} {orientationSentence(p1Pace, "Phase 1")}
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
                {trendSentence(p2Pace.trend, "Phase 2")} {orientationSentence(p2Pace, "Phase 2")}{" "}
                {phaseContrastSentence(p1Pace, p2Pace)}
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
              <p style={{ fontSize: "12px", color: "#1e3a8a", lineHeight: 1.6, margin: 0 }}>
                {guidance.profile === "incomplete" ? (
                  "One or both timed phases weren't completed, so a speed-based guidance-response profile can't be computed from this attempt."
                ) : (
                  <>
                    Phase 2 was {guidance.speedImprovementPct !== null ? `${Math.abs(guidance.speedImprovementPct)}% ` : ""}
                    {scoreData.diffSecs >= 0 ? "faster" : "slower"} than Phase 1 —{" "}
                    {Math.abs(scoreData.diffSecs) <= band
                      ? `within the exercise's own ${band}-second threshold for a meaningful difference, so the two phases read as comparable.`
                      : `outside the exercise's own ${band}-second threshold for a meaningful difference.`}
                    {guidance.consistencyDeltaPct !== null && (
                      <>
                        {" "}
                        Your pace was also about {Math.abs(guidance.consistencyDeltaPct)}%{" "}
                        {guidance.consistencyDeltaPct > 0 ? "steadier" : "less steady"} in Phase 2 than Phase 1.
                      </>
                    )}
                  </>
                )}
              </p>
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
                      {DIMENSION_STRENGTH_COPY[strengthDim.key](strengthDim.score)}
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
                      {DIMENSION_GROWTH_COPY[growthDim.key](growthDim.score)}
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
              <p style={{ fontSize: "10.5px", color: "#64748b", margin: 0 }}>
                Three actions tied to {developmentPlanLabel} — the dimension with the most room to grow from this attempt.
              </p>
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
                      {a.why}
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
