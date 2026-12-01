"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/Header";
import { LiveBackground } from "@/components/ui/LiveBackground";
import {
  DECISION_PAGES,
  UI_TEXT,
  LEARNING_HEADING,
  LEARNING_INTRO,
  LEARNING_SECTIONS,
  INTRO_HEADING,
  INTRO_PARAGRAPHS,
  TEXT_MAX_LENGTH,
} from "@/lib/decision/pages";
import {
  DECISION_TIME_LIMIT_SECONDS,
} from "@/lib/attemptStatus";
import {
  type DecisionAnswers,
  type DecisionLearning,
  type DecisionMoveInput,
  createInitialAnswers,
} from "@/lib/decision/engine";
import { renderWhitelistHtml } from "@/lib/decision/format";
import styles from "./page.module.css";

interface TestClientProps {
  id: string;
  status: "not_started" | "in_progress" | "completed" | "expired";
  startedAt: string | null;
  initialAnswers: Record<string, unknown>;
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
  const [startedAt, setStartedAt] = useState<string | null>(initialStartedAt);

  // Initialize decision answers from props
  const [answers, setAnswers] = useState<DecisionAnswers>(() => {
    if (
      initialAnswers &&
      typeof initialAnswers === "object" &&
      typeof (initialAnswers as { current?: number }).current === "number"
    ) {
      const a = initialAnswers as Partial<DecisionAnswers>;
      return {
        current: typeof a.current === "number" ? a.current : 1,
        history: Array.isArray(a.history) ? a.history : [],
        steps: Array.isArray(a.steps) ? a.steps : [],
        actionPoints: Array.isArray(a.actionPoints) && a.actionPoints.length === 3
          ? [a.actionPoints[0] || "", a.actionPoints[1] || "", a.actionPoints[2] || ""]
          : ["", "", ""],
        page22Text: typeof a.page22Text === "string" ? a.page22Text : "",
        ending: a.ending && typeof a.ending.page === "number" ? a.ending : null,
        learning: {
          lp: [a.learning?.lp?.[0] || "", a.learning?.lp?.[1] || "", a.learning?.lp?.[2] || ""],
          kd: [a.learning?.kd?.[0] || "", a.learning?.kd?.[1] || "", a.learning?.kd?.[2] || ""],
          sd: [a.learning?.sd?.[0] || "", a.learning?.sd?.[1] || "", a.learning?.sd?.[2] || ""],
        },
      };
    }
    return createInitialAnswers();
  });

  // Screen selection: intro, exercise, or learning
  const [screen, setScreen] = useState<"intro" | "exercise" | "learning">(() => {
    if (answers.ending) {
      return "learning";
    }
    if (initialStatus === "in_progress" || (answers.steps && answers.steps.length > 0)) {
      return "exercise";
    }
    return "intro";
  });

  // Local draft inputs for current page
  const [reasonsByChoice, setReasonsByChoice] = useState<Record<string, string>>({});
  const [actionPoints, setActionPoints] = useState<[string, string, string]>(answers.actionPoints);
  const [page22Text, setPage22Text] = useState<string>(answers.page22Text);
  const [selectedYn, setSelectedYn] = useState<"yes" | "no" | null>(null);

  // Learning inputs state
  const [learning, setLearning] = useState<DecisionLearning>(() => {
    const raw = (answers.learning || (initialAnswers as unknown as Record<string, unknown>)?.learning || (initialAnswers as unknown as Record<string, unknown>)?.reflections || {}) as unknown as Record<string, unknown>;
    const rawLp = (raw.lp || raw.learn || raw.learning_points || []) as string[];
    const rawKd = (raw.kd || raw.keep || raw.keep_doing || []) as string[];
    const rawSd = (raw.sd || raw.stop || raw.stop_doing || []) as string[];
    return {
      lp: [rawLp[0] || "", rawLp[1] || "", rawLp[2] || ""],
      kd: [rawKd[0] || "", rawKd[1] || "", rawKd[2] || ""],
      sd: [rawSd[0] || "", rawSd[1] || "", rawSd[2] || ""],
    };
  });

