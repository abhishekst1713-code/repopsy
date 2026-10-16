"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/Header";
import { LiveBackground } from "@/components/ui/LiveBackground";
import {
  STYLE_PAIRS,
  SCALE,
  INSTRUCTIONS,
  QUADRANT_LAYOUT,
  LEARNING_HEADING,
  LEARNING_SECTIONS,
  TEXT_MAX_LENGTH,
  type StyleCode,
  type Scenario,
} from "@/lib/style/content";
import styles from "./page.module.css";

// Flatten scenarios into an array of 8 in order 1..8
const ALL_SCENARIOS: Scenario[] = [
  STYLE_PAIRS[0].scenarios[0], // id: 1 (S1)
  STYLE_PAIRS[0].scenarios[1], // id: 2 (S1)
  STYLE_PAIRS[1].scenarios[0], // id: 3 (S2)
  STYLE_PAIRS[1].scenarios[1], // id: 4 (S2)
  STYLE_PAIRS[2].scenarios[0], // id: 5 (S3)
  STYLE_PAIRS[2].scenarios[1], // id: 6 (S3)
  STYLE_PAIRS[3].scenarios[0], // id: 7 (S4)
  STYLE_PAIRS[3].scenarios[1], // id: 8 (S4)
];

interface InitialAnswersPayload {
  ratings?: Record<string, (number | null)[]>;
  learning?: {
    learn?: string[];
    keep?: string[];
    stop?: string[];
  };
}

interface TestClientProps {
  id: string;
  status: "not_started" | "in_progress" | "completed" | "expired";
  startedAt: string | null;
  initialAnswers: InitialAnswersPayload;
  user?: { name?: string | null; email?: string | null };
  isExisting?: boolean;
}

