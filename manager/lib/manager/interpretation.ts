// Psychometric interpretation layer for the Managerial Response Exercise.
//
// This module turns the descriptive quantities the analysis engine has already
// derived into the statements a psychometric report is made of: a band and its
// meaning for each scale, profile-level indices with a confidence qualifier,
// interpretive themes, likely derailers, and a statement of how far the result
// can be trusted.
//
// It performs no scoring. It never sees, recomputes or adjusts a raw score, a
// correction factor or a final score — only the already-computed descriptors
// `lib/manager/reportModel.ts` passes in. Every output is a pure function of
// that input, so the same answers always produce the same report.

import { STYLE_CONTENT, type Quadrant } from "./styleContent";

export type Band = "Very low" | "Low" | "Moderate" | "High" | "Very high";

/** How much weight a reader should put on a given statement. */
export type Confidence = "high" | "moderate" | "tentative";

export interface StyleInterpretation {
  name: string;
  band: Band;
  /** What this band means for this profile, in one short phrase. */
  bandMeaning: string;
  /** The interpretive claim: one sentence about how this manager operates. */
  statement: string;
  /** How the people who work for them are likely to experience it. */
  experienced: string;
  /** What the style does when demand rises. */
  pressure: string;
}

export interface ProfileIndex {
  key: string;
  label: string;
  /** A word, never a figure. */
  level: string;
  /** One short line for a summary tile. */
  caption: string;
  /** The full interpretive sentence for the body of the report. */
  statement: string;
  confidence: Confidence;
}

export interface InterpretiveTheme {
  title: string;
  text: string;
}

export interface Interpretation {
  indices: ProfileIndex[];
  styleNotes: Record<string, StyleInterpretation>;
  /** Three themes that run across the whole profile. */
  themes: InterpretiveTheme[];
  /** What this profile is most likely to get wrong, and when. */
  derailers: InterpretiveTheme[];
  /** How the profile is likely to play out with the team, peers and a manager. */
  relationships: InterpretiveTheme[];
  /** What happens to this profile when demand rises. */
  underPressure: string;
  /** How far the result can be trusted, and why. */
  confidence: {
    level: Confidence;
    headline: string;
    points: string[];
  };
  /** The band key printed beneath any page that shows bands. */
  bandKey: string;
}

export interface InterpretationInput {
  isTie: boolean;
  dominantNames: string[];
  runnerUpName: string | null;
  margin: number;
  spreadSd: number;
  taskPct: number;
  relationshipPct: number;
  effectivenessPct: number;
  lean: "balanced" | "first" | "second";
  meanGap: number;
  topQuadrant: {
    key: Quadrant;
    label: string;
    axes: string;
    moreName: string;
    lessName: string;
    favoursMore: boolean;
  };
  weakQuadrantLabel: string;
  bands: { name: string; band: Band; effectiveness: "more" | "less"; quadrant: Quadrant }[];
  topMoreName: string;
  topLessName: string;
  lowestName: string;
}

/* ------------------------------------------------------------------ */
/* Band meanings                                                       */
/* ------------------------------------------------------------------ */

const BAND_MEANING: Record<Band, string> = {
  "Very high": "A defining feature of how you manage",
  High: "A prominent part of your approach",
  Moderate: "Present, and situational",
  Low: "Seldom your first choice",
  "Very low": "Rarely part of your approach",
};

const BAND_RANK: Record<Band, number> = {
  "Very low": 0,
  Low: 1,
  Moderate: 2,
  High: 3,
  "Very high": 4,
};

function isHigh(b: Band) {
  return b === "High" || b === "Very high";
}

function isLow(b: Band) {
  return b === "Low" || b === "Very low";
}

