import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import {
  TACTIC_LABELS,
  TACTIC_ORDER,
  TACTIC_GROUPS,
  type TacticKey,
} from "@/lib/influencing/groups";
import { TacticColumns, TacticRadar, RadarLegend, type TacticDatum } from "./ResultCharts";
import s from "./page.module.css";

interface PageProps {
  params: Promise<{ id: string }>;
}

export interface ResultProfileInput {
  full_name: string;
  email?: string | null;
}

export interface ResultAssessmentInput {
  id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  scores?: any;
  dominant_styles?: string[] | null;
}

/** Short names so seven columns fit without rotating the labels. */
const SHORT: Record<TacticKey, string> = {
  Friendliness: "Friendly",
  Bargaining: "Bargain",
  Reason: "Reason",
  Assertiveness: "Assertive",
  Sanctions: "Sanctions",
  HigherAuthority: "Authority",
  Coalition: "Coalition",
};

/** Trim stored feedback prose to two sentences; the dashboard has no room for more. */
function twoSentences(text: string): string {
  const parts = (text || "").match(/[^.!?]+[.!?]+/g);
  if (!parts || parts.length <= 2) return (text || "").trim();
  return parts.slice(0, 2).join(" ").trim();
}

export default async function ResultPage({ params }: PageProps) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const [profileRes, assessmentRes] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase
      .from("assessment_influencing")
      .select("id, user_id, status, scores, dominant_styles, answers")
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

  return (
    <ResultDashboard
      profile={{ full_name: profile.full_name, email: user.email }}
      assessment={assessment}
    />
  );
}

/** The dashboard itself, with no database or auth of its own, so that
 *  /result/preview can render it from mock data for layout checks. */
