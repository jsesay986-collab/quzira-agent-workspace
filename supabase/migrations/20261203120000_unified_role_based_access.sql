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
      and profile.role = 'super_administrator'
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

do $$
declare
  admin_user auth.users%rowtype;
begin
  select *
    into admin_user
    from auth.users
    where lower(email) = 'jsesay986@gmail.com'
      and email_confirmed_at is not null;

  if not found then
    raise exception
      'A confirmed Supabase Auth user for the designated administrator must exist before applying this migration';
  end if;

  insert into public.profiles as existing_profile (
    id, email, full_name, role, status
  )
  values (
    admin_user.id,
    lower(admin_user.email),
    nullif(trim(admin_user.raw_user_meta_data ->> 'full_name'), ''),
    'super_administrator',
    'active'
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(existing_profile.full_name, excluded.full_name),
        role = 'super_administrator',
        status = 'active',
        updated_at = now();
end;
$$;
