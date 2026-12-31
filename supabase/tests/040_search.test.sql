-- T054: search_specialists returns only approved, not blocked Specialists inside the radius, nearest first.
begin;
select plan(12);

delete from public.specialists;

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  select set_config('role', 'authenticated', true);
$$;

-- Five fake Specialists at known distances north of the search pin (7.0731, 125.6128).
-- One degree of latitude is about 111 km, so 0.0045 is 0.5 km.
create function pg_temp.make_specialist(n int, lat double precision, approved boolean, blocked boolean, cat text, rating numeric)
returns void language plpgsql as $$
declare
  uid uuid := ('c0000000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid;
begin
  insert into auth.users (id, instance_id, aud, role, phone, phone_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token)
  values (uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '63917100' || lpad(n::text, 4, '0'), now(),
    '{"provider":"phone","providers":["phone"]}', json_build_object('role', 'specialist', 'full_name', 'Spec ' || n)::jsonb,
    now(), now(), '', '', '', '', '', '', '', '');
  update public.profiles set full_name = 'Spec ' || n where id = uid;
  insert into public.specialists (profile_id, approval_state, approved_at, availability, location, rating_avg, rating_count)
  values (uid, case when approved then 'approved' else 'waiting' end::public.approval_state, now(), 'available',
          extensions.st_setsrid(extensions.st_makepoint(125.6128, lat), 4326)::extensions.geography, rating, 3);
  insert into public.specialist_categories (specialist_id, category_id, starts_at_centavos)
  values (uid, (select id from public.categories where name = cat), 50000 + n * 100);
  if blocked then
    update public.profiles set blocked_until = now() + interval '3 days' where id = uid;
  end if;
end;
$$;

select pg_temp.make_specialist(1, 7.0731 + 0.0045, true, false, 'Plumbing', 4.8);  -- 0.5 km
select pg_temp.make_specialist(2, 7.0731 + 0.0225, true, false, 'Plumbing', 4.0);  -- 2.5 km
select pg_temp.make_specialist(3, 7.0731 + 0.0400, true, false, 'Plumbing', 3.0);  -- 4.4 km
select pg_temp.make_specialist(4, 7.0731 + 0.0720, true, false, 'Plumbing', 5.0);  -- 8.0 km
select pg_temp.make_specialist(5, 7.0731 + 0.0020, false, false, 'Plumbing', 5.0); -- waiting: never shown
select pg_temp.make_specialist(6, 7.0731 + 0.0010, true, true, 'Plumbing', 5.0);   -- blocked: never shown
select pg_temp.make_specialist(7, 7.0731 + 0.0030, true, false, 'Electrical', 5.0); -- other category

select pg_temp.act_as('b0000000-0000-4000-8000-000000000001'); -- the Client
create temp table cat as select id from public.categories where name = 'Plumbing';
grant all on cat to authenticated;

select is((select count(*)::int from public.search_specialists((select id from cat), 7.0731, 125.6128, 1)), 1, '1 km finds one');
select is((select count(*)::int from public.search_specialists((select id from cat), 7.0731, 125.6128, 3)), 2, '3 km finds two');
select is((select count(*)::int from public.search_specialists((select id from cat), 7.0731, 125.6128, 5)), 3, '5 km finds three');
select is((select count(*)::int from public.search_specialists((select id from cat), 7.0731, 125.6128, 10)), 4, '10 km finds four (not waiting, blocked or other category)');
select is((select array_agg(full_name order by distance_km, full_name) from public.search_specialists((select id from cat), 7.0731, 125.6128, 10)),
          array['Spec 1', 'Spec 2', 'Spec 3', 'Spec 4'], 'nearest first');
select is((select count(*)::int from public.search_specialists((select id from cat), 7.0731, 125.6128, 10, 4.5)), 2, 'rating filter 4.5 and up');
select is((select starts_at_centavos from public.search_specialists((select id from cat), 7.0731, 125.6128, 1)), 50100, 'shows the starts-at price');
select throws_ok($$select * from public.search_specialists((select id from cat), 7.0731, 125.6128, 7)$$, 'P0001', null, 'radius must be 1, 3, 5 or 10');
select throws_ok($$select * from public.search_specialists((select id from cat), 200, 125.6128, 5)$$, 'P0001', null, 'a nonsense pin is refused');

-- A Specialist cannot search, and a visitor cannot call it.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select throws_ok($$select * from public.search_specialists((select id from cat), 7.0731, 125.6128, 5)$$, 'P0001', null, 'a Specialist cannot search');
reset role;
set local role anon;
select throws_ok($$select * from public.search_specialists('00000000-0000-0000-0000-000000000000', 7.0, 125.6, 5)$$, '42501', null, 'a visitor cannot search');
reset role;

-- Categories: Clients see the active ones in order.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000001');
select is((select name from public.list_categories() limit 1), 'Aircon cleaning and repair', 'categories come in order');
reset role;

select * from finish();
rollback;
