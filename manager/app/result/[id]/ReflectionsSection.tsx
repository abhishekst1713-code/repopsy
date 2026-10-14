"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface ReflectionsData {
  learning?: string[];
  keep?: string[];
  stop?: string[];
}

interface ReflectionsSectionProps {
  id: string;
  initialReflections: ReflectionsData | null;
}

export function ReflectionsSection({
  id,
  initialReflections,
}: ReflectionsSectionProps) {
  const router = useRouter();
  const [learning, setLearning] = useState<string[]>([
    initialReflections?.learning?.[0] || "",
    initialReflections?.learning?.[1] || "",
    initialReflections?.learning?.[2] || "",
  ]);
  const [keep, setKeep] = useState<string[]>([
    initialReflections?.keep?.[0] || "",
    initialReflections?.keep?.[1] || "",
    initialReflections?.keep?.[2] || "",
  ]);
  const [stop, setStop] = useState<string[]>([
    initialReflections?.stop?.[0] || "",
    initialReflections?.stop?.[1] || "",
    initialReflections?.stop?.[2] || "",
  ]);

  const [isSaving, setIsSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Enabled when at least one field has text
  const hasAnyText =
    learning.some((s) => s.trim().length > 0) ||
    keep.some((s) => s.trim().length > 0) ||
    stop.some((s) => s.trim().length > 0);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasAnyText) return;

    try {
      setIsSaving(true);
      setErrorMsg(null);
      setSavedMsg(false);

      const res = await fetch(`/api/manager/${id}/reflections`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reflections: {
            learning: learning.map((s) => s.trim()).filter(Boolean),
            keep: keep.map((s) => s.trim()).filter(Boolean),
            stop: stop.map((s) => s.trim()).filter(Boolean),
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to save reflection notes");
      } else {
        setSavedMsg(true);
        router.refresh();
      }
    } catch (err: unknown) {
      console.error(err);
      setErrorMsg("Network error saving reflections");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="ob-glass"
      style={{
        padding: "36px 36px",
        borderRadius: 16,
        background: "rgba(255, 255, 255, 0.95)",
      }}
    >
      <div style={{ marginBottom: 24, borderBottom: "1.5px solid var(--border)", paddingBottom: 16 }}>
        <div
          className="mono"
          style={{
            fontSize: "11px",
            fontWeight: 700,
            color: "var(--b500)",
            letterSpacing: ".12em",
            textTransform: "uppercase",
            marginBottom: 6,
          }}
        >
          OPTIONAL REFLECTION
        </div>
        <h2 className="serif" style={{ fontSize: "24px", fontWeight: 700, color: "var(--b900)", marginBottom: 4 }}>
          Add your reflections (optional)
        </h2>
        <p style={{ fontSize: "13px", color: "#6080a0" }}>
          Your answers are added to your report. You can skip this.
        </p>
      </div>

      <form onSubmit={handleSave}>
        {errorMsg && (
          <div
            className="field-err"
            style={{
              padding: "10px 14px",
              background: "var(--err-bg)",
              border: "1px solid var(--err-border)",
              borderRadius: 8,
              marginBottom: 20,
            }}
          >
            ⚠ {errorMsg}
          </div>
        )}

        {savedMsg && (
          <div
            style={{
              padding: "10px 14px",
              background: "#ecfdf5",
              border: "1px solid #a7f3d0",
              color: "#047857",
              borderRadius: 8,
              marginBottom: 20,
              fontSize: "13px",
              fontWeight: 600,
            }}
          >
            ✓ Your reflections have been saved and updated in your report.
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
          {/* Step 1 */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <span
                className="mono"
                style={{
                  background: "var(--b50)",
                  border: "1px solid var(--b200)",
                  color: "var(--b600)",
                  padding: "2px 8px",
                  borderRadius: 4,
                  fontSize: "10px",
                  fontWeight: 700,
                }}
              >
                Step 1
              </span>
              <h3 style={{ fontSize: "14px", fontWeight: 700, color: "var(--b900)" }}>
                Most significant learning points
              </h3>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {learning.map((val, idx) => (
                <div key={idx} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="mono" style={{ fontSize: "11px", color: "#64748b", width: 22, flexShrink: 0 }}>
                    0{idx + 1}
                  </span>
                  <input
                    type="text"
                    maxLength={500}
                    placeholder={`Learning point ${idx + 1} (optional)`}
                    value={val}
                    onChange={(e) => {
                      const next = [...learning];
                      next[idx] = e.target.value;
                      setLearning(next);
                      setSavedMsg(false);
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Step 2 */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <span
                className="mono"
                style={{
                  background: "var(--b50)",
                  border: "1px solid var(--b200)",
                  color: "var(--b600)",
                  padding: "2px 8px",
                  borderRadius: 4,
                  fontSize: "10px",
                  fontWeight: 700,
                }}
              >
                Step 2
              </span>
              <h3 style={{ fontSize: "14px", fontWeight: 700, color: "var(--b900)" }}>
                What I want to keep doing
              </h3>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {keep.map((val, idx) => (
                <div key={idx} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="mono" style={{ fontSize: "11px", color: "#64748b", width: 22, flexShrink: 0 }}>
                    0{idx + 1}
                  </span>
                  <input
                    type="text"
                    maxLength={500}
                    placeholder={`Action to sustain ${idx + 1} (optional)`}
                    value={val}
                    onChange={(e) => {
                      const next = [...keep];
                      next[idx] = e.target.value;
                      setKeep(next);
                      setSavedMsg(false);
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Step 3 */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <span
                className="mono"
                style={{
                  background: "var(--b50)",
                  border: "1px solid var(--b200)",
                  color: "var(--b600)",
                  padding: "2px 8px",
                  borderRadius: 4,
                  fontSize: "10px",
                  fontWeight: 700,
                }}
              >
                Step 3
              </span>
              <h3 style={{ fontSize: "14px", fontWeight: 700, color: "var(--b900)" }}>
                What I want to stop doing
              </h3>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {stop.map((val, idx) => (
                <div key={idx} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="mono" style={{ fontSize: "11px", color: "#64748b", width: 22, flexShrink: 0 }}>
                    0{idx + 1}
                  </span>
                  <input
                    type="text"
                    maxLength={500}
                    placeholder={`Habit or pattern to stop ${idx + 1} (optional)`}
                    value={val}
                    onChange={(e) => {
                      const next = [...stop];
                      next[idx] = e.target.value;
                      setStop(next);
                      setSavedMsg(false);
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Save button */}
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
            <button
              type="submit"
              disabled={!hasAnyText || isSaving}
              className="btn btn-primary"
              style={{
                padding: "10px 28px",
                fontSize: "13.5px",
                opacity: isSaving ? 0.75 : 1,
                cursor: !hasAnyText || isSaving ? "not-allowed" : "pointer",
              }}
            >
              {isSaving ? (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                  <span className="btn-spinner" />
                  <span>Saving…</span>
                </span>
              ) : (
                "Save reflections"
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
