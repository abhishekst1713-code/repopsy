export const DECISION_TIME_LIMIT_SECONDS = 600; // 10 minutes
export const DECISION_GRACE_SECONDS = 30; // 30s grace
export const DECISION_SERVER_LIMIT_SECONDS = DECISION_TIME_LIMIT_SECONDS + DECISION_GRACE_SECONDS; // 630 seconds
export const DECISION_SERVER_LIMIT_MS = DECISION_SERVER_LIMIT_SECONDS * 1000;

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
 * now > started_at + 10m 30s (DECISION_SERVER_LIMIT_MS);
 * otherwise returns the saved status.
 */
export function getEffectiveStatus(attempt: AttemptLike): AttemptStatus {
  if (attempt.status === "in_progress" && attempt.started_at) {
    const startedTime = new Date(attempt.started_at).getTime();
    if (Date.now() > startedTime + DECISION_SERVER_LIMIT_MS) {
      return "expired";
    }
  }
  return attempt.status as AttemptStatus;
}
