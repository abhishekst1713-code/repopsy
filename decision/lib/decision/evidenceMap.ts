// Evidence map for the Exercise on Decision Making.
//
// For every selectable action in lib/decision/pages.ts this file records what the
// action demonstrates, what it may lead to in a workplace, and an alternative worth
// considering. Nothing here is a score, rank or norm: each entry is an observational
// reading of one managerial choice, used to assemble an evidence-based commentary.
//
// Scenario wording itself is never taken from here — only commentary about it.

export type ThemeKey =
  | "analysis"
  | "ownership"
  | "difficult"
  | "balance"
  | "performance"
  | "risk"
  | "consultation"
  | "followThrough";

export type Direction = "strength" | "gap" | "mixed";

export type ApproachTag =
  | "confront"
  | "sanction"
  | "standards"
  | "inquire"
  | "third_party"
  | "support"
  | "develop"
  | "joint_plan"
  | "evidence_review"
  | "link_performance"
  | "defer"
  | "avoid"
  | "accommodate"
  | "escalate"
  | "displace";

export interface ThemeSignal {
  theme: ThemeKey;
  direction: Direction;
  note: string;
}

export interface ChoiceEvidence {
  /** Short action label (3–8 words), participant-facing. */
  label: string;
  tags: ApproachTag[];
  /** Observational: what the choice shows. No motive attribution. */
  observation: string;
  /** Possible workplace implications — both benefits and limits. */
  implication: string;
  /** An approach worth considering instead or in addition. */
  alternative?: string;
  signals: ThemeSignal[];
}

export interface ThemeMeta {
  key: ThemeKey;
  title: string;
  /** What the exercise can and cannot show about this theme. */
  lens: string;
}

export const THEME_META: Record<ThemeKey, ThemeMeta> = {
  analysis: {
    key: "analysis",
    title: "Problem identification & analysis",
    lens: "Whether the lateness was treated as the problem itself or as a symptom of something larger, and how much was established before acting.",
  },
  ownership: {
    key: "ownership",
    title: "Decision ownership & accountability",
    lens: "Whether the situation was taken on personally and acted upon, or left to time, to others, or to the employee's own initiative.",
  },
  difficult: {
    key: "difficult",
    title: "Handling difficult employee situations",
    lens: "How directly the uncomfortable conversation was held, and whether it was framed to invite explanation or to deliver a verdict.",
  },
  balance: {
    key: "balance",
    title: "Balancing people & organisational priorities",
    lens: "How the individual's circumstances were weighed against discipline, team standards and the cost of losing a capable employee.",
  },
  performance: {
    key: "performance",
    title: "Performance & discipline management",
    lens: "Whether expectations and consequences were stated clearly, and whether performance was addressed alongside conduct.",
  },
  risk: {
    key: "risk",
    title: "Risk awareness & judgement",
    lens: "Awareness of second-order effects: precedent for the team, escalation, and the risk of losing the employee.",
  },
  consultation: {
    key: "consultation",
    title: "Communication & consultation",
    lens: "Who was spoken to, in what order, and how far information was verified with the person concerned.",
  },
  followThrough: {
    key: "followThrough",
    title: "Follow-through & action orientation",
    lens: "Whether decisions were carried to a concrete next step — a plan, a meeting, a review — or closed on an assumption.",
  },
};

export const THEME_ORDER: ThemeKey[] = [
  "analysis",
  "difficult",
  "performance",
  "balance",
  "ownership",
  "consultation",
  "risk",
  "followThrough",
];

export type ApproachFamily =
  | "directive"
  | "inquiring"
  | "indirect"
  | "developmental"
  | "passive";

export const TAG_FAMILY: Record<ApproachTag, ApproachFamily> = {
  confront: "directive",
  sanction: "directive",
  standards: "directive",
  escalate: "directive",
  inquire: "inquiring",
  evidence_review: "inquiring",
  third_party: "indirect",
  support: "developmental",
  develop: "developmental",
  joint_plan: "developmental",
  link_performance: "developmental",
  defer: "passive",
  avoid: "passive",
  accommodate: "passive",
  displace: "passive",
};

export const FAMILY_META: Record<
  ApproachFamily,
  { title: string; short: string; summary: string }
> = {
  directive: {
    title: "Standards-first",
    short: "setting expectations and consequences",
    summary:
      "naming the standard, stating the consequence, and settling the matter from a position of authority",
  },
  inquiring: {
    title: "Enquiry-led",
    short: "establishing the facts first",
    summary:
      "asking what sits behind the behaviour, and testing an explanation before responding to it",
  },
  indirect: {
    title: "Indirect enquiry",
    short: "gathering information around the person",
    summary:
      "building a picture from colleagues and third parties before engaging the employee directly",
  },
  developmental: {
    title: "Development-led",
    short: "working on the cause with the person",
    summary:
      "treating conduct as a signal about motivation and career, and converting the problem into a plan",
  },
  passive: {
    title: "Wait-and-see",
    short: "allowing time to resolve it",
    summary:
      "extending the benefit of the doubt, deferring the decision, or moving the problem elsewhere",
  },
};

