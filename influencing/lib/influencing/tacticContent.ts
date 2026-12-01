// Influencing Tactics — the fixed content the analysis engine assembles.
//
// Nothing here is a claim about any respondent. These are descriptions of what
// each tactic is and what it tends to cost, written once so that analysis.ts
// can select between them on the evidence of someone's actual ratings. Every
// sentence that refers to a person's own numbers is generated in analysis.ts
// instead, from those numbers.
//
// Wording rules observed throughout:
//   - Sanctions and Higher Authority are described plainly, without treating a
//     high rating as a statement about the respondent's character.
//   - Nothing claims a cause, a motive, a benchmark or a percentile.
//   - Interpretations are offered as readings, not conclusions.
import type { TacticKey } from "./groups";

export interface TacticProfile {
  /** What the tactic is, in the instrument's own terms. */
  definition: string;
  /** Used mid-sentence: "resistance moves you from X to Y". */
  shortMode: string;
  /** Read when this tactic leads the opening approach. */
  leadInterpretation: string;
  /** Workplace consequence of leading with it. */
  implication: string;
  /** One practical thing to try. */
  application: string;
  /** Named as a strength in the executive summary. */
  strength: string;
  /** What leaning on it gives you, used in the development plan. */
  leanOn: string;
  /** What a high rating tends to cost. */
  limitation: string;
  /** Where it is most and least suited. */
  relevance: string;
  /** Read when this tactic is the least-used one. */
  absenceInterpretation: string;
  absenceImplication: string;
}

