// Influencing Tactics — profile chart scales (one column per tactic), copied verbatim from the original api/questions.php customTicks.
// Items with isSpace are spacers; labels containing "...." are the dotted reference lines of the original paper chart.
// Display data only (safe for the client).
export type Tick = { label: string; val: number | null; isSpace?: boolean };

export const PROFILE_TICKS: Record<string, Tick[]> = {
  "Friendliness": [
    {
      "label": "25+",
      "val": 25
    },
    {
      "label": "24",
      "val": 24
    },
    {
      "label": "23",
      "val": 23
    },
    {
      "label": "22",
      "val": 22
    },
    {
      "label": "21",
      "val": 21
    },
    {
      "label": "20",
      "val": 20
    },
    {
      "label": "19",
      "val": 19
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "18...........................................",
      "val": 18
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "17",
      "val": 17
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "16",
      "val": 16
    },
    {
      "label": "15",
      "val": 15
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "14...........................................",
      "val": 14
    },
    {
      "label": "13",
      "val": 13
    },
    {
      "label": "12",
      "val": 12
    },
    {
      "label": "11",
      "val": 11
    },
    {
      "label": "10",
      "val": 10
    },
    {
      "label": "9",
      "val": 9
    },
    {
      "label": "8",
      "val": 8
    },
    {
      "label": "7",
      "val": 7
    },
    {
      "label": "6",
      "val": 6
    }
  ],
  "Bargaining": [
    {
      "label": "24-25",
      "val": 25
    },
    {
      "label": "22-23",
      "val": 23
    },
    {
      "label": "20-21",
      "val": 21
    },
    {
      "label": "18-19",
      "val": 19
    },
    {
      "label": "16-17",
      "val": 17
    },
    {
      "label": "14-15",
      "val": 15
    },
    {
      "label": "12-13",
      "val": 13
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "................................",
      "val": null
    },
    {
      "label": "11",
      "val": 11
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "10",
      "val": 10
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "9",
      "val": 9
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "................................",
      "val": null
    },
    {
      "label": "8",
      "val": 8
    },
    {
      "label": "7",
      "val": 7
    },
    {
      "label": "6",
      "val": 6
    },
    {
      "label": "5",
      "val": 5
    }
  ],
  "Reason": [
    {
      "label": "20",
      "val": 20
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "19",
      "val": 19
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "18",
      "val": 18
    },
    {
      "label": "17",
      "val": 17
    },
    {
      "label": "16",
      "val": 16
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "15..........................................",
      "val": 15
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "14",
      "val": 14
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "13",
      "val": 13
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "................................",
      "val": null
    },
    {
      "label": "11",
      "val": 11
    },
    {
      "label": "10",
      "val": 10
    },
    {
      "label": "9",
      "val": 9
    },
    {
      "label": "8",
      "val": 8
    },
    {
      "label": "7",
      "val": 7
    },
    {
      "label": "6",
      "val": 6
    },
    {
      "label": "5",
      "val": 5
    },
    {
      "label": "4",
      "val": 4
    }
  ],
  "Assertiveness": [
    {
      "label": "25",
      "val": 25
    },
    {
      "label": "24",
      "val": 24
    },
    {
      "label": "23",
      "val": 23
    },
    {
      "label": "22",
      "val": 22
    },
    {
      "label": "21",
      "val": 21
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "20",
      "val": 20
    },
    {
      "label": "19",
      "val": 19
    },
    {
      "label": "18............................",
      "val": 18
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "17",
      "val": 17
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "16",
      "val": 16
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "15",
      "val": 15
    },
    {
      "label": "................................",
      "val": null
    },
    {
      "label": "14",
      "val": 14
    },
    {
      "label": "13",
      "val": 13
    },
    {
      "label": "12",
      "val": 12
    },
    {
      "label": "11",
      "val": 11
    },
    {
      "label": "10",
      "val": 10
    },
    {
      "label": "9",
      "val": 9
    },
    {
      "label": "8",
      "val": 8
    },
    {
      "label": "7",
      "val": 7
    }
  ],
  "Sanctions": [
    {
      "label": "15+",
      "val": 15
    },
    {
      "label": "14",
      "val": 14
    },
    {
      "label": "13",
      "val": 13
    },
    {
      "label": "12",
      "val": 12
    },
    {
      "label": "11",
      "val": 11
    },
    {
      "label": "10",
      "val": 10
    },
    {
      "label": "9",
      "val": 9
    },
    {
      "label": "8",
      "val": 8
    },
    {
      "label": "................................",
      "val": null
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "7",
      "val": 7
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "6",
      "val": 6
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "................................",
      "val": null
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "5",
      "val": 5
    }
  ],
  "HigherAuthority": [
    {
      "label": "15+",
      "val": 15
    },
    {
      "label": "14",
      "val": 14
    },
    {
      "label": "13",
      "val": 13
    },
    {
      "label": "12",
      "val": 12
    },
    {
      "label": "11",
      "val": 11
    },
    {
      "label": "10",
      "val": 10
    },
    {
      "label": "9",
      "val": 9
    },
    {
      "label": "8",
      "val": 8
    },
    {
      "label": "................................",
      "val": null
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "7",
      "val": 7
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "6",
      "val": 6
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "................................",
      "val": null
    },
    {
      "label": "5",
      "val": 5
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "4",
      "val": 4
    }
  ],
  "Coalition": [
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "10",
      "val": 10
    },
    {
      "label": "9",
      "val": 9
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "8",
      "val": 8
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "7",
      "val": 7
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "6.............",
      "val": 6
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "5",
      "val": 5
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "4",
      "val": 4
    },
    {
      "label": "................................",
      "val": null
    },
    {
      "label": "3",
      "val": 3
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "",
      "val": null,
      "isSpace": true
    },
    {
      "label": "2",
      "val": 2
    }
  ]
};
