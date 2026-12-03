create type public.platform_role as enum (
  'super_administrator',
  'operations_manager',
  'team_leader',
  'quality_assurance',
  'customer_service_agent'
);

create type public.account_status as enum (
  'pending',
  'active',
  'suspended',
  'deactivated',
  'rejected',
  'invitation_failed'
);

create type public.invitation_status as enum (
  'pending',
  'verified_pending_approval',
  'approved',
  'rejected',
  'delivery_failed'
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role public.platform_role not null default 'customer_service_agent',
  status public.account_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users (id) on delete set null,
  employee_id text not null,
  full_name text not null,
  email text not null,
  phone text,
  department text not null,
  job_position text not null,
  assigned_team text,
  role public.platform_role not null check (role <> 'super_administrator'),
  status public.account_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (employee_id)
);

create unique index employees_active_email_unique
  on public.employees (lower(email))
  where status in ('pending', 'active', 'suspended');

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  employee_record_id uuid not null unique references public.employees (id),
  auth_user_id uuid unique references auth.users (id) on delete set null,
  email text not null,
  status public.invitation_status not null default 'pending',
  invited_by uuid not null references auth.users (id),
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index invitations_status_created_at_idx
  on public.invitations (status, created_at desc);

create table public.owner_settings (
  singleton boolean primary key default true check (singleton),
  owner_user_id uuid not null unique references auth.users (id),
  initialized_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_created_at_idx on public.audit_logs (created_at desc);

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    lower(new.email),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

create or replace function public.is_platform_owner()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.owner_settings settings
    join public.profiles profile on profile.id = settings.owner_user_id
    where settings.singleton = true
      and settings.owner_user_id = auth.uid()
      and profile.role = 'super_administrator'
      and profile.status = 'active'
  );
$$;

revoke all on function public.is_platform_owner() from public, anon;
grant execute on function public.is_platform_owner() to authenticated;

create or replace function public.initialize_owner_account()
returns void
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  current_email text;
  existing_owner uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtext('quzira-owner-bootstrap'));

  select lower(users.email)
    into current_email
    from auth.users users
    where users.id = auth.uid()
      and users.email_confirmed_at is not null;

  if current_email is distinct from 'jsesay986@gmail.com' then
    raise exception 'Owner identity is not eligible for initialization'
      using errcode = '42501';
  end if;

  select owner_user_id into existing_owner
    from public.owner_settings
    where singleton = true;

  if existing_owner is not null and existing_owner <> auth.uid() then
    raise exception 'The platform owner has already been initialized'
      using errcode = '42501';
  end if;

  if existing_owner = auth.uid() then
    return;
  end if;

  update public.profiles
    set role = 'super_administrator',
        status = 'active',
        email = current_email,
        full_name = coalesce(full_name, 'QUZIRA Owner'),
        updated_at = now()
    where id = auth.uid();

  if not found then
    raise exception 'Owner profile is not available';
  end if;

  insert into public.owner_settings (singleton, owner_user_id)
  values (true, auth.uid())
  on conflict (singleton) do nothing;

  insert into public.audit_logs (actor_user_id, action, entity_type, entity_id)
  values (auth.uid(), 'owner.initialized', 'profile', auth.uid()::text)
  on conflict do nothing;
end;
$$;

revoke all on function public.initialize_owner_account() from public, anon;
grant execute on function public.initialize_owner_account() to authenticated;

