// The middle content pages of the Influencing Tactics report (pages 4 to 13 of
// 16). The cover, the tool-suite page, the contents page and the three closing
// pages are rendered by page.tsx and are not touched here.
//
// The report is read in three movements: what your profile looks like (4-6),
// what it means tactic by tactic (7-9), and what to do about it (10-12), with
// the scoring it all rests on set out at the back (13).
//
// Everything on these pages comes from buildInfluencingAnalysis(), which works
// from the respondent's own 66 ratings. No page renders a sentence that the
// ratings do not support.
//
// Layout rule for this section: one idea per page, nothing smaller than 9.5px,
// and every page built from the same header / title / body / footer frame so
// the margins line up when the pages are read as a run.
import React from "react";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { TacticBarChart, TacticShiftChart } from "@/components/influencing/TacticBarChart";
import { ProfileDumbbell } from "@/components/influencing/ProfileDumbbell";
import { FamilyComposition } from "@/components/influencing/FamilyComposition";
import {
  REFERENCE_BANDS,
  anchorFor,
  fmt,
  signed,
  type InfluencingAnalysis,
  type TacticAnalysis,
  type Band,
} from "@/lib/influencing/analysis";
import { TACTIC_PROFILES } from "@/lib/influencing/tacticContent";
import {
  TACTIC_NARRATIVE,
  useLevel,
  type ShiftDir,
} from "@/lib/influencing/tacticNarrative";
import { TACTIC_LABELS } from "@/lib/influencing/groups";
import s from "./middle.module.css";


interface Props {
  a: InfluencingAnalysis;
  totalPages: number;
  year: number;
}

/* -------------------------------------------------------------- page frame */

// The .page class lives in page.module.css; these pages are composed as the
// same fixed A4 box so html2canvas captures them identically.
const pageStyle: React.CSSProperties = {
  width: "794px",
  height: "1123px",
  backgroundColor: "#ffffff",
  boxShadow: "0 8px 40px rgba(15, 30, 60, 0.12)",
  boxSizing: "border-box",
  position: "relative",
  overflow: "hidden",
  pageBreakAfter: "always",
  breakAfter: "page",
  display: "flex",
  flexDirection: "column",
  fontFamily: "'Inter', sans-serif",
  color: "#1e293b",
};

function Page({
  children,
  n,
  totalPages,
  year,
}: {
  children: React.ReactNode;
  n: number;
  totalPages: number;
  year: number;
}) {
  return (
    <section className="report-page" style={pageStyle}>
      <div className={s.inner}>
        <div className={s.head}>
          <InfopaceLogo height={28} width={65} />
          <div className={s.headTitle}>Influencing Tactics</div>
        </div>
        <div className={s.body}>{children}</div>
        <div className={s.foot}>
          <div>©{year} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
          <div className={`${s.footNum} mono`}>
            PAGE {String(n).padStart(2, "0")} / {String(totalPages).padStart(2, "0")}
          </div>
        </div>
      </div>
    </section>
  );
}

function Title({ eyebrow, title, standfirst }: { eyebrow: string; title: string; standfirst?: string }) {
  return (
    <div className={s.titleBlock}>
      <div className={`${s.eyebrow} mono`}>{eyebrow}</div>
      <h2 className={`${s.h2} serif`}>{title}</h2>
      {standfirst && <p className={s.standfirst}>{standfirst}</p>}
    </div>
  );
}

const BAND_CLASS: Record<Band, string> = { high: s.pillHigh, moderate: s.pillMod, low: s.pillLow };

function BandPill({ band }: { band: Band }) {
  return <span className={`${s.pill} ${BAND_CLASS[band]}`}>{band}</span>;
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className={`${s.sectionLabel} mono`}>{children}</div>;
}
/* ---------------------------------------------------------------- the pages */

