// Rule-based content library for the Managerial Response Exercise report.
// Safe for client consumption. No scoring logic lives here.

export type Quadrant = "Separated" | "Related" | "Dedicated" | "Integrated";

export interface StyleImplications {
  decisions: string;
  delegation: string;
  accountability: string;
  development: string;
  communication: string;
  team: string;
}

export interface StyleContent {
  quadrant: Quadrant;
  task: "low" | "high";
  relationship: "low" | "high";
  /** The style occupying the same quadrant at the other effectiveness level. */
  counterpart: string;
  /** What a high endorsement of this style looks like in the statements themselves. */
  highReading: string;
  /** What a low endorsement looks like. */
  lowReading: string;
  /** What a middling endorsement looks like. */
  midReading: string;
  strength: string;
  risk: string;
  context: string;
  /** How people who work for this manager are likely to experience the style. */
  experienced: string;
  /** What its near-absence from the profile looks like from outside. */
  absent: string;
  /** What the style does when demand rises. */
  pressure: string;
  implications: StyleImplications;
  /** One sentence covering how the style shows up across the six management areas. */
  practiceBrief: string;
  /** A concrete behavioural move for someone developing away from, or further into, this style. */
  action: string;
}

export const STYLE_CONTENT: Record<string, StyleContent> = {
  Deserter: {
    quadrant: "Separated",
    task: "low",
    relationship: "low",
    counterpart: "Bureaucrat",
    highReading:
      "you repeatedly chose the option that steps back from ownership — passing a decision upward, waiting out a performance problem, or letting a difficulty resolve itself.",
    lowReading:
      "you consistently rejected the options that step back from ownership, taking the alternative almost every time it was offered.",
    midReading:
      "you took the step-back option in some areas and rejected it in others, so withdrawal reads as situational rather than habitual.",
    strength:
      "Low interference. People are not over-managed, and small matters are unlikely to be escalated.",
    risk:
      "Decisions only you can make are left waiting, standards drift unnamed, and problems reach your manager before they reach you.",
    context:
      "Deliberate non-intervention is reasonable when a capable team already owns the work. It becomes costly the moment the team is waiting for a call only you can authorise.",
    practiceBrief:
      "ownership tends to sit with whoever picks it up, delegation happens without a named owner or a date, performance problems are managed by time rather than conversation, and the team's direction is set by whoever is most confident in the room.",
    experienced:
      "Those who work for you get room and little interference. They may also find it hard to read when you will step in.",
    absent:
      "Few people would call you hands-off. You stay close enough to the work that your team is rarely left waiting on you.",
    pressure:
      "Under pressure this style withdraws further. The difficult call is deferred, and the problem gets managed by time rather than by a decision.",
    implications: {
      decisions: "Decisions needing your authority are likely to sit longer than the work can afford.",
      delegation: "Work may be left rather than delegated — handed over without a named owner, a standard or a date.",
      accountability: "Underperformance tends to be managed by transfer or by time, rather than by a direct conversation.",
      development: "Growth happens by exposure rather than by design; strong performers develop, quieter ones stall.",
      communication: "Unwelcome messages get attributed upward. That protects you in the moment and erodes your authority over time.",
      team: "The team sets its own direction by default, so alignment follows whoever is most confident rather than what matters most.",
    },
    action:
      "Pick the one decision you have been deferring, set a date to make it, and tell the team the date.",
  },
  Missionary: {
    quadrant: "Related",
    task: "low",
    relationship: "high",
    counterpart: "Developer",
    highReading:
      "you repeatedly chose the option that protects the relationship — smoothing a grievance, holding back an unpopular call, or placing being liked alongside getting the work done.",
    lowReading:
      "you consistently declined the options that put harmony ahead of the work, taking the firmer alternative instead.",
    midReading:
      "you protected the relationship in some situations and held the line in others, so harmony reads as one consideration among several.",
    strength:
      "People find you approachable. Bad news is likely to reach you early, because telling you does not feel dangerous.",
    risk:
      "Standards slip quietly. Conflict is smoothed rather than resolved, so the same issue returns in a different form.",
    context:
      "A high relationship emphasis pays off when trust is low or the team is newly formed. It costs most when a performance problem needs naming.",
    practiceBrief:
      "decisions with a visible loser get softened or delayed, difficult work is absorbed rather than assigned, feedback stays encouraging and general, and cohesion is high while the team's tolerance for honest disagreement stays untested.",
    experienced:
      "People find you approachable and safe to disagree with. They may also be unsure where your line is.",
    absent:
      "Few people would call you conflict-averse. You say the unwelcome thing when the work needs it said.",
    pressure:
      "Under pressure this style protects the relationship first. The message gets softened at exactly the point where it needs to be plain.",
    implications: {
      decisions: "Decisions with a visible loser are likely to be delayed, softened, or reopened after they are made.",
      delegation: "Difficult or unpopular work is more likely to be absorbed by you than assigned.",
      accountability: "Grievances get smoothed over rather than rectified, so the underlying cause stays in place.",
      development: "Feedback tends to be encouraging and general, which is pleasant to receive and hard to act on.",
      communication: "You are easy to talk to, but your real position on a contested issue may be hard for the team to read.",
      team: "Cohesion is strong; the team's tolerance for honest disagreement may be weaker than it looks.",
    },
    action:
      "Take one piece of feedback you have been softening and rewrite it as a specific behaviour, a specific effect, and a specific request.",
  },
  Autocrat: {
    quadrant: "Dedicated",
    task: "high",
    relationship: "low",
    counterpart: "Benevolent Autocrat",
    highReading:
      "you repeatedly chose the option that puts the task first and settles it by authority — deciding alone, setting the requirement, and expecting it to be carried out.",
    lowReading:
      "you consistently declined the options that rely on positional authority to get work done.",
    midReading:
      "you used direct authority in some situations and a more consultative route in others.",
    strength:
      "Direction is unambiguous. People know what is required, decisions arrive quickly, and urgent work gets driven.",
    risk:
      "You get compliance rather than commitment. Information stops travelling upward, and errors surface late.",
    context:
      "Decisive, task-first management is right in a crisis, on a safety matter, or where the standard is not negotiable. It is expensive as a steady state.",
    practiceBrief:
      "decisions are fast and clear, work is assigned with results demanded, shortfalls are addressed immediately, communication runs downward far better than upward, and the team performs noticeably better when you are present.",
    experienced:
      "People know what you expect and by when. They may also feel the decision was made before their view was asked for.",
    absent:
      "Few people would call you heavy-handed. You rarely settle a question on authority alone.",
    pressure:
      "Under pressure this style tightens its grip. Direction becomes instruction, and consultation is the first thing to go.",
    implications: {
      decisions: "Decisions are fast and clear; their quality depends heavily on whether you had the full picture.",
      delegation: "Tasks are assigned with results demanded, sometimes without regard for experience or available support.",
      accountability: "Shortfalls are addressed quickly and directly, but the conversation is more likely to be about blame than cause.",
      development: "Capability builds slowly, because the team practises execution rather than judgement.",
      communication: "Communication runs downward well and upward poorly — you may be the last to hear about a problem.",
      team: "The team is effective while you are present and noticeably less so when you are not.",
    },
    action:
      "On the next non-urgent decision, state the problem and the constraints, ask the team for two options, and decide from those.",
  },
  Compromiser: {
    quadrant: "Integrated",
    task: "high",
    relationship: "high",
    counterpart: "Executive",
    highReading:
      "you repeatedly chose the option that seeks a settlement everyone can partly accept, or that avoids antagonising anyone more than necessary.",
    lowReading:
      "you consistently declined the partly-acceptable middle option in favour of a clearer position.",
    midReading:
      "you looked for a workable middle in some situations and committed to a position in others.",
    strength:
      "You read both the task and the people in a situation, and you look for a settlement rather than impose one.",
    risk:
      "Recognising both demands is not resolving them. Decisions get diluted until no one is committed, and arrive late.",
    context:
      "Negotiated settlement is the right instrument where the parties must keep working together and no option is clearly superior. It is the wrong one where the evidence already points to an answer.",
    practiceBrief:
      "decisions arrive late and partly satisfy everyone, ownership is shared until no one holds it, consequences are negotiated rather than applied, and surface agreement runs ahead of real commitment.",
    experienced:
      "People see you take both the work and their interests seriously. Decisions may also be slow, and liable to be reopened.",
    absent:
      "Few people would call you indecisive. When the work and the people pull in different directions, you settle it.",
    pressure:
      "Under pressure this style splits the difference. Both sides are accommodated, and the decision that follows commits to neither.",
    implications: {
      decisions: "Decisions are likely to be late and partly satisfying to everyone, rather than right and owned by someone.",
      delegation: "Ownership gets shared to keep the peace, which in practice means no one owns it.",
      accountability: "Consequences are negotiated rather than applied, so the standard becomes whatever was last agreed.",
      development: "Development conversations tend to balance praise and criticism until the message cancels itself out.",
      communication: "Your stated position may shift with the audience, which the team will notice before you do.",
      team: "Surface agreement is high; genuine commitment to the agreed course is the thing to check.",
    },
    action:
      "Take one open issue, write down what the right answer is on the evidence, decide it on that basis, and explain the reasoning to whoever loses out.",
  },
  Bureaucrat: {
    quadrant: "Separated",
    task: "low",
    relationship: "low",
    counterpart: "Deserter",
    highReading:
      "you repeatedly chose the option grounded in rules, procedure and consistent application — the same standard for everyone, applied by the book.",
    lowReading:
      "you consistently declined the rule-and-procedure option in favour of a more personal or more directive route.",
    midReading:
      "you applied rules and procedure in some situations and used judgement or relationship in others.",
    strength:
      "Consistency and fairness. The same rule applies to everyone, decisions are defensible, and the team knows where it stands.",
    risk:
      "Process can outlive its purpose. Rules get cited where judgement is needed, and adapting to a genuinely new situation is slow.",
    context:
      "Rule-based management is exactly right where consistency is the point — pay, safety, compliance, discipline. It is weakest where the situation is new and the rule has not caught up.",
    practiceBrief:
      "decisions are predictable and defensible, work is allocated by procedure, standards are applied evenly to everyone, development follows the formal path, and the team is stable but waits for permission.",
    experienced:
      "People know the rule applies to everyone, including you. The process may also seem to matter more than the case at hand.",
    absent:
      "Few people would call you procedural. You judge each case on its merits rather than reaching for the rule.",
    pressure:
      "Under pressure this style retreats into process. The procedure gets followed carefully, and the judgement the situation needed is not made.",
    implications: {
      decisions: "Decisions are predictable and auditable; novel situations may be forced into an ill-fitting precedent.",
      delegation: "Work is allocated by procedure and entitlement, which is fair but may not match the task to the person.",
      accountability: "Standards are applied evenly, which protects you — the open question is whether the cause was ever addressed.",
      development: "Development follows the formal path: eligibility, programmes, and promotion strictly by ability.",
      communication: "Communication is clear and documented; it may read as impersonal to someone who needed a conversation.",
      team: "The team is stable and knows the rules. It may wait for permission where initiative would serve better.",
    },
    action:
      "Find one rule your team follows, ask what it was originally for, and decide whether it still serves that purpose.",
  },
  Developer: {
    quadrant: "Related",
    task: "low",
    relationship: "high",
    counterpart: "Missionary",
    highReading:
      "you repeatedly chose the option that invests in people — letting them own work even at the cost of mistakes, holding development conversations, and building knowledge beyond the current role.",
    lowReading:
      "you rarely chose the option that invests in capability ahead of immediate output.",
    midReading:
      "you invested in capability in some situations and prioritised immediate delivery in others.",
    strength:
      "You build capability rather than consume it. People are trusted with real work, and the team's bench strength grows.",
    risk:
      "Development takes time the current quarter may not have. Under delivery pressure, a trust-first approach can leave a weak link unaddressed for too long.",
    context:
      "Investing in people pays compounding returns where you will keep the team. It is harder to justify in a short engagement or a genuine emergency.",
    practiceBrief:
      "decisions get made at the right level, real responsibility is delegated including the parts that can go wrong, shortfalls are read as capability gaps, development is deliberate, and the team can operate without you.",
    experienced:
      "People feel trusted and are stretched. A struggling colleague may also be given longer than the team can afford.",
    absent:
      "Few people would say you set out to build their capability. Growth is assumed rather than designed.",
    pressure:
      "Under pressure this style keeps backing the person, past the point where the delivery date needed a different answer.",
    implications: {
      decisions: "Decisions are more likely to be made at the right level, because people are trusted to make them.",
      delegation: "You delegate real responsibility, including the parts that can go wrong — which is where learning actually happens.",
      accountability: "Shortfalls are treated as capability gaps. That is usually right, and occasionally it is a willingness gap being misread.",
      development: "Development is deliberate: conferences with individuals, exposure beyond the present role, help to reach a solution rather than the solution itself.",
      communication: "Conversations are two-way and individual; broad announcements may get less attention than they need.",
      team: "The team can operate without you. Retention and succession are likely to be strengths.",
    },
    action:
      "Name one person and one decision you currently make that they could make, and hand it over with the reasoning rather than the answer.",
  },
  "Benevolent Autocrat": {
    quadrant: "Dedicated",
    task: "high",
    relationship: "low",
    counterpart: "Autocrat",
    highReading:
      "you repeatedly chose the option that drives the work firmly while protecting the people doing it — setting the time limit, watching poor output closely, and making sure the team gets a fair deal upward.",
    lowReading:
      "you rarely chose the firm-but-fair option that drives delivery while protecting the team.",
    midReading:
      "you combined firmness with protection in some situations and not in others.",
    strength:
      "You get the work done without generating resentment. Expectations are clear, and the team believes you will back them.",
    risk:
      "The team may rely on your direction rather than developing its own. Capability deepens slowly when the answer always arrives from you.",
    context:
      "Firm, fair direction fits a team that is competent but needs pace, or a situation where the standard genuinely is not negotiable.",
    practiceBrief:
      "decisions are made promptly by you with the team's interests weighed in, work is matched to experience with clear deadlines, poor output is caught early and handled fairly, and the team performs reliably while depending on your direction.",
    experienced:
      "People find you clear and firm, and believe you will back them. They may also bring you the question rather than solve it.",
    absent:
      "Few people would describe you as driving the work personally while keeping the team with you.",
    pressure:
      "Under pressure this style takes the wheel. The work gets done, and the team's own capability is not what develops.",
    implications: {
      decisions: "Decisions are made promptly by you, with the team's interests weighed in — but weighed by you, not with them.",
      delegation: "Tasks are matched to experience and given clear deadlines; the judgement stays with you.",
      accountability: "Poor output is watched closely and addressed early, with the person treated fairly in the process.",
      development: "People develop through demanding work rather than through structured development.",
      communication: "You are clear about what is required and visible in representing the team upward.",
      team: "The team performs reliably and trusts you. Its independence is the thing to watch.",
    },
    action:
      "Choose one recurring decision you make for the team and convert it into a standard they apply themselves.",
  },
  Executive: {
    quadrant: "Integrated",
    task: "high",
    relationship: "high",
    counterpart: "Compromiser",
    highReading:
      "you repeatedly chose the option that holds a high standard for the work and for the people at once — participation with a clear decision point, volunteers before assignment, facts presented for others to judge.",
    lowReading:
      "you rarely chose the option that sets a high standard for the work and the people together.",
    midReading:
      "you combined high task and high relationship standards in some situations and favoured one over the other elsewhere.",
    strength:
      "You treat people as individuals and still expect the work to be excellent. Commitment and results are pursued together rather than traded off.",
    risk:
      "It is demanding to sustain. It needs time, a reasonably capable team, and your own capacity — all three can run short at once.",
    context:
      "This is the most situationally flexible of the eight styles, which is also why it is the hardest to hold under pressure.",
    practiceBrief:
      "decisions involve the people affected and still get made, work is matched to the person and the situation, performance is addressed directly without damaging the relationship, and the team holds its own standards when you are not in the room.",
    experienced:
      "People are held to a high standard and treated as individuals. That standard can be demanding to sustain.",
    absent:
      "Few people would describe you as setting a high bar for the work and the team at the same time.",
    pressure:
      "Under pressure this style holds both demands in play. That costs time at the front of a decision and buys commitment behind it.",
    implications: {
      decisions: "Decisions involve the people affected and still get made; participation has a defined end point.",
      delegation: "Work is matched to the person and the situation, with support rather than supervision.",
      accountability: "Performance is addressed directly and specifically, with the relationship intact afterwards.",
      development: "Development is treated as part of the work, not an addition to it.",
      communication: "You present the facts and let people reach their own conclusions, which builds judgement as well as agreement.",
      team: "Results come through teamwork, and the team is likely to hold its own standards when you are not in the room.",
    },
    action:
      "Identify the situation where you most often drop to a quicker style under pressure, and decide in advance what you will do differently next time.",
  },
};

