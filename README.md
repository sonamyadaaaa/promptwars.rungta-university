# Sahayak AI 🙏

> **From confusion to completion.** A voice-first, camera-enabled public-service assistant for elderly and low-literacy Indian citizens. *"Sahayak"* means *helper*.

Built for **PromptWars** by a Rungta University team.

🔗 **Live demo:** _add your deployed URL here_

---

## 📌 Problem

Many citizens are eligible for government welfare schemes, healthcare and banking services but cannot reach them:

- Portals and forms are text-heavy and hard for low-literacy users
- Language barriers (English or formal Hindi; regional dialects are ignored)
- People don't know which schemes they qualify for
- Official letters and document requirements are confusing
- Scam SMS messages impersonating government or banks target the elderly

## 💡 Solution

Sahayak AI is an **accessibility layer** in front of existing services. It does not replace government portals, officials or Common Service Centres (CSCs). It lets a person speak in their own language, scan a document, check eligibility against verified rules, prepare for a form, spot scams, and then hands them off to the official channel or a human helper.

## ✨ Features

| Feature | What it does |
| --- | --- |
| 🎙️ **Voice assistant** (`/ask`) | Speak in your language; answers are read aloud in simple words |
| 📷 **Document scanner** (`/scan`) | Camera or upload, extract text, confirm it, get a plain-language explanation |
| 🏛️ **Scheme eligibility** (`/schemes`) | Short interview, then a rule-based result with per-condition explanations and a document checklist/gap detector |
| 📝 **Form assistant** (`/form-help`) | One question at a time with validation, then a printable "Ready-to-Go" sheet |
| 🚨 **Scam checker** (`/fraud-check`) | Paste an SMS and get warning signs and safe next steps |
| 🧭 **Portal guide** (`/portal-guide`) | Numbered steps and verified official links |
| 🆘 **Help & human handoff** (`/help`) | One-tap helplines (1930, 112, 14555 and more) |
| 🔒 **Privacy centre** (`/consent`, `/permissions`) | Consent, guest mode, delete my data |
| 📴 **Offline support** (`/offline`) | Installable PWA with a cached shell and offline page |
| 🌐 **12 languages** | Hindi (default), English, Chhattisgarhi (beta), Tamil, Kannada, Bengali, Marathi, Telugu, Gujarati, Malayalam, Odia, Punjabi |

## 🛡️ Safety Principles (Hard Rules)

1. **Eligibility is decided only by a deterministic rule engine.** AI only rewords the results.
2. Never says or implies that a user is approved or guaranteed a benefit.
3. Never stores Aadhaar, OTP, PIN, passwords or bank credentials. 12-digit numbers are masked.
4. Secrets live only in server environment variables.
5. All UI strings go through `t(key)`; there are no hard-coded strings.
6. Accessibility first: 20px minimum body text, 72px primary buttons, icon + word + audio on every primary action, status never shown by colour alone.
7. Every screen has loading, empty, error and low-confidence states.
8. All inputs are validated server-side and every API route is rate-limited.
9. Scheme data comes only from `data/schemes.json` entries that have a `source_url` and `last_verified_at`.

## 🛠️ Tech Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 14 (App Router, JavaScript), React 18 |
| Styling | Tailwind CSS, Lucide icons, Eczar and Noto Sans Devanagari fonts |
| Database / Auth | Supabase (PostgreSQL, Auth, Row-Level Security) |
| AI | Provider-agnostic server wrapper (`lib/ai.js`) with Gemini, Anthropic (Claude) and mock adapters |
| Speech | Browser Web Speech API (recognition and synthesis) |
| Testing | Vitest, Testing Library, axe-core (accessibility) |
| PWA | Web manifest and service worker |

## 🏗️ Architecture

A **modular monolith**: one Next.js app with separate logical modules.

```
app/            Screens (ask, scan, schemes, form-help, fraud-check, portal-guide, help, ...) + api/ route handlers
components/     Reusable UI (BigButton, MicButton, CameraCapture, ChatBubble, ...)
lib/
  ai.js         Provider-agnostic AI wrapper (server only)
  api/          Middleware, validation, rate limiting, logging, handlers
  eligibility/  Deterministic rule engine, gap detector, scheme seeding
  forms/        Form templates and validators
  fraud/        Scam detection rules
  i18n/         Translations for 12 languages + t()
  safety.js     Output guardrails
  mask.js       Aadhaar / sensitive-number masking
  speech.js     Speech recognition/synthesis wrapper
config/         Verified helplines and official links
data/           schemes.json (+ JSON schema)
supabase/       SQL migrations (schema, RLS policies, language expansion)
tests/          Unit, API, accessibility, security and RLS tests
```

**API routes:** `/api/chat`, `/api/scan`, `/api/schemes`, `/api/eligibility`, `/api/form-assist`, `/api/fraud-check`, `/api/portal-guide`, `/api/consent`, `/api/me`, `/api/health`

Detailed design lives in the five specification documents in the repo root (UI/UX, PRD, SRS, System Architecture, Development Plan).

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- A [Supabase](https://supabase.com) project (optional for a UI-only demo)
- A Gemini or Anthropic API key (or use the built-in `mock` provider)

### Installation

```bash
git clone https://github.com/sonamyadaaaa/promptwars.rungta-university.git
cd promptwars.rungta-university
npm install
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public Supabase config (protected by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** admin key |
| `ANTHROPIC_API_KEY` or `GEMINI_API_KEY` | **Server-only** AI key |
| `AI_PROVIDER`, `AI_MODEL_MAIN`, `AI_MODEL_FAST` | Choose provider (`gemini`, `anthropic`, `mock`) and models |
| `AI_TIMEOUT_MS`, `AI_DAILY_BUDGET` | AI limits |
| `RATE_LIMIT_*` | Per-route rate limits |
| `ADMIN_ALLOWED_EMAILS` | Comma-separated admin allow-list |

> ⚠️ Never commit `.env.local`.

### Database setup

Run the SQL files in `supabase/migrations/` in order (`0001` → `0003`), then seed scheme data:

```bash
npm run seed:schemes -- --dry-run   # validate only
npm run seed:schemes                # write to Supabase
```

### Run

```bash
npm run dev      # http://localhost:3000
npm run build && npm start   # production
```

### Test & lint

```bash
npm test
npm run lint
```

## 📚 Scheme Data

`data/schemes.json` covers national and state schemes, including old-age and widow pensions, Ayushman Bharat (PM-JAY), PM-KISAN, PMAY-G, PMSBY, PMJJBY, Atal Pension Yojana, PM Ujjwala, MGNREGA, NFSA ration, Mahtari Vandan (Chhattisgarh) and more. Every entry must carry a `source_url` and `last_verified_at`. Please re-verify before real-world use.

## ⚠️ Disclaimer

Sahayak AI is a guidance tool. It does **not** submit applications, certify documents, or confirm approval. The relevant authority always decides eligibility. Always verify with the official portal or your nearest CSC.

## 👥 Team

Built by **Sonam Yadav** and team, Rungta University, for PromptWars.

---
_Made with ❤️ for every citizen who deserves easy access to public services._
