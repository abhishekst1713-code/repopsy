// My Selling Style — answer key: for each scenario (index 0–11), which style each option counts toward.
// Copied verbatim from the original api/_common.php selling_score_key(). SERVER ONLY — never send to the browser.
import "server-only";

export type SellingStyleKey = "AM" | "AD" | "ADV" | "SA";

// Tie-break order used by the original (PHP 8 arsort is stable): AM, AD, ADV, SA.
export const SELLING_STYLE_ORDER: SellingStyleKey[] = ["AM", "AD", "ADV", "SA"];

export const SELLING_SCORE_KEY: Record<"A" | "B" | "C" | "D", SellingStyleKey>[] = [
  {
    "A": "AD",
    "B": "ADV",
    "C": "SA",
    "D": "AM"
  },
  {
    "A": "AM",
    "B": "SA",
    "C": "AD",
    "D": "ADV"
  },
  {
    "A": "AM",
    "B": "ADV",
    "C": "AD",
    "D": "SA"
  },
  {
    "A": "ADV",
    "B": "AM",
    "C": "AD",
    "D": "SA"
  },
  {
    "A": "AM",
    "B": "AD",
    "C": "SA",
    "D": "ADV"
  },
  {
    "A": "AM",
    "B": "SA",
    "C": "ADV",
    "D": "AD"
  },
  {
    "A": "ADV",
    "B": "SA",
    "C": "AD",
    "D": "AM"
  },
  {
    "A": "SA",
    "B": "ADV",
    "C": "AD",
    "D": "AM"
  },
  {
    "A": "AD",
    "B": "AM",
    "C": "SA",
    "D": "ADV"
  },
  {
    "A": "AM",
    "B": "ADV",
    "C": "AD",
    "D": "SA"
  },
  {
    "A": "AD",
    "B": "SA",
    "C": "ADV",
    "D": "AM"
  },
  {
    "A": "AD",
    "B": "SA",
    "C": "AM",
    "D": "ADV"
  }
];