  // Loading and network states
  const [isMoving, setIsMoving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [moveError, setMoveError] = useState<string | null>(null);

  // Sync actionPoints and page22Text if answers change from server
  useEffect(() => {
    if (answers.actionPoints) {
      setActionPoints(answers.actionPoints);
    }
    if (answers.page22Text) {
      setPage22Text(answers.page22Text);
    }
  }, [answers.actionPoints, answers.page22Text]);

  const currentPg = answers.current;
  useEffect(() => {
    setReasonsByChoice({});
    setSelectedYn(null);
    setMoveError(null);
  }, [currentPg]);

  // ── Countdown Timer (10-minute hard limit) ─────────────────────────
  const [secondsRemaining, setSecondsRemaining] = useState<number>(() => {
    if (!startedAt) return DECISION_TIME_LIMIT_SECONDS;
    const elapsed = Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);
    return Math.max(0, DECISION_TIME_LIMIT_SECONDS - elapsed);
  });

  useEffect(() => {
    if (status !== "in_progress" || !startedAt) return;

    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);
      const rem = Math.max(0, DECISION_TIME_LIMIT_SECONDS - elapsed);
      setSecondsRemaining(rem);

      if (rem <= 0) {
        setStatus("expired");
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [status, startedAt]);

  const countdownText = useMemo(() => {
    const m = Math.floor(secondsRemaining / 60);
    const s = secondsRemaining % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }, [secondsRemaining]);

  const isCountdownWarning = secondsRemaining <= 60;

  // ── Autosave Learning with 600ms debounce ──────────────────────────
  const learningSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const latestLearningRef = useRef(learning);
  latestLearningRef.current = learning;

  const saveLearningToServer = useCallback(
    async (learningPayload: DecisionLearning) => {
      try {
        setSaveStatus("saving");
        const res = await fetch(`/api/decision/${id}/answers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ learning: learningPayload }),
        });

        if (res.status === 403) {
          const data = await res.json();
          if (data.expired) {
            setStatus("expired");
            return;
          }
        }

        if (res.ok) {
          setSaveStatus("saved");
        } else {
          setSaveStatus("error");
        }
      } catch (err) {
        console.warn("Learning autosave failed:", err);
        setSaveStatus("error");
      }
    },
    [id]
  );

  const handleLearningChange = (
    key: keyof DecisionLearning,
    index: number,
    value: string
  ) => {
    if (value.length > TEXT_MAX_LENGTH) return;

    setLearning((prev) => {
      const nextList = [...prev[key]] as [string, string, string];
      nextList[index] = value;
      const nextLearning = { ...prev, [key]: nextList };

      if (learningSaveTimerRef.current) {
        clearTimeout(learningSaveTimerRef.current);
      }
      learningSaveTimerRef.current = setTimeout(() => {
        saveLearningToServer(nextLearning);
      }, 600);

      return nextLearning;
    });
  };

  // ── Move Handler (Pure server validated move) ─────────────────────
  const performMove = async (moveInput: DecisionMoveInput) => {
    if (isMoving) return;
    setIsMoving(true);
    setMoveError(null);

    try {
      const res = await fetch(`/api/decision/${id}/move`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(moveInput),
      });

      const data = await res.json();

      if (res.status === 403 && data.expired) {
        setStatus("expired");
        setIsMoving(false);
        return;
      }

      if (!res.ok) {
        setMoveError(data.error || "Failed to make move");
        setIsMoving(false);
        return;
      }

      if (data.answers) {
        setAnswers(data.answers);
        if (data.answers.ending) {
          setScreen("learning");
        }
      }
    } catch (err) {
      console.error("Move request failed:", err);
      setMoveError("Network error. Please try again.");
    } finally {
      setIsMoving(false);
    }
  };

  // Start Exercise Handler
  const handleStartExercise = async () => {
    try {
      setIsMoving(true);
      const res = await fetch(`/api/decision/${id}/start`, {
        method: "POST",
      });
      const data = await res.json();

      if (data.redirectUrl) {
        router.push(data.redirectUrl);
        return;
      }

      if (res.status === 403 && data.expired) {
        setStatus("expired");
        return;
      }

      if (res.ok) {
        setStatus("in_progress");
        if (data.started_at) {
          setStartedAt(data.started_at);
        }
        if (data.answers) {
          setAnswers(data.answers);
        }
        setScreen("exercise");
      }
    } catch (err) {
      console.error("Start exercise failed:", err);
    } finally {
      setIsMoving(false);
    }
  };

  // Submit Handler
  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setMoveError(null);

    try {
      const res = await fetch(`/api/decision/${id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ learning }),
      });

      const data = await res.json();

      if (res.status === 403 && data.expired) {
        setStatus("expired");
        setIsSubmitting(false);
        return;
      }

      if (!res.ok) {
        setMoveError(data.error || "Failed to submit exercise");
        setIsSubmitting(false);
        return;
      }

      if (data.redirectUrl) {
        router.push(data.redirectUrl);
      }
    } catch (err) {
      console.error("Submit error:", err);
      setMoveError("Submission failed. Please check your connection.");
      setIsSubmitting(false);
    }
  };

