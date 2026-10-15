import { COACHING_ATTEMPT_WINDOW_MS } from "@/lib/coaching/timing";

export type AttemptStatus =
  | "not_started"
  | "in_progress"
  | "completed"
  | "expired";

export interface AttemptLike {
  status: AttemptStatus | string;
  started_at?: string | null;
}

/**
 * Returns "expired" when status is "in_progress" and
 * now > started_at + COACHING_ATTEMPT_WINDOW_SECONDS (86400s).
 * Running out of the 15-minute number exercise does NOT expire the attempt;
 * the participant proceeds to the case studies.
 */
export function getEffectiveStatus(attempt: AttemptLike): AttemptStatus {
  if (attempt.status === "in_progress" && attempt.started_at) {
    const startedTime = new Date(attempt.started_at).getTime();
    if (Date.now() > startedTime + COACHING_ATTEMPT_WINDOW_MS) {
      return "expired";
    }
  }
  return attempt.status as AttemptStatus;
}
