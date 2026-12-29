-- 0008_specialist_functions: a Specialist joins, an Admin approves or rejects, a Specialist sets their status.
-- Errors use the same shape as the rest of the app: 'code: plain sentence'.

-- The secret used to scramble ID numbers lives in Supabase Vault under the name 'id_hash_key'.
-- It is never written in this file. Each environment makes its own (see docs/environments.md).
-- Only the functions below can read it. People and the app cannot call this one.
create or replace function public.keyed_id_hash(p_id text)
returns text language plpgsql security definer set search_path = public, extensions, vault as $$
declare
  secret text;
  clean text := upper(regexp_replace(coalesce(p_id, ''), '[\s-]', '', 'g'));
begin
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'id_hash_key';
  if secret is null or secret = '' then
    raise exception 'server_setup: Sign-up is not ready yet. Please try again later.' using errcode = 'P0001';
  end if;
  return encode(extensions.hmac(clean, secret, 'sha256'), 'hex');
end;
$$;
revoke all on function public.keyed_id_hash(text) from public, anon, authenticated;

-- A Specialist sends their ID and selfie. They start as 'waiting'.
-- A rejected Specialist can send new photos again.
create or replace function public.register_specialist(
  p_id_number text, p_id_photo_path text, p_selfie_path text, p_area text
) returns void language plpgsql security definer set search_path = public, extensions as $$
declare
  me uuid := auth.uid();
  hash text;
  area record;
  existing public.approval_state;
begin
  if me is null or public.my_role() <> 'specialist' then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;

  if char_length(btrim(coalesce(p_id_number, ''))) < 5 or char_length(p_id_number) > 40 then
    raise exception 'bad_id: Enter your ID number as it is written on your ID.' using errcode = 'P0001';
  end if;

  -- Photos must sit in the person's own folder, like ids/<user id>/front.jpg.
  if p_id_photo_path is null or p_selfie_path is null
     or p_id_photo_path not like me::text || '/%' or p_selfie_path not like me::text || '/%' then
    raise exception 'photos_needed: Add a photo of your ID and a selfie.' using errcode = 'P0001';
  end if;

  select * into area from public.launch_areas where name = p_area and is_open;
  if not found then
    raise exception 'outside_area: Handhop isn''t in this area yet.' using errcode = 'P0001';
  end if;

  hash := public.keyed_id_hash(p_id_number);

  if exists (select 1 from public.bans where id_hash = hash) then
    raise exception 'not_allowed: We can''t sign you up.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.specialists where id_number_hash = hash and profile_id <> me) then
    raise exception 'id_in_use: This ID is already used by another account.' using errcode = 'P0001';
  end if;

  select approval_state into existing from public.specialists where profile_id = me;
  if found and existing <> 'rejected' then
    raise exception 'bad_status: You have already signed up. Wait for our answer.' using errcode = 'P0001';
  end if;

  insert into public.specialists (profile_id, id_number_hash, id_photo_path, selfie_path,
                                  approval_state, service_area_label, location)
  values (me, hash, p_id_photo_path, p_selfie_path, 'waiting', area.name,
          st_centroid(area.boundary::extensions.geometry)::extensions.geography)
  on conflict (profile_id) do update set
    id_number_hash = excluded.id_number_hash,
    id_photo_path = excluded.id_photo_path,
    selfie_path = excluded.selfie_path,
    approval_state = 'waiting',
    rejected_reason = null,
    service_area_label = excluded.service_area_label,
    location = excluded.location;
end;
$$;

-- Admin says yes.
create or replace function public.approve_specialist(p_specialist_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;

  update public.specialists
     set approval_state = 'approved', approved_by = auth.uid(), approved_at = now(), rejected_reason = null
   where profile_id = p_specialist_id and approval_state = 'waiting';
  if not found then
    raise exception 'bad_status: This Specialist has already been answered. Refresh and try again.' using errcode = 'P0001';
  end if;

  insert into public.audit_log (actor_id, action, target) values (auth.uid(), 'approve_specialist', p_specialist_id::text);
end;
$$;

-- Admin says no, with a reason the Specialist will read.
create or replace function public.reject_specialist(p_specialist_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(p_reason, ''))) = 0 then
    raise exception 'reason_needed: Write a short reason the Specialist can read.' using errcode = 'P0001';
  end if;

  update public.specialists
     set approval_state = 'rejected', rejected_reason = btrim(p_reason), approved_by = null, approved_at = null
   where profile_id = p_specialist_id and approval_state = 'waiting';
  if not found then
    raise exception 'bad_status: This Specialist has already been answered. Refresh and try again.' using errcode = 'P0001';
  end if;

  insert into public.audit_log (actor_id, action, target, details)
  values (auth.uid(), 'reject_specialist', p_specialist_id::text, jsonb_build_object('reason', btrim(p_reason)));
end;
$$;

-- A Specialist picks Available, Busy or Offline. Only after approval.
create or replace function public.set_availability(p_status public.availability)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.specialists set availability = p_status
   where profile_id = auth.uid() and approval_state = 'approved';
  if not found then
    raise exception 'not_allowed: You can set this after we approve you.' using errcode = 'P0001';
  end if;
end;
$$;

-- Only signed-in people can call these. The functions check the role themselves.
revoke all on function public.register_specialist(text, text, text, text) from public, anon;
revoke all on function public.approve_specialist(uuid) from public, anon;
revoke all on function public.reject_specialist(uuid, text) from public, anon;
revoke all on function public.set_availability(public.availability) from public, anon;
grant execute on function public.register_specialist(text, text, text, text) to authenticated;
grant execute on function public.approve_specialist(uuid) to authenticated;
grant execute on function public.reject_specialist(uuid, text) to authenticated;
grant execute on function public.set_availability(public.availability) to authenticated;

-- The status can only change through set_availability, which checks approval.
revoke update (availability) on public.specialists from authenticated;
