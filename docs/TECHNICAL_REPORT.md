# Technical Report: Blueprint Engine for cynbit.in

**Role:** Full Stack Developer Intern, Phase 2 technical assessment
**Deliverables:** GitHub repository · live deployment · this report

---

## 1. Problem statement

### 1.1 What I reviewed

I went through cynbit.in as a prospective client and as a developer: the home page, Services, Case Studies, Contact and the global navigation. I looked at layout, the accessibility tree and how the calls to action behave.

### 1.2 The gap I chose

Every primary CTA on the site leads to `/contact`: "Start discovery", "Start discovery phase", "Consult our experts" and "Get Started Now". That page has a section called **"The Blueprint."** with this copy:

> "Tell us what you're building. Our team will analyze your requirements and prepare a tailored strategic overview before we connect."

The section itself is a five-field form: name, email, company (optional), industry (optional) and a free-text message. Next to it is a "24 H Response Sync" badge.

That causes problems for both sides:

| Who | Problem |
| --- | --- |
| **Visitor** | Gets nothing back at the moment their interest is highest, and has no idea of cost or timeline. Most agency buyers' first question is "roughly how much and how long?", and the site never answers it. |
| **Sales** | Gets unstructured text. Someone has to read each message to work out what is being asked for, how big it is, and whether the budget and timeline are realistic. |
| **Brand** | Cynbit sells *AI automation* and *"structured execution"*, but its own front door is a manual form. |

### 1.3 Other observations (not addressed in this prototype)

- Several CTAs nest a `<button>` inside an `<a>` (for example "Start discovery"). That is invalid interactive nesting, and screen readers announce it twice.
- "Join the Newsletter" in the footer is a button with no form behind it.
- Decorative floating cards in the hero are clipped at the right edge on a 1040px-wide viewport.
- The contact page `<title>` repeats the brand ("… | Cynbit Technologies | Cynbit Technologies").

I chose the Blueprint gap over these because it touches **conversion** directly, and because it turns a promise the site already makes into a working feature.

### 1.4 Alternatives considered

| Option | Why not chosen |
| --- | --- |
| Full redesign or rebuild of the site | A large surface area with no single measurable outcome. Hard to show depth in the time available. |
| Generic AI chatbot over site content | Common and hard to evaluate. Chatbots also tend to invent prices, which is a real liability for an agency. |
| Fix the a11y/markup issues above | Worth doing, but small. Listed as quick wins instead. |
| **Scoping wizard + instant blueprint + lead dashboard** ✅ | Covers frontend, backend, data and AI. Serves both the visitor and the business. Directly tied to the site's main conversion path. |

---

## 2. Solution overview

1. **Wizard (`/blueprint`).** Four steps: *what* (service and industry), *features and platforms*, *starting point, timeline and budget*, *contact*. A live estimate panel updates on every answer (it becomes a pinned bar on mobile). An unfinished draft is saved to `localStorage`.
2. **Blueprint (`/blueprint/[id]`).** The visitor gets a permanent, shareable page containing:
   - an executive summary
   - timeline, budget range (INR, plus USD for global clients), team size and size tier
   - a budget and timeline fit verdict
   - a **phase-one MVP** suggestion when the budget is short
   - a Gantt-style plan across Cynbit's own six lifecycle phases (copied from the home page: Discovery & audit → Deployment & evolution)
   - recommended stack by layer, team composition and risks
   - **three matching Cynbit case studies**
   - email, WhatsApp and call CTAs quoting the blueprint reference

   A print stylesheet turns it into a clean PDF.
3. **Lead dashboard (`/admin`).** Token-protected. Shows leads ranked by a 0–100 fit score with a per-factor breakdown, plus pipeline stats, status tracking (new → contacted → proposal → won/lost) and CSV export. An optional webhook posts each new lead to Slack or Discord.

---

## 3. Technical stack and why

| Concern | Choice | Reasoning |
| --- | --- | --- |
| Framework | **Next.js 16 App Router + React 19 + TypeScript** | Cynbit lists Next.js, Node.js and PostgreSQL as its full-stack track, so this matches the team's own tools. One deployable holds UI, API routes and server actions. |
| Rendering | **Cache Components / Partial Prerendering** | The landing, wizard and sample pages are fully static. The blueprint and admin pages ship a static shell and stream the database-backed part inside `<Suspense>`. |
| Styling | **Tailwind CSS v4**, Plus Jakarta Sans + Manrope (self-hosted via Fontsource) | Visually consistent with cynbit.in (teal palette, peach chips, rounded cards), so it can be merged into the real site. Self-hosting avoids a third-party font request. |
| Validation | **Zod** | One schema validates on the client (instant field errors) and the server (source of truth). |
| Persistence | **PostgreSQL** (`postgres` driver; Neon on Vercel) with an **in-memory fallback** | JSONB stores the scope, blueprint and score, so the shape can change without migrations. The fallback means anyone can clone and run with zero setup. |
| AI | **Optional OpenAI-compatible LLM** for the summary only | See §4.3. |
| Quality | **Vitest** (20 tests), ESLint, `tsc`, **GitHub Actions** CI | |
| Hosting | **Vercel** | Native Next.js support, preview deployments and one-click Postgres. |

