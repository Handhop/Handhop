-- 0011_wallet_functions: top up the wallet by hand first (PayMongo is added later).
-- A Specialist pays by GCash, Maya or bank, then sends the amount, the reference number and a
-- screenshot. An Admin checks it and taps Confirm. Confirm adds one top_up line to the wallet.
-- topup_attempts states: created = waiting for an Admin, paid = confirmed, failed = rejected or cancelled.

alter table public.topup_attempts
  add column method text not null default 'manual' check (method in ('manual', 'paymongo')),
  add column reference_number text,
  add column proof_path text,
  add column reviewed_by uuid references public.profiles (id),
  add column reviewed_at timestamptz,
  add column review_note text;

-- The same reference number can be sent only once (unless that request was rejected or cancelled).
create unique index topup_ref_once on public.topup_attempts (lower(reference_number))
  where reference_number is not null and state <> 'failed';
create index topup_waiting_idx on public.topup_attempts (created_at) where state = 'created';

insert into public.settings (key, value, is_public, note) values
  ('topup_min_centavos', '10000', true, 'Smallest top-up'),
  ('topup_max_centavos', '500000', true, 'Largest top-up'),
  ('topup_pay_to', '"Ask the Handhop team where to send your payment."', true, 'Where Specialists send top-up payments (GCash, Maya or bank)')
on conflict (key) do nothing;

