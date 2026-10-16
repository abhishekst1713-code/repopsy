export const STYLE_ATTEMPT_WINDOW_SECONDS = 86400; // 24 hours
export const STYLE_LIMIT_MS = STYLE_ATTEMPT_WINDOW_SECONDS * 1000;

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
 * now > started_at + 24 hours (STYLE_LIMIT_MS);
 * otherwise returns the saved status.
 */
export function getEffectiveStatus(attempt: AttemptLike): AttemptStatus {
  if (attempt.status === "in_progress" && attempt.started_at) {
    const startedTime = new Date(attempt.started_at).getTime();
    if (Date.now() > startedTime + STYLE_LIMIT_MS) {
      return "expired";
    }
  }
  return attempt.status as AttemptStatus;
}
