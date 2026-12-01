// The middle content pages of "How Do Others Perceive You?" — pages 04 to 14
// of 17. The cover, the tool-suite page, the contents page and the three
// closing pages are rendered by page.tsx and are not touched here.
//
// DESIGN BRIEF FOR THIS SECTION. This reads as a psychometric profile, not a
// scorecard and not an essay:
//
//   * a chart carries each page, and the writing explains the chart rather
//     than substituting for it;
//   * prose is cut to what a reader will actually read — a standfirst, a
//     caption, a short read. No paragraph runs past four lines;
//   * the three percentages appear in exactly two places (the radar on 04 and
//     the record on 14) and nowhere else. Every other figure on these pages is
//     a position on a continuum, derived from the respondent's own answers;
//   * statement numbers are not printed beside claims. The full mapping lives
//     on page 14, so the evidence trail is intact without the pages reading
//     like a citation index.
//
// Everything comes from buildPersonalityAnalysis(), which works only from the
// respondent's 73 answers. Scoring is never recomputed here.
import React from "react";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import {
  DomainProfile,
  ResponseGrid,
  QuadrantMap,
  Spectrum,
  TensionArrows,
  TraitTriangle,
  WeekRail,
  TRAIT_COLOR,
} from "@/components/report/ProfileCharts";
import type {
  DimensionAnalysis,
  DomainReading,
  Finding,
  PersonalityAnalysis,
  SpectrumReading,
} from "@/lib/personality/insights";
import type { Cat } from "@/lib/personality/scoringConfig";
import { AREA_SHORT, QUADRANT_MAPS, quadrantIndex } from "@/lib/personality/mapLabels";
import s from "./middle.module.css";

interface Props {
  a: PersonalityAnalysis;
  totalPages: number;
  year: number;
}

/* ──────────────────────────────────────────────────────────── page frame */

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
          <div className={s.headTitle}>How Do Others Perceive You?</div>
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