export function ResultDashboard({
  profile,
  assessment,
}: {
  profile: ResultProfileInput;
  assessment: ResultAssessmentInput;
}) {
  const scores = assessment.scores || {};
  const dominantList: string[] = assessment.dominant_styles || [];

  const highestI = scores.highestI || {
    name: (dominantList[0] as TacticKey) || "Friendliness",
    displayName: TACTIC_LABELS[dominantList[0] as TacticKey] || dominantList[0] || "Friendliness",
    score: scores.totalsI?.[dominantList[0]] ?? 0,
    max: 30,
  };

  const highestII = scores.highestII || {
    name: (dominantList[1] as TacticKey) || "Friendliness",
    displayName: TACTIC_LABELS[dominantList[1] as TacticKey] || dominantList[1] || "Friendliness",
    score: scores.totalsII?.[dominantList[1]] ?? 0,
    max: 30,
  };

  const totalsI: Record<string, number> = scores.totalsI || {};
  const totalsII: Record<string, number> = scores.totalsII || {};
  const flexI: number = scores.flexI ?? 0;
  const flexII: number = scores.flexII ?? 0;

  const maxFor = (k: TacticKey) => TACTIC_GROUPS[k].length * 5;

  const rowsI: TacticDatum[] = TACTIC_ORDER.map((k) => ({
    key: k,
    label: TACTIC_LABELS[k],
    short: SHORT[k],
    score: totalsI[k] ?? 0,
    max: maxFor(k),
  }));
  const rowsII: TacticDatum[] = TACTIC_ORDER.map((k) => ({
    key: k,
    label: TACTIC_LABELS[k],
    short: SHORT[k],
    score: totalsII[k] ?? 0,
    max: maxFor(k),
  }));

  const radarRows = TACTIC_ORDER.map((k) => ({
    label: TACTIC_LABELS[k],
    short: SHORT[k],
    pctI: (totalsI[k] ?? 0) / maxFor(k),
    pctII: (totalsII[k] ?? 0) / maxFor(k),
  }));

  const sameLead = highestI.name === highestII.name;

  // The stored feedback, trimmed. Numbers already shown in the KPI row are not
  // restated here; the prose keeps only what the tiles cannot carry.
  const fb = scores.feedback || {};
  const panels = [
    {
      title: fb.primaryApproach?.title || "Your primary influencing approach",
      text:
        twoSentences(fb.primaryApproach?.text) ||
        `You open with ${highestI.displayName} and, when a colleague resists, rely most on ${highestII.displayName}.`,
    },
    {
      title: fb.handleResistance?.title || "How you handle resistance",
      text:
        twoSentences(fb.handleResistance?.text) ||
        `When colleagues push back you shift towards ${highestII.displayName} tactics.`,
    },
    {
      title: fb.development?.title || "Development opportunities",
      text:
        twoSentences(fb.development?.text) ||
        "Widening the range of tactics you reach for gives you more to fall back on when the first approach does not land.",
    },
    {
      title: fb.flexibility?.title || "Influencing flexibility",
      text:
        twoSentences(fb.flexibility?.text) ||
        "This figure describes how evenly your ratings are spread across the seven tactics.",
    },
  ];

  return (
    <div className={s.shell}>
      <Header
        user={{ name: profile.full_name, email: profile.email ?? undefined }}
        extraRight={
          <NavButton
            href="/dashboard"
            className="btn btn-ghost"
            style={{
              padding: "6px 14px",
              fontSize: "11.5px",
              color: "#fff",
              borderColor: "rgba(255,255,255,0.25)",
            }}
            loadingText="Loading…"
          >
            ← Dashboard
          </NavButton>
        }
      />

      {/* ---------- compact title bar ---------- */}
      <div className={s.titleBar}>
        <div className={s.titleInner}>
          <div>
            <div className={`${s.eyebrow} mono`}>Your influencing profile</div>
            <h1 className={`${s.title} serif`}>Your Main Influencing Tactics</h1>
            <p className={s.subtitle}>
              How you seek agreement on a first attempt, and what you reach for when colleagues resist.
            </p>
          </div>
          <div className={s.actions}>
            <div className={s.ctaWrap}>
              <NavButton href={`/report/${assessment.id}`} className={s.cta} loadingText="Opening report…">
                View report →
              </NavButton>
              <span className={s.ctaNote}>
                25 pages · tactic-by-tactic analysis · download as PDF from inside
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ---------- dashboard grid ---------- */}
      <main className={s.main}>
        {/* KPI row */}
        <div className={`${s.kpi} ${s.span3}`}>
          <div className={s.kpiLabel}>First attempt · leading</div>
          <div className={s.kpiValue}>{highestI.displayName}</div>
          <div className={s.kpiMeta}>
            {highestI.score} / {highestI.max} pts
          </div>
        </div>

        <div className={`${s.kpi} ${s.span3}`}>
          <div className={s.kpiLabel}>Under resistance · leading</div>
          <div className={s.kpiValue}>{highestII.displayName}</div>
          <div className={s.kpiMeta}>
            {highestII.score} / {highestII.max} pts
          </div>
        </div>

        <div className={`${s.kpi} ${s.kpiAccent} ${s.span3}`}>
          <div className={s.kpiLabel}>Does your approach change?</div>
          <div className={s.kpiValue}>{sameLead ? "No — it holds" : "Yes — it shifts"}</div>
          <div className={s.kpiMeta}>
            {sameLead
              ? `${highestI.displayName} leads both`
              : `${highestI.displayName} → ${highestII.displayName}`}
          </div>
        </div>

        <div className={`${s.kpi} ${s.span3}`}>
          <div className={s.kpiLabel}>Spread of scores</div>
          <div className={s.kpiValue}>
            {flexI}% / {flexII}%
          </div>
          <div className={s.kpiMeta}>first attempt / resistance</div>
        </div>

        {/* Column charts */}
        <section className={`${s.card} ${s.span7}`}>
          <div className={s.cardHead}>
            <span className={s.cardTitle}>Your influencing profiles</span>
            <span className={s.cardHint}>% of each tactic&apos;s own maximum</span>
          </div>
          <div className={s.chartPair}>
            <div className={`${s.chartCol} ${s.chartColDeep}`}>
              <div className={`${s.chartColLabel} ${s.chartColLabelDeep} mono`}>Column I · First attempt</div>
              <TacticColumns rows={rowsI} dominant={highestI.name} tone="deep" />
            </div>
            <div className={`${s.chartCol} ${s.chartColLight}`}>
              <div className={`${s.chartColLabel} ${s.chartColLabelLight} mono`}>Column II · When they resist</div>
              <TacticColumns rows={rowsII} dominant={highestII.name} tone="light" />
            </div>
          </div>
        </section>

        {/* Radar */}
        <section className={`${s.card} ${s.span5}`}>
          <div className={s.cardHead}>
            <span className={s.cardTitle}>Both patterns, one shape</span>
            <span className={s.cardHint}>overlaid</span>
          </div>
          <TacticRadar rows={radarRows} size={386} />
          <RadarLegend />
        </section>

        {/* Feedback panels */}
        <div className={`${s.panelGrid} ${s.span12}`}>
          {panels.map((p) => (
            <div key={p.title} className={s.panel}>
              <div className={s.panelTitle}>{p.title}</div>
              <p className={s.panelText}>{p.text}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
