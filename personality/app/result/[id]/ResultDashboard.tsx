// The personality result dashboard: an executive summary of the assessment,
// not a web copy of the PDF.
//
// WHAT IS DELIBERATELY NOT HERE. Anything with a dedicated page in
// app/report/[id]/ lives there, reached by the "View detailed report" call to
// action — which is the only disclosure on this page. So no behavioural
// fingerprint (report p05), no quadrant maps (p09, and in any case a re-plot
// of four of the eight scales shown in full below), no response sheet (p16),
// no 30-day roadmap (p15), and no drawers. The static "what these dimensions
// mean" glossary is gone too: it read identically for every respondent.
//
// FOUR BANDS, nothing twice:
//   1  a KPI strip of four tiles, each carrying a fact the other three do not
//   2  one wide card with the quantitative truth — the three dimension scores,
//      in two encodings side by side
//   3  one narrow card with the positional read — the eight behavioural scales
//   4  three equal cards of short prose findings
// then a one-line meta strip.
//
// Scoring is never recomputed here; the stored result is passed through, and
// the analysis is the same one the PDF uses, so the two cannot disagree.
import React from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import {
  DomainRadar,
  QuadrantMap,
  ResponseGrid,
  Spectrum,
  TraitTriangle,
} from "@/components/report/ProfileCharts";
import { buildPersonalityAnalysis } from "@/lib/personality/insights";
import { areaShort, QUADRANT_MAPS, quadrantIndex } from "@/lib/personality/mapLabels";
import type { PersonalityScoreResult } from "@/lib/personality/scoring";
import type { Cat } from "@/lib/personality/scoringConfig";
import s from "./dashboard.module.css";

export interface DashboardProfileInput {
  full_name: string;
  organization?: string | null;
  designation?: string | null;
}

export interface DashboardAssessmentInput {
  id: string;
  completed_at?: string | null;
  created_at?: string | null;
  scores?: Partial<PersonalityScoreResult> | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  answers?: any;
}

/** The three kinds of statement the questionnaire mixes, and their share. */
const EVIDENCE = [
  ["self-report", "var(--dom)", "describe your behaviour"],
  ["attitude", "var(--soc)", "state an opinion"],
  ["recollection", "var(--ink3)", "recall the past"],
] as const;

/** Reserved for the dimensions, and for nothing else on this page. */
const DIM: Record<Cat, string> = {
  A: "var(--dom)",
  B: "var(--res)",
  C: "var(--soc)",
};

/**
 * The `k` highest (or lowest) values, as indices in rank order — but only as
 * far as the ranking is real. If the value at the cut ties the one just
 * outside it, the choice between them is arbitrary, so the list shrinks until
 * the boundary is a strict one. A respondent who agreed with everything gets
 * no ranking at all, which is the honest answer rather than three areas picked
 * out of a nine-way tie.
 */
function rankCut(values: number[], k: number, lowest = false): number[] {
  const order = values
    .map((_, i) => i)
    .sort((a, b) => (lowest ? values[a] - values[b] : values[b] - values[a]));
  let n = Math.min(k, order.length);
  while (n > 0 && n < order.length && values[order[n - 1]] === values[order[n]]) n--;
  return order.slice(0, n);
}

/** First sentence of a longer passage. */
function lead(text: string): string {
  const m = (text || "").match(/^.*?[.?!](?=\s|$)/);
  return (m ? m[0] : text || "").trim();
}

function Card({
  title,
  meta,
  zone,
  foot,
  centred,
  children,
}: {
  title: string;
  meta: string;
  zone: string;
  foot?: string;
  /** Centre a short body when the card stretches to match its row. */
  centred?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className={`${s.card} ${zone}`}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>{title}</h2>
        <span className={s.cardMeta}>{meta}</span>
      </div>
      <div className={`${s.cardBody} ${centred ? s.cardBodyCentred : ""}`}>{children}</div>
      {foot && <div className={s.cardFoot}>{foot}</div>}
    </section>
  );
}

