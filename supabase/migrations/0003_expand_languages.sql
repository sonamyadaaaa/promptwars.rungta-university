-- Expand language check constraints to support all 12 Sahayak AI Indian languages
-- Codes: hi, en, cg, ta, kn, bn, mr, te, gu, ml, or, pa

alter table public.users drop constraint if exists users_preferred_language_check;
alter table public.users add constraint users_preferred_language_check
  check (preferred_language in ('hi', 'en', 'cg', 'ta', 'kn', 'bn', 'mr', 'te', 'gu', 'ml', 'or', 'pa'));

alter table public.consents drop constraint if exists consents_language_check;
alter table public.consents add constraint consents_language_check
  check (language in ('hi', 'en', 'cg', 'ta', 'kn', 'bn', 'mr', 'te', 'gu', 'ml', 'or', 'pa'));

alter table public.chat_messages drop constraint if exists chat_messages_language_check;
alter table public.chat_messages add constraint chat_messages_language_check
  check (language in ('hi', 'en', 'cg', 'ta', 'kn', 'bn', 'mr', 'te', 'gu', 'ml', 'or', 'pa'));

alter table public.feedback drop constraint if exists feedback_language_check;
alter table public.feedback add constraint feedback_language_check
  check (language in ('hi', 'en', 'cg', 'ta', 'kn', 'bn', 'mr', 'te', 'gu', 'ml', 'or', 'pa'));

alter table public.analytics_events drop constraint if exists analytics_events_language_check;
alter table public.analytics_events add constraint analytics_events_language_check
  check (language in ('hi', 'en', 'cg', 'ta', 'kn', 'bn', 'mr', 'te', 'gu', 'ml', 'or', 'pa'));
