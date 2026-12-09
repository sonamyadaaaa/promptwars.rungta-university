-- Sahayak AI Initial Database Schema
-- Sources: Doc 03 (SRS) Section 6.1 & 6.2 (DR-01..DR-06), Doc 04 Section 12
-- Hard Rules 3 & 9: Never store Aadhaar, OTP, PIN, passwords, or bank credentials.
-- Scheme facts require source_url and last_verified_at.

create extension if not exists pgcrypto;

-- 1. users (only for registered citizens/helpers/admins after consent; phone hashed or masked)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text,
  name text,
  preferred_language text not null default 'hi' check (preferred_language in ('hi', 'en', 'cg')),
  age_band text,
  gender text,
  income_band text,
  occupation text,
  state text,
  category text,
  role text not null default 'citizen' check (role in ('citizen', 'helper', 'admin')),
  created_at timestamptz not null default now()
);

-- Prevent non-admin users from escalating their own role column (AUTH-05)
create or replace function public.prevent_user_role_escalation()
returns trigger
language plpgsql
security definer
as $$
begin
  if new.role is distinct from old.role then
    if coalesce(current_setting('request.jwt.claims', true)::jsonb -> 'app_metadata' ->> 'role', '') <> 'admin'
       and current_user not in ('postgres', 'service_role') then
      raise exception 'cannot change role';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_user_role_escalation on public.users;
create trigger trg_prevent_user_role_escalation
  before update on public.users
  for each row execute function public.prevent_user_role_escalation();

-- 2. consents (FR-004, FR-006: explicit consent with timestamp and purpose)
create table if not exists public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  purpose text not null,
  language text not null check (language in ('hi', 'en', 'cg')),
  granted boolean not null,
  "timestamp" timestamptz not null default now()
);

create index if not exists idx_consents_user_id on public.consents(user_id);

-- 3. schemes (admin-managed; Hard Rule 9: source_url and last_verified_at mandatory)
create table if not exists public.schemes (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  name_en text not null,
  name_hi text not null,
  name_cg text,
  description_en text,
  description_hi text,
  description_cg text,
  benefit_text text not null,
  benefit_amount_estimate numeric,
  category text not null,
  state text not null,
  apply_link text,
  source_name text not null,
  source_url text not null,
  last_verified_at date not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. scheme_rules (Doc 04 §8.1 & §12.2: deterministic rule conditions)
create table if not exists public.scheme_rules (
  id uuid primary key default gen_random_uuid(),
  scheme_id uuid not null references public.schemes(id) on delete cascade,
  field text not null,
  operator text not null check (operator in ('eq', 'in', 'gte', 'lte', 'between')),
  value jsonb not null,
  required boolean not null default true,
  note text
);

create index if not exists idx_scheme_rules_scheme_id on public.scheme_rules(scheme_id);

-- 5. scheme_documents (required documents per scheme)
create table if not exists public.scheme_documents (
  id uuid primary key default gen_random_uuid(),
  scheme_id uuid not null references public.schemes(id) on delete cascade,
  document_name_en text not null,
  document_name_hi text not null,
  mandatory boolean not null default true
);

create index if not exists idx_scheme_documents_scheme_id on public.scheme_documents(scheme_id);

-- 6. official_links (FR-080, FR-081: portal guide & domain allow-list)
create table if not exists public.official_links (
  id uuid primary key default gen_random_uuid(),
  task text not null,
  url text not null,
  domain text not null,
  last_checked_at date not null
);

-- 7. documents (DR-01, DR-02: masked extracted_fields; optional storage_path; 24h default expiry)
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  doc_type text not null,
  extracted_fields jsonb not null default '{}'::jsonb,
  storage_path text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);

create index if not exists idx_documents_user_id on public.documents(user_id);

-- 8. journeys (eligibility, form, tracker state per user)
create table if not exists public.journeys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  type text not null check (type in ('eligibility', 'form', 'tracker')),
  state_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists idx_journeys_user_id on public.journeys(user_id);

-- 9. chat_messages (DR-04: only for registered users with consent)
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  text text not null,
  language text not null check (language in ('hi', 'en', 'cg')),
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_user_id on public.chat_messages(user_id);

-- 10. fraud_events (FR-076: no message text stored by default)
create table if not exists public.fraud_events (
  id uuid primary key default gen_random_uuid(),
  risk_level text not null check (risk_level in ('SAFE', 'CAUTION', 'LIKELY_SCAM')),
  risk_score integer not null check (risk_score >= 0 and risk_score <= 100),
  reason_codes text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- 11. feedback (FR-026: no personal content)
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  reply_id text not null,
  vote text not null check (vote in ('up', 'down')),
  note text,
  language text not null check (language in ('hi', 'en', 'cg')),
  created_at timestamptz not null default now()
);

-- 12. helper_sessions (FR-100..102: counts only, no citizen content after end)
create table if not exists public.helper_sessions (
  id uuid primary key default gen_random_uuid(),
  helper_id uuid not null references public.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  counts jsonb not null default '{}'::jsonb
);

create index if not exists idx_helper_sessions_helper_id on public.helper_sessions(helper_id);

-- 13. audit_logs (NFR-SEC-09: immutable admin and helper action logs)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  entity text not null,
  "time" timestamptz not null default now()
);

-- 14. analytics_events (DR-05: counts only, no personal identifiers)
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  language text not null check (language in ('hi', 'en', 'cg')),
  "time" timestamptz not null default now()
);
