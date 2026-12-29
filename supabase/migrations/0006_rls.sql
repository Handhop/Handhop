-- 0006_rls: row-level security on every table, per the access table in data-model.md.
-- The app writes directly only to: client_addresses, specialist_categories, push_tokens,
-- chat_messages (own messages), and a few profile and Specialist text fields.
-- Everything else changes through database functions.

-- Helpers (security definer so policies don't loop on each other) -------------

create or replace function public.is_booking_party(b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.bookings x
    where x.id = b and (x.client_id = auth.uid() or x.specialist_id = auth.uid())
  );
$$;

create or replace function public.specialist_sees_address(b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.bookings x
    where x.id = b
      and x.specialist_id = auth.uid()
      and x.status in ('accepted', 'on_the_way', 'in_progress', 'completed', 'disputed')
  );
$$;

create or replace function public.chat_open(b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.bookings x
    where x.id = b
      and (x.client_id = auth.uid() or x.specialist_id = auth.uid())
      and x.status in ('accepted', 'on_the_way', 'in_progress', 'completed', 'disputed')
  );
$$;

-- Turn it on everywhere -------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.launch_areas enable row level security;
alter table public.categories enable row level security;
alter table public.settings enable row level security;
alter table public.specialists enable row level security;
alter table public.specialist_categories enable row level security;
alter table public.client_addresses enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_addresses enable row level security;
alter table public.quotes enable row level security;
alter table public.booking_photos enable row level security;
alter table public.wallet_entries enable row level security;
alter table public.topup_attempts enable row level security;
alter table public.chat_messages enable row level security;
alter table public.reports enable row level security;
alter table public.report_photos enable row level security;
alter table public.reviews enable row level security;
alter table public.strikes enable row level security;
alter table public.blocks enable row level security;
alter table public.bans enable row level security;
alter table public.push_tokens enable row level security;
alter table public.audit_log enable row level security;

-- Nobody signed out can read anything.
revoke all on all tables in schema public from anon;

-- profiles ---------------------------------------------------------------
create policy profiles_read_own on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_admin_update on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
-- Name and rating of the other person on a shared booking come from a function later.

-- launch_areas, categories ---------------------------------------------
create policy launch_areas_read on public.launch_areas for select to authenticated using (true);
create policy launch_areas_admin on public.launch_areas for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy categories_read on public.categories for select to authenticated
  using (is_active or public.is_admin());
create policy categories_admin on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- settings: safe subset for everyone signed in, everything for Admins ------
create policy settings_read_public on public.settings for select to authenticated
  using (is_public or public.is_admin());
create policy settings_admin_write on public.settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy settings_admin_insert on public.settings for insert to authenticated
  with check (public.is_admin());

-- specialists: own row or Admin. Clients read the safe view below. --------
create policy specialists_read on public.specialists for select to authenticated
  using (profile_id = auth.uid() or public.is_admin());
create policy specialists_update_own on public.specialists for update to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy specialists_admin_update on public.specialists for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- A Specialist can change only these columns from the app.
revoke update on public.specialists from authenticated;
grant update (bio, availability, service_area_label, location) on public.specialists to authenticated;

-- Safe public view for Clients: approved Specialists, no ID photos, no hashes.
create view public.specialist_public as
  select s.profile_id, p.full_name, s.bio, s.rating_avg, s.rating_count,
         s.availability, s.service_area_label
  from public.specialists s
  join public.profiles p on p.id = s.profile_id
  where s.approval_state = 'approved'
    and p.account_state = 'active'
    and (p.blocked_until is null or p.blocked_until < now());
revoke all on public.specialist_public from anon;
grant select on public.specialist_public to authenticated;

-- specialist_categories ---------------------------------------------------
create policy spec_cats_read on public.specialist_categories for select to authenticated
  using (
    specialist_id = auth.uid() or public.is_admin()
    or exists (select 1 from public.specialists s
               where s.profile_id = specialist_id and s.approval_state = 'approved')
  );
create policy spec_cats_write_own on public.specialist_categories for all to authenticated
  using (specialist_id = auth.uid()) with check (specialist_id = auth.uid());

-- client_addresses ----------------------------------------------------------
create policy addresses_own on public.client_addresses for all to authenticated
  using (client_id = auth.uid()) with check (client_id = auth.uid());
create policy addresses_admin_read on public.client_addresses for select to authenticated
  using (public.is_admin());

-- bookings and what hangs off them: read only ---------------------------------
create policy bookings_read on public.bookings for select to authenticated
  using (client_id = auth.uid() or specialist_id = auth.uid() or public.is_admin());

create policy booking_addresses_read on public.booking_addresses for select to authenticated
  using (
    exists (select 1 from public.bookings b where b.id = booking_id and b.client_id = auth.uid())
    or public.specialist_sees_address(booking_id)
    or public.is_admin()
  );

create policy quotes_read on public.quotes for select to authenticated
  using (public.is_booking_party(booking_id) or public.is_admin());
create policy booking_photos_read on public.booking_photos for select to authenticated
  using (public.is_booking_party(booking_id) or public.is_admin());

-- wallet: the Specialist reads their own; Admin reads all and may add a fix ------
create policy wallet_read on public.wallet_entries for select to authenticated
  using (specialist_id = auth.uid() or public.is_admin());
create policy wallet_admin_fix on public.wallet_entries for insert to authenticated
  with check (public.is_admin() and kind = 'fix' and created_by = auth.uid());
create policy topups_read on public.topup_attempts for select to authenticated
  using (specialist_id = auth.uid() or public.is_admin());

-- chat: only the two people on an accepted booking ----------------------------
create policy chat_read on public.chat_messages for select to authenticated
  using (public.chat_open(booking_id));
create policy chat_send on public.chat_messages for insert to authenticated
  with check (sender_id = auth.uid() and public.chat_open(booking_id));

-- reports and reviews ---------------------------------------------------------
create policy reports_read on public.reports for select to authenticated
  using (reporter_id = auth.uid() or about_id = auth.uid() or public.is_admin());
create policy report_photos_read on public.report_photos for select to authenticated
  using (
    public.is_admin() or exists (
      select 1 from public.reports r
      where r.id = report_id and (r.reporter_id = auth.uid() or r.about_id = auth.uid())
    )
  );
create policy reviews_read on public.reviews for select to authenticated
  using ((not is_removed and exists (select 1 from public.bookings b where b.id = booking_id))
         or public.is_admin());

-- strikes, blocks, bans, tokens, audit -----------------------------------------
create policy strikes_read on public.strikes for select to authenticated
  using (subject_id = auth.uid() or public.is_admin());
create policy blocks_read on public.blocks for select to authenticated
  using (subject_id = auth.uid() or public.is_admin());
create policy bans_admin on public.bans for select to authenticated using (public.is_admin());
create policy push_tokens_own on public.push_tokens for all to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy audit_admin_read on public.audit_log for select to authenticated
  using (public.is_admin());
