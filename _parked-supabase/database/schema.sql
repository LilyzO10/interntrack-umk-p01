-- ============================================================
-- InternTrack — Skema Pangkalan Data (Supabase / PostgreSQL 15+)
-- Jalankan di Supabase SQL Editor, atau:
--   supabase db push   (selepas `supabase link`)
-- Idempotent: boleh dijalankan semula dengan selamat.
-- ============================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- 0. Fungsi bantuan: kemas kini updated_at secara automatik
-- ------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ------------------------------------------------------------
-- 1. profiles — satu baris per pengguna auth
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id                    uuid primary key references auth.users (id) on delete cascade,
  full_name             text not null check (char_length(full_name) between 2 and 120),
  email                 text not null check (position('@' in email) > 1),
  university            text,
  course                text,
  internship_start_date date,
  internship_end_date   date,
  timezone              text not null default 'Asia/Kuala_Lumpur',
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  constraint profiles_period_valid
    check (internship_end_date is null
           or internship_start_date is null
           or internship_end_date >= internship_start_date)
);

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- 2. companies
-- ------------------------------------------------------------
create table if not exists public.companies (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  company_name    text not null check (char_length(company_name) between 2 and 160),
  website         text,
  address         text,
  hr_contact_name text,
  hr_email        text check (hr_email is null or position('@' in hr_email) > 1),
  hr_phone        text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  -- satu pengguna tidak boleh mendaftar syarikat yang sama dua kali
  constraint companies_user_name_unique unique (user_id, company_name)
);

drop trigger if exists trg_companies_updated on public.companies;
create trigger trg_companies_updated
  before update on public.companies
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- 3. applications
-- ------------------------------------------------------------
create table if not exists public.applications (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users (id) on delete cascade,
  company_id         uuid not null references public.companies (id) on delete cascade,
  position           text not null check (char_length(position) between 2 and 160),
  application_date   date not null default current_date,
  application_method text check (application_method in
                       ('Online Portal','Email','Walk-in','Referral','Career Fair','Other')),
  status             text not null default 'Applied'
                       check (status in ('Applied','Under Review','Interview','Accepted','Rejected')),
  notes              text check (notes is null or char_length(notes) <= 2000),
  follow_up_date     date,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  -- elak permohonan pendua yang sama
  constraint applications_unique_per_company
    unique (user_id, company_id, position, application_date)
);

drop trigger if exists trg_applications_updated on public.applications;
create trigger trg_applications_updated
  before update on public.applications
  for each row execute function public.set_updated_at();

create index if not exists idx_applications_user_status
  on public.applications (user_id, status);
create index if not exists idx_applications_user_date
  on public.applications (user_id, application_date desc);
create index if not exists idx_applications_follow_up
  on public.applications (follow_up_date)
  where follow_up_date is not null;

-- ------------------------------------------------------------
-- 4. interviews
-- ------------------------------------------------------------
create table if not exists public.interviews (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  application_id uuid not null references public.applications (id) on delete cascade,
  interview_date date not null,
  interview_time time not null,
  interview_type text not null default 'Online'
                   check (interview_type in ('Online','On-site','Phone')),
  location       text,
  meeting_link   text,
  notes          text check (notes is null or char_length(notes) <= 2000),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint interviews_online_has_link
    check (interview_type <> 'Online' or meeting_link is not null),
  constraint interviews_onsite_has_location
    check (interview_type <> 'On-site' or location is not null)
);

drop trigger if exists trg_interviews_updated on public.interviews;
create trigger trg_interviews_updated
  before update on public.interviews
  for each row execute function public.set_updated_at();

create index if not exists idx_interviews_user_when
  on public.interviews (user_id, interview_date, interview_time);
create index if not exists idx_interviews_schedule_scan
  on public.interviews (interview_date, interview_time);

-- ------------------------------------------------------------
-- 5. reminders
-- ------------------------------------------------------------
create table if not exists public.reminders (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users (id) on delete cascade,
  application_id     uuid references public.applications (id) on delete cascade,
  interview_id       uuid references public.interviews (id) on delete cascade,
  reminder_type      text not null
                       check (reminder_type in ('interview_24h','interview_1h','follow_up','custom')),
  reminder_datetime  timestamptz not null,
  reminder_status    text not null default 'pending'
                       check (reminder_status in ('pending','sent','cancelled','failed')),
  channel            text not null default 'email' check (channel in ('email','in_app')),
  sent_at            timestamptz,
  created_at         timestamptz not null default now(),
  -- satu jenis peringatan bagi setiap temu duga / permohonan
  constraint reminders_unique_interview unique (interview_id, reminder_type),
  constraint reminders_unique_follow_up unique (application_id, reminder_type),
  -- mesti terikat kepada sekurang-kurangnya satu subjek
  constraint reminders_has_subject
    check (interview_id is not null or application_id is not null)
);

create index if not exists idx_reminders_due
  on public.reminders (reminder_datetime)
  where reminder_status = 'pending';
create index if not exists idx_reminders_user
  on public.reminders (user_id, reminder_status);

-- ------------------------------------------------------------
-- 6. activity_logs
-- ------------------------------------------------------------
create table if not exists public.activity_logs (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references auth.users (id) on delete cascade,
  activity_type          text not null check (activity_type in
                           ('application_created','application_updated','application_status_changed',
                            'application_deleted','interview_created','interview_updated',
                            'reminder_sent','ai_generated','profile_updated')),
  description            text not null check (char_length(description) between 1 and 500),
  related_application_id uuid references public.applications (id) on delete set null,
  created_at             timestamptz not null default now()
);

create index if not exists idx_activity_user_time
  on public.activity_logs (user_id, created_at desc);

-- ------------------------------------------------------------
-- 7. Profil automatik apabila pengguna mendaftar
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_on_auth_user_created on auth.users;
create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- 8. Pandangan papan pemuka (mengikut pengguna yang memanggil)
--    security_invoker = true supaya RLS pengguna tetap terpakai.
-- ------------------------------------------------------------
create or replace view public.v_dashboard_stats
with (security_invoker = true) as
select
  a.user_id,
  count(*)                                                        as total_applications,
  count(*) filter (where a.status = 'Applied')                     as applied,
  count(*) filter (where a.status = 'Under Review')                as under_review,
  count(*) filter (where a.status = 'Interview')                   as interview,
  count(*) filter (where a.status = 'Accepted')                    as accepted,
  count(*) filter (where a.status = 'Rejected')                    as rejected,
  count(*) filter (where a.follow_up_date = current_date)          as follow_up_today,
  count(*) filter (where a.follow_up_date > current_date)          as follow_up_upcoming
from public.applications a
group by a.user_id;
