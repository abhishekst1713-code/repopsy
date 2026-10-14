// Negotiation Style — answer key ("DOOR worksheet"). Copied verbatim from the original api/score.php. SERVER ONLY.
import "server-only";

export type NegStyle = "B" | "C" | "A" | "N";

// For each situation id: which letter sits in worksheet column 1, 2, 3, 4.
export const ROW_COLUMNS: Record<number, ["A"|"B"|"C"|"D","A"|"B"|"C"|"D","A"|"B"|"C"|"D","A"|"B"|"C"|"D"]> = {
  "1": [
    "B",
    "A",
    "C",
    "D"
  ],
  "2": [
    "A",
    "C",
    "D",
    "B"
  ],
  "3": [
    "B",
    "D",
    "A",
    "C"
  ],
  "4": [
    "B",
    "A",
    "D",
    "C"
  ],
  "5": [
    "C",
    "A",
    "D",
    "B"
  ],
  "6": [
    "D",
    "C",
    "B",
    "A"
  ],
  "7": [
    "B",
    "A",
    "C",
    "D"
  ],
  "8": [
    "A",
    "B",
    "D",
    "C"
  ],
  "9": [
    "D",
    "B",
    "C",
    "A"
  ],
  "10": [
    "D",
    "B",
    "A",
    "C"
  ],
  "11": [
    "A",
    "B",
    "C",
    "D"
  ],
  "12": [
    "D",
    "B",
    "C",
    "A"
  ]
};

// Worksheet column index → style. Also the tie-break order (original PHP arsort is stable): B, C, A, N.
export const COLUMN_STYLES: NegStyle[] = [
  "B",
  "C",
  "A",
  "N"
];