-- Payment screenshots: private. The first folder is the Specialist's id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('topup-proofs', 'topup-proofs', false, 5242880, array['image/jpeg', 'image/png'])
on conflict (id) do nothing;
create policy topup_proofs_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'topup-proofs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy topup_proofs_read on storage.objects for select to authenticated
  using (bucket_id = 'topup-proofs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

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

  if p_key = 'topup_pay_to' then
    if jsonb_typeof(p_value) <> 'string' or char_length(btrim(p_value #>> '{}')) < 3
       or char_length(p_value #>> '{}') > 300 then
      raise exception 'bad_value: Write where to pay, from 3 to 300 letters.' using errcode = 'P0001';
    end if;
  elsif p_key = 'sms_alerts_on' then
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
      ('profile_edit_cooldown_days', 1, 365),
      ('topup_min_centavos', 1000, 1000000),
      ('topup_max_centavos', 1000, 5000000)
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

-- A Specialist says "I paid". Returns the request id.
create function public.request_topup(p_amount_centavos int, p_reference text, p_proof_path text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  lo int;
  hi int;
  ref text := btrim(coalesce(p_reference, ''));
  new_id uuid;
begin
  if auth.uid() is null or not exists (
    select 1 from public.specialists s join public.profiles p on p.id = s.profile_id
    where s.profile_id = auth.uid() and s.approval_state = 'approved' and p.account_state = 'active'
  ) then
    raise exception 'not_allowed: Only approved Specialists can top up.' using errcode = 'P0001';
  end if;

  select (value #>> '{}')::int into lo from public.settings where key = 'topup_min_centavos';
  select (value #>> '{}')::int into hi from public.settings where key = 'topup_max_centavos';
  if p_amount_centavos is null or p_amount_centavos < lo or p_amount_centavos > hi then
    raise exception 'bad_amount: Enter an amount from ₱% to ₱%.', lo / 100, hi / 100 using errcode = 'P0001';
  end if;

  if char_length(ref) < 4 or char_length(ref) > 40 or ref !~ '^[A-Za-z0-9 -]+$' then
    raise exception 'bad_reference: Enter the reference number from your payment (4 to 40 letters and numbers).' using errcode = 'P0001';
  end if;

  if p_proof_path is not null and p_proof_path not like auth.uid()::text || '/%' then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;

  if (select count(*) from public.topup_attempts where specialist_id = auth.uid() and state = 'created') >= 3 then
    raise exception 'too_many: You already have 3 top-ups waiting. Please wait for the team to check them.' using errcode = 'P0001';
  end if;

  begin
    insert into public.topup_attempts (specialist_id, amount_centavos, method, reference_number, proof_path)
    values (auth.uid(), p_amount_centavos, 'manual', ref, p_proof_path)
    returning id into new_id;
  exception when unique_violation then
    raise exception 'duplicate_ref: That reference number was already sent.' using errcode = 'P0001';
  end;
  return new_id;
end;
$$;

-- A Specialist takes back a request that is still waiting.
create function public.cancel_topup(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.topup_attempts
     set state = 'failed', reviewed_at = now(), review_note = 'Cancelled by the Specialist'
   where id = p_id and specialist_id = auth.uid() and state = 'created';
  if not found then
    raise exception 'not_found: We can''t find a waiting top-up to cancel.' using errcode = 'P0001';
  end if;
end;
$$;

-- Admin: the waiting (or past) requests, with who sent them.
create function public.admin_list_topups(p_state text default 'created', p_page int default 1)
returns table (
  id uuid, specialist_id uuid, full_name text, phone text, email text,
  amount_centavos int, reference_number text, proof_path text, state text,
  created_at timestamptz, reviewed_at timestamptz, review_note text, total bigint
) language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;
  if p_state not in ('created', 'paid', 'failed') then
    raise exception 'bad_value: Choose Waiting, Confirmed or Rejected.' using errcode = 'P0001';
  end if;
  return query
    select t.id, t.specialist_id, pr.full_name, pr.phone, pr.email, t.amount_centavos, t.reference_number,
           t.proof_path, t.state::text, t.created_at, t.reviewed_at, t.review_note,
           count(*) over ()
      from public.topup_attempts t join public.profiles pr on pr.id = t.specialist_id
     where t.state::text = p_state and t.method = 'manual'
     order by case when p_state = 'created' then t.created_at end asc, t.created_at desc
     limit 25 offset (greatest(p_page, 1) - 1) * 25;
end;
$$;

-- Admin: Confirm. Adds exactly one top_up line. A second tap does nothing wrong.
create function public.admin_confirm_topup(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  t public.topup_attempts;
begin
  if not public.is_admin() then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;
  select * into t from public.topup_attempts where id = p_id for update;
  if not found then
    raise exception 'not_found: We can''t find that top-up.' using errcode = 'P0001';
  end if;
  if t.state <> 'created' then
    raise exception 'already_done: Someone already checked this top-up.' using errcode = 'P0001';
  end if;

  insert into public.wallet_entries (specialist_id, kind, amount_centavos, payment_ref, note, created_by)
  values (t.specialist_id, 'top_up', t.amount_centavos, 'manual:' || t.id::text,
          'Reference ' || coalesce(t.reference_number, ''), auth.uid());
  update public.topup_attempts
     set state = 'paid', reviewed_by = auth.uid(), reviewed_at = now()
   where id = t.id;
  insert into public.audit_log (actor_id, action, target, details)
  values (auth.uid(), 'confirm_topup', t.id::text,
          jsonb_build_object('specialist', t.specialist_id, 'amount_centavos', t.amount_centavos));
end;
$$;

-- Admin: Reject, with a reason the Specialist can read.
create function public.admin_reject_topup(p_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare
  why text := btrim(coalesce(p_reason, ''));
  t public.topup_attempts;
begin
  if not public.is_admin() then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;
  if char_length(why) < 3 or char_length(why) > 300 then
    raise exception 'need_reason: Write a short reason (3 to 300 letters).' using errcode = 'P0001';
  end if;
  select * into t from public.topup_attempts where id = p_id for update;
  if not found then
    raise exception 'not_found: We can''t find that top-up.' using errcode = 'P0001';
  end if;
  if t.state <> 'created' then
    raise exception 'already_done: Someone already checked this top-up.' using errcode = 'P0001';
  end if;
  update public.topup_attempts
     set state = 'failed', reviewed_by = auth.uid(), reviewed_at = now(), review_note = why
   where id = t.id;
  insert into public.audit_log (actor_id, action, target, details)
  values (auth.uid(), 'reject_topup', t.id::text, jsonb_build_object('reason', why));
end;
$$;

-- Admin: find Specialists and see their balance.
create function public.admin_list_wallets(p_search text default '', p_page int default 1)
returns table (
  specialist_id uuid, full_name text, phone text, email text, balance_centavos int, total bigint
) language plpgsql security definer set search_path = public as $$
declare
  q text := replace(replace(replace(btrim(coalesce(p_search, '')), '\', '\\'), '%', '\%'), '_', '\_');
begin
  if not public.is_admin() then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;
  return query
    select s.profile_id, pr.full_name, pr.phone, pr.email,
           coalesce((select sum(w.amount_centavos) from public.wallet_entries w where w.specialist_id = s.profile_id), 0)::int,
           count(*) over ()
      from public.specialists s join public.profiles pr on pr.id = s.profile_id
     where q = '' or pr.full_name ilike '%' || q || '%' or pr.email ilike '%' || q || '%' or pr.phone ilike '%' || q || '%'
     order by pr.full_name
     limit 25 offset (greatest(p_page, 1) - 1) * 25;
end;
$$;

-- Admin: correct a wallet. Needs a note. Adds a "fix" line, never edits old ones.
create function public.admin_fix_wallet(p_specialist uuid, p_amount_centavos int, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare
  why text := btrim(coalesce(p_note, ''));
  bal bigint;
begin
  if not public.is_admin() then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;
  if char_length(why) < 3 or char_length(why) > 300 then
    raise exception 'need_reason: Write a short note (3 to 300 letters).' using errcode = 'P0001';
  end if;
  if p_amount_centavos is null or p_amount_centavos = 0 or abs(p_amount_centavos) > 5000000 then
    raise exception 'bad_amount: Enter an amount that is not zero, up to ₱50,000.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.specialists where profile_id = p_specialist) then
    raise exception 'not_found: We can''t find that Specialist.' using errcode = 'P0001';
  end if;
  select coalesce(sum(amount_centavos), 0) into bal from public.wallet_entries where specialist_id = p_specialist;
  if bal + p_amount_centavos < 0 then
    raise exception 'would_go_negative: The balance can''t go below zero.' using errcode = 'P0001';
  end if;

  insert into public.wallet_entries (specialist_id, kind, amount_centavos, note, created_by)
  values (p_specialist, 'fix', p_amount_centavos, why, auth.uid());
  insert into public.audit_log (actor_id, action, target, details)
  values (auth.uid(), 'fix_wallet', p_specialist::text,
          jsonb_build_object('amount_centavos', p_amount_centavos, 'note', why));
end;
$$;

revoke all on function public.request_topup(int, text, text) from public, anon;
revoke all on function public.cancel_topup(uuid) from public, anon;
revoke all on function public.admin_list_topups(text, int) from public, anon;
revoke all on function public.admin_confirm_topup(uuid) from public, anon;
revoke all on function public.admin_reject_topup(uuid, text) from public, anon;
revoke all on function public.admin_list_wallets(text, int) from public, anon;
revoke all on function public.admin_fix_wallet(uuid, int, text) from public, anon;
revoke all on function public.admin_set_setting(text, jsonb) from public, anon;
grant execute on function public.request_topup(int, text, text) to authenticated;
grant execute on function public.cancel_topup(uuid) to authenticated;
grant execute on function public.admin_list_topups(text, int) to authenticated;
grant execute on function public.admin_confirm_topup(uuid) to authenticated;
grant execute on function public.admin_reject_topup(uuid, text) to authenticated;
grant execute on function public.admin_list_wallets(text, int) to authenticated;
grant execute on function public.admin_fix_wallet(uuid, int, text) to authenticated;
grant execute on function public.admin_set_setting(text, jsonb) to authenticated;
