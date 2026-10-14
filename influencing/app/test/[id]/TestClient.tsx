"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/Header";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { LiveBackground } from "@/components/ui/LiveBackground";
import { INFLUENCING_TIME_LIMIT_SECONDS } from "@/lib/attemptStatus";

const RATING_OPTIONS: { val: number; label: string }[] = [
  { val: 5, label: "Almost Always" },
  { val: 4, label: "Frequently" },
  { val: 3, label: "Occasionally" },
  { val: 2, label: "Seldom" },
  { val: 1, label: "Never" },
];

interface TestClientProps {
  id: string;
  status: "not_started" | "in_progress" | "completed" | "expired";
  startedAt: string | null;
  initialAnswers: {
    I?: number[];
    II?: number[];
  };
  statements: string[];
  user?: { name?: string | null; email?: string | null };
  isExisting?: boolean;
}

export function TestClient({
  id,
  status: initialStatus,
  startedAt: initialStartedAt,
  initialAnswers,
  statements,
  user,
  isExisting = false,
}: TestClientProps) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [startedAt, setStartedAt] = useState<string | null>(initialStartedAt);

  // Store answers as index -> rating (1..5)
  const [answersI, setAnswersI] = useState<Record<number, number>>(() => {
    const map: Record<number, number> = {};
    if (Array.isArray(initialAnswers?.I)) {
      initialAnswers.I.forEach((v, idx) => {
        if (v >= 1 && v <= 5) map[idx] = v;
      });
    }
    return map;
  });

  const [answersII, setAnswersII] = useState<Record<number, number>>(() => {
    const map: Record<number, number> = {};
    if (Array.isArray(initialAnswers?.II)) {
      initialAnswers.II.forEach((v, idx) => {
        if (v >= 1 && v <= 5) map[idx] = v;
      });
    }
    return map;
  });

  const [currentIndex, setCurrentIndex] = useState(() => {
    // Resume at the first statement where both columns are not set
    for (let i = 0; i < statements.length; i++) {
      const vI = initialAnswers?.I?.[i];
      const vII = initialAnswers?.II?.[i];
      if (!vI || !vII) {
        return i;
      }
    }
    return 0;
  });

  // Track which column is the next keyboard target
  const keyTargetRef = useRef<"I" | "II">("I");

  useEffect(() => {
    // When switching statements, default keyTarget to I if unset, otherwise II if unset
    if (!answersI[currentIndex]) {
      keyTargetRef.current = "I";
    } else if (!answersII[currentIndex]) {
      keyTargetRef.current = "II";
    } else {
      keyTargetRef.current = "I";
    }
  }, [currentIndex, answersI, answersII]);

  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number | null>(null);
  const [isTimeExpired, setIsTimeExpired] = useState(initialStatus === "expired");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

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

  // Timer computation based strictly on server's startedAt (INFLUENCING_TIME_LIMIT_SECONDS)
  useEffect(() => {
    if (!startedAt || status !== "in_progress") return;

    const calcRemaining = () => {
      const startTimeMs = new Date(startedAt).getTime();
      const limitMs = INFLUENCING_TIME_LIMIT_SECONDS * 1000;
      const elapsedMs = Date.now() - startTimeMs;
      const leftSec = Math.max(0, Math.floor((limitMs - elapsedMs) / 1000));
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
        setIsTimeExpired(true);
        setStatus("expired");
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [startedAt, status]);

  // Persist answers to server (debounced)
  const saveAnswersToServer = useCallback(
    async (nextI: Record<number, number>, nextII: Record<number, number>) => {
      try {
        setIsSaving(true);
        setSaveError(null);

        const arrI = Array.from({ length: 33 }, (_, i) => nextI[i] || 0);
        const arrII = Array.from({ length: 33 }, (_, i) => nextII[i] || 0);

        const res = await fetch(`/api/influencing/${id}/answers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: { I: arrI, II: arrII } }),
        });

        if (res.status === 403) {
          const data = await res.json();
          if (data.expired) {
            setIsTimeExpired(true);
            setStatus("expired");
          }
        } else if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setSaveError(data.error || "Could not save your answers. Will retry.");
        }
      } catch {
        setSaveError("Network error. Your answers are saved locally.");
      } finally {
        setIsSaving(false);
      }
    },
    [id]
  );

  // Handle rating selection
  const handleSelectRating = useCallback(
    (col: "I" | "II", val: number) => {
      if (status !== "in_progress" || isTimeExpired) return;

      const nextI = col === "I" ? { ...answersI, [currentIndex]: val } : answersI;
      const nextII = col === "II" ? { ...answersII, [currentIndex]: val } : answersII;

      if (col === "I") setAnswersI(nextI);
      if (col === "II") setAnswersII(nextII);

      // Debounce saving
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        saveAnswersToServer(nextI, nextII);
      }, 400);

      // Check if both columns are now set for this statement
      const bothAnswered = Boolean(nextI[currentIndex] && nextII[currentIndex]);
      if (bothAnswered && currentIndex < statements.length - 1) {
        if (autoAdvanceTimerRef.current) {
          clearTimeout(autoAdvanceTimerRef.current);
        }
        autoAdvanceTimerRef.current = setTimeout(() => {
          setCurrentIndex((prev) => Math.min(statements.length - 1, prev + 1));
        }, 650);
      }
    },
    [answersI, answersII, currentIndex, isTimeExpired, saveAnswersToServer, statements.length, status]
  );

  // Keyboard navigation: 1-5 sets Column I then Column II; arrows navigate
  useEffect(() => {
    if (status !== "in_progress" || isTimeExpired) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;

      const numVal = parseInt(e.key, 10);
      if (numVal >= 1 && numVal <= 5) {
        e.preventDefault();
        const targetCol = keyTargetRef.current;
        handleSelectRating(targetCol, numVal);
        // Toggle target to the other column
        keyTargetRef.current = targetCol === "I" ? "II" : "I";
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        setCurrentIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        // Next is blocked until both are answered
        const isCurrentBothAnswered = Boolean(answersI[currentIndex] && answersII[currentIndex]);
        if (isCurrentBothAnswered) {
          setCurrentIndex((prev) => Math.min(statements.length - 1, prev + 1));
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [answersI, answersII, currentIndex, handleSelectRating, isTimeExpired, statements.length, status]);

  // Start exercise action
  const handleStartTest = async () => {
    try {
      setIsSubmitting(true);
      const res = await fetch(`/api/influencing/${id}/start`, {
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

  // Submit exercise action
  const handleSubmitTest = async () => {
    try {
      setIsSubmitting(true);
      const arrI = Array.from({ length: 33 }, (_, i) => answersI[i] || 0);
      const arrII = Array.from({ length: 33 }, (_, i) => answersII[i] || 0);

      const res = await fetch(`/api/influencing/${id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: { I: arrI, II: arrII } }),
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
            borderRadius: 14,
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
            The 5-minute server time limit expired for this attempt. Your responses were not scored. You can begin a fresh exercise at any time.
          </p>
          <Link href="/terms" className="btn btn-primary" style={{ padding: "12px 28px" }}>
            Start a new exercise →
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
              style={{ padding: "40px 36px", background: "rgba(255, 255, 255, 0.94)", borderRadius: 16 }}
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
                33 statements · 5 minutes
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
                      Rate each statement twice
                    </div>
                    <div style={{ fontSize: "13px", color: "#6080a0", lineHeight: 1.55 }}>
                      For each statement, rate how often you do this when you first try to influence a colleague (Column I) and how often you do it if the colleague resists (Column II).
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
                      Rating scale
                    </div>
                    <div style={{ fontSize: "13px", color: "#6080a0", lineHeight: 1.55 }}>
                      5 = Almost Always, 4 = Frequently, 3 = Occasionally, 2 = Seldom, 1 = Never.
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
                      5-minute timer
                    </div>
                    <div style={{ fontSize: "13px", color: "#6080a0", lineHeight: 1.55 }}>
                      You have 5 minutes to complete all 33 statements. When finished, your influencing profile and full psychometric report are generated immediately.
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
                  {isSubmitting ? "Starting exercise…" : "Begin exercise →"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Active Test Screen
  const currentStatementText = statements[currentIndex] || "";
  const currentStatementNumber = currentIndex + 1;
  const currentValI = answersI[currentIndex];
  const currentValII = answersII[currentIndex];
  const isCurrentBothAnswered = Boolean(currentValI && currentValII);

  // Count answered statements (both columns rated)
  let totalAnswered = 0;
  for (let i = 0; i < statements.length; i++) {
    if (answersI[i] && answersII[i]) {
      totalAnswered++;
    }
  }
  const isAllAnswered = totalAnswered === 33;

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
              Influencing Tactics
            </div>
            <div className="mono" style={{ fontSize: "10px", color: "var(--b300)", marginTop: "1px" }}>
              Statement {currentStatementNumber} of 33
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
          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: "6px 12px", fontSize: "11px", color: "#fff", borderColor: "rgba(255,255,255,0.2)" }}
            onClick={() => setMobileNavOpen(true)}
          >
            Overview ({totalAnswered}/33)
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(6, 18, 40, 0.7)",
            zIndex: 999,
            display: "flex",
            justifyContent: "flex-end",
          }}
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            style={{
              width: "320px",
              maxWidth: "85%",
              background: "#fff",
              height: "100%",
              padding: "24px 20px",
              overflowY: "auto",
              boxShadow: "-4px 0 20px rgba(0,0,0,0.2)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div style={{ fontWeight: 700, fontSize: 16, color: "var(--b900)" }}>Statements Navigator</div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6, marginBottom: 20 }}>
              {statements.map((_, idx) => {
                const ans = Boolean(answersI[idx] && answersII[idx]);
                const partial = Boolean((answersI[idx] && !answersII[idx]) || (!answersI[idx] && answersII[idx]));
                const isCurr = idx === currentIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setMobileNavOpen(false);
                    }}
                    style={{
                      height: 38,
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 600,
                      fontFamily: "IBM Plex Mono, monospace",
                      border: isCurr
                        ? "2px solid #1a56db"
                        : ans
                        ? "1px solid #1a56db"
                        : partial
                        ? "1px dashed #3b82f6"
                        : "1px solid #e2e8f0",
                      background: isCurr ? "#eff6ff" : ans ? "#1a56db" : partial ? "#f0f9ff" : "#fff",
                      color: isCurr ? "#1a56db" : ans ? "#fff" : "#64748b",
                      cursor: "pointer",
                    }}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {isAllAnswered && (
              <button
                type="button"
                onClick={handleSubmitTest}
                disabled={isSubmitting}
                className="btn btn-primary"
                style={{ width: "100%", padding: "12px", fontSize: 14 }}
              >
                {isSubmitting ? "Scoring…" : "See my influencing profile →"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Two-Column Container (Desktop) */}
      <main className="test-main-container">
        {/* Left Column: Question Card */}
        <div className="test-question-card ob-glass">
          {/* Header info */}
          <div className="test-question-header" style={{ marginBottom: "16px" }}>
            <div style={{ flex: 1 }}>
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
                Statement {currentStatementNumber} of 33
              </span>
              <p
                style={{
                  fontSize: "18px",
                  lineHeight: 1.5,
                  fontWeight: 600,
                  color: "var(--b900)",
                  marginTop: "8px",
                  marginBottom: 0,
                }}
              >
                {currentStatementText}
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
                marginTop: "6px",
                alignSelf: "flex-start",
              }}
            >
              Shortcuts: <strong>1–5</strong> to rate · <strong>←</strong> / <strong>→</strong> to navigate
            </div>
          </div>

          {/* TWO Rating Groups Side by Side (Stacks below 900px) */}
          <div
            style={{
              flex: "1 1 auto",
              minHeight: 0,
              overflowY: "auto",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "16px",
              marginBottom: "16px",
              paddingRight: "2px",
            }}
          >
            {/* Column I: First Attempt */}
            <div
              style={{
                background: "#f8fafc",
                border: "1.5px solid #e2e8f0",
                borderRadius: "12px",
                padding: "16px 18px",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <div style={{ marginBottom: "6px" }}>
                <div
                  className="mono"
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    color: "var(--b600)",
                    textTransform: "uppercase",
                    letterSpacing: ".1em",
                  }}
                >
                  Column I
                </div>
                <div
                  style={{
                    fontSize: "14.5px",
                    fontWeight: 700,
                    color: "var(--b900)",
                  }}
                >
                  When you first try
                </div>
              </div>

              {RATING_OPTIONS.map((opt) => {
                const isSelected = currentValI === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => handleSelectRating("I", opt.val)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      padding: "10px 14px",
                      borderRadius: "8px",
                      border: isSelected ? "2px solid #1a56db" : "1.5px solid #cbd5e1",
                      background: isSelected ? "#eff6ff" : "#ffffff",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                      textAlign: "left",
                      boxShadow: isSelected ? "0 2px 8px rgba(26, 86, 219, 0.15)" : "none",
                    }}
                  >
                    <div
                      className="mono"
                      style={{
                        width: "24px",
                        height: "24px",
                        borderRadius: "6px",
                        display: "grid",
                        placeItems: "center",
                        fontSize: "12px",
                        fontWeight: 700,
                        background: isSelected ? "#1a56db" : "#f1f5f9",
                        color: isSelected ? "#ffffff" : "#475569",
                        border: isSelected ? "none" : "1px solid #cbd5e1",
                        flexShrink: 0,
                      }}
                    >
                      {opt.val}
                    </div>
                    <span
                      style={{
                        fontSize: "13px",
                        fontWeight: isSelected ? 700 : 500,
                        color: isSelected ? "#1e3a8a" : "#334155",
                      }}
                    >
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Column II: When Colleague Resists */}
            <div
              style={{
                background: "#f8fafc",
                border: "1.5px solid #e2e8f0",
                borderRadius: "12px",
                padding: "16px 18px",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <div style={{ marginBottom: "6px" }}>
                <div
                  className="mono"
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    color: "var(--b600)",
                    textTransform: "uppercase",
                    letterSpacing: ".1em",
                  }}
                >
                  Column II
                </div>
                <div
                  style={{
                    fontSize: "14.5px",
                    fontWeight: 700,
                    color: "var(--b900)",
                  }}
                >
                  If your colleague resists
                </div>
              </div>

              {RATING_OPTIONS.map((opt) => {
                const isSelected = currentValII === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => handleSelectRating("II", opt.val)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      padding: "10px 14px",
                      borderRadius: "8px",
                      border: isSelected ? "2px solid #1a56db" : "1.5px solid #cbd5e1",
                      background: isSelected ? "#eff6ff" : "#ffffff",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                      textAlign: "left",
                      boxShadow: isSelected ? "0 2px 8px rgba(26, 86, 219, 0.15)" : "none",
                    }}
                  >
                    <div
                      className="mono"
                      style={{
                        width: "24px",
                        height: "24px",
                        borderRadius: "6px",
                        display: "grid",
                        placeItems: "center",
                        fontSize: "12px",
                        fontWeight: 700,
                        background: isSelected ? "#1a56db" : "#f1f5f9",
                        color: isSelected ? "#ffffff" : "#475569",
                        border: isSelected ? "none" : "1px solid #cbd5e1",
                        flexShrink: 0,
                      }}
                    >
                      {opt.val}
                    </div>
                    <span
                      style={{
                        fontSize: "13px",
                        fontWeight: isSelected ? 700 : 500,
                        color: isSelected ? "#1e3a8a" : "#334155",
                      }}
                    >
                      {opt.label}
                    </span>
                  </button>
                );
              })}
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
              onClick={() => setCurrentIndex((prev) => Math.min(statements.length - 1, prev + 1))}
              disabled={currentIndex === statements.length - 1 || !isCurrentBothAnswered}
            >
              Next →
            </button>
          </div>
        </div>

        {/* Right Column: 320px Sticky Sidebar (Desktop only) */}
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
            {/* 5-min Timer */}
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
                <span className="mono" style={{ fontWeight: 600, color: "var(--b900)" }}>
                  {totalAnswered} / 33
                </span>
              </div>
              <div
                style={{
                  height: 6,
                  background: "#e2e8f0",
                  borderRadius: 9999,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${(totalAnswered / 33) * 100}%`,
                    background: "var(--b500)",
                    borderRadius: 9999,
                    transition: "width .3s ease",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Card: 33-cell Navigator (6-column grid) */}
          <div
            className="ob-glass"
            style={{
              padding: "18px 18px",
              borderRadius: 14,
              background: "rgba(255, 255, 255, 0.94)",
            }}
          >
            <div
              className="mono"
              style={{
                fontSize: "10px",
                fontWeight: 700,
                color: "#64748b",
                letterSpacing: ".08em",
                textTransform: "uppercase",
                marginBottom: 10,
              }}
            >
              Navigator
            </div>

            {/* 6-column grid of 33 cells */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(6, 1fr)",
                gap: 6,
                marginBottom: 14,
              }}
            >
              {statements.map((_, idx) => {
                const ans = Boolean(answersI[idx] && answersII[idx]);
                const partial = Boolean((answersI[idx] && !answersII[idx]) || (!answersI[idx] && answersII[idx]));
                const isCurr = idx === currentIndex;

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    style={{
                      height: 38,
                      width: "100%",
                      borderRadius: 6,
                      fontSize: 11.5,
                      fontWeight: 600,
                      fontFamily: "IBM Plex Mono, monospace",
                      border: isCurr
                        ? "2px solid #1a56db"
                        : ans
                        ? "1px solid #1a56db"
                        : partial
                        ? "1.5px dashed #3b82f6"
                        : "1px solid #cbd5e1",
                      background: isCurr ? "#eff6ff" : ans ? "#1a56db" : partial ? "#f0f9ff" : "#ffffff",
                      color: isCurr ? "#1a56db" : ans ? "#ffffff" : "#64748b",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div
              style={{
                display: "flex",
                gap: 12,
                fontSize: 10.5,
                color: "#64748b",
                borderTop: "1px solid #e2e8f0",
                paddingTop: 10,
                marginBottom: isAllAnswered ? 14 : 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 2,
                    background: "#1a56db",
                    display: "inline-block",
                  }}
                />
                <span>Answered</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 2,
                    border: "2px solid #1a56db",
                    background: "#eff6ff",
                    display: "inline-block",
                  }}
                />
                <span>Current</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 2,
                    border: "1px solid #cbd5e1",
                    background: "#fff",
                    display: "inline-block",
                  }}
                />
                <span>Unanswered</span>
              </div>
            </div>

            {/* Complete button */}
            {isAllAnswered && (
              <button
                type="button"
                onClick={handleSubmitTest}
                disabled={isSubmitting}
                className="btn btn-primary"
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                {isSubmitting ? "Scoring…" : "See my influencing profile →"}
              </button>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}
