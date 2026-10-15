export const CONFLICT_TIME_LIMIT_SECONDS = 120; // 2 minutes
export const CONFLICT_GRACE_PERIOD_SECONDS = 30; // 30 seconds grace
export const CONFLICT_LIMIT_MS =
  (CONFLICT_TIME_LIMIT_SECONDS + CONFLICT_GRACE_PERIOD_SECONDS) * 1000;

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
 * now > started_at + 2 minutes + 30 seconds grace;
 * otherwise returns the saved status.
 */
export function getEffectiveStatus(attempt: AttemptLike): AttemptStatus {
  if (attempt.status === "in_progress" && attempt.started_at) {
    const startedTime = new Date(attempt.started_at).getTime();
    if (Date.now() > startedTime + CONFLICT_LIMIT_MS) {
      return "expired";
    }
  }
  return attempt.status as AttemptStatus;
}
