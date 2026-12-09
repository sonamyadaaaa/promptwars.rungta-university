-- Sahayak AI Row-Level Security Policies
-- Sources: Doc 03 (SRS) Section 8 (AUTH-05, NFR-SEC-04, NFR-SEC-09, DR-03),
-- Doc 04 Section 12.2 & 13

-- Helper function: checks admin role from JWT app_metadata or users table
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
    or exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'admin'
    )
  );
$$;

-- Enable RLS on all 14 tables
alter table public.users enable row level security;
alter table public.consents enable row level security;
alter table public.schemes enable row level security;
alter table public.scheme_rules enable row level security;
alter table public.scheme_documents enable row level security;
alter table public.official_links enable row level security;
alter table public.documents enable row level security;
alter table public.journeys enable row level security;
alter table public.chat_messages enable row level security;
alter table public.fraud_events enable row level security;
alter table public.feedback enable row level security;
alter table public.helper_sessions enable row level security;
alter table public.audit_logs enable row level security;
alter table public.analytics_events enable row level security;

-- =====================================================================
-- PERSONAL TABLES: readable and writable ONLY by the owner (auth.uid())
-- =====================================================================

-- users
create policy "owner reads own user profile" on public.users
  for select using (auth.uid() = id);
create policy "owner inserts own user profile" on public.users
  for insert with check (auth.uid() = id and role = 'citizen');
create policy "owner updates own user profile" on public.users
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "owner deletes own user profile" on public.users
  for delete using (auth.uid() = id);

-- consents
create policy "owner reads own consents" on public.consents
  for select using (auth.uid() = user_id);
create policy "owner inserts own consents" on public.consents
  for insert with check (auth.uid() = user_id);
create policy "owner updates own consents" on public.consents
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner deletes own consents" on public.consents
  for delete using (auth.uid() = user_id);

-- documents
create policy "owner reads own documents" on public.documents
  for select using (auth.uid() = user_id);
create policy "owner inserts own documents" on public.documents
  for insert with check (auth.uid() = user_id);
create policy "owner updates own documents" on public.documents
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner deletes own documents" on public.documents
  for delete using (auth.uid() = user_id);

-- journeys
create policy "owner reads own journeys" on public.journeys
  for select using (auth.uid() = user_id);
create policy "owner inserts own journeys" on public.journeys
  for insert with check (auth.uid() = user_id);
create policy "owner updates own journeys" on public.journeys
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner deletes own journeys" on public.journeys
  for delete using (auth.uid() = user_id);

-- chat_messages
create policy "owner reads own chat_messages" on public.chat_messages
  for select using (auth.uid() = user_id);
create policy "owner inserts own chat_messages" on public.chat_messages
  for insert with check (auth.uid() = user_id);
create policy "owner updates own chat_messages" on public.chat_messages
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner deletes own chat_messages" on public.chat_messages
  for delete using (auth.uid() = user_id);

-- =====================================================================
-- PUBLIC-READ, ADMIN-WRITE TABLES: schemes, scheme_rules, scheme_documents, official_links
-- =====================================================================

-- schemes
create policy "public reads schemes" on public.schemes
  for select to anon, authenticated using (true);
create policy "admin inserts schemes" on public.schemes
  for insert to authenticated with check (public.is_admin());
create policy "admin updates schemes" on public.schemes
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes schemes" on public.schemes
  for delete to authenticated using (public.is_admin());

-- scheme_rules
create policy "public reads scheme_rules" on public.scheme_rules
  for select to anon, authenticated using (true);
create policy "admin inserts scheme_rules" on public.scheme_rules
  for insert to authenticated with check (public.is_admin());
create policy "admin updates scheme_rules" on public.scheme_rules
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes scheme_rules" on public.scheme_rules
  for delete to authenticated using (public.is_admin());

-- scheme_documents
create policy "public reads scheme_documents" on public.scheme_documents
  for select to anon, authenticated using (true);
create policy "admin inserts scheme_documents" on public.scheme_documents
  for insert to authenticated with check (public.is_admin());
create policy "admin updates scheme_documents" on public.scheme_documents
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes scheme_documents" on public.scheme_documents
  for delete to authenticated using (public.is_admin());

-- official_links
create policy "public reads official_links" on public.official_links
  for select to anon, authenticated using (true);
create policy "admin inserts official_links" on public.official_links
  for insert to authenticated with check (public.is_admin());
create policy "admin updates official_links" on public.official_links
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes official_links" on public.official_links
  for delete to authenticated using (public.is_admin());

-- =====================================================================
-- HELPER, AUDIT & ANONYMOUS TELEMETRY TABLES
-- =====================================================================

-- helper_sessions: helper owns their own session counts; admin can read all
create policy "helper reads own sessions" on public.helper_sessions
  for select using (auth.uid() = helper_id or public.is_admin());
create policy "helper inserts own sessions" on public.helper_sessions
  for insert with check (auth.uid() = helper_id);
create policy "helper updates own sessions" on public.helper_sessions
  for update using (auth.uid() = helper_id) with check (auth.uid() = helper_id);
create policy "helper deletes own sessions" on public.helper_sessions
  for delete using (auth.uid() = helper_id);

-- audit_logs (NFR-SEC-09: readable by admin; append-only, never edited/deleted by users)
create policy "admin reads audit_logs" on public.audit_logs
  for select to authenticated using (public.is_admin());
create policy "admin inserts audit_logs" on public.audit_logs
  for insert to authenticated with check (public.is_admin());

-- fraud_events, feedback, analytics_events (no personal content; admin read only)
create policy "admin reads fraud_events" on public.fraud_events
  for select to authenticated using (public.is_admin());
create policy "admin reads feedback" on public.feedback
  for select to authenticated using (public.is_admin());
create policy "admin reads analytics_events" on public.analytics_events
  for select to authenticated using (public.is_admin());
