// Question-to-behaviour evidence map for "How Do Others Perceive You?".
//
// One entry per statement, for all 73. Purely descriptive: what the statement
// actually asks, which behavioural domain it touches, and how to say — in
// second person — what agreeing or disagreeing with it means. Nothing here
// changes scoring. PART_II_MAP in scoringConfig.ts remains the single source
// of truth for which trait an item scores toward; `cat` below is copied from
// it so the narrative can quote an item alongside its trait.
//
// WHY `kind` MATTERS. The 73 statements are not all the same sort of claim,
// and the report must not pretend they are:
//
//   "self-report"  — the respondent describing their own current behaviour
//                    ("I like to tell people truth straight in to their
//                    face"). This is direct response evidence.
//   "attitude"     — an opinion about society, institutions or people in
//                    general ("Today's prison sentences are much too light").
//                    Agreeing says what the respondent believes, NOT how they
//                    behave. The engine may only read these as outlook, and
//                    must label any behavioural reading of them as an
//                    interpretation or a hypothesis.
//   "recollection" — about the past or upbringing ("My parents have always
//                    stimulated me..."). Weakest of the three: it is context,
//                    not current behaviour.
//
// `agree` / `disagree` are second-person clauses in base-verb form, meant to be
// prefixed with "you " by insights.ts, so a sentence always leads with the
// behaviour and folds the answer in as support, rather than announcing a score.
import "server-only";
import { PART_II_MAP, type Cat } from "./scoringConfig";

export type Domain =
  | "communication"
  | "decision"
  | "interpersonal"
  | "social"
  | "assertiveness"
  | "planning"
  | "composure"
  | "outlook"
  | "selfregard"
  | "drive";

export type EvidenceKind = "self-report" | "attitude" | "recollection";

export const DOMAIN_LABELS: Record<Domain, string> = {
  communication: "Communication and self-expression",
  decision: "Decision-making and problem-solving",
  interpersonal: "Interpersonal relationships",
  social: "Social interaction and engagement",
  assertiveness: "Assertiveness and expressing opinions",
  planning: "Planning, reflection and uncertainty",
  composure: "Composure and emotional expression",
  outlook: "Outlook, values and beliefs",
  selfregard: "Self-regard and reputation",
  drive: "Energy, pace and self-regulation",
};

export interface StatementEvidence {
  id: number;
  cat: Cat;
  /** Primary domain first; an item may legitimately inform more than one. */
  domains: Domain[];
  /** Short label for the specific thing this item probes. */
  facet: string;
  kind: EvidenceKind;
  /** Second-person clause for an "Agree". Prefix with "you ". */
  agree: string;
  /** Second-person clause for a "Disagree". Prefix with "you ". */
  disagree: string;
}

type Raw = Omit<StatementEvidence, "cat">;