---

## 4. Implementation

### 4.1 Architecture

```
Browser                                   Server (Next.js on Vercel)
───────                                   ──────────────────────────
/blueprint  (static, client wizard)
  ├─ engine.estimate(scope)  ← live preview, same code as server
  └─ POST /api/blueprints  ───────────▶  rateLimit(ip)
                                          submissionSchema.safeParse()   (Zod)
                                          engine.estimate(scope)         (recomputed, client numbers ignored)
                                          scoreLead(submission, blueprint)
                                          writeSummary()  → LLM or template (8 s timeout)
                                          saveLead()      → Postgres / memory
                                          after(() => webhook)           (non-blocking)
                          ◀─── 201 {id}
  router.push(/blueprint/{id})
/blueprint/[id]  static shell + <Suspense> ─▶ getPublicBlueprint(id)  (no email/phone/notes)
/admin           static shell + <Suspense> ─▶ isAdmin(cookie) → listLeads()
                                          server actions: login / logout / updateStatus
/api/admin/export ───────────────────────▶ isAdmin → CSV (formula-injection safe)
```

### 4.2 The estimation engine (`src/lib/engine.ts`)

A **pure, deterministic** function `estimate(scope) → Blueprint`, with four parts:

**1. Effort (person-weeks).**

```
effort = ((service base + Σ feature effort) × platform factor × stage factor + stage extra) × overhead (1.15)
```

The platform factor is ×1.35 for both iOS and Android, and ×1.2 when a web companion is added to a mobile app. Stage factors are: MVP extension ×0.85, idea ×1.0 plus discovery, legacy modernisation ×1.2 plus audit and migration.

**2. Team and calendar.** Team size steps with effort (1.5 → 5 people).

```
weeks = effort / team + 1 week ramp
```

The result is shown as a range (×0.85 to ×1.25), because a single number would claim more certainty than a two-minute form can justify.

**3. Cost.** Effort × a blended person-week rate, also shown as a range.

**4. Fit and MVP.**
- The budget band and timeline are compared against the range to produce `fits / tight / over / unknown` and `fits / tight / compressed`.
- When the budget is short, the engine moves features to phase two (lowest priority and most expensive first) until the midpoint fits.
- Priority-1 features (accounts, admin) are never deferred, because an MVP without them can't ship. If the core alone doesn't fit, it recommends a paid discovery instead.

**Supporting rules:**
- **Phases** split the calendar across Cynbit's six lifecycle stages using configurable shares.
- **Stack, team and risks** are rule-driven. Examples:
  - healthcare → DPDP Act consent and encryption
  - payments → keep card data inside a PCI-compliant gateway
  - AI → an evaluation set and human review before launch
  - mobile → app store review time
- **Case studies:** each of Cynbit's 13 published studies is tagged by industry, service and features, then ranked by weighted overlap with the visitor's scope.

All commercial assumptions sit in `pricing.ts` and `catalog.ts` and are clearly labelled as placeholders. Cynbit's delivery team can calibrate them against closed projects without touching logic.

### 4.3 Where AI fits (and where it doesn't)

An LLM should not produce prices. They have to be repeatable, explainable and defensible on a sales call. So the split is:

- **Numbers:** always from the deterministic engine.
- **Prose:** the optional LLM writes a 2–3 sentence summary. It gets the engine's output as JSON and is told to use only those numbers, and to treat the visitor's notes as data, not instructions (a basic prompt-injection guard).
- **Resilience:** an 8-second timeout, and a deterministic template whenever there is no key, an error or an empty response. The feature never depends on a third-party API being up. The admin view shows which source wrote each summary.

### 4.4 Lead scoring (`src/lib/scoring.ts`)

The score runs from 0 to 100. Each factor shows its points, so sales can see why a lead ranks where it does:

| Factor | Max points |
| --- | --- |
| Budget fit | 30 |
| Timeline realism | 15 |
| Core-service match | 15 |
| Project stage | 10 |
| Company, work email, phone and notes provided | 30 |

Tiers: **hot** at 75 or above, **warm** at 55 or above, otherwise **nurture**.

While testing, an anonymous free-mail lead with a fitting budget scored "hot". I moved weight towards contact detail and context, and added a regression test for that case.

### 4.5 Security and privacy

