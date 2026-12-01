"use client";

import React, { useTransition, useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";

// If a navigation never completes (e.g. the target route hangs or the push
// silently fails), this button would otherwise stay disabled with a spinner
// forever, with no way for the user to retry. This caps how long it waits
// before resetting itself.
const NAVIGATION_TIMEOUT_MS = 15000;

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
  const [timedOut, setTimedOut] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isLoading = (isPending || clicked) && !timedOut;

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isLoading || disabled) return;
    setClicked(true);
    setTimedOut(false);
    if (onClick) {
      onClick();
    }
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setTimedOut(true);
      setClicked(false);
    }, NAVIGATION_TIMEOUT_MS);
    try {
      startTransition(() => {
        router.push(href);
      });
    } catch (err) {
      console.error("Navigation failed:", err);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      setClicked(false);
      setTimedOut(true);
    }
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
