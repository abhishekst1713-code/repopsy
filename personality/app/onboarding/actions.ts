"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";

export interface OnboardingState {
  errors?: Record<string, string>;
  message?: string;
}

export async function saveProfile(
  prevState: OnboardingState | undefined,
  formData: FormData
): Promise<OnboardingState | undefined> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const fullName = (formData.get("full_name") as string)?.trim();
  const email = user.email || (formData.get("email") as string)?.trim() || "";
  const phoneDigits = (formData.get("phone") as string)?.trim();
  const organization = (formData.get("organization") as string)?.trim();
  const designation = (formData.get("designation") as string)?.trim();
  const address = (formData.get("address") as string)?.trim();
  const consent = formData.get("consent");

  const errors: Record<string, string> = {};

  if (!fullName) {
    errors.full_name = "Full name is required.";
  }
  if (!email) {
    errors.email = "Email is required.";
  }
  if (!phoneDigits) {
    errors.phone = "Phone number is required.";
  } else if (!/^\d{10}$/.test(phoneDigits)) {
    errors.phone = "Please enter exactly 10 digits.";
  }
  if (!organization) {
    errors.organization = "Organization is required.";
  }
  if (!designation) {
    errors.designation = "Designation is required.";
  }
  if (!address) {
    errors.address = "Address is required.";
  }
  if (!consent) {
    errors.consent = "You must consent to providing your details.";
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  const phone = `+91 ${phoneDigits}`;
  const adminClient = createAdminClient();

  const { error } = await adminClient.from("profiles").upsert({
    id: user.id,
    full_name: fullName,
    email: email,
    phone: phone,
    organization: organization,
    designation: designation,
    address: address,
    consent_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });

  if (error) {
    console.error("Profile save error:", error);
    return { message: error.message };
  }

  redirect("/dashboard");
}
