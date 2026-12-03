import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { hasSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ACCESS_LEVELS } from "@/lib/auth/roles";

export async function requireActiveEmployee() {
  await connection();

  if (!hasSupabasePublicConfig()) {
    redirect("/login?error=setup");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    throw new Error("Unable to verify the current Supabase session.");
  }

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, access_level, status")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Employee profile lookup failed:", profileError.code);
    await supabase.auth.signOut();
    redirect("/login?error=database-setup");
  }

  if (
    !profile ||
    !ACCESS_LEVELS.includes(profile.access_level) ||
    profile.status !== "active"
  ) {
    await supabase.auth.signOut();
    redirect("/login?error=approval-required");
  }

  return { supabase, user, profile };
}

export async function requireAdministrator() {
  const context = await requireActiveEmployee();

  if (context.profile.access_level !== "administrator") {
    redirect("/dashboard");
  }

  const { data: isAdmin, error: adminError } = await context.supabase.rpc(
    "is_platform_admin",
  );

  if (adminError) {
    console.error("Administrator authorization check failed:", adminError.code);
    await context.supabase.auth.signOut();
    redirect("/login?error=database-setup");
  }

  if (!isAdmin) {
    redirect("/dashboard");
  }

  return context;
}
