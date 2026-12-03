"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function completeEmployeeInvitation(formData: FormData) {
  const parsed = z
    .object({
      password: z.string().min(12).max(128),
      confirmation: z.string().min(12).max(128),
    })
    .safeParse({
      password: formData.get("password"),
      confirmation: formData.get("confirmation"),
    });

  if (!parsed.success || parsed.data.password !== parsed.data.confirmation) {
    redirect("/invite/complete?error=password");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user || !user.email_confirmed_at) {
    redirect("/login?error=link");
  }

  const { error: claimError } = await supabase.rpc(
    "claim_employee_invitation",
  );

  if (claimError) {
    redirect("/invite/complete?error=invitation");
  }

  const { error: passwordError } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (passwordError) {
    redirect("/invite/complete?error=password-update");
  }

  redirect("/invite/awaiting-approval");
}