function list(names: string[]): string {
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/* ------------------------------------------------------------------ */
/* Build                                                               */
/* ------------------------------------------------------------------ */

export function buildInterpretation(input: InterpretationInput): Interpretation {
  const {
    isTie,
    dominantNames,
    runnerUpName,
    margin,
    spreadSd,
    taskPct,
    relationshipPct,
    effectivenessPct,
    lean,
    meanGap,
    topQuadrant,
    weakQuadrantLabel,
    bands,
    topMoreName,
    topLessName,
    lowestName,
  } = input;

  const leadName = dominantNames[0] ?? topLessName;
  const nextName = runnerUpName ?? topMoreName;

  /* ---------------- per-style interpretation ---------------------- */

  const styleNotes: Record<string, StyleInterpretation> = {};
  for (const b of bands) {
    const c = STYLE_CONTENT[b.name];
    const prominent = isHigh(b.band);
    const faint = isLow(b.band);

    const statement = prominent
      ? `${b.name} is one of the approaches you reach for first, so the way it handles a situation is the way the situation usually gets handled.`
      : faint
        ? `${b.name} is available to you but seldom chosen, so your team is unlikely to see this side of your management often.`
        : `${b.name} appears when the situation calls for it rather than as a default, which is usually a sign of deliberate use rather than habit.`;

    styleNotes[b.name] = {
      name: b.name,
      band: b.band,
      bandMeaning: BAND_MEANING[b.band],
      statement,
      experienced: faint ? c.absent : c.experienced,
      pressure: c.pressure,
    };
  }

  /* ---------------- profile indices ------------------------------- */

  const clarityLevel = isTie ? "Tied" : margin >= 3 ? "Clear" : "Marginal";
  const clarity: ProfileIndex = {
    key: "clarity",
    label: "Profile clarity",
    level: clarityLevel,
    caption: isTie
      ? `${dominantNames.length} styles level at the top`
      : margin >= 3
        ? `Well ahead of ${nextName}`
        : `Close behind: ${nextName}`,
    statement: isTie
      ? `${list(
          dominantNames
        )} sit level at the top of your profile. You are not managing from a single default: which appears is decided by the situation more than by preference, so read them together.`
      : margin >= 3
        ? `${leadName} stands clearly ahead of everything else in your profile. A clear lead usually means a settled, recognisable approach — the one your team learns to expect from you.`
        : `${leadName} leads, but ${nextName} is close behind. A narrow lead is not a firm result: in practice you are likely to move between the two, and both should be read as part of how you manage.`,
    confidence: isTie ? "moderate" : margin >= 3 ? "high" : "tentative",
  };

  const rangeLevel =
    spreadSd >= 3.2 ? "Focused" : spreadSd >= 2 ? "Differentiated" : spreadSd >= 1.2 ? "Even" : "Flat";
  const range: ProfileIndex = {
    key: "range",
    label: "Style range",
    level: rangeLevel,
    caption:
      rangeLevel === "Focused"
        ? "A few styles carry most of your answers"
        : rangeLevel === "Differentiated"
          ? "A recognisable default, with range around it"
          : rangeLevel === "Even"
            ? "Preferences spaced closely together"
            : "Almost no separation between styles",
    statement:
      rangeLevel === "Focused"
        ? "Your answers concentrate on a small number of styles. A narrow repertoire makes you predictable, which is an advantage whenever the situation suits your default and a constraint whenever it does not."
        : rangeLevel === "Differentiated"
          ? "You have a recognisable default and genuine range around it. This is the usual shape of a settled manager's profile: a preferred approach, plus alternatives that are actually in use."
          : rangeLevel === "Even"
            ? "Your preferences sit close together. That can mean real situational flexibility, or that no approach has yet become established — the two look the same on paper and are told apart by how deliberate the switching feels to you."
            : "Your answers are spread almost evenly across all eight styles. Very flat profiles are the hardest to interpret: they may reflect wide flexibility, or a reluctance to commit to either statement in the pairs. Treat the style-by-style readings that follow with corresponding caution.",
    confidence: rangeLevel === "Flat" ? "tentative" : rangeLevel === "Even" ? "moderate" : "high",
  };

  const effLevel =
    effectivenessPct >= 60 ? "Strong" : effectivenessPct >= 45 ? "Mixed" : "Limited";
  const effectiveness: ProfileIndex = {
    key: "effectiveness",
    label: "Effectiveness lean",
    level: effLevel,
    caption:
      effLevel === "Strong"
        ? "Mostly the wider-working expressions"
        : effLevel === "Mixed"
          ? "Both expressions in regular use"
          : "Mostly the narrower expressions",
    statement:
      effLevel === "Strong"
        ? `Most of your answers fall to the four styles the instrument classes as more effective — the ones that work across a wider range of situations. ${topMoreName} is the strongest of them in your profile.`
        : effLevel === "Mixed"
          ? `Your answers divide fairly evenly between the wider-working styles and their narrower counterparts. ${topMoreName} and ${topLessName} are the strongest on each side, and they are likely to alternate depending on how much pressure the situation carries.`
          : `Most of your answers fall to the four styles the instrument classes as less effective — approaches that work in fewer situations rather than wrong ones. ${topLessName} is the strongest of them, and its counterpart ${STYLE_CONTENT[topLessName]?.counterpart ?? topMoreName} is the same priorities applied in a way that holds up more widely.`,
    confidence: effectivenessPct >= 60 || effectivenessPct <= 40 ? "high" : "moderate",
  };

  const gap = taskPct - relationshipPct;
  const emphasisLevel = gap > 6 ? "Task-led" : gap < -6 ? "People-led" : "Even-handed";
  const emphasis: ProfileIndex = {
    key: "emphasis",
    label: "Emphasis",
    level: emphasisLevel,
    caption:
      emphasisLevel === "Task-led"
        ? "The work resolves most close calls"
        : emphasisLevel === "People-led"
          ? "The people resolve most close calls"
          : "Neither consistently wins out",
    statement:
      emphasisLevel === "Task-led"
        ? "When a situation forces a choice between the work and the people doing it, your answers resolve toward the work. Delivery is rarely at risk in your team; commitment and development are the things to watch."
        : emphasisLevel === "People-led"
          ? "When a situation forces a choice between the work and the people doing it, your answers resolve toward the people. Trust is rarely at risk in your team; standards and pace are the things to watch."
          : "When the work and the people pull in different directions, your answers do not consistently favour either. You weigh both and let the situation settle it — which is a strength when the weighing concludes, and a cost when it does not.",
    confidence: Math.abs(gap) > 10 ? "high" : Math.abs(gap) > 4 ? "moderate" : "tentative",
  };

  const indices = [clarity, range, effectiveness, emphasis];

  /* ---------------- interpretive themes --------------------------- */

  const themes: InterpretiveTheme[] = [
    {
      title: `You manage from a ${topQuadrant.label.toLowerCase()} position`,
      text: `More of your answers sat in the ${topQuadrant.label} quadrant than in any other — ${topQuadrant.axes.toLowerCase()}. That orientation is the stable part of your profile: it describes what you attend to first, before any particular style is chosen. ${weakQuadrantLabel} drew the fewest, which tells you which considerations are most likely to go unvoiced in your decisions.`,
    },
    {
      title: topQuadrant.favoursMore
        ? `Within it, you use the wider-working expression`
        : `Within it, you use the narrower expression`,
      text: topQuadrant.favoursMore
        ? `Each quadrant holds two styles with the same priorities and different reach. In ${topQuadrant.label} you lean to ${topQuadrant.moreName} rather than ${topQuadrant.lessName}, which means the orientation is already being expressed in the form that holds up across the widest range of situations. The development question is not what to change but what holds it in place when pressure rises.`
        : `Each quadrant holds two styles with the same priorities and different reach. In ${topQuadrant.label} you lean to ${topQuadrant.lessName} rather than ${topQuadrant.moreName}. These are not different values — they are the same priorities applied differently, which is why ${topQuadrant.moreName} is usually the shortest development move available to you: nothing about what you care about has to change.`,
    },
    {
      title:
        spreadSd >= 2
          ? "Your repertoire is concentrated rather than wide"
          : "Your repertoire is wide rather than concentrated",
      text:
        spreadSd >= 2
          ? `A small number of styles carry most of your answers, and ${lowestName} is the one you reach for least. Concentrated profiles make a manager easy to read and easy to predict, which builds trust quickly. The cost appears when a situation calls for something outside the set — the usual approach is applied harder rather than exchanged for a different one.`
          : `Your answers are spread across the eight styles rather than concentrated in a few, with ${lowestName} the least used. Wide profiles adapt well, and they can also leave a team unsure what their manager stands for. The question worth asking is whether the switching is a deliberate read of each situation, or whether it follows whoever pressed hardest most recently.`,
    },
  ];

  /* ---------------- derailers ------------------------------------- */

  // What is most likely to go wrong is carried by the prominent styles whose
  // reach is narrow, in descending order of prominence.
  const risky = bands
    .filter((b) => b.effectiveness === "less" && !isLow(b.band))
    .sort((a, b) => BAND_RANK[b.band] - BAND_RANK[a.band])
    .slice(0, 2);

  const derailers: InterpretiveTheme[] =
    risky.length > 0
      ? risky.map((b) => ({
          title: `Under pressure: ${b.name}`,
          text: `${STYLE_CONTENT[b.name].pressure} ${STYLE_CONTENT[b.name].risk} The move that costs you least is ${STYLE_CONTENT[b.name].counterpart} — the same priorities, applied in a way that works in more situations.`,
        }))
      : [
          {
            title: "Under pressure: holding the standard",
            text: `None of the narrower-reaching styles is prominent in your profile, so there is no obvious derailer to name. The risk for a profile shaped like yours is subtler: ${STYLE_CONTENT[topMoreName].risk}`,
          },
        ];

  /* ---------------- working relationships ------------------------- */

  const leadNote = STYLE_CONTENT[leadName];
  const relationships: InterpretiveTheme[] = [
    {
      title: "With the people who report to you",
      text: `${leadNote.experienced} The practical consequence is that ${leadNote.practiceBrief}`,
    },
    {
      title: "With peers",
      text:
        emphasisLevel === "Task-led"
          ? "Peers are likely to find you straightforward to plan with and quick to commit. Where their priority competes with yours, expect the disagreement to be about the work rather than about the relationship — which resolves faster, and leaves less room for them to tell you what the issue really is."
          : emphasisLevel === "People-led"
            ? "Peers are likely to find you easy to work alongside and willing to absorb friction. Where their priority competes with yours, your position may be hard for them to read, so the negotiation that should have happened early tends to happen late."
            : "Peers are likely to find you fair-minded and willing to hear the other case. The risk is that even-handedness reads as unwillingness to commit, so your position on a contested issue arrives later than they need it.",
    },
    {
      title: "With your own manager",
      text: isTie
        ? "With no single style leading, how you present upward will vary with the situation. That reads as flexibility, but it leaves your manager unsure what you will do by default — worth saying out loud rather than leaving them to infer."
        : `A ${clarityLevel.toLowerCase()} profile led by ${leadName} is legible from above: your manager can usually predict your call. Where that prediction would be wrong, the gap is worth closing out loud.`,
    },
  ];

  /* ---------------- under pressure -------------------------------- */

  const underPressure = isTie
    ? `Under pressure a tied profile usually resolves rather than staying balanced: one of ${list(
        dominantNames
      )} takes over. Noticing which, and whether the situation called for it, is the most useful observation you can make this month.`
    : risky.some((r) => r.name === leadName)
      ? `${leadName} leads your profile, which is why it heads the list above: under pressure your profile goes there first, and it goes there exactly when there is least time to notice. Watching for that one move is worth more than working on all eight styles at once.`
      : `${STYLE_CONTENT[leadName].pressure} That is the behaviour to watch for in yourself, because it appears exactly when there is least time to notice it.`;

  /* ---------------- confidence ------------------------------------ */

  const points: string[] = [];
  let level: Confidence = "high";

  if (lean === "balanced") {
    points.push(
      "You used the first and second statements at about the same rate, so no answering habit is lifting or lowering the whole profile."
    );
  } else {
    level = "moderate";
    points.push(
      `You took the ${
        lean === "first" ? "first" : "second"
      } statement noticeably more often than the other. Because the instrument scores first-statement choices only, that moves all eight scores in the same direction — read the order of your styles rather than how high or low they sit.`
    );
  }

  if (meanGap < 1.3) {
    points.push(
      "Each style drew similar support whether its statement appeared first or second in a pair, so the profile is unlikely to be an artefact of how the pairs were laid out."
    );
  } else if (meanGap < 2.2) {
    points.push(
      "Most styles drew similar support in either position, with some variation. Where a style's support depends on where its statement appeared, that style's reading is less firm than the rest."
    );
  } else {
    level = "tentative";
    points.push(
      "Several styles drew noticeably different support depending on whether their statement appeared first or second. Where the position of a statement moves the answer, the reading for that style is correspondingly less stable."
    );
  }

  if (spreadSd < 1.2) {
    level = "tentative";
    points.push(
      "Your profile is close to flat, which limits how much weight any single style reading can carry."
    );
  }

  points.push(
    "This is one self-report, taken on one occasion, describing preference rather than ability or results. The eight styles are compared with one another inside your own answers — not against other managers — so there are no norms or percentiles behind any figure in this report."
  );

  const confidence = {
    level,
    headline:
      level === "high"
        ? "This profile can be read as it stands."
        : level === "moderate"
          ? "This profile can be read, with one qualification."
          : "Read this profile as a starting hypothesis.",
    points,
  };

  const bandKey =
    "Preference bands — Very low to Very high — describe how consistently you chose a style's statements when the exercise offered them. They order the eight styles against each other inside your own answers, never against other managers.";

  return {
    indices,
    styleNotes,
    themes,
    derailers,
    relationships,
    underPressure,
    confidence,
    bandKey,
  };
}
