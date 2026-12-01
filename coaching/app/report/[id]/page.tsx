import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";

import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { PaceChartSvg } from "@/components/coaching/PaceChartSvg";
import { DimensionRadarChart } from "@/components/coaching/DimensionRadarChart";
import { BoardProgressSvg } from "@/components/coaching/BoardProgressSvg";
import { ReportPaginator, ReportItem } from "@/components/report/paginator/ReportPaginator";

import { CASES, LEARNING_SECTIONS, CaseChoice } from "@/lib/coaching/content";
import { CoachingScoreResult } from "@/lib/coaching/scoring";
import {
  computePaceMetrics,
  computeGuidanceResponse,
  computeJudgmentProfile,
  computeDimensionScores,
  DimensionScore,
} from "@/lib/coaching/insights";
import { seedFromId } from "@/lib/coaching/narrativeEngine";
import { wordCount, isCopyOfReference, isDegenerateResponseSet } from "@/lib/coaching/textQuality";
import { evaluateCase, CaseEvaluation } from "@/lib/coaching/caseEvaluation";
import { evaluateReflectionSection, ReflectionSectionEvaluation, SectionKey } from "@/lib/coaching/reflectionEvaluation";
import { buildReportModel, CaseItem, LearningItem, Fact } from "@/lib/coaching/reportModel";

import { ReportToolbar } from "./ReportToolbar";
import { ReportToc, TocEntry } from "./ReportToc";
import { ClosingPage } from "./ClosingPage";
import { SuitePage } from "./SuitePage";
import styles from "./report.module.css";

const TOOL_NAME = "Coaching: Telling vs Coaching";

interface PageProps {
  params: Promise<{ id: string }>;
}

export interface ReportProfileInput {
  full_name: string;
  organization?: string | null;
  designation?: string | null;
}

export interface ReportAssessmentInput {
  id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  scores: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  answers: Record<string, any> | null;
  completed_at?: string | null;
  created_at?: string | null;
}

export default async function ReportPage({ params }: PageProps) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const [profileRes, assessmentRes] = await Promise.all([
    supabase.from("profiles").select("full_name, organization, designation").eq("id", user.id).maybeSingle(),
    supabase
      .from("assessment_coaching")
      .select("id, user_id, status, completed_at, scores, dominant_styles, answers, created_at")
      .eq("id", id)
      .eq("user_id", user.id)
      .single(),
  ]);

  const profile = profileRes.data;
  if (!profile) redirect("/onboarding");

  const { data: assessment, error } = assessmentRes;
  if (error || !assessment) notFound();
  if (assessment.status !== "completed") redirect("/dashboard");

  return <ReportDocument assessment={assessment} profile={profile} />;
}

/* ===========================================================================
   Document
   ========================================================================= */

