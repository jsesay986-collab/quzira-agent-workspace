"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireActiveEmployee } from "@/lib/auth/owner";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const leaveRequestSchema = z.object({
  startsOn: z.iso.date(),
  endsOn: z.iso.date(),
  reason: z.string().trim().min(3).max(2000),
}).refine((request) => request.endsOn >= request.startsOn);

const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40),
});

export async function employeeSignOut() {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error("Could not end the current employee session.");
  }
  redirect("/login");
}

export async function employeeClockIn() {
  const { supabase } = await requireActiveEmployee();
  const { error } = await supabase.rpc("employee_clock_in");
  if (error) {
    console.error("Employee clock-in failed:", error.code);
    redirect("/dashboard?section=My%20attendance&error=attendance");
  }
  revalidatePath("/dashboard");
  redirect("/dashboard?section=My%20attendance&message=attendance");
}

export async function employeeClockOut() {
  const { supabase } = await requireActiveEmployee();
  const { error } = await supabase.rpc("employee_clock_out");
  if (error) {
    console.error("Employee clock-out failed:", error.code);
    redirect("/dashboard?section=My%20attendance&error=attendance");
  }
  revalidatePath("/dashboard");
  redirect("/dashboard?section=My%20attendance&message=attendance");
}

export async function employeeStartBreak() {
  const { supabase } = await requireActiveEmployee();
  const { error } = await supabase.rpc("employee_start_break");
  if (error) {
    console.error("Employee break start failed:", error.code);
    redirect("/dashboard?section=My%20attendance&error=attendance");
  }
  revalidatePath("/dashboard");
  redirect("/dashboard?section=My%20attendance&message=attendance");
}

export async function employeeEndBreak() {
  const { supabase } = await requireActiveEmployee();
  const { error } = await supabase.rpc("employee_end_break");
  if (error) {
    console.error("Employee break end failed:", error.code);
    redirect("/dashboard?section=My%20attendance&error=attendance");
  }
  revalidatePath("/dashboard");
  redirect("/dashboard?section=My%20attendance&message=attendance");
}

export async function employeeSubmitLeaveRequest(formData: FormData) {
  const parsed = leaveRequestSchema.safeParse({
    startsOn: formData.get("startsOn"),
    endsOn: formData.get("endsOn"),
    reason: formData.get("reason"),
  });

  if (!parsed.success) {
    redirect("/dashboard?section=My%20leave&error=leave");
  }

  const { supabase } = await requireActiveEmployee();
  const { error } = await supabase.rpc("employee_submit_leave_request", {
    p_starts_on: parsed.data.startsOn,
    p_ends_on: parsed.data.endsOn,
    p_reason: parsed.data.reason,
  });

  if (error) {
    console.error("Employee leave request failed:", error.code);
    redirect("/dashboard?section=My%20leave&error=leave");
  }

  revalidatePath("/dashboard");
  redirect("/dashboard?section=My%20leave&message=leave-submitted");
}

export async function employeeCancelLeaveRequest(formData: FormData) {
  const requestId = z.string().uuid().safeParse(formData.get("requestId"));
  if (!requestId.success) {
    redirect("/dashboard?section=My%20leave&error=leave");
  }

  const { supabase } = await requireActiveEmployee();
  const { error } = await supabase.rpc("employee_cancel_leave_request", {
    p_request_id: requestId.data,
  });

  if (error) {
    console.error("Employee leave cancellation failed:", error.code);
    redirect("/dashboard?section=My%20leave&error=leave");
  }

  revalidatePath("/dashboard");
  redirect("/dashboard?section=My%20leave&message=leave-cancelled");
}

export async function employeeUpdateOwnProfile(formData: FormData) {
  const parsed = profileSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone") ?? "",
  });

  if (!parsed.success) {
    redirect("/dashboard?section=My%20profile&error=profile");
  }

  const { supabase } = await requireActiveEmployee();
  const { error } = await supabase.rpc("employee_update_own_profile", {
    p_full_name: parsed.data.fullName,
    p_phone: parsed.data.phone,
  });

  if (error) {
    console.error("Employee profile update failed:", error.code);
    redirect("/dashboard?section=My%20profile&error=profile");
  }

  revalidatePath("/dashboard");
  redirect("/dashboard?section=My%20profile&message=profile-updated");
}