export const TACTIC_PROFILES: Record<TacticKey, TacticProfile> = {
  Friendliness: {
    definition:
      "Preparing the ground before the request: goodwill, humility, timing, acknowledging the trouble the request causes, and making the other person feel valued.",
    shortMode: "working on the relationship first",
    leadInterpretation:
      "A reading of this is that you treat the state of the relationship as part of the request rather than separate from it — warming the ground, picking the moment, and asking in a way that is easy to say yes to.",
    implication:
      "Opening this way usually lowers the cost of asking and makes a second request easier than the first. It also lengthens the exchange, and on urgent or already-decided matters a colleague may be waiting for the ask while you are still arriving at it.",
    application:
      "On your next request, say what you want in the first two sentences and let the goodwill carry the rest of the conversation rather than the opening of it.",
    strength:
      "Requests that begin from goodwill tend to meet less friction and are easier to repeat with the same colleague.",
    leanOn:
      "you already open in a way that is easy for colleagues to respond to, which is the hardest part of a request to add later.",
    limitation:
      "Warmth does not supply a reason. Where a colleague needs a business case, it can delay the part of the conversation that settles things — and if the request is unwelcome, an unusually warm opening reads as a preamble to bad news.",
    relevance:
      "Strongest with peers and in long-running relationships where you have no authority; weakest under time pressure or once a matter is formal.",
    absenceInterpretation:
      "A reading of this is that you get to the request directly, without much groundwork beforehand.",
    absenceImplication:
      "Directness saves time and can be welcome. Where a colleague has no particular reason to help you, there is less in the relationship to draw on when you need a favour rather than a decision.",
  },
  Bargaining: {
    definition:
      "Exchange: offering something the colleague wants — help, benefits, credit, your own time, a past favour recalled — in return for compliance.",
    shortMode: "trading something in return",
    leadInterpretation:
      "A reading of this is that you treat influence as a transaction with two sides, making the other person's gain explicit rather than leaving it implied.",
    implication:
      "Explicit exchange makes agreements concrete and easy to hold people to. It also sets a precedent: colleagues learn that your requests come with something attached, and may begin to wait for the offer before engaging.",
    application:
      "On one request this month, make the case on its merits first and hold the offer back. Note whether it was needed.",
    strength:
      "Naming what the other side gets makes an agreement concrete, and concrete agreements are the ones that hold.",
    leanOn:
      "you are comfortable making the other person's interest explicit, which many people find the hardest thing to say out loud.",
    limitation:
      "Not everything can be traded, and offering an exchange where none is needed makes a reasonable request look like it requires one. Recalling past favours can land as a debt being called in.",
    relevance:
      "Strongest in cross-team work and resource negotiation; weakest where you have nothing to offer, or the request is simply part of the other person's job.",
    absenceInterpretation:
      "A reading of this is that you rarely put an exchange on the table, relying instead on the merits of the request or on the relationship.",
    absenceImplication:
      "This avoids transactional dynamics. It can also leave you without a move when a colleague has a genuine cost in saying yes and needs something to offset it.",
  },
  Reason: {
    definition:
      "Making the case: logical argument, facts and figures, a written plan, and careful explanation of why the request is being made.",
    shortMode: "arguing the case",
    leadInterpretation:
      "A reading of this is that you expect a request to carry its own justification, and put the work into the case before putting it to anyone.",
    implication:
      "A well-made case travels: it survives being repeated by someone else in a meeting you are not in. The limit is that resistance is often not about the argument, and a stronger case does not move an objection that was never evidential.",
    application:
      "Next time a well-argued request stalls, ask one question before adding evidence: ‘what would have to be true for this to work for you?’",
    strength:
      "A case built on evidence can be checked, repeated and defended by other people, which is what lets a decision outlive the conversation.",
    leanOn:
      "you can already produce the justification a request needs, which is the part that most often has to be retrofitted under pressure.",
    limitation:
      "Reason answers ‘why should this happen’, not ‘why should I be the one to do it’. Where the obstacle is capacity, politics or discomfort, more argument reads as pressure rather than clarity.",
    relevance:
      "Strongest with senior stakeholders, technical colleagues and in writing; weakest where the real objection has not been stated.",
    absenceInterpretation:
      "A reading of this is that you rely on the relationship, the exchange or your position more than on the stated case.",
    absenceImplication:
      "This can move quickly with people who already trust you. It leaves less behind: a request carried by relationship alone is harder for a colleague to justify onward to their own manager.",
  },
  Assertiveness: {
    definition:
      "Directness and insistence: stating what is wanted, setting deadlines, repeating the request, specifying how the work is to be done, and pressing when it is not.",
    shortMode: "stating the requirement directly",
    leadInterpretation:
      "A reading of this is that you make the requirement unambiguous and keep it in front of people, rather than leaving room for it to be read as optional.",
    implication:
      "Nobody is left guessing what you want or by when, which is a real service to colleagues who have to prioritise. Sustained insistence also narrows the space for a colleague to raise an obstacle you have not thought of.",
    application:
      "Keep the deadline and drop one repetition. Replace it with a question about what is actually in the way.",
    strength:
      "Clarity about what is wanted, and by when, is the thing colleagues most often say is missing — and you supply it without being asked.",
    leanOn:
      "you say the requirement plainly, which means your requests rarely fail because nobody understood them.",
    limitation:
      "Directness compels action without securing agreement. Demanding, scolding, repeated reminders and specifying the method tend to produce compliance that stops when the pressure does, and make disagreement expensive to voice.",
    relevance:
      "Strongest in delivery, incident response and with direct reports; weakest with peers you have no authority over, and in work that depends on discretionary effort.",
    absenceInterpretation:
      "A reading of this is that you leave more room for the colleague to decide how and when, rather than specifying it.",
    absenceImplication:
      "Colleagues get latitude, which many prefer. The cost is that an unstated requirement is easy to deprioritise, and a request that is never pressed can simply go unanswered.",
  },
  Sanctions: {
    definition:
      "Consequences the colleague did not agree to: withholding benefits or support, an unsatisfactory performance report, withdrawing a recommendation, or raising the prospect of termination.",
    shortMode: "attaching a consequence",
    leadInterpretation:
      "These statements describe applying a penalty, not making a case. A high rating here is a reported behaviour, not a judgement about you — but it is the one group in this instrument where the leverage comes from something the other person did not choose to be subject to.",
    implication:
      "Consequences do produce movement, and in genuine performance or safety matters a stated consequence is both legitimate and necessary. Used on ordinary requests, they transfer the problem from the task to the relationship, and the cost usually appears after the issue itself is closed.",
    application:
      "For each situation where a consequence came to mind this month, write down what you would have needed in order to make the request work without it.",
    strength:
      "Willingness to attach a consequence means genuine performance problems do not go unaddressed, which is where many managers hesitate.",
    leanOn:
      "you do not avoid the conversation where something real is at stake — the skill is in reserving it for those.",
    limitation:
      "Compliance obtained this way rarely survives the removal of the consequence, and it is remembered. Several of these statements describe actions that belong to a formal process with HR involvement, not to an individual request.",
    relevance:
      "Appropriate in documented performance or conduct matters, within the organisation's own process; rarely appropriate between peers or for routine delivery.",
    absenceInterpretation:
      "A reading of this is that you keep penalties out of your influencing, handling requests on their merits instead.",
    absenceImplication:
      "This protects working relationships. Where a genuine performance or conduct problem needs a consequence attached, it will have to come from a formal process rather than from you directly.",
  },
  HigherAuthority: {
    definition:
      "Routing through the hierarchy: appealing to management to apply pressure, filing a report, sending the colleague to management, or securing informal backing beforehand.",
    shortMode: "bringing authority in",
    leadInterpretation:
      "A reading of this is that you treat the hierarchy as a working part of getting things done — either by securing backing before you ask, or by escalating when the request does not land.",
    implication:
      "Escalation is sometimes exactly right: some decisions genuinely are not the colleague's to make. The cost depends almost entirely on whether the colleague knew it was coming. Escalation they learn about afterwards is the version that is remembered.",
    application:
      "Before the next escalation, tell the colleague you are about to escalate and why. The outcome is usually the same; the aftermath is not.",
    strength:
      "Knowing when a decision genuinely needs to sit higher — and being willing to take it there — stops issues stalling in the wrong place.",
    leanOn:
      "you are willing to move an issue to where it can actually be decided rather than letting it sit.",
    limitation:
      "This group mixes two different behaviours: securing backing in advance, and going over someone's head after a refusal. The total cannot tell them apart, so read it against the item ratings on page 12.",
    relevance:
      "Strongest where the decision genuinely sits above the colleague; weakest as a first response to a peer's refusal.",
    absenceInterpretation:
      "A reading of this is that you settle things at your own level and rarely route them upward.",
    absenceImplication:
      "Colleagues are unlikely to feel undermined. Where a decision genuinely sits above the person you are asking, keeping it at your level can leave it unresolved for longer than it needs to be.",
  },
  Coalition: {
    definition:
      "Building support: bringing other colleagues or your own management behind the request before or while making it.",
    shortMode: "bringing others alongside",
    leadInterpretation:
      "A reading of this is that you treat a request as something to be supported rather than carried alone, lining up agreement before you ask.",
    implication:
      "A request that several people are already behind is harder to set aside and easier to resource. It is also slower, and where a colleague expected a direct conversation, arriving with support can feel like arriving with a majority.",
    application:
      "Ask one of the colleagues you would normally line up what they think of the request first — before asking them to back it.",
    strength:
      "Requests that arrive with others already behind them are the ones that survive contact with a busy team.",
    leanOn:
      "you build support rather than carrying a request alone, which is what makes an ask durable past the first conversation.",
    limitation:
      "Coalition rests on only 2 of the 33 statements, so its score moves in large steps and is the least precise figure in this report. Treat differences involving it with more caution than the rest.",
    relevance:
      "Strongest in cross-functional work and where resourcing is contested; weakest in a one-to-one matter the colleague expected to settle with you directly.",
    absenceInterpretation:
      "A reading of this is that you make your requests on your own rather than lining up support first. The figure rests on only 2 statements, so read it as indicative.",
    absenceImplication:
      "Direct one-to-one requests are quicker and cleaner. On contested or cross-team work, a request with nobody else behind it is the easiest one for a busy colleague to defer.",
  },
};

