// Redesigned middle content of the Managerial Response Exercise report:
// the table of contents plus nine analysis pages. The cover, the tool-suite
// page and the three closing pages live in page.tsx and are untouched.

import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import {
  signed,
  signedCf,
  clipStatement,
  type Band,
  type ReportModel,
  type StyleRow,
  type StatementEvidence,
} from "@/lib/manager/reportModel";
import { STYLE_CONTENT } from "@/lib/manager/styleContent";
import {
  RadarChart,
  PositioningGrid,
  DonutChart,
  ShareBars,
} from "@/components/charts/ProfileCharts";
import type { StyleInterpretation } from "@/lib/manager/interpretation";
import {
  FinalScoreChart,
  CombinedProfileChart,
  ResponseMatrix,
  QuadrantGrid,
  BandProfileStrip,
  RoadmapTimeline,
} from "@/components/report/manager/ManagerCharts";
import page from "./page.module.css";
import m from "./middle.module.css";

const TOOL_LABEL = "Managerial Response Exercise";
const CONTENT_W = 682;

/** The five preference bands, weakest first, as the ladder renders them. */
const BAND_LADDER: Band[] = ["Very low", "Low", "Moderate", "High", "Very high"];

/** Walks the four quadrants in a circle, so neighbouring radar axes are related. */
const RADAR_ORDER = [
  "Deserter",
  "Bureaucrat",
  "Missionary",
  "Developer",
  "Executive",
  "Compromiser",
  "Benevolent Autocrat",
  "Autocrat",
];

const BRAND = "#1a56db";
const BRAND_PALE = "#aec9f7";

interface TocItem {
  page: number;
  title: string;
}

interface ReportMiddleProps {
  model: ReportModel;
  tocItems: TocItem[];
  /** Page number of the table of contents page (the first page rendered here). */
  startPage: number;
  totalPages: number;
}

