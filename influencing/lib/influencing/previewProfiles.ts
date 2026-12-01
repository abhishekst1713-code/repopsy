// Response sets used by /report/preview and scripts/check-analysis.ts.
//
// These are fabricated answer sheets for testing layout and analysis branches.
// They are never read by the live report, which only ever uses a respondent's
// own stored answers.
import { TACTIC_GROUPS, type TacticKey } from "./groups";

type PerTactic = Partial<Record<TacticKey, number[]>>;

/** Lays per-tactic ratings back onto the 33-statement answer sheet. */
export function build(per: PerTactic, fill = 3): (number | null)[] {
  const out: (number | null)[] = Array(33).fill(fill);
  for (const key of Object.keys(per) as TacticKey[]) {
    const qs = TACTIC_GROUPS[key];
    const vals = per[key]!;
    qs.forEach((q, i) => {
      out[q - 1] = vals[i % vals.length];
    });
  }
  return out;
}

export interface PreviewProfile {
  label: string;
  /** What this set is here to exercise. */
  covers: string;
  I: (number | null)[];
  II: (number | null)[];
}

export const PREVIEW_PROFILES: Record<string, PreviewProfile> = {
  // Reason leads the opening approach; Assertiveness takes over under
  // resistance, with Sanctions and Higher Authority both rising.
  mixed: {
    label: "Reason → Assertiveness, clear escalation",
    covers: "different leading tactics per column; marked shifts; pressure rises",
    I: build({
      Friendliness: [4, 3, 4, 3, 4, 4],
      Bargaining: [2, 2, 3, 2, 3],
      Reason: [5, 5, 4, 5],
      Assertiveness: [2, 3, 4, 4, 1, 3, 3],
      Sanctions: [1, 1, 1, 1, 2],
      HigherAuthority: [2, 1, 2, 3],
      Coalition: [3, 4],
    }),
    II: build({
      Friendliness: [3, 2, 3, 2, 3, 3],
      Bargaining: [3, 3, 4, 3, 3],
      Reason: [4, 4, 4, 4],
      Assertiveness: [4, 4, 5, 5, 3, 4, 4],
      Sanctions: [2, 3, 2, 1, 3],
      HigherAuthority: [4, 3, 3, 4],
      Coalition: [4, 4],
    }),
  },

  // The same tactic leads both columns and little else moves.
  sameLead: {
    label: "Friendliness leads both columns, little movement",
    covers: "same leading tactic in both columns; no material change",
    I: build({
      Friendliness: [5, 4, 5, 4, 5, 5],
      Bargaining: [3, 3, 4, 3, 3],
      Reason: [4, 3, 4, 3],
      Assertiveness: [2, 2, 3, 3, 1, 2, 2],
      Sanctions: [1, 1, 1, 1, 1],
      HigherAuthority: [2, 1, 2, 2],
      Coalition: [3, 3],
    }),
    II: build({
      Friendliness: [5, 4, 5, 4, 5, 4],
      Bargaining: [3, 3, 4, 4, 3],
      Reason: [4, 4, 4, 3],
      Assertiveness: [2, 3, 3, 3, 1, 2, 3],
      Sanctions: [1, 1, 1, 1, 2],
      HigherAuthority: [2, 2, 2, 2],
      Coalition: [3, 4],
    }),
  },

  // Two tactics share the top mean exactly in Column I.
  tied: {
    label: "Exact tie for the leading tactic",
    covers: "tie handling at rank 1 in Column I",
    I: build({
      Friendliness: [4, 4, 4, 4, 4, 4], // mean 4.00
      Bargaining: [2, 2, 3, 2, 2],
      Reason: [4, 4, 4, 4], // mean 4.00
      Assertiveness: [3, 3, 3, 3, 3, 3, 3],
      Sanctions: [1, 1, 2, 1, 1],
      HigherAuthority: [2, 2, 2, 2],
      Coalition: [3, 3],
    }),
    II: build({
      Friendliness: [3, 3, 3, 3, 3, 3],
      Bargaining: [3, 3, 3, 3, 3],
      Reason: [4, 4, 3, 4],
      Assertiveness: [4, 4, 4, 4, 4, 4, 4], // mean 4.00
      Sanctions: [2, 2, 2, 2, 2],
      HigherAuthority: [3, 3, 3, 3],
      Coalition: [4, 4], // mean 4.00 -- ties with Assertiveness
    }),
  },

  // Every tactic within 0.40 of every other: the ranking means very little.
  close: {
    label: "All seven tactics closely matched",
    covers: "weak differentiation; cautions about reading the ranking",
    I: build({
      Friendliness: [3, 3, 4, 3, 3, 3],
      Bargaining: [3, 3, 3, 4, 3],
      Reason: [3, 3, 4, 3],
      Assertiveness: [3, 3, 3, 4, 3, 3, 3],
      Sanctions: [3, 3, 3, 3, 4],
      HigherAuthority: [3, 4, 3, 3],
      Coalition: [3, 4],
    }),
    II: build({
      Friendliness: [3, 4, 3, 3, 3, 3],
      Bargaining: [3, 3, 4, 3, 3],
      Reason: [4, 3, 3, 3],
      Assertiveness: [3, 3, 4, 3, 3, 3, 3],
      Sanctions: [3, 3, 3, 4, 3],
      HigherAuthority: [3, 3, 3, 4],
      Coalition: [4, 3],
    }),
  },

  // A single rating throughout Column I: nothing can be ranked.
  flat: {
    label: "Every Column I statement rated the same",
    covers: "flat column; no profile shape can be described",
    I: Array(33).fill(3),
    II: build({ Assertiveness: [4, 4, 4, 4, 4, 4, 4], Sanctions: [4, 4, 4, 4, 4] }, 3),
  },

  // Column II repeats Column I exactly.
  identical: {
    label: "Column II identical to Column I",
    covers: "no observable change under resistance",
    I: build({
      Friendliness: [4, 3, 4, 3, 4, 4],
      Bargaining: [2, 3, 3, 2, 3],
      Reason: [4, 5, 4, 4],
      Assertiveness: [3, 3, 4, 4, 2, 3, 3],
      Sanctions: [1, 1, 2, 1, 1],
      HigherAuthority: [2, 2, 2, 3],
      Coalition: [3, 3],
    }),
    II: build({
      Friendliness: [4, 3, 4, 3, 4, 4],
      Bargaining: [2, 3, 3, 2, 3],
      Reason: [4, 5, 4, 4],
      Assertiveness: [3, 3, 4, 4, 2, 3, 3],
      Sanctions: [1, 1, 2, 1, 1],
      HigherAuthority: [2, 2, 2, 3],
      Coalition: [3, 3],
    }),
  },

  // One tactic at the ceiling and everything else at the floor.
  narrow: {
    label: "Assertiveness at the ceiling, all else at the floor",
    covers: "maximum spread; thin fallback; concentrated repertoire",
    I: build({
      Friendliness: [1, 1, 1, 1, 1, 1],
      Bargaining: [1, 1, 1, 1, 1],
      Reason: [2, 1, 2, 1],
      Assertiveness: [5, 5, 5, 5, 5, 5, 5],
      Sanctions: [1, 1, 1, 1, 1],
      HigherAuthority: [1, 1, 1, 1],
      Coalition: [1, 1],
    }),
    II: build({
      Friendliness: [1, 1, 1, 1, 1, 1],
      Bargaining: [1, 1, 1, 1, 1],
      Reason: [1, 1, 2, 1],
      Assertiveness: [5, 5, 5, 5, 5, 5, 5],
      Sanctions: [4, 4, 3, 3, 4],
      HigherAuthority: [3, 3, 3, 3],
      Coalition: [1, 1],
    }),
  },

  // Sanctions high enough to drive the coercive-tactic handling.
  sanctions: {
    label: "Sanctions rises sharply under resistance",
    covers: "coercive tactic handled without character judgement; development target redirects to Reason",
    I: build({
      Friendliness: [3, 3, 3, 2, 3, 3],
      Bargaining: [3, 3, 3, 3, 3],
      Reason: [3, 2, 3, 2],
      Assertiveness: [4, 4, 4, 4, 3, 4, 4],
      Sanctions: [2, 2, 3, 2, 2],
      HigherAuthority: [3, 3, 3, 3],
      Coalition: [2, 2],
    }),
    II: build({
      Friendliness: [2, 2, 2, 2, 2, 2],
      Bargaining: [2, 2, 2, 2, 2],
      Reason: [2, 2, 3, 2],
      Assertiveness: [5, 5, 5, 5, 4, 5, 5],
      Sanctions: [4, 5, 4, 3, 4],
      HigherAuthority: [4, 4, 4, 5],
      Coalition: [2, 3],
    }),
  },

  // Coalition leads on mean rating -- something the stored raw-total scoring
  // can never surface, because Coalition maxes out at 10.
  coalitionLead: {
    label: "Coalition leads on mean rating",
    covers: "a 2-statement tactic can lead the ranking; low-resolution caveats appear",
    I: build({
      Friendliness: [3, 3, 3, 3, 3, 3],
      Bargaining: [2, 2, 2, 2, 2],
      Reason: [4, 4, 3, 4],
      Assertiveness: [2, 2, 2, 2, 2, 2, 2],
      Sanctions: [1, 1, 1, 1, 1],
      HigherAuthority: [3, 3, 3, 3],
      Coalition: [5, 5],
    }),
    II: build({
      Friendliness: [3, 3, 3, 3, 3, 3],
      Bargaining: [3, 3, 3, 3, 3],
      Reason: [4, 4, 4, 4],
      Assertiveness: [3, 3, 3, 3, 3, 3, 3],
      Sanctions: [1, 2, 1, 1, 1],
      HigherAuthority: [4, 4, 4, 4],
      Coalition: [5, 4],
    }),
  },

  // Gaps in both columns: the report must exclude them, not treat them as zero.
  missing: {
    label: "Four ratings missing across the two columns",
    covers: "missing-data handling; means taken over answered statements only",
    I: (() => {
      const base = build({
        Friendliness: [4, 4, 4, 3, 4, 4],
        Bargaining: [3, 3, 3, 2, 3],
        Reason: [4, 4, 4, 4],
        Assertiveness: [3, 3, 3, 3, 2, 3, 3],
        Sanctions: [1, 1, 1, 1, 1],
        HigherAuthority: [2, 2, 2, 2],
        Coalition: [3, 3],
      });
      base[1] = null; // Q2, Friendliness
      base[17] = null; // Q18, Reason
      return base;
    })(),
    II: (() => {
      const base = build({
        Friendliness: [3, 3, 3, 3, 3, 3],
        Bargaining: [3, 3, 3, 3, 3],
        Reason: [4, 4, 4, 4],
        Assertiveness: [4, 4, 4, 4, 3, 4, 4],
        Sanctions: [2, 2, 2, 2, 2],
        HigherAuthority: [3, 3, 3, 3],
        Coalition: [3, 3],
      });
      base[0] = null; // Q1, Coalition -- halves the evidence for a 2-item tactic
      base[32] = null; // Q33, Assertiveness
      return base;
    })(),
  },
};
