import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { PitchSidebar } from "@/components/ui/PitchSidebar";
import { LiveBackground } from "@/components/ui/LiveBackground";
import { OnboardingForm } from "./OnboardingForm";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  // A returning user with a profile must never see /onboarding again
  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (profile) {
    redirect("/dashboard");
  }

  const initialFullName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    "";
  const initialEmail = user.email || "";

  return (
    <div className="ob-shell">
      <LiveBackground />

      <Header user={{ name: initialFullName, email: initialEmail }} />

      <div className="ob-main">
        <PitchSidebar />

        <div
          className="ob-form-panel"
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div style={{ maxWidth: "600px", width: "100%", margin: "auto" }}>
            <div className="ob-glass" style={{ padding: "36px 32px" }}>
              <div
                className="mono"
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "var(--b500)",
                  letterSpacing: ".14em",
                  textTransform: "uppercase",
                  marginBottom: "8px",
                }}
              >
                PROFILE SETUP
              </div>

              <h1
                className="serif"
                style={{
                  fontSize: "28px",
                  fontWeight: 700,
                  color: "var(--b900)",
                  marginBottom: "6px",
                }}
              >
                Personal details
              </h1>
              <p
                style={{
                  fontSize: "13px",
                  color: "#6080a0",
                  marginBottom: "26px",
                  lineHeight: 1.5,
                }}
              >
                Please verify your details before taking Leadership Style &amp; Adaptability. Your information is stored securely.
              </p>

              <OnboardingForm
                initialFullName={initialFullName}
                initialEmail={initialEmail}
              />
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
            ENCRYPTED · CONFIDENTIAL · NEVER SOLD
          </div>
        </div>
      </div>
    </div>
  );
}
