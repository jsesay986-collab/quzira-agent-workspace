import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { hasSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requirePlatformOwner() {
  await connection();

  if (!hasSupabasePublicConfig()) {
    redirect("/owner/login?error=setup");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    throw new Error("Unable to verify the current Supabase session.");
  }

  if (!user || user.email?.toLowerCase() !== "jsesay986@gmail.com") {
    redirect("/owner/login");
  }

  const { data: isOwner, error: ownerError } = await supabase.rpc(
    "is_platform_owner",
  );

  if (ownerError) {
    throw new Error("Unable to verify owner authorization.");
  }

  if (!isOwner) {
    redirect("/login?error=owner-only");
  }

  return { supabase, user };
}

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
    throw new Error("Unable to verify employee access.");
  }

  if (!profile || profile.status !== "active") {
    await supabase.auth.signOut();
    redirect("/login?error=approval-required");
  }

  return { supabase, user, profile };
}
