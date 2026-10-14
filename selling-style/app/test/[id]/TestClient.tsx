"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/Header";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { LiveBackground } from "@/components/ui/LiveBackground";

export type SellingOption = { l: "A" | "B" | "C" | "D"; t: string };
export type SellingQuestion = { text: string; opts: SellingOption[] };

interface TestClientProps {
  id: string;
  status: "not_started" | "in_progress" | "completed" | "expired";
  startedAt: string | null;
  initialAnswers: Record<string, string>;
  questions: SellingQuestion[];
  user?: { name?: string | null; email?: string | null };
  isExisting?: boolean;
}


export function TestClient({
  id,
  status: initialStatus,
  startedAt: initialStartedAt,
  initialAnswers,
  questions,
  user,
  isExisting = false,
}: TestClientProps) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [startedAt, setStartedAt] = useState<string | null>(initialStartedAt);
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers || {});

  const [currentIndex, setCurrentIndex] = useState(() => {
    // Resume at the first unanswered scenario if in progress
    for (let i = 0; i < questions.length; i++) {
      if (!initialAnswers[String(i)] && !initialAnswers[String(i + 1)]) {
        return i;
      }
    }
    return 0;
  });

  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number | null>(null);
  const [isTimeExpired, setIsTimeExpired] = useState(initialStatus === "expired");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showExistingBanner, setShowExistingBanner] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const saveRequestIdRef = useRef<number>(0);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoAdvanceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Online / Offline listener
  useEffect(() => {
    const handleOnline = () => {
      if (typeof navigator !== "undefined" && navigator.onLine) {
        setSaveError((prev) => (prev?.includes("Network offline") ? null : prev));
      }
    };
    const handleOffline = () => {
      setSaveError("Network offline. Your answers are saved locally.");
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // 1. Timer computation based strictly on server's startedAt (10 minutes)
  useEffect(() => {
    if (!startedAt || status !== "in_progress") return;

    const calcRemaining = () => {
      const startTimeMs = new Date(startedAt).getTime();
      const tenMinutesMs = 10 * 60 * 1000;
      const elapsedMs = Date.now() - startTimeMs;
      const leftSec = Math.max(0, Math.floor((tenMinutesMs - elapsedMs) / 1000));
      return leftSec;
    };

    const initialRemaining = calcRemaining();
    setTimeRemainingSeconds(initialRemaining);

    if (initialRemaining <= 0) {
      setIsTimeExpired(true);
      setStatus("expired");
      return;
    }

    const interval = setInterval(() => {
      const remaining = calcRemaining();
      setTimeRemainingSeconds(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
        setIsTimeExpired(true);
        setStatus("expired");
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [startedAt, status]);

  // 2. Autosave answers to server
  const saveAnswersToServer = useCallback(
    async (currentAnswers: Record<string, string>) => {
      const reqId = ++saveRequestIdRef.current;

      // Show "Network offline" ONLY when navigator.onLine is false or the fetch itself throws
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSaveError("Network offline. Your answers are saved locally.");
        return;
      }

      setIsSaving(true);
      try {
        // Initial attempt (0) + up to 3 retries (1, 2, 3)
        for (let attempt = 0; attempt <= 3; attempt++) {
          if (saveRequestIdRef.current !== reqId) return;

          if (typeof navigator !== "undefined" && !navigator.onLine) {
            setSaveError("Network offline. Your answers are saved locally.");
            return;
          }

          try {
            const res = await fetch(`/api/selling/${id}/answers`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ answers: currentAnswers }),
            });

            if (saveRequestIdRef.current !== reqId) return;

            let data: { expired?: boolean; error?: string } | null = null;
            try {
              data = (await res.json()) as { expired?: boolean; error?: string };
            } catch {
              // Non-JSON response
            }

            // Real reason 1: time limit reached → switch to the "time ran out" screen
            if (
              res.status === 403 ||
              data?.expired ||
              (typeof data?.error === "string" &&
                (data.error.toLowerCase().includes("expired") ||
                  data.error.toLowerCase().includes("time limit")))
            ) {
              setIsTimeExpired(true);
              setStatus("expired");
              setSaveError(null);
              return;
            }

            // Real reason 2: 401 → "Your session ended. Please sign in again."
            if (res.status === 401) {
              setSaveError("Your session ended. Please sign in again.");
              return;
            }

            // Success
            if (res.ok) {
              setSaveError(null);
              return;
            }

            // Real reason 3: other errors → "Your answer could not be saved. Retrying…" and retry 3 times
            setSaveError("Your answer could not be saved. Retrying…");
            if (attempt < 3) {
              await new Promise((resolve) => setTimeout(resolve, 1000));
            }
          } catch (fetchErr) {
            if (saveRequestIdRef.current !== reqId) return;
            console.warn("Autosave fetch threw:", fetchErr);
            // Fetch itself threw → network offline
            setSaveError("Network offline. Your answers are saved locally.");
            return;
          }
        }
      } finally {
        if (saveRequestIdRef.current === reqId) {
          setIsSaving(false);
        }
      }
    },
    [id]
  );

  // 3. Selection handler with 650ms auto-advance
  const handleSelectAnswer = useCallback(
    (letter: "A" | "B" | "C" | "D") => {
      if (status !== "in_progress" || isTimeExpired) return;

      const updatedAnswers = {
        ...answers,
        [String(currentIndex)]: letter,
      };
      setAnswers(updatedAnswers);

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        saveAnswersToServer(updatedAnswers);
      }, 500);

      // Auto-advance after 650ms if not on the last scenario
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
      }
      if (currentIndex < questions.length - 1) {
        autoAdvanceTimerRef.current = setTimeout(() => {
          setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1));
        }, 650);
      }
    },
    [answers, currentIndex, isTimeExpired, questions.length, saveAnswersToServer, status]
  );

  // 4. Keyboard Shortcuts: A/B/C/D or 1/2/3/4, arrow keys
  useEffect(() => {
    if (status !== "in_progress" || isTimeExpired) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;

      const key = e.key.toUpperCase();
      if (key === "A" || key === "1") {
        e.preventDefault();
        handleSelectAnswer("A");
      } else if (key === "B" || key === "2") {
        e.preventDefault();
        handleSelectAnswer("B");
      } else if (key === "C" || key === "3") {
        e.preventDefault();
        handleSelectAnswer("C");
      } else if (key === "D" || key === "4") {
        e.preventDefault();
        handleSelectAnswer("D");
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        setCurrentIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        const currentAns = answers[String(currentIndex)] || answers[String(currentIndex + 1)];
        if (currentAns) {
          setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1));
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [answers, currentIndex, handleSelectAnswer, isTimeExpired, questions.length, status]);

  // Start test action
  const handleStartTest = async () => {
    try {
      setIsSubmitting(true);
      const res = await fetch(`/api/selling/${id}/start`, {
        method: "POST",
      });
      const data = await res.json();
      if (data.expired) {
        setIsTimeExpired(true);
        setStatus("expired");
      } else if (data.redirectUrl) {
        router.push(data.redirectUrl);
      } else if (data.success && data.started_at) {
        setStartedAt(data.started_at);
        setStatus("in_progress");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit test action
  const handleSubmitTest = async () => {
    try {
      setIsSubmitting(true);
      const res = await fetch(`/api/selling/${id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (data.expired) {
        setIsTimeExpired(true);
        setStatus("expired");
      } else if (data.redirectUrl) {
        router.push(data.redirectUrl);
      } else {
        alert(data.error || "Failed to submit exercise.");
      }
    } catch (err) {
      console.error(err);
      alert("Submission error. Please check your network.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Screen: Expired / Time ran out
  if (isTimeExpired || status === "expired") {
    return (
      <div
        className="test-static-bg"
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
        }}
      >
        <div
          className="ob-glass"
          style={{
            maxWidth: 520,
            width: "100%",
            padding: "40px 32px",
            textAlign: "center",
            background: "#fff",
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: "50%",
              background: "#fff1f2",
              border: "1.5px solid #fda4af",
              display: "grid",
              placeItems: "center",
              margin: "0 auto 20px",
              fontSize: 24,
              color: "#E8162B",
            }}
          >
            ⏱
          </div>
          <h1
            className="serif"
            style={{
              fontSize: 24,
              fontWeight: 700,
              color: "var(--b900)",
              marginBottom: 10,
            }}
          >
            Time limit reached
          </h1>
          <p
            style={{
              fontSize: 13.5,
              color: "#6080a0",
              lineHeight: 1.6,
              marginBottom: 28,
            }}
          >
            The 10-minute server time limit expired for this attempt. Your responses were not scored. You can begin a fresh exercise at any time.
          </p>
          <Link href="/terms" className="btn btn-primary" style={{ padding: "12px 28px" }}>
            Start a new test →
          </Link>
        </div>
      </div>
    );
  }

  // Screen: Instructions (not_started)
  if (status === "not_started") {
    return (
      <div className="ob-shell" style={{ minHeight: "100vh" }}>
        <LiveBackground />

        {/* Topbar */}
        <Header user={user} />

        <div className="ob-main" style={{ justifyContent: "center", padding: "40px 24px" }}>
          <div style={{ maxWidth: "760px", width: "100%", margin: "0 auto" }}>
            <div
              className="ob-glass"
              style={{ padding: "40px 36px", background: "rgba(255, 255, 255, 0.94)" }}
            >
              {isExisting && (
                <div
                  style={{
                    background: "#eff6ff",
                    border: "1.5px solid #bfdbfe",
                    color: "#1e40af",
                    padding: "12px 18px",
                    borderRadius: 8,
                    fontSize: "13.5px",
                    fontWeight: 500,
                    marginBottom: 24,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <span style={{ fontSize: "16px" }}>ℹ</span>
                  <span>You already have an exercise in progress. Continue where you left off.</span>
                </div>
              )}

              <div
                className="mono"
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "var(--b500)",
                  letterSpacing: ".12em",
                  textTransform: "uppercase",
                  marginBottom: 8,
                }}
              >
                12 scenarios · 10 minutes
              </div>

              <h1
                className="serif"
                style={{
                  fontSize: "30px",
                  fontWeight: 700,
                  color: "var(--b900)",
                  lineHeight: 1.25,
                  marginBottom: 16,
                }}
              >
                Instructions before you begin
              </h1>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 18,
                  marginBottom: 36,
                }}
              >
                <div style={{ display: "flex", gap: 14 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 6,
                      background: "var(--b50)",
                      border: "1.5px solid var(--b200)",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 12,
                      fontWeight: 700,
                      color: "var(--b600)",
                      flexShrink: 0,
                    }}
                  >
                    01
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: "14px",
                        fontWeight: 700,
                        color: "var(--b900)",
                        marginBottom: 2,
                      }}
                    >
                      Twelve real selling scenarios
                    </div>
                    <div style={{ fontSize: "13px", color: "#6080a0", lineHeight: 1.55 }}>
                      Each scenario describes a real selling situation. Choose the response that is closest to what you would actually do.
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 14 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 6,
                      background: "var(--b50)",
                      border: "1.5px solid var(--b200)",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 12,
                      fontWeight: 700,
                      color: "var(--b600)",
                      flexShrink: 0,
                    }}
                  >
                    02
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: "14px",
                        fontWeight: 700,
                        color: "var(--b900)",
                        marginBottom: 2,
                      }}
                    >
                      React instinctively
                    </div>
                    <div style={{ fontSize: "13px", color: "#6080a0", lineHeight: 1.55 }}>
                      There are no right or wrong answers. React instinctively. Pick what feels most authentic to your real-world selling approach.
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 14 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 6,
                      background: "var(--b50)",
                      border: "1.5px solid var(--b200)",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 12,
                      fontWeight: 700,
                      color: "var(--b600)",
                      flexShrink: 0,
                    }}
                  >
                    03
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: "14px",
                        fontWeight: 700,
                        color: "var(--b900)",
                        marginBottom: 2,
                      }}
                    >
                      10-minute timer
                    </div>
                    <div style={{ fontSize: "13px", color: "#6080a0", lineHeight: 1.55 }}>
                      You have 10 minutes to complete all twelve scenarios. When finished, your selling style profile and full psychometric report are generated immediately.
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  onClick={handleStartTest}
                  disabled={isSubmitting}
                  className="btn btn-primary"
                  style={{ padding: "13px 36px", fontSize: "14px", fontWeight: 700 }}
                >
                  {isSubmitting ? "Starting exercise…" : "Begin test →"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Active Test Screen
  const currentQuestion = questions[currentIndex];
  const currentScenarioNumber = currentIndex + 1;
  const currentAnswer =
    answers[String(currentIndex)] || answers[String(currentScenarioNumber)];

  const answeredIndices = new Set<number>();
  for (let i = 0; i < questions.length; i++) {
    if (answers[String(i)] || answers[String(i + 1)]) {
      answeredIndices.add(i);
    }
  }
  const totalAnswered = answeredIndices.size;
  const isAllAnswered = totalAnswered === 12;

  const formatTimer = (sec: number | null) => {
    if (sec === null) return "--:--";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const isFinalMinute = (timeRemainingSeconds ?? 100) <= 60;

  return (
    <div className="test-static-bg test-page-wrapper">
      {/* Top Header */}
      <header className="topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              background: "#fff",
              borderRadius: 9999,
              padding: "4px 12px",
              display: "inline-flex",
              alignItems: "center",
              boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
            }}
          >
            <InfopaceLogo height={28} />
          </div>
          <div>
            <div
              style={{
                fontSize: "13.5px",
                fontWeight: 600,
                color: "#fff",
                letterSpacing: "-0.01em",
              }}
            >
              My Selling Style
            </div>
            <div className="mono" style={{ fontSize: "10px", color: "var(--b300)", marginTop: "1px" }}>
              Scenario {currentScenarioNumber} of 12
            </div>
          </div>
        </div>

        {/* Compact Bar for Mobile (<1024px) */}
        <div className="mobile-only-header" style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            className="mono"
            style={{
              fontSize: "13px",
              fontWeight: 700,
              color: isFinalMinute ? "#E8162B" : "#fff",
              background: isFinalMinute ? "#fff1f2" : "rgba(255,255,255,0.12)",
              padding: "4px 8px",
              borderRadius: 6,
            }}
          >
            ⏱ {formatTimer(timeRemainingSeconds)}
          </div>
          <div className="mono" style={{ fontSize: "12px", color: "var(--b300)", fontWeight: 600 }}>
            {totalAnswered} / 12
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="btn btn-secondary"
            style={{ padding: "5px 12px", fontSize: "11.5px" }}
          >
            Scenarios ☰
          </button>
        </div>
      </header>

      {/* Note for existing in-progress attempt */}
      {isExisting && showExistingBanner && (
        <div
          style={{
            background: "#eff6ff",
            borderBottom: "1.5px solid #bfdbfe",
            color: "#1e40af",
            padding: "10px 24px",
            fontSize: "13px",
            fontWeight: 500,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            zIndex: 50,
            position: "relative",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: "16px" }}>ℹ</span>
            <span>You already have an exercise in progress. Continue where you left off.</span>
          </div>
          <button
            type="button"
            onClick={() => setShowExistingBanner(false)}
            style={{
              background: "none",
              border: "none",
              color: "#3b82f6",
              cursor: "pointer",
              fontSize: "18px",
              lineHeight: 1,
              padding: "2px 6px",
            }}
            aria-label="Dismiss note"
          >
            ×
          </button>
        </div>
      )}

      {/* Main Two-Column Container (Desktop) */}
      <main className="test-main-container">
        {/* Left Column: Question Card */}
        <div className="test-question-card ob-glass">
          {/* Header info */}
          <div className="test-question-header" style={{ marginBottom: "20px" }}>
            <div>
              <span
                className="mono"
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "var(--b500)",
                  letterSpacing: ".12em",
                  textTransform: "uppercase",
                }}
              >
                Scenario {currentScenarioNumber} of 12
              </span>
              <p className="test-scenario-text">
                {currentQuestion.text}
              </p>
            </div>

            <div
              className="mono"
              style={{
                fontSize: "11px",
                color: "#64748b",
                background: "var(--b50)",
                padding: "4px 10px",
                borderRadius: 6,
                border: "1px solid var(--b200)",
                marginTop: "10px",
                alignSelf: "flex-start",
              }}
            >
              Shortcuts: <strong>A–D</strong> or <strong>1–4</strong> to choose · <strong>←</strong> / <strong>→</strong> to navigate
            </div>
          </div>

          {/* 4 Option Cards A, B, C, D */}
          <div className="opt-list test-opt-list">
            {currentQuestion.opts.map((opt) => {
              const isSelected = currentAnswer === opt.l;
              return (
                <div
                  key={opt.l}
                  className={`opt-row test-opt-row ${isSelected ? "on" : ""}`}
                  onClick={() => handleSelectAnswer(opt.l)}
                >
                  <div className="opt-mark test-opt-mark">
                    {opt.l}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="test-opt-text">
                      {opt.t}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Nav: Previous / Next & Status */}
          <div className="test-nav-footer">
            <button
              type="button"
              className="btn btn-secondary test-nav-btn"
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
            >
              ← Previous
            </button>

            <div style={{ fontSize: "12px", color: "#64748b" }}>
              {isSaving && !saveError && <span style={{ color: "var(--b500)", fontWeight: 500 }}>Saving answer…</span>}
              {saveError && (
                <span style={{ color: "var(--err-text)" }}>
                  <span aria-hidden="true">⚠ </span>
                  <span>{saveError}</span>
                </span>
              )}
            </div>

            <button
              type="button"
              className="btn btn-secondary test-nav-btn"
              onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
              disabled={currentIndex === questions.length - 1 || !currentAnswer}
            >
              Next →
            </button>
          </div>
        </div>

        {/* Right Column: 340px Sticky Sidebar (Desktop only) */}
        <aside className="desktop-test-sidebar">
          {/* Card: Timer & Progress */}
          <div
            className="ob-glass"
            style={{
              padding: "20px 20px",
              borderRadius: 14,
              background: "rgba(255, 255, 255, 0.94)",
            }}
          >
            {/* 10-min Timer */}
            <div style={{ textAlign: "center", marginBottom: 16 }}>
              <div
                className="mono"
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  color: "#64748b",
                  letterSpacing: ".1em",
                  textTransform: "uppercase",
                  marginBottom: 4,
                }}
              >
                Time remaining
              </div>
              <div
                className="mono"
                style={{
                  fontSize: "32px",
                  fontWeight: 700,
                  letterSpacing: ".02em",
                  color: isFinalMinute ? "#E8162B" : "var(--b900)",
                  transition: "color .2s",
                }}
              >
                {formatTimer(timeRemainingSeconds)}
              </div>
            </div>

            {/* Progress counter & thin bar */}
            <div style={{ marginBottom: 4 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "11px",
                  color: "#64748b",
                  marginBottom: 6,
                }}
              >
                <span>Progress</span>
                <span className="mono" style={{ fontWeight: 700, color: "var(--b900)" }}>
                  {totalAnswered} / 12
                </span>
              </div>
              <div
                style={{
                  height: 4,
                  background: "var(--border)",
                  borderRadius: 2,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    background: "var(--b500)",
                    width: `${(totalAnswered / 12) * 100}%`,
                    transition: "width .3s ease",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Card: Scenarios Navigator 4x3 Grid */}
          <div
            className="ob-glass"
            style={{
              padding: "20px 20px",
              borderRadius: 14,
              background: "rgba(255, 255, 255, 0.94)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <span
                className="mono"
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  color: "#64748b",
                  letterSpacing: ".1em",
                  textTransform: "uppercase",
                }}
              >
                Scenarios
              </span>
              <span className="mono" style={{ fontSize: "11px", color: "var(--b600)", fontWeight: 600 }}>
                {totalAnswered} of 12
              </span>
            </div>

            {/* 4 columns x 3 rows grid */}
            <div className="test-nav-grid-4x3">
              {questions.map((_, i) => {
                const isAns = answeredIndices.has(i);
                const isCurr = i === currentIndex;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setCurrentIndex(i)}
                    className={`mono test-nav-cell ${isCurr ? "curr" : isAns ? "ans" : ""}`}
                    title={`Jump to scenario ${i + 1}`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-around",
                fontSize: "10.5px",
                color: "#64748b",
                borderTop: "1px solid var(--border)",
                paddingTop: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 2,
                    background: "var(--b500)",
                    display: "inline-block",
                  }}
                />
                <span>Answered</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 2,
                    background: "#F0F4FC",
                    border: "1.5px solid var(--b500)",
                    display: "inline-block",
                  }}
                />
                <span>Current</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 2,
                    background: "#fff",
                    border: "1px solid var(--border)",
                    display: "inline-block",
                  }}
                />
                <span>Pending</span>
              </div>
            </div>
          </div>

          {/* Submit button: "See my selling style" */}
          {isAllAnswered ? (
            <button
              type="button"
              onClick={handleSubmitTest}
              disabled={isSubmitting}
              className="btn btn-primary"
              style={{
                width: "100%",
                padding: "14px 0",
                fontSize: "14px",
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              {isSubmitting ? "Calculating profile…" : "See my selling style →"}
            </button>
          ) : (
            <div
              style={{
                textAlign: "center",
                fontSize: "11.5px",
                color: "#64748b",
                padding: "8px 0",
              }}
            >
              Answer all 12 scenarios to see your selling style
            </div>
          )}
        </aside>
      </main>

      {/* Mobile Drawer Navigation (<1024px) */}
      {mobileNavOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            background: "rgba(10, 22, 40, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
          }}
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            style={{
              background: "#fff",
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
              padding: "24px 20px 32px",
              maxHeight: "80vh",
              overflowY: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <div>
                <div style={{ fontSize: "16px", fontWeight: 700, color: "var(--b900)" }}>
                  Scenario navigator
                </div>
                <div style={{ fontSize: "12px", color: "#64748b" }}>
                  {totalAnswered} of 12 answered
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                style={{
                  background: "none",
                  border: "none",
                  fontSize: "20px",
                  cursor: "pointer",
                  color: "#64748b",
                }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: 8,
                marginBottom: 20,
              }}
            >
              {questions.map((_, i) => {
                const isAns = answeredIndices.has(i);
                const isCurr = i === currentIndex;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(i);
                      setMobileNavOpen(false);
                    }}
                    className="mono"
                    style={{
                      height: 40,
                      borderRadius: 6,
                      fontSize: "12px",
                      fontWeight: isCurr ? 700 : 500,
                      display: "grid",
                      placeItems: "center",
                      cursor: "pointer",
                      border: isCurr
                        ? "2px solid var(--b500)"
                        : isAns
                        ? "1px solid var(--b400)"
                        : "1px solid var(--border)",
                      background: isCurr
                        ? "#F0F4FC"
                        : isAns
                        ? "var(--b500)"
                        : "#ffffff",
                      color: isCurr
                        ? "var(--b900)"
                        : isAns
                        ? "#ffffff"
                        : "#64748b",
                    }}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>

            {isAllAnswered && (
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  handleSubmitTest();
                }}
                disabled={isSubmitting}
                className="btn btn-primary"
                style={{ width: "100%", padding: "13px 0", fontSize: "14px", fontWeight: 700 }}
              >
                {isSubmitting ? "Calculating profile…" : "See my selling style →"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
