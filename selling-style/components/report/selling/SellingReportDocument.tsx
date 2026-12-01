// Single source of truth for the My Selling Style report body.
//
// Rendered both by the real report route (app/report/[id]/page.tsx, with
// authenticated Supabase data) and by the preview route
// (app/dev-preview/selling/[scenario]/page.tsx, with answer patterns supplied
// in the URL) so both paths produce identical markup for the same inputs. The
// preview route is what the page-fit measurements are taken against.
//
// STRICT PAGE PRESERVATION: page 1 (cover), page 2 (tool suite + index) and
// the final three pages (disclaimer, about Infopace, thank you) are preserved
// from the original report. Pages 3-14 are the behavioural interpretation.
//
// PAGINATION IS DELIBERATE. Each .page is a hard 794x1123px box with overflow
// hidden, so sections are distributed to stay inside roughly 1040px of usable
// height per page. Two pressure situations go on a page rather than three, and
// strengths and blind spots take a page each, because the denser arrangements
// clip against the footer. Do not merge pages without re-measuring.
import { TOOL_SUITE } from "@/lib/report/toolSuite";
import { CoverWave } from "@/components/report/CoverWave";
import { ClosingWaveBand } from "@/components/report/ClosingWaveBand";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import type { SellingInsights } from "@/lib/selling/insights";
import { StyleRadar } from "./StyleRadar";
import { DimensionBars } from "./DimensionBars";
import styles from "@/app/report/[id]/page.module.css";

export interface SellingReportDocumentProps {
  fullName: string;
  organization?: string | null;
  designation?: string | null;
  completionDateIso: string;
  insights: SellingInsights;
}

const TOTAL_PAGES = 17;

function PageHeader() {
  return (
    <div className={styles.pageHeader}>
      <InfopaceLogo height={30} width={70} />
      <div className={styles.pageHeaderTitle}>My Selling Style</div>
    </div>
  );
}

function PageFooter({ page, year }: { page: number; year: number }) {
  return (
    <div className={styles.pageFooter}>
      <div>©{year} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
      <div className={`${styles.pageFooterNum} mono`}>
        PAGE {String(page).padStart(2, "0")} / {String(TOTAL_PAGES).padStart(2, "0")}
      </div>
    </div>
  );
}

function SectionHead({
  eyebrow,
  title,
  standfirst,
  num,
}: {
  eyebrow: string;
  title: string;
  standfirst?: string;
  num: string;
}) {
  return (
    <div className={styles.secHead}>
      <div className={styles.secHeadMain}>
        <div className={styles.secEyebrow}>{eyebrow}</div>
        <h2 className={`${styles.secTitle} serif`}>{title}</h2>
        {standfirst && <p className={styles.secStandfirst}>{standfirst}</p>}
      </div>
      <div className={styles.secHeadNum}>{num}</div>
    </div>
  );
}

