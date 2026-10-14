import Link from "next/link";
import { CanvasBackground } from "@/components/ui/CanvasBackground";
import { InfopaceLogo } from "@/components/ui/InfopaceLogo";

export default function PrivacyPage() {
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
            href="/"
            className="btn btn-secondary"
            style={{
              padding: "7px 14px",
              fontSize: "12px",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            ← Back to home
          </Link>

          <div style={{ background: "#fff", borderRadius: 8, padding: "4px 10px" }}>
            <InfopaceLogo height={28} />
          </div>
        </div>

        <div
          className="ob-glass"
          style={{
            padding: "36px 36px",
            borderRadius: 16,
            background: "rgba(255, 255, 255, 0.95)",
          }}
        >
          <div
            style={{
              borderBottom: "1.5px solid var(--border)",
              paddingBottom: "16px",
              marginBottom: "24px",
            }}
          >
            <div
              className="mono"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "var(--b500)",
                letterSpacing: ".12em",
                textTransform: "uppercase",
                marginBottom: 6,
              }}
            >
              DATA PROTECTION NOTICE
            </div>
            <h1
              className="serif"
              style={{
                fontSize: "28px",
                fontWeight: 700,
                color: "var(--b900)",
                margin: "0 0 6px 0",
              }}
            >
              Privacy policy
            </h1>
            <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
              Infopace Management Pvt. Ltd. · Bengaluru
            </p>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "22px",
              fontSize: "13px",
              lineHeight: 1.65,
              color: "#334155",
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: "15px",
                  fontWeight: 700,
                  color: "var(--b900)",
                  marginBottom: "6px",
                }}
              >
                1. Purpose of data collection
              </h2>
              <p>
                Infopace Management Pvt. Ltd. collects participant details (name, email address, phone number, organization, designation, and work location) solely to administer How Do Others Perceive You?, score your responses, generate your profile report, and record your exercise history.
              </p>
            </div>

            <div>
              <h2
                style={{
                  fontSize: "15px",
                  fontWeight: 700,
                  color: "var(--b900)",
                  marginBottom: "6px",
                }}
              >
                2. Data security and confidentiality
              </h2>
              <p>
                All exercise answers and scoring records are stored with encryption in transit and rest. Your individual responses remain confidential and are accessible only to you through your authenticated account and designated administrators.
              </p>
            </div>

            <div>
              <h2
                style={{
                  fontSize: "15px",
                  fontWeight: 700,
                  color: "var(--b900)",
                  marginBottom: "6px",
                }}
              >
                3. Self-development purpose
              </h2>
              <p>
                How Do Others Perceive You? is a psychometric tool designed for developmental awareness, discussion, and coaching. It profiles behavioural tendencies across Dominant, Reserved, and Social dimensions and does not evaluate executive capability or clinical conditions.
              </p>
            </div>

            <div>
              <h2
                style={{
                  fontSize: "15px",
                  fontWeight: 700,
                  color: "var(--b900)",
                  marginBottom: "6px",
                }}
              >
                4. Contact us
              </h2>
              <p>
                If you have questions regarding data privacy or wish to request data deletion, contact our support team:
              </p>
              <div
                style={{
                  background: "var(--b50)",
                  border: "1px solid var(--b200)",
                  borderRadius: 8,
                  padding: "12px 16px",
                  marginTop: 8,
                  fontSize: "12px",
                  color: "var(--b900)",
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
        </div>
      </main>
    </div>
  );
}
