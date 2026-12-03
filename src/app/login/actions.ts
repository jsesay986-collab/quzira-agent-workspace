"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import {
  getSiteUrl,
  hasSupabasePublicConfig,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const emailSchema = z.string().trim().email().max(254).transform((email) =>
  email.toLowerCase(),
);

export async function unifiedLogin(formData: FormData) {
  if (!hasSupabasePublicConfig()) {
    redirect("/login?error=setup");
  }

  const parsedEmail = emailSchema.safeParse(formData.get("email"));
  const password = String(formData.get("password") ?? "");

  if (!parsedEmail.success || !password) {
    redirect("/login?error=credentials");
  }

  const email = parsedEmail.data;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: signInError,
  } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError || !user) {
    redirect("/login?error=credentials");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Employee profile lookup failed:", profileError.code);
    await supabase.auth.signOut();
    redirect("/login?error=database-setup");
  }

  if (!profile || profile.status !== "active") {
    await supabase.auth.signOut();
    redirect("/login?error=approval-required");
  }

  redirect("/dashboard");
}

export async function requestPasswordReset(formData: FormData) {
  if (!hasSupabasePublicConfig() || !process.env.NEXT_PUBLIC_SITE_URL) {
    redirect("/login?error=setup");
  }

  const parsedEmail = emailSchema.safeParse(formData.get("email"));
  if (!parsedEmail.success) {
    redirect("/login?error=reset-email");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    parsedEmail.data,
    {
      redirectTo: `${getSiteUrl()}/auth/callback?next=/owner/reset-password`,
    },
  );

  if (error) {
    redirect("/login?error=reset");
  }

  redirect("/login?message=reset");
}
