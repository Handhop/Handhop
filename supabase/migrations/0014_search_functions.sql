-- 0014_search_functions: a Client finds Specialists near a pin, and saves addresses.
-- Clients never read the specialists table. They only get safe fields, through these functions.

-- Active categories, in the order the Admin set.
create function public.list_categories()
returns table (id uuid, name text, pricing_style text, sort_order int)
language sql stable security invoker set search_path = public as $$
  select c.id, c.name, c.pricing_style::text, c.sort_order
  from public.categories c
  where c.is_active
  order by c.sort_order, c.name;
$$;

-- Approved, not blocked Specialists inside the radius, nearest first. 20 per page.
create function public.search_specialists(
  p_category uuid,
  p_lat double precision,
  p_lng double precision,
  p_radius_km int default 5,
  p_min_rating numeric default 0,
  p_page int default 1
)
returns table (
  specialist_id uuid, full_name text, bio text, starts_at_centavos int,
  rating_avg numeric, rating_count int, availability public.availability,
  area_label text, distance_km numeric
)
language plpgsql stable security definer set search_path = public, extensions as $$
declare
  here extensions.geography;
begin
  if auth.uid() is null or public.my_role() is distinct from 'client' then
    raise exception 'not_allowed: Only Clients can search.' using errcode = 'P0001';
  end if;
  if p_radius_km not in (1, 3, 5, 10) then
    raise exception 'bad_radius: Choose 1, 3, 5 or 10 km.' using errcode = 'P0001';
  end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'bad_pin: Pick a spot on the map.' using errcode = 'P0001';
  end if;
  if p_min_rating is null or p_min_rating < 0 or p_min_rating > 5 then
    raise exception 'bad_rating: Choose a rating from 0 to 5.' using errcode = 'P0001';
  end if;

  here := extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography;

  return query
    select s.profile_id, p.full_name, s.bio, sc.starts_at_centavos,
           s.rating_avg, s.rating_count, s.availability, s.service_area_label,
           round((extensions.st_distance(s.location, here) / 1000.0)::numeric, 1)
      from public.specialists s
      join public.profiles p on p.id = s.profile_id
      join public.specialist_categories sc on sc.specialist_id = s.profile_id and sc.category_id = p_category
      join public.categories c on c.id = sc.category_id and c.is_active
     where s.approval_state = 'approved'
       and p.account_state = 'active'
       and (p.blocked_until is null or p.blocked_until < now())
       and s.location is not null
       and extensions.st_dwithin(s.location, here, p_radius_km * 1000)
       and s.rating_avg >= p_min_rating
     order by extensions.st_distance(s.location, here), p.full_name
     limit 20 offset (greatest(p_page, 1) - 1) * 20;
end;
$$;

-- Save an address. The pin must be inside an open launch area (a trigger checks it).
-- The first address becomes the default. Up to 5 addresses.
create function public.save_address(
  p_label text, p_line_text text, p_lat double precision, p_lng double precision, p_make_default boolean default false
)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare
  lbl text := btrim(coalesce(p_label, ''));
  line text := btrim(coalesce(p_line_text, ''));
  n int;
  new_id uuid;
begin
  if auth.uid() is null or public.my_role() is distinct from 'client' then
    raise exception 'not_allowed: Only Clients can save addresses.' using errcode = 'P0001';
  end if;
  if char_length(lbl) < 1 or char_length(lbl) > 40 then
    raise exception 'bad_label: Give the address a short name, like Home.' using errcode = 'P0001';
  end if;
  if char_length(line) < 3 or char_length(line) > 200 then
    raise exception 'bad_address: Write the street or building (3 to 200 letters).' using errcode = 'P0001';
  end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'bad_pin: Pick a spot on the map.' using errcode = 'P0001';
  end if;
  select count(*) into n from public.client_addresses where client_id = auth.uid();
  if n >= 5 then
    raise exception 'too_many: You can save up to 5 addresses. Remove one first.' using errcode = 'P0001';
  end if;

  if p_make_default or n = 0 then
    update public.client_addresses set is_default = false where client_id = auth.uid() and is_default;
  end if;

  insert into public.client_addresses (client_id, label, line_text, location, is_default)
  values (auth.uid(), lbl, line,
          extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
          (p_make_default or n = 0))
  returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.list_categories() from public, anon;
revoke all on function public.search_specialists(uuid, double precision, double precision, int, numeric, int) from public, anon;
revoke all on function public.save_address(text, text, double precision, double precision, boolean) from public, anon;
grant execute on function public.list_categories() to authenticated;
grant execute on function public.search_specialists(uuid, double precision, double precision, int, numeric, int) to authenticated;
grant execute on function public.save_address(text, text, double precision, double precision, boolean) to authenticated;

-- My addresses, with the pin as plain numbers the app can use.
create function public.list_addresses()
returns table (id uuid, label text, line_text text, area_label text, is_default boolean, lat double precision, lng double precision)
language sql stable security invoker set search_path = public, extensions as $$
  select a.id, a.label, a.line_text, a.area_label, a.is_default,
         extensions.st_y(a.location::extensions.geometry), extensions.st_x(a.location::extensions.geometry)
  from public.client_addresses a
  where a.client_id = auth.uid()
  order by a.is_default desc, a.label;
$$;

create function public.set_default_address(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.my_role() is distinct from 'client' then
    raise exception 'not_allowed: Only Clients can do this.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.client_addresses where id = p_id and client_id = auth.uid()) then
    raise exception 'not_found: We can''t find that address.' using errcode = 'P0001';
  end if;
  update public.client_addresses set is_default = false where client_id = auth.uid() and is_default and id <> p_id;
  update public.client_addresses set is_default = true where id = p_id;
end;
$$;

-- Remove an address. If it was the default, the next one takes over.
create function public.delete_address(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  was_default boolean;
begin
  if auth.uid() is null or public.my_role() is distinct from 'client' then
    raise exception 'not_allowed: Only Clients can do this.' using errcode = 'P0001';
  end if;
  delete from public.client_addresses where id = p_id and client_id = auth.uid()
  returning is_default into was_default;
  if not found then
    raise exception 'not_found: We can''t find that address.' using errcode = 'P0001';
  end if;
  if was_default then
    update public.client_addresses set is_default = true
     where id = (select id from public.client_addresses where client_id = auth.uid() order by label limit 1);
  end if;
end;
$$;

revoke all on function public.list_addresses() from public, anon;
revoke all on function public.set_default_address(uuid) from public, anon;
revoke all on function public.delete_address(uuid) from public, anon;
grant execute on function public.list_addresses() to authenticated;
grant execute on function public.set_default_address(uuid) to authenticated;
grant execute on function public.delete_address(uuid) to authenticated;
