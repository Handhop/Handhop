-- T047: a wallet fix needs a note, is Admin only, and is logged. The Admin list works.

begin;
select plan(8);

delete from public.specialists;

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  select set_config('role', 'authenticated', true);
$$;

-- An approved Specialist (id ...02) and an Admin (...03).
select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select public.register_specialist('N77-11-223344', 'b0000000-0000-4000-8000-000000000002/id.jpg',
  'b0000000-0000-4000-8000-000000000002/selfie.jpg', 'Poblacion and Agdao');
select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');
select public.approve_specialist('b0000000-0000-4000-8000-000000000002');

select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select throws_ok($$ select public.admin_fix_wallet('b0000000-0000-4000-8000-000000000002', 5000, 'self fix') $$,
  'P0001', null, 'a Specialist cannot fix their own wallet');
select throws_ok($$ select * from public.admin_list_wallets('', 1) $$, 'P0001', null, 'a Specialist cannot list wallets');

select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');
select throws_ok($$ select public.admin_fix_wallet('b0000000-0000-4000-8000-000000000002', 5000, '  ') $$,
  'P0001', null, 'a fix needs a note');
select lives_ok($$ select public.admin_fix_wallet('b0000000-0000-4000-8000-000000000002', 5000, 'Gift for the test') $$,
  'an Admin can add money with a note');
select throws_ok($$ select public.admin_fix_wallet('b0000000-0000-4000-8000-000000000002', -5001, 'too much') $$,
  'P0001', null, 'a fix cannot make the balance negative');
select is((select balance_centavos from public.admin_list_wallets('', 1) where specialist_id = 'b0000000-0000-4000-8000-000000000002'),
  5000, 'the Admin list shows the balance');
select is((select count(*)::int from public.audit_log where action = 'fix_wallet' and created_at >= now()), 1,
  'the fix is logged');
select lives_ok($$ select public.admin_set_setting('topup_pay_to', '"GCash 0917 000 0000, Handhop"'::jsonb) $$,
  'an Admin can set where to pay');

select * from finish();
rollback;