// ---------------------------------------------------------------------------
// Behavioural tensions. The first rule whose thresholds both hold is used, so
// the order here is the priority order.
// ---------------------------------------------------------------------------

export interface PairTension {
  high: TacticKey;
  low: TacticKey;
  column: "I" | "II";
  highAtLeast: number;
  lowAtMost: number;
  label: string;
  /** {hi} and {lo} are substituted with the two mean ratings. */
  text: string;
}

export const PAIR_TENSIONS: PairTension[] = [
  {
    high: "Sanctions",
    low: "Reason",
    column: "II",
    highAtLeast: 3,
    lowAtMost: 3.5,
    label: "Consequences arrive before the case is exhausted",
    text:
      "Under resistance your Sanctions mean is {hi} of 5 while Reason sits at {lo}. The trade-off is that a consequence settles the immediate request and leaves the disagreement itself unresolved — so the same obstacle tends to return in the next request.",
  },
  {
    high: "Assertiveness",
    low: "Reason",
    column: "I",
    highAtLeast: 3.5,
    lowAtMost: 3,
    label: "Clarity outruns justification",
    text:
      "Assertiveness opens at {hi} of 5 against Reason at {lo}. Colleagues are left in no doubt about what you want and with less to go on as to why — which is workable where you have authority, and harder where you need them to make the case onward themselves.",
  },
  {
    high: "Assertiveness",
    low: "Friendliness",
    column: "I",
    highAtLeast: 3.5,
    lowAtMost: 2.75,
    label: "Directness without groundwork",
    text:
      "Assertiveness at {hi} of 5 sits well above Friendliness at {lo}. Requests land quickly and clearly; there is correspondingly less in the relationship to draw on the day you need a favour rather than a decision.",
  },
  {
    high: "HigherAuthority",
    low: "Friendliness",
    column: "II",
    highAtLeast: 3,
    lowAtMost: 3,
    label: "Escalation outpaces the direct conversation",
    text:
      "Under resistance Higher Authority reaches {hi} of 5 while Friendliness sits at {lo}. Escalation resolves the matter where the decision genuinely sits higher; where it does not, the colleague tends to remember the route rather than the outcome.",
  },
  {
    high: "Friendliness",
    low: "Assertiveness",
    column: "I",
    highAtLeast: 3.5,
    lowAtMost: 2.5,
    label: "Goodwill carries more than the requirement does",
    text:
      "Friendliness at {hi} of 5 runs well ahead of Assertiveness at {lo}. Requests are easy to receive; they are also easier to deprioritise, because what is actually required — and by when — is doing less of the work than the relationship is.",
  },
  {
    high: "Bargaining",
    low: "Reason",
    column: "I",
    highAtLeast: 3.25,
    lowAtMost: 3,
    label: "Exchange leads the merits",
    text:
      "Bargaining at {hi} of 5 sits above Reason at {lo}. Making the other person's gain explicit gets agreement; over time it can also teach colleagues to wait for the offer before engaging with the request itself.",
  },
  {
    high: "Reason",
    low: "Friendliness",
    column: "I",
    highAtLeast: 3.5,
    lowAtMost: 2.75,
    label: "The case is strong, the approach is thin",
    text:
      "Reason at {hi} of 5 runs ahead of Friendliness at {lo}. Your requests are well justified; where resistance is about capacity or discomfort rather than evidence, a stronger case is unlikely to be what moves it.",
  },
  {
    high: "Reason",
    low: "Assertiveness",
    column: "II",
    highAtLeast: 3.5,
    lowAtMost: 2.5,
    label: "Argument without a closing requirement",
    text:
      "Under resistance Reason reaches {hi} of 5 while Assertiveness sits at {lo}. You keep making the case and rarely convert it into a stated requirement with a date, so a well-argued request can stay open indefinitely.",
  },
  {
    high: "Coalition",
    low: "Assertiveness",
    column: "I",
    highAtLeast: 3.5,
    lowAtMost: 2.5,
    label: "Support assembled, requirement unstated",
    text:
      "Coalition at {hi} of 5 against Assertiveness at {lo}. Arriving with others behind a request gives it weight; without a clear statement of what is needed and by when, that weight can still fail to produce a decision.",
  },
];