export function ReportMiddle({ a, totalPages, year }: Props) {
  const dq = a.dataQuality;
  const ip = a.interpretation;
  const P = (n: number) => String(n).padStart(2, "0");

  // Four tactics then three, both in descending order of first-approach mean,
  // so the detail pages read in the same order as the profile chart.
  const detailFirst = a.byMeanI.slice(0, 4);
  const detailSecond = a.byMeanI.slice(4);

  return (
    <>
      {/* ============ PAGE 04 — PROFILE AT A GLANCE ============ */}
      <Page n={4} totalPages={totalPages} year={year}>
        <Title
          eyebrow="Executive summary"
          title="Your Influencing Profile at a Glance"
          standfirst="Seven tactics, rated twice: once for how you first approach a colleague, and once for what you do when that colleague resists. Everything below is drawn from your own 66 ratings."
        />

        <div className={s.chartBox}>
          <ProfileDumbbell
            rows={a.byMeanI.map((t) => ({
              label: t.label,
              meanI: t.meanI,
              meanII: t.meanII,
              delta: t.deltaMean,
              itemCount: t.itemCount,
            }))}
            height={202}
          />
        </div>

        {/* The three readings the chart above carries, named so the reader knows
            what to look at rather than being left to infer it. */}
        <div className={s.readRow}>
          <div className={s.readCell}>
            <div className={`${s.readLabel} mono`}>Elevation · how much, overall</div>
            <div className={s.readValue}>{fmt(ip.shape.elevationI)}</div>
            <div className={s.readSub}>
              {ip.shape.elevationLevel} overall use — where the dots sit left to right. {a.breadthI} of 7 tactics
              reach 3.0.
            </div>
          </div>
          <div className={s.readCell}>
            <div className={`${s.readLabel} mono`}>Scatter · how selective</div>
            <div className={s.readValue}>{fmt(ip.shape.scatterI)}</div>
            <div className={s.readSub}>
              A {ip.shape.scatterLabel} profile — how far the column spreads top to bottom. {fmt(a.rangeI)} rating
              points separate your highest and lowest tactic.
            </div>
          </div>
          <div className={s.readCell}>
            <div className={`${s.readLabel} mono`}>Movement · what resistance changes</div>
            <div className={s.readValue}>{signed(ip.shape.elevationDelta)}</div>
            <div className={s.readSub}>
              {a.risers.length + a.fallers.length} of 7 tactics move materially — the length of each bar. Read in
              full on page {P(8)}.
            </div>
          </div>
        </div>

        <div className={s.shapeStrip}>
          <strong>Profile shape.</strong> {ip.shape.shapeLine} {a.summary.profileLine}
        </div>

        <div className={s.sumGrid}>
          <div className={`${s.sumCell} ${s.sumCellWide} ${s.sumCellAccent}`}>
            <div className={`${s.sumTitle} mono`}>Most meaningful difference between the two situations</div>
            <p className={s.sumText}>{a.summary.keyDifference}</p>
            <p className={`${s.metricLine} mono`}>{a.summary.keyDifferenceMetric}</p>
          </div>
          <div className={s.sumCell}>
            <div className={`${s.sumTitle} mono`}>Potential strength</div>
            <p className={s.sumText}>{a.summary.strength}</p>
          </div>
          <div className={s.sumCell}>
            <div className={`${s.sumTitle} mono`}>Main behavioural trade-off</div>
            <p className={s.sumText}>{a.summary.tradeOff}</p>
          </div>
          <div className={`${s.sumCell} ${s.sumCellAccent}`}>
            <div className={`${s.sumTitle} mono`}>Priority development area</div>
            <p className={s.sumText}>{a.summary.developmentPriority}</p>
          </div>
        </div>
      </Page>

      {/* ============ PAGE 05 — INFLUENCE STYLE ============ */}
      <Page n={5} totalPages={totalPages} year={year}>
        <Title
          eyebrow="Psychometric interpretation"
          title="Your Influence Style"
          standfirst="The shape of a profile — how high it sits and which tactics carry it — is the level at which this instrument was designed to be read. This page names the pattern yours is closest to, and the mix of mechanisms behind it."
        />

        <div className={s.styleHero}>
          <div className={s.styleHeroMain}>
            <div className={`${s.styleKicker} mono`}>Closest pattern</div>
            <div className={`${s.styleName} serif`}>{ip.style.label}</div>
            <p className={s.styleDefinition}>{ip.style.definition}</p>
          </div>
          <div className={s.styleConfidence}>
            <div className={`${s.readLabel} mono`}>Confidence</div>
            <div className={`${s.styleConfValue} ${ip.style.confidence === "clear" ? s.confClear : ip.style.confidence === "moderate" ? s.confModerate : s.confTentative}`}>
              {ip.style.confidence}
            </div>
            <div className={s.readSub}>{ip.style.runnerUp}</div>
          </div>
        </div>

        <div className={s.styleWhy}>
          <p className={s.findingText}>
            <span className={s.fieldLabel}>Why your ratings match it</span>
            {ip.style.rationale}
          </p>
          <p className={`${s.metricLine} mono`}>{ip.style.metrics}</p>
          <p className={s.findingText} style={{ marginTop: "8px" }}>
            <span className={s.fieldLabel}>What this match cannot settle</span>
            {ip.style.caution}
          </p>
        </div>

        <SectionLabel>What carries your influence — the three tactic families</SectionLabel>
        <div className={s.chartBox}>
          <FamilyComposition
            rows={ip.families.map((f) => ({
              label: f.label,
              shareI: f.shareI,
              shareII: f.shareII,
              baselineShare: f.baselineShare,
              meanI: f.meanI,
              tacticLabels: f.tacticLabels,
            }))}
            height={148}
          />
        </div>

        <div className={s.familyGrid}>
          {ip.families.map((f) => (
            <div key={f.family} className={s.familyCell}>
              <div className={s.familyName}>{f.label}</div>
              <div className={`${s.familyMetric} mono`}>
                {fmt(f.meanI)} → {fmt(f.meanII)} · {signed(f.delta)} · {Math.round(f.shareI * 100)}% of your
                repertoire against {Math.round(f.baselineShare * 100)}% even
              </div>
              <p className={s.familyText}>{f.definition}</p>
              <div className={`${s.familyTactics} mono`}>{f.tacticLabels.join(" · ")}</div>
            </div>
          ))}
        </div>

        <p className={s.caption}>
          Families follow Falbe &amp; Yukl&apos;s grouping of these tactics. Note that it places Coalition with the
          hard tactics, because its leverage is numbers rather than argument, while the pressure-against-persuasion
          split on page {P(9)} counts it as persuasion. Both are simplifications made for reading; the per-tactic
          figures are the dependable ones.
        </p>
      </Page>

      {/* ============ PAGE 06 — ALL SEVEN TACTICS ============ */}
      <Page n={6} totalPages={totalPages} year={year}>
        <Title
          eyebrow="Complete score analysis"
          title="All Seven Tactics, Both Situations"
          standfirst="All seven tactics on one scale: the mean rating per statement, in both situations. This is the only figure that can be compared from one tactic to another, and it is what every reading in this report is built on."
        />

        <div className={s.chartBox}>
          <div className={s.legendRow}>
            <span>
              <span className={s.legendSwatch} style={{ background: "#1a56db" }} />
              Column I — first approach
            </span>
            <span>
              <span className={s.legendSwatch} style={{ background: "#93c5fd" }} />
              Column II — colleague resists
            </span>
            <span className={s.muted} style={{ marginLeft: "auto" }}>
              Axis: mean rating per statement, 1 (Never) to 5 (Almost always)
            </span>
          </div>
          <TacticBarChart
            rows={a.tactics.map((t) => ({
              label: t.label,
              meanI: t.meanI,
              meanII: t.meanII,
              rawI: t.rawI,
              rawII: t.rawII,
              itemCount: t.itemCount,
              maxRaw: t.maxRaw,
            }))}
            height={248}
          />
        </div>

        <SectionLabel>Every tactic, ranked by mean rating on first approach</SectionLabel>
        <table className={s.table}>
          <thead>
            <tr>
              <th style={{ textAlign: "left" }}>Tactic</th>
              <th>Mean I</th>
              <th>Mean II</th>
              <th>Rank I → II</th>
              <th>Band</th>
              <th>How often</th>
            </tr>
          </thead>
          <tbody>
            {a.byMeanI.map((t) => (
              <tr key={t.key}>
                <td style={{ fontWeight: t.rankI === 1 ? 700 : 400 }}>{t.label}</td>
                <td className={s.num} style={{ fontWeight: 700 }}>
                  {fmt(t.meanI)}
                </td>
                <td className={s.num}>{fmt(t.meanII)}</td>
                <td className={s.num}>
                  {t.rankI} → {t.rankII}
                </td>
                <td>
                  <BandPill band={t.bandI} />
                </td>
                <td className={s.muted}>{anchorFor(t.meanI)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <SectionLabel>Reading the chart</SectionLabel>
        <div className={s.readingGrid}>
          <p className={s.tacticField}>
            <span className={s.fieldLabel}>Where the bars sit</span>
            Your tallest pair is {a.byMeanI[0].label} at {fmt(a.byMeanI[0].meanI)}, your shortest{" "}
            {a.byMeanI[6].label} at {fmt(a.byMeanI[6].meanI)} — {fmt(a.rangeI)} rating points apart. Reading across
            the seven, {a.breadthI} reach 3.0 on first approach, which is the scale&apos;s &ldquo;occasionally&rdquo;
            anchor and the point from which a tactic can be called part of your working repertoire.
          </p>
          <p className={s.tacticField}>
            <span className={s.fieldLabel}>Where the pairs diverge</span>
            {a.risers.length + a.fallers.length === 0
              ? "Your two bars sit at nearly the same height in every group: nothing in your repertoire changes materially once a colleague resists."
              : `${a.risers.length + a.fallers.length} of the seven pairs differ by 0.20 or more between the two columns${
                  a.risers.length > 0 ? `, rising furthest on ${a.risers[0].label}` : ""
                }${a.fallers.length > 0 ? ` and falling furthest on ${a.fallers[0].label}` : ""}. Where the two bars are level, resistance changes nothing about how much you use that tactic.`}
          </p>
          <p className={s.tacticField}>
            <span className={s.fieldLabel}>What the band says</span>
            Bands come from this tactic&apos;s own column on the instrument&apos;s printed profile sheet — high at{" "}
            {REFERENCE_BANDS.Friendliness.high}+ for Friendliness, and a different raw value for every other tactic.
            A band is a position against that sheet, not against other people: no comparison group sits behind it.
            How the scoring works, and where it has to be read with care, is on page {P(13)}.
          </p>
        </div>
      </Page>

      {/* ============ PAGES 07–08 — TACTIC DETAIL ============ */}
      <Page n={7} totalPages={totalPages} year={year}>
        <Title
          eyebrow="Tactic by tactic · 1 of 2"
          title="Your Four Strongest Tactics"
          standfirst="Each tactic read against what it is, what your rating suggests about how you use it, and what changes when a colleague pushes back. In descending order of first-approach rating."
        />
        {detailFirst.map((t) => (
          <TacticCard key={t.key} t={t} />
        ))}
      </Page>

      <Page n={8} totalPages={totalPages} year={year}>
        <Title
          eyebrow="Tactic by tactic · 2 of 2"
          title="The Rest of Your Repertoire"
          standfirst="The three tactics you reported using least on first approach. A low rating is not a fault — but it does mark an option that may not be available to you when the situation calls for it."
        />
        {detailSecond.map((t) => (
          <TacticCard key={t.key} t={t} />
        ))}

        <SectionLabel>The shape of your repertoire</SectionLabel>
        <div className={s.indexRow}>
          <div className={s.indexCell}>
            <div className={s.indexLabel}>Tactics used at 3.0+ (Col I)</div>
            <div className={s.indexValue}>{a.breadthI} / 7</div>
            <div className={s.indexSub}>rated &ldquo;Occasionally&rdquo; or more often, on average</div>
          </div>
          <div className={s.indexCell}>
            <div className={s.indexLabel}>Tactics used at 3.0+ (Col II)</div>
            <div className={s.indexValue}>{a.breadthII} / 7</div>
            <div className={s.indexSub}>
              {a.breadthII === a.breadthI
                ? "unchanged under resistance"
                : a.breadthII > a.breadthI
                ? "wider under resistance"
                : "narrower under resistance"}
            </div>
          </div>
          <div className={s.indexCell}>
            <div className={s.indexLabel}>Spread, highest to lowest (Col I)</div>
            <div className={s.indexValue}>{fmt(a.rangeI)}</div>
            <div className={s.indexSub}>
              rating points between {a.byMeanI[0].label} and {a.byMeanI[6].label}
            </div>
          </div>
        </div>
      </Page>

      {/* ============ PAGE 09 — RESPONSE TO RESISTANCE ============ */}
      <Page n={9} totalPages={totalPages} year={year}>
        <Title
          eyebrow="Response to resistance"
          title="What Moves When a Colleague Pushes Back"
          standfirst="Column II asked the same 33 questions again, for the situation where your first attempt did not work. This page measures the differences and reads them."
        />

        <div className={s.escalationStrip}>
          <div className={s.escalationBadge}>{ip.escalation.label}</div>
          <div>
            <p className={s.escalationText}>{ip.escalation.summary}</p>
            <p className={`${s.metricLine} mono`}>{ip.escalation.metrics}</p>
          </div>
        </div>

        <div className={s.chartBox}>
          <TacticShiftChart
            rows={a.tactics.map((t) => ({ label: t.label, meanI: t.meanI, meanII: t.meanII, delta: t.deltaMean }))}
            height={176}
          />
          <p className={s.caption}>
            Hollow marker = first approach, solid marker = under resistance. The line is drawn only where the change
            reaches 0.20 of a rating point, the threshold this report treats as worth reading; blue rises, teal
            falls. These are descriptive thresholds on the answer scale, not tests of statistical significance —
            this instrument does not support those.
          </p>
        </div>

        <SectionLabel>Pressure against persuasion</SectionLabel>
        <div className={s.indexRow} style={{ gridTemplateColumns: "1fr 1fr 1fr" }}>
          <div className={s.indexCell}>
            <div className={s.indexLabel}>Pressure-based tactics</div>
            <div className={s.indexValue}>
              {fmt(a.pressureI)} <span style={{ color: "#94a3b8" }}>→</span> {fmt(a.pressureII)}
            </div>
            <div className={s.indexSub}>{signed(a.pressureDelta)} · Assertiveness, Sanctions, Higher Authority</div>
          </div>
          <div className={s.indexCell}>
            <div className={s.indexLabel}>Reason &amp; relationship tactics</div>
            <div className={s.indexValue}>
              {fmt(a.persuasionI)} <span style={{ color: "#94a3b8" }}>→</span> {fmt(a.persuasionII)}
            </div>
            <div className={s.indexSub}>
              {signed(a.persuasionDelta)} · Friendliness, Bargaining, Reason, Coalition
            </div>
          </div>
          <div className={s.indexCell}>
            <div className={s.indexLabel}>Tactics that moved materially</div>
            <div className={s.indexValue}>{a.risers.length + a.fallers.length} / 7</div>
            <div className={s.indexSub}>
              {a.risers.length} up, {a.fallers.length} down, {a.steady.length} within ±0.20
            </div>
          </div>
        </div>

        <SectionLabel>Reading the chart</SectionLabel>
        <div className={s.readingGrid}>
          <p className={s.tacticField}>
            <span className={s.fieldLabel}>What the markers show</span>
            Each tactic carries two markers: hollow for your first approach, solid for what you reported doing once
            a colleague resists. A long line between them is a tactic you use differently in the two situations; a
            pair sitting almost on top of each other is one you use the same way regardless.
          </p>
          <p className={s.tacticField}>
            <span className={s.fieldLabel}>What moved, and what did not</span>
            {a.risers.length + a.fallers.length === 0
              ? `None of the seven tactics moved by 0.20 or more. Your reported behaviour under resistance is, on this evidence, the same behaviour you open with.`
              : `${a.risers.length} tactic${a.risers.length === 1 ? "" : "s"} rose and ${a.fallers.length} fell by at least 0.20${
                  a.risers.length > 0 ? `, furthest on ${a.risers[0].label} at ${signed(a.risers[0].deltaMean)}` : ""
                }. ${
                  a.steady.length === 0
                    ? "Every tactic moved by at least that much; none held steady."
                    : `The remaining ${a.steady.length} stayed within ±0.20, which this report treats as no material change.`
                }`}
          </p>
          <p className={s.tacticField}>
            <span className={s.fieldLabel}>Whether your lead tactic changes</span>
            {a.leadChanged
              ? `It does. You open with ${a.leadI[0].label} and lead with ${a.leadII[0].label} once resisted — the switch this instrument is built to detect.`
              : `It does not. ${a.leadI[0].label} leads in both situations, so resistance changes the intensity of your approach rather than the approach itself.`}
          </p>
          <p className={s.tacticField}>
            <span className={s.fieldLabel}>What this cannot tell you</span>
            Column II asked what you would do if a first attempt failed — a hypothetical, answered in the same
            sitting as Column I. It records intention under imagined resistance, not what you were observed to do
            when resistance actually arrived.
          </p>
        </div>

      </Page>

      {/* ============ PAGE 10 — KEY FINDINGS ============ */}
      <Page n={10} totalPages={totalPages} year={year}>
        <Title
          eyebrow="What the ratings add up to"
          title="Key Findings"
          standfirst={`Four findings drawn from your ratings. Each names what the answers show, one way of reading it, and the statement numbers behind it — the scoring they rest on is set out on page ${P(13)}.`}
        />

        <div className={s.findingList}>
          {a.findings.map((f, i) => (
            <div key={f.id} className={s.keyFindingCard}>
              <div className={s.keyFindingHead}>
                <span className={`${s.keyFindingNum} mono`}>{P(i + 1)}</span>
                <div className={s.keyFindingTitle}>{f.title}</div>
              </div>
              <p className={s.keyFindingObs}>{f.observation}</p>
              <p className={`${s.metricLine} mono`}>{f.metrics}</p>
              <div className={s.keyFindingFoot}>
                <span className={s.fieldLabelInline}>A possible reading</span>
                {f.interpretation}
              </div>
              <div className={`${s.keyFindingEvidence} mono`}>
                Evidence: {f.evidence.map((e) => `Q${e.q}`).join(" · ")}
              </div>
            </div>
          ))}
        </div>

        <SectionLabel>Questions to sit with</SectionLabel>
        <div className={s.questionList}>
          {a.development.reflection.map((q, i) => (
            <div key={i} className={s.question}>
              <span className={s.questionNum}>{P(i + 1)}</span>
              <span>{q}</span>
            </div>
          ))}
        </div>
      </Page>

      {/* ============ PAGE 11 — SCENARIOS ============ */}
      <Page n={11} totalPages={totalPages} year={year}>
        <Title
          eyebrow="Workplace application · 1 of 2"
          title="Where This Shows Up"
          standfirst="Two situations your profile makes likely: what your ratings suggest you would reach for, and where the same ratings suggest that move may not be enough."
        />

        {a.scenarios.map((sc, i) => (
          <div key={i} className={s.scenario}>
            <div className={s.scenarioTitle}>
              Scenario {i + 1} · {sc.title}
            </div>
            <p className={s.findingText}>{sc.situation}</p>
            <div className={s.findingGrid}>
              <p className={s.findingText}>
                <span className={s.fieldLabel}>What your ratings point to</span>
                {sc.likelyMove}
              </p>
              <p className={s.findingText}>
                <span className={s.fieldLabel}>Where that may fall short</span>
                {sc.alternative}
              </p>
            </div>
            <p className={s.evidenceLine} style={{ marginBottom: 0 }}>
              {sc.evidenceNote}
            </p>
          </div>
        ))}
      </Page>

      {/* ============ PAGE 12 — DEVELOPMENT ============ */}
      <Page n={12} totalPages={totalPages} year={year}>
        <Title
          eyebrow="Workplace application · 2 of 2"
          title="What to Work On"
          standfirst={`Your priority is ${a.development.priorityTactic.label}, at ${fmt(
            a.development.priorityTactic.meanI
          )} of 5 on first approach — ${a.development.priorityRationale}`}
        />

        <div className={s.twoCol}>
          <div className={s.listCard}>
            <div className={`${s.sumTitle} mono`}>What to lean on</div>
            <ul className={s.bullets}>
              {a.development.leanOn.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          </div>
          <div className={`${s.listCard} ${s.listCardWarn}`}>
            <div className={`${s.sumTitle} mono`} style={{ color: "#92400e" }}>
              What to watch
            </div>
            <ul className={s.bullets}>
              {a.development.watchFor.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          </div>
        </div>

        <SectionLabel>A 30-day plan · {a.development.priorityTactic.label}</SectionLabel>
        <div className={s.roadmap}>
          {a.development.roadmap.map((w) => (
            <div key={w.week} className={s.weekRow}>
              <div>
                <div className={`${s.weekBadge} mono`}>{w.week.toUpperCase()}</div>
                <div className={s.weekFocus}>{w.focus}</div>
              </div>
              <p className={s.findingText}>
                <span className={s.fieldLabel}>Action</span>
                {w.action}
              </p>
              <p className={s.findingText}>
                <span className={s.fieldLabel}>Observable progress</span>
                {w.indicator}
              </p>
            </div>
          ))}
        </div>
      </Page>

      {/* ============ PAGE 13 — METHODOLOGY & YOUR DATA ============ */}
      <Page n={13} totalPages={totalPages} year={year}>
        <Title
          eyebrow="How to read these numbers"
          title="Methodology and Your Data"
          standfirst="The totals exactly as they are stored against your assessment, what the scoring can and cannot carry, and the limits that apply to every reading in this report."
        />

        <SectionLabel>Tactic totals, exactly as stored against your assessment</SectionLabel>
        <table className={s.table}>
          <thead>
            <tr>
              <th style={{ textAlign: "left" }}>Tactic</th>
              {a.tactics.map((t) => (
                <th key={t.key}>{t.label.split(" ")[0]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Statements</td>
              {a.tactics.map((t) => (
                <td key={t.key} className={`${s.num} ${s.muted}`}>
                  {t.itemCount}
                </td>
              ))}
            </tr>
            <tr>
              <td>Column I total</td>
              {a.tactics.map((t) => (
                <td key={t.key} className={s.num} style={{ fontWeight: 700 }}>
                  {t.rawI}
                </td>
              ))}
            </tr>
            <tr>
              <td>Column II total</td>
              {a.tactics.map((t) => (
                <td key={t.key} className={s.num} style={{ fontWeight: 700 }}>
                  {t.rawII}
                </td>
              ))}
            </tr>
            <tr>
              <td>Mean per statement (I)</td>
              {a.tactics.map((t) => (
                <td key={t.key} className={s.num}>
                  {fmt(t.meanI)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <p className={s.caption}>
          These totals are identical to the ones stored against your assessment. Nothing has been rescored.
        </p>

        <SectionLabel>How this report reads them</SectionLabel>
        <div className={s.methodProse}>
          <p>
            The seven tactics are measured by different numbers of statements — {a.byKey.Assertiveness.itemCount} for
            Assertiveness down to {a.byKey.Coalition.itemCount} for Coalition — so their totals run to different
            maximums and cannot be ranked against one another. Every comparison in this report therefore uses the
            mean rating per statement, on the same 1–5 scale you answered on. The raw totals above are shown in full
            and unchanged.
          </p>
          <p>
            That difference in length also sets how finely each tactic can be read. One rating point moves the
            Coalition mean by {fmt(a.byKey.Coalition.resolution)} against {fmt(a.byKey.Assertiveness.resolution)} for
            Assertiveness, so a small difference involving the shorter groups is less dependable than the same
            difference elsewhere. Where that affects a conclusion, the report says so on the page.
          </p>
          <p>
            Two figures in your stored record are not used here. The leading and trailing tactics it names are picked
            by raw total, which follows the length of each statement group rather than your answers; this report
            ranks them by mean per statement instead. The flexibility percentage it holds measures how uneven your
            totals are rather than how adaptable you are, so the breadth of your repertoire is reported directly in
            its place.
          </p>
        </div>

        <SectionLabel>Limits that apply to every reading</SectionLabel>
        <div className={s.caveatList}>
          {ip.caveats.map((c, i) => (
            <p key={i} className={s.caveatLine}>
              {c}
            </p>
          ))}
          {dq.cautions.map((c, i) => (
            <p key={`dq${i}`} className={s.caveatLine}>
              {c}
            </p>
          ))}
        </div>

        <div className={s.summaryNote}>
          <strong>Nothing was altered.</strong> Your answers and your stored scores are untouched. The record still
          holds the original totals, the original highest and lowest tactics (
          {a.legacy.highestI ? TACTIC_LABELS[a.legacy.highestI] : "—"} and{" "}
          {a.legacy.highestII ? TACTIC_LABELS[a.legacy.highestII] : "—"}) and the original flexibility percentages (
          {a.legacy.flexI}% and {a.legacy.flexII}%). This report reads them differently, and says so here rather
          than quietly substituting its own.
        </div>
      </Page>
    </>
  );
}

/* ------------------------------------------------------- compact tactic card */

/**
 * The detail pages carry three to four tactics each, so this is a compressed
 * reading rather than the full per-statement treatment: what the tactic is,
 * what the rating suggests, what resistance changes, and the figures behind it.
 * The per-statement ratings live on the methodology page.
 */
function TacticCard({ t }: { t: TacticAnalysis }) {
  const p = TACTIC_PROFILES[t.key];
  const n = TACTIC_NARRATIVE[t.key];
  const level = useLevel(t.meanI);
  const dir: ShiftDir = t.magnitude === "none" ? "steady" : t.direction === "up" ? "up" : "down";

  return (
    <div className={`${s.tacticCard} ${t.rankI === 1 ? s.tacticCardLead : ""}`}>
      <div className={s.tacticCardHead}>
        <div className={s.tacticCardName}>
          {t.label}
          <span className={`${s.tacticCardMeta} mono`}>
            {t.itemCount} statements · rank {t.rankI} → {t.rankII}
          </span>
        </div>
        <div className={s.tacticCardNums}>
          <span className={`${s.tacticCardMean} mono`}>{fmt(t.meanI)}</span>
          <span className={`${s.tacticCardArrow} mono`}>→</span>
          <span className={`${s.tacticCardMeanAlt} mono`}>{fmt(t.meanII)}</span>
          <BandPill band={t.bandI} />
        </div>
      </div>

      <p className={s.tacticCardDef}>{p.definition}</p>

      <div className={s.tacticCardGrid}>
        <p className={s.tacticField}>
          <span className={s.fieldLabel}>What this suggests</span>
          {n.portrait[level]}
        </p>
        <p className={s.tacticField}>
          <span className={s.fieldLabel}>When a colleague pushes back</span>
          {n.shift[dir]}
        </p>
      </div>

      <p className={s.tacticCardFoot}>
        {anchorFor(t.meanI)} on the scale you answered on
        {t.magnitude === "none"
          ? ", with no material change under resistance"
          : `, moving ${signed(t.deltaMean)} per statement under resistance`}
        . Strongest rating here: Q{t.topI.q} at {t.topI.rI} of 5.
        {t.itemCount <= 3 ? ` Only ${t.itemCount} statements measure this tactic, so read it as indicative.` : ""}
      </p>
    </div>
  );
}

