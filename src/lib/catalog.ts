/**
 * Option catalog for the Blueprint wizard.
 *
 * Everything the visitor can pick lives here so the wizard UI, the server-side
 * validator and the estimation engine all read from a single source of truth.
 * Effort numbers are in person-weeks (pw) and are indicative only; they are
 * meant to be tuned by Cynbit's delivery team (see pricing.ts).
 */

export const SERVICES = [
  {
    id: "ai-automation",
    label: "AI agents & automation",
    blurb: "LLM agents, chatbots, WhatsApp/CRM workflows that run on their own.",
    basePw: 6,
  },
  {
    id: "web-app",
    label: "Web application",
    blurb: "Customer portals, dashboards, internal tools and marketing sites.",
    basePw: 8,
  },
  {
    id: "mobile-app",
    label: "Mobile app",
    blurb: "iOS and Android apps, built cross-platform or native.",
    basePw: 10,
  },
  {
    id: "saas",
    label: "SaaS product",
    blurb: "Multi-tenant product with subscriptions, onboarding and admin.",
    basePw: 14,
  },
  {
    id: "cloud",
    label: "Cloud & DevOps",
    blurb: "Migration to AWS/Azure, CI/CD, cost and reliability work.",
    basePw: 5,
  },
  {
    id: "growth",
    label: "SEO & digital growth",
    blurb: "Technical SEO, performance and data-driven campaigns.",
    basePw: 3,
  },
] as const;

export const FEATURES = [
  { id: "auth", label: "User accounts & roles", pw: 1.5, priority: 1 },
  { id: "admin", label: "Admin dashboard", pw: 2, priority: 1 },
  { id: "payments", label: "Payments & subscriptions", pw: 2, priority: 2 },
  { id: "ai-assistant", label: "AI assistant / chat over your data", pw: 3, priority: 2 },
  { id: "automation", label: "Workflow automation (WhatsApp, CRM, email)", pw: 2.5, priority: 2 },
  { id: "integrations", label: "Third-party integrations / APIs", pw: 1.5, priority: 2 },
  { id: "realtime", label: "Real-time updates or chat", pw: 2, priority: 3 },
  { id: "analytics", label: "Analytics & reporting", pw: 1.5, priority: 3 },
  { id: "marketplace", label: "Multi-vendor / marketplace", pw: 3, priority: 3 },
  { id: "cms", label: "Content management (CMS)", pw: 1, priority: 3 },
  { id: "i18n", label: "Multiple languages", pw: 1, priority: 4 },
  { id: "notifications", label: "Push / SMS notifications", pw: 1, priority: 4 },
] as const;

export const PLATFORMS = [
  { id: "web", label: "Web" },
  { id: "ios", label: "iOS" },
  { id: "android", label: "Android" },
] as const;

export const STAGES = [
  { id: "idea", label: "Just an idea", hint: "We start with discovery and a clickable prototype.", factor: 1.0, extraPw: 1 },
  { id: "mvp", label: "Have an MVP / existing product", hint: "We extend and harden what exists.", factor: 0.85, extraPw: 0.5 },
  { id: "legacy", label: "Modernising a legacy system", hint: "Includes audit and data migration.", factor: 1.2, extraPw: 1.5 },
] as const;

export const TIMELINES = [
  { id: "asap", label: "ASAP (under 1 month)", maxWeeks: 4 },
  { id: "quarter", label: "1–3 months", maxWeeks: 13 },
  { id: "half", label: "3–6 months", maxWeeks: 26 },
  { id: "flexible", label: "Flexible", maxWeeks: Infinity },
] as const;

/** Budget bands in INR. `max: null` = open-ended, `unknown` = not sure yet. */
export const BUDGETS = [
  { id: "lt2", label: "Under ₹2L", min: 0, max: 200_000 },
  { id: "2to5", label: "₹2L – ₹5L", min: 200_000, max: 500_000 },
  { id: "5to10", label: "₹5L – ₹10L", min: 500_000, max: 1_000_000 },
  { id: "10to25", label: "₹10L – ₹25L", min: 1_000_000, max: 2_500_000 },
  { id: "25plus", label: "₹25L+", min: 2_500_000, max: null },
  { id: "unknown", label: "Not sure yet", min: null, max: null },
] as const;

export const INDUSTRIES = [
  "Healthcare",
  "Fintech",
  "Retail & e-commerce",
  "EdTech",
  "Real estate",
  "Media & entertainment",
  "Logistics & supply chain",
  "Food & hospitality",
  "B2B / SaaS",
  "Other",
] as const;

export type ServiceId = (typeof SERVICES)[number]["id"];
export type FeatureId = (typeof FEATURES)[number]["id"];
export type PlatformId = (typeof PLATFORMS)[number]["id"];
export type StageId = (typeof STAGES)[number]["id"];
export type TimelineId = (typeof TIMELINES)[number]["id"];
export type BudgetId = (typeof BUDGETS)[number]["id"];
export type Industry = (typeof INDUSTRIES)[number];

const byId = <T extends { id: string }>(list: readonly T[]) =>
  Object.fromEntries(list.map((x) => [x.id, x])) as Record<T["id"], T>;

export const SERVICE = byId(SERVICES);
export const FEATURE = byId(FEATURES);
export const STAGE = byId(STAGES);
export const TIMELINE = byId(TIMELINES);
export const BUDGET = byId(BUDGETS);
