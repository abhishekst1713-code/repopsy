// Conflict Resolution — scoring key, copied verbatim from the original api/score.php ($mapping). SERVER ONLY.
// (The original's browser code used a different mapping that does not match the statements; the server version is used, as decided.)
import "server-only";

export type ConflictIntention = "Competing" | "Collaborating" | "Avoiding" | "Accommodating" | "Compromising";

// Order matters: it is the column order of the original scoring table.
export const CONFLICT_ORDER: ConflictIntention[] = ["Competing", "Collaborating", "Avoiding", "Accommodating", "Compromising"];

// Statement numbers per intention; the position in each list is the row of the original scoring table.
export const CONFLICT_MAPPING: Record<ConflictIntention, [number, number, number]> = {
  Competing: [1, 5, 7],
  Collaborating: [4, 9, 12],
  Avoiding: [6, 10, 15],
  Accommodating: [3, 11, 14],
  Compromising: [2, 8, 13],
};