create or replace function public.owner_create_employee_invitation(
  p_employee_id text,
  p_full_name text,
  p_email text,
  p_phone text,
  p_department text,
  p_job_position text,
  p_assigned_team text,
  p_role public.platform_role
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  new_employee_id uuid;
  new_invitation_id uuid;
begin
  if not public.is_platform_owner() then
    raise exception 'Only the platform owner can invite employees'
      using errcode = '42501';
  end if;

  if p_employee_id !~ '^[A-Za-z0-9-]{2,32}$'
    or length(trim(p_full_name)) not between 2 and 120
    or length(trim(p_email)) > 254
    or trim(p_email) !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
    or length(trim(coalesce(p_phone, ''))) > 40
    or length(trim(p_department)) not between 2 and 100
    or length(trim(p_job_position)) not between 2 and 100
    or length(trim(coalesce(p_assigned_team, ''))) > 100 then
    raise exception 'Employee invitation data is invalid'
      using errcode = '22023';
  end if;

  if p_role = 'super_administrator' then
    raise exception 'Employee invitations cannot grant administrator access'
      using errcode = '42501';
  end if;

  insert into public.employees (
    employee_id, full_name, email, phone, department, job_position,
    assigned_team, role, status
  )
  values (
    trim(p_employee_id), trim(p_full_name), lower(trim(p_email)),
    nullif(trim(p_phone), ''), trim(p_department), trim(p_job_position),
    nullif(trim(p_assigned_team), ''), p_role, 'pending'
  )
  returning id into new_employee_id;

  insert into public.invitations (
    employee_record_id, email, invited_by
  )
  values (new_employee_id, lower(trim(p_email)), auth.uid())
  returning id into new_invitation_id;

  insert into public.audit_logs (
    actor_user_id, action, entity_type, entity_id, details
  )
  values (
    auth.uid(),
    'employee.invitation_created',
    'invitation',
    new_invitation_id::text,
    jsonb_build_object('employee_id', trim(p_employee_id), 'role', p_role)
  );

  return new_invitation_id;
end;
$$;

create or replace function public.owner_attach_invitation_user(
  p_invitation_id uuid,
  p_auth_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
begin
  if not public.is_platform_owner() then
    raise exception 'Only the platform owner can manage invitations'
      using errcode = '42501';
  end if;

  update public.invitations invitation
    set auth_user_id = p_auth_user_id, updated_at = now()
    from auth.users auth_user
    where invitation.id = p_invitation_id
      and invitation.status = 'pending'
      and auth_user.id = p_auth_user_id
      and lower(auth_user.email) = lower(invitation.email);

  if not found then
    raise exception 'Invitation could not be linked to the invited account';
  end if;

  update public.employees employee
    set auth_user_id = p_auth_user_id, updated_at = now()
    from public.invitations invitation
    where invitation.id = p_invitation_id
      and employee.id = invitation.employee_record_id;
end;
$$;

create or replace function public.owner_mark_invitation_delivery_failed(
  p_invitation_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_platform_owner() then
    raise exception 'Only the platform owner can manage invitations'
      using errcode = '42501';
  end if;

  update public.invitations
    set status = 'delivery_failed', updated_at = now()
    where id = p_invitation_id and status = 'pending';

  update public.employees employee
    set status = 'invitation_failed', updated_at = now()
    from public.invitations invitation
    where invitation.id = p_invitation_id
      and employee.id = invitation.employee_record_id
      and invitation.status = 'delivery_failed';

  insert into public.audit_logs (
    actor_user_id, action, entity_type, entity_id
  )
  values (
    auth.uid(), 'employee.invitation_delivery_failed',
    'invitation', p_invitation_id::text
  );
end;
$$;

create or replace function public.claim_employee_invitation()
returns void
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  user_email text;
  invitation_row public.invitations%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select lower(email) into user_email
    from auth.users
    where id = auth.uid() and email_confirmed_at is not null;

  if user_email is null then
    raise exception 'A verified email address is required'
      using errcode = '42501';
  end if;

  select * into invitation_row
    from public.invitations
    where lower(email) = user_email
      and auth_user_id = auth.uid()
      and status = 'verified_pending_approval'
      and expires_at > now();

  if found then
    return;
  end if;

  select * into invitation_row
    from public.invitations
    where lower(email) = user_email
      and auth_user_id = auth.uid()
      and status = 'pending'
      and expires_at > now()
    for update;

  if not found then
    raise exception 'No valid invitation was found for this account'
      using errcode = '42501';
  end if;

  update public.invitations
    set status = 'verified_pending_approval', updated_at = now()
    where id = invitation_row.id;

  update public.employees
    set auth_user_id = auth.uid(), updated_at = now()
    where id = invitation_row.employee_record_id;

  update public.profiles profile
    set role = employee.role,
        status = 'pending',
        email = user_email,
        full_name = employee.full_name,
        updated_at = now()
    from public.employees employee
    where employee.id = invitation_row.employee_record_id
      and profile.id = auth.uid();

  insert into public.audit_logs (
    actor_user_id, action, entity_type, entity_id
  )
  values (
    auth.uid(), 'employee.invitation_verified',
    'invitation', invitation_row.id::text
  );
end;
$$;

create or replace function public.owner_approve_employee_invitation(
  p_invitation_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  invitation_row public.invitations%rowtype;
begin
  if not public.is_platform_owner() then
    raise exception 'Only the platform owner can approve employees'
      using errcode = '42501';
  end if;

  select * into invitation_row
    from public.invitations
    where id = p_invitation_id
      and status = 'verified_pending_approval'
      and auth_user_id is not null
      and expires_at > now()
    for update;

  if not found then
    raise exception 'Only a verified, unexpired invitation can be approved';
  end if;

  update public.employees employee
    set status = 'active', updated_at = now()
    where employee.id = invitation_row.employee_record_id;

  update public.profiles profile
    set role = employee.role,
        status = 'active',
        email = lower(employee.email),
        full_name = employee.full_name,
        updated_at = now()
    from public.employees employee
    where employee.id = invitation_row.employee_record_id
      and profile.id = invitation_row.auth_user_id;

  if not found then
    raise exception 'Employee account is not available for approval';
  end if;

  update public.invitations
    set status = 'approved', updated_at = now()
    where id = p_invitation_id;

  insert into public.audit_logs (
    actor_user_id, action, entity_type, entity_id
  )
  values (
    auth.uid(), 'employee.approved', 'invitation', p_invitation_id::text
  );
end;
$$;

create or replace function public.owner_reject_employee_invitation(
  p_invitation_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  invitation_row public.invitations%rowtype;
begin
  if not public.is_platform_owner() then
    raise exception 'Only the platform owner can reject invitations'
      using errcode = '42501';
  end if;

  select * into invitation_row
    from public.invitations
    where id = p_invitation_id
      and status in ('pending', 'verified_pending_approval')
    for update;

  if not found then
    raise exception 'Invitation is not available for rejection';
  end if;

  update public.invitations
    set status = 'rejected', updated_at = now()
    where id = p_invitation_id;

  update public.employees
    set status = 'rejected', updated_at = now()
    where id = invitation_row.employee_record_id;

  insert into public.audit_logs (
    actor_user_id, action, entity_type, entity_id
  )
  values (
    auth.uid(), 'employee.invitation_rejected',
    'invitation', p_invitation_id::text
  );
end;
$$;

create or replace function public.owner_update_employee_access(
  p_employee_record_id uuid,
  p_status public.account_status,
  p_role public.platform_role,
  p_department text,
  p_job_position text,
  p_assigned_team text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  employee_row public.employees%rowtype;
begin
  if not public.is_platform_owner() then
    raise exception 'Only the platform owner can manage employee access'
      using errcode = '42501';
  end if;

  if p_status not in ('active', 'suspended', 'deactivated')
    or p_role = 'super_administrator'
    or length(trim(p_department)) not between 2 and 100
    or length(trim(p_job_position)) not between 2 and 100
    or length(trim(coalesce(p_assigned_team, ''))) > 100 then
    raise exception 'Employee access changes are invalid'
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

  update public.employees
    set status = p_status,
        role = p_role,
        department = trim(p_department),
        job_position = trim(p_job_position),
        assigned_team = nullif(trim(p_assigned_team), ''),
        updated_at = now()
    where id = p_employee_record_id;

  update public.profiles
    set status = p_status,
        role = p_role,
        updated_at = now()
    where id = employee_row.auth_user_id;

  if not found then
    raise exception 'Employee profile is not available';
  end if;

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
      'previous_role', employee_row.role,
      'role', p_role
    )
  );
end;
$$;

revoke all on function public.owner_create_employee_invitation(
  text, text, text, text, text, text, text, public.platform_role
) from public, anon;
revoke all on function public.owner_attach_invitation_user(uuid, uuid)
  from public, anon;
revoke all on function public.owner_mark_invitation_delivery_failed(uuid)
  from public, anon;
revoke all on function public.claim_employee_invitation()
  from public, anon;
revoke all on function public.owner_approve_employee_invitation(uuid)
  from public, anon;
revoke all on function public.owner_reject_employee_invitation(uuid)
  from public, anon;
revoke all on function public.owner_update_employee_access(
  uuid, public.account_status, public.platform_role, text, text, text
) from public, anon;

grant execute on function public.owner_create_employee_invitation(
  text, text, text, text, text, text, text, public.platform_role
) to authenticated;
grant execute on function public.owner_attach_invitation_user(uuid, uuid)
  to authenticated;
grant execute on function public.owner_mark_invitation_delivery_failed(uuid)
  to authenticated;
grant execute on function public.claim_employee_invitation()
  to authenticated;
grant execute on function public.owner_approve_employee_invitation(uuid)
  to authenticated;
grant execute on function public.owner_reject_employee_invitation(uuid)
  to authenticated;
grant execute on function public.owner_update_employee_access(
  uuid, public.account_status, public.platform_role, text, text, text
) to authenticated;

alter table public.profiles enable row level security;
alter table public.employees enable row level security;
alter table public.invitations enable row level security;
alter table public.owner_settings enable row level security;
alter table public.audit_logs enable row level security;

create policy "Profiles readable by account owner or platform owner"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_platform_owner());

create policy "Employees readable by assigned employee or platform owner"
  on public.employees for select to authenticated
  using (auth_user_id = auth.uid() or public.is_platform_owner());

create policy "Invitations readable only by platform owner"
  on public.invitations for select to authenticated
  using (public.is_platform_owner());

create policy "Audit logs readable only by platform owner"
  on public.audit_logs for select to authenticated
  using (public.is_platform_owner());

revoke all on public.owner_settings from anon, authenticated;
revoke insert, update, delete on public.profiles, public.employees,
  public.invitations, public.audit_logs from anon, authenticated;
grant select on public.profiles, public.employees, public.invitations,
  public.audit_logs to authenticated;
