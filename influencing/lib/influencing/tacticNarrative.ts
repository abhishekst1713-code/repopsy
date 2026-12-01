// Person-centred narrative for each tactic.
//
// The tactic pages used to describe arithmetic ("you rated these 7 statements
// 3.29 of 5, so the tactic barely moves"). That reads as a score printout, not
// as a psychometric interpretation. These passages describe the behaviour
// instead: what the pattern suggests about how someone influences, how
// colleagues are likely to experience it, and what changes when a request is
// resisted. The numbers stay on the page as evidence underneath, not as the
// subject of the prose.
//
// Nothing here asserts a cause, a motive or a trait. Every passage is written
// as a likelihood ("suggests", "tends to", "is likely to") because a
// self-report of frequency cannot establish more than that.
import type { TacticKey } from "./groups";

/** Banding used to select a passage, from the respondent's mean rating. */
export type UseLevel = "high" | "moderate" | "low";
export type ShiftDir = "up" | "steady" | "down";

export function useLevel(mean: number): UseLevel {
  if (mean >= 3.5) return "high";
  if (mean >= 2.5) return "moderate";
  return "low";
}

export interface TacticNarrative {
  /** What the pattern suggests about how this person influences. */
  portrait: Record<UseLevel, string>;
  /** How the behaviour is likely to land with colleagues. */
  experience: Record<UseLevel, string>;
  /** What the change between the two situations suggests. */
  shift: Record<ShiftDir, string>;
  /** Read when ratings inside the group are markedly uneven. */
  uneven: string;
}