function Title({
  eyebrow,
  title,
  standfirst,
}: {
  eyebrow: string;
  title: string;
  standfirst?: string;
}) {
  return (
    <div className={s.titleBlock}>
      <div className={`${s.eyebrow} mono`}>{eyebrow}</div>
      <h2 className={`${s.h2} serif`}>{title}</h2>
      {standfirst && <p className={s.standfirst}>{standfirst}</p>}
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <div className={`${s.sectionLabel} mono`}>{children}</div>;
}

function Caption({ children }: { children: React.ReactNode }) {
  return <p className={s.caption}>{children}</p>;
}

/* ────────────────────────────────────────────────────────────── trimming */

/** First sentence only — the rule text leads with its claim, so this is the claim. */
function lead(text: string): string {
  const m = (text || "").match(/^.*?[.?!](?=\s|$)/);
  return (m ? m[0] : text || "").trim();
}

/** First two sentences, for places with a little more room. */
function lead2(text: string): string {
  const parts = (text || "").split(/(?<=[.?!])\s+/);
  return parts.slice(0, 2).join(" ").trim();
}

function clamp(text: string, n: number): string {
  const t = (text || "").trim();
  return t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…";
}

/* ──────────────────────────────────────────────────── plain-language scale */

/* ─────────────────────────────────────────────────────── small components */

/**
 * The profile shape in one word. Page 04 and page 05 both name it, and before
 * this they disagreed — "Single-peaked" in one place, "Focused" in the other,
 * for the same respondent. One table, read twice.
 */
const SHAPE_WORD: Record<PersonalityAnalysis["shape"], string> = {
  even: "Adaptable",
  "two-way": "Two-sided",
  "single-peak": "Focused",
};

const TRAIT_BLURB: Record<Cat, string> = {
  A: "Directness, decisiveness, taking charge",
  B: "Reflection, caution, structure",
  C: "Sociability, expressiveness, relationships",
};

/** A compact read on one behavioural area: title, meter, one or two lines. */
function AreaCard({ d, lines = 2 }: { d: DomainReading; lines?: number }) {
  const pct = Math.round(d.intensity * 100);
  return (
    <div className={s.areaCard}>
      <div className={s.areaHead}>
        <span className={s.areaTitle}>{d.title}</span>
        <span className={s.areaMeterWrap}>
          <span className={s.areaMeterTrack}>
            <span className={s.areaMeterFill} style={{ width: `${Math.max(3, pct)}%` }} />
          </span>
        </span>
      </div>
      {d.signals.slice(0, lines).map((sig, i) => (
        <p key={i} className={s.areaLine}>
          {i === 0 ? lead2(sig.text) : lead(sig.text)}
        </p>
      ))}
    </div>
  );
}

/**
 * One continuum, with the sentence that says what this respondent's marker
 * means. The engine has always written that sentence and the report never
 * printed it, so eight labelled scales arrived on the page with nothing to
 * tell the reader what sitting at one end of any of them was supposed to say
 * about them. The chart is the evidence; the line underneath is the point.
 */
function ScaleRow({ sp }: { sp: SpectrumReading }) {
  return (
    <div className={s.spectrumMini}>
      <Spectrum
        left={sp.left}
        right={sp.right}
        position={sp.position}
        faint={sp.evidenceCount < 2}
      />
      <p className={s.scaleCaption}>{sp.caption}</p>
    </div>
  );
}

function StatTile({
  value,
  label,
  tone,
  phrase,
}: {
  value: string;
  label: string;
  tone?: string;
  /** The value is words rather than a figure, so set it smaller and wrap it. */
  phrase?: boolean;
}) {
  return (
    <div className={s.stat}>
      <div className={`${s.statLabel} mono`}>{label}</div>
      <div
        className={`${s.statNum} ${phrase ? s.statPhrase : "mono"}`}
        style={tone ? { color: tone } : undefined}
      >
        {value}
      </div>
    </div>
  );
}

/**
 * The sentence the engine builds from the answers themselves, with the
 * statement numbers taken out. A reader who is told "you are good at X" wants
 * to know what they said that produced it; the numbers are the audit trail and
 * belong on the record page, the words belong here.
 */
function evidenceLine(evidence: string): string {
  return (evidence || "")
    .replace(/\s*\(\d+\)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** 0 = headline only, 1 = plus the alternative, 2 = plus a question to ask. */
type Depth = 0 | 1 | 2;

/** Fewer tiles on a page, more said in each. */
function depthFor(count: number): Depth {
  if (count >= 9) return 0;
  if (count >= 6) return 1;
  return 2;
}

function FindingTile({ f, accent, depth }: { f: Finding; accent: string; depth: Depth }) {
  return (
    <div className={s.tile} style={{ borderTopColor: accent }}>
      <div className={s.tileTitle}>{f.title}</div>
      <p className={s.tileBody}>{depth >= 2 ? f.interpretation : lead2(f.interpretation)}</p>
      {depth >= 1 && (
        <p className={s.tileAlt}>
          <strong>Or:</strong> {depth >= 2 ? f.alternative : clamp(f.alternative, 120)}
        </p>
      )}
      {f.whereItHelps && (
        <p className={s.tileWhere}>{depth >= 2 ? f.whereItHelps : clamp(f.whereItHelps, 115)}</p>
      )}
      {depth >= 2 && (
        <>
          <p className={s.evidenceQuote}>{clamp(evidenceLine(f.evidence), 230)}</p>
          <p className={s.watchAsk}>
            <strong>Ask yourself:</strong> {f.reflection}
          </p>
        </>
      )}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────── the pages */


/**
 * One of the three dimension pages (06-08). Everything on it comes from that
 * dimension's own statements and the respondent's answers to them, so the page
 * describes what this questionnaire measured rather than what the dimension's
 * label means in general.
 */
/** Short forms of the behavioural area names, for the narrow chart labels on
 *  the dimension pages. The full names are set in evidenceMap.ts and used
 *  wherever there is room for them; truncating those mid-phrase produced
 *  labels like "Decision-making and…". */

function DimensionPage({
  d,
  trait,
  n,
  totalPages,
  year,
  ordinal,
}: {
  d: DimensionAnalysis;
  trait: PersonalityAnalysis["traits"][Cat];
  n: number;
  totalPages: number;
  year: number;
  ordinal: string;
}) {
  const colour = TRAIT_COLOR[d.cat];

  return (
    <Page n={n} totalPages={totalPages} year={year}>
      <Title
        eyebrow={`Dimension in depth \u00b7 ${ordinal} of 3`}
        title={`The ${d.name} Dimension`}
        standfirst={`This page is about one side of how you work: ${d.name.toLowerCase()} behaviour \u2014 what it covers, how much of it you recognised in yourself, and what the people around you are likely to see as a result.`}
      />

      <div className={s.panel}>
        <div className={`${s.panelCaption} mono`}>Where it shows up</div>
        <div className={s.areaBars}>
          {d.areas.slice(0, 7).map((ar) => (
            <div key={ar.title} className={s.areaBarRow}>
              <span className={s.areaBarLabel}>{AREA_SHORT[ar.title] ?? ar.title}</span>
              <span className={s.areaBarTrack}>
                <span
                  className={s.areaBarFill}
                  style={{
                    width: `${Math.max(3, (ar.endorsed / Math.max(1, ar.total)) * 100)}%`,
                    background: colour,
                  }}
                />
              </span>
              <span className={`${s.areaBarNum} mono`}>
                {ar.endorsed}/{ar.total}
              </span>
            </div>
          ))}
        </div>
        <Caption>
          Each bar is the share of that area&apos;s {d.name.toLowerCase()} statements you
          endorsed. You endorsed {trait.behaviouralCount} of the {trait.behaviouralTotal} in the
          group that describe your own behaviour.
        </Caption>
      </div>

      <div>
        <Label>What your answers say</Label>
        <div className={s.stackTight}>
          {d.reads.map((r, i) => (
            <p key={i} className={s.areaLine}>
              {r.text}
            </p>
          ))}
          {d.reads.length === 0 && (
            <p className={s.areaLine}>
              Your answers in this group were too evenly split to read a clear tendency from. The
              individual statements below are a better guide than the dimension as a whole.
            </p>
          )}
        </div>
      </div>

      <div className={s.grid2}>
        <div className={s.panelSoft} style={{ borderTop: `2px solid #0d9488` }}>
          <div className={`${s.panelCaption} mono`}>Strengths</div>
          {d.strengths.length > 0 ? (
            d.strengths.map((f) => (
              <div key={f.key} style={{ marginBottom: 6 }}>
                <div className={s.tileTitle}>{f.title}</div>
                <p className={s.pTight}>{lead2(f.interpretation)}</p>
              </div>
            ))
          ) : (
            <p className={s.pTight}>
              No combination of your answers in this group formed a pattern strong enough to report
              as a strength. That is a result about the answers, not a judgement about you.
            </p>
          )}
          {d.strengths.length > 0 && (
            <p className={s.tileWhere} style={{ marginTop: 4 }}>
              <strong>Works best:</strong> {d.worksWhen}
            </p>
          )}
        </div>

        <div className={s.panelSoft} style={{ borderTop: `2px solid #b45309` }}>
          <div className={`${s.panelCaption} mono`}>Trade-offs</div>
          {d.tradeoffs.length > 0 ? (
            d.tradeoffs.map((f) => (
              <div key={f.key} style={{ marginBottom: 6 }}>
                <div className={s.tileTitle}>{f.title}</div>
                <p className={s.pTight}>{lead2(f.interpretation)}</p>
              </div>
            ))
          ) : (
            <p className={s.pTight}>
              Nothing in this group pointed in two directions at once, so there is no trade-off to
              report here.
            </p>
          )}
          {d.tradeoffs.length > 0 && (
            <p className={s.tileWhere} style={{ marginTop: 4, color: "#92400e" }}>
              <strong>Costs most:</strong> {d.costsWhen}
            </p>
          )}
        </div>
      </div>

    </Page>
  );
}

export function ReportMiddle({ a, totalPages, year }: Props) {
  const P = (n: number) => ({ n, totalPages, year });
  const sum = a.summary;
  const dom = (k: string) => a.domains.find((d) => d.domain === k)!;

  const byIntensity = [...a.domains].sort((x, y) => y.intensity - x.intensity);
  const busiest = byIntensity[0];
  const quietest = byIntensity[byIntensity.length - 1];

  // Page 10 carries strength tiles above, and "not endorsed" chips below. The
  // two trade off against each other: a respondent who endorsed almost
  // everything has many strengths and no gaps to list, and the reverse for one
  // who endorsed little. Sizing the tile count off the chip count keeps the
  // page full either way without padding it.
  const strengths = a.strengths.slice(0, 8);
  // Depth compensates for count: a profile that yields only a couple of
  // strengths gives each tile its alternative reading as well, so the page
  // carries the same weight as one with six. Keying this off the chip count
  // was wrong -- the two vary independently.
  const strengthDepth = depthFor(strengths.length);
  const blindSpots = a.blindSpots.slice(0, 4);
  const tensions = a.tensions.slice(0, 2);
  // Fewer cards on a page means each one can afford to say more.
  const blindDeep = depthFor(blindSpots.length) >= 1;
  const prioDeep = a.priorities.length <= 3;

  const weekLabels = a.roadmap.map((w) => clamp(w.focus.split(",")[0], 22));

  return (
    <>
{/* ═══════════════ PAGE 04: PROFILE AT A GLANCE ════════════════════ */}
      <Page {...P(4)}>
        <Title
          eyebrow="Executive summary"
          title="Your Profile at a Glance"
          standfirst={sum.headline + "."}
        />

        {a.dataQuality.caution && (
          <div className={s.caution}>{clamp(a.dataQuality.caution, 300)}</div>
        )}

        <div className={s.heroSplit}>
          <div className={s.panel}>
            <div className={`${s.panelCaption} mono`}>Trait profile</div>
            <TraitTriangle
              traits={a.ranked.map((t) => ({ cat: t.cat, name: t.name, pct: t.pct }))}
            />
            <Caption>
              The further a point reaches from the centre, the more of that way of working you
              recognised in yourself. Inside the grey ring is the middle ground, where a reading is
              neither high nor low.
            </Caption>
          </div>

          <div className={s.stackTight}>
            <div className={s.shapeBadge}>
              <div className={`${s.shapeLabel} mono`}>Profile shape</div>
              <div className={s.shapeValue}>{SHAPE_WORD[a.shape]}</div>
              <p className={s.shapeNote}>{clamp(a.shapeText, 118)}</p>
            </div>

            {(["A", "B", "C"] as Cat[]).map((c) => (
              <div key={c} className={s.traitMini} style={{ borderLeftColor: TRAIT_COLOR[c] }}>
                <span className={s.traitMiniName} style={{ color: TRAIT_COLOR[c] }}>
                  {a.traits[c].name}
                </span>
                <span className={s.traitMiniBlurb}>{TRAIT_BLURB[c]}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <Label>What stands out about you</Label>
          <div className={s.grid2}>
            {sum.distinctive.slice(0, 6).map((d) => (
              <div key={d.id} className={s.charRow}>
                <span className={`${d.agreed ? s.dotYes : s.dotNo} mono`} />
                <p className={s.charText}>{clamp(d.claim, 128)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Strengths down the left, watch-outs down the right, so the two
            columns read as a pair rather than a sequence. */}
        <div className={s.grid2}>
          {[0, 1].map((row) => {
            const st = sum.strengths[row];
            const to = sum.tradeoffs[row];
            if (!st && !to) return null;
            return (
              <React.Fragment key={row}>
                {st ? (
                  <div className={s.calloutGood}>
                    <div className={`${s.calloutLabel} mono`}>
                      {row === 0 ? "Chief strength" : "Also a strength"}
                    </div>
                    <div className={s.calloutTitle}>{st.title}</div>
                    <p className={s.calloutBody}>{lead2(st.text)}</p>
                  </div>
                ) : (
                  <div />
                )}
                {to ? (
                  <div className={s.calloutWatch}>
                    <div className={`${s.calloutLabel} mono`}>
                      {row === 0 ? "Chief watch-out" : "Also worth watching"}
                    </div>
                    <div className={s.calloutTitle}>{to.title}</div>
                    <p className={s.calloutBody}>{lead2(to.text)}</p>
                  </div>
                ) : (
                  <div />
                )}
              </React.Fragment>
            );
          })}
        </div>

        <div className={s.panelSoft}>
          <p className={s.pTight}>{sum.overview}</p>
        </div>
      </Page>

      {/* ══ PAGE 05: PROFILE STRUCTURE ═══════════════════════════════════ */}
      <Page {...P(5)}>
        <Title
          eyebrow="Profile structure"
          title="How Your Three Dimensions Compare"
          standfirst="The three groups side by side, and the nine behavioural areas underneath them. A gap of a few points between two dimensions is not a meaningful difference, and nothing in this report is built on one."
        />

        <div className={s.panel}>
          <div className={`${s.panelCaption} mono`}>Dimension comparison</div>
          <div className={s.traitChart}>
            {a.ranked.map((t) => (
              <div key={t.cat} className={s.traitRow}>
                <div>
                  <div className={s.traitName} style={{ color: TRAIT_COLOR[t.cat] }}>
                    {t.name}
                  </div>
                  <div className={s.traitSub}>{TRAIT_BLURB[t.cat]}</div>
                </div>
                <div className={s.traitTrack}>
                  <div className={s.neutralBand} />
                  <div
                    className={s.traitFill}
                    style={{
                      width: `${Math.max(1.5, Math.min(100, t.pct))}%`,
                      background: TRAIT_COLOR[t.cat],
                      opacity: 0.85,
                    }}
                  />
                </div>
                <div className={`${s.traitValue} mono`}>{Math.round(t.pct)}%</div>
              </div>
            ))}
          </div>
          <div className={`${s.chartLegend} mono`} style={{ marginTop: 8 }}>
            <span>Low</span>
            <span>Shaded band = the middle ground, neither high nor low</span>
            <span>High</span>
          </div>
        </div>

        <div className={s.panelAccent}>
          <div className={`${s.panelCaption} mono`}>What the shape means</div>
          <p className={s.p} style={{ color: "#0f172a", marginBottom: 6 }}>
            {a.shapeText}
          </p>
          <p className={s.p}>{sum.interaction}</p>
        </div>

        <div className={s.panel}>
          <div className={`${s.panelCaption} mono`}>Behavioural fingerprint</div>
          <DomainProfile
            domains={a.domains.map((d) => ({ title: d.title, intensity: d.intensity }))}
          />
          <Caption>
            Nine everyday areas of working life, and how much of each you recognised in yourself. A
            quiet area says as much about you as a busy one &mdash; both ends of every scale are
            ways people work effectively.
          </Caption>
        </div>

        <div className={s.statRow}>
          <StatTile
            value={AREA_SHORT[busiest.title] ?? busiest.title}
            label="Most active area"
            tone="#1d4ed8"
            phrase
          />
          <StatTile
            value={AREA_SHORT[quietest.title] ?? quietest.title}
            label="Quietest area"
            tone="#64748b"
            phrase
          />
          <StatTile value={SHAPE_WORD[a.shape]} label="Profile shape" phrase />
        </div>
      </Page>

      {/* ══ PAGES 06-08: THE THREE DIMENSIONS IN DEPTH ═══════════════════ */}
      {(["A", "B", "C"] as Cat[]).map((c, i) => (
        <DimensionPage
          key={c}
          d={a.dimensions[c]}
          trait={a.traits[c]}
          n={6 + i}
          totalPages={totalPages}
          year={year}
          ordinal={["One", "Two", "Three"][i]}
        />
      ))}

      {/* ══ PAGE 09: INTEGRATED PERSONALITY STRUCTURE ════════════════════ */}
      <Page {...P(9)}>
        <Title
          eyebrow="Integrated structure"
          title="How the Three Work Together"
          standfirst="The dimensions are not three separate descriptions of you. What follows is how they combine, where they reinforce each other, and where they pull apart."
        />

        <div className={s.panelAccent}>
          <p className={s.p} style={{ color: "#0f172a" }}>
            {sum.interaction}
          </p>
        </div>

        <div className={s.grid2}>
          {QUADRANT_MAPS.map((qm) => {
            const sx = a.spectra.find((p) => p.key === qm.xKey);
            const sy = a.spectra.find((p) => p.key === qm.yKey);
            if (!sx || !sy) return null;
            const idx = quadrantIndex(sx.position, sy.position);
            return (
              <div key={qm.key} className={s.spectrumCard}>
                <div className={s.tileTitle} style={{ marginBottom: 4 }}>
                  {qm.title}
                </div>
                <QuadrantMap
                  xLeft={sx.left}
                  xRight={sx.right}
                  yTop={sy.left}
                  yBottom={sy.right}
                  x={sx.position}
                  y={sy.position}
                  quadrants={qm.quadrants}
                  active={idx}
                />
                <div className={s.quadRead}>
                  <span className={`${s.quadReadLabel} mono`}>You sit here</span>
                  {qm.quadrants[idx]}
                </div>
                <p className={s.pTight} style={{ marginTop: 5 }}>
                  {lead(qm.reads[idx])}
                </p>
              </div>
            );
          })}
        </div>

        <div>
          <Label>The eight scales these cross</Label>
          <div className={s.spectrumGrid}>
            {a.spectra.map((sp) => (
              <ScaleRow key={sp.key} sp={sp} />
            ))}
          </div>
          <Caption>
            Neither end of any scale is the better end to be at. A marker near the middle means you
            answered both ways and the behaviour depends on the situation; a marker drawn in grey
            is a tentative reading rather than a firm one.
          </Caption>
        </div>
      </Page>

      {/* ══ PAGE 10: COMMUNICATION AND WORKPLACE BEHAVIOUR ═════════════════════════ */}
      <Page {...P(10)}>
        <Title
          eyebrow="Behaviour in detail · 1 of 2"
          title="Speaking, Deciding, Taking a Position"
          standfirst="How you come across when you speak, how you arrive at a decision, and how hard you push a view once you hold one. The bar beside each heading shows how much of that area you recognised in yourself."
        />

        <div className={`${s.stack} ${s.fill}`}>
          <AreaCard d={dom("communication")} lines={7} />
          <AreaCard d={dom("decision")} lines={7} />
          <AreaCard d={dom("assertiveness")} lines={7} />
        </div>

        <div>
          <Label>Where that puts you</Label>
          <div className={s.spectrumGrid}>
            {["directness", "pace", "steering", "openness"].map((k) => {
              const sp = a.spectra.find((x) => x.key === k);
              return sp ? <ScaleRow key={k} sp={sp} /> : null;
            })}
          </div>
        </div>
      </Page>

      {/* ══ PAGE 11: RELATIONSHIPS, PRESSURE AND OUTLOOK ═══════════════════════════ */}
      <Page {...P(11)}>
        <Title
          eyebrow="Behaviour in detail · 2 of 2"
          title="People, Pressure and Outlook"
          standfirst="How you work with people one to one and in a group, how you regard yourself, how you hold up when the plan stops applying, and where your energy comes from."
        />

        <div className={`${s.stack} ${s.fill}`}>
          <AreaCard d={dom("interpersonal")} lines={3} />
          <AreaCard d={dom("social")} lines={3} />
          <AreaCard d={dom("selfregard")} lines={3} />
          <AreaCard d={dom("planning")} lines={3} />
          <AreaCard d={dom("composure")} lines={2} />
          <AreaCard d={dom("drive")} lines={2} />
        </div>

        <div>
          <Label>Where that puts you</Label>
          <div className={s.spectrumGrid}>
            {["focus", "expression", "certainty", "sociability"].map((k) => {
              const sp = a.spectra.find((x) => x.key === k);
              return sp ? <ScaleRow key={k} sp={sp} /> : null;
            })}
          </div>
        </div>
      </Page>

      {/* ══ PAGE 12: STRENGTHS AND BEHAVIOURAL ADVANTAGES ══════════════════════════ */}
      <Page {...P(12)}>
        <Title
          eyebrow="Strengths"
          title="What You Have To Work With"
          standfirst="Patterns that run across more than one of your answers, and the situations where each is likely to be worth most."
        />

        <div className={`${s.grid2} ${s.fill}`}>
          {strengths.map((f) => (
            <FindingTile key={f.key} f={f} accent="#0d9488" depth={strengthDepth} />
          ))}
        </div>

        {strengths.length === 0 && (
          <div className={s.caution}>
            Your answers did not endorse enough behavioural statements for this section to say much
            with confidence — a result about the answers rather than about you.
          </div>
        )}

        {a.untappedStrengths.length > 0 && (
          <div>
            <Label>Room to grow</Label>
            <div className={s.chipWrap}>
              {a.untappedStrengths.slice(0, 10).map((u) => (
                <span key={u.id} className={s.chipMuted}>
                  {u.title}
                </span>
              ))}
            </div>
            <Caption>
              Useful habits you did not recognise in yourself. None of them is a shortcoming and
              nobody does all of them — but if you wanted to add one strength to the ones above,
              this is where it would come from.
            </Caption>
          </div>
        )}
      </Page>

      {/* ══ PAGE 13: BLIND SPOTS AND CONTRASTING TENDENCIES ════════════════════════ */}
      <Page {...P(13)}>
        <Title
          eyebrow="Watch-outs"
          title="What Is Worth Watching"
          standfirst="Nothing here is a fault. These are places where a strength has a cost attached, or where your own answers point in two directions at once."
        />

        <div className={`${s.stack} ${s.fill}`}>
          {blindSpots.map((f) => (
            <div key={f.key} className={s.watchCard}>
              <div className={s.watchTitle}>{f.title}</div>
              <p className={s.watchBody}>
                {blindDeep ? f.interpretation : lead2(f.interpretation)}
              </p>
              <p className={s.watchAlt}>
                <strong>Or:</strong> {blindDeep ? f.alternative : clamp(f.alternative, 150)}
              </p>
              {blindDeep && (
                <>
                  <p className={s.evidenceQuote}>{clamp(evidenceLine(f.evidence), 230)}</p>
                  <p className={s.watchAsk}>
                    <strong>Ask yourself:</strong> {f.reflection}
                  </p>
                </>
              )}
            </div>
          ))}
        </div>

        {tensions.length > 0 && (
          <div>
            <Label>Answers that pull against each other</Label>
            <div className={s.grid2}>
              {tensions.map((f) => (
                <div key={f.key} className={s.panel} style={{ padding: "9px 12px" }}>
                  <div className={s.tileTitle} style={{ marginBottom: 2 }}>
                    {f.title}
                  </div>
                  <TensionArrows
                    left={clamp(f.title.split(/\band\b|,|—/)[0], 30)}
                    right={clamp(
                      (f.title.split(/\band\b|,|—/)[1] || "the other side").trim(),
                      30
                    )}
                  />
                  <p className={s.pTight}>{lead(f.implication)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {a.clearedRisks.length > 0 && (
          <div>
            <Label>Checked, and not present</Label>
            <div className={s.chipWrap}>
              {a.clearedRisks.slice(0, 8).map((c) => (
                <span key={c.title} className={s.chipOk}>
                  {c.title}
                </span>
              ))}
            </div>
          </div>
        )}
      </Page>

      {/* ══ PAGE 14: DEVELOPMENT PRIORITIES ════════════════════════════════════════ */}
      <Page {...P(14)}>
        <Title
          eyebrow="Development"
          title="Three Priorities"
          standfirst="Chosen because of what you actually endorsed, not because they are generally sound advice. Everything else in this report is deliberately left out of the plan."
        />

        <div className={`${s.stack} ${s.fill}`}>
          {a.priorities.map((p, i) => (
            <div key={p.key} className={s.priority}>
              <div className={`${s.priorityNum} mono`}>{i + 1}</div>
              <div>
                <h3 className={s.priorityTitle}>{p.title}</h3>
                <p className={s.pTight}>{lead2(p.rationale)}</p>
                <ul className={s.practiceList}>
                  {p.practices.slice(0, prioDeep ? 3 : 2).map((pr, j) => (
                    <li key={j} className={s.practiceItem}>
                      {prioDeep ? pr : clamp(pr, 130)}
                    </li>
                  ))}
                </ul>
                <div className={s.indicator}>
                  <span className={`${s.indicatorLabel} mono`}>Working when</span>
                  {clamp(p.indicator, 130)}
                </div>
              </div>
            </div>
          ))}
        </div>

        {a.scenarios[0] && (
          <div className={s.scenario}>
            <div className={s.scenarioHead}>{a.scenarios[0].title}</div>
            <div className={s.scenarioBody}>
              <div className={s.scenarioStep}>
                <div className={`${s.scenarioKey} ${s.keySetup} mono`}>Situation</div>
                <p className={s.tileBody}>{clamp(a.scenarios[0].setup, 190)}</p>
              </div>
              <div className={s.scenarioStep}>
                <div className={`${s.scenarioKey} ${s.keyInstead} mono`}>Worth trying</div>
                <p className={s.tileBody}>{clamp(a.scenarios[0].tryInstead, 190)}</p>
              </div>
            </div>
          </div>
        )}
      </Page>

      {/* ══ PAGE 15: YOUR 30-DAY PLAN ══════════════════════════════════════════════ */}
      <Page {...P(15)}>
        <Title
          eyebrow="Thirty days"
          title="A Month You Could Actually Run"
          standfirst="Week one changes nothing on purpose. A month of deliberate practice beats a year of good intentions, and it starts with knowing where you are."
        />

        <div className={s.panel} style={{ padding: "12px 14px 6px" }}>
          <WeekRail weeks={4} labels={weekLabels} />
        </div>

        <div className={s.stack}>
          {a.roadmap.map((w) => (
            <div key={w.week} className={s.week}>
              <div className={s.weekTab}>
                <div className={`${s.weekTabLabel} mono`}>Week</div>
                <div className={`${s.weekTabNum} mono`}>{w.week}</div>
              </div>
              <div className={s.weekBody}>
                <h3 className={s.weekFocus}>{w.focus}</h3>
                <ul className={s.practiceList}>
                  {w.actions.slice(0, 2).map((act, i) => (
                    <li key={i} className={s.practiceItem}>
                      {clamp(act, 128)}
                    </li>
                  ))}
                </ul>
                <div className={s.indicator}>
                  <span className={`${s.indicatorLabel} mono`}>Progress</span>
                  {clamp(w.indicator, 120)}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div>
          <Label>Questions to sit with</Label>
          <div className={s.grid2}>
            {a.reflections.slice(0, 6).map((q, i) => (
              <p key={i} className={s.question}>
                <span className={`${s.questionMark} serif`}>?</span>
                {clamp(q, 118)}
              </p>
            ))}
          </div>
        </div>
      </Page>

      {/* ══ PAGE 16: WHAT YOU BELIEVE, AND HOW THIS WAS READ ═══════════════════════
          Roughly a third of the questionnaire asks for an opinion rather than a
          description of conduct. Those answers used to appear here as five bars
          with a count beside each, which told the reader how the instrument is
          built and nothing about themselves. The engine already writes a plain
          reading of each theme; this page prints the reading. */}
      <Page {...P(16)}>
        <Title
          eyebrow="Your outlook"
          title="What You Believe, and How That Was Read"
          standfirst="About a third of the questionnaire asks what you think rather than what you do. Convictions are not conduct, so they are reported here on their own — as views you hold, never as evidence of how you behave at work."
        />

        <div className={s.stackTight}>
          {a.values.map((v) => (
            <div key={v.key} className={s.panelSoft}>
              <div className={s.tileTitle}>{v.label}</div>
              <p className={s.pTight}>{v.reading}</p>
            </div>
          ))}
        </div>

        <div className={s.panel}>
          <div className={`${s.panelCaption} mono`}>Your answers, for the record</div>
          <ResponseGrid
            items={a.orderedItems.map((i) => ({ id: i.id, agreed: i.agreed, cat: i.cat }))}
          />
          <Caption>
            One square per statement, in the order you answered them. A filled square is an
            &ldquo;Agree&rdquo;; a pale one is a &ldquo;Disagree&rdquo;.
          </Caption>
        </div>

        <div className={s.grid2}>
          <div className={s.panelSoft}>
            <div className={`${s.panelCaption} mono`}>Where this reading came from</div>
            <p className={s.pTight}>
              Everything in this report was derived from your own answers by a fixed set of rules
              &mdash; the same answers would always produce the same report, and no language model
              was involved. Nothing here compares you with anyone else.
            </p>
          </div>
          <div className={s.panelSoft}>
            <div className={`${s.panelCaption} mono`}>How to hold it</div>
            <p className={s.pTight}>
              This is how you described yourself, not a diagnosis, an ability or a fixed type.
              Read each passage as a description to test against how colleagues actually
              experience you &mdash; the ones that make you wince are usually the useful ones.
            </p>
          </div>
        </div>
      </Page>
    </>
  );
}
