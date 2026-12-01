import Link from "next/link";
import { CanvasBackground } from "@/components/ui/CanvasBackground";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";

export default function TermsAndConditionsPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 20px",
        background: "var(--surface, #f8fafc)",
      }}
    >
      <CanvasBackground active={true} />

      <main
        style={{
          maxWidth: "760px",
          width: "100%",
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          gap: "18px",
          margin: "auto",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Link
            href="/dashboard"
            className="btn btn-secondary"
            style={{
              padding: "7px 14px",
              fontSize: "12px",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            ← Back to dashboard
          </Link>

          <div style={{ background: "#fff", borderRadius: 8, padding: "4px 10px", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
            <InfopaceLogo height={28} />
          </div>
        </div>

        <div
          className="ob-glass"
          style={{
            padding: "36px 36px",
            borderRadius: 16,
            background: "rgba(255, 255, 255, 0.95)",
            border: "1.5px solid var(--border, #cbd5e1)",
          }}
        >
          <div
            style={{
              borderBottom: "1.5px solid var(--border, #e2e8f0)",
              paddingBottom: "16px",
              marginBottom: "24px",
            }}
          >
            <div
              className="mono"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "var(--b500, #1d4ed8)",
                letterSpacing: ".12em",
                textTransform: "uppercase",
                marginBottom: 6,
              }}
            >
              LEGAL &amp; COMPLIANCE
            </div>
            <h1
              className="serif"
              style={{
                fontSize: "28px",
                fontWeight: 700,
                color: "var(--b900, #0a1628)",
                margin: "0 0 6px 0",
              }}
            >
              Terms and conditions
            </h1>
            <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
              Infopace Management Pvt. Ltd. · Bengaluru
            </p>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "20px",
              fontSize: "13.5px",
              lineHeight: 1.65,
              color: "#334155",
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: "15px",
                  fontWeight: 700,
                  color: "var(--b900, #0a1628)",
                  marginBottom: "6px",
                }}
              >
                1. Exercise Overview &amp; Self-Development Purpose
              </h2>
              <p>
                Exercise on Decision Making is a branching-scenario psychometric tool. You play a manager facing a problem with one of your people. At each decision point you choose an action and write down why; your choices decide which page you go to next and how the story ends. You then record your learning points. It takes up to 10 minutes.
              </p>
              <p style={{ marginTop: "6px" }}>
                This tool has been designed solely as a self-awareness and professional development instrument. It explores managerial decision-making in workplace dilemmas and does not evaluate clinical conditions or predict definitive business outcomes.
              </p>
            </div>

            <div>
              <h2
                style={{
                  fontSize: "15px",
                  fontWeight: 700,
                  color: "var(--b900, #0a1628)",
                  marginBottom: "6px",
                }}
              >
                2. User Responses &amp; Completion Guidelines
              </h2>
              <p>
                By taking the exercise, participants acknowledge that results reflect their responses at the time of the exercise. An attempt must be submitted within 10 minutes of starting. Responses and decisions are stored securely to generate your exercise report.
              </p>
            </div>

            <div>
              <h2
                style={{
                  fontSize: "15px",
                  fontWeight: 700,
                  color: "var(--b900, #0a1628)",
                  marginBottom: "6px",
                }}
              >
                3. Intellectual Property Rights
              </h2>
              <p>
                All psychometric content, methodologies, questionnaires, scoring algorithms, reports, graphics, and related intellectual property remain the exclusive property of Infopace Management Pvt. Ltd. and may not be copied, reproduced, modified, or distributed without prior written consent.
              </p>
            </div>

            <div>
              <h2
                style={{
                  fontSize: "15px",
                  fontWeight: 700,
                  color: "var(--b900, #0a1628)",
                  marginBottom: "6px",
                }}
              >
                4. Limitation of Liability
              </h2>
              <p>
                The reports are intended to support decision-making and should not be considered a substitute for professional legal, financial, or business advice. Infopace Management Pvt. Ltd. makes no warranties, expressed or implied, regarding specific job performance or business outcomes resulting from the use of this report.
              </p>
            </div>

            <div
              style={{
                background: "var(--b50, #eff6ff)",
                border: "1px solid var(--b200, #bfdbfe)",
                borderRadius: 8,
                padding: "14px 18px",
                marginTop: 6,
                fontSize: "12px",
                color: "var(--b900, #0a1628)",
              }}
            >
              <strong>Infopace Management Pvt. Ltd.</strong>
              <br />
              2nd Floor, Halkatti Icon, 14, Sankey Rd, Sadashiva Nagar, Guttahalli, Bengaluru, Karnataka 560003
              <br />
              Email: info@infopaceindia.com &nbsp;|&nbsp; Phone: +91 9845263775
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
