-- 0012_paymongo_topups: top up online with PayMongo (GCash, Maya or card).
-- The Specialist starts it from the app. PayMongo tells our server when the payment is paid.
-- Only the server (service role) may add the money. The same payment can never add money twice.

-- A Specialist starts an online top-up. Returns the attempt id. The server then asks PayMongo for a payment page.
create function public.start_paymongo_topup(p_amount_centavos int)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  lo int;
  hi int;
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
  if p_amount_centavos is null or p_amount_centavos < greatest(lo, 2000) or p_amount_centavos > hi then
    raise exception 'bad_amount: Enter an amount from ₱% to ₱%.', greatest(lo, 2000) / 100, hi / 100 using errcode = 'P0001';
  end if;

  if (select count(*) from public.topup_attempts where specialist_id = auth.uid() and state = 'created') >= 3 then
    raise exception 'too_many: You already have 3 top-ups waiting. Please finish or cancel one first.' using errcode = 'P0001';
  end if;

  insert into public.topup_attempts (specialist_id, amount_centavos, method)
  values (auth.uid(), p_amount_centavos, 'paymongo')
  returning id into new_id;
  return new_id;
end;
$$;

-- The server adds the money after PayMongo says "paid". Safe to call again with the same payment.
-- Returns true when money was added now, false when it was already added.
create function public.confirm_paymongo_topup(p_attempt_id uuid, p_payment_id text, p_amount_centavos int)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  t public.topup_attempts;
begin
  if coalesce(btrim(p_payment_id), '') = '' then
    raise exception 'bad_payment: The payment id is missing.' using errcode = 'P0001';
  end if;
  select * into t from public.topup_attempts where id = p_attempt_id and method = 'paymongo' for update;
  if not found then
    raise exception 'not_found: We can''t find that top-up.' using errcode = 'P0001';
  end if;
  if t.state = 'paid' then
    return false;
  end if;
  if t.amount_centavos <> p_amount_centavos then
    raise exception 'amount_mismatch: The paid amount does not match the top-up.' using errcode = 'P0001';
  end if;

  insert into public.wallet_entries (specialist_id, kind, amount_centavos, payment_ref, note)
  values (t.specialist_id, 'top_up', t.amount_centavos, 'paymongo:' || p_payment_id, 'PayMongo payment');
  update public.topup_attempts set state = 'paid', reviewed_at = now() where id = t.id;
  insert into public.audit_log (actor_id, action, target, details)
  values (null, 'paymongo_topup', t.id::text,
          jsonb_build_object('specialist', t.specialist_id, 'amount_centavos', t.amount_centavos));
  return true;
end;
$$;

revoke all on function public.start_paymongo_topup(int) from public, anon;
grant execute on function public.start_paymongo_topup(int) to authenticated;
-- Server only: the phone can never call this.
revoke all on function public.confirm_paymongo_topup(uuid, text, int) from public, anon, authenticated;
grant execute on function public.confirm_paymongo_topup(uuid, text, int) to service_role;
