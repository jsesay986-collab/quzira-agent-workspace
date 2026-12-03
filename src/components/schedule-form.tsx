"use client";

import { createWorkSchedule } from "@/app/owner/(secure)/actions";
import type { FormEvent } from "react";

type ActiveEmployee = {
  auth_user_id: string;
  full_name: string;
  email: string;
};

export default function ScheduleForm({
  employees,
}: {
  employees: ActiveEmployee[];
}) {
  function prepareSchedule(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    const startsAtLocal = form.elements.namedItem(
      "startsAtLocal",
    ) as HTMLInputElement | null;
    const endsAtLocal = form.elements.namedItem(
      "endsAtLocal",
    ) as HTMLInputElement | null;
    const startsAt = form.elements.namedItem(
      "startsAt",
    ) as HTMLInputElement | null;
    const endsAt = form.elements.namedItem(
      "endsAt",
    ) as HTMLInputElement | null;

    if (startsAtLocal && startsAt) {
      const start = new Date(startsAtLocal.value);
      startsAt.value = Number.isNaN(start.getTime()) ? "" : start.toISOString();
    }
    if (endsAtLocal && endsAt) {
      const end = new Date(endsAtLocal.value);
      endsAt.value = Number.isNaN(end.getTime()) ? "" : end.toISOString();
    }
  }

  return (
    <form
      action={createWorkSchedule}
      className="grid gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:grid-cols-2"
      onSubmit={prepareSchedule}
    >
      <label className="text-sm text-slate-700 sm:col-span-2">
        Employee
        <select
          className="mt-1 block h-10 w-full rounded-md border border-slate-300 bg-white px-3"
          name="userId"
          required
        >
          <option value="">Select an active employee</option>
          {employees.map((employee) => (
            <option key={employee.auth_user_id} value={employee.auth_user_id}>
              {employee.full_name} · {employee.email}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm text-slate-700">
        Shift starts (local time)
        <input
          className="mt-1 block h-10 w-full rounded-md border border-slate-300 px-3"
          name="startsAtLocal"
          required
          type="datetime-local"
        />
        <input name="startsAt" type="hidden" />
      </label>
      <label className="text-sm text-slate-700">
        Shift ends (local time)
        <input
          className="mt-1 block h-10 w-full rounded-md border border-slate-300 px-3"
          name="endsAtLocal"
          required
          type="datetime-local"
        />
        <input name="endsAt" type="hidden" />
      </label>
      <label className="text-sm text-slate-700">
        Break duration (minutes)
        <input
          className="mt-1 block h-10 w-full rounded-md border border-slate-300 px-3"
          defaultValue={0}
          max={480}
          min={0}
          name="breakMinutes"
          required
          type="number"
        />
      </label>
      <label className="text-sm text-slate-700">
        Team
        <input
          className="mt-1 block h-10 w-full rounded-md border border-slate-300 px-3"
          maxLength={100}
          name="team"
        />
      </label>
      <label className="text-sm text-slate-700 sm:col-span-2">
        Notes
        <textarea
          className="mt-1 block min-h-20 w-full rounded-md border border-slate-300 p-3"
          maxLength={2000}
          name="notes"
        />
      </label>
      <p className="text-xs text-slate-500 sm:col-span-2">
        Shift times are converted from your browser&apos;s timezone and stored
        as UTC timestamps.
      </p>
      <button className="button-primary sm:col-span-2 sm:justify-self-start" type="submit">
        Create schedule
      </button>
    </form>
  );
}
