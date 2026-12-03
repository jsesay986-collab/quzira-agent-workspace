-- Read-only preflight/postflight checks for the Quzira employee workspace.

select
  to_regclass('auth.users') as auth_users,
  to_regclass('public.profiles') as profiles,
  to_regclass('public.employees') as employees,
  to_regclass('public.invitations') as invitations,
  to_regclass('public.owner_settings') as owner_settings,
  to_regclass('public.audit_logs') as audit_logs,
  to_regclass('public.attendance') as attendance,
  to_regclass('public.attendance_breaks') as attendance_breaks,
  to_regclass('public.work_schedules') as work_schedules,
  to_regclass('public.leave_requests') as leave_requests,
  to_regclass('supabase_migrations.schema_migrations') as migration_history;

select
  namespace.nspname as schema_name,
  relation.relname as table_name,
  relation.relrowsecurity as rls_enabled,
  relation.relforcerowsecurity as rls_forced
from pg_class relation
join pg_namespace namespace on namespace.oid = relation.relnamespace
where namespace.nspname = 'public'
  and relation.relkind = 'r'
  and relation.relname in (
    'profiles',
    'employees',
    'invitations',
    'owner_settings',
    'audit_logs',
    'attendance',
    'attendance_breaks',
    'work_schedules',
    'leave_requests'
  )
order by relation.relname;

select
  schemaname,
  tablename,
  policyname,
  roles,
  cmd,
  qual,
  with_check
from pg_policies
where schemaname = 'public'
  and tablename in (
    'profiles',
    'employees',
    'invitations',
    'owner_settings',
    'audit_logs',
    'attendance',
    'attendance_breaks',
    'work_schedules',
    'leave_requests'
  )
order by tablename, policyname;

select
  table_constraints.table_name,
  key_columns.column_name,
  referenced_columns.table_schema as referenced_schema,
  referenced_columns.table_name as referenced_table,
  referenced_columns.column_name as referenced_column
from information_schema.table_constraints
join information_schema.key_column_usage as key_columns
  on key_columns.constraint_catalog = table_constraints.constraint_catalog
  and key_columns.constraint_schema = table_constraints.constraint_schema
  and key_columns.constraint_name = table_constraints.constraint_name
  and key_columns.table_schema = table_constraints.table_schema
  and key_columns.table_name = table_constraints.table_name
join information_schema.constraint_column_usage as referenced_columns
  on referenced_columns.constraint_catalog = table_constraints.constraint_catalog
  and referenced_columns.constraint_schema = table_constraints.constraint_schema
  and referenced_columns.constraint_name = table_constraints.constraint_name
where table_constraints.constraint_type = 'FOREIGN KEY'
  and table_constraints.table_schema = 'public'
  and (
    (referenced_columns.table_schema = 'auth' and referenced_columns.table_name = 'users')
    or (
      referenced_columns.table_schema = 'public'
      and referenced_columns.table_name = 'profiles'
    )
  )
order by table_constraints.table_name, key_columns.column_name;

select
  types.typname as enum_name,
  enum_labels.enumlabel as enum_value
from pg_type as types
join pg_namespace as namespace on namespace.oid = types.typnamespace
join pg_enum as enum_labels on enum_labels.enumtypid = types.oid
where namespace.nspname = 'public'
  and types.typname in ('access_level', 'leave_request_status')
order by types.typname, enum_labels.enumsortorder;

select
  exists (
    select 1 from pg_proc as proc
    join pg_namespace as proc_schema on proc_schema.oid = proc.pronamespace
    where proc_schema.nspname = 'public'
      and proc.proname = 'is_platform_admin'
  )
    as administrator_check_exists,
  exists (
    select 1 from pg_proc as proc
    join pg_namespace as proc_schema on proc_schema.oid = proc.pronamespace
    where proc_schema.nspname = 'public'
      and proc.proname = 'employee_clock_in'
  )
    as attendance_rpc_exists,
  exists (
    select 1 from pg_proc as proc
    join pg_namespace as proc_schema on proc_schema.oid = proc.pronamespace
    where proc_schema.nspname = 'public'
      and proc.proname = 'admin_create_work_schedule'
  ) as schedule_admin_rpc_exists,
  exists (
    select 1 from pg_proc as proc
    join pg_namespace as proc_schema on proc_schema.oid = proc.pronamespace
    where proc_schema.nspname = 'public'
      and proc.proname = 'admin_review_leave_request'
  ) as leave_admin_rpc_exists,
  exists (
    select 1
    from pg_trigger
    where tgrelid = to_regclass('auth.users')
      and tgname = 'on_auth_user_created'
      and not tgisinternal
  ) as auth_user_profile_trigger_exists,
  exists (
    select 1
    from auth.users
    where lower(email) = 'jsesay986@gmail.com'
      and email_confirmed_at is not null
  ) as designated_admin_email_confirmed;

-- Only run this query if migration_history above is non-NULL:
-- select version from supabase_migrations.schema_migrations order by version;
