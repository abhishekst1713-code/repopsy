"use client";

import React, { useState } from "react";
import { CaseChoice } from "@/lib/coaching/content";

interface CaseItem {
  id: number;
  name: string;
  choice: CaseChoice;
  label: string;
  justification: string;
}

interface CaseChoicesListProps {
  cases: CaseItem[];
}

export function CaseChoicesList({ cases }: CaseChoicesListProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      {cases.map((c) => (
        <CaseCard key={c.id} item={c} />
      ))}
    </div>
  );
}

function CaseCard({ item }: { item: CaseItem }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = item.justification.length > 200;

  // Choice chip colors
  const chipBg =
    item.choice === "c"
      ? "#eff6ff"
      : item.choice === "s"
      ? "#f0fdf4"
      : "#faf5ff";
  const chipBorder =
    item.choice === "c"
      ? "#bfdbfe"
      : item.choice === "s"
      ? "#bbf7d0"
      : "#e9d5ff";
  const chipColor =
    item.choice === "c"
      ? "#1e40af"
      : item.choice === "s"
      ? "#15803d"
      : "#7e22ce";

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1.5px solid #e2e8f0",
        borderRadius: "14px",
        padding: "20px 22px",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.03)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "12px",
          flexWrap: "wrap",
          gap: "10px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span
            className="mono"
            style={{
              fontSize: "11px",
              fontWeight: 700,
              color: "#64748b",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
            }}
          >
            Case {item.id}
          </span>
          <span style={{ fontSize: "16px", fontWeight: 700, color: "#0a1628" }}>
            {item.name}
          </span>
        </div>

        <span
          style={{
            background: chipBg,
            border: `1px solid ${chipBorder}`,
            color: chipColor,
            padding: "4px 12px",
            borderRadius: "16px",
            fontSize: "12px",
            fontWeight: 700,
            letterSpacing: "0.04em",
          }}
        >
          {item.label}
        </span>
      </div>

      <div>
        <div
          style={{
            fontSize: "11px",
            fontWeight: 700,
            color: "#64748b",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            marginBottom: "6px",
          }}
        >
          Justification
        </div>
        <div
          style={{
            fontSize: "13.5px",
            lineHeight: 1.6,
            color: "#334155",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            display: expanded ? "block" : "-webkit-box",
            WebkitLineClamp: expanded ? "unset" : 3,
            WebkitBoxOrient: "vertical",
            overflow: expanded ? "visible" : "hidden",
          }}
        >
          {item.justification}
        </div>

        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            style={{
              marginTop: "8px",
              background: "none",
              border: "none",
              color: "#1d4ed8",
              fontSize: "12.5px",
              fontWeight: 600,
              cursor: "pointer",
              padding: 0,
            }}
          >
            {expanded ? "Show less ↑" : "Show more ↓"}
          </button>
        )}
      </div>
    </div>
  );
}
