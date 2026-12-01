// My Selling Style — deep interpretive content for the four established styles.
//
// This EXTENDS ./styles.ts (name, short description, traits, tips), which stays
// exactly as it was. Nothing here changes the assessment: the four styles, the
// 12 scenarios and the scoring key are untouched. This file only supplies the
// interpretation the report reads once a style has been scored.
//
// Editorial rules this file is written under:
//   - Every strength is paired with the cost of the same behaviour. No style is
//     presented as better than another, and no style is presented as without
//     real limitations.
//   - Nothing claims clinical validity, predictive power over sales results, or
//     that a style is a fixed personality trait.
//   - "Under pressure" entries describe a TENDENCY of the style, and are shown
//     in the report next to the respondent's own answers in those scenarios, so
//     the reader can see what the claim rests on.
//
// Display content only — safe for the client bundle.

import type { SellingStyleKey } from "./styles";
import type { SituationKey } from "./situations";

export interface LabelledText {
  label: string;
  text: string;
}

export interface RoadmapPhase {
  horizon: string;
  window: string;
  focus: string;
  actions: string[];
  marker: string;
}

export interface StyleProfileMeta {
  key: SellingStyleKey;
  /** Two-letter display code used in compact charts. */
  code: string;
  /** One line naming the overall selling orientation. */
  orientation: string;
  /** Two or three sentences of behavioural summary, used when this is dominant. */
  summary: string;
  characteristics: LabelledText[];
  natural: {
    approach: string;
    resistance: string;
    objections: string;
    uncertainty: string;
    closing: string;
    influencing: string;
  };
  drivers: LabelledText[];
  motivation: string;
  interpersonal: string;
  persuasion: string;
  relationship: string;
  decisionMaking: string;
  underPressure: Record<SituationKey, string>;
  strengths: LabelledText[];
  blindSpots: LabelledText[];
  overreliance: string;
  lessEffective: string[];
  development: {
    priorities: LabelledText[];
    practice: string[];
    communication: string[];
    closingNegotiation: string[];
  };
  roadmap: RoadmapPhase[];
}