const RAW: Raw[] = [
  {
    id: 1,
    domains: ["communication", "assertiveness"],
    facet: "combative persuasion",
    kind: "self-report",
    agree:
      "describe your own approach as combative and straightforward, aimed squarely at bringing people round to your position",
    disagree:
      "do not describe your approach as combative, even when you are trying to win someone over",
  },
  {
    id: 2,
    domains: ["assertiveness", "social"],
    facet: "taking the lead early",
    kind: "self-report",
    agree: "take hold of a meeting from the opening minutes and start steering it",
    disagree:
      "let a meeting find its own shape rather than steering it from the opening minutes",
  },
  {
    id: 3,
    domains: ["communication", "assertiveness"],
    facet: "taking over the conversation",
    kind: "self-report",
    agree: "take over a conversation as early as you can and hold it on the facts",
    disagree: "do not move to take over a conversation, even to keep it on the facts",
  },
  {
    id: 4,
    domains: ["interpersonal", "communication"],
    facet: "patience with objections",
    kind: "self-report",
    agree: "run short of patience when objections come up, particularly emotional ones",
    disagree: "keep your patience when objections come up, including emotional ones",
  },
  {
    id: 5,
    domains: ["communication", "interpersonal"],
    facet: "forceful but conciliatory",
    kind: "self-report",
    agree: "push hard in conversation while still trying to keep the other person on side",
    disagree: "do not describe your manner in conversation as aggressive",
  },
  {
    id: 6,
    domains: ["outlook"],
    facet: "deference to experience",
    kind: "attitude",
    agree:
      "hold that younger people should draw on, or at least try to understand, the experience of their elders",
    disagree:
      "do not hold that younger people owe particular deference to the experience of their elders",
  },
  {
    id: 7,
    domains: ["selfregard", "interpersonal"],
    facet: "concern for reputation",
    kind: "self-report",
    agree: "care that others speak well of you",
    disagree: "do not place much weight on whether others speak well of you",
  },
  {
    id: 8,
    domains: ["communication", "assertiveness"],
    facet: "challenging questioning",
    kind: "self-report",
    agree: "like to challenge people, put sharp questions and dig into what you are told",
    disagree: "do not go looking to challenge people or put sharp questions to them",
  },
  {
    id: 9,
    domains: ["decision", "drive"],
    facet: "dislike of hesitation",
    kind: "self-report",
    agree: "dislike hesitating",
    disagree: "are content to hesitate when a situation calls for it",
  },
  {
    id: 10,
    domains: ["outlook"],
    facet: "firmness in correction",
    kind: "attitude",
    agree: "accept that strictness with children is sometimes necessary for their own good",
    disagree: "do not accept that strictness with children is necessary for their own good",
  },
  {
    id: 11,
    domains: ["outlook"],
    facet: "view of cross-cultural marriage",
    kind: "attitude",
    agree: "expect marriages across cultures not to last",
    disagree: "do not expect marriages across cultures to be any shorter-lived than others",
  },
  {
    id: 12,
    domains: ["interpersonal", "assertiveness"],
    facet: "reaction to deference",
    kind: "self-report",
    agree:
      "find it genuinely irritating when someone is excessively submissive and gives in without a fight",
    disagree: "are not particularly bothered when someone gives in without a fight",
  },
  {
    id: 13,
    domains: ["outlook"],
    facet: "presence versus substance",
    kind: "attitude",
    agree:
      "think a commanding physical presence now stands in for intelligence more often than it should",
    disagree: "do not think a commanding presence is standing in for intelligence",
  },
  {
    id: 14,
    domains: ["outlook"],
    facet: "value placed on imposed structure",
    kind: "attitude",
    agree: "see compulsory military service as good for a great many young men",
    disagree: "do not see compulsory military service as good for young men",
  },
  {
    id: 15,
    domains: ["outlook"],
    facet: "value placed on religious observance",
    kind: "attitude",
    agree: "think many people would be better off attending a place of worship more often",
    disagree: "do not think more religious attendance would improve matters for most people",
  },
  {
    id: 16,
    domains: ["outlook"],
    facet: "moral rules held as absolute",
    kind: "attitude",
    agree:
      "hold that the rule against taking one's own life applies even to someone who no longer finds life worth living",
    disagree: "do not hold that rule to apply without exception",
  },
  {
    id: 17,
    domains: ["outlook"],
    facet: "restriction of content",
    kind: "attitude",
    agree: "would have more censorship of film, television and print rather than less",
    disagree: "would not increase censorship of film, television and print",
  },
  {
    id: 18,
    domains: ["outlook", "interpersonal"],
    facet: "wariness of sales claims",
    kind: "attitude",
    agree: "hold that the word of commercial people should never be trusted",
    disagree: "do not treat the word of commercial people as inherently untrustworthy",
  },
  {
    id: 19,
    domains: ["outlook"],
    facet: "preference for firmer measures",
    kind: "attitude",
    agree: "think society would be better off if firmer action were taken",
    disagree: "do not think firmer action would make society better off",
  },
  {
    id: 20,
    domains: ["outlook"],
    facet: "view that authority has loosened",
    kind: "attitude",
    agree: "think children now run many households",
    disagree: "do not think children have come to run many households",
  },
  {
    id: 21,
    domains: ["outlook", "interpersonal"],
    facet: "reading dominance as insecurity",
    kind: "attitude",
    agree:
      "read bossiness as a cover for low self-confidence the person has not noticed in themselves",
    disagree: "do not read bossiness as a sign of hidden insecurity",
  },
  {
    id: 22,
    domains: ["communication", "assertiveness"],
    facet: "unvarnished directness",
    kind: "self-report",
    agree: "like telling people the truth straight to their face",
    disagree: "do not go out of your way to tell people the truth straight to their face",
  },
  {
    id: 23,
    domains: ["outlook", "decision"],
    facet: "independence of judgement",
    kind: "attitude",
    agree: "think people now take too much of their opinion from others",
    disagree: "do not think people lean too heavily on the opinions of others",
  },
  {
    id: 24,
    domains: ["outlook"],
    facet: "structural constraint as remedy",
    kind: "attitude",
    agree: "think marriage would be taken more seriously if divorce were made harder",
    disagree: "do not think making divorce harder would make marriage more durable",
  },
  {
    id: 25,
    domains: ["outlook"],
    facet: "severity of sanctions",
    kind: "attitude",
    agree: "regard today's prison sentences as far too light",
    disagree: "do not regard today's prison sentences as too light",
  },
  {
    id: 26,
    domains: ["outlook", "communication"],
    facet: "rarity of candour",
    kind: "attitude",
    agree: "think very few people dare say what they actually think",
    disagree: "do not think candour is as rare as all that",
  },
  {
    id: 27,
    domains: ["outlook"],
    facet: "concern about broadcast content",
    kind: "attitude",
    agree: "think there is too much sex and violence on television",
    disagree: "do not think there is too much sex and violence on television",
  },
  {
    id: 28,
    domains: ["outlook"],
    facet: "strict rule enforcement",
    kind: "attitude",
    agree: "would have the police deal more severely with speeding",
    disagree: "would not have the police deal more severely with speeding",
  },
  {
    id: 29,
    domains: ["outlook", "decision"],
    facet: "belief about changeability",
    kind: "attitude",
    agree: "hold that human behaviour cannot really be changed",
    disagree: "hold that human behaviour can be changed",
  },
  {
    id: 30,
    domains: ["selfregard", "interpersonal"],
    facet: "need for agreement",
    kind: "self-report",
    agree: "find it important that others come round to your view",
    disagree: "do not need others to come round to your view",
  },
  {
    id: 31,
    domains: ["planning"],
    facet: "over-investment in planning",
    kind: "self-report",
    agree: "plan everything you do, and say you end up spending too long on it",
    disagree: "do not plan everything in advance, nor lose time to planning",
  },
  {
    id: 32,
    domains: ["communication"],
    facet: "exhaustive explanation",
    kind: "self-report",
    agree: "give long presentations because you want every possibility covered",
    disagree: "do not set out to cover every possibility when you present",
  },
  {
    id: 33,
    domains: ["assertiveness", "communication"],
    facet: "asking for commitment",
    kind: "self-report",
    agree:
      "would rather let a thorough case speak for itself than ask for a decision or a commitment at the end",
    disagree: "are willing to ask for the decision or the commitment once you have made your case",
  },
  {
    id: 34,
    domains: ["communication"],
    facet: "reinforcing key points",
    kind: "self-report",
    agree: "will go back over the important points at the end of a conversation without hesitating",
    disagree: "do not go back over points already made at the end of a conversation",
  },
  {
    id: 35,
    domains: ["social"],
    facet: "task focus in informal settings",
    kind: "self-report",
    agree: "find yourself talking business or reading at informal gatherings",
    disagree: "do not drift towards business or reading at informal gatherings",
  },
  {
    id: 36,
    domains: ["planning", "drive"],
    facet: "deliberate skill upkeep",
    kind: "self-report",
    agree: "keep your knowledge current on purpose, through courses, conferences and seminars",
    disagree: "do not maintain your knowledge through courses, conferences or seminars",
  },
  {
    id: 37,
    domains: ["communication", "social"],
    facet: "candour on personal subjects",
    kind: "self-report",
    agree: "think it healthy to speak openly about sex, the body and intimacy",
    disagree: "do not treat sex, the body and intimacy as subjects to speak openly about",
  },
  {
    id: 38,
    domains: ["communication", "decision"],
    facet: "fact-led, pragmatic manner",
    kind: "self-report",
    agree: "describe your manner in conversation as logical, factual, pragmatic and self-assured",
    disagree: "do not describe your manner in conversation as logical, factual and self-assured",
  },
  {
    id: 39,
    domains: ["composure"],
    facet: "visible self-consciousness",
    kind: "self-report",
    agree: "hardly ever blush",
    disagree: "do blush",
  },
  {
    id: 40,
    domains: ["decision"],
    facet: "generating alternatives",
    kind: "self-report",
    agree: "look for alternatives beyond the standard method when you are working towards a solution",
    disagree: "work towards a solution by the standard method rather than looking for alternatives",
  },
  {
    id: 41,
    domains: ["composure"],
    facet: "containing visible distress",
    kind: "self-report",
    agree: "never let real sadness show in public",
    disagree: "do not keep sadness out of sight when you feel it",
  },
  {
    id: 42,
    domains: ["outlook", "interpersonal"],
    facet: "trust in others' self-direction",
    kind: "attitude",
    agree: "take it that people at work can generally reach their goals and manage themselves",
    disagree: "do not take it that people at work can generally manage themselves",
  },
  {
    id: 43,
    domains: ["outlook"],
    facet: "early encouragement to explore",
    kind: "recollection",
    agree: "were encouraged by your parents to find things out and experience them for yourself",
    disagree: "were not particularly encouraged to find things out for yourself growing up",
  },
  {
    id: 44,
    domains: ["outlook", "interpersonal"],
    facet: "expectation of commitment from others",
    kind: "attitude",
    agree: "want the people you lead to give their best to the work rather than to their own advantage",
    disagree:
      "do not frame leadership as asking people to put the work ahead of their own interests",
  },
  {
    id: 45,
    domains: ["interpersonal"],
    facet: "belief in full openness",
    kind: "attitude",
    agree: "hold that complete openness and sincerity with people is genuinely achievable",
    disagree: "do not hold that complete openness with people is achievable",
  },
  {
    id: 46,
    domains: ["social", "communication"],
    facet: "comfort in listening",
    kind: "self-report",
    agree: "are comfortable staying quiet while others speak",
    disagree: "are not at ease staying quiet while others speak",
  },
  {
    id: 47,
    domains: ["social"],
    facet: "ease with new people",
    kind: "self-report",
    agree: "seldom feel bored, impatient or alone when meeting people you do not know",
    disagree: "do feel bored, impatient or alone when meeting people you do not know",
  },
  {
    id: 48,
    domains: ["composure"],
    facet: "masking anger",
    kind: "self-report",
    agree: "can look calm while you are genuinely angry",
    disagree: "cannot keep anger from showing",
  },
  {
    id: 49,
    domains: ["decision", "planning"],
    facet: "deliberation before deciding",
    kind: "self-report",
    agree: "work a question through thoroughly before deciding, because decisions carry consequences",
    disagree: "do not work every question through thoroughly before deciding",
  },
  {
    id: 50,
    domains: ["drive", "outlook"],
    facet: "insistence on life outside work",
    kind: "self-report",
    agree: "are clear that you do not want a life that is all work and no enjoyment",
    disagree: "do not object to a life given over largely to work",
  },
  {
    id: 51,
    domains: ["interpersonal", "communication"],
    facet: "attributing error to misunderstanding",
    kind: "attitude",
    agree: "put mistakes down to misunderstanding more often than to carelessness",
    disagree: "put mistakes down to carelessness more often than to misunderstanding",
  },
  {
    id: 52,
    domains: ["decision", "outlook"],
    facet: "testing experience against new facts",
    kind: "attitude",
    agree: "think experience should be checked against new facts and information on a regular basis",
    disagree: "do not think experience needs regular checking against new information",
  },
  {
    id: 53,
    domains: ["decision", "interpersonal"],
    facet: "openness to revising a view",
    kind: "self-report",
    agree: "have often changed your mind after hearing someone else's view",
    disagree: "have not often changed your mind on hearing someone else's view",
  },
  {
    id: 54,
    domains: ["interpersonal"],
    facet: "closing the loop",
    kind: "self-report",
    agree:
      "follow up carefully, taking the time to confirm the other person is satisfied once you have done your part",
    disagree:
      "do not make a point of confirming the other person is satisfied once you have done your part",
  },
  {
    id: 55,
    domains: ["communication"],
    facet: "self-reported vagueness",
    kind: "self-report",
    agree: "sometimes struggle to get to the point, and think you can be a little vague",
    disagree: "do not see yourself as vague or slow to get to the point",
  },
  {
    id: 56,
    domains: ["interpersonal", "social"],
    facet: "warm openings",
    kind: "self-report",
    agree: "open meetings warmly, treating that as the groundwork everything else rests on",
    disagree: "do not make a warm opening the groundwork of a meeting",
  },
  {
    id: 57,
    domains: ["composure", "planning"],
    facet: "urge to withdraw under discouragement",
    kind: "self-report",
    agree: "sometimes want out of a situation where you feel discouraged or badly let down",
    disagree: "do not look for a way out when you feel discouraged or let down",
  },
  {
    id: 58,
    domains: ["decision"],
    facet: "trust in instinct",
    kind: "attitude",
    agree: "hold that the important decisions in life are made instinctively",
    disagree: "do not hold that important decisions are made instinctively",
  },
  {
    id: 59,
    domains: ["communication", "interpersonal"],
    facet: "patient re-explaining",
    kind: "self-report",
    agree: "will happily go through it again when people do not catch your meaning first time",
    disagree: "do not care to repeat yourself when people miss your meaning first time",
  },
  {
    id: 60,
    domains: ["drive"],
    facet: "liking for speed",
    kind: "self-report",
    agree: "enjoy driving fast",
    disagree: "do not enjoy driving fast",
  },
  {
    id: 61,
    domains: ["interpersonal"],
    facet: "checking satisfaction",
    kind: "self-report",
    agree: "check afterwards that someone you did something for is satisfied",
    disagree: "do not check back afterwards on whether someone was satisfied",
  },
  {
    id: 62,
    domains: ["drive", "planning"],
    facet: "appetite for venture risk",
    kind: "self-report",
    agree: "would rather be on a payroll than run your own venture",
    disagree: "do not rule out running your own venture in favour of a payroll",
  },
  {
    id: 63,
    domains: ["assertiveness", "interpersonal"],
    facet: "stepping in when tension rises",
    kind: "self-report",
    agree: "feel obliged to do something when a situation turns tense",
    disagree: "do not feel obliged to intervene when a situation turns tense",
  },
  {
    id: 64,
    domains: ["drive"],
    facet: "physical activity as restoration",
    kind: "self-report",
    agree: "feel good for being physically active — gardening, swimming and the like",
    disagree: "do not draw much from physical activity",
  },
  {
    id: 65,
    domains: ["drive", "outlook"],
    facet: "pull towards a change of life",
    kind: "self-report",
    agree: "envy people who leave a career behind to start again",
    disagree: "do not envy people who leave a career behind to start again",
  },
  {
    id: 66,
    domains: ["planning", "composure"],
    facet: "discomfort with surprise",
    kind: "self-report",
    agree: "feel uneasy when something happens out of the blue",
    disagree: "are not thrown by something happening out of the blue",
  },
  {
    id: 67,
    domains: ["drive"],
    facet: "acknowledged habit gap",
    kind: "self-report",
    agree: "know you should eat and drink less than you do",
    disagree: "do not see your eating and drinking as something that needs cutting back",
  },
  {
    id: 68,
    domains: ["selfregard"],
    facet: "early sensitivity to being dismissed",
    kind: "recollection",
    agree: "disliked not being taken seriously as a child",
    disagree: "do not recall minding much, as a child, when you were not taken seriously",
  },
  {
    id: 69,
    domains: ["drive"],
    facet: "difficulty changing a habit",
    kind: "self-report",
    agree: "find it hard to stop smoking or drinking, or to stay on a diet",
    disagree: "do not find it hard to give up a habit or hold to a diet",
  },
  {
    id: 70,
    domains: ["decision", "planning"],
    facet: "deciding at short notice",
    kind: "self-report",
    agree: "find it very hard to take an important decision at short notice",
    disagree: "can take an important decision at short notice",
  },
  {
    id: 71,
    domains: ["assertiveness"],
    facet: "compliance despite disagreement",
    kind: "self-report",
    agree: "do what your manager asks even when you disagree with it",
    disagree: "do not simply comply with your manager when you disagree",
  },
  {
    id: 72,
    domains: ["selfregard", "outlook"],
    facet: "value placed on humility",
    kind: "attitude",
    agree: "count humility among the greatest of the virtues",
    disagree: "do not count humility among the greatest virtues",
  },
  {
    id: 73,
    domains: ["communication", "selfregard"],
    facet: "monitoring your own airtime",
    kind: "self-report",
    agree: "catch yourself mid-conversation thinking you are talking too much",
    disagree: "do not catch yourself thinking you are talking too much",
  },
];

/** id -> the trait the scoring key assigns that item to. */
const CAT_OF: Record<number, Cat> = (() => {
  const m: Record<number, Cat> = {} as Record<number, Cat>;
  (Object.keys(PART_II_MAP) as Cat[]).forEach((cat) => {
    PART_II_MAP[cat].forEach((id) => {
      m[id] = cat;
    });
  });
  return m;
})();

export const STATEMENT_EVIDENCE: Record<number, StatementEvidence> = Object.fromEntries(
  RAW.map((r) => [r.id, { ...r, cat: CAT_OF[r.id] }])
) as Record<number, StatementEvidence>;

/** Every id that names a domain, primary or secondary. */
export function idsInDomain(domain: Domain): number[] {
  return RAW.filter((r) => r.domains.includes(domain)).map((r) => r.id);
}

/** Items whose primary domain is `domain`. */
export function idsWithPrimaryDomain(domain: Domain): number[] {
  return RAW.filter((r) => r.domains[0] === domain).map((r) => r.id);
}

export const ALL_STATEMENT_IDS: number[] = RAW.map((r) => r.id).sort((a, b) => a - b);