export function SellingReportDocument({
  fullName,
  organization,
  designation,
  completionDateIso,
  insights,
}: SellingReportDocumentProps) {
  const {
    ranks,
    primaryRank,
    shape,
    blend,
    executive,
    choices,
    dimensions,
    topDimensions,
    lowDimensions,
    situations,
    strengths,
    blindSpots,
    overreliance,
    lessEffective,
    natural,
    drivers,
    motivation,
    interpersonal,
    persuasion,
    relationship,
    decisionMaking,
    development,
    roadmap,
  } = insights;

  const profile = { full_name: fullName, organization, designation };
  const formattedDate = new Date(completionDateIso).toLocaleDateString("en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const year = new Date().getFullYear();
  const firstName = fullName?.split(" ")[0] || "you";

  const tocItems: { page: number; title: string }[] = [
    { page: 1, title: "Cover & participant details" },
    { page: 2, title: "Our Psychometric Tool Suite" },
    { page: 3, title: "Table of Contents" },
    { page: 4, title: "Executive Behavioural Profile" },
    { page: 5, title: "Natural Selling Behaviour" },
    { page: 6, title: "Psychological Behavioural Drivers" },
    { page: 7, title: "Where Your Emphasis Fell" },
    { page: 8, title: "Behaviour Across Sales Situations" },
    { page: 9, title: "Behaviour Across Sales Situations (continued)" },
    { page: 10, title: "Behavioural Interpretation" },
    { page: 11, title: "Selling Style Composition" },
    { page: 12, title: "Strengths and Behavioural Blind Spots" },
    { page: 13, title: "Professional Development Roadmap" },
    { page: 14, title: "Practice, Record and Method" },
    { page: 15, title: "Disclaimer, Privacy and Terms" },
    { page: 16, title: "About Infopace Management" },
    { page: 17, title: "Thank you and contact information" },
  ];

  const radarData = ranks
    // A fixed axis order reads better than a score order, which would rotate
    // the shape between respondents.
    .slice()
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((r) => ({ code: r.code, label: r.short, score: r.score, isPrimary: r.isPrimary }));

  const dimensionBarData = dimensions.map((d) => ({
    name: d.name,
    index: d.index,
    bandLabel: d.bandLabel,
    isHigh: d.isHigh,
  }));

  // Three pressure situations per page, across two pages. Verified against the
  // A4 box by scripts/check-page-fit.mjs, including the answer patterns that put
  // a divergence callout on every block.
  const situationPages = [situations.slice(0, 3), situations.slice(3, 6)];
  const divergentSituations = situations.filter((s) => s.divergesFromPrimary).length;

  const orientationCards = [
    { label: "Interpersonal approach", text: interpersonal },
    { label: "Persuasion approach", text: persuasion },
    { label: "Customer relationship orientation", text: relationship },
    { label: "Decision-making tendencies", text: decisionMaking },
  ];

  return (
  <div className={styles.pagesWrapper}>
    {/* ============== PAGE 1: COVER ============== */}
    <section className={`report-page ${styles.page} ${styles.coverPage}`}>
      <div className={styles.coverTop}>
        <div style={{ marginBottom: "28px" }}>
          <InfopaceLogo height={44} width={103} />
        </div>
        <div className={`${styles.coverEyebrow} mono`}>Behavioural selling-style assessment</div>
        <div className={`${styles.coverTitlePrimary} serif`}>My Selling</div>
        <div className={`${styles.coverTitleAccent} serif`}>Style</div>
        <div className={styles.coverSubtitle}>Personal behavioural report</div>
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
        <div className={`${styles.coverYear} mono`}>{year}</div>
      </div>
    </section>

    {/* ============== PAGE 2: TOOL SUITE + HOW TO READ ============== */}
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
            Infopace&apos;s psychometric tools help individuals and teams understand how they manage, lead, sell, influence and decide. Each tool focuses on one area of workplace behaviour. The suite includes the following nine tools:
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
              const isCurrent = tool.slug === "selling_style";
              return (
                <div
                  key={tool.slug}
                  className={`${styles.suiteRow} ${isCurrent ? styles.suiteRowCurrent : ""}`}
                >
                  <div className={styles.suiteBar} style={{ backgroundColor: tool.color }} />
                  <div className={styles.suiteBody}>
                    <div className={styles.suiteHeader}>
                      <span className={styles.suiteName}>{tool.name}</span>
                      {isCurrent && <span className={`${styles.suiteTag} mono`}>This report</span>}
                    </div>
                    <p className={styles.suiteDesc}>{tool.description}</p>
                    <div className={styles.suiteMeta}>{tool.meta}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className={styles.pageFooter} style={{ marginTop: "auto", paddingTop: "8px" }}>
          <div>©{year} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
          <div className={`${styles.pageFooterNum} mono`}>
            PAGE 02 / {String(TOTAL_PAGES).padStart(2, "0")}
          </div>
        </div>
      </div>
    </section>

    {/* ============== PAGE 3: TABLE OF CONTENTS ============== */}
    <section className={`report-page ${styles.page}`}>
      <div className={styles.pageInner}>
        <PageHeader />
        <div className={styles.pageContent}>
          <div style={{ margin: "14px 0 0" }}>
            <div className={`${styles.eyebrow} mono`}>Contents</div>
            <h2 className={`${styles.pageHeading} serif`}>Table of Contents</h2>
            <p className={styles.tocStandfirst}>
              A guide to the structure of your selling style report.
            </p>
          </div>

          <div className={styles.tocTable}>
            <div className={`${styles.tocHeaderRow} mono`}>
              <span>Section</span>
              <span>Page</span>
            </div>
            {tocItems.map((item, i) => (
              <div key={item.page} className={styles.tocRow}>
                <span>
                  {String(i + 1).padStart(2, "0")} / {item.title}
                </span>
                <span className="mono">{String(item.page).padStart(2, "0")}</span>
              </div>
            ))}
          </div>
        </div>
        <PageFooter page={3} year={year} />
      </div>
    </section>

    {/* ============== PAGE 3: EXECUTIVE BEHAVIOURAL PROFILE ============== */}
    <section className={`report-page ${styles.page}`}>
      <div className={styles.pageInner}>
        <PageHeader />
        <div className={`${styles.pageContent} ${styles.stack} ${styles.stack12}`}>
          <SectionHead
            eyebrow="Section one"
            title="Executive Behavioural Profile"
            standfirst={`A behavioural reading of how ${firstName} approaches selling situations, built from the twelve scenario choices made in this exercise.`}
            num="01"
          />

          <div className={styles.metaStrip}>
            <div className={styles.metaCell}>
              <div className={styles.metaCellKey}>Participant</div>
              <div className={styles.metaCellVal}>{profile.full_name}</div>
            </div>
            <div className={styles.metaCell}>
              <div className={styles.metaCellKey}>Organisation</div>
              <div className={styles.metaCellVal}>{profile.organization || "—"}</div>
            </div>
            <div className={styles.metaCell}>
              <div className={styles.metaCellKey}>Role</div>
              <div className={styles.metaCellVal}>{profile.designation || "—"}</div>
            </div>
            <div className={styles.metaCell}>
              <div className={styles.metaCellKey}>Completed</div>
              <div className={styles.metaCellVal}>{formattedDate}</div>
            </div>
          </div>

          <div className={styles.heroBlock}>
            <div className={styles.heroKicker}>Dominant selling personality</div>
            <h3 className={`${styles.heroName} serif`}>{executive.headline}</h3>
            {blend && <div className={styles.heroBlend}>{blend.title}</div>}
            <p className={styles.heroOrientation}>{executive.orientation}</p>

            <div className={styles.heroScoreStrip}>
              {ranks.map((r) => (
                <div
                  key={r.key}
                  className={`${styles.heroScoreCell} ${r.isPrimary ? styles.heroScoreCellTop : ""}`}
                >
                  <div className={styles.heroScoreCode}>{r.short}</div>
                  <div className={styles.heroScoreVal}>{r.emphasis}</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className={styles.insightLabel}>Behavioural summary</div>
            <p className={styles.insightBody}>{executive.summary}</p>
          </div>

          <div>
            <div className={styles.insightLabel}>What your answers show</div>
            <div className={styles.findingList}>
              {executive.keyFindings.map((finding, i) => (
                <div key={i} className={styles.findingRow}>
                  <div className={styles.findingNum}>{String(i + 1).padStart(2, "0")}</div>
                  <div className={styles.findingText}>{finding}</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className={styles.insightLabel}>Key characteristics</div>
            <div className={styles.grid2}>
              {executive.keyCharacteristics.map((c) => (
                <div key={c.label} className={`${styles.insightCard} ${styles.insightCardAccent}`}>
                  <div className={styles.insightTitle}>{c.label}</div>
                  <p className={styles.insightBody}>{c.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
        <PageFooter page={4} year={year} />
      </div>
    </section>

    {/* ============== PAGE 4: NATURAL SELLING BEHAVIOUR ============== */}
    <section className={`report-page ${styles.page}`}>
      <div className={styles.pageInner}>
        <PageHeader />
        <div className={`${styles.pageContent} ${styles.stack} ${styles.stack10}`}>
          <SectionHead
            eyebrow="Section two"
            title="Natural Selling Behaviour"
            standfirst="How you instinctively behave in a selling situation — your opening approach, your response to resistance and doubt, and what you do as a sale reaches its close."
            num="02"
          />

          <div className={`${styles.insightCard} ${styles.insightCardAccent}`}>
            <div className={styles.insightTitle}>How you approach a selling situation</div>
            <p className={styles.insightBody}>{natural.approach}</p>
          </div>

          <div className={styles.grid2}>
            <div className={styles.insightCard}>
              <div className={styles.insightTitle}>Instinctive response to resistance</div>
              <p className={styles.insightBody}>{natural.resistance}</p>
            </div>
            <div className={styles.insightCard}>
              <div className={styles.insightTitle}>Handling objections</div>
              <p className={styles.insightBody}>{natural.objections}</p>
            </div>
            <div className={styles.insightCard}>
              <div className={styles.insightTitle}>Handling uncertainty</div>
              <p className={styles.insightBody}>{natural.uncertainty}</p>
            </div>
            <div className={styles.insightCard}>
              <div className={styles.insightTitle}>Approach to closing a deal</div>
              <p className={styles.insightBody}>{natural.closing}</p>
            </div>
          </div>

          <div className={styles.insightCard}>
            <div className={styles.insightTitle}>Comfort with influencing and persuading customers</div>
            <p className={styles.insightBody}>{natural.influencing}</p>
          </div>

          <div>
            <div className={styles.insightLabel}>Your orientation toward customers</div>
            <div className={styles.grid2}>
              {orientationCards.map((c) => (
                <div key={c.label} className={`${styles.insightCard} ${styles.insightCardMuted}`}>
                  <div className={styles.insightTitle}>{c.label}</div>
                  <p className={styles.insightBody}>{c.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
        <PageFooter page={5} year={year} />
      </div>
    </section>

    {/* ============== PAGE 5: BEHAVIOURAL DRIVERS ============== */}
    <section className={`report-page ${styles.page}`}>
      <div className={styles.pageInner}>
        <PageHeader />
        <div className={`${styles.pageContent} ${styles.stack} ${styles.stack12}`}>
          <SectionHead
            eyebrow="Section three"
            title="Psychological Behavioural Drivers"
            standfirst="The pattern underneath your choices, and the same twelve choices re-read along eight behavioural dimensions."
            num="03"
          />

          <div>
            <div className={styles.insightLabel}>What motivates your selling decisions</div>
            <p className={styles.pullQuote}>{motivation}</p>
          </div>

          <div>
            <div className={styles.insightLabel}>The drivers visible in your answers</div>
            <div className={`${styles.stack} ${styles.stack8}`}>
              {drivers.map((d) => (
                <div key={d.label} className={`${styles.insightCard} ${styles.insightCardMuted}`}>
                  <div className={styles.insightTitle}>{d.label}</div>
                  <p className={styles.insightBody}>{d.text}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className={styles.insightLabel}>Behavioural emphasis across the exercise</div>
            <div className={styles.insightCard}>
              <DimensionBars data={dimensionBarData} width={640} lane={30} labelWidth={196} />
            </div>
          </div>
        </div>
        <PageFooter page={6} year={year} />
      </div>
    </section>

    {/* ============== PAGE 6: DIMENSION READINGS ============== */}
    <section className={`report-page ${styles.page}`}>
      <div className={styles.pageInner}>
        <PageHeader />
        <div className={`${styles.pageContent} ${styles.stack} ${styles.stack10}`}>
          <SectionHead
            eyebrow="Section three, continued"
            title="Where Your Emphasis Fell"
            standfirst="What the strongest and lightest of those eight dimensions mean in a sales environment — and, just as importantly, what these figures are not."
            num="03"
          />

          <div>
            <div className={styles.insightLabel}>Your strongest emphases</div>
            <div className={`${styles.stack} ${styles.stack8}`}>
              {topDimensions.map((d) => (
                <div key={d.key} className={styles.dimRead}>
                  <div className={styles.dimReadIdx}>
                    <div className={styles.dimReadIdxVal}>{d.index}</div>
                    <div className={styles.dimReadIdxBand}>{d.bandLabel}</div>
                  </div>
                  <div className={styles.dimReadBody}>
                    <div className={styles.dimReadName}>{d.name}</div>
                    <p className={styles.dimReadText}>
                      Across these scenarios {d.behaviour}. In practice, {d.implication}.
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className={`${styles.insightLabel} ${styles.insightLabelMuted}`}>
              Where your emphasis was lightest
            </div>
            <div className={`${styles.stack} ${styles.stack8}`}>
              {lowDimensions.map((d) => (
                <div key={d.key} className={`${styles.dimRead} ${styles.dimReadLow}`}>
                  <div className={styles.dimReadIdx}>
                    <div className={`${styles.dimReadIdxVal} ${styles.dimReadIdxValLow}`}>{d.index}</div>
                    <div className={styles.dimReadIdxBand}>{d.bandLabel}</div>
                  </div>
                  <div className={styles.dimReadBody}>
                    <div className={styles.dimReadName}>{d.name}</div>
                    <p className={styles.dimReadText}>
                      Across these scenarios {d.behaviour}. In practice, {d.implication}.
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.methodNote}>
            <div className={styles.methodTitle}>How to read these figures</div>
            <ul className={styles.methodList}>
              <li>
                Each of the forty-eight answer options in this exercise carries a fixed weighting on these
                eight dimensions. Your index is the share of the weighting available across the twelve
                scenarios that the options you actually chose carried.
              </li>
              <li>
                An index of 100 would mean choosing, in every scenario, the option that leans hardest that
                way. A low index means that emphasis was available to you and you consistently chose
                something else — it records a trade-off you made, not a deficiency.
              </li>
              <li>
                These are not norms, percentiles or percentage scores, and they are not compared against
                other participants. They describe emphasis within this exercise only.
              </li>
            </ul>
          </div>
        </div>
        <PageFooter page={7} year={year} />
      </div>
    </section>

    {/* ============== PAGES 7-8: BEHAVIOUR ACROSS SALES SITUATIONS ============== */}
    {situationPages.map((group, groupIdx) => (
      <section key={groupIdx} className={`report-page ${styles.page}`}>
        <div className={styles.pageInner}>
          <PageHeader />
          <div className={`${styles.pageContent} ${styles.stack} ${styles.stack12}`}>
            <SectionHead
              eyebrow={groupIdx === 0 ? "Section four" : "Section four, continued"}
              title="Behaviour Across Sales Situations"
              standfirst={
                groupIdx === 0
                  ? "What you actually did when the exercise applied pressure. Each block names the scenarios in question, the response you chose, and what that pattern means."
                  : "Continuing through the remaining pressure situations in the exercise."
              }
              num="04"
            />

            {group.map((sit) => (
              <div key={sit.key} className={styles.sitBlock}>
                <div className={styles.sitHead}>
                  <div className={`${styles.sitHeadTitle} serif`}>{sit.title}</div>
                  <div className={styles.sitHeadTag}>
                    {sit.choices.length} scenario{sit.choices.length === 1 ? "" : "s"}
                  </div>
                </div>
                <div className={styles.sitBody}>
                  <p className={styles.sitFrame}>{sit.frame}</p>

                  <div className={styles.sitChoices}>
                    {sit.choices.map((c) => (
                      <div key={c.num} className={styles.sitChoice}>
                        <div className={styles.sitChoiceTag}>
                          {c.num}
                          {c.letter}
                        </div>
                        <div className={styles.sitChoiceText}>
                          <strong>{c.scenarioTitle}</strong> — you {c.move}.
                          {c.repeatOfTitle ? (
                            <span className={styles.sitChoiceRef}>
                              {" "}
                              Read in full under {c.repeatOfTitle}; it bears on this situation too.
                            </span>
                          ) : (
                            <> This indicates that {c.reveals}.</>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <p className={styles.sitInterp}>
                    <strong>Your pattern here is {sit.leaningStyleName}.</strong> {sit.interpretation}
                  </p>

                  {sit.divergesFromPrimary && (
                    <div className={styles.sitDiverge}>
                      Worth noting: this differs from your overall dominant style ({primaryRank.name}).
                      Under this particular kind of pressure you behaved more like {sit.leaningStyleName} —
                      a useful sign that your approach is situational rather than fixed.
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <PageFooter page={8 + groupIdx} year={year} />
        </div>
      </section>
    ))}

    {/* ============== PAGE 10: BEHAVIOURAL INTERPRETATION ==============
        The radar gets a page of its own rather than a corner of the
        composition page: it is the one view that shows all four styles at once,
        and it needs room to be read rather than glanced at. Values are stated
        as emphasis in words — the shape carries the proportion. */}
    <section className={`report-page ${styles.page}`}>
      <div className={styles.pageInner}>
        <PageHeader />
        <div className={`${styles.pageContent} ${styles.stack} ${styles.stack10}`}>
          <SectionHead
            eyebrow="Section five"
            title="Behavioural Interpretation"
            standfirst="One view of the whole profile. The shape below is the balance between all four selling styles as your twelve choices produced it — read the spread, not single points."
            num="05"
          />

          <div className={styles.interpPanel}>
            <div className={styles.interpTop}>
              <div className={styles.interpChart}>
                <StyleRadar data={radarData} size={330} max={12} showValues={false} />
              </div>

              <div className={styles.interpLegend}>
                {ranks.map((r, i) => (
                  <div
                    key={r.key}
                    className={`${styles.interpLegendRow} ${r.isPrimary ? styles.interpLegendRowTop : ""}`}
                  >
                    <span
                      className={`${styles.interpLegendNum} mono`}
                      style={{ background: r.isPrimary ? "#1a56db" : "#94a3b8" }}
                    >
                      {i + 1}
                    </span>
                    <span className={styles.interpLegendName}>{r.name}</span>
                    <span
                      className={`${styles.interpLegendVal} mono`}
                      style={{ color: r.isPrimary ? "#1a56db" : "#64748b" }}
                    >
                      {r.emphasis}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.interpReadBox}>
              <div className={`${styles.interpReadLabel} mono`}>Reading this chart</div>
              <p className={styles.interpReadText}>
                All four styles are plotted on the same scale. Each of the twelve scenarios contributed
                its choice to exactly one style, so the four points always account for the whole exercise
                — a reach on one axis is necessarily a pull back on another. The further a point sits from
                the centre, the more often that style&apos;s response was the one you picked. A wide, uneven
                shape means a clear default; an even shape means you drew on several styles depending on
                the situation. Neither is better — they carry different risks.
              </p>
            </div>

            {/* Structural readouts rather than interpretation: the composition
                page that follows does the interpreting, so these describe the
                shape itself and are not repeated there. */}
            <div className={styles.interpReadouts}>
              <div className={styles.interpReadout}>
                <div className={`${styles.interpReadoutVal} serif`}>
                  {shape.stylesUsed} of 4
                </div>
                <div className={styles.interpReadoutKey}>Styles drawn on</div>
                <p className={styles.interpReadoutText}>
                  {shape.stylesUsed <= 2
                    ? "A narrow range: most situations pulled the same one or two responses from you."
                    : "A broad range: the exercise drew more than one kind of response out of you."}
                </p>
              </div>

              <div className={styles.interpReadout}>
                <div className={`${styles.interpReadoutVal} serif`}>
                  {shape.tiedAtTop > 1
                    ? "Joint"
                    : shape.signal === "clear"
                      ? "Clear"
                      : shape.signal === "moderate"
                        ? "Moderate"
                        : "Narrow"}
                </div>
                <div className={styles.interpReadoutKey}>Separation at the top</div>
                <p className={styles.interpReadoutText}>
                  {shape.tiedAtTop > 1
                    ? "Two or more styles finished level, so no single default emerged from your answers."
                    : shape.topGap <= 1
                      ? "Your top two are close enough that they should be read as a pair."
                      : "Your leading style stands clear of the rest across these scenarios."}
                </p>
              </div>

              <div className={styles.interpReadout}>
                <div className={`${styles.interpReadoutVal} serif`}>
                  {divergentSituations === 0 ? "Steady" : `${divergentSituations} of 6`}
                </div>
                <div className={styles.interpReadoutKey}>Situations that diverged</div>
                <p className={styles.interpReadoutText}>
                  {divergentSituations === 0
                    ? "The same instinct held across all six pressure situations in the exercise."
                    : "Under these kinds of pressure you behaved unlike your overall pattern — set out on the situations pages."}
                </p>
              </div>
            </div>
          </div>
        </div>
        <PageFooter page={10} year={year} />
      </div>
    </section>

    {/* ============== PAGE 11: SELLING STYLE COMPOSITION ============== */}
    <section className={`report-page ${styles.page}`}>
      <div className={styles.pageInner}>
        <PageHeader />
        <div className={`${styles.pageContent} ${styles.stack} ${styles.stack8}`}>
          <SectionHead
            eyebrow="Section six"
            title="Selling Style Composition"
            standfirst="All four styles are present in how you sell. What distinguishes a profile is the balance between them, and what that balance makes easy or hard."
            num="06"
          />

          <div className={styles.grid2w}>
            <div className={styles.insightCard}>
              <div className={styles.insightLabel}>Shape of your profile</div>
              <p className={styles.insightBody}>{shape.description}</p>
              <p className={styles.insightBody}>{shape.readingNote}</p>
              {blend && (
                <>
                  <div className={styles.insightLabel} style={{ marginTop: 10 }}>
                    {blend.tied ? "Your combination" : "Primary and secondary together"}
                  </div>
                  <div className={styles.insightTitle}>{blend.title}</div>
                  <p className={styles.insightBody}>{blend.reading}</p>
                  <div className={styles.evidence}>Tension to watch: {blend.tension}</div>
                </>
              )}
            </div>

            {/* The radar has its own page immediately before this one, so this
                panel shows the same balance a different way — as proportion
                rather than shape — instead of repeating the chart. */}
            <div className={styles.insightCard}>
              <div className={styles.insightLabel}>Where your twelve choices went</div>

              <div className={styles.distList}>
                {ranks.map((r) => (
                  <div key={r.key} className={styles.distRow}>
                    <div className={styles.distHead}>
                      <span className={r.isPrimary ? styles.distNameTop : styles.distName}>
                        {r.name}
                      </span>
                      <span
                        className={`${styles.distVal} mono`}
                        style={{ color: r.isPrimary ? "#1a56db" : "#94a3b8" }}
                      >
                        {r.emphasis}
                      </span>
                    </div>
                    <div className={styles.compBar}>
                      <div
                        className={styles.compBarFill}
                        style={{
                          width: `${Math.max(1, r.share)}%`,
                          background: r.isPrimary ? "#1a56db" : "#9fb3cd",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className={styles.scaleCaption} style={{ marginTop: 6 }}>
                Each scenario contributes its choice to exactly one style, so the four bars together
                account for the whole exercise.
              </div>
            </div>
          </div>

          <div>
            <div className={styles.insightLabel}>What each style means in your profile</div>
            <div className={styles.grid2}>
              {ranks.map((r) => (
                <div key={r.key} className={`${styles.compCard} ${r.isPrimary ? styles.compCardTop : ""}`}>
                  <div className={styles.compCardHead}>
                    <div className={styles.compCardName}>{r.name}</div>
                    <div className={styles.compCardRank}>#{r.rank} of 4</div>
                  </div>
                  <div className={styles.compCardScore}>
                    {r.emphasis}
                    {r.scenarios.length > 0 && ` · scenarios ${r.scenarios.join(", ")}`}
                  </div>
                  <div className={styles.compBar}>
                    <div
                      className={styles.compBarFill}
                      style={{
                        width: `${Math.max(1, r.share)}%`,
                        background: r.isPrimary ? "#1a56db" : "#9fb3cd",
                      }}
                    />
                  </div>
                  <p className={styles.compCardText}>{r.orientation}</p>
                </div>
              ))}
            </div>
          </div>

        </div>
        <PageFooter page={11} year={year} />
      </div>
    </section>

    {/* ============== STRENGTHS & BLIND SPOTS (one page, two columns) ==============
        Deliberately a single page in two columns: these are the same behaviour
        seen twice, and putting them side by side is what makes that legible.
        Measured against the A4 box by scripts/check-page-fit.mjs. */}
    <section className={`report-page ${styles.page}`}>
      <div className={styles.pageInner}>
        <PageHeader />
        <div className={`${styles.pageContent} ${styles.stack} ${styles.stack10}`}>
          <SectionHead
            eyebrow="Section seven"
            title="Strengths and Behavioural Blind Spots"
            standfirst="Read these two columns across, not down. Each blind spot on the right is the cost of the strength beside it — one consistent approach, producing different results in different circumstances."
            num="07"
          />

          <div className={styles.spotColumns}>
            <div className={styles.spotColumn}>
              <div className={styles.insightLabel}>Natural selling strengths</div>
              <div className={`${styles.stack} ${styles.stack8}`}>
                {strengths.map((s, i) => (
                  <div key={s.label} className={styles.spotRow}>
                    <div className={styles.spotIcon}>{i + 1}</div>
                    <div className={styles.spotBody}>
                      <div className={styles.spotLabel}>{s.label}</div>
                      <p className={styles.spotText}>{s.text}</p>
                      <div className={styles.spotEvidence}>{s.evidence}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.spotColumn}>
              <div className={styles.insightLabel}>Potential blind spots</div>
              <div className={`${styles.stack} ${styles.stack8}`}>
                {blindSpots.map((s) => (
                  <div key={s.label} className={`${styles.spotRow} ${styles.spotRowWarn}`}>
                    <div className={`${styles.spotIcon} ${styles.spotIconWarn}`}>!</div>
                    <div className={styles.spotBody}>
                      <div className={styles.spotLabel}>{s.label}</div>
                      <p className={styles.spotText}>{s.text}</p>
                      <div className={styles.spotEvidence}>{s.evidence}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.grid2w}>
            <div className={`${styles.insightCard} ${styles.insightCardAccent}`}>
              <div className={styles.insightLabel}>Behavioural overreliance</div>
              <p className={styles.insightBody}>{overreliance}</p>
            </div>
            <div className={styles.insightCard}>
              <div className={styles.insightLabel}>
                Where your approach may be less effective
              </div>
              <ul className={styles.devList} style={{ marginTop: 4 }}>
                {lessEffective.map((l, i) => (
                  <li key={i} className={styles.devItem}>
                    {l}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <PageFooter page={12} year={year} />
      </div>
    </section>

    {/* ============== PAGE 11: DEVELOPMENT ROADMAP ============== */}
    <section className={`report-page ${styles.page}`}>
      <div className={styles.pageInner}>
        <PageHeader />
        <div className={`${styles.pageContent} ${styles.stack} ${styles.stack12}`}>
          <SectionHead
            eyebrow="Section eight"
            title="Professional Development Roadmap"
            standfirst={`Three priorities for ${firstName}, and a ninety-day sequence for working on them. These target the behaviour this exercise shows you use least, not the behaviour you are already good at.`}
            num="08"
          />

          <div>
            <div className={styles.insightLabel}>Behavioural development priorities</div>
            <div className={`${styles.stack} ${styles.stack8}`}>
              {development.priorities.map((p, i) => (
                <div key={p.label} className={styles.spotRow}>
                  <div className={styles.spotIcon}>{i + 1}</div>
                  <div className={styles.spotBody}>
                    <div className={styles.spotLabel}>{p.label}</div>
                    <p className={styles.spotText}>{p.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className={styles.insightLabel}>Ninety-day sequence</div>
            <div className={styles.roadGrid}>
              {roadmap.map((phase) => (
                <div key={phase.horizon} className={styles.roadCol}>
                  <div className={styles.roadColHead}>
                    <div className={styles.roadHorizon}>{phase.horizon}</div>
                    <div className={styles.roadWindow}>{phase.window}</div>
                  </div>
                  <div className={styles.roadColBody}>
                    <div className={styles.roadFocus}>{phase.focus}</div>
                    <ul className={styles.roadActions}>
                      {phase.actions.map((a, i) => (
                        <li key={i} className={styles.roadAction}>
                          <span className={styles.roadActionDot} />
                          <span>{a}</span>
                        </li>
                      ))}
                    </ul>
                    <div className={styles.roadMarker}>
                      <div className={styles.roadMarkerLabel}>You will know it worked when</div>
                      {phase.marker}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <PageFooter page={13} year={year} />
      </div>
    </section>

    {/* ============== PAGE 12: PRACTICE, RECORD & METHOD ============== */}
    <section className={`report-page ${styles.page}`}>
      <div className={styles.pageInner}>
        <PageHeader />
        <div className={`${styles.pageContent} ${styles.stack} ${styles.stack10}`}>
          <SectionHead
            eyebrow="Section nine"
            title="Practice, Record and Method"
            standfirst="What to rehearse, the twelve choices this report was built from, and exactly how it was produced."
            num="09"
          />

          <div className={styles.devGrid}>
            <div className={styles.devCol}>
              <div className={styles.devColTitle}>Situations to practise</div>
              <ul className={styles.devList}>
                {development.practice.map((p, i) => (
                  <li key={i} className={styles.devItem}>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <div className={styles.devCol}>
              <div className={styles.devColTitle}>Communication</div>
              <ul className={styles.devList}>
                {development.communication.map((p, i) => (
                  <li key={i} className={styles.devItem}>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <div className={styles.devCol}>
              <div className={styles.devColTitle}>Closing &amp; negotiation</div>
              <ul className={styles.devList}>
                {development.closingNegotiation.map((p, i) => (
                  <li key={i} className={styles.devItem}>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <div className={styles.insightLabel}>Your response record — all twelve scenarios</div>
            <table className={styles.respTable}>
              <thead>
                <tr>
                  <th className={styles.respNum}>#</th>
                  <th className={styles.respLetter}>Ans</th>
                  <th className={styles.respStyle}>Counts toward</th>
                  <th>The response you chose</th>
                </tr>
              </thead>
              <tbody>
                {choices.map((c) => (
                  <tr key={c.num}>
                    <td className={styles.respNum}>{c.num}</td>
                    <td className={styles.respLetter}>{c.letter}</td>
                    <td className={styles.respStyle}>{c.styleName}</td>
                    <td>
                      <strong>{c.scenarioTitle}</strong> — you {c.move}.
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className={styles.methodNote}>
            <div className={styles.methodTitle}>How this report was produced</div>
            <ul className={styles.methodList}>
              <li>
                This is a <strong>behavioural selling-style assessment</strong>. It describes a preferred
                approach to selling situations. It is not a clinical instrument, it is not a validated
                predictor of sales performance, and it does not measure ability.
              </li>
              <li>
                Every interpretation above is derived by fixed rules from your twelve choices and the
                exercise&apos;s scoring key. No part of it was generated by a language model, and no part of it
                uses population norms, percentiles or comparisons with other participants.
              </li>
              <li>
                A selling style is not a fixed personality trait. This describes how you answered twelve
                hypothetical scenarios on {formattedDate}; the same person can answer differently with
                experience, coaching or a change of market.
              </li>
              <li>
                Use it as a starting point for discussion with a manager or coach, and treat any single
                statement in it as a hypothesis to check against your own experience rather than a settled
                finding about you.
              </li>
            </ul>
          </div>
        </div>
        <PageFooter page={14} year={year} />
      </div>
    </section>

    {/* ============== PAGE 13: DISCLAIMER, PRIVACY AND TERMS ============== */}
    <section className={`report-page ${styles.page}`}>
      <div className={styles.closingWaveTopRight}>
        <div className={styles.closingWaveInner}>
          <CoverWave width={760} height={480} />
        </div>
      </div>

      <div className={styles.pageInner}>
        <div style={{ marginBottom: "18px" }}>
          <InfopaceLogo height={30} width={70} />
        </div>

        <h2 className={`${styles.pageHeading} serif`} style={{ fontSize: "28px", marginBottom: "18px" }}>
          Disclaimer, Privacy and Terms
        </h2>

        <div className={styles.pageContent} style={{ padding: "0" }}>
          <div className={styles.termsCardRow}>
            <div className={styles.termsIcon} style={{ background: "#fff7ed", color: "#c2410c" }}>
              ⚠
            </div>
            <div className={styles.termsBody}>
              <div className={`${styles.termsTitle} serif`}>Disclaimer</div>
              <div className={styles.termsText}>
                <p>
                  This report is intended for self-development and discussion purposes only. Results are based solely on your own responses at the time of the exercise and describe a preferred selling style, not ability or performance.
                </p>
                <p>
                  Users are encouraged to validate critical decisions with relevant experts before taking action. Infopace makes no representation or warranty as to the completeness or accuracy of interpretations, and scores should be read as directional indicators rather than absolute measurements.
                </p>
              </div>
            </div>
          </div>

          <div className={styles.termsCardRow}>
            <div className={styles.termsIcon} style={{ background: "#f0fdf4", color: "#15803d" }}>
              🔒
            </div>
            <div className={styles.termsBody}>
              <div className={`${styles.termsTitle} serif`}>Privacy Policy</div>
              <div className={styles.termsText}>
                <p>
                  All information shared during the exercise is handled with confidentiality and used solely for generating personalized profile reports and improving the quality of the psychometric platform.
                </p>
                <p>
                  User data is processed securely and is not shared with third parties without consent, except where required by applicable law.
                </p>
              </div>
            </div>
          </div>

          <div className={styles.termsCardRow}>
            <div className={styles.termsIcon} style={{ background: "#eff6ff", color: "#1d4ed8" }}>
              📄
            </div>
            <div className={styles.termsBody}>
              <div className={`${styles.termsTitle} serif`}>Terms and Conditions</div>
              <div className={styles.termsText}>
                <p>
                  By using Infopace&apos;s psychometric tools, users acknowledge that the exercise results are generated based on the information they provide and the evaluation methodology. The reports are intended to support decision-making and should not be considered a substitute for professional legal, financial, or business advice.
                </p>
                <p>
                  Users are responsible for ensuring the accuracy of the information submitted and for any decisions or actions taken based on the report. Infopace does not guarantee specific outcomes.
                </p>
                <p>
                  All psychometric content, methodologies, reports, and related intellectual property remain the exclusive property of Infopace and may not be copied, reproduced, modified, or distributed without prior written consent. Infopace reserves the right to update, modify, or discontinue the psychometric tools, methodologies, and these terms at any time without prior notice.
                </p>
              </div>
            </div>
          </div>
        </div>

        <PageFooter page={15} year={year} />
      </div>
    </section>

    {/* ============== PAGE 14: ABOUT INFOPACE ============== */}
    <section className={`report-page ${styles.page}`}>
      <div className={styles.aboutTopContent}>
        <div style={{ marginBottom: "12px" }}>
          <InfopaceLogo height={30} width={70} />
        </div>

        <h2 className={`${styles.pageHeading} serif`} style={{ fontSize: "28px", marginBottom: "8px" }}>
          About <span style={{ color: "#1a56db" }}>Infopace</span>
        </h2>

        <div className={styles.aboutIntroText}>
          <p>
            Infopace Management Pvt. Ltd is a Bengaluru-based strategic change management and business transformation company established in 1999, providing advisory and technology-driven solutions that help businesses improve operational efficiency, accelerate growth and adapt to changing market conditions.
          </p>
          <p>
            Our approach combines deep sector expertise with data-driven methodology — every engagement begins with understanding the specific operational and market context a client is working within, rather than applying a generic playbook. This is the same philosophy behind our psychometric tools: structured and built to reflect the individual, not a template.
          </p>
        </div>

        <div className={styles.aboutSectionTitle}>What We Do</div>
        <div className={styles.servicesGrid}>
          <div className={styles.serviceCol}>
            {[
              "Growth Acceleration Partner",
              "Global Capabilities Center",
              "Strategic Change Management",
              "Strategic Investment and Funding",
              "Data Analytics Solutions",
              "Digital Transformation",
            ].map((s) => (
              <div key={s} className={styles.serviceItem}>
                <div className={styles.serviceDot} />
                <span>{s}</span>
              </div>
            ))}
          </div>
          <div className={styles.serviceCol}>
            {[
              "AI-Enabled Solutions",
              "Enabling the Entrepreneurial Ecosystem",
              "Go To Market Strategy and Research",
              "Market Access and Readiness",
              "Pivoting and Repurposing Businesses",
              "Radical Innovation",
            ].map((s) => (
              <div key={s} className={styles.serviceItem}>
                <div className={styles.serviceDot} />
                <span>{s}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.aboutSectionTitle} style={{ marginTop: "8px" }}>
          Industries We Serve
        </div>
        <div className={styles.chipsWrapper} style={{ marginBottom: "8px" }}>
          {[
            "Automobile",
            "Education",
            "Health Care",
            "ITES",
            "Information Technology",
            "Manufacturing",
            "Retail",
            "Telecom",
            "Energy",
            "NGO",
            "Food Processing",
            "Agritech",
            "Aerospace",
            "Semiconductor",
            "ESDM",
          ].map((ind) => (
            <span key={ind} className={styles.chip}>
              {ind}
            </span>
          ))}
        </div>

        <div className={styles.statsRow} style={{ marginBottom: "14px" }}>
          <div className={styles.statBox}>
            <div className={`${styles.statNumber} mono`}>200+</div>
            <div className={styles.statLabel}>Specialists, avg. 7 years expertise</div>
          </div>
          <div className={styles.statBox}>
            <div className={`${styles.statNumber} mono`}>850+</div>
            <div className={styles.statLabel}>Long-lasting client partnerships</div>
          </div>
          <div className={styles.statBox}>
            <div className={`${styles.statNumber} mono`}>7000+</div>
            <div className={styles.statLabel}>Projects in business transformation</div>
          </div>
        </div>
      </div>

      <div className={styles.buildingPhotoBand}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/report-assets/about-building.jpg"
          alt="Infopace Building"
          width={794}
          height={494}
          style={{
            width: "794px",
            height: "494px",
            display: "block",
            marginTop: "-70px",
          }}
        />
      </div>

      <div className={styles.aboutPageFooter}>
        <div>©{year} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
        <div className={`${styles.pageFooterNum} mono`}>
          PAGE 16 / {String(TOTAL_PAGES).padStart(2, "0")}
        </div>
      </div>
    </section>

    {/* ============== PAGE 15: THANK YOU ============== */}
    <section
      className={`report-page ${styles.page}`}
      style={{ display: "flex", flexDirection: "column", padding: 0, backgroundColor: "#ffffff" }}
    >
      <div
        style={{
          position: "relative",
          zIndex: 2,
          padding: "12mm 16mm 0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/report-assets/infopace-logo.png"
          alt="Infopace"
          width={131}
          height={56}
          style={{ width: "131px", height: "56px", display: "block" }}
        />
      </div>

      <ClosingWaveBand />

      <div
        style={{
          position: "relative",
          zIndex: 2,
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-start",
          padding: "6mm 16mm 0",
        }}
      >
        <div
          className="serif"
          style={{
            fontWeight: 700,
            fontSize: "48px",
            lineHeight: 1.21,
            color: "#061228",
            marginBottom: "7mm",
          }}
        >
          Thank you
          <br />
          for reading.
        </div>
        <p
          style={{
            fontSize: "13px",
            color: "#475569",
            lineHeight: 1.87,
            maxWidth: "105mm",
            marginBottom: "9mm",
          }}
        >
          If you have any questions or would like to discuss these findings further, please don&apos;t hesitate to reach out to us.
        </p>
        <div
          style={{
            width: "60mm",
            height: "1px",
            background: "var(--border, #cbd5e1)",
            marginBottom: "7mm",
          }}
        />
        <div style={{ fontSize: "12px", color: "#334155", lineHeight: 2.09 }}>
          <div>2nd Floor, Halkatti Icon, 14, Sankey Rd, Sadashiva Nagar, Guttahalli, Bengaluru, Karnataka 560003</div>
          <div style={{ color: "#1a56db", fontWeight: 700, marginTop: "2mm" }}>+91 9845263775</div>
          <div style={{ marginTop: "1mm" }}>info@infopaceindia.com &nbsp;·&nbsp; infopaceindia.com</div>
        </div>
      </div>

      <div style={{ position: "relative", zIndex: 2, padding: "0 16mm 14mm" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "9.5px",
            color: "#94a3b8",
            letterSpacing: ".02em",
            borderTop: "1px solid #e2e8f0",
            paddingTop: "8px",
          }}
        >
          <div>©{year} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
          <div className={`${styles.pageFooterNum} mono`}>PAGE 15 / 15</div>
        </div>
      </div>
    </section>
  </div>
  );
}
