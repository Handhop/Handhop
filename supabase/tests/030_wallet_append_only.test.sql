-- T044 and T045: wallet history cannot be changed, and the balance never goes below zero.

begin;
select plan(7);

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

reset role;
insert into public.wallet_entries (specialist_id, kind, amount_centavos, payment_ref)
values ('b0000000-0000-4000-8000-000000000002', 'top_up', 10000, 'test:append-1');

select throws_ok($$ update public.wallet_entries set amount_centavos = 99999 where payment_ref = 'test:append-1' $$,
  'P0001', null, 'a wallet line cannot be edited');
select throws_ok($$ delete from public.wallet_entries where payment_ref = 'test:append-1' $$,
  'P0001', null, 'a wallet line cannot be deleted');

-- A fee needs a booking, so the sign and kind rules are checked with a fix and a top_up.
select throws_ok($$ insert into public.wallet_entries (specialist_id, kind, amount_centavos, payment_ref)
  values ('b0000000-0000-4000-8000-000000000002', 'top_up', -500, 'test:append-neg') $$,
  '23514', null, 'a top-up cannot be negative');
select throws_ok($$ insert into public.wallet_entries (specialist_id, kind, amount_centavos, note, created_by)
  values ('b0000000-0000-4000-8000-000000000002', 'fix', -10001, 'too much', 'b0000000-0000-4000-8000-000000000003') $$,
  'P0001', null, 'the balance cannot go below zero');
select lives_ok($$ insert into public.wallet_entries (specialist_id, kind, amount_centavos, note, created_by)
  values ('b0000000-0000-4000-8000-000000000002', 'fix', -10000, 'exactly to zero', 'b0000000-0000-4000-8000-000000000003') $$,
  'the balance can reach exactly zero');
select is((select balance_centavos from public.wallet_balances where specialist_id = 'b0000000-0000-4000-8000-000000000002'),
  0, 'the balance is zero');
select throws_ok($$ insert into public.wallet_entries (specialist_id, kind, amount_centavos, note, created_by)
  values ('b0000000-0000-4000-8000-000000000002', 'fix', -1, 'one more', 'b0000000-0000-4000-8000-000000000003') $$,
  'P0001', null, 'one more centavo out is refused');

select * from finish();
rollback;
