-- ============================================================
-- InternTrack — Row Level Security (Supabase)
-- Prinsip: setiap pengguna hanya nampak & ubah baris miliknya.
-- Kunci service_role (digunakan oleh n8n) MEMINTAS RLS —
-- oleh itu workflow mesti mengesahkan pemilikan secara eksplisit.
-- ============================================================

alter table public.profiles      enable row level security;
alter table public.companies     enable row level security;
alter table public.applications  enable row level security;
alter table public.interviews    enable row level security;
alter table public.reminders     enable row level security;
alter table public.activity_logs enable row level security;

-- ------------------------------------------------------------
-- profiles — kunci = id pengguna
-- ------------------------------------------------------------
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ------------------------------------------------------------
-- companies
-- ------------------------------------------------------------
drop policy if exists "companies_select_own" on public.companies;
create policy "companies_select_own" on public.companies
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "companies_insert_own" on public.companies;
create policy "companies_insert_own" on public.companies
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "companies_update_own" on public.companies;
create policy "companies_update_own" on public.companies
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "companies_delete_own" on public.companies;
create policy "companies_delete_own" on public.companies
  for delete to authenticated using (auth.uid() = user_id);

-- ------------------------------------------------------------
-- applications
-- ------------------------------------------------------------
drop policy if exists "applications_select_own" on public.applications;
create policy "applications_select_own" on public.applications
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "applications_insert_own" on public.applications;
create policy "applications_insert_own" on public.applications
  for insert to authenticated
  with check (
    auth.uid() = user_id
    -- syarikat mesti milik pengguna yang sama
    and exists (
      select 1 from public.companies c
      where c.id = company_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "applications_update_own" on public.applications;
create policy "applications_update_own" on public.applications
  for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.companies c
      where c.id = company_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "applications_delete_own" on public.applications;
create policy "applications_delete_own" on public.applications
  for delete to authenticated using (auth.uid() = user_id);

-- ------------------------------------------------------------
-- interviews — mesti merujuk permohonan milik pengguna
-- ------------------------------------------------------------
drop policy if exists "interviews_select_own" on public.interviews;
create policy "interviews_select_own" on public.interviews
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "interviews_insert_own" on public.interviews;
create policy "interviews_insert_own" on public.interviews
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.applications a
      where a.id = application_id and a.user_id = auth.uid()
    )
  );

drop policy if exists "interviews_update_own" on public.interviews;
create policy "interviews_update_own" on public.interviews
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "interviews_delete_own" on public.interviews;
create policy "interviews_delete_own" on public.interviews
  for delete to authenticated using (auth.uid() = user_id);

-- ------------------------------------------------------------
-- reminders
-- ------------------------------------------------------------
drop policy if exists "reminders_select_own" on public.reminders;
create policy "reminders_select_own" on public.reminders
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "reminders_insert_own" on public.reminders;
create policy "reminders_insert_own" on public.reminders
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and (application_id is null or exists (
      select 1 from public.applications a
      where a.id = application_id and a.user_id = auth.uid()))
    and (interview_id is null or exists (
      select 1 from public.interviews i
      where i.id = interview_id and i.user_id = auth.uid()))
  );

drop policy if exists "reminders_update_own" on public.reminders;
create policy "reminders_update_own" on public.reminders
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "reminders_delete_own" on public.reminders;
create policy "reminders_delete_own" on public.reminders
  for delete to authenticated using (auth.uid() = user_id);

-- ------------------------------------------------------------
-- activity_logs — baca sahaja untuk pengguna; penulisan oleh
-- n8n (service_role) atau fungsi dengan security definer.
-- ------------------------------------------------------------
drop policy if exists "activity_select_own" on public.activity_logs;
create policy "activity_select_own" on public.activity_logs
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "activity_insert_own" on public.activity_logs;
create policy "activity_insert_own" on public.activity_logs
  for insert to authenticated with check (auth.uid() = user_id);

-- Tiada policy UPDATE/DELETE untuk activity_logs: log tidak boleh diubah.
