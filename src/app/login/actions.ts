"use server";

import { redirect } from "next/navigation";
import { hasSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function employeeLogin(formData: FormData) {
  if (!hasSupabasePublicConfig()) {
    redirect("/login?error=setup");
  }

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || password.length < 12) {
    redirect("/login?error=credentials");
  }

  const supabase = await createSupabaseServerClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    redirect("/login?error=credentials");
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login?error=credentials");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error("Unable to verify employee account access.");
  }

  if (!profile || profile.status !== "active") {
    await supabase.auth.signOut();
    redirect("/login?error=approval-required");
  }

  if (profile.role === "super_administrator") {
    redirect("/owner");
  }

  redirect("/dashboard");
}
