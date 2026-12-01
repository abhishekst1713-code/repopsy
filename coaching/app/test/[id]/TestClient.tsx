"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/Header";
import { LiveBackground } from "@/components/ui/LiveBackground";
import {
  BOARD_POSITIONS,
  PHASES,
  EXERCISE_TITLE,
  EXERCISE_SUBTITLE,
  CASES_HEADING,
  CASES_DIRECTIONS,
  CASES,
  CaseChoice,
  LEARNING_HEADING,
  LEARNING_INTRO,
  LEARNING_INTRO_NOTE,
  LEARNING_SECTIONS,
  TEXT_MAX_LENGTH,
  PHASE_GUIDES,
  PhaseGuideContent,
} from "@/lib/coaching/content";
import { checkTextQuality, isCopyOfReference, isDegenerateResponseSet } from "@/lib/coaching/textQuality";
import {
  COACHING_PHASE_TIME_LIMIT_SECONDS,
  COACHING_GRACE_PERIOD_SECONDS,
} from "@/lib/coaching/timing";
import styles from "./page.module.css";

interface TestClientProps {
  id: string;
  status: "not_started" | "in_progress" | "completed" | "expired";
  startedAt: string | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialAnswers: Record<string, any>;
  user?: { name?: string | null; email?: string | null };
  isExisting?: boolean;
}

type ScreenType =
  | "intro"
  | "phase1-guide"
  | "phase1"
  | "phase2-guide"
  | "phase2"
  | "cases-guide"
  | "cases"
  | "learning-guide"
  | "learning";

const JUSTIFICATION_MIN_WORDS = 5;
const LEARNING_MIN_WORDS = 5;

