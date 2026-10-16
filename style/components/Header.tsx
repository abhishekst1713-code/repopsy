"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";
import { createClient } from "@/lib/supabase/client";
import styles from "./Header.module.css";

export interface HeaderUser {
  name?: string | null;
  email?: string | null;
}

interface HeaderProps {
  user?: HeaderUser | null;
  extraRight?: React.ReactNode;
  hideLogo?: boolean;
}

export function Header({ user: propUser, extraRight, hideLogo }: HeaderProps) {
  const router = useRouter();
  const [user, setUser] = useState<HeaderUser | null>(propUser ?? null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  // If user prop was not provided, check client auth
  useEffect(() => {
    if (propUser !== undefined) {
      setUser(propUser);
      return;
    }
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) {
        setUser({
          name: data.user.user_metadata?.full_name || data.user.user_metadata?.name || null,
          email: data.user.email || null,
        });
      } else {
        setUser(null);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_, session) => {
      if (session?.user) {
        setUser({
          name: session.user.user_metadata?.full_name || session.user.user_metadata?.name || null,
          email: session.user.email || null,
        });
      } else {
        setUser(null);
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, [propUser]);

  // Close dropdown on click outside or Escape key
  useEffect(() => {
    if (!dropdownOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDropdownOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dropdownOpen]);

  const handleOpenAbout = () => {
    window.dispatchEvent(new CustomEvent("open-about-modal"));
  };

  const handleSignOut = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      setDropdownOpen(false);
      router.push("/");
      router.refresh();
    } catch (err) {
      console.warn("Sign out failed:", err);
    }
  };

  const fullName = user?.name || user?.email?.split("@")[0] || "User";
  const firstName = fullName.trim().split(" ")[0] || "User";
  const initials = fullName
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "U";

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        {/* Left: Logo on white pill (~32px) + Tool Name */}
        <Link href={user ? "/dashboard" : "/"} className={styles.brandLink}>
          {!hideLogo && (
            <div className={styles.logoPill}>
              <InfopaceLogo height={26} />
            </div>
          )}
          <span className={styles.toolName}>Leadership Style &amp; Adaptability</span>
        </Link>

        {/* Right: optional extra, user dropdown, ☰ About button */}
        <div className={styles.rightGroup}>
          {extraRight && <div className={styles.extraContainer}>{extraRight}</div>}

          {user && (
            <div className={styles.dropdownWrapper} ref={dropdownRef}>
              <button
                ref={triggerRef}
                type="button"
                className={styles.userButton}
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-haspopup="true"
                aria-expanded={dropdownOpen}
                aria-label={`User menu for ${fullName}`}
              >
                <div className={styles.avatarCircle}>{initials}</div>
                <span className={styles.firstNameText}>{firstName}</span>
                <svg
                  className={`${styles.chevron} ${dropdownOpen ? styles.chevronOpen : ""}`}
                  width="12"
                  height="12"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>

              {dropdownOpen && (
                <div className={styles.menuPanel} role="menu" aria-orientation="vertical">
                  <div className={styles.menuUserInfo}>
                    <div className={styles.menuUserName}>{fullName}</div>
                    {user.email && (
                      <div className={styles.menuUserEmail}>{user.email}</div>
                    )}
                  </div>
                  <div className={styles.menuDivider} />
                  <button
                    type="button"
                    role="menuitem"
                    className={styles.signOutItem}
                    onClick={handleSignOut}
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ☰ About Menu Button */}
          <button
            id="aboutMenuBtn"
            type="button"
            className={styles.aboutBtn}
            onClick={handleOpenAbout}
            aria-label="Open menu"
            title="Open menu"
          >
            ☰
          </button>
        </div>
      </div>
    </header>
  );
}
