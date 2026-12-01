import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import { PaceChartSvg } from "@/components/coaching/PaceChartSvg";
import { DimensionRadarChart } from "@/components/coaching/DimensionRadarChart";
import { CASES, LEARNING_SECTIONS } from "@/lib/coaching/content";
import { CoachingScoreResult } from "@/lib/coaching/scoring";
import {
  computePaceMetrics,
  computeGuidanceResponse,
  computeJudgmentProfile,
  computeDimensionScores,
  computeArchetype,
  DimensionScore,
} from "@/lib/coaching/insights";
import { evaluateCase } from "@/lib/coaching/caseEvaluation";
import { seedFromId } from "@/lib/coaching/narrativeEngine";
import { wordCount, isCopyOfReference, isDegenerateResponseSet } from "@/lib/coaching/textQuality";
import styles from "./dashboard.module.css";

interface PageProps {
  params: Promise<{ id: string }>;
}

export interface ResultProfileInput {
  full_name: string;
}

export interface ResultAssessmentInput {
  id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  scores: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  answers: Record<string, any> | null;
}

export default async function ResultPage({ params }: PageProps) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const [profileRes, assessmentRes] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase
      .from("assessment_coaching")
      .select("id, user_id, status, scores, dominant_styles, answers")
      .eq("id", id)
      .eq("user_id", user.id)
      .single(),
  ]);

  const profile = profileRes.data;
  if (!profile) redirect("/onboarding");

  const { data: assessment, error } = assessmentRes;
  if (error || !assessment) notFound();
  if (assessment.status !== "completed") redirect("/dashboard");

  return <ResultDocument assessment={assessment} profile={profile} userEmail={user.email} />;
}

/* ===========================================================================
   One-screen results dashboard.

   Everything that reproduces the attempt in detail -- the five case cards,
   the reflections, the per-case evaluations -- lives in the detailed report
   at /report/[id]. This screen is the instrument panel: scores, charts and
   the single verdict, with a link through to the long form.
   ========================================================================= */

