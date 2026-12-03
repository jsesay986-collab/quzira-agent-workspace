import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { hasSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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
    .select("id, full_name, role, status")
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

  return { supabase, user, profile };
}

export async function requireAdministrator() {
  const context = await requireActiveEmployee();

  if (context.profile.role !== "super_administrator") {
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
