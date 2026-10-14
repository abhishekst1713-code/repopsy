// Negotiation Style — names, descriptions, summary phrases and tips.
// Copied verbatim from the original api/score.php. Display content, safe for the client.
export type NegStyle = "B" | "C" | "A" | "N";

export const STYLE_NAMES: Record<NegStyle, string> = {
  "B": "Balanced",
  "C": "Comforting",
  "A": "Assertive",
  "N": "Negotiator / Collaborative"
};
export const STYLE_DESCRIPTIONS: Record<NegStyle, string> = {
  "B": "Balanced (B) – You maintain a steady, fair-minded approach, blending firmness with flexibility.",
  "C": "Comforting (C) – You emphasise harmony, empathy and support, keeping relationships positive.",
  "A": "Assertive (A) – You drive for results, speak up clearly and protect your goals strongly.",
  "N": "Negotiator / Collaborative (N) – You look for trade-offs and creative deals that work for all sides."
};
export const STYLE_MEANING_PHRASES: Record<NegStyle, string> = {
  "B": "blend firmness with flexibility and aim for agreements that feel fair to everyone",
  "C": "focus on harmony, empathy and ensuring people feel heard and supported",
  "A": "push for a result confidently and take the lead in discussions",
  "N": "focus on negotiation, discussion and mutual gain"
};
export const STYLE_ADJECTIVES: Record<NegStyle, string> = {
  "A": "Assertive",
  "N": "Collaborative",
  "B": "Balanced / compromising",
  "C": "Comforting / accommodating"
};
export const STYLE_LOW_PHRASES: Record<NegStyle, string> = {
  "B": "compromising (Balanced)",
  "C": "accommodating (Comforting)",
  "A": "hard-pushing (Assertive)",
  "N": "deal-making (Negotiator / Collaborative)"
};
export const STYLE_TIPS: Record<NegStyle, string[]> = {
  "A": [
    "Pause before responding and ask at least one open question to understand the other side's real concern.",
    "Clearly separate your non-negotiables from areas where you are flexible.",
    "Watch tone and body language so your confidence doesn't feel like pressure."
  ],
  "N": [
    "Summarise the other side's point of view out loud before you propose solutions.",
    "Generate two or three options and invite them to choose or combine.",
    "Set clear limits so collaboration doesn't turn into saying 'yes' to everything."
  ],
  "B": [
    "Clarify your top 1–2 priorities so you don't over-balance and lose what you really need.",
    "When you have enough information, commit to a decision instead of keeping all options open.",
    "Practise saying 'no' or 'not like this' when a deal feels unfair."
  ],
  "C": [
    "Prepare your key ask in advance so you don't soften it too much in the conversation.",
    "Use 'I' statements: 'I need…' instead of only 'Is it okay if…'.",
    "Notice when you are about to give in just to avoid discomfort and pause before agreeing."
  ]
};
