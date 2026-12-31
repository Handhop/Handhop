-- Sign-up saves the name and email. A bad or banned email is refused. People cannot change their own email.

begin;
select plan(17);

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  select set_config('role', 'authenticated', true);
$$;

-- Good sign-up.
insert into auth.users (id, instance_id, aud, role, phone, phone_confirmed_at, raw_user_meta_data, created_at, updated_at)
values ('b0000000-0000-4000-8000-000000000020', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        '639170000020', now(),
        '{"role":"client","first_name":"  Marisol ","last_name":"Quiambao","contact_email":" Marisol.Quiambao@Example.test "}', now(), now());
select is((select full_name from public.profiles where id = 'b0000000-0000-4000-8000-000000000020'), 'Marisol Quiambao', 'the name is saved, trimmed');
select is((select email from public.profiles where id = 'b0000000-0000-4000-8000-000000000020'), 'marisol.quiambao@example.test', 'the email is saved in lower case');

-- Bad email.
select throws_ok(
  $$ insert into auth.users (id, instance_id, aud, role, phone, raw_user_meta_data, created_at, updated_at)
     values ('b0000000-0000-4000-8000-000000000021', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
             '639170000021', '{"role":"client","contact_email":"not-an-email"}', now(), now()) $$,
  'P0001', null, 'an email without an @ is refused');

-- No email at all still works (older app versions, test accounts).
select lives_ok(
  $$ insert into auth.users (id, instance_id, aud, role, phone, raw_user_meta_data, created_at, updated_at)
     values ('b0000000-0000-4000-8000-000000000022', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
             '639170000022', '{"role":"client"}', now(), now()) $$,
  'sign-up without an email still works');

-- A banned email is refused, even typed with other capitals, on a brand new phone number.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');
select public.admin_ban_user('b0000000-0000-4000-8000-000000000020', 'Test ban');
reset role;
select throws_ok(
  $$ insert into auth.users (id, instance_id, aud, role, phone, raw_user_meta_data, created_at, updated_at)
     values ('b0000000-0000-4000-8000-000000000023', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
             '639170000023', '{"role":"client","contact_email":"MARISOL.QUIAMBAO@example.test"}', now(), now()) $$,
  'P0001', null, 'a banned email cannot be used on a new account');

-- People cannot change their own email, but can change their own name.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000022');
select throws_ok($$ update public.profiles set email = 'x@y.test' where id = 'b0000000-0000-4000-8000-000000000022' $$, 'P0001', null,
  'a person cannot change their own email directly');
select throws_ok($$ update public.profiles set full_name = 'Ana Cruz' where id = 'b0000000-0000-4000-8000-000000000022' $$, 'P0001', null,
  'a person cannot change their own name directly (it goes through the cooldown)');

-- The edit function: first time works, a second time inside the cooldown is refused.
select lives_ok($$ select public.update_my_profile('Ana Cruz', 'ana@example.test') $$, 'the first edit works');
select is((select full_name || ' / ' || email from public.profiles where id = 'b0000000-0000-4000-8000-000000000022'),
  'Ana Cruz / ana@example.test', 'the new name and email are saved');
select throws_ok($$ select public.update_my_profile('Ana B Cruz', 'ana@example.test') $$, 'P0001', null,
  'a second edit inside the cooldown is refused');
select throws_ok($$ select public.update_my_profile('A', 'ana@example.test') $$, 'P0001', null, 'a one-letter name is refused');
select throws_ok($$ select public.update_my_profile('Ana Cruz', 'nope') $$, 'P0001', null, 'a bad email is refused');

-- After the cooldown has passed, it works again. (Move the clock back 31 days.)
reset role;
select set_config('request.jwt.claims', '', true);
update public.profiles set profile_changed_at = now() - interval '31 days' where id = 'b0000000-0000-4000-8000-000000000022';
select pg_temp.act_as('b0000000-0000-4000-8000-000000000022');
select lives_ok($$ select public.update_my_profile('Ana Cruz', 'ana.cruz@example.test') $$, 'after the cooldown, editing works again');

-- The Admin lists.
select pg_temp.act_as('b0000000-0000-4000-8000-000000000003');
select ok((select count(*) from public.admin_list_people('quiambao', 1)) = 1, 'the people list finds a person by name');
select ok((select count(*) from public.admin_list_people('%', 1)) = 0, 'a % in the search is not a wildcard');
select ok((select email from public.admin_list_people('marisol.quiambao@', 1)) = 'marisol.quiambao@example.test', 'the people list shows the email');

select pg_temp.act_as('b0000000-0000-4000-8000-000000000001');
select throws_ok($$ select * from public.admin_list_people('', 1) $$, 'P0001', null, 'a Client cannot read the people list');

select * from finish();
rollback;
