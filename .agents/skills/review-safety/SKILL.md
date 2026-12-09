---
name: review-safety
description: >-
  Scan the repository for violations of the hard rules in
  .agents/rules/sahayak-rules.md (secrets in client code, approval/guarantee
  language, stored Aadhaar or unmasked 12-digit numbers, hard-coded UI strings,
  and related safety/compliance rules) and report findings. Use when the user
  invokes /review-safety or requests a safety/rules compliance audit.
---

# Safety & Hard Rules Review (`/review-safety`)

Scan the repository for violations of the hard rules defined in `.agents/rules/sahayak-rules.md` and report every finding with exact file paths, line numbers, and the violated rule.

## Constraints

- **Read-only audit** unless the user explicitly asks to fix violations afterward.
- Reference `.agents/rules/sahayak-rules.md` as the rule checklist.

## Checks to Run

1. **Secrets in Client Code & Env Hygiene (Rule 4 & AI Rule)**
   - Search client components (`'use client'`, `app/`, `components/`) and `NEXT_PUBLIC_*` variables for API keys, service-role keys, tokens, or direct AI SDK/provider imports outside `lib/ai.js`.
   - Check `.gitignore` and tracked files to ensure `.env.local` and secrets are never committed.

2. **Approval or Guarantee Language (Rules 1 & 2)**
   - Search UI copy, locale files (`hi`, `en`, `cg`), prompts, and API responses for language saying or implying a user is "approved", "guaranteed", "confirmed eligible", or "will receive" a benefit.
   - Verify eligibility decisions come strictly from the deterministic rule engine, with AI only rewording results.

3. **Aadhaar, Credentials & PII Protection (Rule 3)**
   - Search schemas, migrations, API handlers, logs, localStorage/sessionStorage, and components for storage or unmasked handling of Aadhaar numbers, OTPs, PINs, passwords, or bank credentials.
   - Verify 12-digit numbers are masked before storage or display.

4. **Hard-Coded UI Strings (Rule 5)**
   - Scan JSX/UI components for user-facing strings not routed through `t(key)` with `hi`, `en`, and `cg` translation files.

5. **Supporting Hard Rules (Rules 6–10)**
   - Check API routes for missing server-side input validation and rate limiting (Rule 8).
   - Check `data/schemes.json` references to ensure no invented scheme facts and every entry includes `source_url` and `last_verified_at` (Rule 9).
   - Spot-check accessibility requirements (20px min body text, 72px min primary buttons, 56px touch targets, icon + word + audio on primary actions, status never by color alone) and screen states (loading, empty, error, low-confidence) (Rules 6 & 7).

## Report Format

- Group findings by severity / Hard Rule number.
- For each finding include: file path, line number(s), snippet or summary, and which rule it violates.
- If a category has zero violations, explicitly state what was scanned and that no violations were found.