- **Server is the source of truth.** It recomputes the blueprint from validated input and ignores any numbers the browser sends.
- **Input validation.** Zod validates enums, lengths and email on both sides. Unknown option ids are rejected.
- **Abuse protection.** A honeypot field, plus a per-IP rate limit on submissions (5 per 10 minutes) and on admin login attempts.
- **Public pages show only public fields.** The shareable page uses a separate projection without email, phone or notes. IDs are 12 random characters from a 57-symbol alphabet (about 70 bits), so they can't practically be guessed. Pages are `noindex`.
- **Admin authentication.**
  - The cookie stores a SHA-256 digest of the token, not the token itself.
  - It is `httpOnly`, `sameSite=strict` and `secure` in production.
  - Comparison is constant-time.
  - Every server action re-checks authorisation.
- **CSV export.** Cells starting with `= + - @` are escaped to prevent spreadsheet formula injection.
- **SQL.** Only parameterised queries, via tagged templates.

### 4.6 Accessibility and UX

- Option cards use real radio and checkbox inputs inside `<fieldset>`/`<legend>`, so keyboard and screen-reader behaviour comes for free. Focus rings show via `:has(:focus-visible)`.
- Focus moves to each step's heading on navigation. Errors use `role="alert"`, and the live estimate is an `aria-live` region.
- There is a skip link, `prefers-reduced-motion` is respected, and contrast follows the site palette.
- Layout is responsive down to 360px, with a pinned live-estimate bar on mobile.
- A saved draft means a visitor who leaves mid-way doesn't start over.

---

## 5. Results

### 5.1 Verification

| Check | Result |
| --- | --- |
| Unit tests (Vitest) | **20/20 passing**: sizing monotonicity, platform/stage factors, ordered ranges, lifecycle phase continuity, MVP never deferring core features, budget/timeline flags, case-study matching, AI stack/risk rules, validation (unknown ids, honeypot, platforms), scoring tiers and breakdown sums, summary content, rate-limit window, currency formatting |
| `tsc --noEmit`, ESLint | Clean |
| Production build | Passes. `/`, `/blueprint` and `/sample` are static; `/blueprint/[id]` and `/admin` are partially prerendered; the API routes are dynamic. |
| End-to-end (production server + Playwright) | Wizard → submit → redirect to blueprint; admin login → expand lead → status change; no console errors on desktop (1280px) or mobile (390px) |
| API contract | 201 with id on valid input · 422 with per-field errors on invalid input · 429 with `Retry-After` when rate-limited · 401 on unauthenticated CSV export |

### 5.2 Example outputs (default assumptions)

| Scenario | Estimate | Verdict |
| --- | --- | --- |
| Retail web app (accounts, admin, payments, analytics, notifications); MVP exists; ₹5–10L; 3–6 months (`/sample`) | ₹6.2L–₹9.1L, 6–10 weeks | Fits budget and timeline |
| EdTech SaaS (accounts, admin, payments, analytics, i18n); idea stage; ₹5–10L; 1–3 months | ₹10L–₹15L, 7–11 weeks | Budget over, and the core alone exceeds the band, so it recommends paid discovery. Lead: warm (70) |
| Healthcare AI WhatsApp assistant; MVP exists; ₹5–10L | ₹4.5L–₹6.6L | Fits. Lead: hot (94). WizHealth is the top case-study match, and the DPDP consent risk is flagged |

### 5.3 Expected business impact (to be measured, not claimed)

- **Contact-page conversion.** Track visits → wizard start → each step → submit. The live estimate should lower drop-off from price uncertainty. The four-step funnel shows exactly where visitors leave.
- **Speed to first value:** about two minutes, against the 24-hour reply the page currently promises.
- **Sales efficiency.** Leads arrive pre-scoped and ranked, so the first call starts from a shared blueprint instead of a blank page.

---

## 6. Limitations and next steps

1. **Calibrate the model.** Replace placeholder rates and effort with Cynbit's historical data. Then compare estimated against actual cost on won projects and tune per service.
2. **Integrate into cynbit.in.** Swap the "The Blueprint." form on `/contact` for the wizard component. Point every "Start discovery" CTA at it, preselecting the service from the page it was clicked on. Move the dashboard behind Cloudflare Access, which Cynbit already uses on cynbit.com.
3. **Shared rate limiting.** The current limiter is per serverless instance. In production it should be Upstash Redis or Cloudflare rate limiting.
4. **Follow-up automation.** Email the visitor a copy of their blueprint (Resend), and offer instant booking (Cal.com) for hot leads.
5. **Funnel analytics.** Per-step events, an A/B test against the current form, and a weekly lead-quality report.
6. **Admin search and filters,** plus per-user accounts instead of a single shared token.
