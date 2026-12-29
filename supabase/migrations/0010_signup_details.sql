-- Sign-up collects a name and an email as well as the phone number.
-- The phone stays the login. The name and email are saved on the profile.

-- When the person last changed their name or email (for the cooldown).
alter table public.profiles add column profile_changed_at timestamptz;

insert into public.settings (key, value, is_public, note) values
  ('profile_edit_cooldown_days', '30', false, 'Days a person must wait before changing their name or email again');

-- A person cannot change their name or email directly. They use update_my_profile, which has a cooldown.
create or replace function public.protect_profile_columns()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin()
     and coalesce(current_setting('handhop.profile_edit', true), '') <> 'on' then
    if new.role is distinct from old.role
       or new.account_state is distinct from old.account_state
       or new.blocked_until is distinct from old.blocked_until
       or new.phone is distinct from old.phone
       or new.email is distinct from old.email
       or new.full_name is distinct from old.full_name
       or new.profile_changed_at is distinct from old.profile_changed_at then
      raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

-- Sign-up. Reads first name, last name and email from the sign-up form.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  chosen public.user_role;
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  first_n text := left(btrim(coalesce(meta ->> 'first_name', '')), 60);
  last_n text := left(btrim(coalesce(meta ->> 'last_name', '')), 60);
  mail text := lower(btrim(coalesce(nullif(new.email, ''), meta ->> 'contact_email', '')));
begin
  if mail <> '' and mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'bad_email: Enter a valid email address.' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.bans where phone_hash is not null or email_hash is not null) then
    if (coalesce(new.phone, '') <> ''
          and exists (select 1 from public.bans where phone_hash = public.keyed_hash('phone', new.phone)))
       or (mail <> ''
          and exists (select 1 from public.bans where email_hash = public.keyed_hash('email', mail))) then
      raise exception 'not_allowed: We can''t sign you up.' using errcode = 'P0001';
    end if;
  end if;

  chosen := case meta ->> 'role'
    when 'specialist' then 'specialist'::public.user_role
    else 'client'::public.user_role
  end;

  insert into public.profiles (id, role, full_name, phone, email)
  values (
    new.id,
    chosen,
    btrim(first_n || ' ' || last_n),
    case when coalesce(new.phone, '') = '' then null
         when left(new.phone, 1) = '+' then new.phone
         else '+' || new.phone end,
    nullif(mail, '')
  );
  return new;
end;
$$;

-- Waiting list now shows the email too.
drop function public.admin_list_pending_specialists(int);
create function public.admin_list_pending_specialists(p_page int default 1)
returns table (
  profile_id uuid, full_name text, phone text, email text, area text,
  id_photo_path text, selfie_path text, signed_up_at timestamptz, total bigint
) language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;
  return query
    select s.profile_id, p.full_name, p.phone, p.email, s.service_area_label,
           s.id_photo_path, s.selfie_path, p.created_at, count(*) over ()
    from public.specialists s
    join public.profiles p on p.id = s.profile_id
    where s.approval_state = 'waiting'
    order by p.created_at, s.profile_id
    limit 20 offset (greatest(coalesce(p_page, 1), 1) - 1) * 20;
end;
$$;