  // Check if all 9 learning responses are filled
  const isLearningComplete = useMemo(() => {
    const allFilled =
      learning.lp.every((t) => t.trim().length > 0) &&
      learning.kd.every((t) => t.trim().length > 0) &&
      learning.sd.every((t) => t.trim().length > 0);
    return allFilled;
  }, [learning]);

  // Current page config
  const currentPageConfig = DECISION_PAGES[answers.current];

  // Journey chips list
  const journeyTrail = useMemo(() => {
    return [...answers.history, answers.current];
  }, [answers]);

  const decisionStepsCount = useMemo(() => {
    return answers.steps.filter((s) => s.kind === "choice").length;
  }, [answers.steps]);

  // Determine header color variant
  const headerVariantClass = useMemo(() => {
    if (!currentPageConfig) return "";
    if (currentPageConfig.type === "terminal_good") return styles.cardHeaderGood;
    if (currentPageConfig.type === "terminal_warn") return styles.cardHeaderWarn;
    if ("color" in currentPageConfig && currentPageConfig.color === "warn")
      return styles.cardHeaderWarn;
    if ("color" in currentPageConfig && currentPageConfig.color === "good")
      return styles.cardHeaderGood;
    if ("color" in currentPageConfig && currentPageConfig.color === "qst")
      return styles.cardHeaderQst;
    return "";
  }, [currentPageConfig]);

