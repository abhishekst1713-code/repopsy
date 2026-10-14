"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/Header";
import { LiveBackground } from "@/components/ui/LiveBackground";
import { NEGOTIATION_TIME_LIMIT_SECONDS } from "@/lib/attemptStatus";
import styles from "./page.module.css";

export type SituationAnswer = "A" | "B" | "C" | "D";

export interface SituationItem {
  id: number;
  title: string;
  text: string;
  options: Record<SituationAnswer, string>;
}

interface TestClientProps {
  id: string;
  status: "not_started" | "in_progress" | "completed" | "expired";
  startedAt: string | null;
  initialAnswers: Record<string, SituationAnswer>;
  situations: SituationItem[];
  user?: { name?: string | null; email?: string | null };
  isExisting?: boolean;
}

const OPTION_KEYS: SituationAnswer[] = ["A", "B", "C", "D"];

export function TestClient({
  id,
  status: initialStatus,
  startedAt: initialStartedAt,
  initialAnswers,
  situations,
  user,
}: TestClientProps) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [startedAt, setStartedAt] = useState<string | null>(initialStartedAt);
  const [answers, setAnswers] = useState<Record<number, SituationAnswer>>(() => {
    const map: Record<number, SituationAnswer> = {};
    if (initialAnswers && typeof initialAnswers === "object") {
      for (const [k, v] of Object.entries(initialAnswers)) {
        const num = Number(k);
        if (num >= 1 && num <= 12 && ["A", "B", "C", "D"].includes(v)) {
          map[num] = v as SituationAnswer;
        }
      }
    }
    return map;
  });

  // Resume index: first unanswered situation or 0
  const [currentIndex, setCurrentIndex] = useState(() => {
    for (let i = 0; i < situations.length; i++) {
      const sitId = situations[i].id;
      if (!answers[sitId]) {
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
      const limitMs = NEGOTIATION_TIME_LIMIT_SECONDS * 1000;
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

  // Persist answers to server (debounced)
  const saveAnswersToServer = useCallback(
    async (nextAnswers: Record<number, SituationAnswer>) => {
      try {
        setSaveStatus("saving");
        setErrorMessage(null);

        const res = await fetch(`/api/negotiation/${id}/answers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: nextAnswers }),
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

  // Handle option selection
  const handleSelectOption = useCallback(
    (letter: SituationAnswer) => {
      if (status !== "in_progress" || isTimeExpired || isSubmitting) return;

      const currentSituation = situations[currentIndex];
      if (!currentSituation) return;

      const nextAnswers = { ...answers, [currentSituation.id]: letter };
      setAnswers(nextAnswers);

      // Debounced server save
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        saveAnswersToServer(nextAnswers);
      }, 500);

      // Auto-advance 650ms after choosing
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
      }
      autoAdvanceTimerRef.current = setTimeout(() => {
        if (currentIndex < situations.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        }
      }, 650);
    },
    [status, isTimeExpired, isSubmitting, situations, currentIndex, answers, saveAnswersToServer]
  );

  // Start exercise
  const handleStart = async () => {
    try {
      setIsStarting(true);
      setErrorMessage(null);
      const res = await fetch(`/api/negotiation/${id}/start`, {
        method: "POST",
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

    // Check all 12 answered
    const answeredCount = Object.keys(answers).length;
    if (answeredCount < situations.length) {
      setErrorMessage(`Please answer all ${situations.length} situations before submitting.`);
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      const res = await fetch(`/api/negotiation/${id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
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

  // Keyboard navigation: A-D / 1-4, ArrowLeft, ArrowRight
  useEffect(() => {
    if (status !== "in_progress" || isTimeExpired || isSubmitting) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't capture keyboard shortcuts if user is in an input or textarea
      if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      const key = e.key.toUpperCase();

      if (key === "A" || key === "1") {
        e.preventDefault();
        handleSelectOption("A");
      } else if (key === "B" || key === "2") {
        e.preventDefault();
        handleSelectOption("B");
      } else if (key === "C" || key === "3") {
        e.preventDefault();
        handleSelectOption("C");
      } else if (key === "D" || key === "4") {
        e.preventDefault();
        handleSelectOption("D");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (currentIndex > 0) {
          setCurrentIndex((prev) => prev - 1);
        }
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        const currentSit = situations[currentIndex];
        // Next blocked until answered
        if (currentSit && answers[currentSit.id] && currentIndex < situations.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [status, isTimeExpired, isSubmitting, currentIndex, situations, answers, handleSelectOption]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
    };
  }, []);

  // Format timer MM:SS
  const formatTimer = (seconds: number | null) => {
    if (seconds == null) return "10:00";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const isTimerWarning = timeRemainingSeconds != null && timeRemainingSeconds <= 60;
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === situations.length;

  const currentSituation = situations[currentIndex];
  const currentAnswer = currentSituation ? answers[currentSituation.id] : undefined;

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
              The 10-minute time limit for this Negotiation Style exercise has expired.
              Under official exercise guidelines, expired sessions cannot be scored.
            </p>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
              <Link href="/dashboard" className="btn btn-secondary">
                ← Return to dashboard
              </Link>
              <Link href="/terms" className="btn btn-primary">
                Take a new exercise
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
            <span className={styles.situationBadge}>12 situations · 10 minutes</span>
            <h1 className={styles.instructionsTitle}>Negotiation Style</h1>

            <div className={styles.instructionsList}>
              <div className={styles.instructionItem}>
                <div className={styles.instructionIcon}>1</div>
                <div>
                  <strong>Real negotiation scenarios:</strong> Each situation describes a real negotiation. Choose the action you would actually take.
                </div>
              </div>

              <div className={styles.instructionItem}>
                <div className={styles.instructionIcon}>2</div>
                <div>
                  <strong>No right or wrong answers:</strong> Choose the option that reflects your natural behaviour and instinct, not what seems &quot;ideal&quot;.
                </div>
              </div>

              <div className={styles.instructionItem}>
                <div className={styles.instructionIcon}>3</div>
                <div>
                  <strong>Time limit:</strong> You have 10 minutes to complete all 12 situations. An on-screen timer will keep track of your time.
                </div>
              </div>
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
                {isStarting ? "Starting exercise…" : "Begin exercise →"}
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
        {/* ================= LEFT CARD (Situation + Options) ================= */}
        <div className={styles.situationCard}>
          <div className={styles.situationHeader}>
            <span className={styles.situationBadge}>
              Situation {currentIndex + 1} of {situations.length}
            </span>

            <div className={styles.keyboardHint}>
              <span>Keys</span>
              <kbd className={styles.keyKbd}>A</kbd>
              <kbd className={styles.keyKbd}>B</kbd>
              <kbd className={styles.keyKbd}>C</kbd>
              <kbd className={styles.keyKbd}>D</kbd>
              <span style={{ margin: "0 2px" }}>or</span>
              <kbd className={styles.keyKbd}>1</kbd>–<kbd className={styles.keyKbd}>4</kbd>
            </div>
          </div>

          <p className={styles.situationText}>
            {currentSituation?.text}
          </p>

          {/* Options taking natural height, scrolling inside the card only if needed */}
          <div className={styles.optionsScrollArea}>
            {OPTION_KEYS.map((letter) => {
              const optionText = currentSituation?.options[letter];
              const isSelected = currentAnswer === letter;

              return (
                <button
                  key={letter}
                  type="button"
                  className={`${styles.optionCard} ${isSelected ? styles.optionCardSelected : ""}`}
                  onClick={() => handleSelectOption(letter)}
                >
                  <span className={styles.optionLetterBadge}>{letter}</span>
                  <span className={styles.optionCardText}>{optionText}</span>
                </button>
              );
            })}
          </div>

          {/* Footer Bar */}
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
                  if (currentAnswer && currentIndex < situations.length - 1) {
                    setCurrentIndex((prev) => prev + 1);
                  }
                }}
                disabled={!currentAnswer || currentIndex === situations.length - 1}
                style={{ padding: "8px 16px", fontSize: "13px" }}
                title={!currentAnswer ? "Choose an option to continue" : "Next situation"}
              >
                Next →
              </button>
            </div>

            <div className={styles.statusNotice}>
              {saveStatus === "saving" && <span>Saving response…</span>}
              {saveStatus === "saved" && (
                <span className={styles.statusNoticeSuccess}>✓ Response recorded</span>
              )}
              {errorMessage && (
                <span className={styles.statusNoticeError}>{errorMessage}</span>
              )}
            </div>
          </div>
        </div>

        {/* ================= RIGHT SIDEBAR (Sticky 320px) ================= */}
        <aside className={styles.sidebarSticky}>
          <div className={styles.sidebarCard}>
            {/* 10-Minute Countdown */}
            <div className={`${styles.timerBox} ${isTimerWarning ? styles.timerRed : ""}`}>
              <div className={styles.timerLabel}>Time Remaining</div>
              <div className={styles.timerValue}>{formatTimer(timeRemainingSeconds)}</div>
            </div>

            {/* Progress */}
            <div className={styles.progressSection}>
              <div className={styles.progressLabelRow}>
                <span>Progress</span>
                <span style={{ fontFamily: "var(--font-data)" }}>
                  {answeredCount} / {situations.length}
                </span>
              </div>
              <div className={styles.progressBarTrack}>
                <div
                  className={styles.progressBarFill}
                  style={{ width: `${(answeredCount / situations.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Navigator: 12 cells (4x3 grid) */}
            <div>
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "#64748b",
                  marginBottom: "10px",
                  fontFamily: "var(--font-data)",
                }}
              >
                Situation Navigator
              </div>

              <div className={styles.navigatorGrid}>
                {situations.map((sit, idx) => {
                  const isCurrent = idx === currentIndex;
                  const isAnswered = Boolean(answers[sit.id]);

                  let cellClass = styles.navCell;
                  if (isAnswered) cellClass += ` ${styles.navCellAnswered}`;
                  if (isCurrent) cellClass += ` ${styles.navCellCurrent}`;

                  return (
                    <button
                      key={sit.id}
                      type="button"
                      className={cellClass}
                      onClick={() => setCurrentIndex(idx)}
                      aria-label={`Jump to situation ${sit.id}`}
                    >
                      {sit.id}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Legend */}
            <div className={styles.legendRow}>
              <div className={styles.legendItem}>
                <span className={styles.legendDotCurrent} />
                <span>Current</span>
              </div>
              <div className={styles.legendItem}>
                <span className={styles.legendDotAnswered} />
                <span>Answered</span>
              </div>
              <div className={styles.legendItem}>
                <span className={styles.legendDotEmpty} />
                <span>Unanswered</span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="button"
              className={styles.submitBtn}
              onClick={handleSubmit}
              disabled={!allAnswered || isSubmitting}
            >
              {isSubmitting
                ? "Calculating your style…"
                : allAnswered
                ? "See my negotiation style →"
                : `Answer all 12 to finish (${answeredCount}/12)`}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
