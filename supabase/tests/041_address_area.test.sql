-- T055: save_address refuses a pin outside open launch areas.
begin;
select plan(12);

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  select set_config('role', 'authenticated', true);
$$;

select pg_temp.act_as('b0000000-0000-4000-8000-000000000001');

select lives_ok($$select public.save_address('Home', 'Lot 1 Sample Street', 7.0731, 125.6128)$$, 'a pin inside Poblacion and Agdao is saved');
select throws_ok($$select public.save_address('Far', 'Somewhere else', 14.5995, 120.9842)$$, 'P0001', null, 'a pin in Manila is refused');
select is((select count(*)::int from public.client_addresses where client_id = 'b0000000-0000-4000-8000-000000000001'), 1, 'only the good one was saved');
select is((select is_default from public.client_addresses where label = 'Home'), true, 'the first address is the default');
select is((select area_label from public.client_addresses where label = 'Home'), 'Poblacion and Agdao', 'the area name is filled in');

select public.save_address('Office', 'Tower 2 Sample Avenue', 7.1000, 125.6200, true);
select is((select label from public.client_addresses where is_default), 'Office', 'a new default replaces the old one');
select throws_ok($$select public.save_address('', 'Lot 1', 7.0731, 125.6128)$$, 'P0001', null, 'a name is needed');

select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select throws_ok($$select public.save_address('Home', 'Lot 1 Sample Street', 7.0731, 125.6128)$$, 'P0001', null, 'a Specialist cannot save a Client address');
reset role;

-- List, change default, delete.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000001');
select is((select count(*)::int from public.list_addresses()), 2, 'both saved addresses are listed');
select is((select round(lat::numeric, 4) from public.list_addresses() where label = 'Home'), 7.0731, 'the pin comes back as numbers');
select public.set_default_address((select id from public.client_addresses where label = 'Home'));
select is((select label from public.client_addresses where is_default), 'Home', 'default can be changed');
select public.delete_address((select id from public.client_addresses where label = 'Home'));
select is((select label from public.client_addresses where is_default), 'Office', 'deleting the default promotes the next one');
reset role;

select * from finish();
rollback;
