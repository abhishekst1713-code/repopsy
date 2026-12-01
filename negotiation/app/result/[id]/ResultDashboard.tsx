// Negotiation Style — the result dashboard.
//
// A server component: it only reads the scored result it is handed. All of the
// numbers below come from scoreNegotiationResponses (scores, topStyles,
// sortedCodes, label, summary, tips, styleAnalysisRows) and none of them are
// recomputed or reworded here. summary.* and tips.* are generated content and
// are rendered verbatim.
//
// Layout and colour live in ./dashboard.module.css, which follows the same
// design system as the Managerial Response Exercise dashboard: one blue hue,
// depth of blue carrying rank, a 12-column grid of zones with one card each.
//
// The radar and the donut are client components (./charts) because hovering
// them explains what they are showing; nothing else here needs JavaScript.

import { Fragment } from "react";

import { Header, type HeaderUser } from "@/components/Header";
import { NavButton } from "@/components/ui/NavButton";
import { bandFor } from "@/lib/negotiation/bands";
import type { Dimension } from "@/lib/negotiation/analysis";
import { STYLE_DESCRIPTIONS, STYLE_NAMES, type NegStyle } from "@/lib/negotiation/styles";
import type { NegotiationScoreResult } from "@/lib/negotiation/scoring";
import { PositioningGrid, ProfileRadarPanel, type StyleDatum } from "./charts";
import { RANK_FILL } from "./palette";
import s from "./dashboard.module.css";

/** Worksheet column order, B C A N — the order the answer key uses. */
const COLUMN_ORDER: NegStyle[] = ["B", "C", "A", "N"];
const TOTAL = 12;

/**
 * Where the radar places each style. Walking the four in this order puts
 * neighbouring axes next to related approaches rather than opposite ones.
 */
const RADAR_ORDER: NegStyle[] = ["A", "N", "C", "B"];

/**
 * What leaning towards each style actually means, in one line. The charts show
 * these when you hover an axis or a segment, so the numbers are never the only
 * thing on offer.
 */
const STYLE_MEANING: Record<NegStyle, string> = {
  B: "You look for the settlement both sides can live with, and are unlikely to let a discussion turn into a contest.",
  C: "The relationship carries real weight in your decisions — you will absorb a cost yourself to keep things on good terms.",
  A: "You say what you want early and defend your own side of the deal, so people rarely have to guess your position.",
  N: "You treat a negotiation as a problem with more than one variable, and look for the trade that leaves both sides better off.",
};

/**
 * Each style's weight on the two classic concerns. These are the dual-concern
 * co-ordinates the positioning grid plots, read off the style definitions
 * rather than off the scores: Assertive pursues the outcome, Comforting the
 * relationship, Negotiator / Collaborative both, Balanced a measured half of
 * each.
 */
const CONCERN: Record<NegStyle, { outcome: number; relationship: number }> = {
  A: { outcome: 1, relationship: 0 },
  N: { outcome: 1, relationship: 1 },
  B: { outcome: 0.5, relationship: 0.5 },
  C: { outcome: 0, relationship: 1 },
};

const STYLE_PLAY: Record<
  NegStyle,
  { best: string; pressure: string; watch: string }
> = {
  B: {
    best: "Where two sides are far apart and both need to walk away intact, you find the line they can live with — and you do it without letting the negotiation become a contest.",
    pressure: "You reach for the midpoint. That settles things quickly, and it can settle them before you have found out what the other side would actually have accepted.",
    watch: "Meeting in the middle is a method, not a principle. Decide which one or two things you genuinely need before you offer to split the difference on them.",
  },
  C: {
    best: "When the relationship is worth more than the sum in dispute, you protect it, and people notice. You are the one others are willing to bring a difficult conversation to.",
    pressure: "You resolve the discomfort rather than the disagreement. The point gets settled quickly, and it settles closer to their position than to yours.",
    watch: "Ease turns into expectation. A concession given twice stops reading as generosity and starts reading as your baseline.",
  },
  A: {
    best: "When the terms are right and someone has to say so plainly, you do. People know where you stand and rarely have to guess what you want.",
    pressure: "You restate rather than reshape. That holds your value, and it narrows the conversation at exactly the point where an alternative would have widened it.",
    watch: "The impression you leave is decided more by how you say things than by what you ask for. Say the reason out loud before you say the number.",
  },
  N: {
    best: "Given more than one variable to work with, you build a better deal than either side came in asking for. This is the most durable of the four approaches.",
    pressure: "You reach for another variable rather than another concession, which keeps you in conversations a firmer negotiator would already be out of.",
    watch: "Drift. Someone who can always find a trade can be moved a long way in small, individually reasonable steps. Write the floor down before you start.",
  },
};

