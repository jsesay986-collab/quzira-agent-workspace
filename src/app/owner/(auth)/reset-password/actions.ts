"use server";

import { redirect } from "next/navigation";
import { hasSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function savePassword(formData: FormData) {
  if (!hasSupabasePublicConfig()) {
    redirect("/login?error=setup");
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
    !user.email_confirmed_at
  ) {
    redirect("/login?error=link");
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    redirect("/owner/reset-password?error=update");
  }

  redirect("/login?message=password-updated");
}
