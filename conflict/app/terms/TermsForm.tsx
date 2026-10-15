"use client";

import { useState } from "react";
import { acceptTermsAndCreateAssessment } from "./actions";

export function TermsForm() {
  const [agreed, setAgreed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) return;
    setIsSubmitting(true);
    try {
      await acceptTermsAndCreateAssessment();
    } catch (err) {
      console.error(err);
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Interactive Checkbox */}
      <div
        onClick={() => setAgreed((c) => !c)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          cursor: "pointer",
          marginBottom: 24,
          userSelect: "none",
        }}
      >
        <div
          style={{
            width: 20,
            height: 20,
            borderRadius: 5,
            flexShrink: 0,
            border: `1.5px solid ${agreed ? "var(--b500)" : "var(--border-strong)"}`,
            background: agreed ? "var(--b500)" : "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transition: "all .15s ease",
          }}
        >
          {agreed && (
            <svg width="12" height="10" viewBox="0 0 12 10" fill="none">
              <polyline
                points="1.5,5 4.5,8 10.5,1.5"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
        <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--b900)" }}>
          I have read and agree to the exercise terms and conditions.
        </span>
      </div>

      {/* Action Button */}
      <button
        type="submit"
        disabled={!agreed || isSubmitting}
        className="btn btn-primary"
        style={{
          width: "100%",
          padding: "13px",
          fontSize: "14px",
          fontWeight: 700,
          opacity: !agreed || isSubmitting ? 0.6 : 1,
        }}
      >
        {isSubmitting ? "Starting exercise…" : "Start exercise →"}
      </button>
    </form>
  );
}