/** Keyed "<page><letter>", e.g. "3a"; page 19 is keyed by destination, e.g. "19>18". */
export const CHOICE_EVIDENCE: Record<string, ChoiceEvidence> = {
  // ── Page 3 — first response ────────────────────────────────────────────
  "3a": {
    label: "Called him in for a showdown on the lateness",
    tags: ["confront", "standards"],
    observation:
      "You decided to take the lateness up with him immediately and in person, accepting a confrontation if that was what it took to settle it.",
    implication:
      "Acting at once removes any doubt that the pattern has been noticed, and it keeps the matter between the two of you. Opening with a showdown before any explanation has been heard, however, tends to move the conversation towards defence and denial rather than cause.",
    alternative:
      "The same promptness with an opening question rather than a verdict — state the pattern you have observed, then ask what sits behind it — usually keeps the exchange factual while losing none of its firmness.",
    signals: [
      { theme: "ownership", direction: "strength", note: "Took the problem on personally and at once, rather than waiting for it to resolve itself." },
      { theme: "difficult", direction: "strength", note: "Was willing to hold an uncomfortable conversation face to face." },
      { theme: "analysis", direction: "gap", note: "Chose to confront before any explanation for the Monday pattern had been established." },
    ],
  },
  "3b": {
    label: "Let the lateness pass, assuming a good reason",
    tags: ["avoid", "accommodate"],
    observation:
      "You chose not to act on the repeated Monday lateness, on the view that he probably had a sound reason for it.",
    implication:
      "Extending the benefit of the doubt to a normally reliable employee protects goodwill and avoids an argument over a small matter. A repeated pattern that colleagues can see, left unmentioned, is also liable to be read as the standard rather than the exception.",
    alternative:
      "A short, low-key conversation would have tested the assumption of a good reason at almost no cost, without turning the matter into a disciplinary event.",
    signals: [
      { theme: "ownership", direction: "gap", note: "Left a visible, repeating pattern to resolve itself." },
      { theme: "analysis", direction: "gap", note: "No attempt was made to establish why Mondays specifically were affected." },
      { theme: "risk", direction: "gap", note: "The precedent set for the rest of the team was not weighed in the decision." },
    ],
  },
  "3c": {
    label: "Asked colleagues why he is late on Mondays",
    tags: ["third_party", "inquire"],
    observation:
      "You looked for an explanation from his fellow Executives before speaking to him about it yourself.",
    implication:
      "Third-party information can fill in a picture quickly and spares an early confrontation. It also arrives unverified, and asking colleagues about one person's conduct carries a cost to confidentiality and to trust if it becomes known.",
    alternative:
      "The person closest to the facts is Prakash himself; a first conversation with him costs little, puts the enquiry on record, and leaves colleagues out of it.",
    signals: [
      { theme: "analysis", direction: "strength", note: "Sought information about the cause before deciding on action." },
      { theme: "consultation", direction: "mixed", note: "Consulted widely, but around the employee rather than with him." },
      { theme: "difficult", direction: "gap", note: "The direct conversation with the person concerned was deferred." },
    ],
  },

  // ── Page 4 — after his explanation ─────────────────────────────────────
  "4a": {
    label: "Warned that further lateness would be docked",
    tags: ["sanction", "standards"],
    observation:
      "Having heard his explanation, you set an explicit financial consequence for any repetition.",
    implication:
      "A stated consequence removes ambiguity about the standard and is defensible if the pattern continues. Applied to an instance he has just explained, it can also read as disproportionate, and it leaves the six-month fall in his performance — the larger signal in the brief — untouched.",
    alternative:
      "Holding the punctuality standard and the performance conversation in the same meeting, as two connected matters, would address the pattern as well as the symptom.",
    signals: [
      { theme: "performance", direction: "strength", note: "Stated the expectation and the consequence without ambiguity." },
      { theme: "analysis", direction: "gap", note: "Responded to the lateness alone while the performance decline went unaddressed." },
      { theme: "balance", direction: "gap", note: "Weighted discipline over the possibility of a cause worth understanding." },
    ],
  },
  "4b": {
    label: "Linked the lateness to his falling performance",
    tags: ["link_performance", "standards", "confront"],
    observation:
      "You named the lateness as one sign of a wider six-month decline and asked for improvement in both punctuality and performance.",
    implication:
      "Connecting the symptom to the pattern is the fuller reading of this situation, and it puts the real issue on the table early. Delivered as a demand for improvement, it can still leave the cause of the decline unexamined, and he may hear a judgement rather than an invitation to explain.",
    alternative:
      "The same connection framed as a question — what has changed in the last six months — keeps the expectation intact while opening the cause to discussion.",
    signals: [
      { theme: "analysis", direction: "strength", note: "Read the lateness as a symptom of the wider performance decline rather than an isolated breach." },
      { theme: "performance", direction: "strength", note: "Addressed conduct and performance together, with a clear expectation attached." },
      { theme: "difficult", direction: "strength", note: "Raised the harder subject directly rather than confining the conversation to punctuality." },
    ],
  },
  "4c": {
    label: "Asked whether a problem sits behind the pattern",
    tags: ["inquire", "support"],
    observation:
      "You treated the repeated lateness as a signal of something unresolved, and offered help if there was a problem behind it.",
    implication:
      "An invitation of this kind is the most likely route to the actual cause, and it preserves the working relationship with a capable employee. With no expectation stated alongside it, the same conversation can also be heard as the punctuality no longer mattering.",
    alternative:
      "Pairing the offer of support with a plain restatement of the punctuality expectation keeps both visible, so support does not read as tolerance.",
    signals: [
      { theme: "analysis", direction: "strength", note: "Looked past the lateness for an underlying cause." },
      { theme: "difficult", direction: "strength", note: "Opened a sensitive subject without accusation." },
      { theme: "performance", direction: "mixed", note: "The standard itself was not restated alongside the offer of help." },
    ],
  },

  // ── Page 5 — the cafeteria comment ─────────────────────────────────────
  "5a": {
    label: "Ignored the comment about weak management",
    tags: ["avoid", "accommodate"],
    observation:
      "You set aside both the colleague's comment and the lateness, expecting the problem to correct itself the following Monday.",
    implication:
      "Not reacting to corridor comment avoids giving it weight. In this case the comment was evidence that the pattern had become visible to the team and was being read as a management choice, and that evidence was left unused.",
    alternative:
      "The comment need not be answered, but it can be treated as information: it indicates the matter now has an audience, which raises the cost of leaving it alone.",
    signals: [
      { theme: "risk", direction: "gap", note: "A clear signal that the team was drawing conclusions was not acted upon." },
      { theme: "ownership", direction: "gap", note: "The decision was to wait a second time on the same issue." },
      { theme: "analysis", direction: "gap", note: "The cause of the Monday pattern remained unexamined." },
    ],
  },
  "5b": {
    label: "Asked colleagues for the real reason",
    tags: ["third_party"],
    observation:
      "You went to his fellow Executives for the explanation rather than to him.",
    implication:
      "It is a quick route to a plausible account, and it avoids an early confrontation. It also means acting on hearsay about a named employee, and if the enquiry becomes known it is likely to damage trust both with him and with those asked.",
    alternative:
      "If background is genuinely needed, a factual conversation with him first — and colleagues only on general patterns, not on his private life — keeps the enquiry defensible.",
    signals: [
      { theme: "consultation", direction: "mixed", note: "Information was sought, but from third parties rather than the person concerned." },
      { theme: "analysis", direction: "strength", note: "Chose to understand the cause before acting on it." },
      { theme: "difficult", direction: "gap", note: "The direct conversation continued to be postponed." },
    ],
  },
  "5c": {
    label: "Called him in to make clear where he stands",
    tags: ["confront", "standards", "sanction"],
    observation:
      "You decided to settle the matter on the grounds that tolerating lateness undermines discipline, accepting a showdown if necessary.",
    implication:
      "It answers the visibility problem directly and makes the standard unmistakable to him and to the team. Framed as a showdown about discipline, the conversation is unlikely to reach the performance and motivation issues that the brief also describes.",
    alternative:
      "Making the standard clear is sound; doing it as a two-part conversation — the expectation, and then what has changed for him in six months — addresses both issues in one meeting.",
    signals: [
      { theme: "ownership", direction: "strength", note: "Acted decisively once the issue became visible to others." },
      { theme: "performance", direction: "strength", note: "Was explicit about the standard and why it matters to the team." },
      { theme: "analysis", direction: "gap", note: "The conversation was framed around discipline rather than cause." },
    ],
  },

  // ── Page 6 — late again ────────────────────────────────────────────────
  "6a": {
    label: "Docked him and refused further excuses",
    tags: ["sanction", "escalate"],
    observation:
      "You applied the pay deduction and closed the matter to further explanation.",
    implication:
      "The consequence is now real rather than threatened, which ends any ambiguity about the standard. Refusing further explanation also removes your own route to the cause, and a sanction imposed without discussion is the point at which this scenario most often turns into a grievance.",
    alternative:
      "A deduction can still be applied after a hearing; taking the reason first makes the same decision defensible and keeps the conversation open.",
    signals: [
      { theme: "performance", direction: "strength", note: "Followed a stated warning with the stated consequence." },
      { theme: "difficult", direction: "gap", note: "The sanction was imposed without hearing him." },
      { theme: "risk", direction: "gap", note: "The likelihood of escalation or resignation was not weighed against the gain in discipline." },
    ],
  },
  "6b": {
    label: "Heard his reason, then warned of docking",
    tags: ["standards", "inquire", "sanction"],
    observation:
      "You asked for his reason, set it against his record of lateness, and told him future lost time would be deducted.",
    implication:
      "Hearing him first and then stating the consequence is a procedurally sound sequence, and it is defensible if the pattern continues. The conversation still stops at punctuality, so the fall in performance and motivation stays outside it.",
    alternative:
      "The same sequence with one further question — whether anything has changed in his work in the last six months — would widen the enquiry without weakening the warning.",
    signals: [
      { theme: "difficult", direction: "strength", note: "Heard the explanation before stating a consequence." },
      { theme: "performance", direction: "strength", note: "Linked the warning to the documented pattern rather than to a single instance." },
      { theme: "analysis", direction: "mixed", note: "Enquiry was limited to the lateness itself." },
    ],
  },
  "6c": {
    label: "Raised performance discreetly alongside the lateness",
    tags: ["link_performance", "inquire", "support", "develop"],
    observation:
      "You commented on the lateness but drew his attention discreetly to his performance record, said you suspected the two were connected, and offered to help him recover his motivation.",
    implication:
      "This is the reading the brief most supports: a six-month decline in a previously strong performer, with the lateness as its visible edge. Handling it discreetly protects his standing with colleagues. It does carry the risk that a discreet approach is heard as a soft one, so the expectation needs to be unmistakable.",
    signals: [
      { theme: "analysis", direction: "strength", note: "Connected conduct, performance and motivation as one problem." },
      { theme: "difficult", direction: "strength", note: "Raised both subjects while protecting his standing with colleagues." },
      { theme: "balance", direction: "strength", note: "Held the organisation's standard and the employee's situation together." },
    ],
  },
  "6d": {
    label: "Asked other Executives about the cause",
    tags: ["third_party"],
    observation:
      "With the pattern now in a second week, you went to his colleagues for an explanation.",
    implication:
      "It may produce the information quickly. By this point the pattern is visible to the team, so an enquiry conducted through colleagues is likely to become known, and it signals that you will discuss an individual's conduct with their peers.",
    alternative:
      "At a second repetition the direct conversation is overdue; colleagues can add context later if it is still needed.",
    signals: [
      { theme: "consultation", direction: "mixed", note: "Continued to gather information around the employee rather than from him." },
      { theme: "difficult", direction: "gap", note: "A second repetition passed without a direct conversation." },
      { theme: "risk", direction: "gap", note: "The confidentiality cost of a peer enquiry was not weighed." },
    ],
  },
  "6e": {
    label: "Accepted his reasons as genuine",
    tags: ["accommodate", "avoid"],
    observation:
      "You accepted his explanation at face value and took no further action on the repetition.",
    implication:
      "Trusting a capable employee's account preserves the relationship and may well be correct on the facts. Accepting the same kind of reason for a repeating pattern, with colleagues aware of it, is also how a standard quietly becomes optional.",
    alternative:
      "Accepting the reason and recording the pattern are compatible: agree the reason, then say plainly that the Monday pattern itself now needs to end.",
    signals: [
      { theme: "balance", direction: "mixed", note: "Gave weight to the employee's account; less to the team-level effect." },
      { theme: "performance", direction: "gap", note: "A repeated pattern passed without any expectation being stated." },
      { theme: "followThrough", direction: "gap", note: "No next step, review or date was attached to the decision." },
    ],
  },

  // ── Page 7 — second-hand information ───────────────────────────────────
  "7a": {
    label: "Told him to curb the socialising affecting his work",
    tags: ["confront", "standards"],
    observation:
      "You put the account you had been given to him, separated his private life from the job, and asked him to curb what was affecting his punctuality and performance.",
    implication:
      "Drawing the line at the effect on work rather than the private conduct itself is the defensible position, and it is direct. The account you are acting on is second-hand, so if it is wrong or incomplete the conversation starts from a disputed premise — which is what happens next in this exercise.",
    alternative:
      "Putting the observation rather than the explanation to him — the Monday pattern and the performance record — lets him supply the reason, and avoids staking the conversation on hearsay.",
    signals: [
      { theme: "difficult", direction: "strength", note: "Was willing to raise a personal subject directly with him." },
      { theme: "analysis", direction: "gap", note: "Acted on an unverified second-hand explanation as though it were established." },
      { theme: "consultation", direction: "mixed", note: "Spoke to him, but after a conclusion had already been formed elsewhere." },
    ],
  },
  "7b": {
    label: "Decided to let the lateness pass",
    tags: ["avoid"],
    observation:
      "Having obtained an explanation, you decided to take no action and expect the behaviour to pass.",
    implication:
      "It avoids a confrontation over something that may genuinely be temporary. Having gone to the trouble of gathering information and then not using it leaves the pattern in place and the enquiry itself exposed.",
    alternative:
      "Information gathered is worth acting on, even lightly: a brief conversation naming the pattern would have closed the loop.",
    signals: [
      { theme: "ownership", direction: "gap", note: "Information was obtained but not converted into any action." },
      { theme: "followThrough", direction: "gap", note: "The enquiry ended without a decision or a next step." },
      { theme: "risk", direction: "gap", note: "The continuing visibility of the pattern was not weighed." },
    ],
  },
  "7c": {
    label: "Opened a discussion about his work and progress",
    tags: ["develop", "inquire"],
    observation:
      "Rather than taking up the account of his private life, you opened a discussion about his work and progress to see whether there was a problem you could help with.",
    implication:
      "It moves the conversation to the ground you can legitimately manage, and it is where the brief says the real change has occurred. It also leaves the punctuality question formally unaddressed, which needs to be picked up once the larger issue is clear.",
    signals: [
      { theme: "analysis", direction: "strength", note: "Set aside hearsay and went to the performance question instead." },
      { theme: "balance", direction: "strength", note: "Kept the enquiry on work rather than on private conduct." },
      { theme: "difficult", direction: "strength", note: "Chose a conversation that invites explanation rather than denial." },
    ],
  },

  // ── Page 8 — the pattern spreads ───────────────────────────────────────
  "8a": {
    label: "Left the spreading pattern alone",
    tags: ["avoid"],
    observation:
      "With lateness and early finishing now spreading, you decided the team's past record justified leaving it alone.",
    implication:
      "A team that has risen to past emergencies has earned some latitude, and over-policing a good group carries its own cost. At the point where several people are coming and going without permission, the issue has moved from one employee to the operating norms of the department.",
    alternative:
      "The team-level issue needs a team-level response — restating the working pattern to everyone — separately from whatever is agreed with Prakash.",
    signals: [
      { theme: "risk", direction: "gap", note: "A spreading pattern was read as an individual matter rather than a norm taking hold." },
      { theme: "ownership", direction: "gap", note: "No action was taken at the point the issue widened beyond one person." },
      { theme: "performance", direction: "gap", note: "No expectation was restated to the team." },
    ],
  },
  "8b": {
    label: "Acted on Prakash with a docking warning",
    tags: ["sanction", "standards"],
    observation:
      "You reviewed his lateness with him and warned that the next instance would be deducted.",
    implication:
      "Acting rather than waiting is the right instinct here, and the warning is specific. The behaviour has already spread to others, so addressing the original individual alone is unlikely to restore the norm, and may look selective to the rest of the team.",
    alternative:
      "Pair the individual warning with a plain statement of working hours to the whole team, so the correction does not appear to single him out.",
    signals: [
      { theme: "ownership", direction: "strength", note: "Took action once the pattern had consequences beyond one person." },
      { theme: "performance", direction: "strength", note: "Set a specific, stated consequence." },
      { theme: "risk", direction: "mixed", note: "The wider drift in the team was left unaddressed." },
    ],
  },

  // ── Page 10 — he raises the forgotten promotion ────────────────────────
  "10a": {
    label: "Made promotion conditional on punctuality first",
    tags: ["standards", "link_performance"],
    observation:
      "You told him the promotion would not come unless his punctuality and his work as a Senior Executive improved first.",
    implication:
      "The condition is clear and consistent: advancement follows demonstrated performance. Offered to someone who has just said he is losing interest because a promotion discussion went nowhere, a condition without a route attached tends to confirm his reading that nothing is moving.",
    alternative:
      "Keep the condition and add the route: what specifically would need to be demonstrated, over what period, and when you will next review it together.",
    signals: [
      { theme: "performance", direction: "strength", note: "Tied advancement explicitly to demonstrated performance." },
      { theme: "analysis", direction: "mixed", note: "Heard the motivation issue but responded only with a condition." },
      { theme: "followThrough", direction: "gap", note: "No review point or route to the promotion was defined." },
    ],
  },
  "10b": {
    label: "Agreed to explore a transfer, expecting improvement",
    tags: ["accommodate", "standards", "displace"],
    observation:
      "You agreed to look into transfer possibilities while making clear you expected immediate improvement.",
    implication:
      "It responds to what he has asked for and keeps the expectation attached. A transfer also moves a performance and motivation question to another manager rather than resolving it, and the exercise shows the pattern following him.",
    alternative:
      "Establish what would make his current role worth staying in before opening a move; a transfer taken for relief rarely holds.",
    signals: [
      { theme: "balance", direction: "mixed", note: "Met the individual's request; gave less weight to whether it solved the problem." },
      { theme: "analysis", direction: "gap", note: "The cause of the six-month decline was not examined before a move was offered." },
      { theme: "followThrough", direction: "mixed", note: "An expectation was stated but no review was attached to it." },
    ],
  },
  "10c": {
    label: "Asked him to demonstrate readiness, and planned an assignment",
    tags: ["develop", "joint_plan", "standards"],
    observation:
      "You asked how he could demonstrate his ability to work as a Manager, set a meeting for the following week to plan an assignment, and restated that his standards and punctuality still had to hold.",
    implication:
      "This converts a grievance about a forgotten conversation into something testable, with a date attached and the standard intact. It commits your own time, and it will not survive if the planning meeting does not happen — the follow-through is the whole of its value.",
    signals: [
      { theme: "analysis", direction: "strength", note: "Treated the motivation issue he raised as the substantive problem." },
      { theme: "followThrough", direction: "strength", note: "Attached a specific next step and date to the decision." },
      { theme: "balance", direction: "strength", note: "Held his development interest and the organisation's standards together." },
    ],
  },
  "10d": {
    label: "Dismissed the promotion issue and threatened docking",
    tags: ["sanction", "confront", "avoid"],
    observation:
      "You held to the view that late nights were the cause, told him his comments about the Manager's job were not relevant, and warned that a repetition would be deducted.",
    implication:
      "It is unambiguous about the standard. It also sets aside the one piece of information he has volunteered about his own motivation, on the strength of a second-hand explanation he disputes, which leaves the decline unexplained and his grievance intact.",
    alternative:
      "The promotion point can be tested cheaply: ask what was said six months ago and what he understood by it, then decide what it is reasonable to offer.",
    signals: [
      { theme: "analysis", direction: "gap", note: "Held to an unverified explanation and set aside the employee's own account." },
      { theme: "difficult", direction: "mixed", note: "Direct, but the conversation closed rather than opened the subject." },
      { theme: "risk", direction: "gap", note: "The retention risk in dismissing a career grievance was not weighed." },
    ],
  },

  // ── Page 11 — grapevine ────────────────────────────────────────────────
  "11a": {
    label: "Put the rumour to him directly and asked his intentions",
    tags: ["inquire", "confront"],
    observation:
      "You called him in, told him what you had heard, and asked him what he intended to do.",
    implication:
      "Going to the source is the fastest way to establish whether there is anything in it, and it treats him as an adult. Acting on a rumour also risks signalling that you listen to the grapevine, and the question alone does nothing about the reasons he might be looking.",
    alternative:
      "Use the opening to cover both: test the rumour, and then establish what would make staying worthwhile.",
    signals: [
      { theme: "consultation", direction: "strength", note: "Checked second-hand information with the person concerned." },
      { theme: "difficult", direction: "strength", note: "Raised an awkward subject openly rather than working around it." },
      { theme: "followThrough", direction: "mixed", note: "The conversation tested the rumour without settling the underlying question." },
    ],
  },
  "11b": {
    label: "Reviewed his work, then offered a development assignment",
    tags: ["evidence_review", "develop"],
    observation:
      "You reviewed his performance over the last six months, found it acceptable, and decided to discuss an assignment that would develop his potential as a Manager.",
    implication:
      "Checking the record before acting is the disciplined step, and acting on the retention risk rather than the rumour addresses the cause. If the review of his work differs from his own account, that difference is worth putting to him rather than resolving privately.",
    signals: [
      { theme: "analysis", direction: "strength", note: "Established the facts of his performance before deciding." },
      { theme: "followThrough", direction: "strength", note: "Moved from assessment to a concrete development step." },
      { theme: "balance", direction: "strength", note: "Treated retaining a capable employee as an organisational interest, not a concession." },
    ],
  },
  "11c": {
    label: "Ignored the rumour",
    tags: ["avoid"],
    observation:
      "You decided rumours of this kind are too frequent to act on, and let it pass.",
    implication:
      "Not chasing every piece of corridor talk is a reasonable working rule, and acting on all of it would be unmanageable. This particular rumour concerns a capable employee who has already shown a drop in motivation, so the cost of being wrong is higher than usual.",
    alternative:
      "A rule of thumb can be kept and still admit exceptions: rumours about people already showing disengagement are worth one conversation.",
    signals: [
      { theme: "risk", direction: "gap", note: "A specific retention signal about an identified employee was set aside." },
      { theme: "ownership", direction: "gap", note: "No action was taken on information that was within your control to test." },
      { theme: "analysis", direction: "gap", note: "The rumour was dismissed without being checked against what was already known." },
    ],
  },

  // ── Page 12 — he denies the rumour ─────────────────────────────────────
  "12a": {
    label: "Closed the matter with a punctuality warning",
    tags: ["sanction", "standards"],
    observation:
      "You accepted the denial, took the matter no further, and ended the interview by insisting on punctuality or a pay deduction.",
    implication:
      "It keeps the standard in front of him and does not reward a rumour with a negotiation. He has just told you he would look for a job seriously if he were looking; ending on a warning uses an open conversation to repeat a sanction rather than to settle anything.",
    alternative:
      "The interview was already open — a single question about where he sees his next step would have cost nothing and told you a great deal.",
    signals: [
      { theme: "performance", direction: "strength", note: "Kept the punctuality expectation explicit and consistent." },
      { theme: "analysis", direction: "gap", note: "An open conversation closed without examining the motivation question." },
      { theme: "followThrough", direction: "gap", note: "No review, plan or date followed from the meeting." },
    ],
  },
  "12b": {
    label: "Reviewed prospects and planned a development assignment",
    tags: ["evidence_review", "develop", "joint_plan"],
    observation:
      "You reviewed his performance and prospects with him, worked towards an assignment that would develop his potential as a Manager, and set a meeting for the following week.",
    implication:
      "It uses the opening the denial created, converts a retention risk into a plan, and puts a date on it. The commitment is now yours as much as his: if the meeting slips, the conversation will have made things worse rather than better.",
    signals: [
      { theme: "analysis", direction: "strength", note: "Took the conversation to the underlying career question." },
      { theme: "followThrough", direction: "strength", note: "Set a specific next step with a date." },
      { theme: "difficult", direction: "strength", note: "Turned a potentially adversarial interview into a working discussion." },
    ],
  },

  // ── Page 14 — review of work and motivation ────────────────────────────
  "14a": {
    label: "Told him his record had to improve first",
    tags: ["standards", "confront"],
    observation:
      "You told him his behaviour over the last six months had marked his record, and that performance and punctuality would have to improve before promotion could be considered.",
    implication:
      "It is a clear and consistent statement of the bar. He has just told you he feels he is making no progress on routine assignments; a response framed as a blot on his record addresses the conduct and confirms the lack of a route, which is the ground on which this scenario tends to end in resignation.",
    alternative:
      "State the bar and then name one assignment that would let him clear it — the condition becomes a route rather than a verdict.",
    signals: [
      { theme: "performance", direction: "strength", note: "Was explicit about the standard required before advancement." },
      { theme: "analysis", direction: "gap", note: "The admitted drop in motivation was treated as misconduct rather than as information." },
      { theme: "risk", direction: "gap", note: "The resignation risk in a route-less condition was not weighed." },
    ],
  },
  "14b": {
    label: "Offered fairness to all and a review in 6–9 months",
    tags: ["defer", "standards"],
    observation:
      "You pointed to the number of people seeking promotion, said you would judge on performance, and offered to revisit the question in six to nine months if he improved.",
    implication:
      "Even-handedness across a team is a legitimate principle and is defensible if challenged. A six-to-nine-month horizon offered to someone already disengaged after six months of routine work is a long time, and the exercise shows him looking elsewhere in the interval.",
    alternative:
      "Keep the fairness principle and shorten the loop: a defined assignment now and a review in six weeks tests his intent at far lower risk.",
    signals: [
      { theme: "balance", direction: "strength", note: "Applied a consistent principle across the team rather than responding to pressure." },
      { theme: "followThrough", direction: "mixed", note: "A review was promised, but at a horizon longer than the problem." },
      { theme: "risk", direction: "gap", note: "The interval itself carried a retention risk that was not addressed." },
    ],
  },
  "14c": {
    label: "Agreed to build a development assignment with him",
    tags: ["develop", "joint_plan"],
    observation:
      "You agreed to help him with an assignment to develop his potential as a Manager and set a meeting the following week to work on it.",
    implication:
      "It answers the specific thing he has raised — routine work and no visible progress — with something concrete and dated. It also commits you to a planning meeting and to following the assignment through; the value of this decision is entirely in whether that happens.",
    signals: [
      { theme: "analysis", direction: "strength", note: "Responded to the cause he identified rather than to the symptom." },
      { theme: "followThrough", direction: "strength", note: "Converted the discussion into a dated, specific commitment." },
      { theme: "difficult", direction: "strength", note: "Kept a disputed conversation productive." },
    ],
  },

  // ── Page 16 — improvement, then rumour again ───────────────────────────
  "16a": {
    label: "Put the second rumour to him directly",
    tags: ["inquire", "confront"],
    observation:
      "On hearing the rumour a second time, you called him in, told him what you had heard, and asked what he intended to do.",
    implication:
      "Checking directly is better than acting on talk, and a second occurrence of the same rumour is worth testing. Because the short-lived improvement has already told you the earlier intervention did not hold, a conversation that only tests the rumour again risks repeating the loop.",
    alternative:
      "Treat the relapse as the finding: ask what changed after the improvement, and what would have to be true for him to stay.",
    signals: [
      { theme: "consultation", direction: "strength", note: "Verified second-hand information with the person concerned." },
      { theme: "analysis", direction: "mixed", note: "The brief improvement and relapse were not themselves examined." },
      { theme: "difficult", direction: "strength", note: "Raised the subject openly for a second time." },
    ],
  },
  "16b": {
    label: "Reviewed his work and offered a development assignment",
    tags: ["evidence_review", "develop"],
    observation:
      "You reviewed his work over six months, judged it acceptable, and decided to help him with an assignment to develop his potential as a Manager.",
    implication:
      "It acts on the cause rather than the rumour, and it is grounded in a review of what he has actually produced. Following a relapse, the plan needs a shorter review cycle than the first attempt if it is to hold.",
    signals: [
      { theme: "analysis", direction: "strength", note: "Checked the performance record before deciding." },
      { theme: "followThrough", direction: "strength", note: "Moved to a concrete development step rather than a further warning." },
      { theme: "balance", direction: "strength", note: "Treated retention of a capable employee as an organisational interest." },
    ],
  },
  "16c": {
    label: "Overlooked the rumour",
    tags: ["avoid"],
    observation:
      "You decided rumours are too frequent to act on each time and let this one pass.",
    implication:
      "It is a defensible general rule. Applied to a second rumour about an employee whose improvement has already lapsed, it means the clearest available warning signal is the one being set aside.",
    alternative:
      "A second rumour after a relapse is a different kind of information from the first; it warrants one conversation even under a general rule of ignoring talk.",
    signals: [
      { theme: "risk", direction: "gap", note: "A repeated retention signal was set aside." },
      { theme: "analysis", direction: "gap", note: "The relapse after improvement was not examined." },
      { theme: "ownership", direction: "gap", note: "No action followed information that was within your control to test." },
    ],
  },

  // ── Page 17 — he protests the pay cut ──────────────────────────────────
  "17a": {
    label: "Let the pay cut stand",
    tags: ["sanction", "escalate", "standards"],
    observation:
      "You let the deduction stand to demonstrate that the lateness was serious and that he must act responsibly.",
    implication:
      "Reversing a sanction under protest can make future standards unenforceable, so holding it has a logic. He has just produced evidence you did not have — unpaid work at home and uncompensated overtime — and holding the sanction without addressing that evidence is the decision that produces the angry resignation and open letter in this exercise.",
    alternative:
      "The sanction and the new evidence can both be handled: acknowledge the overtime, say how it will be recognised, and separate that from the attendance standard going forward.",
    signals: [
      { theme: "performance", direction: "mixed", note: "Consistency was maintained, but on a sanction the new evidence had called into question." },
      { theme: "analysis", direction: "gap", note: "Evidence that contradicted the basis of the decision was not taken into account." },
      { theme: "risk", direction: "gap", note: "The escalation and reputational risk of holding the line here was not weighed." },
    ],
  },
  "17b": {
    label: "Restored the pay with a final warning",
    tags: ["standards", "accommodate"],
    observation:
      "You restored the deducted pay and told him the next instance would be deducted without recourse.",
    implication:
      "It responds to the evidence he produced while keeping the standard in place, which is a reasonable settlement of a dispute. It leaves the question of what happens next unresolved in practice — which is exactly what the exercise asks you next — and the underlying performance question is still untouched.",
    alternative:
      "Attach something testable to the restoration: what punctuality looks like from here, and when you will both review it.",
    signals: [
      { theme: "difficult", direction: "strength", note: "Settled a confrontation without either capitulating or escalating." },
      { theme: "balance", direction: "strength", note: "Weighed his evidence about unpaid work against the attendance standard." },
      { theme: "followThrough", direction: "mixed", note: "A boundary was set but nothing was put in place to review it." },
    ],
  },
  "17c": {
    label: "Restored the pay and explained the wider effect",
    tags: ["accommodate", "standards", "support"],
    observation:
      "You restored the deduction and worked to bring him round to your reasoning — that lateness tolerated in one person becomes a habit in others.",
    implication:
      "Explaining the reasoning rather than asserting the rule is the more durable route to compliance, and it treats him as someone who can be persuaded. Persuasion directed at calming him can also leave his substantive point about unpaid overtime unanswered.",
    alternative:
      "Give the reasoning, then invite his: he has a case about uncompensated work, and answering it is what makes your own argument land.",
    signals: [
      { theme: "difficult", direction: "strength", note: "De-escalated while holding the substantive position." },
      { theme: "consultation", direction: "strength", note: "Explained the reasoning behind the standard rather than asserting it." },
      { theme: "balance", direction: "mixed", note: "His evidence about unpaid work was acknowledged in action but not answered." },
    ],
  },
  "17d": {
    label: "Restored the pay and reopened the enquiry",
    tags: ["evidence_review", "inquire", "third_party"],
    observation:
      "You restored the pay on the basis that he had made a good point, arranged to discuss his performance the next day, and considered asking one of his friends for insight into his problems.",
    implication:
      "Changing a decision when new evidence appears is a genuine strength, and moving straight to the performance conversation is the right next move. Returning to a colleague for insight at this stage repeats the earlier indirect route, after he has already disputed what that route produced.",
    alternative:
      "Keep the reversal and the performance meeting; drop the enquiry through friends and put the question to him in that meeting instead.",
    signals: [
      { theme: "analysis", direction: "strength", note: "Revised a decision in the light of evidence that contradicted it." },
      { theme: "followThrough", direction: "strength", note: "Set the performance discussion for the next day rather than leaving it open." },
      { theme: "consultation", direction: "mixed", note: "Returned to third parties for an explanation he had already disputed." },
    ],
  },

  // ── Page 21 — the transfer request ─────────────────────────────────────
  "21a": {
    label: "Blocked the transfer and warned Marketing",
    tags: ["standards", "escalate"],
    observation:
      "You ruled the transfer out on performance and punctuality grounds and said you would advise the Marketing Manager accordingly.",
    implication:
      "Not passing an unresolved performance problem to a colleague is a legitimate organisational duty. Blocking the move and briefing against him closes his last internal route at the same time, and the exercise follows this with his resignation to a competitor.",
    alternative:
      "Declining the move now and setting out what would make it supportable in three months keeps the standard and leaves a route open.",
    signals: [
      { theme: "performance", direction: "strength", note: "Declined to move an unresolved performance issue to another department." },
      { theme: "risk", direction: "gap", note: "Closing the internal route raised the chance of losing him entirely." },
      { theme: "difficult", direction: "mixed", note: "Direct with him, but the matter was also carried to a third party." },
    ],
  },
  "21b": {
    label: "Allowed the transfer while noting punctuality",
    tags: ["accommodate", "displace"],
    observation:
      "You told him punctuality had to improve before promotion but said you would not block a transfer, on the view that a new job would probably hold his attention.",
    implication:
      "It gives a disengaged employee a fresh start without a fight, and new work does sometimes resolve a motivation problem. It also hands an unresolved pattern to another manager on the expectation that interest alone will fix it; the exercise shows the Monday lateness following him into Marketing.",
    alternative:
      "If the move is to go ahead, agree what is unresolved and tell the receiving manager honestly — a supported transfer rather than a displaced problem.",
    signals: [
      { theme: "balance", direction: "mixed", note: "Accommodated the individual; the receiving department's interest was given less weight." },
      { theme: "analysis", direction: "gap", note: "The cause of the pattern was not established before the move." },
      { theme: "followThrough", direction: "gap", note: "Nothing was put in place to see whether the move actually resolved anything." },
    ],
  },
  "21c": {
    label: "Offered a development assignment, transfer to be revisited",
    tags: ["develop", "joint_plan", "standards"],
    observation:
      "You agreed to work out a development assignment with him, set a date for the following week, and said the transfer request would be revisited once his performance improved.",
    implication:
      "It gives him a route, keeps the standard, and defers the move to a point where it could be made properly rather than as an escape. It depends entirely on the planning meeting happening and the assignment being real.",
    signals: [
      { theme: "analysis", direction: "strength", note: "Treated the transfer request as a symptom of the underlying motivation issue." },
      { theme: "followThrough", direction: "strength", note: "Set a dated, specific next step." },
      { theme: "balance", direction: "strength", note: "Held his ambition and the organisation's standard in the same decision." },
    ],
  },

  // ── Page 23 — he promises to be punctual ───────────────────────────────
  "23a": {
    label: "Accepted the promise and planned no further action",
    tags: ["accommodate", "avoid"],
    observation:
      "You took his commitment to punctuality as settling the matter and planned nothing further.",
    implication:
      "Accepting an undertaking from a capable employee treats him as responsible for his own conduct, which is often the right instinct. Closing on a promise also leaves the six-month performance decline unaddressed, and provides no point at which you would notice if the pattern returned.",
    alternative:
      "Accept the promise and attach a light check: a short review in a month costs little and makes the undertaking real.",
    signals: [
      { theme: "followThrough", direction: "gap", note: "The decision closed on an assurance with no review point attached." },
      { theme: "analysis", direction: "gap", note: "The performance decline behind the lateness was left unexamined." },
      { theme: "difficult", direction: "mixed", note: "The conversation was held, but ended at the easier of the two subjects." },
    ],
  },
  "23b": {
    label: "Named the lateness as a sign of falling interest",
    tags: ["link_performance", "inquire", "develop"],
    observation:
      "You told him the lateness mattered to you because it suggested falling interest in the job, and set a meeting the next day to review his work over six months.",
    implication:
      "It says plainly why the lateness matters, connects it to the performance record, and puts a dated review behind it. It raises the stakes of the conversation, so the review meeting needs to be a genuine two-way examination rather than a verdict already reached.",
    signals: [
      { theme: "analysis", direction: "strength", note: "Treated the lateness as a signal about motivation rather than as the whole problem." },
      { theme: "followThrough", direction: "strength", note: "Attached a dated review to the conversation." },
      { theme: "difficult", direction: "strength", note: "Said directly why the behaviour concerned you." },
    ],
  },
  "23c": {
    label: "Went to colleagues for the cause",
    tags: ["third_party"],
    observation:
      "After he had explained himself and given an undertaking, you decided to ask colleagues what lay behind the lateness.",
    implication:
      "It may surface something he would not say himself. Coming after his own explanation and commitment, it also means checking his account behind his back, which is difficult to justify if it comes to light.",
    alternative:
      "If his explanation is not convincing, the honest route is to say so to him and ask again — not to verify it through his colleagues.",
    signals: [
      { theme: "consultation", direction: "gap", note: "His own account was checked through colleagues rather than with him." },
      { theme: "analysis", direction: "mixed", note: "Continued to look for a cause, but through an indirect route." },
      { theme: "difficult", direction: "gap", note: "A doubt about his explanation was not put to him directly." },
    ],
  },

  // ── Page 19 — reflection routing (resolved by destination, not letter) ──
  "19>18": {
    label: "Would apply the deduction again without recourse",
    tags: ["sanction", "escalate"],
    observation:
      "Asked what you would do at the next repetition, you said you would deduct again without recourse.",
    implication:
      "It is a consistent position and he will know exactly where he stands. Repeating a sanction that has already produced a dispute, without anything else changing, is the path this exercise takes to an angry resignation.",
    alternative:
      "Consistency can be kept while changing one variable: the same standard, but with the performance and motivation conversation finally held alongside it.",
    signals: [
      { theme: "performance", direction: "strength", note: "Held a consistent and clearly stated position." },
      { theme: "analysis", direction: "gap", note: "The underlying cause remained unexamined at the point of repeating the sanction." },
      { theme: "risk", direction: "gap", note: "The outcome of the previous sanction was not treated as evidence." },
    ],
  },
  "19>17": {
    label: "Was uncertain, and reconsidered the options",
    tags: ["inquire"],
    observation:
      "You judged your own position uncertain and went back to reconsider the alternatives at the pay-cut decision.",
    implication:
      "Recognising that you do not yet know what you would do, and returning to the decision rather than asserting a position, is a form of honesty this exercise is designed to surface. It costs time and leaves the matter unresolved for longer.",
    signals: [
      { theme: "ownership", direction: "strength", note: "Acknowledged uncertainty instead of asserting a position not yet held." },
      { theme: "analysis", direction: "strength", note: "Returned to the decision point to weigh the alternatives again." },
      { theme: "followThrough", direction: "mixed", note: "The question of what happens next was left open." },
    ],
  },
  "19>7": {
    label: "Judged that more information was needed",
    tags: ["inquire", "third_party"],
    observation:
      "You concluded you had not moved closer to the problem and went back for more information about its cause.",
    implication:
      "Recognising that a firm stand has not resolved anything, and returning to the cause, is sound judgement. The route chosen takes you back to second-hand information rather than to the employee.",
    alternative:
      "The same recognition applied to a direct conversation with him would produce better information at lower cost.",
    signals: [
      { theme: "analysis", direction: "strength", note: "Recognised that the sanction had not addressed the problem." },
      { theme: "consultation", direction: "mixed", note: "Looked for information from colleagues rather than from the employee." },
      { theme: "ownership", direction: "strength", note: "Reopened the matter rather than letting a firm stand substitute for a solution." },
    ],
  },
};

