"use server";

import { redirect } from "next/navigation";
import { OWNER_EMAIL } from "@/lib/auth/owner-identity";
import { hasSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function saveOwnerPassword(formData: FormData) {
  if (!hasSupabasePublicConfig()) {
    redirect("/owner/login?error=setup");
  }

  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  if (password.length < 12 || password !== confirmation) {
    redirect("/owner/reset-password?error=password");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (
    userError ||
    !user ||
    user.email?.toLowerCase() !== OWNER_EMAIL
  ) {
    redirect("/owner/login?error=credentials");
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    redirect("/owner/reset-password?error=update");
  }

  redirect("/owner/login?message=password-updated");
}