export function ResultDashboard({
  profile,
  assessment,
  userEmail,
}: {
  profile: DashboardProfileInput;
  assessment: DashboardAssessmentInput;
  userEmail?: string | null;
}) {
  const scoreData = (assessment.scores || {}) as Partial<PersonalityScoreResult>;
  const percentages = (scoreData.percentages || { A: 0, B: 0, C: 0 }) as Record<Cat, number>;
  const a = buildPersonalityAnalysis(assessment.answers, percentages);

  const top = a.ranked[0];
  const bottom = a.ranked[2];
  const byIntensity = [...a.domains].sort((x, y) => y.intensity - x.intensity);
  const busiest = byIntensity[0];
  const quietest = byIntensity[byIntensity.length - 1];
  const agreed = a.orderedItems.filter((i) => i.agreed).length;
  const answered = a.dataQuality.answered;
  const behavioural = a.orderedItems.filter((i) => i.kind === "self-report").length;

  const shapeName =
    a.shape === "even" ? "Situational" : a.shape === "two-way" ? "Two-handed" : "Single-peaked";
  const spread = Math.round(top.pct - bottom.pct);

  // The radar and the ranked list beside it are handed the same index arrays,
  // so a badge on the chart can never name a different area from the list.
  const areaValues = a.domains.map((d) => d.intensity);
  const topAreas = rankCut(areaValues, 3);
  const lowAreas = rankCut(areaValues, 3, true);
  const ranksAgree = topAreas.length > 0 && lowAreas.length > 0;

  // The positioning map: one of the two crossings the report draws, the one
  // that answers "what do I lead with, and how fast".
  const cross = QUADRANT_MAPS[0];
  const blank = { left: "—", right: "—", position: 50, evidenceCount: 0 };
  const sx = a.spectra.find((p) => p.key === cross.xKey) ?? blank;
  const sy = a.spectra.find((p) => p.key === cross.yKey) ?? blank;
  const qi = quadrantIndex(sx.position, sy.position);

  return (
    <div className={s.shell}>
      <Header
        user={{ name: profile.full_name, email: userEmail }}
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

      <div className={s.titleBar}>
        <div className={s.titleLeft}>
          <div className={s.eyebrow}>How Do Others Perceive You? · {profile.full_name}</div>
          <h1 className={s.title}>{a.summary.headline}</h1>
        </div>
        <div className={s.titleActions}>
          <Link href={`/report/${assessment.id}`} className={s.cta}>
            View detailed report →
          </Link>
        </div>
      </div>

      <div className={s.grid}>
        {a.dataQuality.caution && <div className={s.caution}>{a.dataQuality.caution}</div>}

        {/* ── band 1 — four facts, no two the same ────────────────────── */}
        <div className={s.kpiStrip}>
          <div className={`${s.kpi} ${s.kpiLead}`}>
            <div className={s.kpiLabel}>Leading tendency</div>
            <div className={s.kpiValue}>{top.name}</div>
            <div className={s.kpiNote}>
              {spread === 0
                ? `Level with ${bottom.name}.`
                : `${spread} points clear of ${bottom.name}.`}
            </div>
          </div>

          <div className={s.kpi}>
            <div className={s.kpiLabel}>Profile shape</div>
            <div className={s.kpiValue}>{shapeName}</div>
            <div className={s.kpiNote}>
              {a.shape === "even"
                ? "You have working access to all three."
                : a.shape === "two-way"
                  ? "Two tendencies lead together."
                  : "One tendency sets the tone."}
            </div>
          </div>

          {/* The radar below names the busiest area, so this tile carries the
              number the radar only implies: how uneven the whole profile is. */}
          <div className={s.kpi}>
            <div className={s.kpiLabel}>Range across areas</div>
            <div className={s.kpiValue}>
              {Math.round((busiest.intensity - quietest.intensity) * 100)}
              <span className={s.kpiUnit}> pts</span>
            </div>
            <div className={s.kpiNote}>
              Between {areaShort(busiest.title).toLowerCase()} and{" "}
              {areaShort(quietest.title).toLowerCase()}. A wide range means a distinctly shaped
              profile.
            </div>
          </div>

          <div className={s.kpi}>
            <div className={s.kpiLabel}>Evidence base</div>
            <div className={s.kpiValue}>
              {agreed}
              <span className={s.kpiUnit}> / {answered}</span>
            </div>
            <div className={s.kpiNote}>
              Agreed. {behavioural} of the 73 describe behaviour; the rest state an opinion.
            </div>
          </div>
        </div>

        {/* ── band 2 — the quantitative truth, two encodings, one card ── */}
        <Card
          title="Your dimension profile"
          meta={`all ${answered} answers`}
          zone={s.barsZone}
          foot={a.shapeText}
        >
          <div className={s.bars}>
            {a.ranked.map((t) => (
              <div key={t.cat} className={s.barRow}>
                  <div className={s.barName} style={{ color: DIM[t.cat] }}>
                    {t.name}
                    <span className={s.barSub}>
                      {t.raw} / {t.max} items
                    </span>
                  </div>
                  <div className={s.barTrack}>
                    <div className={s.barNeutral} />
                    <div
                      className={s.barFill}
                      style={{
                        width: `${Math.max(1.5, Math.min(100, t.pct))}%`,
                        background: DIM[t.cat],
                      }}
                    />
                  </div>
                  <div className={s.barValue}>{Math.round(t.pct)}%</div>
                </div>
              ))}
            <div className={s.barAxis}>
              <span>0%</span>
              <span>hatched = 60–70% neutral zone</span>
              <span>100%</span>
            </div>
          </div>
        </Card>

        <Card
          title="Profile shape"
          meta="three dimensions"
          zone={s.radarZone}
          foot="The further a point sits from the centre, the more of that dimension's statements you endorsed."
        >
          <div className={s.radarWrap}>
            <TraitTriangle
              traits={a.ranked.map((t) => ({ cat: t.cat, name: t.name, pct: t.pct }))}
              size={226}
            />
          </div>
        </Card>

        {/* ── band 3 — the whole behavioural shape, and where it sits ─── */}
        <Card
          title="Your behavioural radar"
          meta={`${a.domains.length} areas`}
          zone={s.radarWideZone}
          foot="Each spoke is one area of workplace behaviour, plotted at the share of that area's statements you endorsed. A low spoke says as much as a high one — neither end is the better end."
        >
          <div className={s.radarLayout}>
            <div className={s.radarFigure}>
              <DomainRadar
                axes={a.domains.map((d) => ({
                  label: areaShort(d.title),
                  value: d.intensity,
                }))}
                top={topAreas}
                low={lowAreas}
              />
            </div>
            <div className={s.radarLists}>
              {ranksAgree ? (
                <>
                  <div className={s.rankGroup}>
                    <div className={s.rankLabel}>Most pronounced</div>
                    {topAreas.map((ix, i) => (
                      <div key={ix} className={s.rankRow}>
                        <span className={s.rankNum}>{i + 1}</span>
                        <span className={s.rankName}>{areaShort(a.domains[ix].title)}</span>
                        <span className={s.rankVal}>
                          {Math.round(a.domains[ix].intensity * 100)}%
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className={s.rankGroup}>
                    <div className={s.rankLabel}>Least pronounced</div>
                    {lowAreas.map((ix, i) => (
                      <div key={ix} className={s.rankRow}>
                        <span className={`${s.rankNum} ${s.rankNumHollow}`}>{i + 1}</span>
                        <span className={s.rankName}>{areaShort(a.domains[ix].title)}</span>
                        <span className={s.rankVal}>
                          {Math.round(a.domains[ix].intensity * 100)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className={s.rankGroup}>
                  <div className={s.rankLabel}>No area stands out</div>
                  <p className={s.rankNote}>
                    You answered the same way across every area, so the radar is an even ring and
                    there is no highest or lowest to name. That is a fact about the answering
                    rather than about you — a report built on it can say very little.
                  </p>
                </div>
              )}
            </div>
          </div>
        </Card>

        <Card
          title={cross.title}
          meta="two scales crossed"
          zone={s.mapZone}
          foot="The four regions are descriptions of behaviour, not personality types — this questionnaire establishes no typology."
        >
          <div className={s.quadLayout}>
            <QuadrantMap
              xLeft={sx.left}
              xRight={sx.right}
              yTop={sy.left}
              yBottom={sy.right}
              x={sx.position}
              y={sy.position}
              quadrants={cross.quadrants}
              active={qi}
            />
            <div className={s.quadRead}>
              <div className={s.quadReadLabel}>You sit here</div>
              <div className={s.quadReadName}>{cross.quadrants[qi]}</div>
              <p className={s.quadReadBody}>{lead(cross.reads[qi])}</p>
            </div>
          </div>
        </Card>

        {/* ── band 4 — the positional read ────────────────────────────── */}
        <Card
          title="Where you sit"
          meta="eight scales"
          zone={s.scalesZone}
          foot="Neither end is the better end. A marker drawn in grey rests on very few responses."
        >
          <div className={s.scales}>
            {a.spectra.map((sp) => (
              <div key={sp.key} className={s.scale}>
                <Spectrum
                  left={sp.left}
                  right={sp.right}
                  position={sp.position}
                  faint={sp.evidenceCount < 2}
                />
              </div>
            ))}
          </div>
        </Card>

        <Card
          title="How you answered"
          meta={`${agreed} / ${answered} agreed`}
          zone={s.answersZone}
          foot="One square per statement, grouped by the dimension it counts towards. A filled square is an Agree."
        >
          <div className={s.answersLayout}>
            {/* Capped in CSS: stretched to the full card the squares grew to
                fifty pixels a side and the figure stopped reading as a grid. */}
            <div className={s.answersFigure}>
              <ResponseGrid
                items={a.orderedItems.map((i) => ({ id: i.id, agreed: i.agreed, cat: i.cat }))}
              />
            </div>
            <div className={s.answersMix}>
              <div className={s.rankLabel}>What the 73 statements ask</div>
              {EVIDENCE.map(([kind, colour, label]) => {
                const n = a.orderedItems.filter((i) => i.kind === kind).length;
                return (
                  <div key={kind} className={s.mixRow}>
                    <div className={s.mixHead}>
                      <span className={s.mixCount}>{n}</span>
                      <span className={s.mixName}>{label}</span>
                    </div>
                    <span className={s.mixTrack}>
                      <span
                        className={s.mixFill}
                        style={{ width: `${(n / 73) * 100}%`, background: colour }}
                      />
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        {/* ── band 5 — three equal cards of prose ─────────────────────── */}
        <Card
          title="Potential strengths"
          meta="across answers"
          zone={s.thirdZone}
          foot="Each rests on more than one of your answers, not a single statement."
        >
          <div className={s.findList}>
            {a.strengths.slice(0, 3).map((f) => (
              <div key={f.key} className={s.find}>
                <span className={s.glyph} aria-hidden="true">
                  +
                </span>
                <div>
                  <div className={s.findTitle}>{f.title}</div>
                  <p className={s.findBody}>{lead(f.interpretation)}</p>
                </div>
              </div>
            ))}
            {a.strengths.length === 0 && (
              <p className={s.findBody}>
                Your answers did not endorse enough behavioural statements for this to say much
                with confidence — a result about the answers rather than about you.
              </p>
            )}
          </div>
        </Card>

        <Card
          title="Worth reflecting on"
          meta="nothing here is a fault"
          zone={s.thirdZone}
          foot="Places where a strength has a cost, or where your answers point two ways at once."
        >
          <div className={s.findList}>
            {a.blindSpots.slice(0, 3).map((f) => (
              <div key={f.key} className={s.find}>
                <span className={s.glyph} aria-hidden="true">
                  !
                </span>
                <div>
                  <div className={s.findTitle}>{f.title}</div>
                  <p className={s.findBody}>{lead(f.implication)}</p>
                </div>
              </div>
            ))}
            {a.blindSpots.length === 0 && (
              <p className={s.findBody}>
                No combination of your answers pointed clearly in two directions at once. Rather
                than manufacture a concern, this is left as it stands.
              </p>
            )}
          </div>
        </Card>

        <Card
          title="What to work on"
          meta="drawn from your answers"
          zone={s.thirdZone}
          foot="Chosen from what you endorsed, not from generally sound advice. The full plan is in the report."
        >
          <div className={s.findList}>
            {a.priorities.map((p, i) => (
              <div key={p.key} className={s.find}>
                <span className={s.findNum} aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <div className={s.findTitle}>{p.title}</div>
                  <p className={s.findBody}>{lead(p.rationale)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* ── meta strip, one line ────────────────────────────────────── */}
        <div className={s.metaStrip}>
          <span>{a.citedIds.length} of 73 statements cited directly in your report</span>
          <span className={s.metaSep}>·</span>
          <span>Compared within your own answers, not against other people</span>
          <span className={s.metaSep}>·</span>
          <span>A self-report of workplace behaviour — not a diagnosis or a validated type</span>
        </div>
      </div>
    </div>
  );
}
