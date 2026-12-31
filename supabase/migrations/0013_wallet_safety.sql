-- 0013_wallet_safety: harden the money path.
--  1. Admin powers need the 6-digit code step (aal2), enforced in the database, not only on the website.
--  2. Helper functions are not callable by signed-out visitors.
--  3. Payments that need a human (wrong amount, unknown top-up) go to a "needs attention" list.
--  4. Old waiting online top-ups can expire, and the server can ask which ones to double-check.

-- 1. An Admin session without the code step is not an Admin. This protects every admin function and policy at once.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2' and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.account_state = 'active'
  );
$$;

-- 2. Policy helpers: signed-in users only.
revoke all on function public.is_admin() from public, anon;
revoke all on function public.my_role() from public, anon;
revoke all on function public.is_booking_party(uuid) from public, anon;
revoke all on function public.specialist_sees_address(uuid) from public, anon;
revoke all on function public.chat_open(uuid) from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.my_role() to authenticated;
grant execute on function public.is_booking_party(uuid) to authenticated;
grant execute on function public.specialist_sees_address(uuid) to authenticated;
grant execute on function public.chat_open(uuid) to authenticated;

-- 3. Payments that need a person to look at them.
create table public.payment_problems (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid,
  payment_id text,
  kind text not null check (kind in ('amount_mismatch', 'not_found', 'bad_payment')),
  detail text not null default '' check (char_length(detail) <= 300),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id)
);
-- The same problem reported twice (PayMongo retries) is kept once.
create unique index payment_problems_once on public.payment_problems (payment_id, kind) where payment_id is not null;
alter table public.payment_problems enable row level security;
revoke all on public.payment_problems from anon, authenticated;
grant select on public.payment_problems to authenticated;
create policy payment_problems_admin_read on public.payment_problems for select to authenticated
  using (public.is_admin());

-- Server only: the webhook writes down what it could not add.
create function public.record_payment_problem(p_attempt uuid, p_payment text, p_kind text, p_detail text)
returns void language sql security definer set search_path = public as $$
  insert into public.payment_problems (attempt_id, payment_id, kind, detail)
  values (p_attempt, nullif(btrim(p_payment), ''), p_kind, left(coalesce(p_detail, ''), 300))
  on conflict do nothing;
$$;
revoke all on function public.record_payment_problem(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.record_payment_problem(uuid, text, text, text) to service_role;

create function public.admin_resolve_payment_problem(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed: You can''t do that.' using errcode = 'P0001';
  end if;
  update public.payment_problems set resolved_at = now(), resolved_by = auth.uid()
   where id = p_id and resolved_at is null;
  if not found then
    raise exception 'not_found: We can''t find that problem.' using errcode = 'P0001';
  end if;
  insert into public.audit_log (actor_id, action, target, details)
  values (auth.uid(), 'resolve_payment_problem', p_id::text, '{}'::jsonb);
end;
$$;
revoke all on function public.admin_resolve_payment_problem(uuid) from public, anon;
grant execute on function public.admin_resolve_payment_problem(uuid) to authenticated;

-- 4. Online top-ups still waiting after a few minutes: the server asks PayMongo if they were paid.
create function public.waiting_online_topups(p_older_than_minutes int default 3)
returns table (id uuid, provider_ref text, amount_centavos int)
language sql security definer set search_path = public as $$
  select t.id, t.provider_ref, t.amount_centavos
  from public.topup_attempts t
  where t.method = 'paymongo' and t.state = 'created' and t.provider_ref is not null
    and t.created_at < now() - make_interval(mins => greatest(p_older_than_minutes, 1))
    and t.created_at > now() - interval '3 days'
  order by t.created_at
  limit 100;
$$;

-- Online top-ups nobody paid within 2 hours stop counting as waiting (so they do not block new ones).
-- If the person pays late, the money is still added: confirm_paymongo_topup does not care about the old state.
create function public.expire_old_topups()
returns int language plpgsql security definer set search_path = public as $$
declare
  n int;
begin
  update public.topup_attempts
     set state = 'failed', reviewed_at = now(), review_note = 'Not paid in time'
   where method = 'paymongo' and state = 'created' and created_at < now() - interval '2 hours';
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.waiting_online_topups(int) from public, anon, authenticated;
revoke all on function public.expire_old_topups() from public, anon, authenticated;
grant execute on function public.waiting_online_topups(int) to service_role;
grant execute on function public.expire_old_topups() to service_role;

-- 5. By-hand confirm/reject are for by-hand top-ups only. An online top-up is added by PayMongo's message;
--    confirming it here too would add the money twice.
create or replace function public.admin_confirm_topup(p_id uuid)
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
  if t.method <> 'manual' then
    raise exception 'not_allowed: Online top-ups are added by themselves.' using errcode = 'P0001';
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

create or replace function public.admin_reject_topup(p_id uuid, p_reason text)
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
  if t.method <> 'manual' then
    raise exception 'not_allowed: Online top-ups are added by themselves.' using errcode = 'P0001';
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