export function TestClient({
  id,
  status: initialStatus,
  startedAt: initialStartedAt,
  initialAnswers,
  user,
}: TestClientProps) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [, setStartedAt] = useState<string | null>(initialStartedAt);

  // Ratings map: "1".."8" -> [number | null, number | null, number | null]
  const [ratings, setRatings] = useState<Record<string, [number | null, number | null, number | null]>>(() => {
    const map: Record<string, [number | null, number | null, number | null]> = {};
    for (let s = 1; s <= 8; s++) {
      const existing = initialAnswers?.ratings?.[String(s)] ?? initialAnswers?.ratings?.[s];
      if (Array.isArray(existing)) {
        map[String(s)] = [
          typeof existing[0] === "number" && existing[0] >= 1 && existing[0] <= 7 ? existing[0] : null,
          typeof existing[1] === "number" && existing[1] >= 1 && existing[1] <= 7 ? existing[1] : null,
          typeof existing[2] === "number" && existing[2] >= 1 && existing[2] <= 7 ? existing[2] : null,
        ];
      } else {
        map[String(s)] = [null, null, null];
      }
    }
    return map;
  });

  // Learning map
  const [learning, setLearning] = useState<{
    learn: [string, string, string];
    keep: [string, string, string];
    stop: [string, string, string];
  }>(() => {
    const l = initialAnswers?.learning;
    return {
      learn: [l?.learn?.[0] || "", l?.learn?.[1] || "", l?.learn?.[2] || ""],
      keep: [l?.keep?.[0] || "", l?.keep?.[1] || "", l?.keep?.[2] || ""],
      stop: [l?.stop?.[0] || "", l?.stop?.[1] || "", l?.stop?.[2] || ""],
    };
  });

  // Determine starting screen and initial situation index
  const hasAnyAnswers = useMemo(() => {
    return Object.values(ratings).some((triad) => triad.some((r) => r !== null));
  }, [ratings]);

  const [screen, setScreen] = useState<"intro" | "situation" | "learning">(() => {
    if (initialStatus === "in_progress" || hasAnyAnswers) {
      // Check if all 24 statements are answered
      let allAnswered = true;
      for (let s = 1; s <= 8; s++) {
        if (!ratings[String(s)] || ratings[String(s)].some((r) => r === null)) {
          allAnswered = false;
          break;
        }
      }
      if (allAnswered) {
        return "learning";
      }
      return "situation";
    }
    return "intro";
  });

  const [currentSituationIndex, setCurrentSituationIndex] = useState<number>(() => {
    for (let s = 1; s <= 8; s++) {
      const triad = ratings[String(s)];
      if (!triad || triad.some((r) => r === null)) {
        return s - 1;
      }
    }
    return 0;
  });

  const [focusedStatementIndex, setFocusedStatementIndex] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isDirtyRef = useRef(false);

  // Autosave function (debounced 600ms)
  const saveAnswers = useCallback(
    async (
      currentRatings: Record<string, [number | null, number | null, number | null]>,
      currentLearning: typeof learning
    ) => {
      try {
        setSaveStatus("saving");
        const res = await fetch(`/api/style/${id}/answers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answers: {
              ratings: currentRatings,
              learning: currentLearning,
            },
          }),
        });

        if (res.status === 403) {
          const data = await res.json();
          if (data.expired) {
            setStatus("expired");
            return;
          }
        }

        if (!res.ok) {
          throw new Error("Failed to save progress.");
        }

        setSaveStatus("saved");
        isDirtyRef.current = false;
      } catch (err) {
        console.warn("Autosave error:", err);
        setSaveStatus("error");
      }
    },
    [id]
  );

  const triggerDebouncedSave = useCallback(
    (
      newRatings: Record<string, [number | null, number | null, number | null]>,
      newLearning: typeof learning
    ) => {
      isDirtyRef.current = true;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        saveAnswers(newRatings, newLearning);
      }, 600);
    },
    [saveAnswers]
  );

  // Clean up debounce timer
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Compute stats: total rated statements out of 24
  const ratedCount = useMemo(() => {
    let count = 0;
    for (let s = 1; s <= 8; s++) {
      const triad = ratings[String(s)];
      if (triad) {
        for (const r of triad) {
          if (r !== null) count++;
        }
      }
    }
    return count;
  }, [ratings]);

  const allRated = ratedCount === 24;

  // Check which situations are complete (all 3 statements rated)
  const isSituationComplete = useCallback(
    (situationNumber: number): boolean => {
      const triad = ratings[String(situationNumber)];
      return !!triad && triad[0] !== null && triad[1] !== null && triad[2] !== null;
    },
    [ratings]
  );

  // Live mini quadrant scores:
  // S1 = scenario 1 + 2
  // S2 = scenario 3 + 4
  // S3 = scenario 5 + 6
  // S4 = scenario 7 + 8
  const quadrantLiveScores = useMemo(() => {
    const scores: Record<StyleCode, number | null> = {
      S1: null,
      S2: null,
      S3: null,
      S4: null,
    };

    if (isSituationComplete(1) && isSituationComplete(2)) {
      const t1 = ratings["1"];
      const t2 = ratings["2"];
      scores.S1 = (t1[0]! + t1[1]! + t1[2]!) + (t2[0]! + t2[1]! + t2[2]!);
    }

    if (isSituationComplete(3) && isSituationComplete(4)) {
      const t3 = ratings["3"];
      const t4 = ratings["4"];
      scores.S2 = (t3[0]! + t3[1]! + t3[2]!) + (t4[0]! + t4[1]! + t4[2]!);
    }

    if (isSituationComplete(5) && isSituationComplete(6)) {
      const t5 = ratings["5"];
      const t6 = ratings["6"];
      scores.S3 = (t5[0]! + t5[1]! + t5[2]!) + (t6[0]! + t6[1]! + t6[2]!);
    }

    if (isSituationComplete(7) && isSituationComplete(8)) {
      const t7 = ratings["7"];
      const t8 = ratings["8"];
      scores.S4 = (t7[0]! + t7[1]! + t7[2]!) + (t8[0]! + t8[1]! + t8[2]!);
    }

    return scores;
  }, [ratings, isSituationComplete]);

  // Rate a statement
  const handleRateStatement = useCallback(
    (statementIndex: number, ratingValue: number) => {
      const situationNum = currentSituationIndex + 1;
      const sKey = String(situationNum);
      const curTriad = ratings[sKey] ? [...ratings[sKey]] : [null, null, null];
      curTriad[statementIndex] = ratingValue;

      const nextRatings = {
        ...ratings,
        [sKey]: curTriad as [number | null, number | null, number | null],
      };
      setRatings(nextRatings);
      triggerDebouncedSave(nextRatings, learning);

      // If next statement in same situation is not rated, move focus to it
      if (statementIndex < 2 && curTriad[statementIndex + 1] === null) {
        setFocusedStatementIndex(statementIndex + 1);
      }
    },
    [currentSituationIndex, ratings, triggerDebouncedSave, learning]
  );

  // Keyboard navigation on scenario screens: 1–7 rates the focused statement
  useEffect(() => {
    if (screen !== "situation") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if typing in a textarea or input
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === "textarea" || tag === "input") return;

      const key = e.key;
      const num = parseInt(key, 10);
      if (!isNaN(num) && num >= 1 && num <= 7) {
        e.preventDefault();
        handleRateStatement(focusedStatementIndex, num);
      } else if (key === "ArrowDown") {
        e.preventDefault();
        setFocusedStatementIndex((prev) => (prev < 2 ? prev + 1 : prev));
      } else if (key === "ArrowUp") {
        e.preventDefault();
        setFocusedStatementIndex((prev) => (prev > 0 ? prev - 1 : prev));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [screen, focusedStatementIndex, handleRateStatement]);

  // Start exercise from intro
  const handleBegin = async () => {
    setIsStarting(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/style/${id}/start`, {
        method: "POST",
      });
      const data = await res.json();

      if (res.status === 403 && data.expired) {
        setStatus("expired");
        return;
      }

      if (data.redirectUrl) {
        router.push(data.redirectUrl);
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "Failed to start exercise.");
      }

      setStartedAt(data.started_at);
      setStatus("in_progress");
      setScreen("situation");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error starting exercise.";
      setErrorMessage(msg);
    } finally {
      setIsStarting(false);
    }
  };

  // Submit exercise from My Learning screen
  const handleSubmit = async () => {
    if (isSubmitting) return;

    // Check all 9 learning responses filled
    for (const cat of ["learn", "keep", "stop"] as const) {
      for (let i = 0; i < 3; i++) {
        if (!learning[cat][i]?.trim()) {
          setErrorMessage("Please complete all 9 learning reflections before submitting.");
          return;
        }
      }
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch(`/api/style/${id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: {
            ratings,
            learning,
          },
        }),
      });

      const data = await res.json();

      if (res.status === 403 && data.expired) {
        setStatus("expired");
        return;
      }

      if (res.status === 422) {
        setErrorMessage(
          Array.isArray(data.details)
            ? data.details.join(" ")
            : data.error || "Validation failed."
        );
        return;
      }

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
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle learning textarea change
  const handleLearningChange = (
    category: "learn" | "keep" | "stop",
    index: number,
    value: string
  ) => {
    if (value.length > TEXT_MAX_LENGTH) return;
    const nextList = [...learning[category]] as [string, string, string];
    nextList[index] = value;
    const nextLearning = {
      ...learning,
      [category]: nextList,
    };
    setLearning(nextLearning);
    triggerDebouncedSave(ratings, nextLearning);
  };

  // Check if all 9 learning responses are filled
  const allLearningFilled = useMemo(() => {
    for (const cat of ["learn", "keep", "stop"] as const) {
      for (let i = 0; i < 3; i++) {
        if (!learning[cat][i]?.trim()) return false;
      }
    }
    return true;
  }, [learning]);

  // Current scenario object
  const currentScenario = ALL_SCENARIOS[currentSituationIndex];
  const currentSituationNumber = currentSituationIndex + 1;
  const currentTriad = ratings[String(currentSituationNumber)] || [null, null, null];
  const isCurrentSituationRated =
    currentTriad[0] !== null && currentTriad[1] !== null && currentTriad[2] !== null;

  // Render Expired State
  if (status === "expired") {
    return (
      <div className={styles.testContainer}>
        <Header user={user} />
        <main className={styles.mainLayout} style={{ justifyContent: "center", alignItems: "center" }}>
          <div
            className={styles.situationCard}
            style={{ maxWidth: "560px", textAlign: "center", padding: "40px 32px" }}
          >
            <div style={{ fontSize: "40px", marginBottom: "16px" }}>⏳</div>
            <div
              className="mono"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "#e11d48",
                letterSpacing: ".12em",
                textTransform: "uppercase",
                marginBottom: "8px",
              }}
            >
              Session Expired
            </div>
            <h1 className="serif" style={{ fontSize: "24px", color: "#0a1628", marginBottom: "12px" }}>
              Attempt window closed
            </h1>
            <p style={{ fontSize: "14px", color: "#64748b", lineHeight: 1.6, marginBottom: "24px" }}>
              This exercise attempt was started more than 24 hours ago and has expired. You can begin a new attempt at any time from your dashboard.
            </p>
            <Link href="/terms" className="btn btn-primary" style={{ padding: "10px 24px" }}>
              Take new exercise →
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className={styles.testContainer}>
      <LiveBackground />
      <Header
        user={user}
        extraRight={
          <Link
            href="/dashboard"
            className="btn btn-secondary"
            style={{
              padding: "6px 14px",
              fontSize: "11.5px",
              color: "#fff",
              borderColor: "rgba(255,255,255,0.25)",
            }}
          >
            ← Dashboard
          </Link>
        }
      />

      <main className={styles.mainLayout}>
        {/* LEFT CARD */}
        <div className={styles.situationCard}>
          {errorMessage && (
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecdd3",
                borderRadius: "8px",
                padding: "10px 14px",
                fontSize: "12.5px",
                color: "#b91c1c",
                marginBottom: "16px",
              }}
            >
              ⚠️ {errorMessage}
            </div>
          )}

          {/* ================= SCREEN 0: INTRO ================= */}
          {screen === "intro" && (
            <div>
              <div className={styles.introHeader}>
                <div className={styles.introEyebrow}>Psychometric Tool</div>
                <h1 className={styles.introTitle}>Leadership Style &amp; Adaptability</h1>
                <div className={styles.introMeta}>24 statements · 8 situations · no time limit</div>
              </div>

              <div className={styles.instructionsBox}>
                <div className={styles.instructionsTitle}>Instructions</div>
                <ol className={styles.instructionsList}>
                  {INSTRUCTIONS.map((inst, i) => (
                    <li key={i}>{inst}</li>
                  ))}
                  <li>Scores across the four leadership styles (S1 to S4) and the quadrant update as you progress.</li>
                  <li>After rating all 24 statements, you will record your learning points.</li>
                </ol>
              </div>

              {/* 7-point scale legend */}
              <div className={styles.scaleLegendSection}>
                <div className={styles.scaleLegendTitle}>7-Point Rating Scale</div>
                <div className={styles.scaleLegendGrid}>
                  {SCALE.map((s) => (
                    <div key={s.value} className={styles.scaleLegendItem}>
                      <span className={styles.scaleLegendNum}>{s.value}</span>
                      <span className={styles.scaleLegendLabel}>{s.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className={styles.cardFooter} style={{ borderTop: "none", paddingTop: 16 }}>
                <button
                  type="button"
                  onClick={handleBegin}
                  disabled={isStarting}
                  className="btn btn-primary"
                  style={{ padding: "12px 32px", fontSize: "14px", fontWeight: 700 }}
                >
                  {isStarting ? "Beginning exercise…" : "Begin →"}
                </button>
              </div>
            </div>
          )}

          {/* ================= SCREEN 1: SITUATIONS (1 to 8) ================= */}
          {screen === "situation" && currentScenario && (
            <div>
              <div className={styles.situationHeader}>
                <span className={styles.situationBadge}>
                  Situation {currentSituationNumber} of 8
                </span>
                <span className={styles.keyboardHint}>
                  Press <kbd className={styles.keyKbd}>1</kbd>–<kbd className={styles.keyKbd}>7</kbd> to rate focused statement
                </span>
              </div>

              {/* Scenario title (18px, italic/quoted) */}
              <div className={styles.scenarioTitle}>
                &ldquo;{currentScenario.title}&rdquo;
              </div>

              {/* 3 Statements */}
              <div className={styles.statementsContainer}>
                {currentScenario.statements.map((statementText, sIdx) => {
                  const currentVal = currentTriad[sIdx];
                  const isFocused = focusedStatementIndex === sIdx;
                  const isRated = currentVal !== null;

                  return (
                    <div
                      key={sIdx}
                      tabIndex={0}
                      onFocus={() => setFocusedStatementIndex(sIdx)}
                      className={`${styles.statementBlock} ${
                        isFocused ? styles.statementBlockFocused : ""
                      } ${isRated ? styles.statementBlockRated : ""}`}
                    >
                      <div className={styles.statementTopRow}>
                        <div
                          className={`${styles.statementIndex} ${
                            isRated ? styles.statementIndexDone : ""
                          }`}
                        >
                          {isRated ? "✓" : sIdx + 1}
                        </div>
                        <div className={styles.statementText}>{statementText}</div>
                      </div>

                      {/* 7 Buttons row with scale labels */}
                      <div className={styles.statementRatingRow} role="radiogroup" aria-label={`Statement ${sIdx + 1}`}>
                        {SCALE.map((scaleItem) => {
                          const isSelected = currentVal === scaleItem.value;
                          return (
                            <button
                              key={scaleItem.value}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              aria-label={`${scaleItem.value} — ${scaleItem.label}`}
                              onClick={() => {
                                setFocusedStatementIndex(sIdx);
                                handleRateStatement(sIdx, scaleItem.value);
                              }}
                              className={`${styles.ratingBtn} ${
                                isSelected ? styles.ratingBtnSelected : ""
                              }`}
                            >
                              <span className={styles.ratingBtnNum}>{scaleItem.value}</span>
                              <span className={styles.ratingBtnLabel}>{scaleItem.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Footer navigation */}
              <div className={styles.cardFooter}>
                <div className={styles.statusNotice}>
                  {saveStatus === "saving" && <span>Saving…</span>}
                  {saveStatus === "saved" && (
                    <span className={styles.statusNoticeSuccess}>✓ Saved</span>
                  )}
                  {saveStatus === "error" && (
                    <span className={styles.statusNoticeError}>⚠️ Save failed</span>
                  )}
                </div>

                <div className={styles.navButtonsGroup}>
                  {currentSituationIndex > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentSituationIndex((prev) => prev - 1);
                        setFocusedStatementIndex(0);
                      }}
                      className="btn btn-secondary"
                      style={{ padding: "8px 16px", fontSize: "13px" }}
                    >
                      ← Previous
                    </button>
                  )}

                  {currentSituationIndex < 7 ? (
                    <button
                      type="button"
                      disabled={!isCurrentSituationRated}
                      onClick={() => {
                        if (isCurrentSituationRated) {
                          setCurrentSituationIndex((prev) => prev + 1);
                          setFocusedStatementIndex(0);
                        }
                      }}
                      className="btn btn-primary"
                      style={{
                        padding: "8px 20px",
                        fontSize: "13px",
                        fontWeight: 700,
                        opacity: isCurrentSituationRated ? 1 : 0.5,
                      }}
                    >
                      Next situation →
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!isCurrentSituationRated}
                      onClick={() => {
                        if (isCurrentSituationRated) {
                          setScreen("learning");
                        }
                      }}
                      className="btn btn-primary"
                      style={{
                        padding: "8px 20px",
                        fontSize: "13px",
                        fontWeight: 700,
                        opacity: isCurrentSituationRated ? 1 : 0.5,
                      }}
                    >
                      Continue to My Learning →
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= SCREEN 2: MY LEARNING ================= */}
          {screen === "learning" && (
            <div>
              <div className={styles.learningHeader}>
                <div
                  className="mono"
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#1a6fc4",
                    letterSpacing: ".12em",
                    textTransform: "uppercase",
                    marginBottom: 4,
                  }}
                >
                  Reflection &amp; Application
                </div>
                <h1 className={styles.learningTitle}>{LEARNING_HEADING}</h1>
                <p className={styles.learningSubtitle}>
                  Reflect on your leadership style by completing all 3 learning sections below (3 responses each).
                </p>
              </div>

              {LEARNING_SECTIONS.map((section) => (
                <div key={section.key} className={styles.learningSection}>
                  <div className={styles.learningSectionTitle}>
                    <span>{section.title}</span>
                  </div>

                  {[0, 1, 2].map((idx) => {
                    const textVal = learning[section.key][idx] || "";
                    return (
                      <div key={idx} className={styles.textareaRow}>
                        <div className={styles.textareaIndex}>{idx + 1}</div>
                        <div className={styles.textareaWrapper}>
                          <textarea
                            value={textVal}
                            maxLength={TEXT_MAX_LENGTH}
                            onChange={(e) =>
                              handleLearningChange(section.key, idx, e.target.value)
                            }
                            placeholder="Write your response here…"
                            className={styles.learningTextarea}
                            rows={2}
                          />
                          <div className={styles.textareaCounter}>
                            {textVal.length} / {TEXT_MAX_LENGTH}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}

              <div className={styles.cardFooter}>
                <button
                  type="button"
                  onClick={() => setScreen("situation")}
                  className="btn btn-secondary"
                  style={{ padding: "8px 16px", fontSize: "13px" }}
                >
                  ← Back to the situations
                </button>

                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div className={styles.statusNotice}>
                    {saveStatus === "saving" && <span>Saving…</span>}
                    {saveStatus === "saved" && (
                      <span className={styles.statusNoticeSuccess}>✓ Saved</span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!allLearningFilled || isSubmitting}
                    onClick={handleSubmit}
                    className="btn btn-primary"
                    style={{
                      padding: "10px 28px",
                      fontSize: "13.5px",
                      fontWeight: 700,
                      opacity: allLearningFilled && !isSubmitting ? 1 : 0.5,
                    }}
                  >
                    {isSubmitting ? "Submitting…" : "Submit exercise →"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT SIDEBAR (Sticky 320px) */}
        <aside className={styles.sidebarSticky}>
          <div className={styles.sidebarCard}>
            {/* Progress */}
            <div>
              <div className={styles.progressTitle}>Progress</div>
              <div className={styles.progressLabelRow}>
                <span className={styles.progressCount}>{ratedCount} / 24 rated</span>
                <span className={styles.progressPercent}>
                  {Math.round((ratedCount / 24) * 100)}%
                </span>
              </div>
              <div className={styles.progressBarTrack}>
                <div
                  className={styles.progressBarFill}
                  style={{ width: `${Math.round((ratedCount / 24) * 100)}%` }}
                />
              </div>
            </div>

            {/* Situation Navigator (4 x 2) */}
            <div>
              <div className={styles.navSectionTitle}>Situations</div>
              <div className={styles.navigatorGrid}>
                {ALL_SCENARIOS.map((scen, idx) => {
                  const sNum = scen.id;
                  const isDone = isSituationComplete(sNum);
                  const isActive = screen === "situation" && currentSituationIndex === idx;

                  return (
                    <button
                      key={sNum}
                      type="button"
                      onClick={() => {
                        setCurrentSituationIndex(idx);
                        setScreen("situation");
                        setFocusedStatementIndex(0);
                      }}
                      className={`${styles.navCell} ${
                        isActive ? styles.navCellActive : ""
                      } ${isDone ? styles.navCellDone : ""}`}
                      title={`Situation ${sNum} ${isDone ? "(Rated)" : "(Incomplete)"}`}
                    >
                      <span className={styles.navCellNum}>{sNum}</span>
                      <span className={styles.navCellIcon}>{isDone ? "✓" : "·"}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* LIVE Mini Quadrant */}
            <div className={styles.quadrantOuter}>
              <div className={styles.quadrantHeader}>Live Quadrant</div>
              <div className={styles.quadLabels}>
                <span>Style 3</span>
                <span>Style 2</span>
              </div>
              <div className={styles.quadGrid}>
                {QUADRANT_LAYOUT.flat().map((code) => {
                  const scoreVal = quadrantLiveScores[code];
                  const hasScore = scoreVal !== null;

                  return (
                    <div
                      key={code}
                      className={`${styles.qcell} ${hasScore ? styles.qcellActive : ""}`}
                    >
                      {hasScore ? (
                        <span>{scoreVal}</span>
                      ) : (
                        <span className={styles.quadPh}>{code}</span>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className={styles.quadLabels}>
                <span>Style 4</span>
                <span>Style 1</span>
              </div>
            </div>

            {/* Continue to Learning button when 24 rated */}
            {allRated && screen === "situation" && (
              <button
                type="button"
                onClick={() => setScreen("learning")}
                className="btn btn-primary"
                style={{ width: "100%", padding: "10px", fontSize: "12.5px", fontWeight: 700 }}
              >
                Continue to My Learning →
              </button>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}