-- People list for the Admin: everyone, newest first, with a search box.
create function public.admin_list_people(p_search text default '', p_page int default 1)
returns table (
  profile_id uuid, full_name text, phone text, email text, role public.user_role,
  account_state public.account_state, signed_up_at timestamptz, total bigint
) language plpgsql security definer set search_path = public as $$
declare
  q text := '%' || replace(replace(replace(btrim(coalesce(p_search, '')), '\', '\\'), '%', '\%'), '_', '\_') || '%';
begin
  if not public.is_admin() then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;
  return query
    select p.id, p.full_name, p.phone, p.email, p.role, p.account_state, p.created_at, count(*) over ()
    from public.profiles p
    where q = '%%' or p.full_name ilike q or p.email ilike q or p.phone ilike q
    order by p.created_at desc, p.id
    limit 25 offset (greatest(coalesce(p_page, 1), 1) - 1) * 25;
end;
$$;

revoke all on function public.admin_list_pending_specialists(int) from public, anon;
revoke all on function public.admin_list_people(text, int) from public, anon;
grant execute on function public.admin_list_pending_specialists(int) to authenticated;
grant execute on function public.admin_list_people(text, int) to authenticated;


-- The Admin settings check now knows the cooldown setting.
create or replace function public.admin_set_setting(p_key text, p_value jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  old_value jsonb;
  lo numeric;
  hi numeric;
  num numeric;
begin
  if not public.is_admin() then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;

  select value into old_value from public.settings where key = p_key;
  if not found then
    raise exception 'unknown_setting: That setting does not exist.' using errcode = 'P0001';
  end if;

  if p_key = 'sms_alerts_on' then
    if jsonb_typeof(p_value) <> 'boolean' then
      raise exception 'bad_value: Choose On or Off.' using errcode = 'P0001';
    end if;
  else
    select r.lo, r.hi into lo, hi from (values
      ('flat_fee_centavos', 100, 100000),
      ('auto_complete_hours', 1, 168),
      ('client_block_first_hours', 1, 720),
      ('client_block_repeat_days', 1, 90),
      ('client_strikes_to_block', 1, 10),
      ('client_strike_window_days', 1, 365),
      ('specialist_in_a_row', 1, 10),
      ('specialist_block_days', 1, 90),
      ('specialist_blocks_to_ban', 1, 10),
      ('specialist_ban_window_months', 1, 24),
      ('client_no_show_wait_minutes', 1, 120),
      ('late_grace_minutes', 0, 120),
      ('specialist_no_show_wait_minutes', 1, 240),
      ('free_cancel_hours', 0, 72),
      ('profile_edit_cooldown_days', 1, 365)
    ) as r(k, lo, hi) where r.k = p_key;
    if not found then
      raise exception 'unknown_setting: That setting does not exist.' using errcode = 'P0001';
    end if;

    if jsonb_typeof(p_value) <> 'number' then
      raise exception 'bad_value: Enter a whole number.' using errcode = 'P0001';
    end if;
    num := (p_value #>> '{}')::numeric;
    if num <> trunc(num) then
      raise exception 'bad_value: Enter a whole number.' using errcode = 'P0001';
    end if;
    if num < lo or num > hi then
      raise exception 'out_of_range: Enter a number from % to %.', lo, hi using errcode = 'P0001';
    end if;
  end if;

  update public.settings set value = p_value where key = p_key;
  insert into public.audit_log (actor_id, action, target, details)
  values (auth.uid(), 'set_setting', p_key, jsonb_build_object('old', old_value, 'new', p_value));
end;
$$;


-- A person edits their own name and email. They can do it once every N days (a setting).
-- The first time (never changed) is always allowed. Returns when they can change it again.
create function public.update_my_profile(p_full_name text, p_email text)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare
  me public.profiles;
  name_n text := btrim(coalesce(p_full_name, ''));
  mail text := lower(btrim(coalesce(p_email, '')));
  days int;
  next_ok timestamptz;
begin
  if auth.uid() is null then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;
  select * into me from public.profiles where id = auth.uid() for update;

  if char_length(name_n) < 2 or char_length(name_n) > 120 then
    raise exception 'bad_name: Enter your full name.' using errcode = 'P0001';
  end if;
  if mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'bad_email: Enter a valid email address.' using errcode = 'P0001';
  end if;

  -- Nothing changed: nothing to do, and the cooldown does not start.
  if name_n = me.full_name and mail = coalesce(me.email, '') then
    return null;
  end if;

  select (value #>> '{}')::int into days from public.settings where key = 'profile_edit_cooldown_days';
  days := coalesce(days, 30);
  if me.profile_changed_at is not null then
    next_ok := me.profile_changed_at + make_interval(days => days);
    if now() < next_ok then
      raise exception 'too_soon: You can change your details again on %.', to_char(next_ok at time zone 'Asia/Manila', 'Mon DD, YYYY')
        using errcode = 'P0001';
    end if;
  end if;

  if mail <> coalesce(me.email, '')
     and exists (select 1 from public.bans where email_hash = public.keyed_hash('email', mail)) then
    raise exception 'not_allowed: We can''t use that email.' using errcode = 'P0001';
  end if;

  perform set_config('handhop.profile_edit', 'on', true);
  update public.profiles
     set full_name = name_n, email = mail, profile_changed_at = now()
   where id = me.id;
  perform set_config('handhop.profile_edit', 'off', true);

  insert into public.audit_log (actor_id, action, target, details)
  values (auth.uid(), 'edit_profile', me.id::text,
          jsonb_build_object('name_changed', name_n <> me.full_name, 'email_changed', mail <> coalesce(me.email, '')));
  return now() + make_interval(days => days);
end;
$$;

revoke all on function public.admin_set_setting(text, jsonb) from public, anon;
grant execute on function public.admin_set_setting(text, jsonb) to authenticated;
revoke all on function public.update_my_profile(text, text) from public, anon;
grant execute on function public.update_my_profile(text, text) to authenticated;
