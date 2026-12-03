import { requireAdministrator } from "@/lib/auth/owner";
import { reviewLeaveRequest } from "../actions";

export const instant = false;

export default async function LeaveRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const [{ error: errorKey, message }, { supabase }] = await Promise.all([
    searchParams,
    requireAdministrator(),
  ]);
  const { data: requests, error } = await supabase
    .from("leave_requests")
    .select("id, user_id, starts_on, ends_on, reason, status, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    console.error("Leave requests could not be loaded:", error.code);
    throw new Error("Leave requests could not be loaded.");
  }

  const userIds = [...new Set((requests ?? []).map((request) => request.user_id))];
  const { data: profiles, error: profileError } = userIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", userIds)
    : { data: [], error: null };

  if (profileError) {
    console.error("Leave request employee details could not be loaded:", profileError.code);
    throw new Error("Leave request employee details could not be loaded.");
  }

  const profileById = new Map(
    (profiles ?? []).map((profile) => [profile.id, profile]),
  );

  return (
    <>
      <header className="mb-6">
        <p className="text-[10px] font-bold tracking-[0.15em] text-[#9a8355]">
          WORKFORCE
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#10233f]">
          Leave requests
        </h1>
      </header>
      {errorKey && (
        <p role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-800">
          {errorKey === "invalid"
            ? "The request or decision was invalid."
            : "The leave request could not be reviewed."}
        </p>
      )}
      {message === "reviewed" && (
        <p role="status" className="mb-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
          Leave request reviewed.
        </p>
      )}
      <section className="space-y-3">
        {(requests ?? []).length ? (
          (requests ?? []).map((request) => {
            const profile = profileById.get(request.user_id);
            return (
              <article className="rounded-lg border border-slate-200 bg-white p-5" key={request.id}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold text-[#10233f]">
                      {profile?.full_name ?? "Unknown employee"}
                    </p>
                    <p className="text-sm text-slate-500">{profile?.email}</p>
                    <p className="mt-3 text-sm font-medium">
                      {request.starts_on} — {request.ends_on} · {request.status}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">
                      {request.reason}
                    </p>
                  </div>
                  {request.status === "pending" && (
                    <div className="flex gap-2">
                      {(["approved", "rejected"] as const).map((decision) => (
                        <form action={reviewLeaveRequest} key={decision}>
                          <input name="requestId" type="hidden" value={request.id} />
                          <input name="decision" type="hidden" value={decision} />
                          <button
                            className={
                              decision === "approved"
                                ? "rounded bg-[#10233f] px-3 py-2 text-sm font-semibold text-white"
                                : "rounded border border-slate-300 px-3 py-2 text-sm"
                            }
                            type="submit"
                          >
                            {decision === "approved" ? "Approve" : "Reject"}
                          </button>
                        </form>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })
        ) : (
          <p className="rounded-lg border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">
            No leave requests have been submitted.
          </p>
        )}
      </section>
    </>
  );
}
