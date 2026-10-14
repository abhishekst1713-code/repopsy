export const INFLUENCING_TIME_LIMIT_SECONDS = 300; // 5 minutes
export const INFLUENCING_GRACE_PERIOD_SECONDS = 30; // 30 seconds grace
export const INFLUENCING_LIMIT_MS =
  (INFLUENCING_TIME_LIMIT_SECONDS + INFLUENCING_GRACE_PERIOD_SECONDS) * 1000;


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
 * now > started_at + 5 minutes + 30 seconds grace;
 * otherwise returns the saved status.
 */
export function getEffectiveStatus(attempt: AttemptLike): AttemptStatus {
  if (attempt.status === "in_progress" && attempt.started_at) {
    const startedTime = new Date(attempt.started_at).getTime();
    if (Date.now() > startedTime + INFLUENCING_LIMIT_MS) {
      return "expired";
    }
  }
  return attempt.status as AttemptStatus;
}

