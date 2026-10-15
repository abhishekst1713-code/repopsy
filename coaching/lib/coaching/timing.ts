// lib/coaching/timing.ts
// Timing constants and helper for Coaching: Telling vs Coaching

export const COACHING_PHASE_TIME_LIMIT_SECONDS = 900; // 15-minute shared timer
export const COACHING_GRACE_PERIOD_SECONDS = 30; // 30s grace for network latency
export const COACHING_ATTEMPT_WINDOW_SECONDS = 86400; // 24-hour attempt window

export const COACHING_PHASE_LIMIT_MS =
  (COACHING_PHASE_TIME_LIMIT_SECONDS + COACHING_GRACE_PERIOD_SECONDS) * 1000;
export const COACHING_ATTEMPT_WINDOW_MS =
  COACHING_ATTEMPT_WINDOW_SECONDS * 1000;