export function ResultDocument({
  assessment,
  profile,
  userEmail,
}: {
  assessment: ResultAssessmentInput;
  profile: ResultProfileInput;
  userEmail?: string | null;
}) {
  const scoreData = (assessment.scores || {}) as CoachingScoreResult;
  const p1Found = scoreData.p1Found ?? (scoreData.p1Complete ? 60 : 0);
  const p2Found = scoreData.p2Found ?? (scoreData.p2Complete ? 60 : 0);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawAnswers = (assessment.answers || {}) as Record<string, any>;
  const p1FoundTimes = (rawAnswers.phase1?.foundTimes as number[] | undefined) || null;
  const p2FoundTimes = (rawAnswers.phase2?.foundTimes as number[] | undefined) || null;

  const savedCases = scoreData.cases || {};
  const caseItems = CASES.map((c) => {
    const entry = savedCases[String(c.id)] || savedCases[c.id] || {};
    return {
      id: c.id,
      name: c.name,
      text: c.text,
      choice: entry.choice || "c",
      label: entry.label || (entry.choice === "c" ? "Coaching" : entry.choice === "s" ? "Counseling" : "Both"),
      justification: entry.justification || "",
    };
  });

  const evalSeed = seedFromId(assessment.id);
  const allJustifications = caseItems.map((c) => ({ caseId: c.id, text: c.justification }));
  const unreadableCases = caseItems.filter((c) => {
    const ev = evaluateCase(c.id, c.name, c.choice, c.label, c.justification, c.text, evalSeed, allJustifications);
    return !ev.evaluable && c.justification.trim().length > 0;
  });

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

  const rawLearning = rawAnswers.learning || {};
  const learningResponses: string[] = LEARNING_SECTIONS.flatMap((sec) => {
    const list = rawLearning[sec.key] || [];
    return [list[0] || "", list[1] || "", list[2] || ""];
  });

  const avgJustificationWords =
    caseItems.reduce((sum, c) => sum + wordCount(c.justification), 0) / Math.max(1, caseItems.length);
  const avgLearningWords =
    learningResponses.reduce((sum, r) => sum + wordCount(r), 0) / Math.max(1, learningResponses.length);

  const justificationIssue = caseItems.some((c) => isCopyOfReference(c.justification, c.text))
    ? "Justifications repeat the scenario text rather than the participant's reasoning."
    : isDegenerateResponseSet(caseItems.map((c) => c.justification))
    ? "The same text was reused across several case justifications."
    : null;
  const learningIssue = isDegenerateResponseSet(learningResponses)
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

  const archetype = computeArchetype(guidance.profile, judgment.tendency);
  const attemptIncomplete = !scoreData.p1Complete || !scoreData.p2Complete;

  const scored = dimensions.filter((d): d is DimensionScore & { score: number } => d.score !== null);
  const composite =
    !attemptIncomplete && scored.length > 0
      ? Math.round(scored.reduce((sum, d) => sum + d.score, 0) / scored.length)
      : null;

  const strengthPool = scored.filter((d) => d.score >= 50);
  const strength = strengthPool.length > 0 ? strengthPool.reduce((a, b) => (b.score > a.score ? b : a)) : null;
  const growth = scored.length < 2 ? null : scored.reduce((a, b) => (b.score < a.score ? b : a));

  const speedPct = guidance.speedImprovementPct;
  const hasPace =
    (Array.isArray(p1FoundTimes) && p1FoundTimes.length > 1) ||
    (Array.isArray(p2FoundTimes) && p2FoundTimes.length > 1);

  const judgmentSlices = [
    { label: "Coaching", count: judgment.nCoach, color: "#14409a" },
    { label: "Counseling", count: judgment.nCounsel, color: "#1a56db" },
    { label: "Both", count: judgment.nBoth, color: "#9dbdf6" },
  ];

  const TENDENCY_LABEL: Record<string, string> = {
    "coaching-leaning": "Coaching-leaning",
    "counseling-leaning": "Counseling-leaning",
    integrative: "Integrative",
    balanced: "Balanced",
  };

  return (
    <div className={styles.shell}>
      <Header
        user={{ name: profile.full_name, email: userEmail }}
        extraRight={
          <NavButton
            href="/dashboard"
            className="btn btn-ghost"
            style={{ padding: "6px 14px", fontSize: "11.5px", color: "#fff", borderColor: "rgba(255,255,255,0.25)" }}
            loadingText="Loading…"
          >
            ← Dashboard
          </NavButton>
        }
      />

      <div className={styles.board}>
        <div className={styles.titleBar}>
          <div>
            <div className={`${styles.eyebrow} mono`}>Coaching: Telling vs Coaching</div>
            <h1 className={`${styles.title} serif`}>Assessment Results</h1>
            <div className={styles.subtitle}>
              {profile.full_name} · {attemptIncomplete ? "partial attempt" : "complete attempt"} ·{" "}
              {unreadableCases.length === 0 ? "all written responses readable" : `${unreadableCases.length} of 5 justifications unreadable`}
            </div>
          </div>
          <div className={styles.ctaWrap}>
            <NavButton href={`/report/${assessment.id}`} className={styles.cta} loadingText="Opening report…">
              Open detailed report →
            </NavButton>
            <div className={styles.ctaNote}>
              <strong>Every decision, every reflection, a 90-day plan</strong> — downloadable as PDF
            </div>
          </div>
        </div>

        <div className={styles.grid}>
          {/* ---- KPI row ---- */}
          <div className={`${styles.kpi} ${composite !== null ? styles.kpiAccent : styles.kpiWarn}`}>
            <div className={`${styles.kpiLabel} mono`}>Composite</div>
            {composite !== null ? (
              <>
                <div className={`${styles.kpiValue} mono`}>{composite}</div>
                <div className={styles.kpiNote}>out of 100, across five dimensions</div>
              </>
            ) : (
              <>
                <div className={styles.kpiValueSm}>Withheld</div>
                <div className={styles.kpiNote}>both phases must finish for a composite</div>
              </>
            )}
          </div>

          <div className={`${styles.kpi} ${scoreData.p1Complete ? "" : styles.kpiWarn}`}>
            <div className={`${styles.kpiLabel} mono`}>Phase 1 · unguided</div>
            <div className={`${styles.kpiValue} mono`}>
              {scoreData.p1Complete ? scoreData.p1Formatted : `${p1Found}/60`}
            </div>
            <div className={styles.kpiNote}>{scoreData.p1Complete ? "all 60 found" : "clock expired"}</div>
          </div>

          <div className={`${styles.kpi} ${scoreData.p2Complete ? "" : styles.kpiWarn}`}>
            <div className={`${styles.kpiLabel} mono`}>Phase 2 · guided</div>
            <div className={`${styles.kpiValue} mono`}>
              {scoreData.p2Complete ? scoreData.p2Formatted : `${p2Found}/60`}
            </div>
            <div className={styles.kpiNote}>{scoreData.p2Complete ? "all 60 found" : "clock expired"}</div>
          </div>

          <div
            className={`${styles.kpi} ${
              speedPct === null ? styles.kpiWarn : speedPct > 0 ? styles.kpiGood : styles.kpiAccent
            }`}
          >
            <div className={`${styles.kpiLabel} mono`}>Guidance effect</div>
            <div className={`${styles.kpiValue} mono`}>
              {speedPct === null ? "—" : `${speedPct > 0 ? "−" : "+"}${Math.abs(speedPct)}%`}
            </div>
            <div className={styles.kpiNote}>
              {speedPct === null ? "needs both phases" : speedPct > 0 ? "time saved when guided" : "time added when guided"}
            </div>
          </div>

          {/* ---- radar + dimensions ---- */}
          <div className={`${styles.card} ${styles.span7}`}>
            <div className={`${styles.cardLabel} mono`}>Five-dimension profile</div>
            <div className={styles.radarSplit}>
              <DimensionRadarChart
                dimensions={dimensions.map((d) => ({ key: d.key, label: d.label, score: d.score }))}
                size={288}
                accent="#1a56db"
                gradientFill
                glow
                labelColor="#2c4477"
                mutedColor="#8ca7d4"
                gridColor="#d7e4fb"
              />
              <div>
                {dimensions.map((d) => (
                  <div key={d.key}>
                    <div className={styles.dimRow}>
                      <span className={styles.dimLabel}>{d.label}</span>
                      {d.score === null ? (
                        <span className={`${styles.dimScoreNa} mono`}>n/a</span>
                      ) : (
                        <span className={`${styles.dimScore} mono`}>{d.score}</span>
                      )}
                      <span className={`${styles.band} ${bandClass(d.band)} mono`}>{d.band || "No data"}</span>
                      <span className={styles.dimTrackWrap}>
                        <span
                          className={`${styles.dimFill} ${d.score === null ? styles.dimFillNa : ""}`}
                          style={{ width: `${d.score ?? 3}%` }}
                        />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ---- verdict ---- */}
          <div className={`${styles.card} ${styles.feature} ${styles.span5}`}>
            <div className={`${styles.cardLabel} mono`}>Verdict</div>
            <div className={`${styles.verdictName} serif`}>{archetype.name}</div>
            <div className={styles.verdictText}>{archetype.description}</div>

            <div className={styles.featureStats}>
              <div className={styles.featureStat}>
                <div className={`${styles.featureStatLabel} mono`}>Faster run</div>
                <div className={styles.featureStatValue}>
                  {scoreData.fasterPhase === "coaching"
                    ? "Guided"
                    : scoreData.fasterPhase === "telling"
                    ? "Unguided"
                    : scoreData.fasterPhase === "comparable"
                    ? "Neither"
                    : "—"}
                </div>
              </div>
              <div className={styles.featureStat}>
                <div className={`${styles.featureStatLabel} mono`}>Decision lean</div>
                <div className={styles.featureStatValue}>{TENDENCY_LABEL[judgment.tendency]}</div>
              </div>
              <div className={styles.featureStat}>
                <div className={`${styles.featureStatLabel} mono`}>Runs finished</div>
                <div className={styles.featureStatValue}>
                  {(scoreData.p1Complete ? 1 : 0) + (scoreData.p2Complete ? 1 : 0)} of 2
                </div>
              </div>
            </div>

            <div className={styles.pillRow}>
              <div className={`${styles.pill} ${styles.pillGood}`}>
                <div className={`${styles.pillLabel} mono`}>Top strength</div>
                <div className={styles.pillValue}>
                  {strength ? `${strength.label} · ${strength.score}` : "None confirmed"}
                </div>
              </div>
              <div className={`${styles.pill} ${styles.pillWarn}`}>
                <div className={`${styles.pillLabel} mono`}>Growth edge</div>
                <div className={styles.pillValue}>{growth ? `${growth.label} · ${growth.score}` : "Not isolable"}</div>
              </div>
            </div>
          </div>

          {/* ---- pace chart ---- */}
          <div className={`${styles.card} ${styles.span7}`}>
            <div className={`${styles.cardLabel} mono`}>Numbers found over time</div>
            {hasPace ? (
              <div className={styles.chartHost}>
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
                  height={196}
                  theme="light"
                  phase2Color="#1a56db"
                  phase1Color="#9dbdf6"
                />
              </div>
            ) : (
              <div className={styles.emptyChart}>
                <span className={styles.emptyChartBig}>No pace data recorded</span>
                <span>Neither run registered enough finds to plot a curve.</span>
              </div>
            )}
          </div>

          {/* ---- judgment split ---- */}
          <div className={`${styles.card} ${styles.span5}`}>
            <div className={`${styles.cardLabel} mono`}>Decision pattern · {TENDENCY_LABEL[judgment.tendency]}</div>
            <div className={styles.donutRow}>
              <JudgmentDonut slices={judgmentSlices} />
              <div>
                {judgmentSlices.map((s) => (
                  <div className={styles.legendRow} key={s.label}>
                    <span className={styles.legendDot} style={{ background: s.color }} />
                    <span className={styles.legendLabel}>{s.label}</span>
                    <span className={`${styles.legendValue} mono`}>{s.count} / 5</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ---- phase meters ---- */}
          <div className={`${styles.card} ${styles.span5}`}>
            <div className={`${styles.cardLabel} mono`}>Board coverage</div>
            <div className={styles.meter}>
              <div className={styles.meterHead}>
                <span className={styles.meterName}>Phase 1 — Telling</span>
                <span className={`${styles.meterValue} mono`}>{p1Found} / 60</span>
              </div>
              <div className={styles.meterTrack}>
                <div className={styles.meterFill1} style={{ width: `${Math.round((p1Found / 60) * 100)}%` }} />
              </div>
              <div className={styles.meterNote}>
                {scoreData.p1Complete ? `Completed in ${scoreData.p1Formatted}` : "Did not finish within the time limit"}
              </div>
            </div>
            <div className={styles.meter}>
              <div className={styles.meterHead}>
                <span className={styles.meterName}>Phase 2 — Coaching</span>
                <span className={`${styles.meterValue} mono`}>{p2Found} / 60</span>
              </div>
              <div className={styles.meterTrack}>
                <div className={styles.meterFill2} style={{ width: `${Math.round((p2Found / 60) * 100)}%` }} />
              </div>
              <div className={styles.meterNote}>
                {scoreData.p2Complete ? `Completed in ${scoreData.p2Formatted}` : "Did not finish within the time limit"}
              </div>
            </div>
          </div>

          {/* ---- status note ---- */}
          <div className={styles.span7} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {attemptIncomplete && (
              <div className={`${styles.note} ${styles.noteWarn}`}>
                <div className={`${styles.noteTitle} mono`}>Attempt incomplete</div>
                {!scoreData.p1Complete && !scoreData.p2Complete
                  ? `Neither phase finished within the shared fifteen-minute limit — Phase 1 reached ${p1Found}/60 and Phase 2 reached ${p2Found}/60. The guidance comparison this exercise exists to make cannot be computed, so the composite is withheld rather than estimated.`
                  : !scoreData.p1Complete
                  ? `Phase 1 stopped at ${p1Found}/60, so there is no unguided baseline to measure the guided run against.`
                  : `Phase 2 stopped at ${p2Found}/60, so there is no guided run to measure against the baseline.`}
              </div>
            )}
            {unreadableCases.length > 0 && (
              <div className={`${styles.note} ${styles.noteWarn}`}>
                <div className={`${styles.noteTitle} mono`}>Written responses</div>
                {unreadableCases.length === 5
                  ? "All five case justifications repeat the scenario text or duplicate one another, so the decision pattern above reflects your choices only — not the reasoning behind them."
                  : `Case ${unreadableCases.map((c) => c.id).join(", ")} ${
                      unreadableCases.length === 1 ? "repeats" : "repeat"
                    } the scenario text or another case's answer, so ${
                      unreadableCases.length === 1 ? "it was" : "they were"
                    } not read as distinct reasoning.`}
              </div>
            )}
            <div className={`${styles.note} ${styles.noteInfo}`}>
              <div className={`${styles.noteTitle} mono`}>What is in the detailed report</div>
              Every case decision with the considerations it did and did not engage with, each reflection reproduced as
              written with what would make it more usable, a ninety-day plan and a debrief guide — across twenty-five
              pages, exportable as a PDF.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---- helpers ------------------------------------------------------------ */

function bandClass(band: DimensionScore["band"]): string {
  if (band === "Strong") return styles.bandStrong;
  if (band === "Moderate") return styles.bandModerate;
  if (band === "Developing") return styles.bandDeveloping;
  return styles.bandNone;
}

/**
 * Donut of the coaching / counseling / both split. Five cases means five
 * segments at most, so an arc per case keeps the proportions readable at
 * this size where a pie would not.
 */
function JudgmentDonut({ slices }: { slices: { label: string; count: number; color: string }[] }) {
  const size = 136;
  const stroke = 19;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = slices.reduce((sum, s) => sum + s.count, 0) || 1;

  let offset = 0;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: "block" }}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="#e2ebfd"
        strokeWidth={stroke}
      />
      {slices.map((s) => {
        if (s.count === 0) return null;
        const length = (s.count / total) * circumference;
        const dash = `${length - 2} ${circumference - length + 2}`;
        const el = (
          <circle
            key={s.label}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={s.color}
            strokeWidth={stroke}
            strokeDasharray={dash}
            strokeDashoffset={-offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            strokeLinecap="butt"
          />
        );
        offset += length;
        return el;
      })}
      <text
        x={size / 2}
        y={size / 2 - 2}
        textAnchor="middle"
        fill="#0b1f4d"
        fontSize="23"
        fontWeight="700"
        fontFamily="IBM Plex Mono, monospace"
      >
        5
      </text>
      <text
        x={size / 2}
        y={size / 2 + 15}
        textAnchor="middle"
        fill="#8ca7d4"
        fontSize="9.5"
        fontFamily="Inter, sans-serif"
        letterSpacing="1.2"
      >
        CASES
      </text>
    </svg>
  );
}