export function ReportDocument({
  assessment,
  profile,
}: {
  assessment: ReportAssessmentInput;
  profile: ReportProfileInput;
}) {
  const seed = seedFromId(assessment.id);
  const scoreData = (assessment.scores || {}) as CoachingScoreResult;

  const p1Found = scoreData.p1Found ?? (scoreData.p1Complete ? 60 : 0);
  const p2Found = scoreData.p2Found ?? (scoreData.p2Complete ? 60 : 0);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawAnswers = (assessment.answers || {}) as Record<string, any>;
  const p1FoundTimes = (rawAnswers.phase1?.foundTimes as number[] | undefined) || null;
  const p2FoundTimes = (rawAnswers.phase2?.foundTimes as number[] | undefined) || null;

  const savedCases = scoreData.cases || {};
  const caseItems: CaseItem[] = CASES.map((c) => {
    const entry = savedCases[String(c.id)] || savedCases[c.id] || {};
    const choice = (entry.choice || "c") as CaseChoice;
    return {
      id: c.id,
      name: c.name,
      text: c.text,
      choice,
      label: entry.label || (choice === "c" ? "Coaching" : choice === "s" ? "Counseling" : "Both"),
      justification: entry.justification || "",
    };
  });

  const rawLearning = rawAnswers.learning || {};
  const learningItems: LearningItem[] = LEARNING_SECTIONS.map((sec) => {
    const list = rawLearning[sec.key] || [];
    return { key: sec.key, title: sec.title, responses: [list[0] || "", list[1] || "", list[2] || ""] };
  });

  const completionDate = assessment.completed_at || assessment.created_at || new Date().toISOString();
  const formattedDate = new Date(completionDate).toLocaleDateString("en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  /* ---- measurement layer ------------------------------------------------ */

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

  const allJustifications = caseItems.map((c) => ({ caseId: c.id, text: c.justification }));
  const caseEvaluations: CaseEvaluation[] = caseItems.map((c) =>
    evaluateCase(c.id, c.name, c.choice, c.label, c.justification, c.text, seed, allJustifications)
  );

  const allLearningTexts = learningItems.flatMap((sec) =>
    sec.responses.map((text) => ({ key: sec.key as SectionKey, text }))
  );
  const reflectionEvaluations: ReflectionSectionEvaluation[] = learningItems.map((sec) =>
    evaluateReflectionSection(sec.key, sec.responses, allLearningTexts, seed)
  );

  const avgJustificationWords =
    caseItems.reduce((sum, c) => sum + wordCount(c.justification), 0) / Math.max(1, caseItems.length);
  const allLearningResponses = learningItems.flatMap((s) => s.responses);
  const avgLearningWords =
    allLearningResponses.reduce((sum, r) => sum + wordCount(r), 0) / Math.max(1, allLearningResponses.length);

  const justificationIssue = caseItems.some((c) => isCopyOfReference(c.justification, c.text))
    ? "Justifications repeat the scenario text rather than the participant's reasoning."
    : isDegenerateResponseSet(caseItems.map((c) => c.justification))
    ? "The same text was reused across several case justifications."
    : null;
  const learningIssue = isDegenerateResponseSet(allLearningResponses)
    ? "The same text was reused across several reflection responses."
    : null;

  const dimensions = computeDimensionScores({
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
    justificationIssue,
    learningIssue,
  });

  const model = buildReportModel({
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
    justificationIssue,
    learningIssue,
  });

  const hasPaceData =
    (Array.isArray(p1FoundTimes) && p1FoundTimes.length > 1) ||
    (Array.isArray(p2FoundTimes) && p2FoundTimes.length > 1);

  const tocEntries: TocEntry[] = [
    { part: "—", title: "Our Psychometric Tool Suite", note: "The nine Infopace exercises, and where this one sits", sectionId: "suite" },
    { part: "01", title: "What this attempt shows", note: "The headline finding, the numbers behind it, and where to start", sectionId: "summary" },
    { part: "02", title: "Your five-dimension profile", note: "Each dimension next to the evidence that produced it", sectionId: "profile" },
    { part: "03", title: "How this exercise works", note: "What the number board measures, and what it deliberately does not", sectionId: "method" },
    { part: "04", title: "Evidence: the two runs", note: "Unguided against guided, pace by pace", sectionId: "runs" },
    { part: "05", title: "The five decisions", note: "Your choices and your reasoning, case by case", sectionId: "decisions" },
    { part: "06", title: "Your reflection", note: "Every response as written, with what would make it more useful", sectionId: "reflection" },
    { part: "07", title: "Strengths and growth edges", note: "What the attempt supports claiming, and what it does not", sectionId: "strengths" },
    { part: "08", title: "Do's and don'ts", note: "Drawn from your own pattern, not from general advice", sectionId: "dosdonts" },
    { part: "09", title: "The next ninety days", note: "Three moves, each with a test for whether it happened", sectionId: "plan" },
    { part: "10", title: "Discussion guide", note: "Five questions for a coach, manager or facilitator", sectionId: "discussion" },
    { part: "11", title: "What this report cannot tell you", note: "The honest limits of a fifteen-minute exercise", sectionId: "limits" },
  ];

  /* ---- document assembly ------------------------------------------------ */

  const items: ReportItem[] = [];

  // --- Cover -------------------------------------------------------------
  items.push({
    kind: "page",
    id: "cover",
    bare: true,
    node: (
      <section className={`report-page ${styles.cover}`}>
        <div className={styles.coverGrid} />
        <div className={styles.coverGlow} />

        <div className={styles.coverTop}>
          <InfopaceLogo height={38} width={89} pill />
          <div className={`${styles.coverEyebrow} mono`}>Psychometric exercise report</div>
          <h1 className={`${styles.coverTitle} serif`}>
            Coaching:
            <span className={styles.coverTitleAccent}>Telling vs Coaching</span>
          </h1>
          <p className={styles.coverLede}>
            A record of one fifteen-minute attempt: two runs at the same task, five workplace decisions,
            and nine written reflections — read back against what each of them can actually support.
          </p>
        </div>

        <div className={styles.coverMid}>
          <div className={styles.coverHairline} />
          <div className={styles.coverMetaGrid}>
            <div>
              <div className={`${styles.coverMetaLabel} mono`}>Prepared for</div>
              <div className={styles.coverMetaValue}>{profile.full_name}</div>
            </div>
            <div>
              <div className={`${styles.coverMetaLabel} mono`}>Completed</div>
              <div className={styles.coverMetaValue}>{formattedDate}</div>
            </div>
            <div>
              <div className={`${styles.coverMetaLabel} mono`}>Organisation</div>
              <div className={styles.coverMetaValue}>{profile.organization || "—"}</div>
            </div>
            <div>
              <div className={`${styles.coverMetaLabel} mono`}>Role</div>
              <div className={styles.coverMetaValue}>{profile.designation || "—"}</div>
            </div>
          </div>
        </div>

        <div className={styles.coverBottom}>
          <div className={styles.coverHairline} />
          <div className={styles.coverFootRow}>
            <div className={styles.coverFootNote}>
              Issued by Infopace Management Pvt. Ltd. Scored against this attempt alone — no norm group,
              no percentile, no comparison to any other participant.
            </div>
            <div className={`${styles.coverYear} mono`}>{new Date(completionDate).getFullYear()}</div>
          </div>
        </div>
      </section>
    ),
  });

  // --- Page 2: preserved tool-suite page ---------------------------------
  items.push({
    kind: "page",
    id: "suite",
    bare: true,
    sectionId: "suite",
    node: <SuitePage toolName={TOOL_NAME} />,
  });

  // --- Contents ----------------------------------------------------------
  items.push({
    kind: "page",
    id: "contents",
    node: (
      <div>
        <SectionHead
          part="Contents"
          title="What is in this report"
          standfirst="Twelve parts. The first tells you what the attempt shows; the rest show their working. Page numbers are generated from the finished layout, so they are exact."
        />
        <ReportToc entries={tocEntries} />

        <div style={{ marginTop: "16px" }} className={`${styles.callout} ${styles.calloutInfo}`}>
          <div className={styles.calloutLabel}>How to read it</div>
          <div className={styles.calloutText}>
            Every claim in this report is followed by the number or the sentence that produced it. Where the data
            could not support a claim, the report says so instead of estimating — a blank here means a blank in the
            attempt, and that is itself worth knowing. Nothing is compared against other people: the only benchmark
            used anywhere is this exercise&apos;s own ten-per-cent band, applied to your two runs.
          </div>
        </div>
      </div>
    ),
    sectionId: "contents",
  });

  // --- 01 Executive summary ---------------------------------------------
  items.push({
    kind: "page",
    id: "summary",
    sectionId: "summary",
    node: (
      <div>
        <SectionHead
          part="Part 01"
          title="What this attempt shows"
          standfirst={`${profile.full_name}${profile.designation ? ` · ${profile.designation}` : ""}${
            profile.organization ? ` · ${profile.organization}` : ""
          } · completed ${formattedDate}`}
        />

        <div className={styles.headline}>
          <div className={`${styles.headlineLabel} mono`}>The finding</div>
          <div className={`${styles.headlineClaim} serif`}>{model.headline.claim}</div>
          <div className={styles.headlineSupport}>{model.headline.support}</div>
        </div>

        <div style={{ marginTop: "12px" }} className={`${styles.tiles} ${styles.tiles4}`}>
          {model.facts.map((f) => (
            <TileBox key={f.label} fact={f} />
          ))}
        </div>

        <div style={{ marginTop: "14px" }}>
          <div className={`${styles.eyebrow} mono`}>The three things worth knowing</div>
          <div style={{ marginTop: "8px" }} className={styles.findings}>
            {model.findings.map((f, i) => (
              <div
                key={i}
                className={`${styles.finding} ${
                  f.tone === "warn" ? styles.findingWarn : f.tone === "good" ? styles.findingGood : ""
                }`}
              >
                <span className={`${styles.findingNum} mono`}>{i + 1}</span>
                <span>
                  <div className={styles.findingClaim}>{f.claim}</div>
                  <div className={styles.findingEvidence}>{f.evidence}</div>
                  <div className={`${styles.findingRef} mono`}>Shown in full · {f.ref}</div>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginTop: "14px" }} className={`${styles.split} ${styles.split2of3}`}>
          <div className={`${styles.callout} ${styles.calloutGood}`}>
            <div className={styles.calloutLabel}>Start here · {model.firstMove.by}</div>
            <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#124f3f", lineHeight: 1.4, marginBottom: "5px" }}>
              {model.firstMove.action}
            </div>
            <div className={styles.calloutText}>{model.firstMove.why}</div>
          </div>

          <div className={styles.panel}>
            <div className={styles.panelLabel}>Confidence in this read</div>
            <div style={{ fontSize: "17px", fontWeight: 700, color: "#0b1b33", marginBottom: "5px" }}>
              {model.confidence.level}
            </div>
            <div className={styles.bodyTight}>{model.confidence.reason}</div>
          </div>
        </div>
      </div>
    ),
  });

  // --- 02 Dimension profile ---------------------------------------------
  items.push({
    kind: "page",
    id: "profile",
    sectionId: "profile",
    node: (
      <div>
        <SectionHead
          part="Part 02"
          title="Your five-dimension profile"
          standfirst="Five readings, each from a different part of the attempt. A dimension with no reliable input is shown as unavailable rather than plotted at zero — the two mean very different things."
        />

        <div className={`${styles.split} ${styles.split1of2}`}>
          <div className={styles.chartFrame} style={{ display: "flex", justifyContent: "center", paddingTop: "12px" }}>
            <DimensionRadarChart
              dimensions={dimensions.map((d) => ({ key: d.key, label: d.label, score: d.score }))}
              size={212}
              accent="#1a56db"
            />
          </div>

          <div>
            {dimensions.map((d) => (
              <div className={styles.dimRow} key={d.key}>
                <span className={styles.dimLabel}>{d.label}</span>
                <span className={styles.dimTrack}>
                  <span
                    className={`${styles.dimFill} ${d.score === null ? styles.dimFillMuted : ""}`}
                    style={{ width: `${d.score ?? 0}%` }}
                  />
                </span>
                {d.score === null ? (
                  <span className={`${styles.dimScoreNa} mono`}>n/a</span>
                ) : (
                  <span className={`${styles.dimScore} mono`}>{d.score}</span>
                )}
                <span className={`${styles.dimBand} ${bandClass(d.band)}`}>{d.band || "No data"}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.rule} />

        <div className={`${styles.eyebrow} mono`}>What each one is measured from</div>
        <div style={{ marginTop: "9px" }} className={styles.kvGrid}>
          {dimensions.map((d) => (
            <DimensionSource key={d.key} dim={d} />
          ))}
        </div>

        <div style={{ marginTop: "14px" }} className={`${styles.callout} ${styles.calloutWarn}`}>
          <div className={styles.calloutLabel}>Read these as instrument readings, not as grades</div>
          <div className={styles.calloutText}>
            Three of the five are timings and rhythms from a visual-search task; two are counts over free text. None of
            them measures management ability. They are useful in exactly one way — as a record of what this attempt did,
            against which the next attempt can be compared.
          </div>
        </div>
      </div>
    ),
  });

  // --- 03 Method ---------------------------------------------------------
  items.push({
    kind: "page",
    id: "method",
    sectionId: "method",
    node: (
      <div>
        <SectionHead
          part="Part 03"
          title="How this exercise works"
          standfirst="The design is deliberately plain, which is what makes the result legible: one task, done twice, with exactly one thing changed between the runs."
        />

        <div className={`${styles.split} ${styles.split2}`}>
          <div className={styles.panel}>
            <div className={styles.panelLabel}>Run one · Telling</div>
            <div className={styles.body}>
              Sixty numbered circles, scattered at fixed positions. Find them in order, 1 to 60, with nothing
              highlighted and no feedback beyond a number accepting your click. Every find costs a full search of the
              board. This is what work feels like when someone knows the goal and nothing else.
            </div>
          </div>
          <div className={styles.panel}>
            <div className={styles.panelLabel}>Run two · Coaching</div>
            <div className={styles.body}>
              The identical board, in the identical positions — but the number you need next pulses. The search cost
              drops to nothing and what remains is execution. This is what the same work feels like with direction
              available at the moment it is needed.
            </div>
          </div>
        </div>

        <div style={{ marginTop: "12px" }} className={`${styles.callout} ${styles.calloutInfo}`}>
          <div className={styles.calloutLabel}>Why the positions never change</div>
          <div className={styles.calloutText}>
            Randomising the board between runs would make the second run a different task, and the comparison would
            measure luck. Keeping it fixed means the only variable between your two times is the presence of guidance —
            which is the entire point. It also means the second run carries a learning advantage, and the report treats
            the gap between the runs as the combined effect of guidance and familiarity, not of guidance alone.
          </div>
        </div>

        <div className={styles.rule} />

        <div className={`${styles.eyebrow} mono`}>The three things the exercise captures</div>
        <div style={{ marginTop: "9px" }} className={styles.kvGrid}>
          <span className={styles.kvKey}>Timing</span>
          <span className={styles.kvVal}>
            Every find is timestamped, so the record holds not only how long each run took but the interval between
            consecutive finds — enough to see where you sped up, stalled, or held an even rhythm.
          </span>
          <span className={styles.kvKey}>Judgment</span>
          <span className={styles.kvVal}>
            Five workplace scenarios, each classified as coaching, counseling or both, with a written justification. No
            scenario has a correct answer; the justification is the part that can be examined.
          </span>
          <span className={styles.kvKey}>Reflection</span>
          <span className={styles.kvVal}>
            Three sections — what you learned, what you will keep doing, what you will stop doing — up to three
            responses each. This is the step that decides whether the experience becomes a change in behaviour.
          </span>
        </div>

        <div style={{ marginTop: "12px" }} className={`${styles.callout}`}>
          <div className={styles.calloutLabel}>What it is not</div>
          <div className={styles.calloutText}>
            Not a test of intelligence, management skill, or suitability for a role. Not normed against a population.
            Not marked by a human or by a language model — the written work is assessed by pattern rules that can see
            whether a consideration was raised, and cannot see whether raising it was wise.
          </div>
        </div>
      </div>
    ),
  });

  // --- 04 The two runs ---------------------------------------------------
  items.push({
    kind: "flow",
    id: "runs-head",
    startsPage: true,
    sectionId: "runs",
    keepWithNext: true,
    node: (
      <SectionHead
        part="Part 04"
        title="Evidence: the two runs"
        standfirst="The same sixty targets, twice. What follows is each run on its own terms, then what the difference between them is worth."
      />
    ),
  });

  for (const read of model.phaseRead) {
    items.push({
      kind: "flow",
      id: `phase-${read.phase}`,
      node: (
        <div className={styles.card}>
          <div className={styles.cardHead}>
            <div className={styles.cardHeadLeft}>
              <span className={`${styles.cardIndex} mono`}>{read.phase}</span>
              <span className={styles.cardTitle}>
                {read.phase === 1 ? "Telling — no guidance" : "Coaching — the next number pulses"}
              </span>
            </div>
            <span className={`${styles.chip} ${read.verdict.startsWith("Stopped") ? styles.chipAmber : styles.chipGreen}`}>
              <span className={styles.chipDot} />
              {read.verdict}
            </span>
          </div>
          <div className={styles.cardBody}>
            <div className={`${styles.tiles} ${styles.tiles4}`} style={{ marginBottom: "10px" }}>
              {read.stats.map((s) => (
                <div className={styles.tile} key={s.label}>
                  <span className={`${styles.tileLabel} mono`}>{s.label}</span>
                  <span className={`${styles.tileValueSm} mono`}>{s.value}</span>
                  <span className={styles.tileNote}>{s.note}</span>
                </div>
              ))}
            </div>
            <p className={styles.body}>{read.detail}</p>
          </div>
        </div>
      ),
    });
  }

  if (hasPaceData) {
    items.push({
      kind: "flow",
      id: "pace-chart",
      node: (
        <div className={styles.chartFrame}>
          <div className={`${styles.panelLabel}`} style={{ marginBottom: "2px" }}>
            Time to each find, both runs overlaid
          </div>
          <PaceChartSvg
            p1FoundTimes={p1FoundTimes}
            p2FoundTimes={p2FoundTimes}
            p1Secs={scoreData.p1Secs}
            p2Secs={scoreData.p2Secs}
            p1Complete={scoreData.p1Complete}
            p2Complete={scoreData.p2Complete}
            p1Formatted={scoreData.p1Formatted}
            p2Formatted={scoreData.p2Formatted}
            width={660}
            height={210}
          />
        </div>
      ),
    });
  }

  items.push({
    kind: "flow",
    id: "transfer",
    node: (
      <div className={`${styles.callout} ${styles.calloutInfo}`}>
        <div className={styles.calloutLabel}>What the difference is worth</div>
        <div style={{ fontSize: "14px", fontWeight: 700, color: "#0b1b33", lineHeight: 1.35, marginBottom: "6px" }}>
          {model.transferRead.claim}
        </div>
        <div className={styles.calloutText}>{model.transferRead.detail}</div>
      </div>
    ),
  });

  items.push({
    kind: "flow",
    id: "runs-board",
    node: (
      <div className={styles.card}>
        <div className={styles.cardBody}>
          <div className={`${styles.eyebrow} mono`}>How far each run got</div>
          <p className={styles.bodyTight} style={{ marginTop: "5px", marginBottom: "9px" }}>
            The same sixty positions in both runs. Filled circles were reached; the dotted line traces the route
            taken through them.
          </p>
          <div className={`${styles.split} ${styles.split2}`}>
            <div className={styles.panel}>
              <div className={styles.panelLabel}>
                Run 1 · Telling — {p1Found}/60
              </div>
              <BoardProgressSvg found={p1Found} accent="#64748b" />
            </div>
            <div className={styles.panel}>
              <div className={styles.panelLabel}>
                Run 2 · Coaching — {p2Found}/60
              </div>
              <BoardProgressSvg found={p2Found} accent="#1a56db" />
            </div>
          </div>
        </div>
      </div>
    ),
  });

  items.push({
    kind: "flow",
    id: "runs-method",
    node: (
      <div className={styles.card}>
        <div className={styles.cardBody}>
          <div className={`${styles.eyebrow} mono`}>How to read the four numbers above</div>
          <div style={{ marginTop: "9px" }} className={styles.kvGrid}>
            <span className={styles.kvKey}>Result</span>
            <span className={styles.kvVal}>
              The finishing time, or how far the run got before the shared fifteen-minute clock expired. A run that
              did not finish has no time, and no time means no comparison.
            </span>
            <span className={styles.kvKey}>Avg find-to-find</span>
            <span className={styles.kvVal}>
              Mean seconds between consecutive finds. In Run 1 this is mostly search cost; in Run 2, with the next
              number pulsing, it is close to pure reaction and movement.
            </span>
            <span className={styles.kvKey}>First find</span>
            <span className={styles.kvVal}>
              Time to the number 1. This is orientation rather than performance — how long it took to take in a board
              that had not been seen before.
            </span>
            <span className={styles.kvKey}>Rhythm</span>
            <span className={styles.kvVal}>
              Whether the intervals shortened, lengthened or held steady, plus their scatter. Speeding up usually
              means a scanning method was found partway through; slowing usually means fatigue.
            </span>
            <span className={styles.kvKey}>Faster or the same</span>
            <span className={styles.kvVal}>
              Two times count as different only when they differ by more than ten per cent of Run 1, or ten seconds,
              whichever is larger. Inside that band the runs are reported as comparable rather than one being called
              the winner on noise.
            </span>
          </div>
        </div>
      </div>
    ),
  });

  // --- 05 The five decisions --------------------------------------------
  items.push({
    kind: "flow",
    id: "decisions-head",
    startsPage: true,
    sectionId: "decisions",
    keepWithNext: true,
    node: (
      <SectionHead
        part="Part 05"
        title="The five decisions"
        standfirst="Five situations, each asking the same question: does this call for building capability, addressing a problem, or both? None of them has a correct answer. What is examined here is the reasoning."
      />
    ),
  });

  items.push({
    kind: "flow",
    id: "decisions-overview",
    node: (
      <div className={styles.card}>
        <div className={styles.cardBody}>
          <div style={{ fontSize: "14px", fontWeight: 700, color: "#0b1b33", lineHeight: 1.35 }}>
            {model.decisionRead.claim}
          </div>
          <p className={styles.body} style={{ marginTop: "6px" }}>
            {model.decisionRead.detail}
          </p>

          {/* A compact count row rather than three stat tiles: the tiles cost
              about 60px of height, which was the difference between the first
              case fitting on this page and being pushed to the next. */}
          <div className={styles.countRow}>
            {[
              { label: "Coaching", n: judgment.nCoach, note: "build capability", on: judgment.nCoach >= 3 },
              { label: "Counseling", n: judgment.nCounsel, note: "address an issue", on: judgment.nCounsel >= 3 },
              { label: "Both", n: judgment.nBoth, note: "held together", on: judgment.nBoth >= 2 },
            ].map((x) => (
              <span key={x.label} className={`${styles.countChip} ${x.on ? styles.countChipOn : ""}`}>
                <span className={`${styles.countNum} mono`}>{x.n}</span>
                <span className={styles.countLabel}>{x.label}</span>
                <span className={styles.countNote}>{x.note}</span>
              </span>
            ))}
          </div>

          {model.decisionRead.flags.length > 0 && (
            <div className={`${styles.callout} ${styles.calloutWarn}`} style={{ marginTop: "10px" }}>
              <div className={styles.calloutLabel}>Worth re-checking</div>
              <ul className={styles.bullets}>
                {model.decisionRead.flags.map((f, i) => (
                  <li className={styles.bullet} key={i}>
                    <span className={`${styles.bulletMark} ${styles.bulletMarkWarn}`} />
                    <span className={styles.calloutText}>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    ),
  });

  // A case card measures about 760px, so one never shares the opening page
  // with the part heading. Rather than leave that page a third full, it
  // carries the map of all five cases and the key to how each is assessed --
  // both of which belong before the detail rather than after it.
  items.push({
    kind: "flow",
    id: "decisions-glance",
    node: (
      <div className={styles.card}>
        <div className={styles.cardBody}>
          <div className={`${styles.eyebrow} mono`}>The five situations at a glance</div>
          <div className={styles.glanceHead}>
            <span>Case</span>
            <span>What the situation is</span>
            <span>Your call</span>
          </div>
          {caseItems.map((c, i) => (
            <div className={styles.glanceRow} key={c.id}>
              <span>
                <span className={`${styles.glanceNum} mono`}>{c.id}</span>
                <span className={styles.glanceName}>{c.name}</span>
              </span>
              <span className={styles.glanceWhat}>{caseAngle(c.id)}</span>
              <span className={`${styles.chip} ${choiceChipClass(c.choice)}`} style={{ justifySelf: "end" }}>
                <span className={styles.chipDot} />
                {c.label}
              </span>
              {caseEvaluations[i].evaluable ? null : (
                <span className={styles.glanceFlag}>Written reasoning could not be read for this case</span>
              )}
            </div>
          ))}
        </div>
      </div>
    ),
  });

  items.push({
    kind: "flow",
    id: "decisions-key",
    node: (
      <div className={styles.card}>
        <div className={styles.cardBody}>
          <div className={`${styles.eyebrow} mono`}>How each case on the following pages is assessed</div>
          <p className={styles.bodyTight} style={{ marginTop: "5px", marginBottom: "9px" }}>
            Each scenario turns on three considerations. Your justification is checked against them one by one, and
            the marks mean exactly this and nothing more:
          </p>
          <div className={`${styles.split} ${styles.split3}`}>
            <div className={styles.panel}>
              <span className={`${styles.checkStatus} ${styles.statusYes} mono`}>Covered</span>
              <div className={styles.bodyTight} style={{ marginTop: "7px" }}>
                The consideration is engaged with somewhere in what you wrote, and the matching words are quoted back
                so you can check the call.
              </div>
            </div>
            <div className={styles.panel}>
              <span className={`${styles.checkStatus} ${styles.statusPartial} mono`}>Partial</span>
              <div className={styles.bodyTight} style={{ marginTop: "7px" }}>
                One half of a two-sided consideration appears and the other does not — most often a strength named
                without its impact, or the reverse.
              </div>
            </div>
            <div className={styles.panel}>
              <span className={`${styles.checkStatus} ${styles.statusNo} mono`}>Missing</span>
              <div className={styles.bodyTight} style={{ marginTop: "7px" }}>
                Nothing in the response touches it. This is not a wrong answer — it is a part of the situation the
                reasoning did not reach.
              </div>
            </div>
          </div>
          <div className={`${styles.callout} ${styles.calloutWarn}`} style={{ marginTop: "10px" }}>
            <div className={styles.calloutLabel}>What is never assessed</div>
            <div className={styles.calloutText}>
              Whether Coaching, Counseling or Both was the right letter. None of the five cases has a correct answer,
              and the marks above say nothing about the choice itself — only about what the reasoning for it covered.
            </div>
          </div>
        </div>
      </div>
    ),
  });

  // One card per case, indivisible. Splitting a case across a page boundary
  // put the scenario and the response on one page and the assessment of it
  // on the next, under a "continued" strip -- which left the first page half
  // empty and separated the evidence from the judgement on it.
  caseItems.forEach((c, idx) => {
    const ev = caseEvaluations[idx];

    items.push({
      kind: "flow",
      id: `case-${c.id}`,
      node: (
        <div className={styles.card}>
          <div className={styles.cardHead}>
            <div className={styles.cardHeadLeft}>
              <span className={`${styles.cardIndex} mono`}>{c.id}</span>
              <span>
                <span className={styles.cardTitle}>{c.name}</span>
                <div className={styles.cardSub}>{caseAngle(c.id)}</div>
              </span>
            </div>
            <span className={`${styles.chip} ${choiceChipClass(c.choice)}`}>
              <span className={styles.chipDot} />
              {c.label}
            </span>
          </div>

          <div className={styles.cardBody}>
            <p className={styles.bodyTight} style={{ color: "#64748b" }}>
              {c.text}
            </p>

            <div className={styles.rule} />

            <div className={styles.quoteLabel}>Your justification, as written</div>
            {c.justification.trim() ? (
              <p className={styles.quote}>{c.justification.trim()}</p>
            ) : (
              <p className={styles.quoteEmpty}>No justification was recorded for this case.</p>
            )}

            {!ev.evaluable && ev.evaluabilityNote && (
              <div className={`${styles.callout} ${styles.calloutWarn}`} style={{ marginTop: "10px" }}>
                <div className={styles.calloutLabel}>Why this cannot be evaluated</div>
                <div className={styles.calloutText}>{ev.evaluabilityNote}</div>
              </div>
            )}

            {ev.evaluable && (
              <p className={styles.body} style={{ marginTop: "9px" }}>
                {ev.reasoningAnalysis}
              </p>
            )}

            {ev.evaluable && ev.criteria.length > 0 && (
              <div className={styles.panel} style={{ marginTop: "10px", background: "#fbfcfe" }}>
                <div className={styles.panelLabel}>
                  What this scenario turns on — {ev.criteria.filter((x) => x.status === "addressed").length} of{" "}
                  {ev.criteria.length} addressed
                </div>
                {ev.criteria.map((crit) => (
                  <div className={styles.checkRow} key={crit.id}>
                    <span>
                      <div className={styles.checkQ}>{crit.question}</div>
                      <div className={styles.checkNote}>
                        {crit.status === "addressed" ? crit.note : crit.whyMatters}
                      </div>
                    </span>
                    <span className={`${styles.checkStatus} ${statusClass(crit.status)} mono`}>
                      {crit.status === "addressed" ? "Covered" : crit.status === "partial" ? "Partial" : "Missing"}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className={`${styles.split} ${styles.split2}`} style={{ marginTop: "10px" }}>
              <div className={`${styles.callout} ${styles.calloutInfo}`}>
                <div className={styles.calloutLabel}>Assessment</div>
                <div className={styles.calloutText}>{ev.verdict}</div>
                <div className={styles.calloutLabel} style={{ marginTop: "8px" }}>
                  Carry forward
                </div>
                <div className={styles.calloutText}>{ev.takeaway}</div>
              </div>
              <div className={styles.callout}>
                <div className={styles.calloutLabel}>One way it could sound — illustrative, not your words</div>
                <div className={styles.calloutText} style={{ fontStyle: "italic" }}>
                  {ev.betterApproach}
                </div>
              </div>
            </div>
          </div>
        </div>
      ),
    });
  });

  // --- 06 Reflection ------------------------------------------------------
  items.push({
    kind: "flow",
    id: "reflection-head",
    startsPage: true,
    sectionId: "reflection",
    keepWithNext: true,
    node: (
      <div>
        <SectionHead
          part="Part 06"
          title="Your reflection"
          standfirst="Every response exactly as you wrote it, with what it points to and what a more usable version would name."
        />
        <div className={`${styles.callout} ${styles.calloutInfo}`}>
          <div className={styles.calloutLabel}>Summary</div>
          <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#1e3a6b", marginBottom: "4px" }}>
            {model.reflectionRead.claim}
          </div>
          <div className={styles.calloutText}>{model.reflectionRead.detail}</div>
        </div>
      </div>
    ),
  });

  learningItems.forEach((sec, idx) => {
    const ev = reflectionEvaluations[idx];
    const filled = sec.responses.filter((r) => r.trim());

    items.push({
      kind: "flow",
      id: `reflection-${sec.key}`,
      node: (
        <div className={styles.card}>
          <div className={styles.cardHead}>
            <div className={styles.cardHeadLeft}>
              <span className={`${styles.cardIndex} mono`}>{idx + 1}</span>
              <span className={styles.cardTitle}>{sec.title}</span>
            </div>
            <span
              className={`${styles.chip} ${
                !ev.evaluable
                  ? styles.chipAmber
                  : ev.specificity === "specific"
                  ? styles.chipGreen
                  : ev.specificity === "mixed"
                  ? styles.chipBlue
                  : styles.chipSlate
              }`}
            >
              <span className={styles.chipDot} />
              {!ev.evaluable ? "Not evaluable" : ev.specificity === "specific" ? "Actionable" : ev.specificity === "mixed" ? "Part actionable" : "General"}
            </span>
          </div>

          <div className={styles.cardBody}>
            {filled.length === 0 ? (
              <p className={styles.quoteEmpty}>No responses were recorded in this section.</p>
            ) : (
              <div className={styles.stack8}>
                {filled.map((r, i) => (
                  <div key={i} style={{ display: "grid", gridTemplateColumns: "16px 1fr", columnGap: "9px" }}>
                    <span className={`${styles.tocPart} mono`} style={{ marginTop: "2px" }}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <p className={styles.quote}>{r.trim()}</p>
                  </div>
                ))}
              </div>
            )}

            {ev.evaluable ? (
              <>
                <div className={styles.rule} />
                <div className={styles.kvGrid}>
                  <span className={styles.kvKey}>What it points to</span>
                  <span className={styles.kvVal}>{ev.interpretation}</span>
                  <span className={styles.kvKey}>How usable it is</span>
                  <span className={styles.kvVal}>{ev.specificityNote}</span>
                </div>
                <div className={`${styles.callout} ${styles.calloutGood}`} style={{ marginTop: "9px" }}>
                  <div className={styles.calloutLabel}>Next step</div>
                  <div className={styles.calloutText}>{ev.recommendation}</div>
                </div>
              </>
            ) : (
              <div className={`${styles.callout} ${styles.calloutWarn}`} style={{ marginTop: "10px" }}>
                <div className={styles.calloutLabel}>Why this cannot be evaluated</div>
                <div className={styles.calloutText}>{ev.evaluabilityNote}</div>
              </div>
            )}
          </div>
        </div>
      ),
    });
  });

  items.push({
    kind: "flow",
    id: "reflection-legend",
    // Compressed to a single row: at panel height this legend cost enough
    // of the opening page that the first section card no longer fitted
    // beneath it, which is what left this Part's middle page half empty.
    node: (
      <div className={styles.legendRow}>
        <span className={`${styles.eyebrow} mono`}>Section labels</span>
        {[
          { cls: styles.chipGreen, name: "Actionable", text: "every response names a behaviour someone else could notice" },
          { cls: styles.chipBlue, name: "Part actionable", text: "some concrete, some still at the level of intention" },
          { cls: styles.chipSlate, name: "General", text: "a direction rather than a step" },
        ].map((x) => (
          <span className={styles.legendItem} key={x.name}>
            <span className={`${styles.chip} ${x.cls}`}>
              <span className={styles.chipDot} />
              {x.name}
            </span>
            <span className={styles.legendText}>{x.text}</span>
          </span>
        ))}
      </div>
    ),
  });

  // --- 07 Strengths and growth -------------------------------------------
  items.push({
    kind: "flow",
    id: "strengths-head",
    startsPage: true,
    sectionId: "strengths",
    keepWithNext: true,
    node: (
      <SectionHead
        part="Part 07"
        title="Strengths and growth edges"
        standfirst="Only what this attempt can support. A strength with no evidence behind it is flattery, and a growth edge with no cost attached is a complaint."
      />
    ),
  });

  items.push({
    kind: "flow",
    id: "strengths-body",
    node: (
      <div className={`${styles.split} ${styles.split2}`}>
        <div className={styles.ddCol}>
          <div className={`${styles.ddHead} ${styles.ddHeadDo}`}>Supported by this attempt</div>
          <div className={styles.ddList}>
            {model.strengths.length === 0 ? (
              <div className={styles.ddItem}>
                Nothing in this attempt reaches the bar for a confirmed strength. That is a statement about the data
                captured, not about you — a completed pair of runs with original written reasoning would almost
                certainly change it.
              </div>
            ) : (
              model.strengths.map((s, i) => (
                <div className={styles.ddItem} key={i}>
                  <strong>{s.title}.</strong> {s.evidence}
                </div>
              ))
            )}
          </div>
        </div>

        <div className={styles.ddCol}>
          <div className={`${styles.ddHead} ${styles.ddHeadDont}`}>Where the attempt falls short</div>
          <div className={styles.ddList}>
            {model.growth.length === 0 ? (
              <div className={styles.ddItem}>
                No growth edge stands out from the others in this attempt — every input was captured and every reading
                landed in a similar range.
              </div>
            ) : (
              model.growth.map((g, i) => (
                <div className={styles.ddItem} key={i}>
                  <strong>{g.title}.</strong> {g.evidence}
                  <div style={{ marginTop: "3px", color: "#8b2f2f" }}>Why it costs you: {g.cost}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    ),
  });

  items.push({
    kind: "flow",
    id: "strengths-evidence",
    node: (
      <div className={styles.card}>
        <div className={styles.cardBody}>
          <div className={`${styles.eyebrow} mono`}>Where each line above comes from</div>
          <div style={{ marginTop: "9px" }} className={styles.kvGrid}>
            <span className={styles.kvKey}>Run timings</span>
            <span className={styles.kvVal}>
              Phase 1 {scoreData.p1Complete ? scoreData.p1Formatted : `stopped at ${p1Found}/60`} and Phase 2{" "}
              {scoreData.p2Complete ? scoreData.p2Formatted : `stopped at ${p2Found}/60`}, with the interval between
              every consecutive find recorded.
            </span>
            <span className={styles.kvKey}>Written reasoning</span>
            <span className={styles.kvVal}>
              {caseEvaluations.filter((e) => e.evaluable).length} of 5 justifications readable, each assessed against
              three scenario-specific considerations.
            </span>
            <span className={styles.kvKey}>Reflection</span>
            <span className={styles.kvVal}>
              {reflectionEvaluations.filter((e) => e.evaluable).length} of {reflectionEvaluations.length} sections
              readable, each judged on whether it names a behaviour or states an intention.
            </span>
          </div>

          <div className={`${styles.callout} ${styles.calloutInfo}`} style={{ marginTop: "11px" }}>
            <div className={styles.calloutLabel}>What would change this read</div>
            <div className={styles.calloutText}>
              A second attempt with both runs completed and original written reasoning would move several of these
              lines. A strength that survives two sittings is worth more than one drawn from a single fifteen minutes,
              and a growth edge that disappears on the second attempt was a circumstance, not a pattern.
            </div>
          </div>
        </div>
      </div>
    ),
  });

  items.push({
    kind: "flow",
    id: "strengths-use",
    node: (
      <div className={`${styles.split} ${styles.split2}`}>
        <div className={`${styles.callout} ${styles.calloutGood}`}>
          <div className={styles.calloutLabel}>Using the left column</div>
          <div className={styles.calloutText}>
            Treat each line as a claim with a receipt attached, not as praise. The useful question is whether the
            same claim would survive a second attempt — a strength that appears once is a good day, and a strength
            that appears twice is a pattern you can rely on in front of other people.
          </div>
        </div>
        <div className={`${styles.callout} ${styles.calloutWarn}`}>
          <div className={styles.calloutLabel}>Using the right column</div>
          <div className={styles.calloutText}>
            Work on one of them, not all of them. Each line names a cost rather than a fault, and the costs are not
            equal: pick the one whose cost you recognise from real situations, and leave the rest until that one has
            actually moved.
          </div>
        </div>
      </div>
    ),
  });

  // --- 08 Do's and don'ts -------------------------------------------------
  items.push({
    kind: "flow",
    id: "dosdonts-head",
    startsPage: true,
    sectionId: "dosdonts",
    keepWithNext: true,
    node: (
      <SectionHead
        part="Part 08"
        title="Do&rsquo;s and don&rsquo;ts"
        standfirst="Drawn from the pattern in your own five decisions and two runs — not from general coaching advice that would be true of anyone."
      />
    ),
  });

  items.push({
    kind: "flow",
    id: "dosdonts-body",
    node: (
      <div className={`${styles.split} ${styles.split2}`}>
        <div className={styles.ddCol}>
          <div className={`${styles.ddHead} ${styles.ddHeadDo}`}>Do</div>
          <div className={styles.ddList}>
            {model.dos.map((d, i) => (
              <div className={styles.ddItem} key={i}>
                <strong>{d.lead}</strong> {d.rest}
              </div>
            ))}
          </div>
        </div>
        <div className={styles.ddCol}>
          <div className={`${styles.ddHead} ${styles.ddHeadDont}`}>Don&rsquo;t</div>
          <div className={styles.ddList}>
            {model.donts.map((d, i) => (
              <div className={styles.ddItem} key={i}>
                <strong>{d.lead}</strong> {d.rest}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
  });

  items.push({
    kind: "flow",
    id: "dosdonts-signals",
    node: (
      <div className={styles.card}>
        <div className={styles.cardBody}>
          <div className={`${styles.eyebrow} mono`}>Reading the signal in the moment</div>
          <p className={styles.bodyTight} style={{ marginTop: "5px", marginBottom: "4px" }}>
            The hard part is never the definition; it is telling which one you are in while someone is standing in
            front of you. These are the three signals that decide it.
          </p>

          {[
            {
              signal: "They can do it, and know it",
              mode: "Coach",
              open: "What is your plan, and where do you want me involved?",
            },
            {
              signal: "They can do it, and doubt it",
              mode: "Coach with evidence",
              open: "Here is what you have already done that says otherwise. What is the worry underneath?",
            },
            {
              signal: "Something is happening that cannot continue",
              mode: "Counsel",
              open: "Here is what I have seen, here is the standard, and here is when we review it.",
            },
          ].map((row) => (
            <div
              key={row.mode}
              style={{
                display: "grid",
                gridTemplateColumns: "186px 128px 1fr",
                columnGap: "14px",
                alignItems: "start",
                padding: "9px 0",
                borderTop: "1px solid #eef2f8",
              }}
            >
              <span className={styles.checkQ}>{row.signal}</span>
              <span className={`${styles.chip} ${styles.chipBlue}`} style={{ justifySelf: "start" }}>
                {row.mode}
              </span>
              <span className={styles.bodyTight} style={{ fontStyle: "italic" }}>
                &ldquo;{row.open}&rdquo;
              </span>
            </div>
          ))}

          <div className={`${styles.callout} ${styles.calloutWarn}`} style={{ marginTop: "11px" }}>
            <div className={styles.calloutLabel}>The row that catches most managers</div>
            <div className={styles.calloutText}>
              The second. Competence and confidence come apart constantly, and the instinct is to treat lost confidence
              as a gap in ability &mdash; which is the fastest way to confirm the fear.
            </div>
          </div>
        </div>
      </div>
    ),
  });

  // --- 09 Ninety days -----------------------------------------------------
  items.push({
    kind: "flow",
    id: "plan-head",
    startsPage: true,
    sectionId: "plan",
    keepWithNext: true,
    node: (
      <SectionHead
        part="Part 09"
        title="The next ninety days"
        standfirst="Three moves, in order. Each one carries a test, because an action without a test for whether it happened is an intention."
      />
    ),
  });

  items.push({
    kind: "flow",
    id: "plan-body",
    node: (
      <div className={styles.card}>
        <div className={styles.cardBody}>
          {model.plan.map((step, i) => (
            <div className={styles.planRow} key={step.when}>
              <span className={`${styles.planWhen} ${i === 1 ? styles.planWhen2 : i === 2 ? styles.planWhen3 : ""} mono`}>
                {step.when}
              </span>
              <span>
                <div className={styles.planTitle}>{step.title}</div>
                <div className={styles.planBody}>{step.body}</div>
                <div className={`${styles.planProof} mono`}>{step.proof}</div>
              </span>
            </div>
          ))}
        </div>
      </div>
    ),
  });

  items.push({
    kind: "flow",
    id: "plan-track",
    node: (
      <div className={styles.card}>
        <div className={styles.cardBody}>
          <div className={`${styles.eyebrow} mono`}>What to write down as you go</div>
          <p className={styles.bodyTight} style={{ marginTop: "5px", marginBottom: "9px" }}>
            Three lines, kept anywhere you will see them again. The plan above fails in exactly one way &mdash; nothing
            gets recorded, so in ninety days there is nothing to compare against.
          </p>
          <ul className={styles.bullets}>
            {[
              "The date, the person, and which mode you chose before the conversation started.",
              "The sentence you actually opened with, written down afterwards in the words you used.",
              "What happened next: what they did differently, or that nothing changed.",
            ].map((line, i) => (
              <li className={styles.bullet} key={i}>
                <span className={styles.bulletMark} />
                <span className={styles.body}>{line}</span>
              </li>
            ))}
          </ul>

          <div className={`${styles.callout} ${styles.calloutGood}`} style={{ marginTop: "11px" }}>
            <div className={styles.calloutLabel}>Cadence</div>
            <div className={styles.calloutText}>
              Once a fortnight is enough; once a quarter is not. The interval matters more than the detail, because the
              point of the record is noticing a pattern across entries rather than the quality of any single one.
            </div>
          </div>
        </div>
      </div>
    ),
  });

  // --- 10 Discussion guide ------------------------------------------------
  items.push({
    kind: "flow",
    id: "discussion-head",
    startsPage: true,
    sectionId: "discussion",
    keepWithNext: true,
    node: (
      <SectionHead
        part="Part 10"
        title="Discussion guide"
        standfirst="For whoever debriefs this with you. Each question is built from something specific in this attempt, so none of them can be answered in general terms."
      />
    ),
  });

  items.push({
    kind: "flow",
    id: "discussion-body",
    node: (
      <div className={styles.card}>
        <div className={styles.cardBody}>
          {model.discussion.map((d, i) => (
            <div
              key={i}
              style={{
                display: "grid",
                gridTemplateColumns: "22px 1fr",
                columnGap: "11px",
                padding: "9px 0",
                borderTop: i === 0 ? "none" : "1px solid #eef2f8",
              }}
            >
              <span className={`${styles.findingNum} mono`}>{i + 1}</span>
              <span>
                <div style={{ fontSize: "12px", fontWeight: 700, color: "#0b1b33", lineHeight: 1.42 }}>
                  &ldquo;{d.question}&rdquo;
                </div>
                <div className={styles.bodyTight} style={{ marginTop: "3px", color: "#64748b" }}>
                  {d.why}
                </div>
              </span>
            </div>
          ))}
        </div>
      </div>
    ),
  });

  items.push({
    kind: "flow",
    id: "discussion-howto",
    node: (
      <div className={styles.card}>
        <div className={styles.cardBody}>
          <div className={`${styles.eyebrow} mono`}>Running the debrief &mdash; about twenty minutes</div>
          {[
            {
              when: "0-5 min",
              title: "Start with the experience, not the scores",
              body: "Ask what the two runs felt like before showing any number. Once a score is on the table, the conversation becomes about the score.",
            },
            {
              when: "5-15 min",
              title: "Work through two of the five questions above",
              body: "Two answered properly beats five answered quickly. Pick the ones that name something specific from this attempt.",
            },
            {
              when: "15-20 min",
              title: "Close on one commitment with a date",
              body: "The session has worked if it ends with one named person, one named behaviour and one date, not with agreement that the distinction matters.",
            },
          ].map((step, i) => (
            <div className={styles.planRow} key={step.when}>
              <span className={`${styles.planWhen} ${i === 1 ? styles.planWhen2 : i === 2 ? styles.planWhen3 : ""} mono`}>
                {step.when}
              </span>
              <span>
                <div className={styles.planTitle}>{step.title}</div>
                <div className={styles.planBody}>{step.body}</div>
              </span>
            </div>
          ))}

          <div className={`${styles.callout} ${styles.calloutWarn}`} style={{ marginTop: "10px" }}>
            <div className={styles.calloutLabel}>One thing to avoid</div>
            <div className={styles.calloutText}>
              Do not defend the instrument. If the participant disputes a reading, ask what they would have expected
              and why &mdash; that answer is usually better data than the reading being disputed.
            </div>
          </div>
        </div>
      </div>
    ),
  });

  // --- 11 Limits ----------------------------------------------------------
  items.push({
    kind: "flow",
    id: "limits-head",
    startsPage: true,
    sectionId: "limits",
    keepWithNext: true,
    node: (
      <SectionHead
        part="Part 11"
        title="What this report cannot tell you"
        standfirst="Stated plainly, because a report that only lists what it can see invites more weight than it can carry."
      />
    ),
  });

  items.push({
    kind: "flow",
    id: "limits-body",
    node: (
      <div className={styles.card}>
        <div className={styles.cardBody}>
          <ul className={styles.bullets}>
            {model.limits.map((l, i) => (
              <li className={styles.bullet} key={i} style={{ marginBottom: "4px" }}>
                <span className={styles.bulletMark} />
                <span className={styles.body}>{l}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    ),
  });

  items.push({
    kind: "flow",
    id: "limits-purpose",
    node: (
      <div className={`${styles.split} ${styles.split2}`}>
        <div className={`${styles.callout} ${styles.calloutGood}`}>
          <div className={styles.calloutLabel}>What this report is for</div>
          <div className={styles.calloutText}>
            A record of one attempt, specific enough to argue with. Its value is in the detail &mdash; the times, the
            considerations raised and missed, the reflections in your own words &mdash; not in any single score. Read
            it once now, and once again before the next attempt.
          </div>
        </div>
        <div className={`${styles.callout} ${styles.calloutWarn}`}>
          <div className={styles.calloutLabel}>What it is not for</div>
          <div className={styles.calloutText}>
            Selection, promotion, performance rating, or any decision about a person that outlasts the conversation it
            was written for. A fifteen-minute exercise scored against itself cannot carry that weight, and nothing in
            it should be filed as though it can.
          </div>
        </div>
      </div>
    ),
  });

  items.push({
    kind: "flow",
    id: "limits-questions",
    node: (
      <div className={styles.card}>
        <div className={styles.cardBody}>
          <div className={`${styles.eyebrow} mono`}>Questions this report cannot answer</div>
          <p className={styles.bodyTight} style={{ marginTop: "5px", marginBottom: "9px" }}>
            Each of these is a reasonable thing to want to know and a thing this exercise has no way of seeing. They
            are listed so that nobody has to infer them from the pages above.
          </p>
          <ul className={styles.bullets}>
            {[
              "Whether you are a good manager. Nothing here observes you managing anybody.",
              "How you behave under real stakes. A number board with a clock is pressure of a kind, but not the kind where someone's job is involved.",
              "Whether your team would recognise this description of you. Only they can answer that, and the discussion guide is the closest this report gets to asking.",
              "Whether you will do any of it. Intention is the one thing a single sitting can capture, and it is the weakest predictor of the lot.",
            ].map((line, i) => (
              <li className={styles.bullet} key={i}>
                <span className={`${styles.bulletMark} ${styles.bulletMarkWarn}`} />
                <span className={styles.body}>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    ),
  });

  // --- Closing ------------------------------------------------------------
  items.push({ kind: "page", id: "disclaimer", bare: true, node: <ClosingPage which="disclaimer" toolName={TOOL_NAME} /> });
  items.push({ kind: "page", id: "about", bare: true, node: <ClosingPage which="about" toolName={TOOL_NAME} /> });
  items.push({ kind: "page", id: "thanks", bare: true, node: <ClosingPage which="thanks" toolName={TOOL_NAME} /> });

  return (
    <div className={styles.viewport}>
      <ReportToolbar id={assessment.id} fullName={profile.full_name} completionDateIso={completionDate} />
      <div className={styles.pages}>
        <ReportPaginator
          items={items}
          headerTitle={TOOL_NAME}
          footerNote={`${profile.full_name} · ${formattedDate} · © ${new Date().getFullYear()} Infopace Management Pvt. Ltd.`}
        />
      </div>
    </div>
  );
}

/* ===========================================================================
   Presentational helpers
   ========================================================================= */

function SectionHead({ part, title, standfirst }: { part: string; title: string; standfirst: string }) {
  return (
    <div className={styles.sectionHead}>
      <div className={`${styles.eyebrow} mono`}>{part}</div>
      <h2 className={`${styles.sectionTitle} serif`}>{title}</h2>
      <div className={styles.ruleAccent} />
      <p className={styles.standfirst}>{standfirst}</p>
    </div>
  );
}

function TileBox({ fact }: { fact: Fact }) {
  const toneClass = fact.tone === "accent" ? styles.tileAccent : fact.tone === "warn" ? styles.tileWarn : "";
  return (
    <div className={`${styles.tile} ${toneClass}`}>
      <span className={`${styles.tileLabel} mono`}>{fact.label}</span>
      <span className={`${styles.tileValue} mono`}>{fact.value}</span>
      <span className={styles.tileNote}>{fact.note}</span>
    </div>
  );
}

const DIMENSION_SOURCE: Record<DimensionScore["key"], string> = {
  "independent-execution": "Your Phase 1 finishing time, or the proportion of the board reached if it expired.",
  "guidance-responsiveness": "The size of the gap between your two run times, scored around this exercise's own ten-per-cent band.",
  "pace-consistency": "Scatter between consecutive find-to-find intervals, averaged across both runs. Lower scatter scores higher.",
  "diagnostic-clarity": "Length of your written case justifications, withheld entirely where the text could not be read as your own reasoning.",
  "reflective-capacity": "Length of your reflection responses, withheld entirely where the same text was reused across fields.",
};

function DimensionSource({ dim }: { dim: DimensionScore }) {
  return (
    <>
      <span className={styles.kvKey}>{dim.label}</span>
      <span className={styles.kvVal}>
        {DIMENSION_SOURCE[dim.key]}
        {dim.score === null && (
          <span style={{ color: "#96590a" }}>
            {" "}
            Not available for this attempt{dim.insufficientReason ? ` — ${lowerFirst(dim.insufficientReason)}` : "."}
          </span>
        )}
      </span>
    </>
  );
}

function lowerFirst(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

function bandClass(band: DimensionScore["band"]): string {
  if (band === "Strong") return styles.bandStrong;
  if (band === "Moderate") return styles.bandModerate;
  if (band === "Developing") return styles.bandDeveloping;
  return styles.bandNone;
}

function choiceChipClass(choice: CaseChoice): string {
  if (choice === "c") return styles.chipBlue;
  if (choice === "s") return styles.chipGreen;
  return styles.chipPurple;
}

function statusClass(status: "addressed" | "partial" | "not-addressed"): string {
  if (status === "addressed") return styles.statusYes;
  if (status === "partial") return styles.statusPartial;
  return styles.statusNo;
}

const CASE_ANGLE: Record<number, string> = {
  1: "New hire, no stated problem — an onboarding moment",
  2: "Strong performer whose intensity is costing the team",
  3: "Proven performer, afraid of the next step",
  4: "Good employee, personal crisis outside work",
  5: "Concrete conduct and quality problems",
};

function caseAngle(id: number): string {
  return CASE_ANGLE[id] || "";
}