export const TACTIC_NARRATIVE: Record<TacticKey, TacticNarrative> = {
  Friendliness: {
    portrait: {
      high: "You treat the relationship as part of the request rather than something separate from it. Before asking, you are likely to have already thought about timing, about how the request will land, and about what it costs the other person — and to have adjusted the approach accordingly. Influence, on this pattern, begins well before the ask.",
      moderate: "You use warmth deliberately rather than habitually. The pattern suggests someone who prepares the ground when the relationship or the situation seems to call for it, and who gets to the point directly when it does not — a selective rather than a default approach.",
      low: "You tend to make requests on their merits rather than on the strength of the rapport around them. The pattern suggests directness: the ask arrives without much preliminary, and you expect it to be judged on what it is rather than on how it was framed.",
    },
    experience: {
      high: "Colleagues are likely to find you easy to be approached by and easy to say yes to. The risk is that on urgent or already-settled matters they may be waiting for the request while you are still arriving at it — and an unusually warm opening can be read as a preamble to bad news.",
      moderate: "Colleagues are likely to find you readable: considerate when there is time, direct when there is not. Few people are left guessing at your intent, though some may notice the difference between the two modes.",
      low: "Colleagues are likely to find you efficient and unambiguous. Where they have no particular reason to help you, however, there is less goodwill banked for the day you need a favour rather than a decision.",
    },
    shift: {
      up: "When a request is resisted you lean further into the relationship — slowing down, acknowledging the difficulty, giving the other person more room. That tends to keep the conversation open, and it can leave a genuinely blocked request unresolved.",
      steady: "Resistance does not appear to change how much groundwork you do. Your manner stays consistent whether the first attempt lands or not, which colleagues find predictable.",
      down: "When a request is resisted the warmth recedes. Colleagues may experience the shift as the moment the conversation turned, which tends to be remembered more clearly than the outcome itself.",
    },
    uneven: "Within this group you use some parts of the approach far more readily than others — the social side and the preparatory side are not being drawn on equally, so a single description of your 'warmth' would miss what is actually happening.",
  },

  Bargaining: {
    portrait: {
      high: "You treat influence as a two-sided arrangement and make the other person's gain explicit rather than leaving it implied. The pattern suggests someone comfortable naming terms out loud — which many people find the hardest part of asking for anything.",
      moderate: "You put an exchange on the table when the situation seems to warrant it rather than as a matter of course. The pattern suggests someone who reads whether a request needs sweetening before offering to sweeten it.",
      low: "You rarely attach an offer to a request, relying instead on its merits or on the relationship. The pattern suggests a preference for keeping things non-transactional.",
    },
    experience: {
      high: "Colleagues are likely to find your agreements concrete and easy to hold to. Over time some may learn to wait for the offer before engaging with the request itself, and recalling past favours in particular can land as a debt being called in.",
      moderate: "Colleagues are likely to find your requests reasonable and your offers genuine rather than routine, because they do not arrive with every ask.",
      low: "Colleagues are unlikely to feel they are being bought. Where saying yes carries a real cost for them, though, there may be nothing on the table to offset it.",
    },
    shift: {
      up: "When a request is resisted you reach for something to trade. That often unlocks the specific obstacle, and it can also teach colleagues that pushing back is what produces an offer.",
      steady: "Resistance does not appear to change how much you trade. What you put on the table at the start is roughly what stays there.",
      down: "When a request is resisted the offer is withdrawn rather than improved. Colleagues may read that as the exchange having been conditional on easy agreement.",
    },
    uneven: "Within this group your ratings are markedly uneven — some forms of exchange come readily to you and others not at all, which a single score for 'bargaining' cannot show.",
  },

  Reason: {
    portrait: {
      high: "You expect a request to carry its own justification, and you do the work of building that case before putting it to anyone. The pattern suggests someone for whom being persuasive and being right are closely linked — the argument is the instrument.",
      moderate: "You make the case when the situation calls for one and rely on standing or relationship when it does not. The pattern suggests evidence is one tool among several rather than the default.",
      low: "You rely more on the relationship, the exchange or your position than on the stated case. The pattern suggests requests that move quickly with people who already trust you.",
    },
    experience: {
      high: "Colleagues are likely to find your requests well-founded and easy to defend onward to their own managers. Where the real obstacle is capacity, politics or discomfort rather than evidence, however, more argument can start to feel like pressure.",
      moderate: "Colleagues are likely to find you credible without feeling lectured, since the evidence appears when it is needed rather than every time.",
      low: "Colleagues who know you are likely to take the request on trust. Those who do not may struggle to justify it onward, because there is less for them to repeat in a room you are not in.",
    },
    shift: {
      up: "When a request is resisted you strengthen the case. That is the right move when the objection really is evidential — and resistance frequently is not about the evidence at all.",
      steady: "Resistance does not appear to change how much you argue the case. The reasoning you start with is the reasoning you finish with.",
      down: "When a request is resisted you stop making the case and move to something else. Colleagues may be left without the reasoning they would need to come round on their own terms.",
    },
    uneven: "Within this group your ratings are markedly uneven — written or prepared reasoning and in-the-moment explanation are not being used to the same degree.",
  },

  Assertiveness: {
    portrait: {
      high: "You make requirements unambiguous and keep them in front of people. The pattern suggests someone who would rather be clear than comfortable, and who does not leave much room for a request to be read as optional.",
      moderate: "You are direct when a matter needs it and leave latitude when it does not. The pattern suggests someone who can state a requirement plainly without making it the default register.",
      low: "You leave colleagues considerable room to decide how and when. The pattern suggests a light touch — requirements are implied more often than stated.",
    },
    experience: {
      high: "Colleagues are unlikely to be in any doubt about what you want or by when, which is a real service to anyone juggling priorities. Sustained insistence also narrows the space in which someone can raise an obstacle you have not thought of, so disagreement can become expensive to voice.",
      moderate: "Colleagues are likely to know where they stand without feeling pushed, and to raise problems with you rather than work around them.",
      low: "Colleagues are likely to feel trusted. The cost is that an unstated requirement is easy to deprioritise, and a request that is never pressed can simply go unanswered.",
    },
    shift: {
      up: "When a request is resisted you become more direct and more insistent. That often produces movement, and it tends to produce compliance rather than agreement — which stops when the pressure does.",
      steady: "Resistance does not appear to change your directness. Colleagues get the same register whether they agree or not, which is consistent and easy to predict.",
      down: "When a request is resisted you become less insistent rather than more. That protects the relationship, and it can leave the original requirement quietly unmet.",
    },
    uneven: "Within this group your ratings are markedly uneven — setting clear expectations and pressing when they are not met are being used to very different degrees, and the group average sits between two quite different behaviours.",
  },

  Sanctions: {
    portrait: {
      high: "This group describes attaching a consequence the other person did not agree to. A high frequency here is a reported behaviour, not a statement about your character — but it does mean the leverage in your influencing often comes from cost rather than from the case.",
      moderate: "You will attach a consequence when a situation seems to warrant it, without it being a routine part of how you influence. The pattern suggests a readiness to escalate that is held in reserve.",
      low: "You keep penalties out of your influencing almost entirely, handling requests on their merits instead. The pattern suggests a clear line between persuading someone and compelling them.",
    },
    experience: {
      high: "Colleagues are likely to comply and to remember. Compliance obtained this way rarely survives the removal of the consequence, and several of these behaviours belong to a formal process with HR involvement rather than to an individual request — so the professional risk is as real as the relational one.",
      moderate: "Colleagues are likely to take your concerns seriously because they know a consequence is possible without it being automatic. The line between that and a threat is thinner than it feels from the inside.",
      low: "Colleagues are unlikely to feel coerced by you. Where a genuine performance or conduct problem needs a consequence attached, it will have to come through a formal process rather than from you directly.",
    },
    shift: {
      up: "When a request is resisted you become markedly more willing to attach a consequence. This is the single pattern in the instrument most worth pausing on: it resolves the immediate request and moves the problem from the task to the relationship, where it usually surfaces later.",
      steady: "Resistance does not appear to change your use of consequences. Where the level is low, that is a meaningful consistency.",
      down: "When a request is resisted you become less willing to attach a consequence rather than more, which suggests these are not your route through an obstacle.",
    },
    uneven: "Within this group your ratings are markedly uneven — you distinguish sharply between kinds of consequence rather than treating them as one category.",
  },

  HigherAuthority: {
    portrait: {
      high: "You treat the hierarchy as a working part of getting things done — either by securing backing before you ask or by taking a matter upward when it does not land. The pattern suggests someone with a clear sense of where decisions actually sit.",
      moderate: "You involve management when a matter genuinely needs it rather than as a first response. The pattern suggests escalation is a considered step rather than a reflex.",
      low: "You settle things at your own level and rarely route them upward. The pattern suggests a preference for dealing directly with the person in front of you.",
    },
    experience: {
      high: "Where a decision genuinely sits above the colleague, they are likely to be relieved you moved it there. Where it does not, the experience is of being gone around — and that is remembered long after the issue is closed. What separates the two, almost entirely, is whether they heard it from you first.",
      moderate: "Colleagues are unlikely to feel undermined, since escalation is not how you normally open. When you do take something up, it signals the matter is serious.",
      low: "Colleagues are likely to trust that what is said to you stays with you. Where a decision genuinely belongs higher, keeping it at your level can leave it unresolved longer than it needs to be.",
    },
    shift: {
      up: "When a request is resisted you take it upward. That is sometimes exactly right — some decisions are not the colleague's to make — and the cost depends almost entirely on whether they knew it was coming.",
      steady: "Resistance does not appear to change how much you involve the hierarchy. Colleagues can predict whether a matter will travel.",
      down: "When a request is resisted you are less likely to escalate, which suggests you would rather keep working the problem directly than move it.",
    },
    uneven: "Within this group your ratings are markedly uneven — and this group mixes two quite different behaviours, securing backing in advance and going over someone's head afterwards. The statement ratings below show which of the two this is.",
  },

  Coalition: {
    portrait: {
      high: "You treat a request as something to be supported rather than carried alone, lining up agreement before or while you ask. The pattern suggests someone who thinks about a decision's surroundings, not just the person in front of them.",
      moderate: "You bring others in when a matter is contested or cross-cutting, and handle the rest yourself. The pattern suggests a sense of when weight is needed and when it would be excessive.",
      low: "You make your requests on your own rather than assembling support first. The pattern suggests a preference for direct, one-to-one dealing.",
    },
    experience: {
      high: "A request that several people are already behind is hard for a busy team to set aside. Where a colleague expected a direct conversation, though, arriving with support can feel like arriving with a majority.",
      moderate: "Colleagues are likely to feel dealt with directly, while still seeing that important requests carry weight behind them.",
      low: "Colleagues are likely to find your requests clean and uncomplicated. On contested or cross-team work, a request with nobody else behind it is the easiest one to defer.",
    },
    shift: {
      up: "When a request is resisted you bring others in. That adds weight, and whether it reads as building consensus or as applying collective pressure depends on how it is done.",
      steady: "Resistance does not appear to change how much support you assemble.",
      down: "When a request is resisted you are less likely to involve others, suggesting you would rather resolve it between the two of you.",
    },
    uneven: "Within this group your two ratings differ — and with only two statements behind this tactic, that difference is as much as the instrument can show here.",
  },
};

/** How within-group consistency reads in behavioural terms. */
export function consistencyLine(spread: number, label: string): string {
  if (spread === 0) {
    return `You apply every part of ${label} with the same frequency — an unusually consistent pattern within a single group.`;
  }
  if (spread === 1) {
    return `You apply the different parts of ${label} fairly evenly, so the picture above holds across the whole group rather than resting on one behaviour.`;
  }
  if (spread === 2) {
    return `You lean on some parts of ${label} more than others, so the picture above is a blend rather than a uniform habit.`;
  }
  return `You use some parts of ${label} readily and others barely at all — worth reading the individual statements below rather than the group as a whole.`;
}
