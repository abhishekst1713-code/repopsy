"use client";

import React, { useTransition, useState } from "react";
import { useRouter } from "next/navigation";

interface NavButtonProps {
  href: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
  loadingText?: string;
  disabled?: boolean;
  title?: string;
  onClick?: () => void;
}

export function NavButton({
  href,
  className = "btn btn-primary",
  style,
  children,
  loadingText = "Loading…",
  disabled = false,
  title,
  onClick,
}: NavButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [clicked, setClicked] = useState(false);

  const isLoading = isPending || clicked;

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isLoading || disabled) return;
    setClicked(true);
    if (onClick) {
      onClick();
    }
    startTransition(() => {
      router.push(href);
    });
  };

  return (
    <button
      type="button"
      title={title}
      onClick={handleClick}
      disabled={isLoading || disabled}
      className={className}
      style={{
        ...style,
        opacity: isLoading ? 0.75 : undefined,
        cursor: isLoading || disabled ? "not-allowed" : "pointer",
        pointerEvents: isLoading ? "none" : "auto",
      }}
    >
      {isLoading ? (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 7, justifyContent: "center" }}>
          <span className="btn-spinner" />
          <span>{loadingText}</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
}