function Shell({
  num,
  total,
  children,
}: {
  num: number;
  total: number;
  children: React.ReactNode;
}) {
  return (
    <section className={`report-page ${page.page}`}>
      <div className={m.inner}>
        <div className={m.head}>
          <InfopaceLogo height={28} />
          <span className={`${m.headTitle} mono`}>{TOOL_LABEL}</span>
        </div>
        <div className={m.body}>{children}</div>
        <div className={m.foot}>
          <div>©{new Date().getFullYear()} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
          <div className={`${m.footNum} mono`}>
            PAGE {String(num).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </div>
        </div>
      </div>
    </section>
  );
}

function Quote({ ev, declined = false }: { ev: StatementEvidence; declined?: boolean }) {
  return (
    <div className={m.quote}>
      <div className={m.quoteText}>&ldquo;{clipStatement(ev.text, 112)}&rdquo;</div>
      <div className={m.quoteMeta}>
        {declined ? "An option you were offered and did not take" : "An option you chose"}
      </div>
    </div>
  );
}

function StyleCard({
  s,
  note,
  lead = false,
}: {
  s: StyleRow;
  note: StyleInterpretation;
  /** The leading style on this page carries the band gloss and the fit note. */
  lead?: boolean;
}) {
  const c = STYLE_CONTENT[s.name];
  // Quote evidence that matches the claim: a statement they chose when the
  // style is prominent, one they passed over when it is not.
  const lowBand = s.band === "Low" || s.band === "Very low";
  const pick = lowBand ? (s.declined[0] ?? s.chosen[0]) : (s.chosen[0] ?? s.declined[0]);
  const pickIsDeclined = lowBand && Boolean(s.declined[0]);
  const reached = BAND_LADDER.indexOf(s.band) + 1;
  return (
    <div
      className={`${m.styleCard} ${s.isDominant ? m.styleCardDominant : ""}`}
      style={{ borderLeftColor: s.color }}
    >
      <div className={m.styleCardHead}>
        <div className={m.styleCardName}>{s.name}</div>
        <div className={m.styleCardTags}>
          {s.isDominant && <span className={m.domStar}>Dominant</span>}
          <span className={`${m.effBadge} ${s.effectiveness === "more" ? m.effMore : m.effLess}`}>
            {s.effectiveness === "more" ? "More effective" : "Less effective"}
          </span>
        </div>
      </div>

      <div className={m.bandRow}>
        <span className={m.bandRowLabel}>{c.quadrant}</span>
        <div className={m.bandLadder}>
          {BAND_LADDER.map((b, i) => (
            <span
              key={b}
              className={`${m.bandStep} ${i < reached ? m.bandStepOn : ""}`}
              style={i < reached ? { backgroundColor: s.color } : undefined}
            />
          ))}
        </div>
        <span className={m.bandWord}>{s.band}</span>
      </div>
      {lead && <div className={m.bandMeaning}>{note.bandMeaning}</div>}

      <p className={m.styleReading}>
        <strong>How this showed up in your responses:</strong> {s.reading}
      </p>

      {pick && <Quote ev={pick} declined={pickIsDeclined} />}

      <div className={m.srPair}>
        <div className={m.srItem}>
          <b>How people experience it</b>
          {note.experienced}
        </div>
        <div className={m.srItem}>
          <b>Where this works for you</b>
          {c.strength}
        </div>
        <div className={m.srItem}>
          <b>Where it is likely to cost you</b>
          {c.risk}
        </div>
      </div>

      {lead && (
        <p className={m.styleWhen}>
          <b>When it fits.</b> {c.context}
        </p>
      )}
    </div>
  );
}

function FindingBlock({ f }: { f: ReportModel["findings"][number] }) {
  return (
    <div className={m.finding}>
      <div className={m.findingHead}>
        <span className={m.findingNum}>{String(f.n).padStart(2, "0")}</span>
        <span className={m.findingTitle}>{f.title}</span>
      </div>
      <div className={m.findingRow}>
        <span className={m.findingKey}>What it means</span>
        <span>{f.reading}</span>
      </div>
      {/* one quoted statement per finding: enough to anchor the claim without
          pushing the page over a sheet */}
      {f.statements.slice(0, 1).map((ev) => (
        <Quote key={`${ev.pair}-${ev.option}`} ev={ev} />
      ))}
      <div className={m.findingRow}>
        <span className={m.findingKey}>Implication</span>
        <span>{f.implication}</span>
      </div>
      <div className={m.findingRow}>
        <span className={m.findingKey}>Also consider</span>
        <span>{f.caution}</span>
      </div>
      <div className={m.findingPrompt}>Reflect: {f.prompt}</div>
    </div>
  );
}

export function ReportMiddle({ model, tocItems, startPage, totalPages }: ReportMiddleProps) {
  const p = (offset: number) => startPage + offset;
  const lessStyles = model.styles.filter((s) => s.effectiveness === "less");
  const moreStyles = model.styles.filter((s) => s.effectiveness === "more");
  // On a tie several styles are dominant. Only the first on each page carries
  // the extra notes, so a tied result cannot push the page over a sheet.
  const leadLess = lessStyles.find((s) => s.isDominant)?.name ?? null;
  const leadMore = moreStyles.find((s) => s.isDominant)?.name ?? null;

  // Chart inputs. Every value here is read from the model, never recomputed.
  const radarData = RADAR_ORDER.map((n) => model.byStyle[n]).filter(Boolean).map((st) => ({
    short: st.name === "Benevolent Autocrat" ? "Ben. Autocrat" : st.name,
    label: st.name,
    value: st.combined,
    highlight: st.isDominant,
  }));

  const positioningCells = model.quadrants.map((q) => ({
    key: q.key,
    label: q.label,
    styles: [q.lessName, q.moreName] as [string, string],
    intensity: q.score / Math.max(...model.quadrants.map((x) => x.score), 1),
    task: STYLE_CONTENT[q.moreName].task,
    relationship: STYLE_CONTENT[q.moreName].relationship,
  }));

  return (
    <>
      {/* ============ TABLE OF CONTENTS ============ */}
      <Shell num={p(0)} total={totalPages}>
        <div className={m.eyebrow}>Contents</div>
        <h2 className={`${m.h2} serif`}>Table of Contents</h2>
        <p className={m.sub}>A guide to the structure of your managerial response report.</p>

        <div className={m.tocTable}>
          <div className={`${m.tocHeaderRow} mono`}>
            <span>Section</span>
            <span>Page</span>
          </div>
          {tocItems.map((item, i) => (
            <div
              key={item.page}
              className={`${m.tocRow} ${item.page === p(0) ? m.tocRowCurrent : ""}`}
            >
              <span>
                {String(i + 1).padStart(2, "0")} / {item.title}
              </span>
              <span className="mono">{String(item.page).padStart(2, "0")}</span>
            </div>
          ))}
        </div>

        <div className={m.noteBox}>
          <div className={m.panelTitle}>How to read this report</div>
          <ul className={m.noteList}>
            <li>
              The report is written to be read straight through. The executive summary states the
              result; the style interpretation pages read each of the eight styles against your own
              answers; the interpretive summary reads them as one profile; the remaining pages turn
              that into implications and a plan for the next thirty days.
            </li>
            <li>
              Two pages, marked <b>Technical record</b>, hold the scoring arithmetic and your full
              response sheet. They are there so that every statement in this report can be traced
              back to an answer you gave. Nothing in the interpretation depends on reading them.
            </li>
            <li>
              This exercise measures a preference, not ability or performance. The eight styles are
              compared with one another inside your own answers; they are not compared with other
              managers, and there are no norms or percentiles behind them.
            </li>
            <li>
              Read each interpretation as a hypothesis about how you manage, to be tested against
              what you and the people who work with you already know.
            </li>
          </ul>
        </div>
      </Shell>

      {/* ============ EXECUTIVE SUMMARY ============ */}
      <Shell num={p(1)} total={totalPages}>
        <div className={m.eyebrow}>Executive summary</div>
        <h2 className={`${m.h2} serif`}>Your managerial profile</h2>

        <div className={m.dominantBanner}>
          <span className={`${m.dominantPill} mono`}>
            {model.isTie ? "Tied dominant styles" : "Dominant style"}
          </span>
          <div className={`${m.dominantName} serif`}>{model.dominantTitle}</div>
          <p className={m.dominantLead}>{model.headline}</p>

          <div className={m.metricRow}>
            {model.interpretation.indices.map((ix) => (
              <div key={ix.key} className={m.metric}>
                <div className={`${m.metricLabel} mono`}>{ix.label}</div>
                <div className={m.metricValue}>{ix.level}</div>
                <div className={m.metricNote}>{ix.caption}</div>
              </div>
            ))}
          </div>
        </div>

        <div className={m.sectionLabel}>The profile in brief</div>
        <p className={m.para}>{model.profileParagraph}</p>

        <div className={m.sectionLabel}>What this means in practice</div>
        <p className={m.para}>{model.practiceParagraph}</p>

        <div className={`${m.twoCol} ${m.gapTop}`}>
          <div className={`${m.panel} ${m.panelPositive}`}>
            <div className={m.panelTitle}>Potential strengths</div>
            <ul className={m.panelList}>
              {model.strengths.map((s) => (
                <li key={s.style}>
                  <span className={m.evidenceTag}>{s.style}</span>
                  {s.text}
                </li>
              ))}
            </ul>
          </div>
          <div className={`${m.panel} ${m.panelWatch}`}>
            <div className={m.panelTitle}>Development opportunities</div>
            <ul className={m.panelList}>
              {model.limitations.map((s) => (
                <li key={s.style}>
                  <span className={m.evidenceTag}>{s.style}</span>
                  {s.text}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className={m.priorityBox}>
          <div className={`${m.priorityLabel} mono`}>Most important development priority</div>
          <div className={`${m.priorityTitle} serif`}>{model.priority.title}</div>
          <p className={m.priorityText}>{model.priority.rationale}</p>
        </div>
      </Shell>

      {/* ============ PROFILE AT A GLANCE ============ */}
      <Shell num={p(2)} total={totalPages}>
        <div className={m.eyebrow}>Profile at a glance</div>
        <h2 className={`${m.h2} serif`}>Your profile in one view</h2>
        <p className={m.sub}>
          Four views of the same answers: how far your preference reaches on each of the eight
          styles, where you sit on the two concerns that every management situation trades off, how
          your answering divided between the wider-working styles and their narrower counterparts,
          and the band each style falls in.
        </p>

        <div className={m.chartCard}>
          <div className={m.chartTitle}>Preference across the eight styles</div>
          <div className={m.chartHolder}>
            <RadarChart data={radarData} max={16} size={300} width={430} accent={BRAND} />
          </div>
          <p className={m.chartNote}>
            Each spoke is one style, reaching as far as your preference for it. Neighbouring spokes
            belong to the same orientation, so the shape shows where your answering concentrates: a
            long reach on one side with a short reach opposite is a focused profile, while an even
            ring is a flexible one. The marked points are your leading styles.
          </p>
        </div>

        <div className={`${m.chartPair} ${m.gapTop}`}>
          <div className={m.chartCard}>
            <div className={m.chartTitle}>Where you sit on the two concerns</div>
            <div className={m.chartHolder}>
              <PositioningGrid
                cells={positioningCells}
                taskPct={model.taskPct}
                relationshipPct={model.relationshipPct}
                width={290}
                height={226}
                accent={BRAND}
              />
            </div>
            <p className={m.chartNote}>
              The marker is your balance of the two concerns. Each quadrant is shaded by how much of
              your answering fell there, and names the two styles that live in it &mdash; the
              narrower-working one first.
            </p>
          </div>

          <div className={m.chartCard}>
            <div className={m.chartTitle}>Wider- against narrower-working styles</div>
            <div className={m.donutRow}>
              <DonutChart
                segments={[
                  { label: "More effective", value: model.moreSum, color: BRAND },
                  { label: "Less effective", value: model.lessSum, color: BRAND_PALE },
                ]}
                size={112}
                thickness={19}
                centerValue={`${model.effectivenessPct}%`}
                centerLabel="MORE EFF."
              />
              <div className={m.donutLegend}>
                <div className={m.legendItem}>
                  <span className={m.legendSwatch} style={{ background: BRAND }} />
                  More effective
                </div>
                <div className={m.legendItem}>
                  <span className={m.legendSwatch} style={{ background: BRAND_PALE }} />
                  Less effective
                </div>
              </div>
            </div>
            <div className={m.subHead}>Answering by orientation</div>
            <ShareBars
              rows={model.quadrants.map((q) => ({
                label: q.label,
                value: q.score,
                display: `${Math.round(q.share)}%`,
                emphasis: q.key === model.topQuadrant.key,
              }))}
              width={290}
              rowHeight={22}
              labelWidth={84}
              valueWidth={30}
              accent={BRAND}
            />
            <p className={m.chartNote}>
              &ldquo;More effective&rdquo; marks the four styles that work across a wider range of
              situations, not the four that are right. The emphasised bar is the orientation you
              returned to most.
            </p>
          </div>
        </div>

        <div className={m.sectionLabel}>Preference band for every style</div>
        <BandProfileStrip styles={model.styles} width={CONTENT_W} />
        <p className={m.caption}>
          The same eight styles as a band ladder. Bands describe how consistently you chose a
          style&apos;s statements when the exercise offered them, from Very low to Very high.
        </p>
      </Shell>

      {/* ============ COMPLETE SCORE ANALYSIS ============ */}
      <Shell num={p(3)} total={totalPages}>
        <div className={m.eyebrow}>Technical record · 1 of 2</div>
        <h2 className={`${m.h2} serif`}>How your profile was scored</h2>
        <p className={m.sub}>
          This page and the next are the arithmetic behind the profile, set out so that every
          statement in this report can be traced to an answer you gave. The interpretation does not
          depend on reading them.
        </p>

        <FinalScoreChart styles={model.rankedByFinal} width={CONTENT_W} />

        <table className={`${m.scoreTable} ${m.gapTop}`}>
          <thead>
            <tr>
              <th>Style</th>
              <th>Classification</th>
              <th className={m.num}>Row</th>
              <th className={m.num}>Raw (0–8)</th>
              <th className={m.num}>Correction</th>
              <th className={m.num}>Final</th>
              <th className={m.num}>Rank</th>
              <th className={m.numRight}>All 64 choices</th>
            </tr>
          </thead>
          <tbody>
            {model.rankedByFinal.map((s) => (
              <tr key={s.name} className={s.isDominant ? m.dominantRow : ""}>
                <td>
                  <span className={m.swatch} style={{ backgroundColor: s.color }} />
                  {s.name} {s.isDominant && <span className={m.domStar}>Dominant</span>}
                </td>
                <td>
                  <span
                    className={`${m.effBadge} ${s.effectiveness === "more" ? m.effMore : m.effLess}`}
                  >
                    {s.effectiveness === "more" ? "More effective" : "Less effective"}
                  </span>
                </td>
                <td className={m.num}>R{s.row + 1}</td>
                <td className={m.num}>{s.raw}</td>
                <td className={m.num}>{signedCf(s.cf)}</td>
                <td className={m.num} style={{ fontWeight: 700 }}>
                  {signed(s.final)}
                </td>
                <td className={m.num}>#{s.rank}</td>
                <td className={m.numRight}>{s.combined}/16</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className={m.noteBox}>
          <div className={m.panelTitle}>How the scale works</div>
          <ul className={m.noteList}>
            <li>{model.methodNotes[0]}</li>
            <li>{model.methodNotes[3]}</li>
          </ul>
        </div>

        <div className={`${m.noteBox} ${m.noteBoxWarn}`}>
          <div className={m.panelTitle}>Reading the correction factors accurately</div>
          <ul className={m.noteList}>
            <li>{model.methodNotes[1]}</li>
            <li>{model.methodNotes[2]}</li>
            <li>{model.rankingNote}</li>
          </ul>
        </div>

        <div className={m.sectionLabel}>What would change this ranking</div>
        <table className={m.scoreTable}>
          <thead>
            <tr>
              <th>Style</th>
              <th className={m.num}>Your raw</th>
              <th className={m.num}>Correction</th>
              <th className={m.num}>Raw needed to lead</th>
              <th className={m.numRight}>Gap</th>
            </tr>
          </thead>
          <tbody>
            {model.ranking.slice(0, 4).map((r) => (
              <tr key={r.name}>
                <td>{r.name}</td>
                <td className={m.num}>{r.raw}</td>
                <td className={m.num}>{signedCf(r.cf)}</td>
                <td className={m.num}>{r.reachable ? r.needRaw : "above 8"}</td>
                <td className={m.numRight}>
                  {r.reachable ? `+${r.delta} choice${r.delta === 1 ? "" : "s"}` : "not reachable"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={m.caption}>
          Arithmetic on the fixed correction factors, shown so you can see how close the ranking
          actually is. It is not a prediction, and it does not change any score above.
        </p>

      </Shell>

      {/* ============ RESPONSE PROFILE ============ */}
      <Shell num={p(4)} total={totalPages}>
        <div className={m.eyebrow}>Technical record · 2 of 2</div>
        <h2 className={`${m.h2} serif`}>Your 64 choices in full</h2>
        <p className={m.sub}>
          The exercise lays your answers out as an eight-by-eight matrix. In each cell, statement 1
          belongs to the style on that row and statement 2 to the style in that column, so every
          answer credits exactly one style.
        </p>

        <ResponseMatrix model={model} width={CONTENT_W} />
        <p className={m.caption}>
          Filled cells are pairs where you chose statement 1; these are the only cells counted in the
          raw scores. The figures under each column are the number of times you chose statement 2 in
          that column, which is the same style&apos;s evidence seen from the other side. Dashed
          outlines mark the eight pairs that offer two statements from the same style.
        </p>

        <div className={m.sectionLabel}>All 64 choices attributed to a style</div>
        <CombinedProfileChart styles={model.rankedByCombined} width={CONTENT_W} />
        <p className={m.caption}>
          This view uses every answer rather than only the statement-1 choices, so the eight totals
          always add to 64 and can be compared directly with one another. It is a descriptive
          cross-check and does not change the dominant-style result above.
        </p>

        <div className={m.obsRow}>
          <div className={m.obsCard}>
            <div className={`${m.obsLabel} mono`}>Profile shape</div>
            <div className={m.obsValue}>{model.spread.label}</div>
            <div className={m.obsText}>{model.spread.note}</div>
          </div>
          <div className={m.obsCard}>
            <div className={`${m.obsLabel} mono`}>Response pattern</div>
            <div className={m.obsValue}>{model.responseSet.label}</div>
            <div className={m.obsText}>{model.responseSet.note}</div>
          </div>
          <div className={m.obsCard}>
            <div className={`${m.obsLabel} mono`}>Consistency check</div>
            <div className={m.obsValue}>{model.consistency.label}</div>
            <div className={m.obsText}>{model.consistency.note}</div>
          </div>
        </div>
      </Shell>

      {/* ============ STYLE INTERPRETATION I ============ */}
      <Shell num={p(5)} total={totalPages}>
        <div className={m.eyebrow}>Style interpretation · 1 of 2</div>
        <h2 className={`${m.h2} serif`}>The four less-effective styles</h2>
        <p className={m.sub}>
          &ldquo;Less effective&rdquo; labels a style that works in fewer situations than its
          counterpart — it is not a judgement of you. Each has a real use; the question is whether
          it is your default when the situation calls for something else.
        </p>
        <div className={m.styleGrid}>
          {lessStyles.map((s) => (
            <StyleCard
              key={s.name}
              s={s}
              note={model.interpretation.styleNotes[s.name]}
              lead={s.name === leadLess}
            />
          ))}
        </div>
        <p className={m.caption}>{model.interpretation.bandKey}</p>
      </Shell>

      {/* ============ STYLE INTERPRETATION II ============ */}
      <Shell num={p(6)} total={totalPages}>
        <div className={m.eyebrow}>Style interpretation · 2 of 2</div>
        <h2 className={`${m.h2} serif`}>The four more-effective styles</h2>
        <p className={m.sub}>
          Each sits in the same quadrant as one of the styles on the previous page — the same
          orientation to the work and to people, applied in a way that holds up across more
          situations.
        </p>
        <div className={m.styleGrid}>
          {moreStyles.map((s) => (
            <StyleCard
              key={s.name}
              s={s}
              note={model.interpretation.styleNotes[s.name]}
              lead={s.name === leadMore}
            />
          ))}
        </div>
        <p className={m.caption}>{model.interpretation.bandKey}</p>
      </Shell>

      {/* ============ INTERPRETIVE SUMMARY ============ */}
      <Shell num={p(7)} total={totalPages}>
        <div className={m.eyebrow}>Interpretive summary</div>
        <h2 className={`${m.h2} serif`}>Reading the profile as a whole</h2>
        <p className={m.sub}>
          The previous two pages read the eight styles one at a time. This page reads them together:
          the themes running through the profile, what it is most likely to get wrong, and how much
          weight the result will bear.
        </p>

        <div className={m.sectionLabel}>Themes running through your profile</div>
        {model.interpretation.themes.map((t) => (
          <div key={t.title} className={m.themeBlock}>
            <div className={m.themeTitle}>{t.title}</div>
            <p className={m.themeText}>{t.text}</p>
          </div>
        ))}

        <div className={m.sectionLabel}>What this profile is most likely to get wrong</div>
        <div className={m.twoCol}>
          {model.interpretation.derailers.map((d) => (
            <div key={d.title} className={`${m.panel} ${m.panelWatch}`}>
              <div className={m.panelTitle}>{d.title}</div>
              <p className={m.obsText}>{d.text}</p>
            </div>
          ))}
        </div>
        <p className={`${m.themeText} ${m.gapTop}`}>{model.interpretation.underPressure}</p>

        <div className={m.sectionLabel}>How your profile is likely to land on others</div>
        <div className={m.threeCol}>
          {model.interpretation.relationships.map((r) => (
            <div key={r.title} className={m.panel}>
              <div className={m.panelTitle}>{r.title}</div>
              <p className={m.obsText}>{r.text}</p>
            </div>
          ))}
        </div>

        <div className={`${m.noteBox} ${m.gapTop}`}>
          <div className={m.panelTitle}>
            How far this result will bear weight — {model.interpretation.confidence.headline}
          </div>
          <ul className={m.noteList}>
            {model.interpretation.confidence.points.map((pt) => (
              <li key={pt}>{pt}</li>
            ))}
          </ul>
        </div>
      </Shell>

      {/* ============ BEHAVIOURAL PATTERNS ============ */}
      <Shell num={p(8)} total={totalPages}>
        <div className={m.eyebrow}>Behavioural patterns · 1 of 2</div>
        <h2 className={`${m.h2} serif`}>Orientation and dominant pattern</h2>

        <div className={m.orientRow}>
          <QuadrantGrid model={model} width={232} />
          <div className={m.orientBars}>
            <div className={m.orientItem}>
              <div className={m.orientHead}>
                <span>Task emphasis</span>
                <span>{model.taskPct}%</span>
              </div>
              <div className={m.orientTrack}>
                <div className={m.orientFill} style={{ width: `${model.taskPct}%` }} />
              </div>
            </div>
            <div className={m.orientItem}>
              <div className={m.orientHead}>
                <span>Relationship emphasis</span>
                <span>{model.relationshipPct}%</span>
              </div>
              <div className={m.orientTrack}>
                <div
                  className={`${m.orientFill} ${m.orientFillAlt}`}
                  style={{ width: `${model.relationshipPct}%` }}
                />
              </div>
            </div>
            <div className={m.orientItem}>
              <div className={m.orientHead}>
                <span>More-effective share</span>
                <span>{model.effectivenessPct}%</span>
              </div>
              <div className={m.orientTrack}>
                <div className={m.orientFill} style={{ width: `${model.effectivenessPct}%` }} />
              </div>
            </div>
            <p className={m.orientNote}>
              The quadrants group the eight styles by how much weight they give the work and the
              people. Each holds one less-effective and one more-effective style, so the quadrant
              share describes your orientation and the split inside it describes how well that
              orientation is currently expressed.
            </p>
          </div>
        </div>

        <div className={m.gapTop}>
          {model.findings.slice(0, 2).map((f) => (
            <FindingBlock key={f.n} f={f} />
          ))}
        </div>

        <div className={m.twoCol}>
          <div className={m.panel}>
            <div className={m.panelTitle}>Inside your strongest quadrant</div>
            <p className={m.obsText}>
              More of your answers sat in {model.topQuadrant.label} than in any other quadrant —{" "}
              {model.topQuadrant.axes.toLowerCase()}.{" "}
              {model.topQuadrant.moreScore >= model.topQuadrant.lessScore
                ? `Within it you lean to ${model.topQuadrant.moreName}, the expression of that orientation which holds up across the widest range of situations. The work to do is holding it there under pressure, not changing direction.`
                : `Within it you lean to ${model.topQuadrant.lessName} rather than ${model.topQuadrant.moreName} — the same priorities applied in a way that works in fewer situations. Nothing you care about has to change for the other to appear.`}
            </p>
          </div>
          <div className={m.panel}>
            <div className={m.panelTitle}>Inside your thinnest quadrant</div>
            <p className={m.obsText}>
              {model.weakQuadrant.label} — {model.weakQuadrant.axes.toLowerCase()} — drew the
              fewest of your answers. Two readings fit equally well: your role seldom calls for it,
              or it is the approach you reach for last even when it fits. Your last three months of
              calendar will settle which.
            </p>
          </div>
        </div>
      </Shell>

      {/* ============ MANAGEMENT IMPLICATIONS ============ */}
      <Shell num={p(9)} total={totalPages}>
        <div className={m.eyebrow}>Behavioural patterns · 2 of 2</div>
        <h2 className={`${m.h2} serif`}>Patterns and management implications</h2>

        {model.findings.slice(2).map((f) => (
          <FindingBlock key={f.n} f={f} />
        ))}

        <div className={m.sectionLabel}>Where this is likely to show up in your management</div>
        <table className={m.matrixTable}>
          <thead>
            <tr>
              <th style={{ width: "135px" }}>Area</th>
              <th>What your profile suggests</th>
            </tr>
          </thead>
          <tbody>
            {model.implications.map((row) => (
              <tr key={row.area}>
                <td className={m.matrixArea}>
                  {row.area}
                  <span className={m.matrixSource}>FROM {row.source.toUpperCase()}</span>
                </td>
                <td>{row.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={m.caption}>
          Drawn from the style pattern in your answers, not from observation of your management.
          Read each as a hypothesis to test.
        </p>
      </Shell>

      {/* ============ DEVELOPMENT PRIORITIES ============ */}
      <Shell num={p(10)} total={totalPages}>
        <div className={m.eyebrow}>Development plan · 1 of 2</div>
        <h2 className={`${m.h2} serif`}>Priorities and the evidence behind them</h2>

        <div className={m.priorityBox}>
          <div className={`${m.priorityLabel} mono`}>Priority</div>
          <div className={`${m.priorityTitle} serif`}>{model.priority.title}</div>
          <p className={m.priorityText}>{model.priority.rationale}</p>
        </div>

        <div className={m.sectionLabel}>Start with these three actions</div>
        <ol className={m.actionList}>
          {model.priority.actions.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ol>

        <div className={m.sectionLabel}>From evidence to recommendation</div>
        <table className={m.matrixTable}>
          <thead>
            <tr>
              <th style={{ width: "30%" }}>What your answers show</th>
              <th style={{ width: "36%" }}>What it may mean</th>
              <th>Recommended action</th>
            </tr>
          </thead>
          <tbody>
            {model.matrix.map((row) => (
              <tr key={row.observation}>
                <td style={{ fontWeight: 600, color: "#061228" }}>{row.observation}</td>
                <td>{row.suggests}</td>
                <td>{row.action}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className={m.scenarioBox}>
          <div className={m.scenarioTitle}>{model.scenario.title}</div>
          <p className={m.scenarioText}>{model.scenario.situation}</p>
          <p className={m.scenarioText}>
            <b>Your likely default.</b> {model.scenario.likely}
          </p>
          <p className={m.scenarioText} style={{ marginBottom: 0 }}>
            <b>The alternative.</b> {model.scenario.alternative}
          </p>
        </div>
      </Shell>

      {/* ============ 30-DAY ROADMAP ============ */}
      <Shell num={p(11)} total={totalPages}>
        <div className={m.eyebrow}>Development plan · 2 of 2</div>
        <h2 className={`${m.h2} serif`}>Your 30-day roadmap</h2>
        <p className={m.sub}>
          Four weeks built around one priority — {model.priority.title}. Each week has a focus,
          specific actions, and something observable you can point to at the end of it.
        </p>

        <RoadmapTimeline labels={model.roadmap.map((w) => w.label)} width={CONTENT_W} />

        <div className={m.weekGrid}>
          {model.roadmap.map((w) => (
            <div key={w.label} className={m.weekCard}>
              <div>
                <div className={m.weekLabel}>{w.label.toUpperCase()}</div>
                <div className={m.weekFocus}>{w.focus}</div>
              </div>
              <div>
                <ul className={m.weekActions}>
                  {w.actions.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
                <div className={m.weekIndicator}>
                  <b>Observable progress · </b>
                  {w.indicator}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className={m.sectionLabel}>Questions to sit with</div>
        <ul className={m.questionList}>
          {model.reflectionQuestions.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ul>

        <div className={`${m.noteBox} ${m.gapTop}`}>
          <div className={m.panelTitle}>Before you act on any of this</div>
          <ul className={m.noteList}>
            <li>{model.methodNotes[5]}</li>
            <li>{model.methodNotes[4]}</li>
            <li>
              Every interpretation in this report traces back to a choice you made, and the full
              record of those choices is printed on the two technical-record pages. Where a
              conclusion is a hypothesis rather than an observation, it is labelled as one. Test the
              hypotheses with the people who see you manage.
            </li>
          </ul>
        </div>
      </Shell>
    </>
  );
}
