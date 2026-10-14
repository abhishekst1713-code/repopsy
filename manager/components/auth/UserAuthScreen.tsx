"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { PitchSidebar } from "@/components/ui/PitchSidebar";
import { CanvasBackground } from "@/components/ui/CanvasBackground";
import { createClient } from "@/lib/supabase/client";
import { FEATURE_PASSWORD_RESET } from "@/lib/config";

const AUTH_TIMEOUT_MS = 15000;
const TIMEOUT_ERROR_MSG =
  "This is taking longer than expected. Please check your connection and try again.";

function withTimeout<T>(promise: Promise<T>, ms = AUTH_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error("AUTH_TIMEOUT"));
    }, ms);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function formatPlainErrorMessage(err: unknown, fallback: string): string {
  if (!err) return fallback;
  let raw = "";
  if (err instanceof Error) {
    raw = err.message;
  } else if (typeof err === "object" && err !== null && "message" in err) {
    raw = String((err as { message: unknown }).message);
  } else if (typeof err === "string") {
    raw = err;
  } else {
    return fallback;
  }

  raw = raw.replace(/^(AuthApiError|AuthRetryableFetchError|Error):\s*/i, "").trim();

  const lower = raw.toLowerCase();
  if (!raw || lower === "[object object]") {
    return fallback;
  }

  if (
    lower.includes("failed to fetch") ||
    lower.includes("fetch failed") ||
    lower.includes("networkerror") ||
    lower.includes("network request failed") ||
    lower.includes("load failed")
  ) {
    return "Unable to connect. Please check your internet connection and try again.";
  }

  if (
    lower.includes("rate limit") ||
    lower.includes("too many requests") ||
    lower.includes("over_request_rate_limit") ||
    lower.includes("over_email_send_rate_limit")
  ) {
    return "Too many attempts. Please wait a few moments and try again.";
  }

  if (lower.includes("popup closed") || lower.includes("access_denied")) {
    return "Sign in was cancelled. Please try again.";
  }

  if (lower.includes("email not confirmed")) {
    return "Please confirm your email address before signing in.";
  }

  if (lower.includes("already registered") || lower.includes("already exists")) {
    return "An account with this email already exists.";
  }

  if (lower.includes("weak password") || lower.includes("password should be at least")) {
    return "Password must be at least 8 characters.";
  }

  return raw;
}

