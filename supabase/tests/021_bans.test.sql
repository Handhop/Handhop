-- T036: a ban stores the phone, email and ID number as scrambled codes, and sign-up with any one of them is refused.

begin;
select plan(13);

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  select set_config('role', 'authenticated', true);
$$;

delete from public.specialists;

-- A Specialist with a phone, an email and an ID number.
update public.profiles set email = 'Bad.Actor@Example.test' where id = 'b0000000-0000-4000-8000-000000000002';
select pg_temp.act_as('b0000000-0000-4000-8000-000000000002');
select public.register_specialist('N99-88-776655', 'b0000000-0000-4000-8000-000000000002/id.jpg',
  'b0000000-0000-4000-8000-000000000002/selfie.jpg', 'Poblacion and Agdao');

-- Not allowed: a Client banning someone, or anyone banning an Admin.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000001');
select throws_ok($$ select public.admin_ban_user('b0000000-0000-4000-8000-000000000002', 'x') $$, 'P0001', null,
  'a Client cannot ban');
select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');
select throws_ok($$ select public.admin_ban_user('b0000000-0000-4000-8000-000000000003', 'x') $$, 'P0001', null,
  'an Admin cannot be banned');

-- The ban.
select lives_ok($$ select public.admin_ban_user('b0000000-0000-4000-8000-000000000002', 'Fake ID') $$, 'an Admin can ban');

reset role;
select ok(
  (select phone_hash ~ '^[0-9a-f]{64}$' and email_hash ~ '^[0-9a-f]{64}$' and id_hash ~ '^[0-9a-f]{64}$'
          and phone_hash not like '%9170000002%' and email_hash not like '%actor%'
   from public.bans where reason = 'Fake ID'),
  'phone, email and ID number are all stored as 64-character scrambled codes');
select is((select account_state::text from public.profiles where id = 'b0000000-0000-4000-8000-000000000002'),
  'banned', 'the account is closed');
select is((select count(*)::int from public.audit_log where action = 'ban_user' and created_at >= now()), 1,
  'the ban is logged');

-- Sign-up with the banned phone is refused. (Remove the old account first, so only the ban can stop it.)
delete from auth.users where id = 'b0000000-0000-4000-8000-000000000002';
select throws_ok(
  $$ insert into auth.users (id, instance_id, aud, role, phone, raw_user_meta_data, created_at, updated_at)
     values ('b0000000-0000-4000-8000-000000000010', '00000000-0000-0000-0000-000000000000',
             'authenticated', 'authenticated', '639170000002', '{"role":"specialist"}', now(), now()) $$,
  'P0001', null, 'sign-up with a banned phone is refused');

-- Sign-up with the banned email is refused, even with different capitals and spaces.
select throws_ok(
  $$ insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
     values ('b0000000-0000-4000-8000-000000000011', '00000000-0000-0000-0000-000000000000',
             'authenticated', 'authenticated', ' bad.actor@example.TEST ', '{}', now(), now()) $$,
  'P0001', null, 'sign-up with a banned email is refused');

-- A different Specialist with the banned ID number is refused.
insert into auth.users (id, instance_id, aud, role, phone, phone_confirmed_at, raw_user_meta_data, created_at, updated_at)
values ('b0000000-0000-4000-8000-000000000012', '00000000-0000-0000-0000-000000000000',
        'authenticated', 'authenticated', '639170000012', now(), '{"role":"specialist"}', now(), now());
select pg_temp.act_as('b0000000-0000-4000-8000-000000000012');
select throws_ok(
  $$ select public.register_specialist('n99 88 776655', 'b0000000-0000-4000-8000-000000000012/id.jpg',
       'b0000000-0000-4000-8000-000000000012/selfie.jpg', 'Poblacion and Agdao') $$,
  'P0001', null, 'sign-up with a banned ID number is refused');

-- Everyone else can still sign up.
reset role;
select lives_ok(
  $$ insert into auth.users (id, instance_id, aud, role, phone, phone_confirmed_at, raw_user_meta_data, created_at, updated_at)
     values ('b0000000-0000-4000-8000-000000000013', '00000000-0000-0000-0000-000000000000',
             'authenticated', 'authenticated', '639170000013', now(), '{"role":"client"}', now(), now()) $$,
  'a person who is not banned can still sign up');
select is((select count(*)::int from public.profiles where id = 'b0000000-0000-4000-8000-000000000013'), 1,
  'and gets a profile');

-- The scrambling functions cannot be called from the app.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000001');
select throws_ok($$ select public.keyed_hash('phone', '639170000001') $$, '42501', null,
  'the app cannot call the scrambling function');
select throws_ok($$ select public.hash_secret() $$, '42501', null, 'the app cannot read the secret');

select * from finish();
rollback;