function fmtTimer(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

function fmtElapsed(startedAt?: string | null, endedAt?: string | null, completed?: boolean): string {
  if (!completed) return "Time out";
  if (!startedAt || !endedAt) return "—";
  const startMs = new Date(startedAt).getTime();
  const endMs = new Date(endedAt).getTime();
  const secs = Math.max(0, Math.round((endMs - startMs) / 1000));
  return fmtTimer(secs);
}

export function TestClient({
  id,
  status: initialStatus,
  startedAt: initialStartedAt,
  initialAnswers,
  user,
}: TestClientProps) {
  const router = useRouter();

  // Determine initial screen based on saved state
  const determineInitialScreen = (): ScreenType => {
    if (initialStatus === "not_started" || !initialStartedAt) {
      return "intro";
    }

    const startMs = new Date(initialStartedAt).getTime();
    const elapsedSecs = (Date.now() - startMs) / 1000;
    const isTimeout = elapsedSecs >= COACHING_PHASE_TIME_LIMIT_SECONDS + COACHING_GRACE_PERIOD_SECONDS;

    const p1Done =
      initialAnswers.phase1?.completed ||
      initialAnswers.phase1?.endedAt ||
      initialAnswers.phase1?.found === 60;
    const p2Done =
      initialAnswers.phase2?.completed ||
      initialAnswers.phase2?.endedAt ||
      initialAnswers.phase2?.found === 60;

    if (isTimeout || (p1Done && p2Done)) {
      // Check if all cases are filled
      const cases = initialAnswers.cases || {};
      const allCasesDone = [1, 2, 3, 4, 5].every(
        (cId) => cases[cId]?.choice && cases[cId]?.justification?.trim()
      );
      if (allCasesDone) {
        return "learning";
      }
      return "cases";
    }

    if (p1Done) {
      return "phase2";
    }

    return "phase1";
  };

  const [currentScreen, setCurrentScreen] = useState<ScreenType>(determineInitialScreen);
  const [startedAt, setStartedAt] = useState<string | null>(initialStartedAt);

  // Remaining seconds on the 15-minute shared timer
  const [remainingSecs, setRemainingSecs] = useState<number>(() => {
    if (!initialStartedAt) return COACHING_PHASE_TIME_LIMIT_SECONDS;
    const elapsed = Math.floor((Date.now() - new Date(initialStartedAt).getTime()) / 1000);
    return Math.max(0, COACHING_PHASE_TIME_LIMIT_SECONDS - elapsed);
  });

  const [timerExpired, setTimerExpired] = useState<boolean>(() => {
    if (!initialStartedAt) return false;
    const elapsed = Math.floor((Date.now() - new Date(initialStartedAt).getTime()) / 1000);
    return elapsed >= COACHING_PHASE_TIME_LIMIT_SECONDS;
  });

  const [showTimeoutModal, setShowTimeoutModal] = useState<boolean>(false);
  const [showSkipModal, setShowSkipModal] = useState<boolean>(false);
  const [skipTargetPhase, setSkipTargetPhase] = useState<1 | 2>(1);

  // Phase 1 state
  const [p1Found, setP1Found] = useState<number>(() => initialAnswers.phase1?.found || 0);
  const [p1EndedAt, setP1EndedAt] = useState<string | null>(() => initialAnswers.phase1?.endedAt || null);
  const [p1Completed, setP1Completed] = useState<boolean>(() => !!initialAnswers.phase1?.completed);
  const [p1StartedAt, setP1StartedAt] = useState<string | null>(() => initialAnswers.phase1?.startedAt || initialStartedAt);

  // Phase 2 state
  const [p2Found, setP2Found] = useState<number>(() => initialAnswers.phase2?.found || 0);
  const [p2EndedAt, setP2EndedAt] = useState<string | null>(() => initialAnswers.phase2?.endedAt || null);
  const [p2Completed, setP2Completed] = useState<boolean>(() => !!initialAnswers.phase2?.completed);
  const [p2StartedAt, setP2StartedAt] = useState<string | null>(() => initialAnswers.phase2?.startedAt || null);

  // Pace data tracking (foundTimes in ms from phase start)
  const [p1FoundTimes, setP1FoundTimes] = useState<number[]>(
    () => (Array.isArray(initialAnswers.phase1?.foundTimes) ? initialAnswers.phase1.foundTimes : [])
  );
  const [p2FoundTimes, setP2FoundTimes] = useState<number[]>(
    () => (Array.isArray(initialAnswers.phase2?.foundTimes) ? initialAnswers.phase2.foundTimes : [])
  );

  const p1StartPerfRef = useRef<number | null>(null);
  const p2StartPerfRef = useRef<number | null>(null);

  const getP1StartPerf = useCallback(() => {
    if (p1StartPerfRef.current !== null) return p1StartPerfRef.current;
    if (p1StartedAt || startedAt) {
      const elapsed = Math.max(0, Date.now() - new Date(p1StartedAt || startedAt!).getTime());
      const calculated = performance.now() - elapsed;
      p1StartPerfRef.current = calculated;
      return calculated;
    }
    p1StartPerfRef.current = performance.now();
    return p1StartPerfRef.current;
  }, [p1StartedAt, startedAt]);

  const getP2StartPerf = useCallback(() => {
    if (p2StartPerfRef.current !== null) return p2StartPerfRef.current;
    if (p2StartedAt) {
      const elapsed = Math.max(0, Date.now() - new Date(p2StartedAt).getTime());
      const calculated = performance.now() - elapsed;
      p2StartPerfRef.current = calculated;
      return calculated;
    }
    p2StartPerfRef.current = performance.now();
    return p2StartPerfRef.current;
  }, [p2StartedAt]);

  // Board stacking order:
  // Next number on top; unfound numbers (lower above higher); found numbers at bottom
  const getNumberZIndex = (num: number, foundCount: number): number => {
    const nextNum = foundCount + 1;
    if (num === nextNum) {
      return 1000;
    }
    if (num > nextNum) {
      return 500 + (60 - num);
    }
    return 100 + (60 - num);
  };

  // Cases state
  const [casesState, setCasesState] = useState<
    Record<number, { choice: CaseChoice | null; justification: string }>
  >(() => {
    const raw = initialAnswers.cases || {};
    const state: Record<number, { choice: CaseChoice | null; justification: string }> = {};
    for (let i = 1; i <= 5; i++) {
      const entry = raw[i] || raw[String(i)] || {};
      state[i] = {
        choice: entry.choice || null,
        justification: entry.justification || "",
      };
    }
    return state;
  });

  // Learning state (3 items per section)
  const [learningState, setLearningState] = useState<{
    lp: string[];
    kd: string[];
    sd: string[];
  }>(() => {
    const raw = initialAnswers.learning || {};
    return {
      lp: [raw.lp?.[0] || "", raw.lp?.[1] || "", raw.lp?.[2] || ""],
      kd: [raw.kd?.[0] || "", raw.kd?.[1] || "", raw.kd?.[2] || ""],
      sd: [raw.sd?.[0] || "", raw.sd?.[1] || "", raw.sd?.[2] || ""],
    };
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Debounced autosave for cases & learning
  const autosaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const saveAnswersDebounced = useCallback(
    (casesData: typeof casesState, learningData: typeof learningState) => {
      if (autosaveTimeoutRef.current) {
        clearTimeout(autosaveTimeoutRef.current);
      }
      autosaveTimeoutRef.current = setTimeout(async () => {
        try {
          await fetch(`/api/coaching/${id}/answers`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              cases: casesData,
              learning: learningData,
            }),
          });
        } catch (err) {
          console.warn("Autosave failed:", err);
        }
      }, 600);
    },
    [id]
  );

  // Timer countdown effect
  useEffect(() => {
    if (!startedAt) return;
    if (timerExpired) return;

    const interval = setInterval(() => {
      const startMs = new Date(startedAt).getTime();
      const elapsed = Math.floor((Date.now() - startMs) / 1000);
      const left = Math.max(0, COACHING_PHASE_TIME_LIMIT_SECONDS - elapsed);
      setRemainingSecs(left);

      if (left <= 0) {
        clearInterval(interval);
        setTimerExpired(true);
        if (
          currentScreen === "phase1" ||
          currentScreen === "phase2" ||
          currentScreen === "phase2-guide"
        ) {
          setShowTimeoutModal(true);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [startedAt, timerExpired, currentScreen]);

  // Board dimensions for SVG path drawing
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [boardDimensions, setBoardDimensions] = useState<{ width: number; height: number }>({
    width: 600,
    height: 480,
  });

  useEffect(() => {
    if (!boardRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
          setBoardDimensions({
            width: entry.contentRect.width,
            height: entry.contentRect.height,
          });
        }
      }
    });
    observer.observe(boardRef.current);
    return () => observer.disconnect();
  }, [currentScreen]);

  // Start Phase 1 for real (from the Phase 1 guide screen) — this is what starts the shared timer
  const handleStartPhase1 = async () => {
    p1StartPerfRef.current = performance.now();
    setP1FoundTimes([]);
    try {
      const res = await fetch(`/api/coaching/${id}/start`, { method: "POST" });
      const data = await res.json();
      if (data.started_at) {
        setStartedAt(data.started_at);
        setP1StartedAt(data.started_at);
        const elapsed = Math.floor((Date.now() - new Date(data.started_at).getTime()) / 1000);
        setRemainingSecs(Math.max(0, COACHING_PHASE_TIME_LIMIT_SECONDS - elapsed));
      }
      setCurrentScreen("phase1");
    } catch (err) {
      console.error("Start failed:", err);
      setCurrentScreen("phase1");
    }
  };

  // Phase transition helpers
  const startPhase2 = async () => {
    p2StartPerfRef.current = performance.now();
    setP2FoundTimes([]);
    try {
      const nowIso = new Date().toISOString();
      setP2StartedAt(nowIso);
      await fetch(`/api/coaching/${id}/phase`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phase: 2, action: "start" }),
      });
    } catch (err) {
      console.warn("Failed to notify phase 2 start:", err);
    }
    setCurrentScreen("phase2");
  };

  // Board number click handler
  const handleNumberClick = async (phase: 1 | 2, num: number) => {
    if (timerExpired) return;

    const currentFound = phase === 1 ? p1Found : p2Found;
    const expectedNext = currentFound + 1;

    // Only the correct next number reacts to click
    if (num !== expectedNext) {
      return;
    }

    const nextFound = currentFound + 1;

    if (phase === 1) {
      const startPerf = getP1StartPerf();
      const elapsedMs = Math.max(0, Math.min(960000, Math.round(performance.now() - startPerf)));
      const prevTime = p1FoundTimes.length > 0 ? p1FoundTimes[p1FoundTimes.length - 1] : 0;
      const recordedTime = Math.max(prevTime, elapsedMs);
      const updatedTimes = [...p1FoundTimes, recordedTime];

      setP1Found(nextFound);
      setP1FoundTimes(updatedTimes);

      // Sync progress
      fetch(`/api/coaching/${id}/phase`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phase: 1,
          action: "progress",
          found: nextFound,
          foundTimes: updatedTimes,
        }),
      }).catch(() => {});

      if (nextFound === 60) {
        const nowIso = new Date().toISOString();
        setP1EndedAt(nowIso);
        setP1Completed(true);
        fetch(`/api/coaching/${id}/phase`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phase: 1,
            action: "finish",
            found: 60,
            foundTimes: updatedTimes,
          }),
        }).catch(() => {});

        setTimeout(() => {
          setCurrentScreen("phase2-guide");
        }, 800);
      }
    } else {
      const startPerf = getP2StartPerf();
      const elapsedMs = Math.max(0, Math.min(960000, Math.round(performance.now() - startPerf)));
      const prevTime = p2FoundTimes.length > 0 ? p2FoundTimes[p2FoundTimes.length - 1] : 0;
      const recordedTime = Math.max(prevTime, elapsedMs);
      const updatedTimes = [...p2FoundTimes, recordedTime];

      setP2Found(nextFound);
      setP2FoundTimes(updatedTimes);

      // Sync progress
      fetch(`/api/coaching/${id}/phase`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phase: 2,
          action: "progress",
          found: nextFound,
          foundTimes: updatedTimes,
        }),
      }).catch(() => {});

      if (nextFound === 60) {
        const nowIso = new Date().toISOString();
        setP2EndedAt(nowIso);
        setP2Completed(true);
        fetch(`/api/coaching/${id}/phase`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phase: 2,
            action: "finish",
            found: 60,
            foundTimes: updatedTimes,
          }),
        }).catch(() => {});

        setTimeout(() => {
          setCurrentScreen("cases-guide");
        }, 800);
      }
    }
  };

  // Skip Phase handler
  const handleConfirmSkip = async () => {
    setShowSkipModal(false);
    const nowIso = new Date().toISOString();

    if (skipTargetPhase === 1) {
      setP1EndedAt(nowIso);
      setP1Completed(false);
      try {
        await fetch(`/api/coaching/${id}/phase`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phase: 1,
            action: "finish",
            found: p1Found,
            foundTimes: p1FoundTimes,
          }),
        });
      } catch {
        // ignore
      }
      setCurrentScreen("phase2-guide");
    } else {
      setP2EndedAt(nowIso);
      setP2Completed(false);
      try {
        await fetch(`/api/coaching/${id}/phase`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phase: 2,
            action: "finish",
            found: p2Found,
            foundTimes: p2FoundTimes,
          }),
        });
      } catch {
        // ignore
      }
      setCurrentScreen("cases-guide");
    }
  };

  // Case toggle logic matching original selectCase
  const handleCaseToggle = (caseId: number, type: "c" | "s") => {
    setCasesState((prev) => {
      const current = prev[caseId]?.choice || null;
      let nextChoice: CaseChoice | null;

      if (current === null) {
        nextChoice = type;
      } else if (current === type) {
        nextChoice = null;
      } else if (current === "b") {
        nextChoice = type === "c" ? "s" : "c";
      } else {
        nextChoice = "b";
      }

      const nextState = {
        ...prev,
        [caseId]: {
          ...prev[caseId],
          choice: nextChoice,
        },
      };

      saveAnswersDebounced(nextState, learningState);
      return nextState;
    });
  };

  const handleJustificationChange = (caseId: number, text: string) => {
    const clamped = text.slice(0, TEXT_MAX_LENGTH);
    setCasesState((prev) => {
      const nextState = {
        ...prev,
        [caseId]: {
          ...prev[caseId],
          justification: clamped,
        },
      };
      saveAnswersDebounced(nextState, learningState);
      return nextState;
    });
  };

  // Learning change handler
  const handleLearningChange = (
    sectionKey: "lp" | "kd" | "sd",
    index: number,
    text: string
  ) => {
    const clamped = text.slice(0, TEXT_MAX_LENGTH);
    setLearningState((prev) => {
      const updatedList = [...prev[sectionKey]];
      updatedList[index] = clamped;
      const nextState = {
        ...prev,
        [sectionKey]: updatedList,
      };
      saveAnswersDebounced(casesState, nextState);
      return nextState;
    });
  };

  // Per-case flag: justification is just the case's own scenario text pasted
  // back, rather than the participant's reasoning about it. Mirrors the same
  // isCopyOfReference check the submit API runs server-side (lib/coaching/textQuality.ts)
  // so the Continue button doesn't look "ready" when the server would reject it.
  const caseCopyFlags = useMemo(() => {
    const flags: Record<number, boolean> = {};
    for (const c of CASES) {
      const just = casesState[c.id]?.justification || "";
      flags[c.id] = just.trim().length > 0 && isCopyOfReference(just, c.text);
    }
    return flags;
  }, [casesState]);

  // All 5 case justifications, reused by both the degenerate-set check below
  // and the submit payload.
  const allCaseJustifications = useMemo(
    () => CASES.map((c) => casesState[c.id]?.justification || ""),
    [casesState]
  );
  const casesAreDegenerate = useMemo(
    () => isDegenerateResponseSet(allCaseJustifications),
    [allCaseJustifications]
  );

  // Check if cases are ready for continue
  const areCasesReady = useMemo(() => {
    for (let i = 1; i <= 5; i++) {
      const entry = casesState[i];
      if (!entry?.choice || !entry.justification?.trim()) {
        return false;
      }
      if (checkTextQuality(entry.justification, JUSTIFICATION_MIN_WORDS).isGibberish) {
        return false;
      }
    }
    if (Object.values(caseCopyFlags).some(Boolean)) return false;
    if (casesAreDegenerate) return false;
    return true;
  }, [casesState, caseCopyFlags, casesAreDegenerate]);

  // All 9 learning responses, reused by the degenerate-set check below.
  const allLearningResponses = useMemo(
    () => (["lp", "kd", "sd"] as const).flatMap((key) => learningState[key]),
    [learningState]
  );
  const learningAreDegenerate = useMemo(
    () => isDegenerateResponseSet(allLearningResponses),
    [allLearningResponses]
  );

  // Check if learning responses are ready for submit
  const areLearningReady = useMemo(() => {
    for (const key of ["lp", "kd", "sd"] as const) {
      const list = learningState[key];
      for (let i = 0; i < 3; i++) {
        if (!list[i] || !list[i].trim()) {
          return false;
        }
        if (checkTextQuality(list[i], LEARNING_MIN_WORDS).isGibberish) {
          return false;
        }
      }
    }
    if (learningAreDegenerate) return false;
    return true;
  }, [learningState, learningAreDegenerate]);

  // Final submit handler
  const handleSubmitAll = async () => {
    if (!areCasesReady || !areLearningReady || isSubmitting) return;

    try {
      setIsSubmitting(true);
      setSubmitError(null);

      const res = await fetch(`/api/coaching/${id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cases: casesState,
          learning: learningState,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const detail = Array.isArray(data.details) && data.details.length > 0 ? ` ${data.details.join(" ")}` : "";
        setSubmitError((data.error || "Submission failed. Please check your answers.") + detail);
        setIsSubmitting(false);
        return;
      }

      router.push(`/result/${id}`);
    } catch (err: unknown) {
      console.error("Submit error:", err);
      setSubmitError("Failed to submit. Please check your internet connection.");
      setIsSubmitting(false);
    }
  };

  // Compute SVG line path connecting found numbers
  const renderSvgPath = (foundCount: number, strokeColor: string) => {
    if (foundCount < 2) return null;
    let pathD = "";
    for (let num = 1; num <= foundCount; num++) {
      const pos = BOARD_POSITIONS[num - 1];
      if (!pos) continue;
      const px = (pos[0] / 100) * boardDimensions.width;
      const py = (pos[1] / 100) * boardDimensions.height;
      if (num === 1) {
        pathD += `M ${px.toFixed(1)} ${py.toFixed(1)}`;
      } else {
        pathD += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
      }
    }

    return (
      <svg className={styles.boardSvgLayer}>
        <path
          d={pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeDasharray="6,4"
        />
      </svg>
    );
  };

  // Pre-phase instruction screen: purpose, exact task, and what to expect, before each phase begins
  const renderGuideScreen = (guide: PhaseGuideContent, onContinue: () => void) => (
    <div className={styles.introLayout}>
      <div className={styles.introCard}>
        <div className={styles.introBadge}>{guide.eyebrow}</div>
        <h1 className={styles.introTitle}>{guide.title}</h1>
        <p className={styles.introSubtitle}>{guide.purpose}</p>

        <div className={styles.stepsBox}>
          <div className={styles.stepsHeader}>What you&apos;ll do</div>
          {guide.whatYoullDo.map((item, idx) => (
            <div className={styles.stepRow} key={idx}>
              <div className={styles.stepNumber}>{idx + 1}</div>
              <div>{item}</div>
            </div>
          ))}
        </div>

        <div className={styles.guideNoteBox}>
          <div className={styles.guideNoteLabel}>Good to know</div>
          {guide.goodToKnow.map((item, idx) => (
            <div className={styles.guideNoteText} key={idx}>
              {item}
            </div>
          ))}
        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: "100%", padding: "14px", fontSize: "15px", fontWeight: 700, marginTop: "24px" }}
          onClick={onContinue}
        >
          {guide.cta} →
        </button>
      </div>
    </div>
  );

  return (
    <div className={styles.testContainer}>
      <LiveBackground />
      <Header user={user} />

      {/* ============================================================
          1. INTRO SCREEN
          ============================================================ */}
      {currentScreen === "intro" && (
        <div className={styles.introLayout}>
          <div className={styles.introCard}>
            <div className={styles.introBadge}>WORKSHOP EXERCISE</div>
            <h1 className={styles.introTitle}>{EXERCISE_TITLE}</h1>
            <p className={styles.introSubtitle}>{EXERCISE_SUBTITLE}</p>

            <div className={styles.stepsBox}>
              <div className={styles.stepsHeader}>Three parts to complete:</div>
              <div className={styles.stepRow}>
                <div className={styles.stepNumber}>1</div>
                <div>
                  <strong>Number exercise</strong> · 15 minutes
                  <br />
                  <span style={{ fontSize: "12.5px", color: "#64748b" }}>
                    Two phases: find numbers 1–60 on your own, then with guidance.
                  </span>
                </div>
              </div>
              <div className={styles.stepRow}>
                <div className={styles.stepNumber}>2</div>
                <div>
                  <strong>Case studies</strong>
                  <br />
                  <span style={{ fontSize: "12.5px", color: "#64748b" }}>
                    Five workplace scenarios: decide coaching, counseling or both with justification.
                  </span>
                </div>
              </div>
              <div className={styles.stepRow}>
                <div className={styles.stepNumber}>3</div>
                <div>
                  <strong>My learning</strong>
                  <br />
                  <span style={{ fontSize: "12.5px", color: "#64748b" }}>
                    Record your key learning points, keep doing, and stop doing reflections.
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: "100%", padding: "14px", fontSize: "15px", fontWeight: 700 }}
              onClick={() => setCurrentScreen("phase1-guide")}
            >
              Begin Phase 1 →
            </button>
          </div>
        </div>
      )}

      {currentScreen === "phase1-guide" &&
        renderGuideScreen(PHASE_GUIDES.phase1, handleStartPhase1)}

      {/* ============================================================
          2. PHASE 1 SCREEN
          ============================================================ */}
      {currentScreen === "phase1" && (
        <div className={styles.boardLayout}>
          {/* Left Board Card */}
          <div className={styles.boardCard}>
            <div className={styles.boardHeader}>
              <div className={styles.boardTitle}>Phase 1 — Telling</div>
              <span className={styles.boardBadge}>Phase 1 of 2</span>
            </div>

            <div className={styles.boardArea} ref={boardRef}>
              {renderSvgPath(p1Found, "rgba(0,0,0,0.2)")}

              {BOARD_POSITIONS.map((pos, idx) => {
                const num = idx + 1;
                const isFound = num <= p1Found;

                return (
                  <button
                    key={num}
                    type="button"
                    aria-label={`Number ${num}`}
                    className={`${styles.numBtn} ${isFound ? styles.numBtnFound : ""}`}
                    style={{
                      left: `${pos[0]}%`,
                      top: `${pos[1]}%`,
                      zIndex: getNumberZIndex(num, p1Found),
                    }}
                    onClick={() => handleNumberClick(1, num)}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Sticky Sidebar */}
          <div className={styles.sidebar}>
            <div>
              <div className={styles.timerCard}>
                <div className={styles.timerLabel}>Shared Timer (15 Min)</div>
                <div
                  className={`${styles.timerDigits} ${
                    remainingSecs <= 60 ? styles.timerDigitsRed : ""
                  }`}
                >
                  {fmtTimer(remainingSecs)}
                </div>
              </div>

              <div className={styles.phaseInstructionBox}>
                <div className={styles.phaseName}>{PHASES[1].name}</div>
                <div className={styles.phaseInstruction}>{PHASES[1].instruction}</div>
              </div>

              <div className={styles.nextTargetBox}>
                <span className={styles.nextTargetLabel}>Next Number:</span>
                <span className={styles.nextTargetValue}>
                  {p1Found < 60 ? p1Found + 1 : "Done!"}
                </span>
              </div>

              <div className={styles.progressWrap}>
                <div className={styles.progressLabelRow}>
                  <span>Progress</span>
                  <span className="mono">{p1Found} / 60</span>
                </div>
                <div className={styles.progressBarTrack}>
                  <div
                    className={styles.progressBarFill}
                    style={{ width: `${(p1Found / 60) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: "100%", padding: "11px", fontSize: "13px" }}
                onClick={() => {
                  setSkipTargetPhase(1);
                  setShowSkipModal(true);
                }}
              >
                Phase 2 →
              </button>
            </div>
          </div>
        </div>
      )}

      {currentScreen === "phase2-guide" &&
        renderGuideScreen(PHASE_GUIDES.phase2, startPhase2)}

      {/* ============================================================
          3. PHASE 2 SCREEN
          ============================================================ */}
      {currentScreen === "phase2" && (
        <div className={styles.boardLayout}>
          {/* Left Board Card */}
          <div className={styles.boardCard}>
            <div className={styles.boardHeader}>
              <div className={styles.boardTitle}>Phase 2 — Coaching</div>
              <span className={`${styles.boardBadge} ${styles.boardBadgeP2}`}>
                Phase 2 of 2
              </span>
            </div>

            <div className={styles.boardArea} ref={boardRef}>
              {renderSvgPath(p2Found, "rgba(22,163,74,0.3)")}

              {BOARD_POSITIONS.map((pos, idx) => {
                const num = idx + 1;
                const isFound = num <= p2Found;
                const isNext = num === p2Found + 1;

                return (
                  <button
                    key={num}
                    type="button"
                    aria-label={`Number ${num}`}
                    className={`${styles.numBtn} ${
                      isFound
                        ? styles.numBtnFound
                        : isNext
                        ? styles.numBtnNextP2
                        : ""
                    }`}
                    style={{
                      left: `${pos[0]}%`,
                      top: `${pos[1]}%`,
                      zIndex: getNumberZIndex(num, p2Found),
                    }}
                    onClick={() => handleNumberClick(2, num)}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Sticky Sidebar */}
          <div className={styles.sidebar}>
            <div>
              <div className={styles.timerCard}>
                <div className={styles.timerLabel}>Shared Timer (15 Min)</div>
                <div
                  className={`${styles.timerDigits} ${
                    remainingSecs <= 60 ? styles.timerDigitsRed : ""
                  }`}
                >
                  {fmtTimer(remainingSecs)}
                </div>
              </div>

              <div className={styles.phaseInstructionBox}>
                <div className={styles.phaseName}>{PHASES[2].name}</div>
                <div className={styles.phaseInstruction}>{PHASES[2].instruction}</div>
              </div>

              <div className={styles.nextTargetBox}>
                <span className={styles.nextTargetLabel}>Next Number:</span>
                <span className={styles.nextTargetValue} style={{ color: "#16a34a" }}>
                  {p2Found < 60 ? p2Found + 1 : "Done!"}
                </span>
              </div>

              <div className={styles.progressWrap}>
                <div className={styles.progressLabelRow}>
                  <span>Progress</span>
                  <span className="mono">{p2Found} / 60</span>
                </div>
                <div className={styles.progressBarTrack}>
                  <div
                    className={`${styles.progressBarFill} ${styles.progressBarFillP2}`}
                    style={{ width: `${(p2Found / 60) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: "100%", padding: "11px", fontSize: "13px" }}
                onClick={() => {
                  setSkipTargetPhase(2);
                  setShowSkipModal(true);
                }}
              >
                Case studies →
              </button>
            </div>
          </div>
        </div>
      )}

      {currentScreen === "cases-guide" &&
        renderGuideScreen(PHASE_GUIDES.cases, () => setCurrentScreen("cases"))}

      {/* ============================================================
          4. CASE STUDIES SCREEN
          ============================================================ */}
      {currentScreen === "cases" && (
        <div className={styles.scrollContainer}>
          <div className={styles.screenInner}>
            {/* Banner */}
            <div className={styles.completionBanner}>
              <div className={styles.bannerTitle}>Number exercise complete</div>
              <div className={styles.bannerTimesGrid}>
                <div className={styles.bannerTimeCard}>
                  <div className={styles.bannerTimeLabel}>Phase 1 — Telling</div>
                  <div className={styles.bannerTimeValue}>
                    {fmtElapsed(p1StartedAt, p1EndedAt, p1Completed)}
                  </div>
                </div>
                <div className={styles.bannerTimeCard}>
                  <div className={styles.bannerTimeLabel}>Phase 2 — Coaching</div>
                  <div className={styles.bannerTimeValue}>
                    {fmtElapsed(p2StartedAt, p2EndedAt, p2Completed)}
                  </div>
                </div>
              </div>
            </div>

            {/* Directions Card */}
            <div className={styles.directionsCard}>
              <h2
                className="serif"
                style={{ fontSize: "20px", fontWeight: 700, marginBottom: "8px" }}
              >
                {CASES_HEADING}
              </h2>
              <p style={{ fontSize: "13.5px", color: "#475569", lineHeight: 1.6, margin: 0 }}>
                <strong>Directions: </strong>
                {CASES_DIRECTIONS}
              </p>
            </div>

            {/* 5 Case Cards */}
            {CASES.map((c) => {
              const currentChoice = casesState[c.id]?.choice || null;
              const currentJust = casesState[c.id]?.justification || "";

              const isCoachSelected = currentChoice === "c" || currentChoice === "b";
              const isCounselSelected = currentChoice === "s" || currentChoice === "b";

              return (
                <div key={c.id} className={styles.caseCard}>
                  <div className={styles.caseHeader}>
                    <span className={styles.caseNumber}>Case {c.id}</span>
                    <span style={{ fontSize: "15px", fontWeight: 700, color: "#0a1628" }}>
                      {c.name}
                    </span>
                  </div>

                  <p className={styles.caseText}>{c.text}</p>

                  <div className={styles.toggleGroup}>
                    <button
                      type="button"
                      className={`${styles.toggleBtn} ${
                        isCoachSelected ? styles.toggleBtnActive : ""
                      }`}
                      onClick={() => handleCaseToggle(c.id, "c")}
                    >
                      {isCoachSelected ? "✓ Coach" : "Coach"}
                    </button>

                    <button
                      type="button"
                      className={`${styles.toggleBtn} ${
                        isCounselSelected ? styles.toggleBtnActive : ""
                      }`}
                      onClick={() => handleCaseToggle(c.id, "s")}
                    >
                      {isCounselSelected ? "✓ Counsel" : "Counsel"}
                    </button>
                  </div>

                  {currentChoice && (
                    <div className={styles.justificationWrap}>
                      <div className={styles.justificationLabel}>
                        <span>Justification *</span>
                        <span className={styles.charCount}>
                          {currentJust.length} / {TEXT_MAX_LENGTH}
                        </span>
                      </div>
                      <textarea
                        className={styles.textarea}
                        placeholder="State your reasons for this choice…"
                        value={currentJust}
                        onChange={(e) => handleJustificationChange(c.id, e.target.value)}
                        maxLength={TEXT_MAX_LENGTH}
                      />
                      {currentJust.trim().length > 0 &&
                        checkTextQuality(currentJust, JUSTIFICATION_MIN_WORDS).isGibberish && (
                          <div className={styles.textQualityWarning}>
                            {checkTextQuality(currentJust, JUSTIFICATION_MIN_WORDS).reason}
                          </div>
                        )}
                      {caseCopyFlags[c.id] && (
                        <div className={styles.textQualityWarning}>
                          This repeats the case&apos;s own scenario text — please write your own reasoning instead.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {casesAreDegenerate && (
              <div
                style={{
                  background: "#fee2e2",
                  border: "1.5px solid #f87171",
                  borderRadius: 10,
                  padding: "12px 16px",
                  color: "#991b1b",
                  fontSize: "13px",
                  marginTop: "16px",
                }}
              >
                ⚠ The same (or near-identical) text appears in more than one case justification above — please write distinct reasoning for each case before continuing.
              </div>
            )}

            {/* Navigation CTA */}
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "24px" }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!areCasesReady}
                style={{ padding: "13px 32px", fontSize: "14px", fontWeight: 700 }}
                onClick={() => setCurrentScreen("learning-guide")}
              >
                Continue to My Learning →
              </button>
            </div>
          </div>
        </div>
      )}

      {currentScreen === "learning-guide" &&
        renderGuideScreen(PHASE_GUIDES.learning, () => setCurrentScreen("learning"))}

      {/* ============================================================
          5. MY LEARNING SCREEN
          ============================================================ */}
      {currentScreen === "learning" && (
        <div className={styles.scrollContainer}>
          <div className={styles.screenInner}>
            <div style={{ marginBottom: "24px" }}>
              <h1
                className="serif"
                style={{ fontSize: "26px", fontWeight: 700, color: "#0a1628", marginBottom: "6px" }}
              >
                {LEARNING_HEADING}
              </h1>
              <p style={{ fontSize: "13.5px", color: "#64748b", margin: 0 }}>
                {LEARNING_INTRO} {LEARNING_INTRO_NOTE}
              </p>
            </div>

            {submitError && (
              <div
                style={{
                  background: "#fee2e2",
                  border: "1.5px solid #f87171",
                  borderRadius: 10,
                  padding: "12px 16px",
                  color: "#991b1b",
                  fontSize: "13px",
                  marginBottom: "20px",
                }}
              >
                ⚠ {submitError}
              </div>
            )}

            {/* 3 Sections */}
            {LEARNING_SECTIONS.map((sec) => (
              <div key={sec.key} className={styles.caseCard}>
                <div style={{ marginBottom: "14px" }}>
                  {sec.step && (
                    <div
                      className="mono"
                      style={{
                        fontSize: "10.5px",
                        fontWeight: 700,
                        color: "var(--b600, #1e40af)",
                        textTransform: "uppercase",
                        letterSpacing: "0.1em",
                        marginBottom: "4px",
                      }}
                    >
                      {sec.step}
                    </div>
                  )}
                  <h2 style={{ fontSize: "16px", fontWeight: 700, color: "#0a1628", margin: 0 }}>
                    {sec.title}
                  </h2>
                  {sec.prompt && (
                    <p style={{ fontSize: "13px", color: "#64748b", marginTop: "4px", margin: 0 }}>
                      {sec.prompt}
                    </p>
                  )}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  {[0, 1, 2].map((idx) => {
                    const val = learningState[sec.key][idx] || "";
                    return (
                      <div key={idx}>
                        <div className={styles.justificationLabel}>
                          <span>Response {idx + 1} *</span>
                          <span className={styles.charCount}>
                            {val.length} / {TEXT_MAX_LENGTH}
                          </span>
                        </div>
                        <textarea
                          className={styles.textarea}
                          placeholder={`Enter response ${idx + 1}…`}
                          value={val}
                          onChange={(e) => handleLearningChange(sec.key, idx, e.target.value)}
                          maxLength={TEXT_MAX_LENGTH}
                        />
                        {val.trim().length > 0 &&
                          checkTextQuality(val, LEARNING_MIN_WORDS).isGibberish && (
                            <div className={styles.textQualityWarning}>
                              {checkTextQuality(val, LEARNING_MIN_WORDS).reason}
                            </div>
                          )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {learningAreDegenerate && (
              <div
                style={{
                  background: "#fee2e2",
                  border: "1.5px solid #f87171",
                  borderRadius: 10,
                  padding: "12px 16px",
                  color: "#991b1b",
                  fontSize: "13px",
                  marginTop: "4px",
                  marginBottom: "20px",
                }}
              >
                ⚠ The same (or near-identical) text appears in more than one reflection response above — please write a distinct response for each one before submitting.
              </div>
            )}

            {/* Bottom Actions */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: "24px",
              }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: "12px 24px", fontSize: "13.5px" }}
                onClick={() => setCurrentScreen("cases")}
              >
                ← Back to case studies
              </button>

              <button
                type="button"
                className="btn btn-primary"
                disabled={!areLearningReady || isSubmitting}
                style={{ padding: "13px 36px", fontSize: "14px", fontWeight: 700 }}
                onClick={handleSubmitAll}
              >
                {isSubmitting ? "Submitting…" : "Submit Exercise →"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          TIMEOUT MODAL
          ============================================================ */}
      {showTimeoutModal && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modalCard}>
            <div style={{ fontSize: "36px", marginBottom: "12px" }}>⏱</div>
            <h2 className={styles.modalTitle}>Time&apos;s up</h2>
            <p className={styles.modalText}>
              Your 15-minute window has ended. You will now continue directly to the case studies.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: "100%", padding: "12px", fontSize: "14px", fontWeight: 700 }}
              onClick={() => {
                setShowTimeoutModal(false);
                setCurrentScreen("cases-guide");
              }}
            >
              Continue →
            </button>
          </div>
        </div>
      )}

      {/* ============================================================
          SKIP CONFIRMATION MODAL
          ============================================================ */}
      {showSkipModal && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modalCard}>
            <div style={{ fontSize: "36px", marginBottom: "12px" }}>⚠️</div>
            <h2 className={styles.modalTitle}>Skip this phase?</h2>
            <p className={styles.modalText}>
              It will be recorded as not completed.
            </p>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ flex: 1, padding: "11px" }}
                onClick={() => setShowSkipModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1, padding: "11px", background: "#dc2626", borderColor: "#dc2626" }}
                onClick={handleConfirmSkip}
              >
                Skip phase
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
