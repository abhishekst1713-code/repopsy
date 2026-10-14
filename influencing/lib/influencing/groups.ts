// Influencing Tactics — which statement numbers (1-based) belong to which tactic.
// Copied verbatim from the original api/score.php. SERVER ONLY.
import "server-only";

export type TacticKey = "Friendliness" | "Bargaining" | "Reason" | "Assertiveness" | "Sanctions" | "HigherAuthority" | "Coalition";

// Order matters: ties for highest / lowest go to the tactic that comes first in this order (original behaviour).
export const TACTIC_ORDER: TacticKey[] = [
  "Friendliness",
  "Bargaining",
  "Reason",
  "Assertiveness",
  "Sanctions",
  "HigherAuthority",
  "Coalition"
];

export const TACTIC_GROUPS: Record<TacticKey, number[]> = {
  "Friendliness": [
    2,
    6,
    12,
    16,
    20,
    22
  ],
  "Bargaining": [
    5,
    10,
    19,
    27,
    30
  ],
  "Reason": [
    3,
    18,
    23,
    31
  ],
  "Assertiveness": [
    4,
    9,
    17,
    21,
    28,
    32,
    33
  ],
  "Sanctions": [
    7,
    13,
    15,
    25,
    29
  ],
  "HigherAuthority": [
    8,
    11,
    14,
    26
  ],
  "Coalition": [
    1,
    24
  ]
};

export const TACTIC_LABELS: Record<TacticKey, string> = { Friendliness: "Friendliness", Bargaining: "Bargaining", Reason: "Reason", Assertiveness: "Assertiveness", Sanctions: "Sanctions", HigherAuthority: "Higher Authority", Coalition: "Coalition" };
