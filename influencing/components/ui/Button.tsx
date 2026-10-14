"use client";
import type { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost" | "secondary";
  size?: "sm" | "md" | "lg";
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  style,
  ...props
}: ButtonProps) {
  const base = variant === "primary" ? "btn btn-primary" : variant === "ghost" ? "btn btn-ghost" : "btn btn-secondary";
  const sizes = { sm: "0.75rem 1rem", md: "0.85rem 1.4rem", lg: "1.05rem 1.8rem" };
  return (
    <button
      className={`${base} ${className}`}
      style={{
        padding: sizes[size],
        borderRadius: 8,
        fontSize: size === "sm" ? "0.75rem" : size === "lg" ? "0.95rem" : "0.85rem",
        fontWeight: 600,
        letterSpacing: "0.02em",
        cursor: props.disabled ? "not-allowed" : "pointer",
        opacity: props.disabled ? 0.6 : 1,
        ...style,
      }}
      {...props}
    >
      {children}
    </button>
  );
}
