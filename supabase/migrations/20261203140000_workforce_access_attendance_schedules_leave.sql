do $$
begin
  if not exists (
    select 1
      from auth.users
      where lower(email) = 'jsesay986@gmail.com'
        and email_confirmed_at is not null
  ) then
    raise exception
      'A confirmed Auth account for the designated administrator is required before this migration';
  end if;
end;
$$;

do $$
begin
  create type public.access_level as enum ('administrator', 'employee');
exception
  when duplicate_object then null;
end;
$$;

do $$
begin
  create type public.leave_request_status as enum (
    'pending',
    'approved',
    'rejected',
    'cancelled'
  );
exception
  when duplicate_object then null;
end;
$$;

alter table public.profiles
  add column if not exists access_level public.access_level
  not null default 'employee';

do $$
declare
  administrator auth.users%rowtype;
begin
  select *
    into administrator
    from auth.users
    where lower(email) = 'jsesay986@gmail.com'
      and email_confirmed_at is not null;

  insert into public.profiles as existing_profile (
    id, email, full_name, role, status, access_level
  )
  values (
    administrator.id,
    lower(administrator.email),
    nullif(trim(administrator.raw_user_meta_data ->> 'full_name'), ''),
    'super_administrator',
    'active',
    'administrator'
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(existing_profile.full_name, excluded.full_name),
        role = 'super_administrator',
        status = 'active',
        access_level = 'administrator',
        updated_at = now();
end;
$$;

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
      from public.profiles profile
      join auth.users auth_user on auth_user.id = profile.id
      where profile.id = auth.uid()
        and auth_user.email_confirmed_at is not null
        and profile.access_level = 'administrator'
        and profile.status = 'active'
  );
$$;

revoke all on function public.is_platform_admin() from public, anon;
grant execute on function public.is_platform_admin() to authenticated;

create or replace function public.is_platform_owner()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.is_platform_admin();
$$;

revoke all on function public.is_platform_owner() from public, anon;
grant execute on function public.is_platform_owner() to authenticated;

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  clock_in_at timestamptz not null default clock_timestamp(),
  clock_out_at timestamptz,
  created_at timestamptz not null default now(),
  constraint attendance_clock_range_valid
    check (clock_out_at is null or clock_out_at >= clock_in_at)
);

create unique index if not exists attendance_one_open_shift_per_user
  on public.attendance (user_id)
  where clock_out_at is null;

create index if not exists attendance_user_clock_in_idx
  on public.attendance (user_id, clock_in_at desc);

create table if not exists public.attendance_breaks (
  id uuid primary key default gen_random_uuid(),
  attendance_id uuid not null references public.attendance (id) on delete cascade,
  started_at timestamptz not null default clock_timestamp(),
  ended_at timestamptz,
  constraint attendance_break_range_valid
    check (ended_at is null or ended_at >= started_at)
);

create unique index if not exists attendance_one_open_break_per_shift
  on public.attendance_breaks (attendance_id)
  where ended_at is null;

create index if not exists attendance_breaks_shift_started_idx
  on public.attendance_breaks (attendance_id, started_at);

create table if not exists public.work_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  break_minutes integer not null default 0,
  team text,
  notes text,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint work_schedules_time_range_valid check (ends_at > starts_at),
  constraint work_schedules_break_minutes_valid
    check (break_minutes between 0 and 480),
  constraint work_schedules_notes_length_valid
    check (notes is null or length(notes) <= 2000)
);

create index if not exists work_schedules_user_starts_idx
  on public.work_schedules (user_id, starts_at);

create table if not exists public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  starts_on date not null,
  ends_on date not null,
  reason text not null,
  status public.leave_request_status not null default 'pending',
  reviewer_id uuid references public.profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint leave_requests_date_range_valid check (ends_on >= starts_on),
  constraint leave_requests_reason_length_valid
    check (length(trim(reason)) between 3 and 2000)
);

create index if not exists leave_requests_user_created_idx
  on public.leave_requests (user_id, created_at desc);

create index if not exists leave_requests_status_created_idx
  on public.leave_requests (status, created_at desc);

alter table public.attendance enable row level security;
alter table public.attendance_breaks enable row level security;
alter table public.work_schedules enable row level security;
alter table public.leave_requests enable row level security;

drop policy if exists "Attendance readable by employee or administrator"
  on public.attendance;
create policy "Attendance readable by employee or administrator"
  on public.attendance for select to authenticated
  using (user_id = auth.uid() or public.is_platform_admin());

drop policy if exists "Breaks readable by employee or administrator"
  on public.attendance_breaks;
