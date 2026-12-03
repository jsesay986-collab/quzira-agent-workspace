"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { EMPLOYEE_ROLES } from "@/lib/auth/roles";
import { requirePlatformOwner } from "@/lib/auth/owner";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  getSiteUrl,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/config";

const employeeInvitationSchema = z.object({
  employeeId: z
    .string()
    .trim()
    .min(2)
    .max(32)
    .regex(/^[A-Za-z0-9-]+$/),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  phone: z.string().trim().max(40),
  department: z.string().trim().min(2).max(100),
  jobPosition: z.string().trim().min(2).max(100),
  assignedTeam: z.string().trim().max(100),
  role: z.enum(EMPLOYEE_ROLES),
});

const employeeAccessSchema = z.object({
  employeeRecordId: z.string().uuid(),
  status: z.enum(["active", "suspended", "deactivated"]),
  role: z.enum(EMPLOYEE_ROLES),
  department: z.string().trim().min(2).max(100),
  jobPosition: z.string().trim().min(2).max(100),
  assignedTeam: z.string().trim().max(100),
});

export async function createEmployeeInvitation(formData: FormData) {
  const parsed = employeeInvitationSchema.safeParse({
    employeeId: formData.get("employeeId"),
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone") ?? "",
    department: formData.get("department"),
    jobPosition: formData.get("jobPosition"),
    assignedTeam: formData.get("assignedTeam") ?? "",
    role: formData.get("role"),
  });

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.path[0];
    const field = typeof firstIssue === "string" ? firstIssue : "form";
    redirect(`/owner/employees/new?error=${field}`);
  }

  const { supabase } = await requirePlatformOwner();
  if (!hasSupabaseAdminConfig() || !process.env.NEXT_PUBLIC_SITE_URL) {
    redirect("/owner/employees/new?error=configuration");
  }

  const admin = createSupabaseAdminClient();
  const siteUrl = getSiteUrl();
  const employee = parsed.data;
  const { data: invitationId, error: createError } = await supabase.rpc(
    "owner_create_employee_invitation",
    {
      p_employee_id: employee.employeeId,
      p_full_name: employee.fullName,
      p_email: employee.email,
      p_phone: employee.phone,
      p_department: employee.department,
      p_job_position: employee.jobPosition,
      p_assigned_team: employee.assignedTeam,
      p_role: employee.role,
    },
  );

  if (createError || !invitationId) {
    redirect("/owner/employees/new?error=record");
  }

  const { data, error: inviteError } =
    await admin.auth.admin.inviteUserByEmail(employee.email, {
      data: { full_name: employee.fullName },
      redirectTo: `${siteUrl}/auth/callback?next=/invite/complete`,
    });

  if (inviteError || !data.user) {
    const { error: markError } = await supabase.rpc(
      "owner_mark_invitation_delivery_failed",
      { p_invitation_id: invitationId },
    );

    if (markError) {
      throw new Error("Invitation failed and its failure status could not be recorded.");
    }

    redirect("/owner/employees/new?error=email");
  }

  const { error: attachError } = await supabase.rpc(
    "owner_attach_invitation_user",
    {
      p_invitation_id: invitationId,
      p_auth_user_id: data.user.id,
    },
  );

  if (attachError) {
    const { error: markError } = await supabase.rpc(
      "owner_mark_invitation_delivery_failed",
      { p_invitation_id: invitationId },
    );

    if (markError) {
      throw new Error("Invitation delivery could not be safely recorded.");
    }

    redirect("/owner/employees/new?error=link");
  }

  redirect("/owner/invitations?message=sent");
}

export async function approveEmployeeInvitation(formData: FormData) {
  const invitationId = z.string().uuid().safeParse(formData.get("invitationId"));
  if (!invitationId.success) {
    redirect("/owner/invitations?error=invalid");
  }

  const { supabase } = await requirePlatformOwner();
  const { error } = await supabase.rpc("owner_approve_employee_invitation", {
    p_invitation_id: invitationId.data,
  });

  if (error) {
    redirect("/owner/invitations?error=approval");
  }

  redirect("/owner/invitations?message=approved");
}

export async function rejectEmployeeInvitation(formData: FormData) {
  const invitationId = z.string().uuid().safeParse(formData.get("invitationId"));
  if (!invitationId.success) {
    redirect("/owner/invitations?error=invalid");
  }

  const { supabase } = await requirePlatformOwner();
  const { error } = await supabase.rpc("owner_reject_employee_invitation", {
    p_invitation_id: invitationId.data,
  });

  if (error) {
    redirect("/owner/invitations?error=rejection");
  }

  redirect("/owner/invitations?message=rejected");
}

export async function updateEmployeeAccess(formData: FormData) {
  const parsed = employeeAccessSchema.safeParse({
    employeeRecordId: formData.get("employeeRecordId"),
    status: formData.get("status"),
    role: formData.get("role"),
    department: formData.get("department"),
    jobPosition: formData.get("jobPosition"),
    assignedTeam: formData.get("assignedTeam") ?? "",
  });

  if (!parsed.success) {
    redirect("/owner/employees?error=invalid");
  }

  const { supabase } = await requirePlatformOwner();
  const { error } = await supabase.rpc("owner_update_employee_access", {
    p_employee_record_id: parsed.data.employeeRecordId,
    p_status: parsed.data.status,
    p_role: parsed.data.role,
    p_department: parsed.data.department,
    p_job_position: parsed.data.jobPosition,
    p_assigned_team: parsed.data.assignedTeam,
  });

  if (error) {
    redirect("/owner/employees?error=update");
  }

  redirect("/owner/employees?message=updated");
}
