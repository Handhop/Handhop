-- T046: a manual top-up adds money once. Only approved Specialists ask; only Admins confirm.

begin;
select plan(17);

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

select pg_temp.act_as('b0000000-0000-4000-8000-000000000001');
select throws_ok($$ select public.request_topup(20000, 'GC-100001', null) $$, 'P0001', null, 'a Client cannot top up');

select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select throws_ok($$ select public.request_topup(500, 'GC-100001', null) $$, 'P0001', null, 'too small is refused');
select throws_ok($$ select public.request_topup(99999999, 'GC-100001', null) $$, 'P0001', null, 'too large is refused');
select throws_ok($$ select public.request_topup(20000, 'ab', null) $$, 'P0001', null, 'a short reference is refused');
select throws_ok($$ select public.request_topup(20000, 'GC-100001', 'b0000000-0000-4000-8000-000000000001/x.jpg') $$,
  'P0001', null, 'a screenshot in someone else''s folder is refused');
select lives_ok($$ select public.request_topup(20000, 'GC-100001', 'b0000000-0000-4000-8000-000000000002/p.jpg') $$,
  'an approved Specialist can ask');
select throws_ok($$ select public.request_topup(30000, 'gc-100001', null) $$, 'P0001', null,
  'the same reference number cannot be sent twice (any capitals)');
select is((select balance_centavos from public.wallet_balances where specialist_id = 'b0000000-0000-4000-8000-000000000002'),
  null, 'asking does not add money');

-- A Specialist cannot confirm their own request.
select throws_ok($$ select public.admin_confirm_topup((select id from public.topup_attempts where reference_number = 'GC-100001')) $$,
  'P0001', null, 'a Specialist cannot confirm');

select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');
select lives_ok($$ select public.admin_confirm_topup((select id from public.topup_attempts where reference_number = 'GC-100001')) $$,
  'an Admin can confirm');
select is((select balance_centavos from public.wallet_balances where specialist_id = 'b0000000-0000-4000-8000-000000000002'),
  20000, 'the wallet now holds the money');
select throws_ok($$ select public.admin_confirm_topup((select id from public.topup_attempts where reference_number = 'GC-100001')) $$,
  'P0001', null, 'a second confirm is refused');
select is((select count(*)::int from public.wallet_entries where kind = 'top_up' and specialist_id = 'b0000000-0000-4000-8000-000000000002'),
  1, 'only one top-up line exists');
select is((select count(*)::int from public.audit_log where action = 'confirm_topup' and created_at >= now()), 1,
  'the confirm is logged');

-- Reject needs a reason, and the money is not added.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select public.request_topup(15000, 'GC-100002', null);
select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');
select throws_ok($$ select public.admin_reject_topup((select id from public.topup_attempts where reference_number = 'GC-100002'), '  ') $$,
  'P0001', null, 'rejecting needs a reason');
select lives_ok($$ select public.admin_reject_topup((select id from public.topup_attempts where reference_number = 'GC-100002'), 'We could not find this payment') $$,
  'an Admin can reject with a reason');
select is((select balance_centavos from public.wallet_balances where specialist_id = 'b0000000-0000-4000-8000-000000000002'),
  20000, 'a rejected request adds nothing');

select * from finish();
rollback;
