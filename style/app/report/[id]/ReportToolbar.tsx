"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { NavButton } from "@/components/ui/NavButton";
import styles from "./page.module.css";

interface ReportToolbarProps {
  id: string;
  fullName: string;
  completionDateIso: string;
}

export function ReportToolbar({
  id,
  fullName,
  completionDateIso,
}: ReportToolbarProps) {
  const [generating, setGenerating] = useState(false);
  const [progressText, setProgressText] = useState("Preparing PDF…");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const searchParams = useSearchParams();

  // Preload html2canvas and jspdf when toolbar mounts
  const libsRef = useRef<{
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    html2canvas: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jsPDF: any;
  } | null>(null);

  useEffect(() => {
    Promise.all([import("html2canvas"), import("jspdf")])
      .then(([h2cMod, jspdfMod]) => {
        libsRef.current = {
          html2canvas: h2cMod.default,
          jsPDF: jspdfMod.default,
        };
      })
      .catch((err) => {
        console.warn("Preloading PDF libraries failed:", err);
      });
  }, []);

  const handleDownloadPdf = useCallback(async () => {
    if (generating) return;
    try {
      setGenerating(true);
      setErrorMsg(null);
      setProgressText("Preparing PDF…");

      // Resolve libraries (either already preloaded or load now)
      let html2canvas = libsRef.current?.html2canvas;
      let jsPDF = libsRef.current?.jsPDF;

      if (!html2canvas || !jsPDF) {
        const [h2cMod, jspdfMod] = await Promise.all([
          import("html2canvas"),
          import("jspdf"),
        ]);
        html2canvas = h2cMod.default;
        jsPDF = jspdfMod.default;
        libsRef.current = { html2canvas, jsPDF };
      }

      // Wait for fonts to be ready and load specific fonts
      if (typeof document !== "undefined" && document.fonts) {
        await document.fonts.ready;
        try {
          await Promise.all([
            document.fonts.load("400 16px Inter"),
            document.fonts.load("600 16px Inter"),
            document.fonts.load('700 48px "Playfair Display"'),
            document.fonts.load('500 16px "IBM Plex Mono"'),
          ]);
        } catch (fontErr) {
          console.warn("Font loading error:", fontErr);
        }
      }

      // Wait for all <img> on report pages to finish loading
      const images = Array.from(document.querySelectorAll<HTMLImageElement>(".report-page img"));
      await Promise.all(
        images.map((img) => {
          if (img.complete) return Promise.resolve();
          return new Promise<void>((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          });
        })
      );

      const pageElements = document.querySelectorAll<HTMLElement>(".report-page");
      if (!pageElements || pageElements.length === 0) {
        throw new Error("No report pages found.");
      }

      const total = pageElements.length;
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      for (let i = 0; i < total; i++) {
        setProgressText(`Preparing PDF… ${i + 1} / ${total}`);
        const pageEl = pageElements[i];
        if (i > 0) {
          pdf.addPage("a4", "portrait");
        }

        const canvas = await html2canvas(pageEl, {
          scale: 1.5,
          useCORS: true,
          logging: false,
          backgroundColor: "#ffffff",
          width: 794,
          height: 1123,
          windowWidth: 794,
          windowHeight: 1123,
          scrollX: 0,
          scrollY: -window.scrollY,
          onclone: (clonedDoc: Document) => {
            clonedDoc.documentElement.className = document.documentElement.className;
            clonedDoc.body.className = document.body.className;

            const fontLinks = document.querySelectorAll<HTMLLinkElement>(
              'link[rel="stylesheet"][href*="fonts.googleapis.com"], link[rel="preconnect"][href*="fonts.g"]'
            );
            fontLinks.forEach((link) => {
              if (!clonedDoc.head.querySelector(`link[href="${link.href}"]`)) {
                const clonedLink = link.cloneNode(true) as HTMLLinkElement;
                clonedDoc.head.appendChild(clonedLink);
              }
            });
          },
        });

        const imgData = canvas.toDataURL("image/jpeg", 0.85);
        pdf.addImage(imgData, "JPEG", 0, 0, 210, 297);
      }

      const safeName = fullName.replace(/[^a-zA-Z0-9_-]/g, "_");
      const dateStr = new Date(completionDateIso).toISOString().split("T")[0];
      const filename = `Leadership-Style-Adaptability_${safeName}_${dateStr}.pdf`;

      pdf.save(filename);
    } catch (err: unknown) {
      console.error("PDF generation failed:", err);
      setErrorMsg(
        "The PDF could not be created. Try again, or use your browser's Print → Save as PDF."
      );
    } finally {
      setGenerating(false);
      setProgressText("Preparing PDF…");
    }
  }, [completionDateIso, fullName, generating]);

  useEffect(() => {
    if (searchParams.get("autoDownload") === "true") {
      const timer = setTimeout(() => {
        handleDownloadPdf();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [searchParams, handleDownloadPdf]);

  return (
    <div className={`no-print ${styles.toolbar}`}>
      <div className={styles.toolbarInner}>
        <div className={styles.toolbarLeft}>
          <NavButton
            href={`/result/${id}`}
            className="btn btn-secondary"
            style={{ padding: "8px 18px", fontSize: "14px" }}
            loadingText="Opening result…"
          >
            ← Back to result
          </NavButton>
          <span className={styles.toolbarTitle}>Print & Export Preview (A4)</span>
        </div>

        <div className={styles.toolbarRight}>
          {errorMsg && <span className={styles.toolbarError}>{errorMsg}</span>}
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleDownloadPdf}
            disabled={generating}
            style={{
              padding: "8px 20px",
              fontSize: "14px",
              opacity: generating ? 0.75 : 1,
              cursor: generating ? "not-allowed" : "pointer",
            }}
          >
            {generating ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                <span className="btn-spinner" />
                <span>{progressText}</span>
              </span>
            ) : (
              "Download PDF"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
