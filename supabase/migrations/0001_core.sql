-- 0001_core: extensions, enums, profiles, launch areas, categories, settings.
-- Money is whole centavos. Every table has row-level security (turned on in 0006).

create extension if not exists postgis with schema extensions;
create extension if not exists pg_cron;

-- Enums -----------------------------------------------------------------

create type public.user_role as enum ('client', 'specialist', 'admin');
create type public.account_state as enum ('active', 'suspended', 'banned');
create type public.pricing_style as enum ('quote', 'day_rate');
create type public.approval_state as enum ('waiting', 'approved', 'rejected');
create type public.availability as enum ('available', 'busy', 'offline');
create type public.booking_status as enum
  ('pending', 'accepted', 'on_the_way', 'in_progress', 'completed', 'cancelled', 'disputed');
create type public.cancel_kind as enum
  ('free', 'late', 'specialist_cancel', 'specialist_no_show', 'client_no_show', 'declined', 'expired');
create type public.parts_bought_by as enum ('specialist', 'client', 'none');
create type public.quote_state as enum ('sent', 'approved', 'declined', 'replaced');
create type public.photo_kind as enum ('before', 'after');
create type public.wallet_kind as enum ('top_up', 'fee', 'refund', 'fix');
create type public.topup_state as enum ('created', 'paid', 'failed');
create type public.report_kind as enum ('job_problem', 'person', 'message', 'client_no_show');
create type public.report_state as enum ('open', 'closed');
create type public.admin_action as enum ('none', 'warned', 'suspended', 'banned');
create type public.photo_side as enum ('client', 'specialist');
create type public.strike_kind as enum
  ('late_cancel', 'client_no_show', 'specialist_no_show', 'back_job', 'negative_review');

-- Helpers ---------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- profiles --------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'client',
  full_name text not null default '',
  phone text unique,
  email text,
  account_state public.account_state not null default 'active',
  blocked_until timestamptz,
  created_at timestamptz not null default now(),
  constraint profiles_phone_e164 check (phone is null or phone ~ '^\+[1-9][0-9]{7,14}$')
);

-- Who is asking? Used by the row-level security policies.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.account_state = 'active'
  );
$$;

create or replace function public.my_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select p.role from public.profiles p where p.id = auth.uid();
$$;

-- A new sign-in creates a profile. Only 'client' or 'specialist' can be chosen
-- at sign-up. Nobody can make themselves an Admin from the app.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  chosen public.user_role;
begin
  chosen := case new.raw_user_meta_data ->> 'role'
    when 'specialist' then 'specialist'::public.user_role
    else 'client'::public.user_role
  end;

  insert into public.profiles (id, role, full_name, phone, email)
  values (
    new.id,
    chosen,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when coalesce(new.phone, '') = '' then null
         when left(new.phone, 1) = '+' then new.phone
         else '+' || new.phone end,
    nullif(new.email, '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- A person cannot change their own role, state or block from the app.
create or replace function public.protect_profile_columns()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role
       or new.account_state is distinct from old.account_state
       or new.blocked_until is distinct from old.blocked_until
       or new.phone is distinct from old.phone then
      raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_protect
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- launch_areas ----------------------------------------------------------

create table public.launch_areas (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  boundary extensions.geography(Polygon, 4326) not null,
  is_open boolean not null default true
);
create index launch_areas_boundary_gix on public.launch_areas using gist (boundary);

-- categories ------------------------------------------------------------

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  pricing_style public.pricing_style not null default 'quote',
  is_active boolean not null default true,
  sort_order int not null default 0
);

-- settings --------------------------------------------------------------
-- Admin-editable numbers. is_public marks the safe subset the app may read.

create table public.settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  note text not null default '',
  updated_at timestamptz not null default now()
);
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

insert into public.settings (key, value, is_public, note) values
  ('flat_fee_centavos', '3000', true, 'Fee per accepted job (placeholder until the manual test decides it)'),
  ('auto_complete_hours', '24', true, 'Hours before a finished job closes by itself'),
  ('client_block_first_hours', '24', false, 'First Client block length'),
  ('client_block_repeat_days', '10', false, 'Later Client block length'),
  ('client_strikes_to_block', '3', false, 'Client strikes that cause a block'),
  ('client_strike_window_days', '30', false, 'Window for counting Client strikes'),
  ('specialist_in_a_row', '3', false, 'No-shows, back jobs or bad reviews in a row that cause a block'),
  ('specialist_block_days', '10', false, 'Specialist block length'),
  ('specialist_blocks_to_ban', '3', false, 'Blocks inside the window that cause a ban'),
  ('specialist_ban_window_months', '6', false, 'Window for counting Specialist blocks'),
  ('client_no_show_wait_minutes', '15', true, 'Minutes a Specialist waits after "I''m here"'),
  ('late_grace_minutes', '15', true, 'Minutes after the booked time before a Specialist counts as late'),
  ('specialist_no_show_wait_minutes', '30', true, 'Minutes after the booked time before a Client can report a no-show'),
  ('free_cancel_hours', '2', true, 'Hours ahead a Client can cancel for free'),
  ('sms_alerts_on', 'true', false, 'Send SMS alerts as well as push')
on conflict (key) do nothing;
