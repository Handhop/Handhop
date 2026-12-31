-- T035: Admin functions. Settings are range-checked, non-Admins are refused, every change is logged.
-- Fake accounts: ...0001 Client, ...0002 Specialist, ...0003 Admin (see supabase/seed.sql)

begin;
select plan(17);

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  select set_config('role', 'authenticated', true);
$$;

-- A Client can't change a setting.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000001');
select throws_ok($$ select public.admin_set_setting('flat_fee_centavos', '4500') $$, 'P0001', null,
  'a Client cannot change a setting');

select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');

-- A good change works and is saved.
select lives_ok($$ select public.admin_set_setting('flat_fee_centavos', '4500') $$, 'an Admin can change the flat fee');
select is((select value from public.settings where key = 'flat_fee_centavos'), '4500'::jsonb, 'the new fee is saved');

-- Bad values are refused.
select throws_ok($$ select public.admin_set_setting('flat_fee_centavos', '50') $$, 'P0001', null, 'a fee below the range is refused');
select throws_ok($$ select public.admin_set_setting('flat_fee_centavos', '999999') $$, 'P0001', null, 'a fee above the range is refused');
select throws_ok($$ select public.admin_set_setting('flat_fee_centavos', '"lots"') $$, 'P0001', null, 'text is refused for a number');
select throws_ok($$ select public.admin_set_setting('flat_fee_centavos', '30.5') $$, 'P0001', null, 'a decimal is refused');
select throws_ok($$ select public.admin_set_setting('made_up_key', '1') $$, 'P0001', null, 'an unknown setting is refused');

-- The yes/no setting only takes yes/no.
select lives_ok($$ select public.admin_set_setting('sms_alerts_on', 'false') $$, 'On or Off settings accept a boolean');
select throws_ok($$ select public.admin_set_setting('sms_alerts_on', '1') $$, 'P0001', null, 'On or Off settings refuse a number');

-- Every change is logged with the old and the new value.
select is(
  (select details ->> 'old' || ' -> ' || (details ->> 'new') from public.audit_log
   where action = 'set_setting' and target = 'flat_fee_centavos' and created_at >= now()),
  '3000 -> 4500', 'the change is logged with old and new values');

-- Categories.
select lives_ok($$ select public.admin_upsert_category(null, 'Gardening', 'quote', true) $$, 'an Admin can add a category');
select throws_ok($$ select public.admin_upsert_category(null, 'gardening', 'quote', true) $$, 'P0001', null,
  'a category name cannot be repeated (any capitals)');

-- Areas.
select lives_ok(
  $$ select public.admin_set_area_open((select id from public.launch_areas where name = 'Poblacion and Agdao'), false) $$,
  'an Admin can close an area');
select is((select is_open from public.launch_areas where name = 'Poblacion and Agdao'), false, 'the area is closed');

-- The waiting list is for Admins only.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select throws_ok($$ select * from public.admin_list_pending_specialists(1) $$, 'P0001', null,
  'a Specialist cannot read the waiting list');

select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');
select lives_ok($$ select * from public.admin_list_pending_specialists(1) $$, 'an Admin can read the waiting list');

select * from finish();
rollback;