create policy "Breaks readable by employee or administrator"
  on public.attendance_breaks for select to authenticated
  using (
    public.is_platform_admin()
    or exists (
      select 1
        from public.attendance attendance_row
        where attendance_row.id = attendance_breaks.attendance_id
          and attendance_row.user_id = auth.uid()
    )
  );

drop policy if exists "Schedules readable by assigned employee or administrator"
  on public.work_schedules;
create policy "Schedules readable by assigned employee or administrator"
  on public.work_schedules for select to authenticated
  using (user_id = auth.uid() or public.is_platform_admin());

drop policy if exists "Administrators manage schedules"
  on public.work_schedules;

drop policy if exists "Leave requests readable by employee or administrator"
  on public.leave_requests;
create policy "Leave requests readable by employee or administrator"
  on public.leave_requests for select to authenticated
  using (user_id = auth.uid() or public.is_platform_admin());

revoke all on public.attendance, public.attendance_breaks,
  public.work_schedules, public.leave_requests from anon;
revoke insert, update, delete on public.attendance, public.attendance_breaks,
  public.leave_requests from authenticated;
revoke insert, update, delete on public.work_schedules from authenticated;
grant select on public.attendance, public.attendance_breaks,
  public.work_schedules, public.leave_requests to authenticated;

create or replace function public.employee_clock_in()
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  attendance_id uuid;
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles
      where id = auth.uid() and status = 'active'
  ) then
    raise exception 'An active employee session is required'
      using errcode = '42501';
  end if;

  insert into public.attendance (user_id)
    values (auth.uid())
    returning id into attendance_id;

  insert into public.audit_logs (actor_user_id, action, entity_type, entity_id)
    values (auth.uid(), 'attendance.clock_in', 'attendance', attendance_id::text);

  return attendance_id;
end;
$$;

create or replace function public.employee_clock_out()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  attendance_id uuid;
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles
      where id = auth.uid() and status = 'active'
  ) then
    raise exception 'An active employee session is required'
      using errcode = '42501';
  end if;

  select id into attendance_id
    from public.attendance
    where user_id = auth.uid() and clock_out_at is null
    for update;

  if attendance_id is null then
    raise exception 'There is no active shift to clock out from';
  end if;

  if exists (
    select 1
      from public.attendance_breaks break_row
      join public.attendance attendance_row
        on attendance_row.id = break_row.attendance_id
      where attendance_row.id = attendance_id
        and break_row.ended_at is null
  ) then
    raise exception 'End the active break before clocking out';
  end if;

  update public.attendance
    set clock_out_at = clock_timestamp()
    where id = attendance_id and clock_out_at is null;

  insert into public.audit_logs (actor_user_id, action, entity_type, entity_id)
    values (auth.uid(), 'attendance.clock_out', 'attendance', attendance_id::text);
end;
$$;

create or replace function public.employee_start_break()
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  active_attendance_id uuid;
  break_id uuid;
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles
      where id = auth.uid() and status = 'active'
  ) then
    raise exception 'An active employee session is required'
      using errcode = '42501';
  end if;

  select id into active_attendance_id
    from public.attendance
    where user_id = auth.uid() and clock_out_at is null
    for update;

  if active_attendance_id is null then
    raise exception 'Clock in before starting a break';
  end if;

  insert into public.attendance_breaks (attendance_id)
    values (active_attendance_id)
    returning id into break_id;

  insert into public.audit_logs (actor_user_id, action, entity_type, entity_id)
    values (auth.uid(), 'attendance.break_started', 'attendance_break', break_id::text);

  return break_id;
end;
$$;

create or replace function public.employee_end_break()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  break_id uuid;
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles
      where id = auth.uid() and status = 'active'
  ) then
    raise exception 'An active employee session is required'
      using errcode = '42501';
  end if;

  update public.attendance_breaks break_row
    set ended_at = clock_timestamp()
    from public.attendance attendance_row
    where attendance_row.id = break_row.attendance_id
      and attendance_row.user_id = auth.uid()
      and attendance_row.clock_out_at is null
      and break_row.ended_at is null
    returning break_row.id into break_id;

  if break_id is null then
    raise exception 'There is no active break to end';
  end if;

  insert into public.audit_logs (actor_user_id, action, entity_type, entity_id)
    values (auth.uid(), 'attendance.break_ended', 'attendance_break', break_id::text);
end;
$$;

create or replace function public.employee_submit_leave_request(
  p_starts_on date,
  p_ends_on date,
  p_reason text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  request_id uuid;
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles
      where id = auth.uid() and status = 'active'
  ) then
    raise exception 'An active employee session is required'
      using errcode = '42501';
  end if;

  if p_starts_on is null or p_ends_on is null or p_ends_on < p_starts_on
    or length(trim(coalesce(p_reason, ''))) not between 3 and 2000 then
    raise exception 'Leave request details are invalid'
      using errcode = '22023';
  end if;

  insert into public.leave_requests (user_id, starts_on, ends_on, reason)
    values (auth.uid(), p_starts_on, p_ends_on, trim(p_reason))
    returning id into request_id;

  insert into public.audit_logs (actor_user_id, action, entity_type, entity_id)
    values (auth.uid(), 'leave.requested', 'leave_request', request_id::text);

  return request_id;
