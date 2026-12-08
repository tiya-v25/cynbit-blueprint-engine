# Cynbit Blueprint Engine

An instant, shareable **project blueprint** for [cynbit.in](https://www.cynbit.in), built for the Full Stack Developer Intern technical assessment.

**Live demo:**  https://cynbit-blueprint-engine.vercel.app · **Sample output:** `<your URL>/sample` · **Technical report:** [`docs/TECHNICAL_REPORT.md`](docs/TECHNICAL_REPORT.md)

![Blueprint page](docs/screenshots/blueprint.png)

## The problem

The "The Blueprint" section on Cynbit's contact page promises that the team will *"analyze your requirements and prepare a tailored strategic overview before we connect."* In practice it is a five-field form (name, email, company, industry, message):

- **Visitors** get nothing back until someone replies (the page says within 24 hours), and they get no sense of cost or timeline.
- **Sales** receives free text that has to be read, sized and qualified by hand.

## The improvement

Blueprint Engine makes that promise real:

1. **A 4-step scoping wizard** covering service, features, platforms, starting point, timeline, budget and contact details. A **live estimate** updates as the visitor answers.
2. **An instant blueprint page** with:
   - timeline and indicative budget range
   - team and recommended stack
   - a Gantt-style plan across Cynbit's own **6-phase lifecycle**
   - a budget/timeline fit check, with a **phased MVP** if the budget is short
   - risks to plan for, and **matching Cynbit case studies**

   Visitors can share it by link or save it as a PDF.
3. **A lead dashboard** (`/admin`) for the team. Leads are ranked by an **explainable 0–100 fit score**, with status tracking, pipeline stats and CSV export. An optional Slack/Discord webhook fires for each new lead.

| Wizard | Lead dashboard |
| --- | --- |
| ![Wizard](docs/screenshots/wizard.png) | ![Admin](docs/screenshots/admin.png) |

## Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16 (App Router, Cache Components), React 19, TypeScript | Matches Cynbit's published stack (Next.js, Node.js and PostgreSQL). One deployable holds both UI and API. |
| Styling | Tailwind CSS v4, Plus Jakarta Sans + Manrope | Visual match to cynbit.in, so it can drop into the live site |
| Validation | Zod | One schema shared by client and server |
| Data | PostgreSQL via `postgres` (Neon/Vercel Postgres/Supabase); in-memory fallback | Zero-config local runs; persistent in production |
| AI (optional) | Any OpenAI-compatible chat API | Writes the summary text only. Every number comes from the deterministic engine. |
| Tests / CI | Vitest, GitHub Actions (lint, typecheck, test, build) | |

## Run locally

```bash
npm install
cp .env.example .env.local   # optional; set ADMIN_TOKEN to use /admin
npm run dev                  # http://localhost:3000
npm test                     # 20 unit tests for engine, scoring, validation, rate limiting
```

With no environment variables the app still works fully. Leads are kept in memory and summaries use the template.

## Deploy (Vercel + Neon, about 5 minutes)

1. Push this repo to GitHub and **Import** it at [vercel.com/new](https://vercel.com/new). No build settings are needed.
2. In the Vercel project, open **Storage → Create → Neon (Postgres)** and connect it. This sets `DATABASE_URL`. The table is created automatically on first use.
3. Add **`ADMIN_TOKEN`** (any long random string) and **`NEXT_PUBLIC_SITE_URL`** (your Vercel URL) under Settings → Environment Variables.
4. Optional: add `LLM_API_KEY` (plus `LLM_BASE_URL`/`LLM_MODEL` for non-OpenAI providers) and `LEAD_WEBHOOK_URL`.
5. Redeploy. Open `/blueprint`, create one, then sign in at `/admin` with your token.

## Project structure

```
src/
  lib/
    catalog.ts       options shown in the wizard (single source of truth)
    pricing.ts       commercial assumptions + Cynbit lifecycle phase shares
    engine.ts        scope → blueprint (pure, shared by client and server)
    scoring.ts       explainable lead score
    summary.ts       optional LLM summary with deterministic fallback
    caseStudies.ts   Cynbit's 13 published case studies, tagged for matching
    schema.ts        Zod schemas
    store.ts         Postgres / in-memory storage, public projection
    auth.ts          admin token cookie
    rateLimit.ts     per-IP limiter
  app/
    page.tsx               landing (before/after)
    blueprint/page.tsx     wizard
    blueprint/[id]/        shareable blueprint (PPR: static shell + streamed data)
    sample/                sample blueprint (no database needed)
    admin/                 lead dashboard + server actions
    api/blueprints/        POST: validate → estimate → score → store → notify
    api/admin/export/      CSV export
tests/engine.test.ts
db/schema.sql
```

## Notes

- Rates and effort numbers in `src/lib/pricing.ts` and `src/lib/catalog.ts` are **placeholders**, not Cynbit's rate card. They are isolated so the delivery team can tune them.
- The public blueprint page never shows the visitor's email, phone or notes. IDs are 12-character random strings.
