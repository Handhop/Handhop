-- T046 (online): a PayMongo payment adds money once. Only the server may add it.

begin;
select plan(10);

delete from public.specialists;
create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  select set_config('role', 'authenticated', true);
$$;

select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select public.register_specialist('N88-11-223399', 'b0000000-0000-4000-8000-000000000002/id.jpg',
  'b0000000-0000-4000-8000-000000000002/selfie.jpg', 'Poblacion and Agdao');
select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');
select public.approve_specialist('b0000000-0000-4000-8000-000000000002');

select pg_temp.act_as('b0000000-0000-4000-8000-000000000001');
select throws_ok($$ select public.start_paymongo_topup(20000) $$, 'P0001', null, 'a Client cannot start a top-up');

select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select throws_ok($$ select public.start_paymongo_topup(500) $$, 'P0001', null, 'too small is refused');
select throws_ok($$ select public.start_paymongo_topup(99999999) $$, 'P0001', null, 'too large is refused');
create temp table attempt as select public.start_paymongo_topup(20000) as id;
grant select on attempt to public;

-- The phone (any signed-in person) cannot add the money.
select throws_ok($$ select public.confirm_paymongo_topup((select id from attempt), 'pay_111', 20000) $$,
  '42501', null, 'a signed-in person cannot confirm');

-- The server can.
reset role;
select is(public.confirm_paymongo_topup((select id from attempt), 'pay_111', 20000), true, 'the server adds the money');
select is((select balance_centavos from public.wallet_balances where specialist_id = 'b0000000-0000-4000-8000-000000000002'),
  20000, 'the wallet holds it');
select is(public.confirm_paymongo_topup((select id from attempt), 'pay_111', 20000), false, 'the same message again adds nothing');
select is((select count(*)::int from public.wallet_entries where payment_ref = 'paymongo:pay_111'), 1, 'one wallet line only');

-- A wrong amount is refused.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
create temp table attempt2 as select public.start_paymongo_topup(30000) as id;
grant select on attempt2 to public;
reset role;
select throws_ok($$ select public.confirm_paymongo_topup((select id from attempt2), 'pay_222', 10000) $$,
  'P0001', null, 'a different amount is refused');
select is((select state::text from public.topup_attempts where id = (select id from attempt2)), 'created',
  'the attempt stays waiting');

select * from finish();
rollback;
