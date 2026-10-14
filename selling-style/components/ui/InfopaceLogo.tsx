/* eslint-disable @next/next/no-img-element */
"use client";
import React from "react";

interface InfopaceLogoProps {
  height?: number;
  width?: number;
  pill?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export function InfopaceLogo({
  height = 40,
  width,
  pill = false,
  className,
  style,
}: InfopaceLogoProps) {
  // infopace-logo.png has real dimensions 500x213
  // height 44 -> width 103; height 56 -> width 131; height 30 -> width 70
  const calculatedWidth = width ?? Math.round(height * (500 / 213));

  const img = (
    <img
      src="/infopace-logo.png"
      alt="Infopace"
      width={calculatedWidth}
      height={height}
      className={className}
      style={{
        height: `${height}px`,
        width: `${calculatedWidth}px`,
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