// ---------------------------------------------------------------------------
// Development actions — a 4-week roadmap per tactic that can be the priority.
// {lead} and {leadII} are substituted with the respondent's leading tactics.
// ---------------------------------------------------------------------------

export interface DevelopmentAction {
  why: string;
  roadmap: { focus: string; action: string; indicator: string }[];
}

export const DEVELOPMENT_ACTIONS: Record<TacticKey, DevelopmentAction> = {
  Friendliness: {
    why: "Groundwork before the ask is the cheapest thing to add to an influencing repertoire and the hardest to retrofit once a request has already stalled.",
    roadmap: [
      {
        focus: "Observe",
        action: "Log your next five requests: what you said first, and what the colleague said first in reply. Make no changes this week.",
        indicator: "Five entries written down, with the opening line of each recorded verbatim.",
      },
      {
        focus: "Time the ask",
        action: "On three requests, wait for a moment when the colleague is not mid-task before raising it, instead of leading with {lead} as soon as the need appears.",
        indicator: "Three requests raised at a chosen moment; note for each whether the first reply was a question or an objection.",
      },
      {
        focus: "Name the cost",
        action: "On three requests, say out loud what the request will cost the colleague before saying what you need. One sentence, no apology.",
        indicator: "Colleague responds to the cost you named rather than raising a different one — or corrects you, which is equally useful.",
      },
      {
        focus: "Keep the clarity",
        action: "Combine the two: open with the colleague's position, then state the requirement as plainly as you normally do.",
        indicator: "A request accepted without you having to repeat it, where previously you would have followed up.",
      },
    ],
  },
  Bargaining: {
    why: "Being able to name what the other side gets turns a request into an agreement, which is what makes it hold once you are out of the room.",
    roadmap: [
      {
        focus: "Find the currency",
        action: "For three stalled requests, write down what the colleague would actually gain from saying yes. If nothing, write that too.",
        indicator: "Three written answers; at least one identifies something you had not previously considered.",
      },
      {
        focus: "Make one offer",
        action: "On one request, put a concrete exchange on the table — your time, cover, credit, sequencing — instead of leading with {lead}.",
        indicator: "The colleague responds to the offer rather than to the request, and the conversation moves to terms.",
      },
      {
        focus: "Ask before offering",
        action: "On two requests, ask what would make this work for them before proposing anything yourself.",
        indicator: "At least one colleague names a condition you can meet more cheaply than what you would have offered.",
      },
      {
        focus: "Close it properly",
        action: "Write the agreement down in one line and send it. Both sides, not just theirs.",
        indicator: "A written line exists for every agreement reached this week.",
      },
    ],
  },
  Reason: {
    why: "A case that can be checked and repeated is what lets a decision survive being carried into a meeting you are not in — and it is the alternative to leverage when a request is refused.",
    roadmap: [
      {
        focus: "Write it down",
        action: "For your next significant request, write the case in five lines before raising it: the problem, the evidence, the ask, the cost of not acting, the alternative you rejected.",
        indicator: "Five lines exist on paper before the conversation happens.",
      },
      {
        focus: "Lead with it",
        action: "Open one request with the evidence rather than with {lead}, and hold your usual approach back until the case has been put.",
        indicator: "The colleague's first reply engages with the evidence; note whether they accept, test or ignore it.",
      },
      {
        focus: "Find the real objection",
        action: "When a request is resisted, ask ‘what would have to be true for this to work for you?’ before adding any further argument or consequence.",
        indicator: "An obstacle is named that your original case did not address — a sign the resistance was never evidential.",
      },
      {
        focus: "Make it portable",
        action: "Send the five lines to one colleague and ask them to put the case in a meeting you are not in.",
        indicator: "The case is repeated accurately by someone else without you present.",
      },
    ],
  },
  Assertiveness: {
    why: "A request that never states what is required, or by when, is the easiest one for a busy colleague to defer indefinitely.",
    roadmap: [
      {
        focus: "Audit the ask",
        action: "Review your last five requests. For each, write down whether a specific deliverable and a specific date were ever stated out loud.",
        indicator: "Five entries; count how many had both.",
      },
      {
        focus: "State the requirement",
        action: "On three requests, say the deliverable and the date in one sentence, after your usual {lead} opening rather than instead of it.",
        indicator: "No follow-up needed to establish what was expected or when.",
      },
      {
        focus: "Follow up once",
        action: "Where a date passes, raise it once, directly, without softening it into a question.",
        indicator: "The matter is either resolved or an obstacle is named — not left open.",
      },
      {
        focus: "Hold the line",
        action: "Pick one request you would normally let slide and keep it on the agenda until it is closed either way.",
        indicator: "A definite yes or a definite no, rather than a request that quietly expires.",
      },
    ],
  },
  Sanctions: {
    // Never a development target in analysis.ts. Present for completeness only.
    why: "This report does not set Sanctions as a development priority; consequences belong to a formal process rather than to an individual influencing repertoire.",
    roadmap: [
      {
        focus: "Review",
        action: "Where a consequence was applied, record what was tried first and whether the organisation's formal process was followed.",
        indicator: "A written record exists for each case.",
      },
      { focus: "Route correctly", action: "Confirm with HR which of these actions are yours to take and which are not.", indicator: "You can name the boundary without checking." },
      { focus: "Substitute", action: "On the next request where a consequence comes to mind, make the case instead and note the outcome.", indicator: "One request resolved without a consequence attached." },
      { focus: "Reserve it", action: "Restrict stated consequences to documented performance or conduct matters.", indicator: "No routine delivery request carried a consequence this week." },
    ],
  },
  HigherAuthority: {
    why: "Knowing when a decision genuinely belongs higher — and being able to take it there without the colleague learning about it afterwards — keeps issues from stalling in the wrong place.",
    roadmap: [
      {
        focus: "Sort the decisions",
        action: "List your current open requests and mark which are genuinely the colleague's to decide and which are not.",
        indicator: "Every open request is marked; at least one turns out to be in the wrong place.",
      },
      {
        focus: "Back it in advance",
        action: "For one request, secure informal support from your own management before raising it, rather than escalating after a refusal.",
        indicator: "The request is raised with backing already in place and does not need to be escalated.",
      },
      {
        focus: "Announce the escalation",
        action: "Where you do escalate, tell the colleague first, in plain terms, and say why.",
        indicator: "The colleague hears it from you rather than from their manager.",
      },
      {
        focus: "Close the loop",
        action: "Report the outcome back to the colleague yourself, whichever way it went.",
        indicator: "The working relationship is intact the following week — you are still being asked things.",
      },
    ],
  },
  Coalition: {
    why: "A request with nobody else behind it is the easiest one for a busy colleague to defer, particularly where resourcing is contested. Note that this tactic rests on only 2 statements, so build it deliberately rather than by chasing the score.",
    roadmap: [
      {
        focus: "Map it",
        action: "For your most important open request, list who else is affected and who would have to agree for it to proceed.",
        indicator: "A written list of names, not roles.",
      },
      {
        focus: "Consult first",
        action: "Ask two of them what they think of the request before asking them to support it.",
        indicator: "At least one raises something that changes how you frame the ask.",
      },
      {
        focus: "Ask for backing",
        action: "Ask one colleague explicitly to support the request in the room, rather than relying on {lead} alone.",
        indicator: "Someone other than you speaks for the request in a meeting.",
      },
      {
        focus: "Keep it direct",
        action: "Raise it one-to-one with the colleague as well, so support arrives alongside the conversation rather than instead of it.",
        indicator: "No colleague learns of the request first from a third party.",
      },
    ],
  },
};