end;
$$;

create or replace function public.employee_cancel_leave_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  request_id uuid;
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles
      where id = auth.uid() and status = 'active'
  ) then
    raise exception 'An active employee session is required'
      using errcode = '42501';
  end if;

  update public.leave_requests
    set status = 'cancelled', updated_at = now()
    where id = p_request_id
      and user_id = auth.uid()
      and status = 'pending'
    returning id into request_id;

  if request_id is null then
    raise exception 'Only your pending leave requests can be cancelled'
      using errcode = '42501';
  end if;

  insert into public.audit_logs (actor_user_id, action, entity_type, entity_id)
    values (auth.uid(), 'leave.cancelled', 'leave_request', request_id::text);
end;
$$;

create or replace function public.employee_update_own_profile(
  p_full_name text,
  p_phone text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles
      where id = auth.uid() and status = 'active'
  ) then
    raise exception 'An active employee session is required'
      using errcode = '42501';
  end if;

  if length(trim(coalesce(p_full_name, ''))) not between 2 and 120
    or length(trim(coalesce(p_phone, ''))) > 40 then
    raise exception 'Profile details are invalid'
      using errcode = '22023';
  end if;

  update public.profiles
    set full_name = trim(p_full_name), updated_at = now()
    where id = auth.uid();

  update public.employees
    set full_name = trim(p_full_name),
        phone = nullif(trim(p_phone), ''),
        updated_at = now()
    where auth_user_id = auth.uid()
      and status in ('active', 'suspended', 'deactivated');

  insert into public.audit_logs (actor_user_id, action, entity_type, entity_id)
    values (auth.uid(), 'profile.updated', 'profile', auth.uid()::text);
end;
$$;

