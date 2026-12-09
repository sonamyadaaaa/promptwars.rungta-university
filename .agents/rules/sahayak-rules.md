---
trigger: always_on
---
PROJECT: Sahayak AI, a voice-first public-service assistant for elderly and low-literacy
Indian citizens. Source of truth: /docs/01 to 05. Always read the relevant doc section
before coding and cite requirement IDs (FR-xxx, R-xxx) in code comments and commit messages.

STACK: Next.js 14 App Router (JavaScript), Tailwind CSS, Supabase (Postgres, Auth, RLS).
AI calls only on the server through lib/ai.js (provider-agnostic wrapper). No heavy UI libraries.

HARD RULES:
1. Eligibility is decided ONLY by the deterministic rule engine. AI only rewords results.
2. Never say or imply a user is approved or guaranteed a benefit.
3. Never store Aadhaar, OTP, PIN, passwords or bank credentials. Mask 12-digit numbers.
4. Secrets only in server env vars. Never in client code. Never commit .env.local.
5. All UI strings go through t(key) with hi, en, cg files. No hard-coded strings.
6. Accessibility: body text 20px min, primary buttons 72px min height, 56px touch targets,
   icon + word + audio on every primary action, status never by colour alone.
7. Every screen needs loading, empty, error and low-confidence states.
8. Validate all inputs on the server. Rate-limit every API route.
9. Do not invent scheme data. Scheme facts come only from data/schemes.json entries that
   have source_url and last_verified_at.
10. Write tests with every feature. Stop and ask if a requirement is unclear.
