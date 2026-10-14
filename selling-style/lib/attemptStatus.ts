export const ASSESSMENT_TIME_LIMIT_SECONDS = 10 * 60; // 10 minutes
export const ASSESSMENT_GRACE_PERIOD_SECONDS = 30; // 30 seconds grace
export const ASSESSMENT_LIMIT_MS =
  (ASSESSMENT_TIME_LIMIT_SECONDS + ASSESSMENT_GRACE_PERIOD_SECONDS) * 1000;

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
 * now > started_at + 10 minutes + 30 seconds grace;
 * otherwise returns the saved status.
 */
export function getEffectiveStatus(attempt: AttemptLike): AttemptStatus {
  if (attempt.status === "in_progress" && attempt.started_at) {
    const startedTime = new Date(attempt.started_at).getTime();
    if (Date.now() > startedTime + ASSESSMENT_LIMIT_MS) {
      return "expired";
    }
  }
  return attempt.status as AttemptStatus;
}