  // ── Render Expired Screen ──────────────────────────────────────────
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
              10-minute time limit exceeded
            </h1>
            <p style={{ fontSize: "14px", color: "#64748b", lineHeight: 1.6, marginBottom: "24px" }}>
              This exercise attempt has exceeded the 10-minute time limit and has expired. You can begin a new attempt at any time from your dashboard.
            </p>
            <Link href="/terms" className="btn btn-primary" style={{ padding: "10px 24px" }}>
              Take new exercise →
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // ── Render Intro Screen ───────────────────────────────────────────
  if (screen === "intro") {
    return (
      <div className={styles.testContainer}>
        <LiveBackground />
        <Header user={user} />

        <main className={styles.mainLayout}>
          <div className={styles.situationCard}>
            <div className={styles.introHeader}>
              <div className={styles.introEyebrow}>Exercise on Decision Making</div>
              <h1 className={`${styles.introTitle} serif`}>{INTRO_HEADING}</h1>
              <div className={styles.introMeta}>
                <span>📖 23 pages</span>
                <span>·</span>
                <span>⏱ 10 minutes</span>
              </div>
            </div>

            <div style={{ margin: "20px 0" }}>
              {INTRO_PARAGRAPHS.map((para, i) => (
                <p key={i} className={styles.decisionParagraph}>
                  {renderWhitelistHtml(para)}
                </p>
              ))}
            </div>

            <div className={styles.cardFooter}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleStartExercise}
                disabled={isMoving}
                style={{ padding: "12px 32px", fontSize: "15px" }}
              >
                {isMoving ? "Starting exercise…" : "Begin Exercise →"}
              </button>
            </div>
          </div>

          {/* Intro Sidebar */}
          <aside className={styles.sidebarSticky}>
            <div className={styles.sidebarCard}>
              <div className={styles.progressTitle}>EXERCISE SPECIFICATIONS</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>Format</div>
                  <div style={{ fontSize: "12.5px", color: "#64748b" }}>Branching scenario</div>
                </div>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>Total Pages</div>
                  <div style={{ fontSize: "12.5px", color: "#64748b" }}>23 branching pages</div>
                </div>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>Time Limit</div>
                  <div style={{ fontSize: "12.5px", color: "#64748b" }}>10 minutes (hard limit)</div>
                </div>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>Scoring</div>
                  <div style={{ fontSize: "12.5px", color: "#64748b" }}>No score — choice log &amp; learning only</div>
                </div>
              </div>
            </div>
          </aside>
        </main>
      </div>
    );
  }

  // ── Render Page Card Content (ByType) ─────────────────────────────
  const renderPageCardContent = () => {
    if (!currentPageConfig) {
      return <div>Page not found.</div>;
    }

    const pageNum = answers.current;

    switch (currentPageConfig.type) {
      case "situation":
        return (
          <div>
            {currentPageConfig.body.map((t, idx) => (
              <p key={idx} className={styles.decisionParagraph}>
                {renderWhitelistHtml(t)}
              </p>
            ))}
            <p
              style={{
                fontSize: "14px",
                color: "#64748b",
                fontStyle: "italic",
                marginTop: "20px",
                paddingTop: "14px",
                borderTop: "1px dashed #cbd5e1",
              }}
            >
              {renderWhitelistHtml(currentPageConfig.nav_note)}
            </p>
            <div style={{ textAlign: "center", marginTop: "22px" }}>
              <button
                type="button"
                className={styles.gotoBtn}
                style={{ padding: "12px 32px", fontSize: "14px" }}
                disabled={isMoving}
                onClick={() =>
                  performMove({ kind: "goto", page: pageNum })
                }
              >
                Continue to Page {currentPageConfig.goto} →
              </button>
            </div>
          </div>
        );

      case "warning":
        return (
          <div>
            <div className={styles.warnBox}>
              <div className={styles.warnBoxTitle}>
                <span>☞</span>
                <span>{renderWhitelistHtml(currentPageConfig.body[0])}</span>
              </div>
              <div className={styles.warnBoxBody}>
                {renderWhitelistHtml(currentPageConfig.body[1])}
              </div>
            </div>
            <div style={{ marginTop: "20px" }}>
              <button
                type="button"
                className={styles.gotoBtn}
                style={{ padding: "11px 26px" }}
                disabled={isMoving}
                onClick={() =>
                  performMove({ kind: "goto", page: pageNum })
                }
              >
                Go back to Page {currentPageConfig.goto}
              </button>
            </div>
          </div>
        );

      case "decision":
        return (
          <div>
            {currentPageConfig.intro && (
              <p className={styles.decisionParagraph}>
                {renderWhitelistHtml(currentPageConfig.intro)}
              </p>
            )}
            {currentPageConfig.prompt && (
              <p className={styles.decisionPrompt}>
                {renderWhitelistHtml(currentPageConfig.prompt)}
              </p>
            )}
            {currentPageConfig.note && (
              <div className={styles.decisionNote}>
                {renderWhitelistHtml(currentPageConfig.note)}
              </div>
            )}

            <div className={styles.choicesList}>
              {currentPageConfig.choices.map((ch) => {
                const currentReason = reasonsByChoice[ch.letter] || "";
                const isGotoEnabled = currentReason.trim().length > 0 && !isMoving;

                return (
                  <div key={ch.letter} className={styles.choiceItem}>
                    <div className={styles.choiceHeader}>
                      <div className={styles.choiceLetter}>{ch.letter}</div>
                      <div className={styles.choiceText}>
                        {renderWhitelistHtml(ch.text)}
                      </div>
                    </div>

                    <div className={styles.choiceReason}>
                      <label>{UI_TEXT.reasonLabel}</label>
                      <textarea
                        value={currentReason}
                        onChange={(e) =>
                          setReasonsByChoice((prev) => ({
                            ...prev,
                            [ch.letter]: e.target.value,
                          }))
                        }
                        placeholder={UI_TEXT.reasonPlaceholder}
                        maxLength={2000}
                      />
                    </div>

                    <div className={styles.choiceGoto}>
                      <span className={styles.gotoLbl}>
                        {UI_TEXT.turnToPage} {ch.goto}
                      </span>
                      <button
                        type="button"
                        className={styles.gotoBtn}
                        disabled={!isGotoEnabled}
                        onClick={() =>
                          performMove({
                            kind: "choice",
                            page: pageNum,
                            letter: ch.letter,
                            reason: currentReason.trim(),
                          })
                        }
                      >
                        Go to Page {ch.goto}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );

      case "reflection":
        return (
          <div>
            {currentPageConfig.intro && (
              <p className={styles.decisionParagraph}>
                {renderWhitelistHtml(currentPageConfig.intro)}
              </p>
            )}

            <div className={styles.choicesList}>
              {currentPageConfig.choices.map((ch, idx) => (
                <div key={idx} className={styles.choiceItem}>
                  <div className={styles.choiceHeader}>
                    <div className={styles.choiceLetter}>{ch.letter}</div>
                    <div className={styles.choiceText}>
                      {renderWhitelistHtml(ch.text)}
                    </div>
                  </div>

                  <div className={styles.choiceGoto}>
                    <span className={styles.gotoLbl}>
                      {UI_TEXT.turnToPage} {ch.goto}
                    </span>
                    <button
                      type="button"
                      className={styles.gotoBtn}
                      disabled={isMoving}
                      onClick={() =>
                        performMove({
                          kind: "choice",
                          page: pageNum,
                          letter: ch.letter,
                        })
                      }
                    >
                      Go to Page {ch.goto}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case "passthrough":
        return (
          <div>
            {currentPageConfig.intro.split("\n\n").map((t, idx) => (
              <p key={idx} className={styles.decisionParagraph}>
                {renderWhitelistHtml(t)}
              </p>
            ))}
            <div style={{ textAlign: "center", marginTop: "24px" }}>
              <button
                type="button"
                className={styles.gotoBtn}
                style={{ padding: "12px 30px" }}
                disabled={isMoving}
                onClick={() =>
                  performMove({ kind: "goto", page: pageNum })
                }
              >
                Continue to Page {currentPageConfig.goto} →
              </button>
            </div>
          </div>
        );

      case "terminal_good": {
        const all3ActionPointsFilled =
          actionPoints[0]?.trim() !== "" &&
          actionPoints[1]?.trim() !== "" &&
          actionPoints[2]?.trim() !== "";

        return (
          <div>
            <div className={styles.goodMsg}>
              <h3>{currentPageConfig.title}</h3>
              {currentPageConfig.body.map((t, idx) => (
                <p key={idx}>{renderWhitelistHtml(t)}</p>
              ))}
            </div>

            <p className={styles.decisionPrompt} style={{ marginTop: "20px" }}>
              {UI_TEXT.actionPointsPrompt}
            </p>

            <div className={styles.writeArea}>
              <label>{UI_TEXT.actionPointLabels[0]}</label>
              <input
                type="text"
                value={actionPoints[0]}
                placeholder={UI_TEXT.actionPointPlaceholders[0]}
                maxLength={500}
                onChange={(e) =>
                  setActionPoints([e.target.value, actionPoints[1], actionPoints[2]])
                }
              />
            </div>

            <div className={styles.writeArea}>
              <label>{UI_TEXT.actionPointLabels[1]}</label>
              <input
                type="text"
                value={actionPoints[1]}
                placeholder={UI_TEXT.actionPointPlaceholders[1]}
                maxLength={500}
                onChange={(e) =>
                  setActionPoints([actionPoints[0], e.target.value, actionPoints[2]])
                }
              />
            </div>

            <div className={styles.writeArea}>
              <label>{UI_TEXT.actionPointLabels[2]}</label>
              <input
                type="text"
                value={actionPoints[2]}
                placeholder={UI_TEXT.actionPointPlaceholders[2]}
                maxLength={500}
                onChange={(e) =>
                  setActionPoints([actionPoints[0], actionPoints[1], e.target.value])
                }
              />
            </div>

            <p
              style={{
                fontWeight: 700,
                color: "var(--b600, #1a6fc4)",
                marginTop: "20px",
                fontSize: "14px",
              }}
            >
              {UI_TEXT.putDownWorkbook}
            </p>

            <div
              style={{
                display: "flex",
                gap: "12px",
                flexWrap: "wrap",
                marginTop: "20px",
              }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                disabled={isMoving}
                onClick={() =>
                  performMove({
                    kind: "goto",
                    page: 13,
                    actionPoints,
                  })
                }
              >
                ← Go back to Page {currentPageConfig.back_to}
              </button>

              <button
                type="button"
                className="btn btn-primary"
                disabled={!all3ActionPointsFilled || isMoving}
                onClick={() =>
                  performMove({
                    kind: "finish",
                    page: 13,
                    actionPoints,
                  })
                }
              >
                Continue to My Learning →
              </button>
            </div>
          </div>
        );
      }

      case "terminal_warn": {
        // Page 15
        return (
          <div>
            <p className={styles.decisionParagraph}>
              {renderWhitelistHtml(currentPageConfig.intro)}
            </p>
            <p className={styles.decisionPrompt}>
              {renderWhitelistHtml(currentPageConfig.prompt)}
            </p>

            {selectedYn === null && (
              <div className={styles.ynWrap}>
                <button
                  type="button"
                  className={styles.ynBtn}
                  disabled={isMoving}
                  onClick={() => setSelectedYn("yes")}
                >
                  YES
                </button>
                <button
                  type="button"
                  className={styles.ynBtn}
                  disabled={isMoving}
                  onClick={() => setSelectedYn("no")}
                >
                  NO
                </button>
              </div>
            )}

            {selectedYn === "yes" && (
              <div style={{ marginTop: "16px" }}>
                <p style={{ color: "#0d2b52", fontWeight: 600, fontSize: "14.5px" }}>
                  {renderWhitelistHtml(currentPageConfig.body_yes)}
                </p>
                <div style={{ marginTop: "16px", display: "flex", gap: "10px" }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={isMoving}
                    onClick={() =>
                      performMove({
                        kind: "yn",
                        page: 15,
                        answer: "yes",
                      })
                    }
                  >
                    ← Go Back to previous page
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setSelectedYn(null)}
                  >
                    Change answer
                  </button>
                </div>
              </div>
            )}

            {selectedYn === "no" && (
              <div style={{ marginTop: "16px" }}>
                <div className={styles.goodMsg}>
                  <h3>{UI_TEXT.terminalWarnNoTitle}</h3>
                  <p>{renderWhitelistHtml(currentPageConfig.body_no)}</p>
                </div>
                <div style={{ marginTop: "16px", display: "flex", gap: "10px" }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={isMoving}
                    onClick={() =>
                      performMove({
                        kind: "yn",
                        page: 15,
                        answer: "no",
                      })
                    }
                  >
                    Continue to My Learning →
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setSelectedYn(null)}
                  >
                    Change answer
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      }

      case "yn": {
        // Pages 9, 18, 22
        const activeBranch = selectedYn ? currentPageConfig[selectedYn] : null;

        return (
          <div>
            {currentPageConfig.intro &&
              currentPageConfig.intro.split("\n\n").map((t, idx) => (
                <p key={idx} className={styles.decisionParagraph}>
                  {renderWhitelistHtml(t)}
                </p>
              ))}

            {currentPageConfig.has_text_input && (
              <div className={styles.writeArea}>
                <label>{currentPageConfig.text_input_label}</label>
                <textarea
                  value={page22Text}
                  onChange={(e) => setPage22Text(e.target.value)}
                  placeholder="Write your response here..."
                  maxLength={2000}
                />
              </div>
            )}

            <p className={styles.decisionPrompt}>
              {renderWhitelistHtml(currentPageConfig.prompt)}
            </p>

            <div className={styles.ynWrap}>
              <button
                type="button"
                className={`${styles.ynBtn} ${
                  selectedYn === "yes" ? styles.ynBtnYesSelected : ""
                }`}
                onClick={() => setSelectedYn("yes")}
              >
                YES
              </button>
              <button
                type="button"
                className={`${styles.ynBtn} ${
                  selectedYn === "no" ? styles.ynBtnNoSelected : ""
                }`}
                onClick={() => setSelectedYn("no")}
              >
                NO
              </button>
            </div>

            {activeBranch && (
              <div style={{ marginTop: "16px" }}>
                {activeBranch.type === "note" && (
                  <div className={styles.goodMsg}>
                    <h3>
                      {selectedYn === "yes" && answers.current !== 18
                        ? UI_TEXT.exerciseCompleteTitle
                        : UI_TEXT.noteTitle}
                    </h3>
                    <p>{renderWhitelistHtml(activeBranch.text)}</p>
                  </div>
                )}

                {activeBranch.type === "redirect" && (
                  <p
                    style={{
                      marginTop: "14px",
                      color: "#0d2b52",
                      fontWeight: 600,
                      fontSize: "14.5px",
                    }}
                  >
                    {renderWhitelistHtml(activeBranch.text)}
                  </p>
                )}

                <div style={{ marginTop: "16px" }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={isMoving}
                    onClick={() => {
                      if (!selectedYn) return;
                      performMove({
                        kind: "yn",
                        page: pageNum,
                        answer: selectedYn,
                        page22Text,
                      });
                    }}
                  >
                    {activeBranch.cta.label}
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      }
    }
  };


  // ── Render Exercise Screen ─────────────────────────────────────────
  if (screen === "exercise") {
    return (
      <div className={styles.testContainer}>
        <LiveBackground />
        <Header user={user} />

        <main className={styles.mainLayout}>
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Top Back Link */}
            <div className={styles.navBar}>
              <button
                type="button"
                className={styles.backLink}
                disabled={answers.history.length === 0 || isMoving}
                onClick={() =>
                  performMove({ kind: "back", page: answers.current })
                }
              >
                ← Back
              </button>
            </div>

            {moveError && (
              <div
                style={{
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#991b1b",
                  padding: "10px 14px",
                  borderRadius: 8,
                  marginBottom: 16,
                  fontSize: "13px",
                }}
              >
                {moveError}
              </div>
            )}

            {/* Page Card */}
            <div className={styles.decisionCard}>
              <div className={`${styles.decisionCardHeader} ${headerVariantClass}`}>
                <span className={styles.pageNum}>
                  — Page No {answers.current} —
                </span>
                <span className={styles.pageBadge}>
                  {currentPageConfig?.badge}
                </span>
              </div>

              <div className={styles.decisionCardBody}>
                {renderPageCardContent()}
              </div>
            </div>
          </div>

          {/* Sticky 320px Sidebar */}
          <aside className={styles.sidebarSticky}>
            {/* Countdown Box */}
            <div className={styles.countdownCard}>
              <div className={styles.countdownLabel}>Time remaining</div>
              <div
                className={`${styles.countdownDisplay} ${
                  isCountdownWarning ? styles.countdownWarning : ""
                }`}
              >
                {countdownText}
              </div>
            </div>

            {/* Your Journey Card */}
            <div className={styles.journeyBox}>
              <div className={styles.journeyHeader}>
                <div className={styles.journeyTitle}>Your Journey</div>
                <div className={styles.journeyCount}>
                  {journeyTrail.length} {journeyTrail.length === 1 ? "page" : "pages"}
                </div>
              </div>

              <div className={styles.journeyList}>
                {journeyTrail.map((pg, idx) => {
                  const isCurrent = idx === journeyTrail.length - 1;
                  return (
                    <span key={`trail-${idx}-${pg}`} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <span
                        className={`${styles.journeyChip} ${
                          isCurrent ? styles.journeyChipCurrent : ""
                        }`}
                      >
                        Pg {pg}
                      </span>
                      {idx < journeyTrail.length - 1 && (
                        <span className={styles.journeyArrow}>→</span>
                      )}
                    </span>
                  );
                })}
              </div>

              <div
                style={{
                  marginTop: "16px",
                  paddingTop: "12px",
                  borderTop: "1px solid #e2e8f0",
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "12px",
                  color: "#64748b",
                }}
              >
                <span>Decisions made</span>
                <span className="mono" style={{ fontWeight: 700, color: "#0f172a" }}>
                  {decisionStepsCount}
                </span>
              </div>
            </div>
          </aside>
        </main>
      </div>
    );
  }

  // ── Render My Learning Screen ─────────────────────────────────────
  return (
    <div className={styles.testContainer}>
      <LiveBackground />
      <Header user={user} />

      <main className={styles.mainLayout}>
        <div className={styles.situationCard}>
          <div className={styles.learningHeader}>
            <div
              className="mono"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "#1a6fc4",
                letterSpacing: ".12em",
                textTransform: "uppercase",
                marginBottom: "6px",
              }}
            >
              ✓ Journey Complete
            </div>
            <h1 className={`${styles.learningTitle} serif`}>{LEARNING_HEADING}</h1>
            <p className={styles.learningSubtitle}>{LEARNING_INTRO}</p>
          </div>

          {moveError && (
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#991b1b",
                padding: "10px 14px",
                borderRadius: 8,
                marginBottom: 16,
                fontSize: "13px",
              }}
            >
              {moveError}
            </div>
          )}

          {/* 3 Sections x 3 Inputs */}
          {LEARNING_SECTIONS.map((sec) => (
            <div key={sec.key} className={styles.learningSection}>
              <div className={styles.learningSectionTitle}>
                {sec.step && (
                  <span
                    className="mono"
                    style={{
                      fontSize: "11px",
                      color: "#1a6fc4",
                      background: "#eff6ff",
                      padding: "2px 8px",
                      borderRadius: "6px",
                      border: "1px solid #bfdbfe",
                    }}
                  >
                    {sec.step}
                  </span>
                )}
                <span>{sec.title}</span>
              </div>

              {sec.prompt && (
                <p style={{ fontSize: "12.5px", color: "#64748b", marginBottom: "12px" }}>
                  {sec.prompt}
                </p>
              )}

              {[0, 1, 2].map((idx) => (
                <div key={idx} className={styles.textareaRow}>
                  <div className={styles.textareaIndex}>{idx + 1}</div>
                  <div className={styles.textareaWrapper}>
                    <textarea
                      className={styles.learningTextarea}
                      value={learning[sec.key][idx] || ""}
                      onChange={(e) =>
                        handleLearningChange(sec.key, idx, e.target.value)
                      }
                      placeholder={`Enter response ${idx + 1}...`}
                      maxLength={TEXT_MAX_LENGTH}
                    />
                    <div className={styles.textareaCounter}>
                      {(learning[sec.key][idx] || "").length}/{TEXT_MAX_LENGTH}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}

          {/* Footer Submit Bar */}
          <div className={styles.cardFooter}>
            <div className={styles.statusNotice}>
              {saveStatus === "saving" && "Autosaving drafts…"}
              {saveStatus === "saved" && (
                <span className={styles.statusNoticeSuccess}>✓ Drafts saved</span>
              )}
              {saveStatus === "error" && (
                <span className={styles.statusNoticeError}>Save error</span>
              )}
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={!isLearningComplete || isSubmitting}
              onClick={handleSubmit}
              style={{ padding: "12px 32px", fontSize: "14px" }}
            >
              {isSubmitting ? "Submitting exercise…" : "Submit & View Report →"}
            </button>
          </div>
        </div>

        {/* Learning Sidebar */}
        <aside className={styles.sidebarSticky}>
          <div className={styles.countdownCard}>
            <div className={styles.countdownLabel}>Time remaining</div>
            <div
              className={`${styles.countdownDisplay} ${
                isCountdownWarning ? styles.countdownWarning : ""
              }`}
            >
              {countdownText}
            </div>
          </div>

          <div className={styles.journeyBox}>
            <div className={styles.journeyHeader}>
              <div className={styles.journeyTitle}>Your Journey</div>
              <div className={styles.journeyCount}>
                Ended on Page {answers.ending?.page || answers.current}
              </div>
            </div>

            <div className={styles.journeyList}>
              {journeyTrail.map((pg, idx) => (
                <span key={`trail-learn-${idx}-${pg}`} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span
                    className={`${styles.journeyChip} ${
                      idx === journeyTrail.length - 1 ? styles.journeyChipCurrent : ""
                    }`}
                  >
                    Pg {pg}
                  </span>
                  {idx < journeyTrail.length - 1 && (
                    <span className={styles.journeyArrow}>→</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
