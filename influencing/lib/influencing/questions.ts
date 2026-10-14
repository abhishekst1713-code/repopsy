// Influencing Tactics — 33 statements. Each is rated twice:
// Column I (first attempt) and Column II (if the colleague resists), on 5 = Almost Always … 1 = Never.
// Copied verbatim from the original api/questions.php (generated, do not hand-edit).
import "server-only";

export const INFLUENCING_STATEMENTS: string[] = [
  "I obtain support of other colleagues/company people in getting the colleague to act on my request.",
  "I make colleague feel important by noting that only he has brains, talent and experience to do what I want.",
  "I write a detailed action plan for my colleagues to justify the ideas that I want them to implement.",
  "I demand in no uncertain terms that the colleague does exactly what I want.",
  "I offer an exchange in which I will do something that my colleague wants if he will do what I want.",
  "I act very humble and polite while making my request.",
  "I make sure that my colleague does not receive extra stock / benefits until he or she complies with my request.",
  "I appeal to higher management to put pressure on colleagues.",
  "I simply direct my colleagues to do what I want.",
  "I remind my colleague of how I have helped him in the past and imply that I want compliance with my request.",
  "I file a report with higher management as a means of pressuring my colleague to do what I want.",
  "I go out of my way to make my colleague feel good about me before asking him to do what I want.",
  "I threaten my colleague with an unsatisfactory performance report unless he does what I want.",
  "I send my colleague to higher management to let him deal with the problem.",
  "I threaten not to recommend my colleagues for sales promotion support unless I obtain compliance with my request.",
  "I sympathise with my colleagues about the added problems that my request could cause.",
  "I tell my colleague that the work has to be done as I specify, unless he can propose a better way.",
  "I use logical arguments in order to convince my colleagues to do what I want.",
  "I provide my colleagues with special treatment / benefits such as extra credit in exchange for doing what I want.",
  "I wait until my colleague appears to be in a receptive mood before asking him to do what I want.",
  "I set a date or time deadline for my colleagues to do what I want.",
  "I act in a friendly manner toward my colleagues before making my request.",
  "I present facts, figures or other information to my colleagues in support of my position.",
  "I obtain support and co-operation of my management or other colleagues to back up my request.",
  "I hint at or actually threaten to terminate (fire) my colleagues if he does not do what I want.",
  "I obtain informal support of higher management to back me up in getting what I want.",
  "I offer to make a personal sacrifice such as giving up my free time if my colleagues will do what I want.",
  "I scold my colleague so that he will realise that I am serious about my request.",
  "I promise or actually give my colleague an incentive so that he will do what I want.",
  "I offer to help with my colleague's work if he will do what I want.",
  "I very carefully explain to my colleagues the reasons for my request.",
  "I repeatedly remind my colleagues of what I want.",
  "I point out to my colleague that organisational rules require that he comply with my request."
];

export const INFLUENCING_STATEMENT_COUNT = 33;

export const RATING_LABELS: Record<1|2|3|4|5, string> = { 5: "Almost Always", 4: "Frequently", 3: "Occasionally", 2: "Seldom", 1: "Never" };
