-- 0003_bookings: bookings, exact addresses, quotes, photos.
-- The app never writes these directly. Changes go through database functions.

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles (id),
  specialist_id uuid not null references public.specialists (profile_id),
  category_id uuid not null references public.categories (id),
  status public.booking_status not null default 'pending',
  scheduled_at timestamptz not null,
  wait_minutes int not null check (wait_minutes in (5, 10, 60)),
  expires_at timestamptz not null,
  area_label text,
  approx_location extensions.geography(Point, 4326),
  fee_centavos int check (fee_centavos is null or fee_centavos >= 0),
  approved_quote_id uuid,
  arrived_at timestamptz,
  completed_at timestamptz,
  client_confirmed_at timestamptz,
  client_paid_centavos int check (client_paid_centavos is null or client_paid_centavos >= 0),
  price_matches boolean,
  auto_completed boolean not null default false,
  cancel_kind public.cancel_kind,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_cancel_kind_only_when_cancelled
    check (cancel_kind is null or status = 'cancelled')
);
create trigger bookings_touch before update on public.bookings
  for each row execute function public.touch_updated_at();

-- One open request per Client at a time (FR-010).
create unique index bookings_one_pending_per_client
  on public.bookings (client_id) where status = 'pending';
create index bookings_client_idx on public.bookings (client_id, created_at desc);
create index bookings_specialist_idx on public.bookings (specialist_id, status);
create index bookings_expiry_idx on public.bookings (status, expires_at);

create table public.booking_addresses (
  booking_id uuid primary key references public.bookings (id) on delete cascade,
  line_text text not null,
  location extensions.geography(Point, 4326) not null
);

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  labor_centavos int not null check (labor_centavos >= 0),
  travel_centavos int not null default 0 check (travel_centavos >= 0),
  parts_centavos int not null default 0 check (parts_centavos >= 0),
  parts_bought_by public.parts_bought_by not null default 'none',
  total_centavos int generated always as (labor_centavos + travel_centavos + parts_centavos) stored,
  state public.quote_state not null default 'sent',
  created_at timestamptz not null default now()
);
create index quotes_booking_idx on public.quotes (booking_id);
-- Only one approved quote per booking.
create unique index quotes_one_approved on public.quotes (booking_id) where state = 'approved';

alter table public.bookings
  add constraint bookings_approved_quote_fk
  foreign key (approved_quote_id) references public.quotes (id);

create table public.booking_photos (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  kind public.photo_kind not null,
  storage_path text not null,
  uploaded_by uuid not null references public.profiles (id)
);
create index booking_photos_booking_idx on public.booking_photos (booking_id);
