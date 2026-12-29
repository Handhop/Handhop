-- 0009_admin_functions: what the Admin website needs, and bans by phone, email and ID number.
-- Same error style as before: 'code: plain sentence'.

-- One place that reads the secret from Vault. Nobody but the functions in this file can call it.
create or replace function public.hash_secret()
returns text language plpgsql security definer set search_path = public, vault as $$
declare
  secret text;
begin
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'id_hash_key';
  if secret is null or secret = '' then
    raise exception 'server_setup: Sign-up is not ready yet. Please try again later.' using errcode = 'P0001';
  end if;
  return secret;
end;
$$;
revoke all on function public.hash_secret() from public, anon, authenticated;

-- Phone numbers and emails are scrambled the same way ID numbers are, with a label in front so the three
-- kinds can never match each other. (ID numbers keep their original scrambling, so old sign-ups still match.)
create or replace function public.keyed_hash(p_kind text, p_value text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare
  clean text := case p_kind
    when 'phone' then regexp_replace(coalesce(p_value, ''), '\D', '', 'g')
    when 'email' then lower(btrim(coalesce(p_value, '')))
    else null
  end;
begin
  if clean is null then
    raise exception 'bad_kind: Unknown kind of hash.' using errcode = 'P0001';
  end if;
  return encode(extensions.hmac(p_kind || ':' || clean, public.hash_secret(), 'sha256'), 'hex');
end;
$$;
revoke all on function public.keyed_hash(text, text) from public, anon, authenticated;

-- A banned phone or email cannot make a new account.
-- If nobody is banned by phone or email yet, nothing is scrambled, so sign-up never needs the secret.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  chosen public.user_role;
begin
  if exists (select 1 from public.bans where phone_hash is not null or email_hash is not null) then
    if (coalesce(new.phone, '') <> ''
          and exists (select 1 from public.bans where phone_hash = public.keyed_hash('phone', new.phone)))
       or (coalesce(new.email, '') <> ''
          and exists (select 1 from public.bans where email_hash = public.keyed_hash('email', new.email))) then
      raise exception 'not_allowed: We can''t sign you up.' using errcode = 'P0001';
    end if;
  end if;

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

-- Admin bans a person: their phone, email and ID number are stored scrambled, and the account is closed.
create or replace function public.admin_ban_user(p_profile_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare
  who public.profiles;
  idh text;
begin
  if not public.is_admin() then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;

  select * into who from public.profiles where id = p_profile_id;
  if not found then
    raise exception 'not_found: We can''t find that person.' using errcode = 'P0001';
  end if;
  if who.role = 'admin' then
    raise exception 'not_allowed: An Admin can''t be banned here.' using errcode = 'P0001';
  end if;
  select id_number_hash into idh from public.specialists where profile_id = p_profile_id;

  insert into public.bans (phone_hash, email_hash, id_hash, reason, created_by)
  values (
    case when who.phone is not null then public.keyed_hash('phone', who.phone) end,
    case when who.email is not null then public.keyed_hash('email', who.email) end,
    idh,
    coalesce(btrim(p_reason), ''),
    auth.uid()
  );

  update public.profiles set account_state = 'banned' where id = p_profile_id;
  insert into public.audit_log (actor_id, action, target, details)
  values (auth.uid(), 'ban_user', p_profile_id::text, jsonb_build_object('reason', coalesce(btrim(p_reason), '')));
end;
$$;

-- Admin changes a setting. Each one has a safe range, so a typo cannot break the app.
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
      ('free_cancel_hours', 0, 72)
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

-- Admin adds or edits a category. Pass null for p_id to add one.
create or replace function public.admin_upsert_category(
  p_id uuid, p_name text, p_pricing_style public.pricing_style, p_is_active boolean
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  clean text := btrim(coalesce(p_name, ''));
  result uuid;
begin
  if not public.is_admin() then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;
  if char_length(clean) = 0 or char_length(clean) > 60 then
    raise exception 'bad_name: Write a name up to 60 letters.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.categories where lower(name) = lower(clean) and id is distinct from p_id) then
    raise exception 'name_taken: There is already a category with this name.' using errcode = 'P0001';
  end if;

  if p_id is null then
    insert into public.categories (name, pricing_style, is_active, sort_order)
    values (clean, p_pricing_style, coalesce(p_is_active, true),
            coalesce((select max(sort_order) from public.categories), 0) + 1)
    returning id into result;
  else
    update public.categories
       set name = clean, pricing_style = p_pricing_style, is_active = coalesce(p_is_active, is_active)
     where id = p_id
    returning id into result;
    if result is null then
      raise exception 'not_found: We can''t find that category.' using errcode = 'P0001';
    end if;
  end if;

  insert into public.audit_log (actor_id, action, target, details)
  values (auth.uid(), 'upsert_category', result::text,
          jsonb_build_object('name', clean, 'pricing_style', p_pricing_style, 'is_active', p_is_active));
  return result;
end;
$$;

-- Admin opens or closes a launch area.
create or replace function public.admin_set_area_open(p_area_id uuid, p_is_open boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;
  update public.launch_areas set is_open = p_is_open where id = p_area_id;
  if not found then
    raise exception 'not_found: We can''t find that area.' using errcode = 'P0001';
  end if;
  insert into public.audit_log (actor_id, action, target, details)
  values (auth.uid(), 'set_area_open', p_area_id::text, jsonb_build_object('is_open', p_is_open));
end;
$$;

-- Specialists waiting for an answer, oldest first, 20 a page. The website makes the short-lived
-- photo links itself, because the signed-in Admin is allowed to read the ID photos.
create or replace function public.admin_list_pending_specialists(p_page int default 1)
returns table (
  profile_id uuid, full_name text, phone text, area text,
  id_photo_path text, selfie_path text, signed_up_at timestamptz, total bigint
) language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;
  return query
    select s.profile_id, p.full_name, p.phone, s.service_area_label,
           s.id_photo_path, s.selfie_path, p.created_at, count(*) over ()
    from public.specialists s
    join public.profiles p on p.id = s.profile_id
    where s.approval_state = 'waiting'
    order by p.created_at, s.profile_id
    limit 20 offset (greatest(coalesce(p_page, 1), 1) - 1) * 20;
end;
$$;

revoke all on function public.admin_ban_user(uuid, text) from public, anon;
revoke all on function public.admin_set_setting(text, jsonb) from public, anon;
revoke all on function public.admin_upsert_category(uuid, text, public.pricing_style, boolean) from public, anon;
revoke all on function public.admin_set_area_open(uuid, boolean) from public, anon;
revoke all on function public.admin_list_pending_specialists(int) from public, anon;
grant execute on function public.admin_ban_user(uuid, text) to authenticated;
grant execute on function public.admin_set_setting(text, jsonb) to authenticated;
grant execute on function public.admin_upsert_category(uuid, text, public.pricing_style, boolean) to authenticated;
grant execute on function public.admin_set_area_open(uuid, boolean) to authenticated;
grant execute on function public.admin_list_pending_specialists(int) to authenticated;