// ---------------------------------------------------------------------------
// Workplace scenarios — one per tactic, selected by the respondent's leading
// tactic in each column.
// ---------------------------------------------------------------------------

export interface ScenarioTemplate {
  title: string;
  situation: string;
  likelyMove: string;
  alternative: string;
}

export const SCENARIO_LIBRARY: Record<TacticKey, ScenarioTemplate> = {
  Friendliness: {
    title: "A peer in another team has to re-prioritise for you",
    situation:
      "You need two days of a colleague's week for work that belongs to your objectives, not theirs. You have no authority over them and their own manager has already set their priorities.",
    likelyMove:
      "On this profile you are likely to invest in the relationship first — pick the moment, acknowledge what the request costs them, and ask in a way that is easy to accept.",
    alternative:
      "Where their manager has already allocated the time, goodwill cannot release it. The move that resolves this one is usually a short written case their manager can act on, or an exchange that gives the team something back.",
  },
  Bargaining: {
    title: "A peer in another team has to re-prioritise for you",
    situation:
      "You need two days of a colleague's week for work that belongs to your objectives, not theirs. You have no authority over them and their own manager has already set their priorities.",
    likelyMove:
      "On this profile you are likely to look for the exchange — what you can offer in sequencing, cover, credit or your own time that makes the two days worth finding.",
    alternative:
      "Where the colleague has nothing they need from you, there is no trade to make. The move that resolves this one is usually the case put to whoever actually owns their priorities.",
  },
  Reason: {
    title: "A proposal of yours has stalled with a senior stakeholder",
    situation:
      "You put a well-evidenced proposal to a senior stakeholder three weeks ago. It has not been rejected, but it has not moved either, and your follow-ups have gone unanswered.",
    likelyMove:
      "On this profile you are likely to strengthen the case — more evidence, a clearer written plan, a tighter argument.",
    alternative:
      "A proposal that is not being argued with is usually not failing on evidence. The move that resolves this one is finding out what else is competing for the same decision, which generally takes a conversation rather than a document.",
  },
  Assertiveness: {
    title: "A deliverable you depend on has slipped twice",
    situation:
      "A colleague has missed two agreed dates on something your own commitment depends on. Each time the reason given was different, and each time you were told afterwards rather than before.",
    likelyMove:
      "On this profile you are likely to restate the requirement plainly, set a firm date and keep it in front of them until it is met.",
    alternative:
      "Two different reasons usually mean the stated reason is not the real constraint. The move that resolves this one is asking what would have to change for the date to hold — before setting the third one.",
  },
  Sanctions: {
    title: "A performance issue that has not responded to conversation",
    situation:
      "A colleague's work has fallen short repeatedly. You have raised it directly more than once and nothing has changed.",
    likelyMove:
      "On this profile a consequence is likely to be among the options you consider at this point. Where the shortfall is genuine and documented, that is legitimate — but most of the actions in this group belong to a formal process, not to an individual request.",
    alternative:
      "Before anything is attached, confirm with HR what is yours to do, and establish whether the colleague is unable or unwilling. The two need entirely different responses, and only one of them is a performance matter.",
  },
  HigherAuthority: {
    title: "A decision is being held at the wrong level",
    situation:
      "A colleague has declined a request that, on reflection, may not have been theirs to decide. It affects two other teams and a commitment already made outside the department.",
    likelyMove:
      "On this profile you are likely to take it upward — either by securing backing from your own management or by raising it with theirs.",
    alternative:
      "Escalation a colleague learns about afterwards is the version that is remembered. Tell them first, in plain terms, that you are taking it up and why. The outcome is usually the same; the aftermath is not.",
  },
  Coalition: {
    title: "A cross-team change needs several people to agree",
    situation:
      "A change you are proposing affects four teams. Nobody has refused, and nobody has committed either. Each conversation ends with agreement in principle and no movement.",
    likelyMove:
      "On this profile you are likely to build the support base — line up agreement from the people around the decision before pressing for it.",
    alternative:
      "Agreement in principle from four teams is not a decision. The move that resolves this one is naming a specific deliverable and a date with one named owner, and putting that in front of the group.",
  },
};
