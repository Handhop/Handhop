-- 0004_wallet: append-only wallet history. The balance can never go below zero.

create table public.wallet_entries (
  id uuid primary key default gen_random_uuid(),
  specialist_id uuid not null references public.specialists (profile_id),
  kind public.wallet_kind not null,
  amount_centavos int not null check (amount_centavos <> 0),
  booking_id uuid references public.bookings (id),
  payment_ref text unique,
  note text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  -- the kind and the sign must agree
  constraint wallet_sign_matches_kind check (
    (kind = 'top_up' and amount_centavos > 0) or
    (kind = 'fee' and amount_centavos < 0) or
    (kind = 'refund' and amount_centavos > 0) or
    (kind = 'fix')
  ),
  constraint wallet_fix_needs_note check (kind <> 'fix' or char_length(coalesce(note, '')) > 0),
  constraint wallet_fee_refund_need_booking check (kind not in ('fee', 'refund') or booking_id is not null),
  constraint wallet_top_up_needs_ref check (kind <> 'top_up' or payment_ref is not null)
);
create index wallet_entries_specialist_idx on public.wallet_entries (specialist_id, created_at);

-- One fee and one refund per booking, so a retry can never charge twice.
create unique index wallet_one_fee_per_booking
  on public.wallet_entries (booking_id) where kind = 'fee';
create unique index wallet_one_refund_per_booking
  on public.wallet_entries (booking_id) where kind = 'refund';

-- No edits and no deletes, ever.
create or replace function public.wallet_no_change()
returns trigger language plpgsql as $$
begin
  raise exception 'The wallet history can''t be changed. Add a fix entry instead.' using errcode = 'P0001';
end;
$$;
create trigger wallet_entries_no_update before update on public.wallet_entries
  for each row execute function public.wallet_no_change();
create trigger wallet_entries_no_delete before delete on public.wallet_entries
  for each row execute function public.wallet_no_change();

-- The balance may never go below zero. The lock makes two jobs accepted at the
-- same moment take turns.
create or replace function public.wallet_keep_non_negative()
returns trigger language plpgsql as $$
declare
  current_balance bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.specialist_id::text, 0));
  select coalesce(sum(amount_centavos), 0) into current_balance
  from public.wallet_entries where specialist_id = new.specialist_id;

  if current_balance + new.amount_centavos < 0 then
    raise exception 'wallet_low: Top up your wallet to see this job.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger wallet_entries_non_negative before insert on public.wallet_entries
  for each row execute function public.wallet_keep_non_negative();

create view public.wallet_balances with (security_invoker = true) as
  select specialist_id, coalesce(sum(amount_centavos), 0)::int as balance_centavos
  from public.wallet_entries
  group by specialist_id;

create table public.topup_attempts (
  id uuid primary key default gen_random_uuid(),
  specialist_id uuid not null references public.specialists (profile_id),
  amount_centavos int not null check (amount_centavos > 0),
  provider_ref text unique,
  state public.topup_state not null default 'created',
  created_at timestamptz not null default now()
);
create index topup_attempts_specialist_idx on public.topup_attempts (specialist_id, created_at desc);
