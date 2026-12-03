"use server";

import { redirect } from "next/navigation";
import { OWNER_EMAIL } from "@/lib/auth/owner-identity";
import {
  getSiteUrl,
  hasSupabasePublicConfig,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function ownerLogin(formData: FormData) {
  if (!hasSupabasePublicConfig()) {
    redirect("/owner/login?error=setup");
  }

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (email !== OWNER_EMAIL || password.length === 0) {
    redirect("/owner/login?error=credentials");
  }

  const supabase = await createSupabaseServerClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    redirect("/owner/login?error=credentials");
  }

  const { error: bootstrapError } = await supabase.rpc(
    "initialize_owner_account",
  );

  if (bootstrapError) {
    await supabase.auth.signOut();
    redirect("/owner/login?error=owner-setup");
  }

  const { data: isOwner, error: authorizationError } = await supabase.rpc(
    "is_platform_owner",
  );

  if (authorizationError || !isOwner) {
    await supabase.auth.signOut();
    redirect("/owner/login?error=owner-setup");
  }

  redirect("/owner");
}

export async function requestOwnerPasswordReset(formData: FormData) {
  if (!hasSupabasePublicConfig() || !process.env.NEXT_PUBLIC_SITE_URL) {
    redirect("/owner/login?error=setup");
  }

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!email) {
    redirect("/owner/login?error=reset-email");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = email === OWNER_EMAIL
    ? await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${getSiteUrl()}/auth/callback?next=/owner/reset-password`,
      })
    : { error: null };

  if (error) {
    redirect("/owner/login?error=reset");
  }

  redirect("/owner/login?message=reset");
}