export interface SheetRow {
  id: number;
  columns: ["A" | "B" | "C" | "D", "A" | "B" | "C" | "D", "A" | "B" | "C" | "D", "A" | "B" | "C" | "D"];
  colIndex: number;
}

export interface ResultDashboardProps {
  user: HeaderUser;
  /** Where "View report →" goes. */
  reportHref: string;
  scores: Record<NegStyle, number>;
  topStyles: NegStyle[];
  sortedCodes: NegStyle[];
  label: { title: string; scoreText: string; description: string };
  summary: NegotiationScoreResult["summary"] | null;
  tips: NegotiationScoreResult["tips"] | null;
  sheetRows: SheetRow[];
  /** The four behavioural continua, or null for an incomplete sheet. */
  dimensions: Dimension[] | null;
}

/** "an Assertive negotiator" but "a Collaborative tendency". */
function article(word: string): string {
  return /^[aeiou]/i.test(word.trim()) ? "an" : "a";
}

/** "a, b and c" / "a or b" — a readable list, not a join. */
function words(items: string[], conj = "and"): string {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} ${conj} ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} ${conj} ${items[items.length - 1]}`;
}

export function ResultDashboard({
  user,
  reportHref,
  scores,
  topStyles,
  sortedCodes,
  label,
  summary,
  tips,
  sheetRows,
  dimensions,
}: ResultDashboardProps) {
  const isTie = topStyles.length > 1;
  const primary = sortedCodes[0];
  const secondary = sortedCodes[1] ?? null;
  const maxScore = scores[primary] ?? 0;
  const minScore = Math.min(...COLUMN_ORDER.map((c) => scores[c] ?? 0));
  const margin = maxScore - (secondary ? scores[secondary] ?? 0 : 0);
  const spread = maxScore - minScore;
  const stylesUsed = COLUMN_ORDER.filter((c) => (scores[c] ?? 0) > 0).length;
  const topBand = bandFor(maxScore);

  const datum = (code: NegStyle): StyleDatum => {
    const score = scores[code] ?? 0;
    return {
      code,
      name: STYLE_NAMES[code],
      score,
      share: Math.round((score / TOTAL) * 100),
      band: bandFor(score).label,
      meaning: STYLE_MEANING[code],
      isTop: topStyles.includes(code),
      rank: sortedCodes.indexOf(code),
    };
  };

  const ranked = sortedCodes.map(datum);
  const radarPoints = RADAR_ORDER.map(datum);

  const shapeReading = isTie
    ? `Your plot has ${topStyles.length === 2 ? "two long reaches" : `${topStyles.length} reaches of equal length`} rather than one — ${words(topStyles.map((c) => STYLE_NAMES[c]))} each drew ${maxScore} of your twelve. Expect which of them appears to depend on how a situation reads to you at the time.`
    : spread >= 5
      ? `A focused shape: ${STYLE_NAMES[primary]} reaches much further than anything else, so one approach is carrying most of this profile. That is reliable, and it is also predictable to anyone who negotiates with you twice.`
      : spread <= 2
        ? `An even ring: all four approaches reach to about the same distance, so no single one is doing the work. You adapt rather than default — the open question is whether that variety is chosen or follows the other person's opening.`
        : `A clear lean with range behind it: ${STYLE_NAMES[primary]} reaches furthest, but ${secondary ? STYLE_NAMES[secondary] : "the next approach"} is close enough behind that you are not locked into one way of working.`;

  // The dual-concern co-ordinates: each concern weighted by how often you
  // chose a style that carries it, as a share of all twelve responses.
  const outcomePct = Math.round(
    (COLUMN_ORDER.reduce((t, c) => t + (scores[c] ?? 0) * CONCERN[c].outcome, 0) / TOTAL) * 100
  );
  const relationshipPct = Math.round(
    (COLUMN_ORDER.reduce((t, c) => t + (scores[c] ?? 0) * CONCERN[c].relationship, 0) / TOTAL) * 100
  );

  // Quadrant weight is simply how many of the twelve fell to each style; the
  // grid shades a quadrant by the responses that sit in it.
  const pctOf = (codes: NegStyle[]) =>
    Math.round((codes.reduce((t, c) => t + (scores[c] ?? 0), 0) / TOTAL) * 100);

  const quadrants = [
    {
      key: "relationship",
      title: "Relationship-led",
      styles: [STYLE_NAMES.C],
      weight: pctOf(["C"]),
    },
    {
      key: "integrated",
      title: "Integrated",
      styles: ["Collaborative"],
      weight: pctOf(["N"]),
    },
    {
      key: "measured",
      title: "Measured",
      styles: [STYLE_NAMES.B],
      weight: pctOf(["B"]),
    },
    {
      key: "outcome",
      title: "Outcome-led",
      styles: [STYLE_NAMES.A],
      weight: pctOf(["A"]),
    },
  ];

  const columnTotals = COLUMN_ORDER.map((code) => scores[code] ?? 0);
  const sheetSum = columnTotals.reduce((a, b) => a + b, 0);

  // The headline names every tied style, so a blended result is never quietly
  // reported as a single one.
  const headline = isTie
    ? `${topStyles.map((c) => STYLE_NAMES[c]).join(" and ")}, tied`
    : STYLE_NAMES[primary];

  // The description panel leads with the dominant style, then the rest in
  // ranked order, so the two or three a reader cares about come first.
  const descStyles = ranked.filter((d) => d.isTop).concat(ranked.filter((d) => !d.isTop));

  return (
    <>
      <Header
        user={user}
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

      <div className={s.shell}>
        {/* ---------- title bar ---------- */}
        <header className={s.titleBar}>
          <div className={s.titleLeft}>
            <div className={s.eyebrow}>
              {isTie ? "Your dominant styles" : "Your dominant style"}
            </div>
            <h1 className={s.title}>{headline}</h1>
            <p className={s.subtitle}>
              Negotiation Style · a forced-choice measure of preferred negotiating approach ·
              describes preference, not ability or performance
            </p>
          </div>

          <div className={s.titleActions}>
            <span className={s.ctaWrap}>
              <span className={s.ctaRing} aria-hidden="true" />
              <NavButton href={reportHref} className={s.cta} loadingText="Opening report…">
                <span>View report →</span>
              </NavButton>
            </span>
          </div>
        </header>

        <div className={s.grid}>
          {/* ---------- the four KPI tiles ---------- */}
          <div className={s.kpiZone}>
            <div className={`${s.kpi} ${s.kpiPrimary}`}>
              <div className={s.kpiLabel}>
                {isTie ? "Dominant styles" : "Dominant style"}
              </div>
              <div className={`${s.kpiValue} ${s.kpiTiedList}`}>
                {topStyles.map((c) => (
                  <span key={c}>{STYLE_NAMES[c]}</span>
                ))}
              </div>
              {isTie && (
                <div className={s.kpiTieTag}>Tied — {topStyles.length} styles</div>
              )}
              <div className={s.kpiNote}>
                {isTie
                  ? "No single style leads, so read these together as one pattern."
                  : `Ahead of ${secondary ? STYLE_NAMES[secondary] : "every other style"} by ${margin} ${margin === 1 ? "point" : "points"}.`}
              </div>
            </div>

            <div className={s.kpi}>
              <div className={s.kpiLabel}>Profile clarity</div>
              <div className={s.kpiValue}>{isTie ? "Tied" : topBand.label}</div>
              <div className={s.kpiNote}>
                {isTie
                  ? `${topStyles.length} styles sit level at the top — your result is a combination rather than one style.`
                  : `${maxScore} of your ${TOTAL} responses came from one style.`}
              </div>
            </div>

            <div className={s.kpi}>
              <div className={s.kpiLabel}>Style range</div>
              <div className={s.kpiValue}>
                {spread <= 2 ? "Wide" : spread <= 5 ? "Moderate" : "Narrow"}
              </div>
              <div className={s.kpiNote}>
                {spread <= 2
                  ? "You draw on all four approaches at close to the same rate."
                  : spread <= 5
                    ? "You favour some styles clearly but still move between them."
                    : "Most of your answering came from one or two approaches."}
              </div>
            </div>

            <div className={s.kpi}>
              <div className={s.kpiLabel}>Concern balance</div>
              <div className={s.kpiValue}>
                {outcomePct}
                <span className={s.kpiUnit}>% / {relationshipPct}%</span>
              </div>
              <div className={s.kpiBalance}>
                <span
                  className={s.kpiBalanceA}
                  style={{
                    flex: Math.max(outcomePct, 1),
                  }}
                />
                <span
                  className={s.kpiBalanceB}
                  style={{
                    flex: Math.max(relationshipPct, 1),
                  }}
                />
              </div>
              <div className={s.kpiNote}>
                Concern for the outcome against concern for the relationship, weighted by how
                often you chose each style.
              </div>
            </div>
          </div>

          {/* ---------- what these styles describe ---------- */}
          <section className={`${s.card} ${s.descZone}`}>
            <div className={s.cardHead}>
              <h2 className={s.cardTitle}>What these styles describe</h2>
            </div>

            <div className={s.descList}>
              {descStyles.slice(0, isTie ? topStyles.length + 1 : 2).map((d) => (
                <div
                  key={d.code}
                  className={`${s.descItem} ${d.isTop ? s.descItemDominant : ""}`}
                >
                  <span className={s.descName}>{d.name}</span>
                  {STYLE_DESCRIPTIONS[d.code as NegStyle].replace(/^[^–]*–\s*/, "")}
                </div>
              ))}
            </div>

            <div className={s.descFoot}>
              The four styles are compared with one another inside your own answers, not against
              other respondents. Treat the result as a description of preference to test against
              what you and the people you negotiate with already know.
            </div>
          </section>

          {/* ---------- the bar chart ---------- */}
          <section className={`${s.card} ${s.chartZone}`}>
            <div className={s.cardHead}>
              <h2 className={s.cardTitle}>Your negotiation style profile</h2>
              <span className={s.cardMeta}>
                Shared scale 0 to {TOTAL} · four styles total {TOTAL}
              </span>
            </div>

            <div className={s.chartBody}>
              <div className={s.axis}>
                <div />
                <div className={s.axisTicks}>
                  {[0, 3, 6, 9, 12].map((t) => (
                    <span
                      key={t}
                      className={`${s.axisTick} ${t === 0 ? s.axisTickZero : ""}`}
                      style={{ left: `${(t / TOTAL) * 100}%` }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <div />
              </div>

              <div className={s.barGroups}>
                {ranked.map((d) => (
                  <div key={d.code} className={s.barRow}>
                    <div
                      className={`${s.barLabel} ${d.isTop ? s.barLabelDominant : ""}`}
                    >
                      <span className={s.barLabelText}>{d.name}</span>
                      {d.isTop && <span className={s.domBadge}>Dominant</span>}
                    </div>

                    <div className={s.barTrack}>
                      {[3, 6, 9].map((t) => (
                        <span
                          key={t}
                          className={s.barGrid}
                          style={{ left: `${(t / TOTAL) * 100}%` }}
                        />
                      ))}
                      <span className={s.barZero} style={{ left: 0 }} />
                      {d.score > 0 && (
                        <span
                          className={s.barFill}
                          style={{
                            width: `${(d.score / TOTAL) * 100}%`,
                            background: RANK_FILL[Math.min(d.rank, 3)],
                          }}
                        />
                      )}
                    </div>

                    <div
                      className={`${s.barValue} ${d.isTop ? s.barValueDominant : ""}`}
                    >
                      {d.score}
                      <span className={s.barValueUnit}>/{TOTAL}</span>
                      <span className={s.bandBadge}>{d.band}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className={s.chartFootNote}>
                Each bar is how many of the twelve situations drew that style&rsquo;s option.
                Three is where a profile with no preference at all would sit, so read a bar well
                above three as a habit and one well below it as a gap. The band beside each name
                says how far it sits from that mid-point; it is not a percentile, because this
                instrument has no norm group.
              </div>
            </div>
          </section>

          {/* ---------- the radar ---------- */}
          <section className={`${s.card} ${s.radarZone}`}>
            <div className={s.cardHead}>
              <h2 className={s.cardTitle}>Style profile</h2>
              <span className={s.cardMeta}>all {TOTAL} answers</span>
            </div>
            <ProfileRadarPanel points={radarPoints} shapeReading={shapeReading} />
          </section>

          {/* ---------- where you sit ---------- */}
          <section className={`${s.card} ${s.positionZone}`}>
            <div className={s.cardHead}>
              <h2 className={s.cardTitle}>Where you sit</h2>
              <span className={s.cardMeta}>
                outcome {outcomePct}% · relationship {relationshipPct}%
              </span>
            </div>

            <div className={s.centreBody}>
              <div className={s.posWrap}>
                <div className={s.posYLabel}>Concern for the relationship →</div>
                <PositioningGrid
                  quadrants={quadrants}
                  x={outcomePct}
                  y={relationshipPct}
                />
              </div>
            </div>
            <div className={s.posXLabel}>Concern for the outcome →</div>

            <div className={s.cardFoot}>
              The marker is your balance of the two concerns. The shaded depth of each quadrant
              shows how much of your answering fell there.
            </div>
          </section>

          {/* ---------- how the dominant style plays out ---------- */}
          <section className={`${s.card} ${s.splitZone}`}>
            <div className={s.cardHead}>
              <h2 className={s.cardTitle}>How you move</h2>
              <span className={s.cardMeta}>read from your own options</span>
            </div>

            {dimensions && dimensions.length > 0 && (
              <div className={s.specList}>
                {dimensions.map((d) => (
                  <div key={d.name} className={s.specRow}>
                    <div className={s.specName}>{d.name}</div>
                    <div className={s.specPoles}>
                      <span>{d.left}</span>
                      <span>{d.right}</span>
                    </div>
                    <div className={s.specTrack}>
                      <span className={s.specMid} />
                      <span
                        className={s.specMarker}
                        style={{ left: `calc(6px + (100% - 12px) * ${d.position / 100})` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className={s.playList}>
              <div className={s.playItem}>
                <span className={s.playLabel}>At your best</span>
                <p className={s.playText}>{STYLE_PLAY[primary].best}</p>
              </div>
              <div className={s.playItem}>
                <span className={s.playLabel}>Under pressure</span>
                <p className={s.playText}>{STYLE_PLAY[primary].pressure}</p>
              </div>
              <div className={`${s.playItem} ${s.playItemWatch}`}>
                <span className={s.playLabel}>Worth watching</span>
                <p className={s.playText}>{STYLE_PLAY[primary].watch}</p>
              </div>
            </div>

            <div className={s.cardFoot}>
              {dimensions
                ? "The four scales above are read from the wording of the options you chose — what each one would actually do to the price, the terms or the timing — rather than from the style it scores as. "
                : ""}
              {isTie
                ? `These three read your ${STYLE_NAMES[primary]} side. ${words(topStyles.filter((c) => c !== primary).map((c) => STYLE_NAMES[c]))} tied with it, and ${topStyles.length > 2 ? "their readings are" : "its reading is"} set out in the full report.`
                : "Descriptions of a tendency, not predictions. Read them against negotiations you have actually been in — where they do not fit, your own experience is the better evidence."}
            </div>
          </section>

          {/* ---------- the response sheet ---------- */}
          <section className={`${s.card} ${s.sheetZone}`}>
            <div className={s.cardHead}>
              <h2 className={s.cardTitle}>Response sheet</h2>
              <span className={s.cardMeta}>
                {TOTAL} &times; 4
              </span>
            </div>

            <div className={s.sheetBody}>
              <div className={s.sheetGrid}>
                <span className={s.sheetHeadCell} />
                {COLUMN_ORDER.map((code) => (
                  <span
                    key={code}
                    className={`${s.sheetHeadCell} ${s.sheetHeadStyle}`}
                  >
                    {code}
                  </span>
                ))}

                {sheetRows.map((row) => (
                  <Fragment key={row.id}>
                    <span className={s.sheetRowLabel}>
                      {String(row.id).padStart(2, "0")}
                    </span>
                    {row.columns.map((letter, col) => (
                      <span
                        key={col}
                        className={`${s.sheetCell} ${col === row.colIndex ? s.sheetCellOn : ""}`}
                      >
                        {letter}
                      </span>
                    ))}
                  </Fragment>
                ))}

                <span className={s.sheetRowLabel} />
                {columnTotals.map((total, i) => (
                  <span key={`t${COLUMN_ORDER[i]}`} className={s.sheetTally}>
                    {total}
                  </span>
                ))}
              </div>

              <div className={s.sheetTotals}>
                <div className={s.sheetTotal}>
                  <div className={s.sheetTotalLabel}>Situations</div>
                  <div className={s.sheetTotalValue}>{TOTAL}</div>
                </div>
                <div className={s.sheetTotal}>
                  <div className={s.sheetTotalLabel}>Answered</div>
                  <div className={s.sheetTotalValue}>{sheetSum}</div>
                </div>
                <div className={s.sheetTotal}>
                  <div className={s.sheetTotalLabel}>Styles used</div>
                  <div className={s.sheetTotalValue}>{stylesUsed} / 4</div>
                </div>
              </div>
            </div>

            <div className={s.cardFoot}>
              One row per situation, one column per style. The filled cell is the option you
              chose and the column it scored into.
            </div>
          </section>

          {/* ---------- summary ---------- */}
          <section className={`${s.card} ${s.summaryZone}`}>
            <div className={s.cardHead}>
              <h2 className={s.cardTitle}>Summary of your negotiation style</h2>
              <span className={s.cardMeta}>{label.scoreText}</span>
            </div>

            <div className={s.summaryProse}>
              {summary ? (
                <>
                  <p>
                    You are primarily {article(summary.primaryAdjective)}{" "}
                    <strong>{summary.primaryAdjective} negotiator</strong>
                    {summary.secondaryLine ? (
                      <>
                        {" "}
                        with a strong{" "}
                        <strong>{summary.secondaryAdjective} tendency</strong>
                        .
                      </>
                    ) : (
                      "."
                    )}
                  </p>
                  <p>{summary.meaningLine}</p>
                  {summary.lowSentence && <p className={s.summaryLow}>{summary.lowSentence}</p>}
                </>
              ) : (
                <p>{label.description}</p>
              )}
            </div>

            <div className={s.summaryTag}>
              A measure of which approach you prefer, not of how well you negotiate. No
              percentile is shown, because this instrument has no norm group, and nothing here
              establishes that one style produces better negotiated outcomes than another.
            </div>
          </section>

          {/* ---------- tips ---------- */}
          <section className={`${s.card} ${s.tipsZone}`}>
            <div className={s.cardHead}>
              <h2 className={s.cardTitle}>Practical tips</h2>
              <span className={s.cardMeta}>start with one</span>
            </div>

            {tips && tips.items.length > 0 && (
              <ul className={s.tipList}>
                {tips.items.map((tip, i) => (
                  <li key={i} className={s.tipItem}>
                    <span className={s.tipNum}>{i + 1}</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            )}

            {tips?.bonusLine && (
              <div className={s.tipBonus}>
                <strong>Bonus:</strong> {tips.bonusLine}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
