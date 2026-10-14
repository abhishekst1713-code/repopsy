/* eslint-disable @next/next/no-img-element */
"use client";
import React from "react";

interface InfopaceLogoProps {
  height?: number;
  pill?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export function InfopaceLogo({
  height = 40,
  pill = false,
  className,
  style,
}: InfopaceLogoProps) {
  const img = (
    <img
      src="/infopace-logo.png"
      alt="Infopace"
      className={className}
      style={{
        height: `${height}px`,
        width: "auto",
        maxWidth: "100%",
        objectFit: "contain",
        display: "block",
        ...style,
      }}
    />
  );

  if (pill) {
    return (
      <div
        style={{
          background: "#ffffff",
          borderRadius: "9999px",
          padding: "4px 12px",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 1px 4px rgba(0, 0, 0, 0.12)",
          flexShrink: 0,
        }}
      >
        {img}
      </div>
    );
  }

  return img;
}
