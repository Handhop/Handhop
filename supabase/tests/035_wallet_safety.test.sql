-- 0013: the Admin code step is enforced in the database; payment problems; expiry.
begin;
select plan(12);

delete from public.specialists;

create or replace function pg_temp.act_as(uid uuid, level text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid::text, 'role', 'authenticated', 'aal', level)::text, true);
  select set_config('role', 'authenticated', true);
$$;

-- The Admin is ...03. Without the code step they are not an Admin.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000003', 'aal1');
select is(public.is_admin(), false, 'Admin without the code step is not an Admin');
select throws_ok($$select public.admin_set_setting('topup_pay_to', '"GCash 0917"'::jsonb)$$, 'P0001', null,
  'admin function refuses a password-only session');
select pg_temp.act_as('b0000000-0000-4000-8000-000000000003', 'aal2');
select is(public.is_admin(), true, 'Admin with the code step is an Admin');

-- Signed-out visitors cannot call the helpers.
reset role;
set local role anon;
select throws_ok($$select public.is_admin()$$, '42501', null, 'visitor cannot call is_admin');
reset role;

-- Payment problems: server writes, Admin reads and resolves, others cannot.
set local role service_role;
select public.record_payment_problem(null, 'pay_test_1', 'amount_mismatch', 'paid 500 but asked 300');
select public.record_payment_problem(null, 'pay_test_1', 'amount_mismatch', 'again');
reset role;
select is((select count(*)::int from public.payment_problems), 1, 'the same problem is kept once');

select pg_temp.act_as('b0000000-0000-4000-8000-000000000001');
select is((select count(*)::int from public.payment_problems), 0, 'a Client sees no payment problems');
select throws_ok($$select public.record_payment_problem(null, 'x', 'not_found', '')$$, '42501', null,
  'the phone cannot write a problem');

select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');
select is((select count(*)::int from public.payment_problems where resolved_at is null), 1, 'Admin sees the open problem');
select lives_ok(format($$select public.admin_resolve_payment_problem(%L)$$, (select id from public.payment_problems limit 1)),
  'Admin resolves it');
reset role;

-- Expiry only touches old waiting online top-ups.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
reset role;
select is((select count(*)::int from public.waiting_online_topups(1)), 0, 'nothing waiting to double-check yet');


-- An Admin cannot confirm or reject an online top-up by hand (it would be added twice).
select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select public.register_specialist('N77-11-223344', 'b0000000-0000-4000-8000-000000000002/id.jpg',
  'b0000000-0000-4000-8000-000000000002/selfie.jpg', 'Poblacion and Agdao');
select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');
select public.approve_specialist('b0000000-0000-4000-8000-000000000002');
select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
create temp table online_id as select public.start_paymongo_topup(10000) as id;
grant all on online_id to authenticated;
select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');
select throws_ok(format($$select public.admin_confirm_topup(%L)$$, (select id from online_id)), 'P0001', null,
  'Admin cannot confirm an online top-up by hand');
select throws_ok(format($$select public.admin_reject_topup(%L, 'nope')$$, (select id from online_id)), 'P0001', null,
  'Admin cannot reject an online top-up by hand');
reset role;

select * from finish();
rollback;
