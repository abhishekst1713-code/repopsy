import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { CompositionBar, ProfileRadar, ShareDonut } from "./Charts";
import {
  TOTAL_SITUATIONS,
  type NegotiationAnalysis,
} from "@/lib/negotiation/analysis";
import page from "./page.module.css";
import s from "./middle.module.css";

/**
 * Pages 3-9 of the Negotiation Style report: the redesigned middle content.
 *
 * Everything rendered here comes from `a`, the analysis built from the
 * respondent's own 12 answers (lib/negotiation/analysis.ts). No copy on these
 * pages is chosen by a model and none of it is stored; the same answers always
 * render the same pages.
 *
 * Pages 1-3 (cover, tool suite, table of contents) and the three closing
 * pages are untouched and still live in page.tsx. `start` is the page number
 * of the first middle page, so the numbering follows if the front matter
 * changes length.
 */

const PAGE_W = 794;

interface Props {
  a: NegotiationAnalysis;
  /** Page number of the first middle page (front-matter pages + 1). */
  start: number;
  totalPages: number;
  year: number;
}

function Frame({
  num,
  totalPages,
  year,
  eyebrow,
  title,
  lede,
  children,
}: {
  num: number;
  totalPages: number;
  year: number;
  eyebrow: string;
  title: string;
  lede: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`report-page ${page.page} ${s.scale}`}>
      <div className={s.inner}>
        <div className={s.header}>
          <InfopaceLogo height={26} width={61} />
          <div className={`${s.headerTitle} mono`}>Negotiation Style</div>
        </div>

        <div className={s.titleBlock}>
          <div className={`${s.eyebrow} mono`}>{eyebrow}</div>
          <h2 className={`${s.h2} serif`}>{title}</h2>
          <p className={s.lede}>{lede}</p>
        </div>

        {children}

        <div className={s.footer}>
          <div>©{year} Infopace Management Pvt. Ltd. All Rights Reserved.</div>
          <div className={`${s.footerNum} mono`}>
            PAGE {String(num).padStart(2, "0")} / {String(totalPages).padStart(2, "0")}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ReportMiddle({ a, start, totalPages, year }: Props) {
  const gridTicks = [0, 3, 6, 9, 12];
  const fullPatterns = a.patterns.slice(0, 4);
  const alsoPatterns = a.patterns.slice(4);

  // The radar keeps the answer key's own column order (B, C, A, N) so the
  // shape means the same thing on every respondent's report. The donut and the
  // bars follow the ranked order, where position is itself carrying rank.
  const radarAxes = ["B", "C", "A", "N"].map((code) => {
    const row = a.styleRows.find((r) => r.code === code)!;
    return {
      code: row.code,
      label: row.name,
      score: row.score,
      colour: row.colour,
      isTop: row.isTop,
    };
  });

  const donutSlices = a.styleRows.map((r) => ({
    code: r.code,
    score: r.score,
    colour: r.colour,
  }));

  return (
    <>
      {/* ============ MIDDLE PAGE 1: EXECUTIVE SUMMARY ============ */}
      <Frame
        num={start + 0}
        totalPages={totalPages}
        year={year}
        eyebrow="Profile summary · Your negotiating character"
        title="How You Negotiate"
        lede="A description of the way you approach a negotiation: what you protect, what you are willing to trade, and what you are likely to do when the other side pushes. It is a profile of preference rather than of skill, and every reading in it is drawn from how you responded to twelve real negotiating situations."
      >
        <div className={s.hero}>
          <div className={s.heroTop}>
            <div>
              <div className={`${s.heroHeadline} serif`}>{a.headline}</div>
              <p className={s.heroSub}>{a.shapeLine}</p>
            </div>
            <div className={s.heroBadge}>
              <ShareDonut
                slices={donutSlices}
                centreValue={`${a.styleRows[0].share}%`}
                centreLabel={a.isTie ? "TIED TOP" : "PRIMARY"}
              />
              <div className={`${s.heroBadgeLabel} mono`}>
                {a.styleRows[0].band.label} · {a.maxScore}/12
              </div>
            </div>
          </div>

          <div className={s.heroPills}>
            {a.styleRows.map((r) => (
              <div key={r.code} className={s.pill} style={{ borderLeftColor: r.colour }}>
                <div className={s.pillTop}>
                  <span className={`${s.pillCode} mono`}>
                    {r.code}
                    {r.isTop ? " ●" : ""}
                  </span>
                  <span className={`${s.pillScore} mono`}>{r.score}</span>
                </div>
                <div className={s.pillName}>{r.name}</div>
              </div>
            ))}
          </div>
        </div>

        <div className={s.findings}>
          {a.findings.map((f) => (
            <div key={f.label} className={s.finding}>
              <div className={`${s.findingLabel} mono`}>{f.label}</div>
              <p className={s.findingText}>{f.text}</p>
            </div>
          ))}
        </div>

        <div className={s.twoCol}>
          <div className={s.colCard}>
            <div className={`${s.colTitle} mono`} style={{ color: "#047857" }}>
              Potential strengths
            </div>
            <ul className={s.bullets}>
              {a.strengths.slice(0, 3).map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
          <div className={s.colCard}>
            <div className={`${s.colTitle} mono`} style={{ color: "#b45309" }}>
              Behavioural trade-offs
            </div>
            <ul className={s.bullets}>
              {a.tradeoffs.slice(0, 3).map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className={s.priorityBand}>
          <div className={`${s.priorityLabel} mono`}>Your single development priority</div>
          <div className={`${s.priorityTitle} serif`}>{a.priority.title}</div>
          <p className={s.priorityWhy}>{a.priority.why}</p>
          <p className={s.priorityStep}>
            <strong>Start here —</strong> {a.priority.firstStep}
          </p>
        </div>
      </Frame>

      {/* ============ MIDDLE PAGE 2: SCORE ANALYSIS ============ */}
      <Frame
        num={start + 1}
        totalPages={totalPages}
        year={year}
        eyebrow="Your profile · All four scales"
        title="The Shape of Your Preference"
        lede="Negotiating character is rarely one thing. This profile shows how strongly each of the four approaches came through, so you can see the shape of your preference and not only its name. The band beside each scale says how far it sits from the mid-point of an undifferentiated profile — it is not a percentile, and it is not a rating of how well you negotiate."
      >
        <div className={s.chartFrame}>
          <div className={`${s.sectionLabel} mono`}>
            Preference strength across the four scales
          </div>

          <div className={s.chartSplit}>
            <div className={s.chartBars}>
          {a.styleRows.map((r) => (
            <div key={r.code} className={s.chartRow}>
              <div className={s.chartLabel}>
                <div className={s.chartLabelName}>
                  <strong style={{ fontWeight: r.isTop ? 700 : 500 }}>{r.name}</strong>
                </div>
                <div className={`${s.chartLabelMeta} mono`}>
                  {r.code} · {r.band.label}
                </div>
              </div>

              <div className={s.chartTrack}>
                {gridTicks.slice(1, -1).map((t) => (
                  <div key={t} className={s.chartGrid} style={{ left: `${(t / 12) * 100}%` }} />
                ))}
                <div
                  className={s.chartBar}
                  style={{ width: `${(r.score / 12) * 100}%`, background: r.colour }}
                />
              </div>

              <div>
                <span className={`${s.chartValue} mono`}>{r.score}</span>
                <span className={`${s.chartValueSub} mono`}> /12</span>
              </div>
            </div>
          ))}

          <div className={s.chartAxis}>
            <div />
            <div className={s.chartAxisTicks}>
              {gridTicks.map((t) => (
                <span
                  key={t}
                  className={`${s.chartTick} mono`}
                  style={{ left: `${(t / 12) * 100}%` }}
                >
                  {t}
                </span>
              ))}
            </div>
            <div />
          </div>
            </div>

            <figure className={s.chartRadar}>
              <ProfileRadar axes={radarAxes} />
              <figcaption className={`${s.chartRadarCap} mono`}>Profile shape</figcaption>
            </figure>
          </div>

          <p className={s.note}>
            All four scales are drawn to the same 0–{TOTAL_SITUATIONS} range and always sum to{" "}
            {TOTAL_SITUATIONS}, because every situation makes you choose one approach over the
            other three. The grid lines mark 3, 6 and 9: a profile with no preference at all
            would sit on 3 across every scale.
          </p>
        </div>

        <table className={s.scoreTable}>
          <thead>
            <tr>
              <th style={{ width: "28%" }}>Negotiation style</th>
              <th style={{ width: "8%" }}>Code</th>
              <th style={{ width: "13%" }}>Raw score</th>
              <th style={{ width: "17%" }}>Band</th>
              <th style={{ width: "9%" }}>Rank</th>
              <th style={{ width: "25%" }}>Reading</th>
            </tr>
          </thead>
          <tbody>
            {a.styleRows.map((r) => (
              <tr key={r.code} className={r.isTop ? s.rowTop : undefined}>
                <td style={{ fontWeight: r.isTop ? 700 : 400, color: "#0f172a" }}>{r.name}</td>
                <td className="mono">{r.code}</td>
                <td className="mono" style={{ fontWeight: 700 }}>
                  {r.score} / 12
                </td>
                <td>
                  <span className={`${s.bandChip} ${BAND_CLASS[r.band.level]}`}>
                    {r.band.label}
                  </span>
                </td>
                <td>
                  <span className={`${s.rankBadge} ${r.isTop ? s.rankBadgeTop : ""} mono`}>
                    {r.rank}
                  </span>
                </td>
                <td>
                  {r.isTop && a.isTie ? (
                    <span className={s.tieFlag}>Tied primary style</span>
                  ) : r.isTop ? (
                    <span className={s.tieFlag} style={{ color: "#1d4ed8", background: "#eff6ff", borderColor: "#bfdbfe" }}>
                      Primary style
                    </span>
                  ) : r.score === 0 ? (
                    <span style={{ color: "#94a3b8" }}>Never used</span>
                  ) : r.rank === 2 ? (
                    <span style={{ color: "#64748b" }}>Supporting style</span>
                  ) : (
                    <span style={{ color: "#64748b" }}>In the background</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className={`${s.sectionLabel} mono`}>How to read this profile, and what it cannot tell you</div>
        <div className={s.notesGrid}>
          {a.scoringNotes.map((n) => (
            <div
              key={n.title}
              className={`${s.noteBlock} ${n.kind === "method" ? s.noteBlockMethod : ""}`}
            >
              <div className={s.noteTitle}>{n.title}</div>
              <p className={s.noteText}>{n.text}</p>
            </div>
          ))}
        </div>
      </Frame>

      {/* ============ MIDDLE PAGE 3: FOUR-STYLE INTERPRETATION ============ */}
      <Frame
        num={start + 2}
        totalPages={totalPages}
        year={year}
        eyebrow="Scale by scale · Every approach, not only your strongest"
        title="The Four Styles, Read at Your Own Level"
        lede="Each scale is written for the band you reached on it, so a style you barely used is described as it shows up in someone who barely uses it — not left out, and not reported as a gap. One of your own responses is quoted underneath each so you can see where the description comes from."
      >
        {a.styleRows.map((r) => {
          const first = r.evidence[0];
          return (
            <div key={r.code} className={s.styleBlock} style={{ borderLeftColor: r.colour }}>
              <div className={s.styleHead}>
                <span className={s.styleName}>
                  {r.name} ({r.code})
                </span>
                <span className={`${s.styleScore} mono`}>
                  <span className={`${s.bandChip} ${BAND_CLASS[r.band.level]}`}>
                    {r.band.label}
                  </span>
                  {r.score} / 12
                  {r.isTop ? (a.isTie ? " · tied primary" : " · primary") : ""}
                </span>
              </div>

              <p className={s.styleShort}>{r.bandNarrative}</p>

              <div className={s.styleGrid}>
                <div className={s.styleFact}>
                  <strong>Where it helps:</strong> {STYLE_HELP[r.code]}
                </div>
                <div className={s.styleFact}>
                  <strong>Where it costs:</strong> {STYLE_COST[r.code]}
                </div>
              </div>

              {r.score > 0 && first ? (
                <p className={s.evidenceLine}>
                  <em>One of your responses here — </em>
                  <span className={s.quote}>&ldquo;{first.optionText}&rdquo;</span>
                  {first.divergenceNote ? (
                    <span className={s.flagMark}> ⚑ {first.divergenceNote}</span>
                  ) : null}
                </p>
              ) : (
                <p className={s.evidenceLine}>
                  <em>
                    You never responded in this way, so there is nothing of your own to quote
                    here. That tells you the approach does not come naturally — not that it is
                    unavailable to you.
                  </em>
                </p>
              )}
            </div>
          );
        })}
      </Frame>

      {/* ============ MIDDLE PAGE 4: HOW YOU COME ACROSS ============ */}
      <Frame
        num={start + 3}
        totalPages={totalPages}
        year={year}
        eyebrow="Behavioural dimensions · How this profile reads from the other chair"
        title="How You Come Across"
        lede="A style is one thing; the behaviour that carries it is another. The four continua below place you on what your responses would actually do at a table — read off the wording of what you chose, not off the style it scores as. The rest of the page sets out what that is likely to feel like to the person opposite."
      >
        <div className={s.dimList}>
          <div className={`${s.sectionLabel} mono`}>Where your responses place you</div>
          {a.dimensions.map((d) => (
            <div key={d.name} className={s.dimRow}>
              <div className={s.dimName}>{d.name}</div>
              <div className={s.dimScale}>
                <div className={`${s.dimPoles} mono`}>
                  <span>{d.left}</span>
                  <span>{d.right}</span>
                </div>
                <div className={s.dimTrack}>
                  <span className={s.dimMid} />
                  <span
                    className={s.dimMarker}
                    style={{ left: `calc(7px + (100% - 14px) * ${d.position / 100})` }}
                  />
                </div>
              </div>
              <p className={s.dimReading}>{d.reading}</p>
            </div>
          ))}
        </div>

        <div className={s.twoCol}>
          <div className={s.colCard}>
            <div className={`${s.colTitle} mono`} style={{ color: "#1d4ed8" }}>
              How others are likely to experience you
            </div>
            <ul className={s.bullets}>
              {a.perception.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
          <div className={s.colCard}>
            <div className={`${s.colTitle} mono`} style={{ color: "#b45309" }}>
              Under pressure
            </div>
            <p className={s.plainText}>{a.underPressure}</p>
          </div>
        </div>

        <div className={s.adviceBand}>
          <div className={`${s.sectionLabel} mono`}>
            If someone were briefed before negotiating with you
          </div>
          <div className={s.adviceGrid}>
            {a.workingWithYou.map((t, i) => (
              <div key={i} className={s.adviceItem}>
                <span className={`${s.adviceNum} mono`}>{i + 1}</span>
                <p>{t}</p>
              </div>
            ))}
          </div>
        </div>
      </Frame>

      {/* ============ MIDDLE PAGE 5: THE RESPONSE RECORD ============ */}
      <Frame
        num={start + 4}
        totalPages={totalPages}
        year={year}
        eyebrow="Supporting record · The twelve responses this profile rests on"
        title="Your Responses, Situation by Situation"
        lede="Everything in this report is built from the twelve rows below, so they are set out in full rather than summarised. Read down the record and check the profile against your own judgement — where you disagree with how a response has been read, that disagreement tells you more than the label does."
      >
        <div className={s.compBlock}>
          <div className={`${s.sectionLabel} mono`} style={{ marginBottom: 6 }}>
            What your twelve responses would do at the table
          </div>
          <CompositionBar
            segments={a.postureRows.map((p) => ({
              key: p.key,
              label: p.label,
              count: p.count,
              colour: p.colour,
            }))}
          />
          <div className={s.compKey}>
            {a.postureRows.map((p) => (
              <div key={p.key} className={s.compKeyItem}>
                <span className={s.compSwatch} style={{ background: p.colour }} />
                <span className={s.compKeyName}>
                  {p.label} <span className="mono">{p.count}</span>
                </span>
                <span className={s.compKeyDef}>{p.definition}</span>
              </div>
            ))}
          </div>
        </div>

        <table className={s.choiceTable}>
          <thead>
            <tr>
              <th style={{ width: "7%" }}>No.</th>
              <th style={{ width: "26%" }}>Situation</th>
              <th style={{ width: "27%" }}>Your choice</th>
              <th style={{ width: "24%" }}>What this choice does</th>
              <th style={{ width: "8%" }}>Move</th>
              <th style={{ width: "8%" }}>Scored</th>
            </tr>
          </thead>
          <tbody>
            {a.choices.map((c) => {
              const colour = a.postureRows.find((p) => p.key === c.posture)!.colour;
              const styleColour = a.styleRows.find((r) => r.code === c.style)!.colour;
              return (
                <tr key={c.sid}>
                  <td className={s.sitCell}>{c.sid}</td>
                  <td>{c.gist}</td>
                  <td>
                    <span className={`${s.letterPill} mono`}>{c.letter}</span>
                    {c.optionText}
                  </td>
                  <td>
                    {c.does}
                    {c.divergenceNote ? <span className={s.flagMark}> ⚑</span> : null}
                  </td>
                  <td>
                    <span className={s.postureTag} style={{ background: colour }}>
                      {c.postureLabel}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`${s.styleTag} mono`}
                      style={{ color: styleColour, borderColor: styleColour }}
                    >
                      {c.style}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <p className={s.note}>
          {a.divergentChoices.length > 0 ? (
            <>
              ⚑ marks {a.divergentChoices.length}{" "}
              {a.divergentChoices.length === 1 ? "choice whose" : "choices whose"} scored style
              contradicts the option&rsquo;s own wording (
              {a.divergentChoices.map((c) => `Situation ${c.sid}`).join(", ")}). The points still
              count exactly as the original answer key scores them; the wording is the better guide
              to what you did.
            </>
          ) : (
            <>
              None of your twelve choices fell on an option whose scored style contradicts its own
              wording, so the style shown and the plain reading of what you chose agree throughout.
            </>
          )}
        </p>
      </Frame>

      {/* ============ MIDDLE PAGE 6: PATTERNS ============ */}
      <Frame
        num={start + 5}
        totalPages={totalPages}
        year={year}
        eyebrow="Patterns · What repeated, and what it may mean"
        title="Patterns in How You Negotiate"
        lede="A pattern is something that held across several situations rather than happening once, which is what separates a tendency from a one-off. Each one leads with what it suggests about you, then shows the evidence it rests on and a second reading the same evidence would support just as well. Nothing here assumes a motive you did not give."
      >
        {fullPatterns.map((p) => (
          <div key={p.title} className={s.patternBlock}>
            <div className={s.patternTitle}>{p.title}</div>
            <p className={s.patternRead}>{p.reading}</p>
            <div className={s.patternPair}>
              <div className={s.patternSide}>
                <span className={`${s.patternSideLabel} mono`}>What this rests on</span>
                {p.observation}
              </div>
              <div className={s.patternSide}>
                <span className={`${s.patternSideLabel} mono`}>Read another way</span>
                {p.alternative}
              </div>
            </div>
            {p.evidence.length > 0 ? (
              <div className={`${s.patternCite} mono`}>
                Drawn from {p.evidence.length === 1 ? "situation" : "situations"}{" "}
                {[...p.evidence].sort((x, y) => x - y).join(", ")}
              </div>
            ) : null}
          </div>
        ))}

        {alsoPatterns.length > 0 && (
          <div className={s.cardTint}>
            <div className={`${s.sectionLabel} mono`}>Also visible in your profile</div>
            <div className={s.alsoList}>
              {alsoPatterns.map((p) => (
                <div key={p.title} className={s.alsoItem}>
                  <strong>{p.title}.</strong> {p.observation}
                </div>
              ))}
            </div>
          </div>
        )}
      </Frame>

      {/* ============ MIDDLE PAGE 7: PREPARATION AND COMMUNICATION ============ */}
      <Frame
        num={start + 6}
        totalPages={totalPages}
        year={year}
        eyebrow="Putting it to work · Preparation and language"
        title="Preparing and Saying It"
        lede={`These scenarios and phrasings are selected for one priority — ${a.priority.title.toLowerCase()} — because that is what your answers point to. Each is a situation you are likely to meet, not an exercise.`}
      >
        <div className={`${s.sectionLabel} mono`}>Three situations to prepare for</div>
        <div className={s.scenarioList}>
          {a.scenarios.map((sc) => (
            <div key={sc.setting} className={s.scenario}>
              <div className={s.scenarioSetting}>{sc.setting}</div>
              <div className={s.scenarioRow}>
                <div className={`${s.scenarioKey} mono`}>Prepare</div>
                <div className={s.scenarioVal}>{sc.prepare}</div>
              </div>
              <div className={s.scenarioRow}>
                <div className={`${s.scenarioKey} mono`}>Say</div>
                <div className={`${s.scenarioVal} ${s.scenarioSay}`}>{sc.say}</div>
              </div>
            </div>
          ))}
        </div>

        <div className={`${s.sectionLabel} mono`}>Communication techniques worth drilling</div>
        <div className={s.techGrid}>
          {a.techniques.map((t) => (
            <div key={t.name} className={s.tech}>
              <div className={s.techName}>{t.name}</div>
              <div className={s.techText}>{t.text}</div>
            </div>
          ))}
        </div>

        <div className={s.reflectBox}>
          <div className={`${s.colTitle} mono`} style={{ color: "#1d4ed8" }}>
            Reflection exercise — answer these in writing, not in your head
          </div>
          <ol className={s.reflectList}>
            {a.reflection.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ol>
        </div>
      </Frame>

      {/* ============ MIDDLE PAGE 7: 30-DAY ROADMAP ============ */}
      <Frame
        num={start + 7}
        totalPages={totalPages}
        year={year}
        eyebrow="Putting it to work · Your next four weeks"
        title="Your 30-Day Roadmap"
        lede="Four weeks, each with specific actions and one observable indicator — something you can point at to tell whether the week worked, rather than a feeling that it went better."
      >
        <div className={s.priorityBand} style={{ marginBottom: 11 }}>
          <div className={`${s.priorityLabel} mono`}>The priority this month is built around</div>
          <div className={`${s.priorityRecap} serif`}>{a.priority.title}</div>
          <p className={s.priorityWhy} style={{ margin: 0 }}>
            {a.priority.firstStep}
          </p>
        </div>

        <div className={s.timeline}>
          {a.weeks.map((w, i) => (
            <div
              key={w.week}
              style={{ display: "flex", alignItems: "center", flex: i === 0 ? "0 0 auto" : 1 }}
            >
              {i > 0 && <div className={s.timelineBar} style={{ width: PAGE_W / 8 }} />}
              <div className={s.timelineNode} />
            </div>
          ))}
          <div className={s.timelineBar} />
        </div>

        <div className={s.roadmap}>
          {a.weeks.map((w) => (
            <div key={w.week} className={s.week}>
              <div className={s.weekHead}>
                <div className={`${s.weekNum} mono`}>{w.week}</div>
                <div className={s.weekFocus}>{w.focus}</div>
              </div>
              <div className={s.weekBody}>
                <ul className={s.weekActions}>
                  {w.actions.map((act, i) => (
                    <li key={i}>{act}</li>
                  ))}
                </ul>
              </div>
              <div className={s.weekIndicator}>
                <div className={`${s.weekIndicatorLabel} mono`}>Progress indicator</div>
                <div className={s.weekIndicatorText}>{w.indicator}</div>
              </div>
            </div>
          ))}
        </div>

        <div className={s.tipsRow}>
          <div className={s.card}>
            <div className={`${s.sectionLabel} mono`}>
              Working with your {a.isTie ? "tied" : "leading"} style
              {a.isTie
                ? ` (${a.topStyles.join(" and ")})`
                : ` (${a.primary})`}
            </div>
            <ul className={s.tipList}>
              {a.primaryTips.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
          <div className={s.card}>
            <div className={`${s.sectionLabel} mono`}>
              Widening the range — the move you used least
            </div>
            <ul className={s.tipList}>
              {a.rangeTips.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </Frame>
    </>
  );
}

/* Fixed reference copy for the four styles. These describe the approach, not
 * the respondent; everything respondent-specific on page 5 comes from `a`. */

/** Band level 0-4 -> the chip tint used wherever a band is printed. */
const BAND_CLASS = [
  s.bandNone,
  s.bandSlight,
  s.bandModerate,
  s.bandStrong,
  s.bandVeryStrong,
];

const STYLE_HELP: Record<string, string> = {
  B: "Keeps terms predictable and avoids over-reacting to pressure in the room.",
  C: "Repairs strained relationships quickly and keeps counterparts willing to talk.",
  A: "Protects margin and makes your limits credible when they are tested.",
  N: "Finds value in variables other than price, so deals stop being zero-sum.",
};

const STYLE_COST: Record<string, string> = {
  B: "A middle position can read as having no position, and invites a further push.",
  C: "Unpriced concessions reset the baseline and are rarely recognised as concessions.",
  A: "Winning the deal can cost the next one if the other side felt the pressure.",
  N: "Trading without a floor becomes drift — many small, reasonable steps add up.",
};

