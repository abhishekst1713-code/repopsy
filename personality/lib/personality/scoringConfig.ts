// How Do Others Perceive You? — scoring tables copied verbatim from the original api/score.php. SERVER ONLY.
// A = Dominant, B = Reserved, C = Social.
import "server-only";

export type Cat = "A" | "B" | "C";
export type Band = { score: number; value: number };

// Raw score → percentage lookup (linear interpolation between rows), highest row first.
export const BANDS: Record<Cat, Band[]> = {
  "A": [
    {
      "score": 19,
      "value": 100
    },
    {
      "score": 17,
      "value": 80
    },
    {
      "score": 16,
      "value": 70
    },
    {
      "score": 15,
      "value": 60
    },
    {
      "score": 12,
      "value": 40
    },
    {
      "score": 10,
      "value": 20
    },
    {
      "score": 7,
      "value": 10
    },
    {
      "score": 5,
      "value": 5
    },
    {
      "score": 3,
      "value": 0
    }
  ],
  "B": [
    {
      "score": 19,
      "value": 100
    },
    {
      "score": 17,
      "value": 70
    },
    {
      "score": 15,
      "value": 50
    },
    {
      "score": 13,
      "value": 30
    },
    {
      "score": 10,
      "value": 10
    },
    {
      "score": 5,
      "value": 0
    }
  ],
  "C": [
    {
      "score": 14,
      "value": 100
    },
    {
      "score": 12,
      "value": 70
    },
    {
      "score": 11,
      "value": 60
    },
    {
      "score": 10,
      "value": 50
    },
    {
      "score": 8,
      "value": 30
    },
    {
      "score": 6,
      "value": 10
    },
    {
      "score": 3,
      "value": 0
    }
  ]
};

// Which statement ids count toward each category (an "Agree" adds 1).
export const PART_II_MAP: Record<Cat, number[]> = {
  "A": [
    1,
    5,
    9,
    10,
    12,
    13,
    15,
    17,
    18,
    21,
    22,
    24,
    28,
    32,
    36,
    39,
    42,
    46,
    47,
    49,
    53,
    56,
    58,
    60,
    63,
    65,
    66,
    67,
    69,
    71
  ],
  "B": [
    3,
    4,
    7,
    11,
    20,
    23,
    26,
    29,
    30,
    33,
    34,
    35,
    38,
    40,
    41,
    43,
    48,
    57,
    59,
    64,
    70,
    72,
    73
  ],
  "C": [
    2,
    6,
    8,
    14,
    16,
    19,
    25,
    27,
    31,
    37,
    44,
    45,
    50,
    51,
    52,
    54,
    55,
    61,
    62,
    68
  ]
};

export const CAT_NAMES: Record<Cat, string> = {
  "A": "Dominant",
  "B": "Reserved",
  "C": "Social"
};