export function UserAuthScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<React.ReactNode>("");

  const supabase = createClient();

  const handlePostAuthRedirect = async (userId: string) => {
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", userId)
        .maybeSingle();

      if (profile) {
        router.push("/dashboard");
      } else {
        router.push("/onboarding");
      }
      router.refresh();
    } catch {
      router.push("/onboarding");
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError("");
    try {
      const { error: err } = await withTimeout(
        supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : "",
          },
        })
      );
      if (err) throw err;
    } catch (err: unknown) {
      setLoading(false);
      if (err instanceof Error && err.message === "AUTH_TIMEOUT") {
        setError(TIMEOUT_ERROR_MSG);
      } else {
        setError(formatPlainErrorMessage(err, "Google sign in failed. Please try again."));
      }
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Please fill in both email and password.");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const { data, error: err } = await withTimeout(
        supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        })
      );

      if (err) {
        const msg = err.message.toLowerCase();
        if (
          msg.includes("invalid login credentials") ||
          msg.includes("invalid_credentials") ||
          msg.includes("invalid credentials") ||
          msg.includes("email not confirmed")
        ) {
          setError(
            <span>
              <span>Invalid email or password.</span>
              <span style={{ display: "block", marginTop: 4 }}>
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setTab("signup");
                    setError("");
                  }}
                  style={{
                    color: "var(--b500)",
                    textDecoration: "underline",
                    fontWeight: 600,
                    background: "none",
                    border: "none",
                    padding: 0,
                    cursor: "pointer",
                  }}
                >
                  Create one
                </button>
              </span>
              <span
                style={{
                  display: "block",
                  marginTop: 2,
                  fontSize: "11px",
                  opacity: 0.85,
                }}
              >
                Signed up with Google? Use Continue with Google above.
              </span>
            </span>
          );
        } else {
          setError(formatPlainErrorMessage(err, "Sign in failed. Please check your credentials and try again."));
        }
        setLoading(false);
        return;
      }

      if (data?.user) {
        try {
          await handlePostAuthRedirect(data.user.id);
        } catch {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    } catch (err: unknown) {
      setLoading(false);
      if (err instanceof Error && err.message === "AUTH_TIMEOUT") {
        setError(TIMEOUT_ERROR_MSG);
      } else {
        setError(formatPlainErrorMessage(err, "Sign in failed. Please try again."));
      }
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter your email.");
      return;
    }
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data, error: err } = await withTimeout(
        supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
        })
      );

      if (err) {
        const msg = err.message.toLowerCase();
        if (msg.includes("already registered") || msg.includes("already exists") || (err as { status?: number }).status === 422) {
          setError(
            <span>
              An account with this email already exists.{" "}
              <button
                type="button"
                onClick={() => {
                  setTab("signin");
                  setError("");
                }}
                style={{
                  color: "var(--b500)",
                  textDecoration: "underline",
                  fontWeight: 600,
                  background: "none",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                }}
              >
                Sign in instead.
              </button>
            </span>
          );
        } else if (msg.includes("weak password") || msg.includes("at least 8")) {
          setError("Use at least 8 characters.");
        } else {
          setError(formatPlainErrorMessage(err, "Failed to create account. Please try again."));
        }
        setLoading(false);
        return;
      }

      if (data?.user) {
        try {
          await handlePostAuthRedirect(data.user.id);
        } catch {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    } catch (err: unknown) {
      setLoading(false);
      if (err instanceof Error && err.message === "AUTH_TIMEOUT") {
        setError(TIMEOUT_ERROR_MSG);
      } else {
        setError(formatPlainErrorMessage(err, "Failed to create account. Please try again."));
      }
    }
  };

  return (
    <div className="ob-shell" style={{ height: "100vh", overflow: "hidden" }}>
      <CanvasBackground active={true} />

      {/* Floating ☰ About button */}
      <button
        id="aboutMenuBtn"
        type="button"
        className="landing-about-btn"
        onClick={() => window.dispatchEvent(new CustomEvent("open-about-modal"))}
        aria-label="Open menu"
        title="Menu / About Infopace"
      >
        ☰
      </button>

      <div className="ob-main" style={{ height: "100%" }}>
        <PitchSidebar />

        <div
          className="ob-form-panel"
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div style={{ maxWidth: "520px", width: "100%", margin: "auto" }}>
            <div className="ob-glass" style={{ padding: "34px 32px" }}>
              {/* Tab Selector */}
              <div
                style={{
                  display: "flex",
                  gap: 8,
                  marginBottom: 24,
                  borderBottom: "1.5px solid var(--border)",
                  paddingBottom: 12,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setTab("signin");
                    setError("");
                  }}
                  className={`ob-chip ${tab === "signin" ? "active" : ""}`}
                  style={{ flex: 1, textAlign: "center" }}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab("signup");
                    setError("");
                  }}
                  className={`ob-chip ${tab === "signup" ? "active" : ""}`}
                  style={{ flex: 1, textAlign: "center" }}
                >
                  Create account
                </button>
              </div>

              {/* Google OAuth Button */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                style={{
                  width: "100%",
                  padding: "11px 16px",
                  borderRadius: 8,
                  background: "#fff",
                  border: "1.5px solid var(--border)",
                  color: "#1e3050",
                  fontSize: "13px",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 10,
                  cursor: loading ? "default" : "pointer",
                  transition: "all .2s",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                  marginBottom: 20,
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                Continue with Google
              </button>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  marginBottom: 20,
                }}
              >
                <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
                <span
                  className="mono"
                  style={{
                    fontSize: "10px",
                    color: "#94a3b8",
                    textTransform: "uppercase",
                  }}
                >
                  or
                </span>
                <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
              </div>

              {/* Email Form */}
              <form onSubmit={tab === "signin" ? handleSignIn : handleSignUp}>
                <div className="fg" style={{ gap: 16 }}>
                  <div className="fd">
                    <label htmlFor="auth-email" className="auth-form-label">
                      Email address *
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setError("");
                      }}
                    />
                  </div>

                  <div className="fd">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <label htmlFor="auth-password" className="auth-form-label">
                        Password *
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        style={{
                          fontSize: "11px",
                          color: "var(--b500)",
                          fontWeight: 600,
                          padding: 0,
                        }}
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder={tab === "signup" ? "At least 8 characters" : "Your password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError("");
                      }}
                    />
                  </div>

                  {tab === "signup" && (
                    <div className="fd">
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <label htmlFor="auth-confirm-password" className="auth-form-label">
                          Confirm password *
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((p) => !p)}
                          style={{
                            fontSize: "11px",
                            color: "var(--b500)",
                            fontWeight: 600,
                            padding: 0,
                          }}
                        >
                          {showConfirmPassword ? "Hide" : "Show"}
                        </button>
                      </div>
                      <input
                        id="auth-confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        placeholder="Re-enter password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          setError("");
                        }}
                      />
                    </div>
                  )}

                  {FEATURE_PASSWORD_RESET && tab === "signin" && (
                    <div style={{ textAlign: "right", marginTop: -6 }}>
                      <a
                        href="/forgot-password"
                        style={{
                          fontSize: "11.5px",
                          color: "var(--b500)",
                          fontWeight: 600,
                        }}
                      >
                        Forgot password?
                      </a>
                    </div>
                  )}

                  {error && (
                    <div className="field-err" style={{ fontSize: "12px" }}>
                      ⚠ {error}
                    </div>
                  )}

                  <div style={{ marginTop: 12 }}>
                    <button
                      type="submit"
                      disabled={loading}
                      className="btn btn-primary"
                      style={{
                        width: "100%",
                        padding: "12px",
                        fontSize: "13.5px",
                        opacity: loading ? 0.7 : 1,
                      }}
                    >
                      {loading
                        ? tab === "signin"
                          ? "Signing in…"
                          : "Creating account…"
                        : tab === "signin"
                        ? "Sign in →"
                        : "Create account →"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>

          <div
            className="mono"
            style={{
              textAlign: "center",
              fontSize: "10px",
              color: "#94a3b8",
              letterSpacing: ".12em",
              marginTop: "24px",
            }}
          >
            ENCRYPTED · CONFIDENTIAL · NEVER SHARED
          </div>
        </div>
      </div>
    </div>
  );
}
