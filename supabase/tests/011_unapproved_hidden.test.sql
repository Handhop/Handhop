-- T027: a waiting Specialist is hidden from Clients and cannot set a status.

begin;
select plan(5);

-- Start clean, even if someone signed up by hand on this laptop earlier (rolled back at the end).
delete from public.specialists;

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  select set_config('role', 'authenticated', true);
$$;

select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select public.register_specialist('N01-23-456789', 'b0000000-0000-4000-8000-000000000002/id.jpg',
  'b0000000-0000-4000-8000-000000000002/selfie.jpg', 'Poblacion and Agdao');

-- 1. Clients can't see a waiting Specialist.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000001');
select is((select count(*)::int from public.specialist_public), 0,
  'a waiting Specialist is not in the Client list');

-- 2. Clients can't read ID photos or scrambled IDs from the table.
select is((select count(*)::int from public.specialists), 0,
  'a Client cannot read the Specialists table');

-- 3. A waiting Specialist can't set a status.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select throws_ok($$ select public.set_availability('available') $$, 'P0001', null,
  'a waiting Specialist cannot set Available');

-- 4. And can't bypass it by editing the column directly.
select throws_ok($$ update public.specialists set availability = 'available'
  where profile_id = 'b0000000-0000-4000-8000-000000000002' $$, '42501', null,
  'a Specialist cannot change the status column directly');

-- 5. Once approved, they show in the Client list.
reset role;
update public.specialists set approval_state = 'approved'
 where profile_id = 'b0000000-0000-4000-8000-000000000002';
select pg_temp.act_as('b0000000-0000-4000-8000-000000000001');
select is((select count(*)::int from public.specialist_public), 1,
  'an approved Specialist shows in the Client list');

select * from finish();
rollback;
