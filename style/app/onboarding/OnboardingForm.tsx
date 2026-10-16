"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { saveProfile, OnboardingState } from "./actions";

interface OnboardingFormProps {
  initialFullName: string;
  initialEmail: string;
}

export function OnboardingForm({
  initialFullName,
  initialEmail,
}: OnboardingFormProps) {
  const [state, formAction, isPending] = useActionState<
    OnboardingState | undefined,
    FormData
  >(saveProfile, undefined);

  const [phone, setPhone] = useState("");

  return (
    <form action={formAction}>
      {state?.message && (
        <div
          className="field-err"
          style={{
            background: "var(--err-bg)",
            border: "1px solid var(--err-border)",
            borderRadius: 8,
            padding: "10px 14px",
            marginBottom: 20,
            fontSize: "12.5px",
          }}
        >
          ⚠ {state.message}
        </div>
      )}

      <div className="fg" style={{ gap: 18 }}>
        {/* Full Name & Email */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div className="fd">
            <label htmlFor="full_name">Full name *</label>
            <input
              id="full_name"
              name="full_name"
              type="text"
              defaultValue={initialFullName}
              placeholder="e.g. Jane Doe"
              className={state?.errors?.full_name ? "err" : ""}
              required
            />
            {state?.errors?.full_name && (
              <span className="field-err">⚠ {state.errors.full_name}</span>
            )}
          </div>

          <div className="fd">
            <label htmlFor="email">Email address *</label>
            <input
              id="email"
              name="email"
              type="email"
              defaultValue={initialEmail}
              readOnly
              style={{
                background: "rgba(0, 0, 0, 0.04)",
                color: "#64748b",
                cursor: "not-allowed",
              }}
            />
            <span className="hint">Verified with your account.</span>
          </div>
        </div>

        {/* Phone number */}
        <div className="fd">
          <label htmlFor="phone">Phone number (10 digits) *</label>
          <div style={{ display: "flex", gap: 8 }}>
            <div
              className="mono"
              style={{
                width: 72,
                flexShrink: 0,
                display: "grid",
                placeItems: "center",
                background: "var(--b50)",
                border: "1.5px solid var(--border-strong)",
                borderRadius: 7,
                fontSize: "13px",
                fontWeight: 600,
                color: "var(--b700)",
              }}
            >
              🇮🇳 +91
            </div>

            <div style={{ position: "relative", flex: 1 }}>
              <input
                id="phone"
                name="phone"
                type="tel"
                maxLength={10}
                value={phone}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                  setPhone(digits);
                }}
                placeholder="9876543210"
                className={state?.errors?.phone ? "err" : ""}
                style={{ paddingRight: 50 }}
                required
              />
              <span
                className="mono"
                style={{
                  position: "absolute",
                  right: 10,
                  top: "50%",
                  transform: "translateY(-50%)",
                  fontSize: "10.5px",
                  color: "#64748b",
                }}
              >
                {phone.length}/10
              </span>
            </div>
          </div>
          {state?.errors?.phone && (
            <span className="field-err">⚠ {state.errors.phone}</span>
          )}
        </div>

        {/* Organization & Designation */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div className="fd">
            <label htmlFor="organization">Organization *</label>
            <input
              id="organization"
              name="organization"
              type="text"
              placeholder="e.g. Acme Corp"
              className={state?.errors?.organization ? "err" : ""}
              required
            />
            {state?.errors?.organization && (
              <span className="field-err">⚠ {state.errors.organization}</span>
            )}
          </div>

          <div className="fd">
            <label htmlFor="designation">Designation / Role *</label>
            <input
              id="designation"
              name="designation"
              type="text"
              placeholder="e.g. Senior Manager"
              className={state?.errors?.designation ? "err" : ""}
              required
            />
            {state?.errors?.designation && (
              <span className="field-err">⚠ {state.errors.designation}</span>
            )}
          </div>
        </div>

        {/* Address */}
        <div className="fd">
          <label htmlFor="address">Work location / address *</label>
          <textarea
            id="address"
            name="address"
            rows={3}
            placeholder="Office address or city"
            className={state?.errors?.address ? "err" : ""}
            required
          />
          {state?.errors?.address && (
            <span className="field-err">⚠ {state.errors.address}</span>
          )}
        </div>

        {/* Consent */}
        <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 4 }}>
          <label
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              fontSize: "12.5px",
              color: "#334155",
              cursor: "pointer",
              lineHeight: 1.5,
            }}
          >
            <input
              type="checkbox"
              name="consent"
              value="true"
              required
              style={{
                width: 16,
                height: 16,
                marginTop: 2,
                cursor: "pointer",
                accentColor: "var(--b500)",
              }}
            />
            <span>
              I consent to providing my details for Leadership Style &amp; Adaptability. Learn more in our{" "}
              <Link
                href="/privacy"
                target="_blank"
                style={{ color: "var(--b500)", fontWeight: 600, textDecoration: "underline" }}
              >
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {state?.errors?.consent && (
            <span className="field-err">⚠ {state.errors.consent}</span>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
          <button
            type="submit"
            disabled={isPending}
            className="btn btn-primary"
            style={{ padding: "12px 32px", fontSize: "13.5px" }}
          >
            {isPending ? "Saving profile…" : "Continue to Dashboard →"}
          </button>
        </div>
      </div>
    </form>
  );
}
