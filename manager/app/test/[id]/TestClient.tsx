"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/Header";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { LiveBackground } from "@/components/ui/LiveBackground";

interface TestClientProps {
  id: string;
  status: "not_started" | "in_progress" | "completed" | "expired";
  startedAt: string | null;
  initialAnswers: Record<string, number>;
  pairs: ReadonlyArray<readonly [string, string]>;
  user?: { name?: string | null; email?: string | null; };
  isExisting?: boolean;
}

export function TestClient({
  id,
  status: initialStatus,
  startedAt: initialStartedAt,
  initialAnswers,
  pairs,
  user,
  isExisting = false,
}: TestClientProps) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [startedAt, setStartedAt] = useState<string | null>(initialStartedAt);
  const [answers, setAnswers] = useState<Record<string, number>>(initialAnswers || {});
  const [currentIndex, setCurrentIndex] = useState(() => {
    // Resume at the first unanswered question if in progress
    for (let i = 0; i < pairs.length; i++) {
      if (!initialAnswers[String(i + 1)]) {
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

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoAdvanceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Timer computation based strictly on server's startedAt
  useEffect(() => {
    if (!startedAt || status !== "in_progress") return;

    const calcRemaining = () => {
      const startTimeMs = new Date(startedAt).getTime();
      const thirtyMinutesMs = 30 * 60 * 1000;
      const elapsedMs = Date.now() - startTimeMs;
      const leftSec = Math.max(0, Math.floor((thirtyMinutesMs - elapsedMs) / 1000));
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

  // 2. Debounced autosave
  const saveAnswersToServer = useCallback(
    async (currentAnswers: Record<string, number>) => {
      try {
        setIsSaving(true);
        const res = await fetch(`/api/manager/${id}/answers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: currentAnswers }),
        });

        const data = await res.json();
        if (data.expired) {
          setIsTimeExpired(true);
          setStatus("expired");
        } else if (!res.ok) {
          setSaveError(data.error || "Failed to auto-save answers");
        } else {
          setSaveError(null);
        }
      } catch (err: unknown) {
        console.error("Auto-save error:", err);
        setSaveError("Network error while auto-saving");
      } finally {
        setIsSaving(false);
      }
    },
    [id]
  );

  const handleSelectAnswer = useCallback(
    (value: 1 | 2) => {
      const questionNumber = currentIndex + 1;
      const updatedAnswers = {
        ...answers,
        [String(questionNumber)]: value,
      };
      setAnswers(updatedAnswers);

      // Debounced autosave to database
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        saveAnswersToServer(updatedAnswers);
      }, 400);

      // CII-style 650ms auto-advance to next question
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
      }
      if (currentIndex < pairs.length - 1) {
        autoAdvanceTimerRef.current = setTimeout(() => {
          setCurrentIndex((prev) => Math.min(pairs.length - 1, prev + 1));
        }, 650);
      }
    },
    [answers, currentIndex, pairs.length, saveAnswersToServer]
  );

  // 3. Keyboard shortcuts: 1 and 2 select, arrow keys navigate
  useEffect(() => {
    if (status !== "in_progress" || isTimeExpired) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;

      if (e.key === "1") {
        e.preventDefault();
        handleSelectAnswer(1);
      } else if (e.key === "2") {
        e.preventDefault();
        handleSelectAnswer(2);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        setCurrentIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        setCurrentIndex((prev) => Math.min(pairs.length - 1, prev + 1));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [status, isTimeExpired, handleSelectAnswer, pairs.length]);

  // Start test action
  const handleStartTest = async () => {
    try {
      setIsSubmitting(true);
      const res = await fetch(`/api/manager/${id}/start`, {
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
      const res = await fetch(`/api/manager/${id}/submit`, {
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
          <h1 className="serif" style={{ fontSize: 24, fontWeight: 700, color: "var(--b900)", marginBottom: 10 }}>
            Time limit reached
          </h1>
          <p style={{ fontSize: 13.5, color: "#6080a0", lineHeight: 1.6, marginBottom: 28 }}>
            The 30-minute server time limit expired for this attempt. Your responses were not scored. You can begin a fresh exercise at any time.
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
    const samplePair = pairs[0];
    return (
      <div className="ob-shell" style={{ minHeight: "100vh" }}>
        <LiveBackground />

        {/* Topbar */}
        <Header user={user} />

        <div className="ob-main" style={{ justifyContent: "center", padding: "40px 24px" }}>
          <div style={{ maxWidth: "760px", width: "100%", margin: "0 auto" }}>
            <div className="ob-glass" style={{ padding: "40px 36px", background: "rgba(255, 255, 255, 0.94)" }}>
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
                    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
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
                  letterSpacing: ".14em",
                  textTransform: "uppercase",
                  marginBottom: 8,
                }}
              >
                EXERCISE INSTRUCTIONS
              </div>

              <h1 className="serif" style={{ fontSize: "32px", fontWeight: 700, color: "var(--b900)", marginBottom: 12 }}>
                Managerial Response Exercise
              </h1>
              <p style={{ fontSize: "14px", color: "#6080a0", lineHeight: 1.6, marginBottom: 32 }}>
                Please read the following guidelines carefully before beginning your exercise.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: 20, marginBottom: 36 }}>
                <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
                  <div
                    className="mono"
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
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
                    <div style={{ fontSize: "14px", fontWeight: 700, color: "var(--b900)", marginBottom: 2 }}>
                      64 pairs of statements, 30-minute time limit
                    </div>
                    <div style={{ fontSize: "13px", color: "#6080a0", lineHeight: 1.55 }}>
                      You will be presented with 64 pairs of statements describing managerial behaviors. You have 30 minutes from the moment you click &quot;Begin test&quot;.
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
                  <div
                    className="mono"
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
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
                    <div style={{ fontSize: "14px", fontWeight: 700, color: "var(--b900)", marginBottom: 2 }}>
                      Choose your actual managerial behavior
                    </div>
                    <div style={{ fontSize: "13px", color: "#6080a0", lineHeight: 1.55 }}>
                      For each pair, pick the statement that describes more closely what you actually do in your current managerial role, rather than what you feel you ought to do.
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
                  <div
                    className="mono"
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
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
                    <div style={{ fontSize: "14px", fontWeight: 700, color: "var(--b900)", marginBottom: 2 }}>
                      Trust your immediate response
                    </div>
                    <div style={{ fontSize: "13px", color: "#6080a0", lineHeight: 1.55 }}>
                      Do not overthink your choice. Sometimes both statements apply, sometimes neither seems ideal. In each case, choose the one that feels more characteristic of you at present.
                    </div>
                  </div>
                </div>
              </div>

              {/* Example Item Box */}
              <div
                style={{
                  background: "var(--b50)",
                  border: "1px solid var(--b200)",
                  borderRadius: 12,
                  padding: "20px 22px",
                  marginBottom: 32,
                }}
              >
                <div
                  className="mono"
                  style={{
                    fontSize: "10.5px",
                    fontWeight: 700,
                    color: "var(--b600)",
                    textTransform: "uppercase",
                    letterSpacing: ".08em",
                    marginBottom: 12,
                  }}
                >
                  Example (Item 1 preview)
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div style={{ background: "#fff", padding: "14px", borderRadius: 8, border: "1px solid var(--border)" }}>
                    <div className="mono" style={{ fontSize: "10px", fontWeight: 700, color: "var(--b500)", marginBottom: 4 }}>
                      STATEMENT 1
                    </div>
                    <div style={{ fontSize: "12.5px", color: "#334155", lineHeight: 1.5 }}>
                      {samplePair[0]}
                    </div>
                  </div>
                  <div style={{ background: "#fff", padding: "14px", borderRadius: 8, border: "1px solid var(--border)" }}>
                    <div className="mono" style={{ fontSize: "10px", fontWeight: 700, color: "var(--b500)", marginBottom: 4 }}>
                      STATEMENT 2
                    </div>
                    <div style={{ fontSize: "12.5px", color: "#334155", lineHeight: 1.5 }}>
                      {samplePair[1]}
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

  // Active Test Question Screen
  const currentPair = pairs[currentIndex];
  const currentPairNumber = currentIndex + 1;
  const currentAnswer = answers[String(currentPairNumber)];
  const totalAnswered = Object.keys(answers).filter(
    (k) => answers[k] === 1 || answers[k] === 2
  ).length;
  const isAllAnswered = totalAnswered === 64;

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
            <div style={{ fontSize: "13.5px", fontWeight: 600, color: "#fff", letterSpacing: "-0.01em" }}>
              Managerial Response Exercise
            </div>
            <div className="mono" style={{ fontSize: "10px", color: "var(--b300)", marginTop: "1px" }}>
              Question {currentPairNumber} of 64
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
            {totalAnswered} / 64
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="btn btn-secondary"
            style={{ padding: "5px 12px", fontSize: "11.5px" }}
          >
            Questions ☰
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
          <div className="test-question-header">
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
                Statement Pair #{currentPairNumber}
              </span>
              <h2 className="test-question-title">
                Which statement describes you more closely?
              </h2>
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
              }}
            >
              Shortcuts: <strong>1</strong> or <strong>2</strong> to choose · <strong>←</strong> / <strong>→</strong> to navigate
            </div>
          </div>

          {/* Statement Cards */}
          <div className="opt-list test-opt-list">
            {/* Statement 1 */}
            <div
              className={`opt-row test-opt-row ${currentAnswer === 1 ? "on" : ""}`}
              onClick={() => handleSelectAnswer(1)}
            >
              <div className="opt-mark test-opt-mark">
                {currentAnswer === 1 ? "✓" : "1"}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  className="mono test-opt-label"
                  style={{
                    color: currentAnswer === 1 ? "var(--b600)" : "#64748b",
                  }}
                >
                  Statement 1
                </div>
                <div
                  className="test-opt-text"
                  style={{
                    color: currentAnswer === 1 ? "var(--b900)" : "#1e3050",
                  }}
                >
                  {currentPair[0]}
                </div>
              </div>
            </div>

            {/* Statement 2 */}
            <div
              className={`opt-row test-opt-row ${currentAnswer === 2 ? "on" : ""}`}
              onClick={() => handleSelectAnswer(2)}
            >
              <div className="opt-mark test-opt-mark">
                {currentAnswer === 2 ? "✓" : "2"}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  className="mono test-opt-label"
                  style={{
                    color: currentAnswer === 2 ? "var(--b600)" : "#64748b",
                  }}
                >
                  Statement 2
                </div>
                <div
                  className="test-opt-text"
                  style={{
                    color: currentAnswer === 2 ? "var(--b900)" : "#1e3050",
                  }}
                >
                  {currentPair[1]}
                </div>
              </div>
            </div>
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
              {isSaving && <span style={{ color: "var(--b500)", fontWeight: 500 }}>Saving answer…</span>}
              {saveError && <span style={{ color: "var(--err-text)" }}>⚠ {saveError}</span>}
            </div>

            <button
              type="button"
              className="btn btn-secondary test-nav-btn"
              onClick={() => setCurrentIndex((prev) => Math.min(pairs.length - 1, prev + 1))}
              disabled={currentIndex === pairs.length - 1}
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
            {/* 30-min Timer */}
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
                  {totalAnswered} / 64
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
                    width: `${(totalAnswered / 64) * 100}%`,
                    transition: "width .3s ease",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Card: Questions Navigator 8x8 */}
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
                fontSize: "13px",
                fontWeight: 700,
                color: "var(--b900)",
                marginBottom: 12,
              }}
            >
              Questions
            </div>

            {/* 8x8 Grid */}
            <div className="test-grid-8x8">
              {Array.from({ length: 64 }, (_, idx) => {
                const pairNum = idx + 1;
                const hasAnswer = Boolean(answers[String(pairNum)]);
                const isCurrent = idx === currentIndex;

                return (
                  <button
                    key={pairNum}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className="mono test-grid-cell"
                    title={`Question ${pairNum}`}
                    style={{
                      width: "100%",
                      aspectRatio: "1",
                      height: "auto",
                      borderRadius: 5,
                      fontSize: "11px",
                      fontWeight: 600,
                      display: "grid",
                      placeItems: "center",
                      border: isCurrent
                        ? "2px solid var(--b500)"
                        : hasAnswer
                        ? "1px solid var(--b500)"
                        : "1px solid var(--border)",
                      background: hasAnswer
                        ? "var(--b500)"
                        : isCurrent
                        ? "var(--b50)"
                        : "#ffffff",
                      color: hasAnswer
                        ? "#ffffff"
                        : isCurrent
                        ? "var(--b700)"
                        : "#64748b",
                      transition: "all .12s ease",
                    }}
                  >
                    {pairNum}
                  </button>
                );
              })}
            </div>

            {/* Legend: Answered / Unanswered / Current */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "10.5px",
                color: "#64748b",
                borderTop: "1px solid var(--border)",
                paddingTop: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: "var(--b500)" }} />
                <span>Answered</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: "#ffffff", border: "1px solid var(--border)" }} />
                <span>Unanswered</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: "var(--b50)", border: "1.5px solid var(--b500)" }} />
                <span>Current</span>
              </div>
            </div>

            {/* Calculate my score (only when all 64 answered) */}
            {isAllAnswered && (
              <div style={{ marginTop: 16 }}>
                <button
                  type="button"
                  onClick={handleSubmitTest}
                  disabled={isSubmitting}
                  className="btn btn-primary"
                  style={{
                    width: "100%",
                    padding: "12px",
                    fontSize: "13.5px",
                    fontWeight: 700,
                    opacity: isSubmitting ? 0.75 : 1,
                    cursor: isSubmitting ? "not-allowed" : "pointer",
                  }}
                >
                  {isSubmitting ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 7, justifyContent: "center" }}>
                      <span className="btn-spinner" />
                      <span>Calculating score…</span>
                    </span>
                  ) : (
                    "Calculate my score →"
                  )}
                </button>
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* Mobile Bottom Sheet Modal (<1024px) */}
      {mobileNavOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(6, 18, 40, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "flex-end",
          }}
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            style={{
              width: "100%",
              maxHeight: "80vh",
              overflowY: "auto",
              background: "#ffffff",
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              padding: "24px 20px 36px",
              boxShadow: "0 -8px 30px rgba(0,0,0,0.2)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: 700, color: "var(--b900)" }}>Questions</h3>
                <div className="mono" style={{ fontSize: "11px", color: "#64748b" }}>
                  {totalAnswered} / 64 Answered
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="btn btn-ghost"
                style={{ padding: "6px 12px", fontSize: "12px" }}
              >
                ✕ Close
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(8, 1fr)",
                gap: 6,
                marginBottom: 20,
              }}
            >
              {Array.from({ length: 64 }, (_, idx) => {
                const pairNum = idx + 1;
                const hasAnswer = Boolean(answers[String(pairNum)]);
                const isCurrent = idx === currentIndex;

                return (
                  <button
                    key={pairNum}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setMobileNavOpen(false);
                    }}
                    className="mono"
                    style={{
                      height: 36,
                      borderRadius: 6,
                      fontSize: "12px",
                      fontWeight: 600,
                      display: "grid",
                      placeItems: "center",
                      border: isCurrent
                        ? "2px solid var(--b500)"
                        : hasAnswer
                        ? "1px solid var(--b500)"
                        : "1px solid var(--border)",
                      background: hasAnswer
                        ? "var(--b500)"
                        : isCurrent
                        ? "var(--b50)"
                        : "#ffffff",
                      color: hasAnswer
                        ? "#ffffff"
                        : isCurrent
                        ? "var(--b700)"
                        : "#64748b",
                    }}
                  >
                    {pairNum}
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
                style={{
                  width: "100%",
                  padding: "13px",
                  fontSize: "14px",
                  fontWeight: 700,
                  opacity: isSubmitting ? 0.75 : 1,
                  cursor: isSubmitting ? "not-allowed" : "pointer",
                }}
              >
                {isSubmitting ? (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 7, justifyContent: "center" }}>
                    <span className="btn-spinner" />
                    <span>Calculating score…</span>
                  </span>
                ) : (
                  "Calculate my score →"
                )}
              </button>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
