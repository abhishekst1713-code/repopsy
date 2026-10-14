"use client";
import React from "react";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";

export function PitchSidebar() {
  return (
    <div className="ob-sidebar">
      <div className="ob-sidebar-accent" />
      <div>
        {/* Infopace Official Logo Card / White Pill */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "12px",
            padding: "8px 16px",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 4px 16px rgba(0, 0, 0, 0.18)",
            marginBottom: "28px",
          }}
        >
          <InfopaceLogo height={36} />
        </div>

        {/* Header Label */}
        <div
          className="mono"
          style={{
            fontSize: "11px",
            fontWeight: 700,
            color: "var(--b400)",
            letterSpacing: ".16em",
            textTransform: "uppercase",
            marginBottom: "12px",
          }}
        >
          MANAGERIAL RESPONSE EXERCISE
        </div>

        {/* Playfair Headline */}
        <h2
          className="serif"
          style={{
            fontSize: "26px",
            color: "#fff",
            lineHeight: 1.25,
            marginBottom: "14px",
            fontWeight: 700,
          }}
        >
          Understand how you manage before your team tells you.
        </h2>

        {/* Subtitle */}
        <p
          style={{
            fontSize: "12.5px",
            color: "rgba(255,255,255,0.72)",
            lineHeight: 1.7,
            marginBottom: "28px",
          }}
        >
          64 pairs of statements. Pick the one that sounds more like you. See your management style profile at the end.
        </p>

        {/* Stat Numbers */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            marginBottom: "28px",
            paddingBottom: "24px",
            borderBottom: "1px solid rgba(255,255,255,0.12)",
          }}
        >
          <div>
            <div
              className="mono"
              style={{ fontSize: "22px", fontWeight: 600, color: "var(--b300)" }}
            >
              64
            </div>
            <div
              style={{
                fontSize: "11px",
                color: "rgba(255,255,255,0.55)",
                marginTop: "2px",
              }}
            >
              Statement pairs
            </div>
          </div>

          <div>
            <div
              className="mono"
              style={{ fontSize: "22px", fontWeight: 600, color: "var(--b300)" }}
            >
              8
            </div>
            <div
              style={{
                fontSize: "11px",
                color: "rgba(255,255,255,0.55)",
                marginTop: "2px",
              }}
            >
              Management styles
            </div>
          </div>

          <div>
            <div
              className="mono"
              style={{ fontSize: "22px", fontWeight: 600, color: "var(--b300)" }}
            >
              30 min
            </div>
            <div
              style={{
                fontSize: "11px",
                color: "rgba(255,255,255,0.55)",
                marginTop: "2px",
              }}
            >
              Time limit
            </div>
          </div>
        </div>

        {/* Checklist */}
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {[
            "Choose between two statements, 64 times",
            "8 distinct management styles scored",
            "Immediate profile upon completion",
            "Optional guided reflection steps",
            "Downloadable PDF report",
          ].map((item) => (
            <div
              key={item}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontSize: "12px",
                color: "rgba(255,255,255,0.8)",
              }}
            >
              <span
                style={{
                  width: "18px",
                  height: "18px",
                  borderRadius: "50%",
                  background: "rgba(59,130,246,0.25)",
                  color: "var(--b300)",
                  display: "grid",
                  placeItems: "center",
                  fontSize: "10px",
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                ✓
              </span>
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          fontSize: "10.5px",
          color: "rgba(255,255,255,0.4)",
          lineHeight: 1.5,
          marginTop: "24px",
        }}
      >
        End-to-end encrypted.
        <br />
        Never shared with third parties.
      </div>
    </div>
  );
}
