"use client";
import React, { useState, useEffect, useRef } from "react";
import { InfopaceLogo } from "./InfopaceLogo";

export function AboutModal() {
  const [open, setOpen] = useState(false);
  const modalRef = useRef<HTMLDivElement | null>(null);

  // Listen for open trigger from Header
  useEffect(() => {
    const handleOpen = () => setOpen(true);
    window.addEventListener("open-about-modal", handleOpen);
    return () => {
      window.removeEventListener("open-about-modal", handleOpen);
    };
  }, []);

  // Handle focus trap and escape key
  useEffect(() => {
    if (!open) {
      const trigger = document.getElementById("aboutMenuBtn");
      if (trigger) {
        trigger.focus();
      }
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }

      if (e.key === "Tab" && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    // Focus first focusable element inside modal
    setTimeout(() => {
      if (modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length > 0) {
          focusable[0].focus();
        }
      }
    }, 50);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      id="aboutModalBackdrop"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        background: "rgba(6, 18, 40, 0.68)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        display: "grid",
        placeItems: "center",
        padding: "20px",
        overflowY: "auto",
      }}
      onClick={() => setOpen(false)}
    >
      <div
        ref={modalRef}
        id="aboutModal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="aboutModalTitle"
        style={{
          background: "#fff",
          borderRadius: "20px",
          maxWidth: "520px",
          width: "100%",
          boxShadow: "0 24px 48px rgba(0, 0, 0, 0.28)",
          position: "relative",
          overflow: "hidden",
          margin: "auto",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Band */}
        <div
          style={{
            background: "linear-gradient(135deg, #0d2b52 0%, #1a6fc4 100%)",
            padding: "26px 28px 20px",
            textAlign: "center",
            position: "relative",
          }}
        >
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            style={{
              position: "absolute",
              top: "14px",
              right: "16px",
              background: "rgba(255, 255, 255, 0.15)",
              border: "none",
              borderRadius: "6px",
              width: "28px",
              height: "28px",
              fontSize: "16px",
              cursor: "pointer",
              color: "#fff",
              display: "grid",
              placeItems: "center",
            }}
          >
            ✕
          </button>

          {/* Logo on white pill */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: "12px",
              padding: "8px 18px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: "12px",
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.12)",
            }}
          >
            <InfopaceLogo height={36} />
          </div>

          <div
            id="aboutModalTitle"
            className="mono"
            style={{
              color: "#93c5fd",
              fontSize: "10.5px",
              fontWeight: 700,
              letterSpacing: ".16em",
              textTransform: "uppercase",
            }}
          >
            Coaching: Telling vs Coaching
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: "24px 28px", maxHeight: "calc(88vh - 120px)", overflowY: "auto" }}>
          {/* Tagline */}
          <div
            style={{
              fontSize: "12.5px",
              fontWeight: 700,
              color: "#1d4ed8",
              textTransform: "uppercase",
              letterSpacing: ".08em",
              marginBottom: "8px",
            }}
          >
            India&apos;s First Strategic Change Management Company
          </div>

          <p
            style={{
              fontSize: "13px",
              color: "#334155",
              lineHeight: 1.65,
              marginBottom: "16px",
            }}
          >
            <strong>Infopace Management Pvt. Ltd.</strong> has been a trusted partner for organizations navigating transformation, delivering value through deep expertise, behavioural science, data-driven innovation, people-centric solutions, and scalable SaaS platforms. We assist organizations accelerate innovation, build leadership capability, streamline operations with intelligent technologies, and achieve measurable business outcomes while empowering individuals and strengthening organizations.
          </p>

          {/* Stats row */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "10px",
              marginBottom: "20px",
            }}
          >
            {[
              { value: "25+", label: "Years of Impact" },
              { value: "850+", label: "Delighted Clients" },
              { value: "7000+", label: "Business Projects" },
            ].map(({ value, label }) => (
              <div
                key={label}
                style={{
                  background: "#eff6ff",
                  borderRadius: "10px",
                  padding: "12px 8px",
                  textAlign: "center",
                  border: "1px solid #dbeafe",
                }}
              >
                <div
                  className="mono"
                  style={{ fontSize: "19px", fontWeight: 700, color: "#1d4ed8" }}
                >
                  {value}
                </div>
                <div
                  style={{
                    fontSize: "9.5px",
                    color: "#475569",
                    fontWeight: 600,
                    marginTop: "2px",
                  }}
                >
                  {label}
                </div>
              </div>
            ))}
          </div>

          {/* About This Tool Box */}
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "14px 16px",
              marginBottom: "20px",
            }}
          >
            <div
              className="mono"
              style={{
                fontSize: "10px",
                fontWeight: 700,
                color: "#64748b",
                textTransform: "uppercase",
                letterSpacing: ".08em",
                marginBottom: "6px",
              }}
            >
              About this tool
            </div>
            <p
              style={{
                fontSize: "12.5px",
                color: "#334155",
                lineHeight: 1.6,
                margin: 0,
              }}
            >
              Coaching: Telling vs Coaching is a psychometric tool in three parts. First you find the numbers 1 to 60 twice — once without help and once with guidance — and compare the time each took. Then you decide whether five workplace situations need coaching, counseling or both, and justify each choice. Finally you record your learning points. The number exercise has a 15-minute limit.
            </p>
          </div>

          {/* Social Media Links */}
          <div style={{ marginBottom: "20px" }}>
            <div
              className="mono"
              style={{
                fontSize: "10px",
                fontWeight: 700,
                color: "#64748b",
                textTransform: "uppercase",
                letterSpacing: ".08em",
                marginBottom: "10px",
              }}
            >
              Connect with us
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {/* LinkedIn */}
              <a
                href="https://www.linkedin.com/company/infopace-management-pvt-ltd/"
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "#0a66c2",
                  color: "#fff",
                  borderRadius: "7px",
                  padding: "7px 12px",
                  fontSize: "11.5px",
                  fontWeight: 600,
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>
                LinkedIn
              </a>

              {/* YouTube */}
              <a
                href="https://www.youtube.com/@infopace8174"
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "#ff0000",
                  color: "#fff",
                  borderRadius: "7px",
                  padding: "7px 12px",
                  fontSize: "11.5px",
                  fontWeight: 600,
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" /></svg>
                YouTube
              </a>

              {/* Instagram */}
              <a
                href="https://www.instagram.com/infopace_india/"
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)",
                  color: "#fff",
                  borderRadius: "7px",
                  padding: "7px 12px",
                  fontSize: "11.5px",
                  fontWeight: 600,
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" /></svg>
                Instagram
              </a>

              {/* Facebook */}
              <a
                href="https://www.facebook.com/Infopace/"
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "#1877f2",
                  color: "#fff",
                  borderRadius: "7px",
                  padding: "7px 12px",
                  fontSize: "11.5px",
                  fontWeight: 600,
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
                Facebook
              </a>

              {/* X (Twitter) */}
              <a
                href="https://x.com/InfopaceL31094"
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "#000000",
                  color: "#fff",
                  borderRadius: "7px",
                  padding: "7px 12px",
                  fontSize: "11.5px",
                  fontWeight: 600,
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.259 5.63 5.905-5.63zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
                X
              </a>
            </div>
          </div>

          {/* Legal Links */}
          <div
            style={{
              display: "flex",
              gap: "14px",
              alignItems: "center",
              marginBottom: "12px",
              paddingTop: "6px",
            }}
          >
            <a
              href="/terms-and-conditions"
              style={{
                fontSize: "11px",
                color: "#64748b",
                fontWeight: 500,
                textDecoration: "underline",
              }}
            >
              Terms and conditions
            </a>
            <span style={{ fontSize: "11px", color: "#cbd5e1" }}>·</span>
            <a
              href="/privacy"
              style={{
                fontSize: "11px",
                color: "#64748b",
                fontWeight: 500,
                textDecoration: "underline",
              }}
            >
              Privacy policy
            </a>
          </div>

          {/* Footer */}
          <div
            style={{
              borderTop: "1px solid #e2e8f0",
              paddingTop: "14px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div
              className="mono"
              style={{
                fontSize: "9.5px",
                color: "#94a3b8",
                fontWeight: 600,
                letterSpacing: ".06em",
              }}
            >
              © {new Date().getFullYear()} INFOPACE MANAGEMENT PVT LTD
            </div>
            <a
              href="https://infopaceindia.com"
              target="_blank"
              rel="noreferrer"
              style={{
                fontSize: "11.5px",
                color: "#1d4ed8",
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              infopaceindia.com →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
