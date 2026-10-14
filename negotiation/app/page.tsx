import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { UserAuthScreen } from "@/components/auth/UserAuthScreen";

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (profile) {
      redirect("/dashboard");
    } else {
      redirect("/onboarding");
    }
  }

  return <UserAuthScreen />;
}
