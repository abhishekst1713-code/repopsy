// Shown only if a completed row's stored answers cannot be read back as 12
// valid responses. The submit route validates all 12 before marking an
// assessment complete, so this is a guard against legacy or hand-edited rows —
// it never fabricates a profile to fill the gap.
import { NavButton } from "@/components/ui/NavButton";
import { Header } from "@/components/Header";

interface ReportUnavailableProps {
  userName: string;
  userEmail?: string;
  /** Where the retake / overview link should go. */
  assessmentId: string;
}

export function ReportUnavailable({ userName, userEmail, assessmentId }: ReportUnavailableProps) {
  return (
    <div style={{ minHeight: "100vh", background: "var(--surface)" }}>
      <Header user={{ name: userName, email: userEmail }} />
      <div
        style={{
          maxWidth: 620,
          margin: "80px auto",
          padding: "36px 32px",
          background: "#ffffff",
          border: "1.5px solid var(--b200)",
          borderRadius: 16,
          textAlign: "center",
        }}
      >
        <div
          className="mono"
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--b500)",
            marginBottom: 10,
          }}
        >
          Report unavailable
        </div>
        <h1 className="serif" style={{ fontSize: 26, fontWeight: 700, color: "var(--b900)", marginBottom: 12 }}>
          We could not read a complete set of responses
        </h1>
        <p style={{ fontSize: 14, lineHeight: 1.65, color: "#52657d", marginBottom: 8 }}>
          This assessment is marked as complete, but the stored responses for all twelve scenarios could not
          be read back. The interpretation in this report is built entirely from those responses, so we would
          rather show you nothing than show you a profile that is not yours.
        </p>
        <p className="mono" style={{ fontSize: 11, color: "#8698ad", marginBottom: 24 }}>
          Reference: {assessmentId}
        </p>
        <NavButton
          href="/dashboard"
          className="btn btn-primary"
          style={{ padding: "11px 26px", fontSize: 14, fontWeight: 700 }}
          loadingText="Loading…"
        >
          Back to dashboard
        </NavButton>
      </div>
    </div>
  );
}