export interface YnEvidence {
  /** Participant-facing statement of what was answered. */
  label: string;
  observation: string;
  implication: string;
  signals: ThemeSignal[];
}

/** Keyed "<page><yes|no>". Only answers actually recorded are used. */
export const YN_EVIDENCE: Record<string, YnEvidence> = {
  "9yes": {
    label: "Judged your Manager's criticism unjust and the outcome outside your control",
    observation:
      "After two resignations and a critical review, you took the view that you had been blamed for something outside your control.",
    implication:
      "There is a real question of fairness in being held to account for a team-wide drift. The exercise reaches this page only after a sequence of decisions not to act, and reading the outcome as external leaves that sequence unexamined.",
    signals: [
      { theme: "ownership", direction: "gap", note: "The outcome was attributed to circumstances rather than to the decisions that led there." },
      { theme: "risk", direction: "gap", note: "The connection between earlier inaction and the morale outcome was not drawn." },
    ],
  },
  "9no": {
    label: "Accepted there was something to learn from the outcome",
    observation:
      "Faced with resignations and a critical review, you accepted that there was something in your handling of people to learn from.",
    implication:
      "Accepting responsibility for an outcome you did not intend is the harder reading and the more useful one. It is a statement of openness; what follows from it depends on what changes in practice.",
    signals: [
      { theme: "ownership", direction: "strength", note: "Accepted accountability for an outcome rather than externalising it." },
      { theme: "analysis", direction: "strength", note: "Connected the outcome to the decisions that produced it." },
    ],
  },
  "15yes": {
    label: "Judged the resignation preventable and the loss serious",
    observation:
      "After he resigned for a competitor, you judged that something could have been done earlier and that the loss mattered.",
    implication:
      "This is the diagnostic answer: it connects an avoidable departure to the decisions that preceded it, and it is what makes the alternative paths worth exploring.",
    signals: [
      { theme: "ownership", direction: "strength", note: "Treated the departure as connected to earlier decisions." },
      { theme: "risk", direction: "strength", note: "Recognised the organisational cost of losing a capable employee." },
    ],
  },
  "15no": {
    label: "Judged that nothing could have been done and the loss was limited",
    observation:
      "After his resignation you took the view that you had acted correctly towards both him and the company, and closed the exercise there.",
    implication:
      "A manager cannot retain everyone, and some departures are genuinely the right outcome. In this scenario he states he could not see a career path, which is information about the decisions taken rather than about him, and that information is set aside by this answer.",
    signals: [
      { theme: "ownership", direction: "gap", note: "The departure was not connected to the decisions that preceded it." },
      { theme: "analysis", direction: "gap", note: "His stated reason for leaving was not treated as evidence about the path taken." },
    ],
  },
  "18yes": {
    label: "Judged your handling correct and would repeat it",
    observation:
      "After an angry resignation and a public letter, you judged that you had acted correctly and would do the same again.",
    implication:
      "Consistency under criticism matters, and a manager who reverses position whenever challenged cannot hold a standard. An outcome this severe is also evidence in itself, and treating it as entirely external closes the question the exercise is asking.",
    signals: [
      { theme: "ownership", direction: "gap", note: "A severe outcome was not treated as evidence about the approach taken." },
      { theme: "risk", direction: "gap", note: "The escalation that produced the public letter was not revisited." },
    ],
  },
  "18no": {
    label: "Accepted that a different approach was needed",
    observation:
      "After the angry resignation and the open letter, you judged that you would not handle the situation the same way again, and returned to reconsider the approach.",
    implication:
      "Treating a severe outcome as evidence about the approach rather than about the other person is the harder and more useful reading. What follows from it depends on which decision in the chain you identify as the one to change.",
    signals: [
      { theme: "ownership", direction: "strength", note: "Accepted that the outcome reflected the approach taken." },
      { theme: "analysis", direction: "strength", note: "Treated a severe result as information rather than as misfortune." },
    ],
  },
  "22no": {
    label: "Judged that the transfer had not improved the situation",
    observation:
      "With the Monday lateness reported again by his new Manager, you judged that the situation had not been improved and went back to reconsider the alternatives.",
    implication:
      "The exercise uses this ending to show a pattern travelling with a person. Recognising that the move relocated rather than resolved the problem is the point the page is designed to make.",
    signals: [
      { theme: "analysis", direction: "strength", note: "Read the recurrence after the move as evidence about the decision to allow it." },
      { theme: "followThrough", direction: "strength", note: "Did not treat the handover as the end of responsibility for the issue." },
    ],
  },
  "22yes": {
    label: "Judged that the situation had been improved",
    observation:
      "With the transfer completed and the same Monday lateness reported by his new Manager, you judged that the situation had been improved.",
    implication:
      "He is in a role he wanted, which is a real gain for him. The reported lateness in the new department is evidence that the original pattern was moved rather than resolved, and the answer given does not account for that.",
    signals: [
      { theme: "analysis", direction: "gap", note: "Evidence that the pattern persisted after the move was not reflected in the judgement." },
      { theme: "followThrough", direction: "gap", note: "No responsibility was retained for whether the move resolved the issue." },
    ],
  },
};

/** Resolve the evidence key for a recorded step. Page 19 options share a letter, so route by destination. */
export function choiceEvidenceKey(
  page: number,
  letter?: string,
  goto?: number
): string | null {
  if (page === 19) {
    const key = typeof goto === "number" ? `19>${goto}` : null;
    return key && CHOICE_EVIDENCE[key] ? key : null;
  }
  if (!letter) return null;
  const key = `${page}${letter.toLowerCase()}`;
  return CHOICE_EVIDENCE[key] ? key : null;
}
