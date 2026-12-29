-- 0002_people: specialists, what they offer, and saved client addresses.

create table public.specialists (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  -- Keyed hash (HMAC-SHA256, secret kept on the server) of the ID number. One account per ID.
  id_number_hash text unique,
  id_photo_path text,
  selfie_path text,
  approval_state public.approval_state not null default 'waiting',
  rejected_reason text,
  approved_by uuid references public.profiles (id),
  approved_at timestamptz,
  availability public.availability not null default 'offline',
  service_area_label text,
  location extensions.geography(Point, 4326),
  bio text not null default '' check (char_length(bio) <= 500),
  rating_avg numeric(3, 2) not null default 0,
  rating_count int not null default 0,
  block_count_6m int not null default 0
);
create index specialists_location_gix on public.specialists using gist (location);
create index specialists_state_idx on public.specialists (approval_state, availability);

create table public.specialist_categories (
  specialist_id uuid not null references public.specialists (profile_id) on delete cascade,
  category_id uuid not null references public.categories (id),
  starts_at_centavos int not null check (starts_at_centavos > 0),
  primary key (specialist_id, category_id)
);

create table public.client_addresses (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles (id) on delete cascade,
  label text not null default 'Home',
  line_text text not null,
  area_label text,
  location extensions.geography(Point, 4326) not null,
  is_default boolean not null default false
);
create index client_addresses_client_idx on public.client_addresses (client_id);
create index client_addresses_location_gix on public.client_addresses using gist (location);

-- A pin must sit inside an open launch area. Outside is refused in plain words.
create or replace function public.check_address_in_area()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare
  area record;
begin
  select a.name into area from public.launch_areas a
  where a.is_open and st_covers(a.boundary, new.location)
  limit 1;

  if not found then
    raise exception 'outside_area: Handhop isn''t in this area yet.' using errcode = 'P0001';
  end if;

  new.area_label := area.name;
  return new;
end;
$$;

create trigger client_addresses_in_area
  before insert or update of location on public.client_addresses
  for each row execute function public.check_address_in_area();

-- Only one default address per Client.
create unique index client_addresses_one_default
  on public.client_addresses (client_id) where is_default;
