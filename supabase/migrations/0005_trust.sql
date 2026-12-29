-- 0005_trust: chat, reports, reviews, strikes, blocks, bans, push tokens, audit log.

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  sender_id uuid not null references public.profiles (id),
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  -- Phone numbers can't be shared in chat: refuse 9 or more digits, even with spaces or dashes.
  constraint chat_no_phone_number check (body !~ '(\d[\s\-.()]*){9,}')
);
create index chat_messages_booking_idx on public.chat_messages (booking_id, created_at);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  kind public.report_kind not null,
  booking_id uuid not null references public.bookings (id),
  reporter_id uuid not null references public.profiles (id),
  about_id uuid references public.profiles (id),
  message_id uuid references public.chat_messages (id),
  text text not null default '',
  wants_free_fix boolean not null default false,
  reply_text text,
  reply_due_at timestamptz,
  reply_at timestamptz,
  state public.report_state not null default 'open',
  admin_action public.admin_action not null default 'none',
  free_fix_used boolean not null default false,
  created_at timestamptz not null default now(),
  constraint reports_message_kind check (kind <> 'message' or message_id is not null)
);
create index reports_state_idx on public.reports (state, reply_due_at);

create table public.report_photos (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  side public.photo_side not null,
  storage_path text not null
);
create index report_photos_report_idx on public.report_photos (report_id, side);

-- Up to 3 photos per side.
create or replace function public.report_photos_max_three()
returns trigger language plpgsql as $$
begin
  if (select count(*) from public.report_photos
      where report_id = new.report_id and side = new.side) >= 3 then
    raise exception 'too_many_photos: You can add up to 3 photos.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger report_photos_limit before insert on public.report_photos
  for each row execute function public.report_photos_max_three();

create table public.reviews (
  booking_id uuid primary key references public.bookings (id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  text text not null default '' check (char_length(text) <= 1000),
  reply_text text,
  is_removed boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.strikes (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.profiles (id),
  kind public.strike_kind not null,
  booking_id uuid references public.bookings (id),
  created_at timestamptz not null default now()
);
create index strikes_subject_idx on public.strikes (subject_id, created_at);

create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.profiles (id),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  reason text not null default '',
  sequence_no int not null default 1,
  needs_admin_review boolean not null default false,
  constraint blocks_ends_after_start check (ends_at > starts_at)
);
create index blocks_subject_idx on public.blocks (subject_id, ends_at);

-- Bans store keyed hashes only (HMAC-SHA256 with a server secret). Any one match refuses sign-up.
create table public.bans (
  id uuid primary key default gen_random_uuid(),
  phone_hash text,
  email_hash text,
  id_hash text,
  reason text not null default '',
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  constraint bans_at_least_one_hash check (phone_hash is not null or email_hash is not null or id_hash is not null)
);
create index bans_phone_idx on public.bans (phone_hash) where phone_hash is not null;
create index bans_email_idx on public.bans (email_hash) where email_hash is not null;
create index bans_id_idx on public.bans (id_hash) where id_hash is not null;

create table public.push_tokens (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  token text not null,
  platform text not null check (platform in ('ios', 'android')),
  primary key (profile_id, token)
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id),
  action text not null,
  target text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);