create or replace function public.admin_review_leave_request(
  p_request_id uuid,
  p_decision public.leave_request_status
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  request_id uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'Administrator access is required'
      using errcode = '42501';
  end if;

  if p_decision is null or p_decision not in ('approved', 'rejected') then
    raise exception 'Leave request decision is invalid'
      using errcode = '22023';
  end if;

  update public.leave_requests
    set status = p_decision,
        reviewer_id = auth.uid(),
        reviewed_at = now(),
        updated_at = now()
    where id = p_request_id and status = 'pending'
    returning id into request_id;

  if request_id is null then
    raise exception 'This leave request is no longer pending';
  end if;

  insert into public.audit_logs (actor_user_id, action, entity_type, entity_id, details)
    values (
      auth.uid(),
      'leave.reviewed',
      'leave_request',
      request_id::text,
      jsonb_build_object('decision', p_decision)
    );
end;
$$;

create or replace function public.admin_create_work_schedule(
  p_user_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_break_minutes integer,
  p_team text,
  p_notes text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  schedule_id uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'Administrator access is required'
      using errcode = '42501';
  end if;

  if p_starts_at is null
    or p_ends_at is null
    or p_ends_at <= p_starts_at
    or p_break_minutes not between 0 and 480
    or length(trim(coalesce(p_team, ''))) > 100
    or length(coalesce(p_notes, '')) > 2000
    or not exists (
      select 1
        from public.profiles
        where id = p_user_id and status = 'active'
    ) then
    raise exception 'Schedule details are invalid'
      using errcode = '22023';
  end if;

  insert into public.work_schedules (
    user_id, starts_at, ends_at, break_minutes, team, notes, created_by
  )
  values (
    p_user_id, p_starts_at, p_ends_at, p_break_minutes,
    nullif(trim(p_team), ''), nullif(trim(p_notes), ''), auth.uid()
  )
  returning id into schedule_id;

  insert into public.audit_logs (
    actor_user_id, action, entity_type, entity_id, details
  )
  values (
    auth.uid(),
    'schedule.created',
    'work_schedule',
    schedule_id::text,
    jsonb_build_object('user_id', p_user_id, 'starts_at', p_starts_at, 'ends_at', p_ends_at)
  );

  return schedule_id;
end;
$$;

create or replace function public.admin_update_employee_access(
  p_employee_record_id uuid,
  p_status public.account_status,
  p_job_function public.platform_role,
  p_department text,
  p_job_position text,
  p_assigned_team text,
  p_access_level public.access_level
)
returns void
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  employee_row public.employees%rowtype;
  previous_access public.access_level;
  protected_admin_id uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'Administrator access is required'
      using errcode = '42501';
  end if;

  if p_status is null
    or p_job_function is null
    or p_access_level is null
    or p_status not in ('active', 'suspended', 'deactivated')
    or p_job_function = 'super_administrator'
    or length(trim(p_department)) not between 2 and 100
    or length(trim(p_job_position)) not between 2 and 100
    or length(trim(coalesce(p_assigned_team, ''))) > 100 then
    raise exception 'Employee access details are invalid'
      using errcode = '22023';
  end if;

  select * into employee_row
    from public.employees
    where id = p_employee_record_id
      and status in ('active', 'suspended', 'deactivated')
      and auth_user_id is not null
    for update;

  if not found then
    raise exception 'Only approved employee accounts can be changed';
  end if;

  select id into protected_admin_id
    from auth.users
    where lower(email) = 'jsesay986@gmail.com';

  if employee_row.auth_user_id = protected_admin_id
    and p_access_level <> 'administrator' then
    raise exception 'The designated administrator cannot be demoted'
      using errcode = '42501';
  end if;

  select access_level into previous_access
    from public.profiles
    where id = employee_row.auth_user_id
    for update;

  if not found then
    raise exception 'Employee profile is not available';
  end if;

  update public.employees
    set status = p_status,
        role = p_job_function,
        department = trim(p_department),
        job_position = trim(p_job_position),
        assigned_team = nullif(trim(p_assigned_team), ''),
        updated_at = now()
    where id = p_employee_record_id;

  update public.profiles
    set status = p_status,
        role = p_job_function,
        access_level = p_access_level,
        updated_at = now()
    where id = employee_row.auth_user_id;

  insert into public.audit_logs (
    actor_user_id, action, entity_type, entity_id, details
  )
  values (
    auth.uid(),
    'employee.access_updated',
    'employee',
    p_employee_record_id::text,
    jsonb_build_object(
      'previous_status', employee_row.status,
      'status', p_status,
      'previous_access_level', previous_access,
      'access_level', p_access_level
    )
  );
end;
$$;

create or replace function public.admin_delete_work_schedule(p_schedule_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  schedule_row public.work_schedules%rowtype;
begin
  if not public.is_platform_admin() then
    raise exception 'Administrator access is required'
      using errcode = '42501';
  end if;

  select * into schedule_row
    from public.work_schedules
    where id = p_schedule_id
    for update;

  if not found then
    raise exception 'Schedule was not found';
  end if;

  delete from public.work_schedules where id = p_schedule_id;

  insert into public.audit_logs (
    actor_user_id, action, entity_type, entity_id, details
  )
  values (
    auth.uid(),
    'schedule.deleted',
    'work_schedule',
    p_schedule_id::text,
    jsonb_build_object(
      'user_id', schedule_row.user_id,
      'starts_at', schedule_row.starts_at,
      'ends_at', schedule_row.ends_at
    )
  );
end;
$$;

revoke all on function public.employee_clock_in() from public, anon;
revoke all on function public.employee_clock_out() from public, anon;
revoke all on function public.employee_start_break() from public, anon;
revoke all on function public.employee_end_break() from public, anon;
revoke all on function public.employee_submit_leave_request(date, date, text)
  from public, anon;
revoke all on function public.employee_cancel_leave_request(uuid)
  from public, anon;
revoke all on function public.employee_update_own_profile(text, text)
  from public, anon;
revoke all on function public.admin_review_leave_request(
  uuid, public.leave_request_status
) from public, anon;
revoke all on function public.admin_create_work_schedule(
  uuid, timestamptz, timestamptz, integer, text, text
) from public, anon;
revoke all on function public.admin_update_employee_access(
  uuid, public.account_status, public.platform_role, text, text, text,
  public.access_level
) from public, anon;
revoke all on function public.admin_delete_work_schedule(uuid) from public, anon;

grant execute on function public.employee_clock_in() to authenticated;
grant execute on function public.employee_clock_out() to authenticated;
grant execute on function public.employee_start_break() to authenticated;
grant execute on function public.employee_end_break() to authenticated;
grant execute on function public.employee_submit_leave_request(date, date, text)
  to authenticated;
grant execute on function public.employee_cancel_leave_request(uuid)
  to authenticated;
grant execute on function public.employee_update_own_profile(text, text)
  to authenticated;
grant execute on function public.admin_review_leave_request(
  uuid, public.leave_request_status
) to authenticated;
grant execute on function public.admin_create_work_schedule(
  uuid, timestamptz, timestamptz, integer, text, text
) to authenticated;
grant execute on function public.admin_update_employee_access(
  uuid, public.account_status, public.platform_role, text, text, text,
  public.access_level
) to authenticated;
grant execute on function public.admin_delete_work_schedule(uuid)
  to authenticated;