export const QUADRANT_INFO: Record<
  Quadrant,
  { label: string; axes: string; description: string; less: string; more: string }
> = {
  Separated: {
    label: "Separated",
    axes: "Low task · Low relationship",
    description: "Managing through rules, systems and distance rather than through direction or relationship.",
    less: "Deserter",
    more: "Bureaucrat",
  },
  Related: {
    label: "Related",
    axes: "Low task · High relationship",
    description: "Managing primarily through people — trust, rapport and personal development.",
    less: "Missionary",
    more: "Developer",
  },
  Dedicated: {
    label: "Dedicated",
    axes: "High task · Low relationship",
    description: "Managing primarily through the work — direction, standards and delivery.",
    less: "Autocrat",
    more: "Benevolent Autocrat",
  },
  Integrated: {
    label: "Integrated",
    axes: "High task · High relationship",
    description: "Managing the work and the people together, rather than choosing between them.",
    less: "Compromiser",
    more: "Executive",
  },
};

export const QUADRANT_ORDER: Quadrant[] = ["Separated", "Related", "Dedicated", "Integrated"];

/** Colour used for each style across every chart, so a style reads the same everywhere. */
export const STYLE_COLOR: Record<string, string> = {
  Deserter: "#94a3b8",
  Missionary: "#a78bfa",
  Autocrat: "#fb923c",
  Compromiser: "#eab308",
  Bureaucrat: "#38bdf8",
  Developer: "#10b981",
  "Benevolent Autocrat": "#60a5fa",
  Executive: "#1a56db",
};
