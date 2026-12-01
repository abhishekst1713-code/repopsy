"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/Header";
import { LiveBackground } from "@/components/ui/LiveBackground";
import { CONFLICT_TIME_LIMIT_SECONDS } from "@/lib/attemptStatus";
import styles from "./page.module.css";

export interface StatementItem {
  id: number;
  text: string;
}

interface TestClientProps {
  id: string;
  status: "not_started" | "in_progress" | "completed" | "expired";
  startedAt: string | null;
  initialResponses: Record<string | number, number>;
  statements: StatementItem[];
  user?: { name?: string | null; email?: string | null };
  isExisting?: boolean;
}

export function TestClient({
  id,
  status: initialStatus,
  startedAt: initialStartedAt,
  initialResponses,
  statements,
  user,
}: TestClientProps) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [startedAt, setStartedAt] = useState<string | null>(initialStartedAt);

  // Responses map: statement id -> rating (1 to 5)
  const [responses, setResponses] = useState<Record<number, number>>(() => {
    const map: Record<number, number> = {};
    if (initialResponses && typeof initialResponses === "object") {
      for (const [k, v] of Object.entries(initialResponses)) {
        const num = Number(k);
        const rating = Number(v);
        if (num >= 1 && num <= 15 && rating >= 1 && rating <= 5) {
          map[num] = rating;
        }
      }
    }
    return map;
  });

  // Resume index: first unanswered statement or 0
  const [currentIndex, setCurrentIndex] = useState(() => {
    for (let i = 0; i < statements.length; i++) {
      const qId = statements[i].id;
      if (responses[qId] === undefined) {
        return i;
      }
    }
    return 0;
  });

  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number | null>(null);
  const [isTimeExpired, setIsTimeExpired] = useState(initialStatus === "expired");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [unansweredWarning, setUnansweredWarning] = useState(false);

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoAdvanceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Online / Offline listener
  useEffect(() => {
    const handleOnline = () => {
      setErrorMessage((prev) => (prev?.includes("offline") ? null : prev));
    };
    const handleOffline = () => {
      setErrorMessage("Network connection lost. Your responses are stored locally.");
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Timer computation based on startedAt
  useEffect(() => {
    if (!startedAt || status !== "in_progress") return;

    const calcRemaining = () => {
      const startTimeMs = new Date(startedAt).getTime();
      const limitMs = CONFLICT_TIME_LIMIT_SECONDS * 1000;
      const elapsedMs = Date.now() - startTimeMs;
      const leftSec = Math.max(0, Math.floor((limitMs - elapsedMs) / 1000));
      return leftSec;
    };

    const initial = calcRemaining();
    setTimeRemainingSeconds(initial);

    if (initial <= 0) {
      setIsTimeExpired(true);
      setStatus("expired");
      return;
    }

    const interval = setInterval(() => {
      const remaining = calcRemaining();
      setTimeRemainingSeconds(remaining);
      if (remaining <= 0) {
        setIsTimeExpired(true);
        setStatus("expired");
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [startedAt, status]);

  // Persist responses to server (debounced)
  const saveAnswersToServer = useCallback(
    async (nextResponses: Record<number, number>) => {
      try {
        setSaveStatus("saving");
        setErrorMessage(null);

        const res = await fetch(`/api/conflict/${id}/answers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answers: nextResponses,
          }),
        });

        if (res.status === 403) {
          const data = await res.json().catch(() => ({}));
          if (data.expired) {
            setIsTimeExpired(true);
            setStatus("expired");
          }
        } else if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setErrorMessage(data.error || "Failed to sync responses. Retrying on next action.");
          setSaveStatus("error");
        } else {
          setSaveStatus("saved");
        }
      } catch {
        setErrorMessage("Network error. Your choices are saved in browser memory.");
        setSaveStatus("error");
      }
    },
    [id]
  );

  // Handle rating answer (1 to 5)
  const handleSelectAnswer = useCallback(
    (value: number) => {
      if (status !== "in_progress" || isTimeExpired || isSubmitting) return;

      const currentStatement = statements[currentIndex];
      if (!currentStatement) return;

      const nextResponses = { ...responses, [currentStatement.id]: value };
      setResponses(nextResponses);
      setUnansweredWarning(false);

      // Debounced server save
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        saveAnswersToServer(nextResponses);
      }, 500);

      // Auto-advance 500ms after choosing
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
      }
      autoAdvanceTimerRef.current = setTimeout(() => {
        if (currentIndex < statements.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        }
      }, 500);
    },
    [status, isTimeExpired, isSubmitting, statements, currentIndex, responses, saveAnswersToServer]
  );

  // Start exercise
  const handleStart = async () => {
    try {
      setIsStarting(true);
      setErrorMessage(null);
      const res = await fetch(`/api/conflict/${id}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to start exercise.");
      }
      if (data.redirectUrl) {
        router.push(data.redirectUrl);
        return;
      }
      if (data.expired) {
        setIsTimeExpired(true);
        setStatus("expired");
        return;
      }
      setStartedAt(data.started_at);
      setStatus("in_progress");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not begin exercise.";
      setErrorMessage(msg);
    } finally {
      setIsStarting(false);
    }
  };

  // Submit exercise
  const handleSubmit = async () => {
    if (isSubmitting || isTimeExpired) return;

    const answeredCount = Object.keys(responses).length;
    if (answeredCount < statements.length) {
      setErrorMessage(`Please rate all ${statements.length} statements before viewing your result.`);
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      const res = await fetch(`/api/conflict/${id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: responses,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit exercise.");
      }

      if (data.redirectUrl) {
        router.push(data.redirectUrl);
      } else {
        router.push(`/result/${id}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error submitting exercise.";
      setErrorMessage(msg);
      setIsSubmitting(false);
    }
  };

  // Keyboard navigation: 1–5 to rate, Arrows navigate
  useEffect(() => {
    if (status !== "in_progress" || isTimeExpired || isSubmitting) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      const keyNum = parseInt(e.key, 10);
      if (!isNaN(keyNum) && keyNum >= 1 && keyNum <= 5) {
        e.preventDefault();
        handleSelectAnswer(keyNum);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (currentIndex > 0) {
          setCurrentIndex((prev) => prev - 1);
        }
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        const currentStmt = statements[currentIndex];
        if (currentStmt && responses[currentStmt.id] !== undefined && currentIndex < statements.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [status, isTimeExpired, isSubmitting, currentIndex, statements, responses, handleSelectAnswer]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
    };
  }, []);

  // Format timer MM:SS
  const formatTimer = (seconds: number | null) => {
    if (seconds == null) return "02:00";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // Red in the last 30 s
  const isTimerWarning = timeRemainingSeconds != null && timeRemainingSeconds <= 30;
  const answeredCount = Object.keys(responses).length;
  const allAnswered = answeredCount === statements.length;

  const currentStatement = statements[currentIndex];
  const currentAnswer = currentStatement ? responses[currentStatement.id] : undefined;

  // 1. EXPIRED SCREEN
  if (status === "expired" || isTimeExpired) {
    return (
      <div className={styles.testContainer}>
        <Header user={user} />
        <div className={styles.expiredContainer}>
          <div className={styles.expiredCard}>
            <div className={styles.expiredIcon}>⏳</div>
            <h1 className={styles.expiredTitle}>Time limit exceeded</h1>
            <p className={styles.expiredText}>
              The 2-minute time limit for this exercise has expired. Under official guidelines, expired sessions cannot be scored.
            </p>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
              <Link href="/dashboard" className="btn btn-secondary">
                ← Return to dashboard
              </Link>
              <Link href="/terms" className="btn btn-primary">
                Start a new exercise
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. INSTRUCTIONS SCREEN
  if (status === "not_started") {
    return (
      <div className={styles.testContainer}>
        <Header user={user} />
        <div className={styles.instructionsContainer}>
          <div className={styles.instructionsCard}>
            <span className={styles.situationBadge}>15 statements · 2 minutes</span>
            <h1 className={styles.instructionsTitle}>Conflict Resolution</h1>

            <p style={{ fontSize: "15px", color: "#334155", lineHeight: 1.6, marginBottom: "20px" }}>
              Read each statement and rate how often it describes you when you disagree with your team members.
            </p>

            <div className={styles.instructionsScaleBox}>
              <span>⚖</span>
              <span>1 = Rarely &nbsp;·&nbsp; 5 = Always</span>
            </div>

            {errorMessage && (
              <div
                style={{
                  background: "#fef2f2",
                  border: "1px solid #fecdd3",
                  color: "#be123c",
                  padding: "12px 16px",
                  borderRadius: "8px",
                  fontSize: "13.5px",
                  marginBottom: "20px",
                }}
              >
                {errorMessage}
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Link href="/dashboard" className="btn btn-secondary">
                ← Dashboard
              </Link>

              <button
                type="button"
                className="btn btn-primary"
                onClick={handleStart}
                disabled={isStarting}
                style={{ padding: "12px 32px", fontSize: "15px" }}
              >
                {isStarting ? "Starting exercise…" : "Begin →"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. MAIN TEST SCREEN
  return (
    <div className={styles.testContainer}>
      <LiveBackground />
      <Header
        user={user}
        extraRight={
          <Link
            href="/dashboard"
            className="btn btn-ghost"
            style={{
              padding: "6px 14px",
              fontSize: "12px",
              color: "#fff",
              borderColor: "rgba(255,255,255,0.25)",
            }}
          >
            ← Exit to dashboard
          </Link>
        }
      />

      <div className={styles.mainLayout}>
        {/* ================= LEFT CARD (Statement + 5 Rating Buttons) ================= */}
        <div className={styles.situationCard}>
          <div className={styles.situationHeader}>
            <span className={styles.situationBadge}>
              Statement {currentIndex + 1} of {statements.length}
            </span>
            <div className={styles.keyboardHint}>
              Press <span className={styles.keyKbd}>1</span>–<span className={styles.keyKbd}>5</span> to rate,{" "}
              <span className={styles.keyKbd}>←</span> <span className={styles.keyKbd}>→</span> navigate
            </div>
          </div>

          {currentStatement && (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <div className={styles.statementText}>
                {currentStatement.text}
              </div>

              {/* 5 Rating buttons: 1, 2, 3, 4, 5 */}
              <div className={styles.ratingButtonsRow}>
                {[1, 2, 3, 4, 5].map((val) => {
                  const isSelected = currentAnswer === val;
                  let subLabel = "";
                  if (val === 1) subLabel = "Rarely";
                  if (val === 5) subLabel = "Always";

                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleSelectAnswer(val)}
                      className={`${styles.ratingButton} ${isSelected ? styles.ratingButtonSelected : ""}`}
                      aria-pressed={isSelected}
                    >
                      <span className={styles.ratingNumber}>{val}</span>
                      <span className={styles.ratingLabel}>{subLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Card footer: previous / next buttons */}
          <div className={styles.cardFooter}>
            <div className={styles.navButtonsGroup}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                disabled={currentIndex === 0}
                style={{ padding: "8px 16px", fontSize: "13px" }}
              >
                ← Previous
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  if (currentAnswer === undefined) {
                    setUnansweredWarning(true);
                    return;
                  }
                  setUnansweredWarning(false);
                  setCurrentIndex((prev) => Math.min(statements.length - 1, prev + 1));
                }}
                disabled={currentIndex === statements.length - 1}
                style={{ padding: "8px 16px", fontSize: "13px" }}
              >
                Next →
              </button>
            </div>

            {/* Unanswered warning */}
            <div>
              {unansweredWarning && (
                <span
                  style={{
                    fontSize: "12.5px",
                    color: "#b45309",
                    background: "#fffbeb",
                    border: "1px solid #fcd34d",
                    borderRadius: "6px",
                    padding: "5px 10px",
                    display: "inline-block",
                    animation: "shake 0.3s ease",
                  }}
                >
                  ⚠ Please rate this statement before moving on.
                </span>
              )}
              {!unansweredWarning && (
                <>
                  {saveStatus === "saving" && (
                    <span className={styles.statusNotice}>Saving ratings…</span>
                  )}
                  {saveStatus === "saved" && (
                    <span className={`${styles.statusNotice} ${styles.statusNoticeSuccess}`}>
                      ✓ Saved
                    </span>
                  )}
                  {saveStatus === "error" && (
                    <span className={`${styles.statusNotice} ${styles.statusNoticeError}`}>
                      ⚠ Sync error
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* ================= RIGHT SIDEBAR (Sticky 320px) ================= */}
        <aside className={styles.sidebarSticky}>
          <div className={styles.sidebarCard}>
            {/* Countdown Timer */}
            <div className={`${styles.timerBox} ${isTimerWarning ? styles.timerRed : ""}`}>
              <div className={styles.timerLabel}>Time remaining</div>
              <div className={styles.timerValue}>
                {formatTimer(timeRemainingSeconds)}
              </div>
            </div>

            {/* Progress Section */}
            <div className={styles.progressSection}>
              <div className={styles.progressLabelRow}>
                <span>Progress</span>
                <span className="mono" style={{ fontSize: "13px", fontWeight: 700, color: "#1d4ed8" }}>
                  {answeredCount} / {statements.length}
                </span>
              </div>
              <div className={styles.progressBarTrack}>
                <div
                  className={styles.progressBarFill}
                  style={{
                    width: `${(answeredCount / statements.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* 15-Cell Navigator (5 x 3 grid) */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <div
                className="mono"
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#64748b",
                  textTransform: "uppercase",
                  letterSpacing: ".06em",
                }}
              >
                Statement navigator
              </div>

              <div className={styles.navigatorGrid}>
                {statements.map((stmt, idx) => {
                  const isCurrent = idx === currentIndex;
                  const isAnswered = responses[stmt.id] !== undefined;

                  let cellClass = styles.navCell;
                  if (isAnswered) cellClass += ` ${styles.navCellAnswered}`;
                  if (isCurrent) cellClass += ` ${styles.navCellCurrent}`;

                  return (
                    <button
                      key={stmt.id}
                      type="button"
                      className={cellClass}
                      onClick={() => setCurrentIndex(idx)}
                      aria-label={`Go to statement ${stmt.id}`}
                    >
                      {stmt.id}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Legend */}
            <div className={styles.legendRow}>
              <div className={styles.legendItem}>
                <div className={styles.legendDotCurrent} />
                <span>Current</span>
              </div>
              <div className={styles.legendItem}>
                <div className={styles.legendDotAnswered} />
                <span>Answered</span>
              </div>
              <div className={styles.legendItem}>
                <div className={styles.legendDotEmpty} />
                <span>Remaining</span>
              </div>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div
                style={{
                  background: "#fef2f2",
                  border: "1px solid #fecdd3",
                  color: "#be123c",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              >
                {errorMessage}
              </div>
            )}

            {/* CTA Button: "See my result" when all 15 answered */}
            <button
              type="button"
              className={styles.submitBtn}
              onClick={handleSubmit}
              disabled={!allAnswered || isSubmitting}
            >
              {isSubmitting ? "Scoring result…" : "See my result"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