export const STYLE_META: Record<SellingStyleKey, StyleProfileMeta> = {
  // ===================================================================== AM
  AM: {
    key: "AM",
    code: "AC",
    orientation:
      "Commercially led. You treat a sales conversation as something to be moved to a decision, and you accept the friction that creates.",
    summary:
      "Across these twelve scenarios you repeatedly chose the response that moved toward a commitment rather than toward more conversation. Where a situation offered you a way to isolate an objection, take an opening, hold a price or simply ask, you took it. That instinct is what makes opportunities in your pipeline resolve instead of drift — and it is also the behaviour most likely to cost you a buyer who needed to arrive at the decision in their own time.",
    characteristics: [
      {
        label: "Decides in the room",
        text: "You are willing to make the next step happen inside the meeting you are already in, rather than scheduling it for later.",
      },
      {
        label: "Comfortable with friction",
        text: "You will contradict a buyer, name an uncomfortable fact or hold a line when the easier option is available.",
      },
      {
        label: "Treats obstacles as testable",
        text: "A stated barrier — budget, authority, doubt — reads to you as something to check rather than something to accept.",
      },
      {
        label: "Works to a commercial clock",
        text: "You measure a conversation by how much closer it got you to an order, which keeps you efficient and can make you impatient.",
      },
    ],
    natural: {
      approach:
        "You enter a selling situation with an outcome already in mind and work backwards from it. Discovery, for you, is instrumental: you gather what you need to make the case and then make it. This gives your meetings shape and direction, and it means buyers rarely leave one unclear about what you want from them.",
      resistance:
        "Resistance reads to you as a signal to press rather than to withdraw. Your instinct is to meet the objection head-on — correct it, out-argue it, or isolate it so it can be dealt with and removed. You rarely let a push-back stand unanswered, which resolves doubts quickly but can turn a conversation adversarial before the buyer has finished explaining themselves.",
      objections:
        "You tend to answer objections with confidence and conviction rather than with evidence-gathering or exploration. Where another style would ask what would satisfy the buyer, you are more likely to reassure and move on. That works where the doubt is soft; it works less well where the doubt is specific and the buyer wanted it taken seriously.",
      uncertainty:
        "You are comparatively comfortable acting without complete information. Where a situation is ambiguous, you would rather take the step and find out than wait for clarity. The cost is that you sometimes act on a reading of the situation that a few more questions would have corrected.",
      closing:
        "Closing is not a separate phase for you — it runs through the whole conversation. You will ask for the order early, ask again, and look for ways to convert a soft intention into something bookable. Your risk is not failing to ask; it is asking at a point the buyer experiences as premature.",
      influencing:
        "Your influence rests on conviction and directness. You persuade by taking a clear position and defending it, which is effective with buyers who respect decisiveness and want to be led. It is less effective with buyers who need to feel they reached the conclusion themselves, or whose own standing depends on not being argued out of a view.",
    },
    drivers: [
      {
        label: "Progress as the measure of a meeting",
        text: "Your choices consistently favoured a definite outcome over an open one — even a refusal is more useful to you than an unresolved maybe.",
      },
      {
        label: "Low tolerance for ambiguity",
        text: "Where a situation left authority, intent or budget unclear, you moved to resolve it rather than work around it.",
      },
      {
        label: "Confidence as the answer to doubt",
        text: "Your pattern was to meet uncertainty with assurance rather than with investigation, treating conviction as itself a form of evidence.",
      },
    ],
    motivation:
      "What drives your selling decisions is forward movement. You are motivated by converting intention into commitment, and demotivated by situations that stall without a reason you can act on. This makes you resilient in the face of rejection — a no is information, and information is progress — but it also means you can undervalue a conversation whose only product was trust.",
    interpersonal:
      "Direct and economical. You are straightforward to read and you do not conceal your intent, which many buyers find refreshing after more circuitous suppliers. You invest less in the social preamble, so buyers who need warmth before substance may find you brisk.",
    persuasion:
      "Assertion-led. You state the position, defend it, and expect the strength of the case to carry it. You are more likely to tell a buyer they are mistaken than to find a reframe that lets them change their mind without conceding.",
    relationship:
      "Transactional in sequence rather than in sentiment: you build relationships through delivering results rather than ahead of them. Clients who value responsiveness and clarity stay with you; clients who equate relationship with time and attention may feel processed.",
    decisionMaking:
      "Fast and self-authored. You decide the next step yourself rather than waiting for the customer to propose one, and you are willing to be wrong in order to be moving.",
    underPressure: {
      objection:
        "You tend to answer rather than explore. The objection gets a response quickly — sometimes before you know precisely what the buyer meant by it.",
      pricing:
        "You hold position. A price challenge tends to produce a defence of value rather than a concession or a pause, which protects margin and can escalate a negotiation into a contest of wills.",
      delay:
        "A delay reads as a problem to be solved rather than a signal to respect. You look for a way to book something now — a forward-dated order, a provisional commitment — rather than let the timetable become the customer's.",
      authority:
        "You go toward the decision-maker, and you will go past your contact to get there. This shortens the sales cycle and risks the goodwill of the person you went around.",
      resistance:
        "You push back. Where a customer is actively against you, your instinct is to contest their account rather than absorb it, which addresses the issue but can harden their position.",
      closing:
        "You ask. At the closing stage you are the one who names the commitment, and you will do it even where discovery was thin or the relationship is new.",
    },
    strengths: [
      {
        label: "Opportunities resolve",
        text: "Because you ask, your pipeline tends to contain decisions rather than open conversations. You discover a dead deal early, which frees your time for live ones.",
      },
      {
        label: "You hold commercial ground",
        text: "You defend price and terms under direct pressure, which protects margin in situations where a more accommodating approach would have conceded.",
      },
      {
        label: "You test the stated obstacle",
        text: "A budget barrier or an authority claim gets checked rather than accepted, which regularly surfaces a route that was there all along.",
      },
      {
        label: "Rejection does not stall you",
        text: "You recover from a no quickly and keep working, which sustains activity levels through a difficult quarter.",
      },
    ],
    blindSpots: [
      {
        label: "The unasked question",
        text: "Your readiness to answer means you sometimes resolve an objection you had not fully understood. The buyer's real concern can go unaddressed while a nearby one is dealt with thoroughly.",
      },
      {
        label: "Pressure read as pressure",
        text: "What feels to you like helpful clarity reads to some buyers as being pushed. You will not always get the feedback, because the buyer simply goes quiet.",
      },
      {
        label: "Relationship as a by-product",
        text: "You invest in relationships through delivery rather than ahead of it, which leaves you exposed in accounts where the decision turns on standing rather than on the case.",
      },
      {
        label: "Speed over diagnosis",
        text: "Acting on an incomplete reading of a situation is comfortable for you, so you will occasionally solve the wrong problem efficiently.",
      },
    ],
    overreliance:
      "The behaviour you lean on hardest is the direct ask. It is genuinely your strongest asset, which is precisely why it gets used in situations that called for something else — a buyer who needed to be heard, a committee that needed cover, a relationship that needed a meeting with nothing asked of it.",
    lessEffective: [
      "Long, committee-based sales cycles where no single person can say yes and repeated asking reads as pressure on people who are not able to respond to it.",
      "Technically complex sales where the buyer's doubt is specific and a confident reassurance is heard as evasion.",
      "Relationship-dependent accounts, particularly where a contact changes and your standing has to be rebuilt before any commercial conversation is welcome.",
    ],
    development: {
      priorities: [
        {
          label: "Separate discovery from closing",
          text: "Your closing instinct is reliable; your discovery is the shorter half of the conversation. Deliberately hold the ask until you can state the buyer's problem in their own words.",
        },
        {
          label: "Learn the soft close",
          text: "Build two or three ways of advancing a sale that do not require the buyer to commit — a next step, a named decision date, a defined trial — so that pressing is a choice rather than the only tool.",
        },
        {
          label: "Invest where there is nothing to gain today",
          text: "Deliberately schedule contact in accounts with no live opportunity. This is the behaviour your pattern under-weights most, and it is what makes an account survive a change of buyer.",
        },
      ],
      practice: [
        "A first meeting in which you are not permitted to ask for anything, and the only objective is to be able to restate the buyer's situation accurately afterwards.",
        "An objection you believe you have heard a hundred times — answered only after asking two clarifying questions and checking back what they meant.",
        "A delayed decision where you work with the customer's timetable rather than against it, and agree a dated next step instead of a forward-dated commitment.",
      ],
      communication: [
        "Replace the correction with a question. Where you would say the predecessor exaggerated, ask which of the problems has affected them most.",
        "Count your talk time in one meeting a week. The number is usually a surprise, and it is the cheapest diagnostic available to you.",
        "Acknowledge before you answer. A single sentence that shows the objection landed costs nothing and changes how the answer is received.",
      ],
      closingNegotiation: [
        "Before conceding or defending on price, ask what the price has to do for them — the answer frequently reveals that the discount was not the issue.",
        "Agree the decision process before you make the case, so the close becomes a step you both expected rather than a move you make on them.",
        "When you hold a line, hold it with an alternative attached. Firmness plus a route forward keeps a hard negotiator in the conversation.",
      ],
    },
    roadmap: [
      {
        horizon: "First 30 days",
        window: "Days 1–30",
        focus: "See the pattern in your own calls",
        actions: [
          "Log, after every call, the point at which you first moved toward a commitment. Review the list at the end of the month and mark the ones that were premature.",
          "In five meetings, ask two clarifying questions before answering any objection.",
          "Identify three accounts where your only contact in the last year was transactional.",
        ],
        marker: "You can name, without checking your notes, the three deals where you asked too early.",
      },
      {
        horizon: "By 60 days",
        window: "Days 31–60",
        focus: "Build the alternatives to pressing",
        actions: [
          "Draft and use three soft-close formulations; record which one buyers respond to best.",
          "Run one deliberately non-commercial meeting in each of the three accounts you identified.",
          "In every price conversation, establish what the price needs to achieve before you defend or move it.",
        ],
        marker: "At least one stalled opportunity has moved on a next step you agreed rather than an order you asked for.",
      },
      {
        horizon: "By 90 days",
        window: "Days 61–90",
        focus: "Make the slower route a standing option",
        actions: [
          "Qualify your pipeline by decision process, not just by value, and handle committee sales differently from single-buyer sales.",
          "Ask two long-standing clients directly whether you have ever pushed them harder than they wanted. Treat the answer as data.",
          "Set a standing monthly contact in your top five accounts that asks for nothing.",
        ],
        marker: "You are choosing between pressing and waiting, rather than defaulting to pressing.",
      },
    ],
  },

  // ===================================================================== AD
  AD: {
    key: "AD",
    code: "AD",
    orientation:
      "Situationally led. You read what a situation will actually allow, and you change the approach to fit it rather than running the same play.",
    summary:
      "Across these twelve scenarios you consistently chose the response that worked with the situation rather than against it — routing around a blockage, restructuring a decision into a smaller step, using the buyer's own objection as the argument, or recruiting the person standing in your way. That flexibility is what makes you effective in accounts where the stated obstacle is never the real one. Its cost is that a position you are always willing to adjust can become a position nobody can quite locate.",
    characteristics: [
      {
        label: "Reads the real constraint",
        text: "You notice the budget cycle, the politics or the limit on someone's authority behind what was actually said.",
      },
      {
        label: "Changes the play, not the volume",
        text: "When an approach stalls you try a different route rather than applying more force to the same one.",
      },
      {
        label: "Restructures the decision",
        text: "Your instinct is to make a commitment smaller, later or more reversible so that it becomes possible.",
      },
      {
        label: "Works through people, not past them",
        text: "You tend to find the person whose cooperation unlocks the situation and give them a reason to help.",
      },
    ],
    natural: {
      approach:
        "You approach a selling situation by first working out what kind of situation it is. Rather than opening with a fixed sequence, you read the room, the constraints and the politics, and then choose a route. This makes you unusually effective in complex or unfamiliar accounts, and it means your sales process can be hard for a manager to see or replicate.",
      resistance:
        "Resistance is information, not an obstacle to be removed. Your instinct is to take what the buyer has given you and use it — turning their time pressure into the reason for a meeting, turning their doubt into a trial, turning a gatekeeper into a source. You rarely fight a buyer directly, which keeps conversations open but can leave a flatly wrong assumption uncorrected.",
      objections:
        "You tend to reframe rather than rebut. Where another style would answer the objection or absorb it, you look for the angle that makes it stop mattering. That is genuinely creative and it is persuasive; it can also leave the buyer feeling the point was handled rather than answered.",
      uncertainty:
        "You are comfortable in ambiguity, because ambiguity is where your main skill operates. You do not need the situation to be clear in order to act, provided you can see a next move. The risk is a preference for the clever route over the simple one — some situations only needed a direct question.",
      closing:
        "You close by engineering a situation in which the commitment is the natural next step, rather than by asking for it. That works well, and it means you sometimes stop one move short: the ground has been prepared and the buyer is ready, but nobody actually asks.",
      influencing:
        "Your influence works through framing. You change how the decision looks rather than arguing about its content — making the cost of delay visible, making the first step small, making your access a favour to your contact. Buyers rarely feel pushed by you. They also sometimes do not feel moved.",
    },
    drivers: [
      {
        label: "Fit over force",
        text: "Where a scenario offered both a direct route and a route tailored to the constraint, you took the tailored one.",
      },
      {
        label: "Keeping options open",
        text: "Your choices preserved room to manoeuvre — deferring, staging, or converting a decision rather than forcing it to a point.",
      },
      {
        label: "Political literacy",
        text: "You repeatedly attended to who really decides and who can block, rather than to the content of the proposition alone.",
      },
    ],
    motivation:
      "What drives your selling decisions is solvability. You are motivated by a situation that looks blocked and turns out not to be, and you take real satisfaction in a route nobody else saw. You are demotivated by rigid processes and by having to run a script. The hazard is that the interesting route can win over the effective one.",
    interpersonal:
      "Attuned and accommodating. You adjust tone, pace and register to whoever is in front of you, which makes you easy to deal with across very different buyers. Taken far enough, it means different people have met noticeably different versions of you.",
    persuasion:
      "Reframe-led. You move buyers by changing the shape of the question rather than by winning the argument inside it. This is low-friction and effective, and it is harder to sustain when a buyer wants a straight position from you.",
    relationship:
      "Instrumental but genuine: you build the relationships that make the account navigable — the gatekeeper, the influencer, the contact who will carry your case. You may invest less evenly, so your map of an account has strong points and blank spaces.",
    decisionMaking:
      "Deliberate and route-oriented. You make the decision about how to proceed yourself, but you make it late, after the situation has told you what it will allow.",
    underPressure: {
      objection:
        "You look for the angle. The objection tends to get reframed or converted into a smaller step rather than met head-on, which keeps the conversation moving and can leave the buyer's actual doubt intact.",
      pricing:
        "You neither concede nor contest immediately. You tend to buy time, feed the buyer's self-image, or rebuild the value case — protecting the relationship and the price, at the cost of letting the negotiation run longer.",
      delay:
        "A delay is a constraint to be worked with. You look for the contingency, the other authoriser or the staged commitment, rather than accepting the timetable or forcing it.",
      authority:
        "You route around the blockage. Where authority is unclear you find the path that gets you to the decision without a confrontation — which is effective, and occasionally leaves the person you bypassed aware of it.",
      resistance:
        "You absorb and redirect. A hostile or deflecting customer is met with a change of approach rather than a counter-argument, which de-escalates well but can read as having no position.",
      closing:
        "You prepare rather than ask. At the closing stage you tend to create the conditions for a decision and wait for it, which means a ready buyer occasionally goes unasked.",
    },
    strengths: [
      {
        label: "You get into blocked accounts",
        text: "Where a direct approach has failed four times, you find the fifth route. This is a genuinely scarce skill and it shows clearly in your answers.",
      },
      {
        label: "Low-friction negotiation",
        text: "You can hold a commercial line without making it a contest, because you change the frame rather than raise the pressure.",
      },
      {
        label: "You find the real decision",
        text: "You attend to authority and politics early, which means you waste less time selling convincingly to people who cannot buy.",
      },
      {
        label: "You make commitments possible",
        text: "Staging, trialling and forward-dating are instincts for you, which converts buyers who were genuinely unable to say yes to the whole thing.",
      },
    ],
    blindSpots: [
      {
        label: "The missing ask",
        text: "Your strength is preparing the ground. Because the commitment is meant to arrive naturally, there are deals where everything was ready and the question was never put.",
      },
      {
        label: "A position nobody can find",
        text: "Constant adjustment means buyers may be unsure what you actually recommend. Some buyers want to be told, and they read flexibility as having no view.",
      },
      {
        label: "Clever over simple",
        text: "You prefer the engineered route. Occasionally the situation only required a direct question, asked once.",
      },
      {
        label: "Uneven account coverage",
        text: "You invest in the people who unlock things. The people who merely use what you sell can go uncultivated until they matter.",
      },
    ],
    overreliance:
      "You lean hardest on the reframe. It is your most effective move, which is why it gets applied to objections that wanted a straight answer and to buyers who wanted a straight recommendation. Not every obstacle is a puzzle; some are just a question you have not asked.",
    lessEffective: [
      "Fast, high-volume transactional selling where there is no time to read a situation and the discipline of a consistent approach beats the quality of a tailored one.",
      "Buyers who want a clear recommendation and read flexibility as evasion or as a lack of conviction in your own product.",
      "Any sale that comes down to a straight ask at the end, where preparing the ground well is not a substitute for putting the question.",
    ],
    development: {
      priorities: [
        {
          label: "Put the question",
          text: "Build the habit of a direct ask once the ground is prepared. Your preparation is already better than most; the gap is the last sentence.",
        },
        {
          label: "Hold a visible position",
          text: "Practise stating a clear recommendation and staying with it under push-back, so buyers who need a view from you can get one.",
        },
        {
          label: "Make your route repeatable",
          text: "Write down what you actually did in the accounts you unlocked. Your process is valuable and currently lives only in your head.",
        },
      ],
      practice: [
        "A well-prepared opportunity where you ask, plainly and once, for the commitment — and say nothing to soften it.",
        "A buyer who asks what you would recommend, answered with a single clear recommendation rather than a set of options.",
        "An objection answered directly, on its own terms, with no reframe permitted.",
      ],
      communication: [
        "End meetings with a sentence that states what you think should happen next, not a question about what they would like.",
        "Practise disagreeing once per meeting, briefly and without hedging, where you genuinely disagree.",
        "Summarise your own position out loud before adapting to theirs, so there is a record of what you actually think.",
      ],
      closingNegotiation: [
        "Set the decision date explicitly rather than inferring it from the situation — your reading is usually right, and the buyer still needs to have agreed to it.",
        "When you stage a commitment, attach the full decision to a date. A trial without a decision point becomes an indefinite trial.",
        "Name your price position once, clearly, before you start managing the negotiation around it.",
      ],
    },
    roadmap: [
      {
        horizon: "First 30 days",
        window: "Days 1–30",
        focus: "Find the deals where nobody asked",
        actions: [
          "Review your last ten closed-lost opportunities and mark the ones where you never actually put the question.",
          "In five meetings, close with a direct statement of what should happen next.",
          "Write down, for your two most complex accounts, the route you used and why it worked.",
        ],
        marker: "You have a count — not an impression — of how often the ask was missing.",
      },
      {
        horizon: "By 60 days",
        window: "Days 31–60",
        focus: "Add the direct move to your range",
        actions: [
          "In every opportunity, agree a dated decision point with the buyer and record it.",
          "Answer three objections straight, without reframing, and note how the buyer responded.",
          "Give one clear recommendation per meeting, unprompted.",
        ],
        marker: "At least two buyers have heard you state a position and hold it.",
      },
      {
        horizon: "By 90 days",
        window: "Days 61–90",
        focus: "Keep the flexibility, lose the drift",
        actions: [
          "Build a one-page account map for your top five accounts, including the people you have not invested in.",
          "Document your approach to blocked accounts as a repeatable sequence, and use it deliberately rather than intuitively.",
          "Audit your open pipeline for opportunities that are staged but undated, and date them.",
        ],
        marker: "Your pipeline contains decision dates, not just promising situations.",
      },
    ],
  },

  // ==================================================================== ADV
  ADV: {
    key: "ADV",
    code: "TA",
    orientation:
      "Diagnosis led. You work to understand the situation properly before acting on it, and you own the next step once you do.",
    summary:
      "Across these twelve scenarios you repeatedly chose to find out what was actually going on before deciding what to do — investigating a budget barrier, asking the buyer to name their own standard of proof, going after the objection a room would not state, taking a criticism away to check it. That is the behaviour that earns you a buyer's trust and the right to be told the truth. Its cost is time: a diagnostic instinct, applied to a situation that needed a decision, produces a very well-understood opportunity that has not moved.",
    characteristics: [
      {
        label: "Finds out first",
        text: "Your instinct in an unclear situation is to investigate it rather than to act on your first reading of it.",
      },
      {
        label: "Owns the next step",
        text: "You leave situations with an action that belongs to you — something to check, something to come back with.",
      },
      {
        label: "Lets the buyer set the standard",
        text: "You are willing to ask what would satisfy them rather than decide for them what ought to be convincing.",
      },
      {
        label: "Will say the difficult thing",
        text: "Where a fact needs naming — an unclear reporting line, an unspoken reservation — you tend to name it rather than work around it.",
      },
    ],
    natural: {
      approach:
        "You open a selling situation by trying to establish what is really true about it. Questions come before propositions, and you are content for a first meeting to end without a sale if it ended with an accurate picture. Buyers experience this as being taken seriously, which is why you get told things your competitors do not hear.",
      resistance:
        "Resistance is something to be understood rather than overcome. Where a buyer pushes back, your instinct is to find out what sits behind it — and if you cannot answer properly, to take it away and come back. This builds genuine credibility and it slows the conversation down, sometimes past the point where the buyer was ready to proceed.",
      objections:
        "You go after the real objection, including the one the buyer has not stated. You are willing to invite criticism directly and to absorb some blame in order to get it said. That is unusual and effective. The risk is that you surface and dignify a doubt that was not going to stop the sale.",
      uncertainty:
        "Uncertainty makes you gather rather than guess. You are comfortable saying you do not know and will find out, which buyers trust. The cost is pace: situations that needed a judgement call get an investigation.",
      closing:
        "Closing, for you, follows from fit: once the diagnosis is right the decision should be obvious. You are less practised at creating a decision point than at earning one, so your sales cycles run long and your forecast can be optimistic about timing.",
      influencing:
        "Your influence rests on credibility and on the quality of your questions. Buyers move because they trust your reading of their situation, not because you argued them there. This is durable and hard for a competitor to displace. It is also slow, and it works less well with a buyer who is not interested in a diagnosis.",
    },
    drivers: [
      {
        label: "Accuracy before action",
        text: "Where a scenario offered a quick move and a way to find out more first, you consistently chose to find out.",
      },
      {
        label: "Ownership of the next step",
        text: "Your choices repeatedly put the next action in your own hands — investigating, coming back, routing to the right person.",
      },
      {
        label: "Willingness to be uncomfortable",
        text: "You chose, more than once, to name the awkward fact rather than leave it unspoken, accepting the cost of doing so.",
      },
    ],
    motivation:
      "What drives your selling decisions is fit. You are motivated by solving the buyer's actual problem and uncomfortable selling into a situation you do not understand or where you suspect you are not the right answer. That integrity is the foundation of your client relationships, and it is also the reason you occasionally talk yourself out of business that was genuinely yours to win.",
    interpersonal:
      "Attentive and substantive. You ask more than you assert, and buyers tend to find conversations with you useful in themselves. You are less inclined to warmth for its own sake — the relationship is built on usefulness rather than on rapport.",
    persuasion:
      "Evidence and question led. You move a buyer by improving their understanding of their own situation. You are reluctant to press beyond what the evidence supports, which protects your credibility and limits your reach with buyers who want to be led.",
    relationship:
      "Long-horizon and reciprocal. Your clients treat you as a resource rather than a supplier, which produces renewals, referrals and candid information. Because the relationship rests on expertise, it can be slower to establish with a buyer who does not yet see a problem worth diagnosing.",
    decisionMaking:
      "Deliberate and evidence-bound. You own the decision about what to do next, and you make it once you are satisfied you understand the situation — which is a strength in complexity and a drag in simplicity.",
    underPressure: {
      objection:
        "You go looking for it. Your instinct is to invite the unstated reservation into the open and deal with it properly, even at the cost of a comfortable meeting.",
      pricing:
        "You tend to acknowledge the buyer's position and take the decision away rather than concede or contest on the spot. This preserves price and relationship, and it extends the negotiation.",
      delay:
        "You treat a delay as something to be understood. You look for the contingency, the other authoriser, or the reservation behind the deferral — which frequently works, and which does not by itself create a decision date.",
      authority:
        "You name it. Where authority is unclear your instinct is to discuss the reporting line openly or to route the decision to whoever really owns it, accepting the awkwardness that comes with raising it.",
      resistance:
        "You suspend the argument and investigate. A customer reciting your faults gets listened to and written down rather than contradicted, which earns credibility and leaves the field to the competitor in the short term.",
      closing:
        "You earn rather than ask. At the closing stage you rely on the fit being evident, so a buyer who needed to be asked directly may not be.",
    },
    strengths: [
      {
        label: "Buyers tell you the truth",
        text: "Your diagnostic approach produces information competitors do not get, including the objection the room would not say out loud.",
      },
      {
        label: "You sell the right thing",
        text: "Because you establish fit first, what you sell tends to work, which produces renewals, references and low churn.",
      },
      {
        label: "You handle complexity",
        text: "Where a decision has several stakeholders and an unclear owner, your instinct to investigate and to name the real structure is a direct advantage.",
      },
      {
        label: "Credibility survives a problem",
        text: "A buyer who has seen you take a criticism away and come back with an answer will believe you the next time.",
      },
    ],
    blindSpots: [
      {
        label: "Diagnosis as delay",
        text: "Investigation is comfortable for you and asking is not, so more discovery can become the way you avoid the moment of commitment.",
      },
      {
        label: "The dignified objection",
        text: "By inviting doubts in, you occasionally give weight and airtime to a reservation that would otherwise have passed.",
      },
      {
        label: "Optimistic timing",
        text: "You tend to read a good diagnostic conversation as progress toward a decision, so your forecast dates slip more often than your win rate suggests they should.",
      },
      {
        label: "Under-asking",
        text: "You are so reluctant to press beyond the evidence that you can leave a ready buyer waiting for a question you never put.",
      },
    ],
    overreliance:
      "You lean hardest on understanding the situation. It is a real and transferable strength — and it is also available as an escape from the discomfort of asking. The tell is a well-documented opportunity that has been in your pipeline for two quarters.",
    lessEffective: [
      "Short-cycle or commodity sales where the buyer has no interest in a diagnosis and the differentiator is responsiveness and price.",
      "Competitive situations decided on urgency, where a competitor asks for the decision while you are still establishing fit.",
      "Buyers who want to be led and read extensive questioning as a lack of expertise or of conviction.",
    ],
    development: {
      priorities: [
        {
          label: "Create the decision point",
          text: "Learn to manufacture a legitimate moment of decision — a dated step, a defined trial with an end — rather than waiting for fit to become self-evident.",
        },
        {
          label: "Cap the discovery",
          text: "Decide in advance what you need to know in order to recommend, and stop there. More understanding past that point is cost, not value.",
        },
        {
          label: "Practise the plain ask",
          text: "Build one direct closing formulation you are comfortable with, and use it even when the evidence feels incomplete.",
        },
      ],
      practice: [
        "An opportunity where you set and hold a decision date at the first meeting, before the diagnosis is finished.",
        "A simple, low-complexity sale run deliberately fast, with discovery limited to three questions.",
        "A meeting that ends with a direct request for the order, in a situation where you would normally have offered to come back.",
      ],
      communication: [
        "Lead with your recommendation and then give the reasoning, rather than building to a conclusion the buyer has to wait for.",
        "Say what you think, not only what you have established. Buyers want your judgement as well as your findings.",
        "Watch for the point where another question stops adding information and starts delaying a decision — and stop.",
      ],
      closingNegotiation: [
        "Attach every piece of work you take away to a date and a decision the buyer has agreed to make when you return.",
        "Practise holding price without taking the question away — acknowledge, then state your position in the same conversation.",
        "Treat a strong diagnostic meeting as a step, not as progress, until a decision date exists.",
      ],
    },
    roadmap: [
      {
        horizon: "First 30 days",
        window: "Days 1–30",
        focus: "Measure your cycle, not your rapport",
        actions: [
          "List every open opportunity with no agreed decision date, and the age of each.",
          "In five meetings, state a recommendation in the first ten minutes rather than at the end.",
          "Record how many questions you ask before making a recommendation; set a cap for next month.",
        ],
        marker: "You can see, in numbers, how much of your pipeline is understood but undated.",
      },
      {
        horizon: "By 60 days",
        window: "Days 31–60",
        focus: "Build the decision point",
        actions: [
          "Agree a dated decision with the buyer in every new opportunity, at the first meeting.",
          "Use one standard direct close three times and record what happened.",
          "Run one deliberately fast sale with capped discovery, and compare the outcome with your usual approach.",
        ],
        marker: "Every live opportunity has a date the buyer has agreed to, not one you inferred.",
      },
      {
        horizon: "By 90 days",
        window: "Days 61–90",
        focus: "Keep the credibility, shorten the cycle",
        actions: [
          "Re-qualify any opportunity older than your average cycle, and close or drop it.",
          "Build a short, reusable diagnostic sequence so that depth no longer costs you weeks.",
          "Ask three clients what finally made them decide. Expect at least one to say that somebody asked.",
        ],
        marker: "Your average cycle has shortened without your win rate or your renewals falling.",
      },
    ],
  },

  // ===================================================================== SA
  SA: {
    key: "SA",
    code: "SP",
    orientation:
      "Relationship led. You protect the person and the relationship first, and you are willing to carry cost yourself to do it.",
    summary:
      "Across these twelve scenarios you repeatedly chose the response that attended to the other person's position before the commercial one — taking the blame to defuse an accusation, absorbing the buyer's risk with a guarantee, giving a new contact time, recruiting rather than bypassing the person blocking you. This is what makes clients loyal to you personally and candid with you. Its cost is visible in the same answers: a pattern of concession and withdrawal that leaves decisions, timetables and prices in the customer's hands.",
    characteristics: [
      {
        label: "Puts the person first",
        text: "You register how a situation feels from the buyer's side, and you act on that before acting on the sale.",
      },
      {
        label: "Absorbs the cost",
        text: "You are willing to take the blame, the risk or the margin hit yourself in order to keep a relationship intact.",
      },
      {
        label: "Gives time",
        text: "Where a buyer needs space, your instinct is to grant it rather than to use the moment.",
      },
      {
        label: "Builds standing, not pressure",
        text: "You invest in trust and in allies inside an account, including people who cannot buy anything.",
      },
    ],
    natural: {
      approach:
        "You approach a selling situation as a relationship before a transaction. Your opening instinct is to understand the person's position and make yourself useful inside it, and you are genuinely willing for a meeting to contain no commercial content at all. Buyers find you easy to deal with and tell you things they would not tell a supplier they felt sold to.",
      resistance:
        "Resistance makes you yield ground rather than hold it. Your instinct is to acknowledge, absorb and accommodate — apologising, conceding, or stepping back to let the pressure dissipate. This defuses conflict reliably and is the right move more often than a combative style would admit. It also teaches a difficult buyer that pressure works on you.",
      objections:
        "You tend to resolve a doubt by removing the buyer's exposure rather than by arguing it away — a guarantee, a concession, a reassurance. That is effective and expensive. The pattern means some objections get paid for rather than answered.",
      uncertainty:
        "Uncertainty makes you cautious and accommodating. You would rather wait for the situation to settle than act into it, so you rarely create a problem that was not already there — and you rarely resolve one either.",
      closing:
        "Closing is the part of the sale your pattern under-weights most clearly. You tend to leave the commitment, the timing and the next contact to the customer, on the reasonable view that pressing would damage the relationship. The consequence is opportunities that stay open long after a decision was available.",
      influencing:
        "Your influence works through trust and obligation rather than through argument. People do things for you because of who you have been to them, which is durable and quiet. It is also hard to deploy at a specific moment, which is precisely when a sale needs it.",
    },
    drivers: [
      {
        label: "Harmony as the first objective",
        text: "Where a scenario offered a route that reduced friction and one that increased it, you consistently chose the former.",
      },
      {
        label: "Discomfort with pressing",
        text: "Your choices repeatedly left the initiative with the customer rather than claiming it, including where the situation offered an opening.",
      },
      {
        label: "Willingness to carry the cost",
        text: "You chose more than once to absorb risk, blame or margin yourself rather than place it on the buyer.",
      },
    ],
    motivation:
      "What drives your selling decisions is the quality of the relationship. You are motivated by being trusted and genuinely useful, and strongly demotivated by anything that makes you feel like a salesperson imposing on someone. That is why your clients stay — and why your own commercial interest is the thing most likely to go unrepresented in a negotiation.",
    interpersonal:
      "Warm, patient and attentive. You are the supplier people call when they have a problem they have not told anyone else about. The same warmth makes it hard for you to be the person who introduces an uncomfortable subject.",
    persuasion:
      "Relationship and reciprocity led. You rarely construct an argument; you build standing and let it work. The limitation is that this cannot be turned up when a particular decision needs to be influenced on a particular day.",
    relationship:
      "Deep and durable, and your clear strength. You build trust ahead of the transaction and invest in people across an account rather than only in the buyer. Watch the point where relationship depth becomes a substitute for commercial progress — a very good relationship with no decision in it is still no decision.",
    decisionMaking:
      "Responsive and deferential. You tend to take the next step the customer offers rather than engineer one, which keeps you easy to work with and leaves your pipeline dependent on other people's momentum.",
    underPressure: {
      objection:
        "You remove the obstacle at your own cost. A doubt tends to be met with a guarantee, a concession or reassurance rather than with a question or an argument.",
      pricing:
        "You tend to move. Under a direct price challenge your instinct is to relieve the pressure — conceding, or finding the discount — which closes the issue and sets the reference point for every negotiation that follows.",
      delay:
        "You grant it. A buyer who needs time is given time on their terms, and the next contact is usually theirs to make rather than yours.",
      authority:
        "You protect the person in front of you. Where authority is unclear you are reluctant to go around your contact, so you work through them even when they cannot decide.",
      resistance:
        "You absorb it. A hostile customer gets acknowledgement and often an apology, which defuses the moment reliably and concedes the position.",
      closing:
        "You wait to be asked. At the closing stage you tend to step back rather than press, leaving the commitment to arrive on the customer's initiative.",
    },
    strengths: [
      {
        label: "Clients are loyal to you personally",
        text: "Your accounts survive price competition, service failures and changes of contact, because the relationship is with you rather than with the product.",
      },
      {
        label: "You defuse conflict",
        text: "An angry customer de-escalates with you. That is a scarce skill and it protects revenue a more combative approach would lose.",
      },
      {
        label: "You hear what others do not",
        text: "People tell you about problems early, which gives you warning of risks and sight of opportunities before they are visible to competitors.",
      },
      {
        label: "You build allies, not just contacts",
        text: "Your instinct to recruit rather than bypass means you accumulate goodwill across an account, including with people who merely open doors.",
      },
    ],
    blindSpots: [
      {
        label: "The unrepresented interest",
        text: "In a negotiation your own side's position is the one least likely to be argued. You will know the buyer's constraints in detail and may never have stated yours.",
      },
      {
        label: "Concession as a habit",
        text: "Absorbing cost works, which is why it becomes the default. A buyer who has learned that pressure moves you will apply it again.",
      },
      {
        label: "Relationship instead of progress",
        text: "A warm, long-standing relationship can feel like a healthy opportunity. It is possible to have both of those and no decision for a year.",
      },
      {
        label: "Waiting read as indifference",
        text: "You step back out of respect; some buyers read it as a lack of interest or of confidence in what you are selling.",
      },
    ],
    overreliance:
      "You lean hardest on accommodation. It is genuinely effective — most difficult situations really do improve when someone de-escalates — and that is why it gets used where the situation needed you to hold a position or ask a question. The pattern is most costly in negotiation, where it is indistinguishable from having no position.",
    lessEffective: [
      "Price-led negotiations against a professional buyer, where a pattern of concession is recognised and worked systematically.",
      "New business development, where there is no relationship yet and progress depends on you creating momentum rather than responding to it.",
      "Competitive situations with a deadline, where a competitor asks for the decision and you are waiting for the customer to be ready.",
    ],
    development: {
      priorities: [
        {
          label: "Learn to ask without pressing",
          text: "Your concern about damaging the relationship is reasonable; the conclusion that you must not ask is not. Build one direct, comfortable ask you can use without feeling like a different person.",
        },
        {
          label: "State your own position",
          text: "Practise naming what you need — the price, the timetable, the decision — once per negotiation, plainly, before you accommodate anything.",
        },
        {
          label: "Own the next contact",
          text: "Stop leaving the next step with the customer. Agreeing a date yourself is not pressure; it is the minimum your pipeline needs to function.",
        },
      ],
      practice: [
        "A price challenge answered without any movement on price — acknowledge, state your position, and stop.",
        "A long-standing warm account approached with an explicit request for a decision on a dated basis.",
        "A delayed decision where you propose the next contact and the date rather than waiting to hear.",
      ],
      communication: [
        "Replace the apology with an acknowledgement. 'I can see why that looks wrong' concedes nothing and defuses just as well.",
        "Say the uncomfortable sentence in the meeting rather than after it. Write it down beforehand if that helps.",
        "Ask for the decision in the same tone you use for everything else. The ask does not need to be harder than the rest of the conversation.",
      ],
      closingNegotiation: [
        "Decide your floor before the conversation and write it down. An undecided floor becomes whatever the buyer asks for.",
        "When you concede, trade. Nothing moves on your side without something moving on theirs — even if it is only a date.",
        "End every meeting with a specific next step that belongs to you, with a date attached.",
      ],
    },
    roadmap: [
      {
        horizon: "First 30 days",
        window: "Days 1–30",
        focus: "See what accommodation has cost",
        actions: [
          "List every concession you made in the last quarter and what you received in return. Expect the second column to be short.",
          "Identify every open opportunity where the next contact belongs to the customer.",
          "In five meetings, end with a next step you own and a date.",
        ],
        marker: "You have a written count of concessions given and concessions traded.",
      },
      {
        horizon: "By 60 days",
        window: "Days 31–60",
        focus: "Put your own position on the table",
        actions: [
          "Set a written floor before every price conversation, and hold it in at least three of them.",
          "Use one direct closing question in five opportunities and record what actually happened to the relationship.",
          "Ask three long-standing clients for a dated decision on something you have been waiting on.",
        ],
        marker: "You have held a price without the relationship suffering, and you know it.",
      },
      {
        horizon: "By 90 days",
        window: "Days 61–90",
        focus: "Convert goodwill into commitment",
        actions: [
          "Review your warmest accounts for opportunities that are relationship-rich and decision-poor, and ask in each.",
          "Make trading, not conceding, the standing rule in every negotiation.",
          "Build the habit of naming the next date yourself, in every account, every time.",
        ],
        marker: "No live opportunity is waiting on a customer to make contact.",
      },
    ],
  },
};
