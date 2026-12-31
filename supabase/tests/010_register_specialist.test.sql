-- T026: register_specialist makes a 'waiting' Specialist, scrambles the ID number,
-- and refuses repeats, banned IDs and wrong callers.
-- Fake accounts: ...0001 Client, ...0002 Specialist, ...0003 Admin (see supabase/seed.sql)

begin;
select plan(12);

-- Start clean, even if someone signed up by hand on this laptop earlier (rolled back at the end).
delete from public.specialists;

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  select set_config('role', 'authenticated', true);
$$;

-- A second Specialist, to test "one account per ID".
insert into auth.users (id, instance_id, aud, role, phone, phone_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('b0000000-0000-4000-8000-000000000006', '00000000-0000-0000-0000-000000000000',
        'authenticated', 'authenticated', '639170000006', now(),
        '{"provider":"phone"}', '{"role":"specialist","full_name":"Second Specialist"}', now(), now());

-- 1. A Client can't register as a Specialist.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000001');
select throws_ok(
  $$ select public.register_specialist('N01-23-456789', 'b0000000-0000-4000-8000-000000000001/id.jpg',
       'b0000000-0000-4000-8000-000000000001/selfie.jpg', 'Poblacion and Agdao') $$,
  'P0001', null, 'a Client cannot register as a Specialist');

-- 2. A Specialist can't point at someone else's photo folder.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select throws_ok(
  $$ select public.register_specialist('N01-23-456789', 'b0000000-0000-4000-8000-000000000001/id.jpg',
       'b0000000-0000-4000-8000-000000000002/selfie.jpg', 'Poblacion and Agdao') $$,
  'P0001', null, 'photos must be in the Specialist''s own folder');

-- 3. A closed or unknown area is refused.
select throws_ok(
  $$ select public.register_specialist('N01-23-456789', 'b0000000-0000-4000-8000-000000000002/id.jpg',
       'b0000000-0000-4000-8000-000000000002/selfie.jpg', 'Somewhere Else') $$,
  'P0001', null, 'an unknown area is refused');

-- 4. A too-short ID number is refused.
select throws_ok(
  $$ select public.register_specialist('123', 'b0000000-0000-4000-8000-000000000002/id.jpg',
       'b0000000-0000-4000-8000-000000000002/selfie.jpg', 'Poblacion and Agdao') $$,
  'P0001', null, 'a too-short ID number is refused');

-- 5. A good sign-up works.
select lives_ok(
  $$ select public.register_specialist('N01-23-456789', 'b0000000-0000-4000-8000-000000000002/id.jpg',
       'b0000000-0000-4000-8000-000000000002/selfie.jpg', 'Poblacion and Agdao') $$,
  'a good sign-up works');

-- 6. The new Specialist is waiting, in the chosen area.
select is(
  (select approval_state::text || ' / ' || service_area_label from public.specialists
   where profile_id = 'b0000000-0000-4000-8000-000000000002'),
  'waiting / Poblacion and Agdao', 'new Specialist is waiting, in the chosen area');

-- 7. The ID number is stored scrambled, never plain.
select ok(
  (select id_number_hash from public.specialists where profile_id = 'b0000000-0000-4000-8000-000000000002')
    ~ '^[0-9a-f]{64}$'
  and (select id_number_hash from public.specialists where profile_id = 'b0000000-0000-4000-8000-000000000002')
    not like '%456789%',
  'the ID number is stored as a 64-character scrambled code');

-- 8. Signing up twice is refused while waiting.
select throws_ok(
  $$ select public.register_specialist('N01-23-456789', 'b0000000-0000-4000-8000-000000000002/id.jpg',
       'b0000000-0000-4000-8000-000000000002/selfie.jpg', 'Poblacion and Agdao') $$,
  'P0001', null, 'a waiting Specialist cannot sign up again');

-- 9. The same ID on another account is refused (spacing and dashes don't matter).
select pg_temp.act_as('b0000000-0000-4000-8000-000000000006');
select throws_ok(
  $$ select public.register_specialist('n01 23 456789', 'b0000000-0000-4000-8000-000000000006/id.jpg',
       'b0000000-0000-4000-8000-000000000006/selfie.jpg', 'Poblacion and Agdao') $$,
  'P0001', null, 'the same ID on a second account is refused');

-- 10. A banned ID is refused. (Set up the ban as the database owner.)
reset role;
insert into public.bans (id_hash, reason) values (public.keyed_id_hash('BAN-0000-1111'), 'test');
select pg_temp.act_as('b0000000-0000-4000-8000-000000000006');
select throws_ok(
  $$ select public.register_specialist('BAN-0000-1111', 'b0000000-0000-4000-8000-000000000006/id.jpg',
       'b0000000-0000-4000-8000-000000000006/selfie.jpg', 'Poblacion and Agdao') $$,
  'P0001', null, 'a banned ID is refused');

-- 11. A rejected Specialist can try again with new photos.
reset role;
update public.specialists set approval_state = 'rejected', rejected_reason = 'Photo is blurry'
 where profile_id = 'b0000000-0000-4000-8000-000000000002';
select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select lives_ok(
  $$ select public.register_specialist('N01-23-456789', 'b0000000-0000-4000-8000-000000000002/id2.jpg',
       'b0000000-0000-4000-8000-000000000002/selfie2.jpg', 'Poblacion and Agdao') $$,
  'a rejected Specialist can send new photos');

-- 12. After trying again they are waiting and the old reason is gone.
select is(
  (select approval_state::text || ' / ' || coalesce(rejected_reason, 'none') from public.specialists
   where profile_id = 'b0000000-0000-4000-8000-000000000002'),
  'waiting / none', 'trying again puts them back to waiting and clears the reason');

select * from finish();
rollback;
