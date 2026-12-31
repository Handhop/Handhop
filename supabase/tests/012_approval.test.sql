-- T028: only Admins approve or reject, and every answer is written to the audit log.

begin;
select plan(9);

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

-- 1. A Specialist can't approve themselves.
select throws_ok($$ select public.approve_specialist('b0000000-0000-4000-8000-000000000002') $$,
  'P0001', null, 'a Specialist cannot approve themselves');

-- 2. A Client can't approve.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000001');
select throws_ok($$ select public.approve_specialist('b0000000-0000-4000-8000-000000000002') $$,
  'P0001', null, 'a Client cannot approve');

-- 3. Rejecting needs a reason.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');
select throws_ok($$ select public.reject_specialist('b0000000-0000-4000-8000-000000000002', '   ') $$,
  'P0001', null, 'rejecting needs a reason');

-- 4. An Admin can reject with a reason.
select lives_ok($$ select public.reject_specialist('b0000000-0000-4000-8000-000000000002', 'Photo is blurry') $$,
  'an Admin can reject');
select is((select rejected_reason from public.specialists where profile_id = 'b0000000-0000-4000-8000-000000000002'),
  'Photo is blurry', 'the reason is saved');

-- 5. Answering twice is refused.
select throws_ok($$ select public.approve_specialist('b0000000-0000-4000-8000-000000000002') $$,
  'P0001', null, 'a rejected Specialist cannot be approved without sending new photos');

-- 6. After new photos, an Admin approves.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select public.register_specialist('N01-23-456789', 'b0000000-0000-4000-8000-000000000002/id2.jpg',
  'b0000000-0000-4000-8000-000000000002/selfie2.jpg', 'Poblacion and Agdao');
select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');
select public.approve_specialist('b0000000-0000-4000-8000-000000000002');
select is((select approval_state::text from public.specialists where profile_id = 'b0000000-0000-4000-8000-000000000002'),
  'approved', 'an Admin can approve');

-- 7. An approved Specialist can set a status.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select public.set_availability('available');
select is((select availability::text from public.specialists where profile_id = 'b0000000-0000-4000-8000-000000000002'),
  'available', 'an approved Specialist can set Available');

-- 8. Both answers are in the audit log.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');
select is((select count(*)::int from public.audit_log where action in ('approve_specialist', 'reject_specialist') and created_at >= now()),
  2, 'both answers are written to the audit log');

select * from finish();
rollback;
