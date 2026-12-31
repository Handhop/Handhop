-- T012: settings are readable (safe subset) by anyone signed in, and writable only by Admins.

begin;
select plan(6);

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  select set_config('role', 'authenticated', true);
$$;

-- A Client can read the safe numbers...
select pg_temp.act_as('b0000000-0000-4000-8000-000000000001');
select is(
  (select value::int from public.settings where key = 'flat_fee_centavos'),
  3000,
  'a Client can read the flat fee'
);

-- ...but not the private ones.
select is(
  (select count(*)::int from public.settings where key = 'client_block_first_hours'),
  0,
  'a Client can''t read private settings'
);

-- A Client can''t change anything. The update touches no rows.
update public.settings set value = '1' where key = 'flat_fee_centavos';
reset role;
select is(
  (select value::int from public.settings where key = 'flat_fee_centavos'),
  3000,
  'a Client''s update to the flat fee changes nothing'
);

-- A Specialist can''t either.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
update public.settings set value = '1' where key = 'flat_fee_centavos';
reset role;
select is(
  (select value::int from public.settings where key = 'flat_fee_centavos'),
  3000,
  'a Specialist''s update to the flat fee changes nothing'
);

-- An Admin can read private settings and change them.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');
select is(
  (select count(*)::int from public.settings where key = 'client_block_first_hours'),
  1,
  'an Admin can read private settings'
);
update public.settings set value = '5000' where key = 'flat_fee_centavos';
reset role;
select is(
  (select value::int from public.settings where key = 'flat_fee_centavos'),
  5000,
  'an Admin can change the flat fee'
);

select * from finish();
rollback;
