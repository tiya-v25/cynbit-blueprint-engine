/**
 * Blueprint estimation engine.
 *
 * A pure, deterministic function from a project scope to a project blueprint.
 * It runs on the client (live preview while the visitor fills in the wizard)
 * and again on the server (the stored, authoritative result), so the two
 * always agree and the server never trusts numbers sent by the browser.
 *
 * Every number shown to a visitor comes from here, not from an LLM: estimates
 * must be explainable and repeatable. The optional LLM in summary.ts only
 * writes prose around these numbers.
 */
import {
  BUDGET,
  FEATURE,
  SERVICE,
  STAGE,
  TIMELINE,
  type FeatureId,
} from "./catalog";
import { CASE_STUDIES, type CaseStudy } from "./caseStudies";
import { LIFECYCLE, PRICING } from "./pricing";
import type { Scope } from "./schema";

export type Fit = "fits" | "tight" | "over" | "unknown";
export type TimeFit = "fits" | "tight" | "compressed";

export interface Phase {
  key: string;
  title: string;
  startWeek: number;
  endWeek: number;
}

export interface Blueprint {
  tier: { id: "S" | "M" | "L" | "XL"; label: string };
  effortPw: number;
  teamSize: number;
  weeks: { low: number; high: number };
  costInr: { low: number; high: number };
  phases: Phase[];
  team: string[];
  stack: { layer: string; items: string[] }[];
  budgetFit: Fit;
  timelineFit: TimeFit;
  mvp: null | {
    deferred: FeatureId[];
    costInr: { low: number; high: number };
    weeks: { low: number; high: number };
  };
  risks: string[];
  caseStudies: Pick<CaseStudy, "slug" | "client" | "title" | "category">[];
  assumptions: string[];
}

const round = (n: number, step: number) => Math.round(n / step) * step;
const roundUp = (n: number, step: number) => Math.ceil(n / step) * step;

/** Core sizing: effort, team, calendar time and cost for a scope. */
export function size(scope: Pick<Scope, "service" | "features" | "platforms" | "stage">) {
  const service = SERVICE[scope.service];
  const stage = STAGE[scope.stage];

  const featurePw = scope.features.reduce((sum, f) => sum + FEATURE[f].pw, 0);

  const mobileCount = scope.platforms.filter((p) => p !== "web").length;
  const hasWeb = scope.platforms.includes("web");
  let platformFactor = 1;
  if (mobileCount === 2) platformFactor *= PRICING.bothMobilePlatformsFactor;
  if (mobileCount > 0 && hasWeb) platformFactor *= PRICING.webCompanionFactor;

  const effortPw =
    ((service.basePw + featurePw) * platformFactor * stage.factor + stage.extraPw) *
    PRICING.overheadFactor;

  const teamSize = effortPw < 10 ? 1.5 : effortPw < 20 ? 2.5 : effortPw < 35 ? 3.5 : 5;
  // One week of ramp-up/hand-off that does not parallelise.
  const pointWeeks = effortPw / teamSize + 1;

  const weeks = {
    low: Math.max(2, round(pointWeeks * PRICING.rangeLow, 1)),
    high: Math.max(3, roundUp(pointWeeks * PRICING.rangeHigh, 1)),
  };
  const cost = effortPw * PRICING.ratePerPersonWeekInr;
  const costInr = {
    low: round(cost * PRICING.rangeLow, 10_000),
    high: round(cost * PRICING.rangeHigh, 10_000),
  };

  return { effortPw: Math.round(effortPw * 10) / 10, teamSize, pointWeeks, weeks, costInr };
}

function tierFor(effortPw: number): Blueprint["tier"] {
  if (effortPw < 10) return { id: "S", label: "Focused sprint" };
  if (effortPw < 20) return { id: "M", label: "Standard build" };
  if (effortPw < 35) return { id: "L", label: "Large build" };
  return { id: "XL", label: "Multi-phase programme" };
}

function phasesFor(totalWeeks: number): Phase[] {
  let cursor = 0;
  return LIFECYCLE.map((p) => {
    const len = Math.max(0.5, round(totalWeeks * p.share, 0.5));
    const phase = { key: p.key, title: p.title, startWeek: cursor, endWeek: cursor + len };
    cursor += len;
    return phase;
  });
}

function teamFor(scope: Scope, teamSize: number): string[] {
  const team = ["Project lead (part-time)", "UI/UX designer"];
  const hasMobile = scope.platforms.some((p) => p !== "web");
  const ai = scope.service === "ai-automation" || scope.features.includes("ai-assistant");
  if (scope.service === "growth") return ["Growth lead", "Technical SEO specialist", "Content strategist"];
  if (scope.service === "cloud") team.splice(1, 1, "Cloud / DevOps engineer");
  const engineers = Math.max(1, Math.round(teamSize - (ai ? 1 : 0) - (hasMobile ? 1 : 0) - 0.5));
  team.push(`Full-stack engineer${engineers > 1 ? ` ×${engineers}` : ""}`);
  if (hasMobile) team.push("Mobile engineer (React Native)");
  if (ai) team.push("AI engineer (LLMs, retrieval)");
  return team;
}

function stackFor(scope: Scope): Blueprint["stack"] {
  const f = new Set(scope.features);
  const layers: Record<string, string[]> = {};
  const add = (layer: string, ...items: string[]) => {
    layers[layer] = [...new Set([...(layers[layer] ?? []), ...items])];
  };

  const hasMobile = scope.platforms.some((p) => p !== "web");
  if (scope.platforms.includes("web") && scope.service !== "cloud") add("Frontend", "Next.js", "TypeScript");
  if (hasMobile) add("Mobile", "React Native (Expo)");

  if (scope.service === "growth") {
    add("Analytics", "Google Analytics 4", "Search Console", "Core Web Vitals monitoring");
    add("Content", "Schema.org structured data", "Programmatic landing pages");
  } else if (scope.service === "cloud") {
    add("Infrastructure", "AWS or Azure", "Terraform", "Docker");
    add("Delivery", "GitHub Actions CI/CD", "Observability (OpenTelemetry)");
  } else {
    add("Backend", "Node.js API");
    add("Data", "PostgreSQL");
    add("Infrastructure", "AWS or Azure", "GitHub Actions CI/CD");
  }

  if (scope.service === "ai-automation" || f.has("ai-assistant")) {
    add("AI", "Python (FastAPI)", "LLM provider (hosted or open-weight)", "pgvector retrieval");
  }
  if (scope.service === "saas") add("Backend", "Multi-tenant data model", "Subscription billing");
  if (f.has("auth")) add("Backend", "Role-based access control");
  if (f.has("payments")) add("Integrations", "Razorpay / Stripe");
  if (f.has("automation")) add("Integrations", "WhatsApp Business API", "CRM webhooks");
  if (f.has("integrations")) add("Integrations", "REST / webhook connectors");
  if (f.has("realtime")) add("Backend", "WebSockets", "Redis");
  if (f.has("analytics")) add("Data", "Reporting dashboards");
  if (f.has("cms")) add("Content", "Headless CMS");
  if (f.has("i18n")) add("Frontend", "i18n routing");
  if (f.has("notifications")) add("Integrations", "Push (FCM) & SMS gateway");
  if (f.has("marketplace")) add("Backend", "Vendor onboarding & payouts");

  const order = ["Frontend", "Mobile", "Backend", "AI", "Data", "Content", "Integrations", "Analytics", "Infrastructure", "Delivery"];
  return order.filter((l) => layers[l]).map((layer) => ({ layer, items: layers[layer] }));
}

function risksFor(scope: Scope): string[] {
  const r: string[] = [];
  const f = new Set(scope.features);
  const ai = scope.service === "ai-automation" || f.has("ai-assistant");
  if (scope.industry === "Healthcare") r.push("Health data needs consent flows and encryption at rest (DPDP Act 2023); budget time for a privacy review.");
  if (scope.industry === "Fintech" || f.has("payments")) r.push("Payment flows must stay inside a PCI-compliant gateway; never store card data ourselves.");
  if (ai) r.push("LLM output quality depends on your data — plan an evaluation set and human review before going live.");
  if (scope.stage === "legacy") r.push("Legacy data migration is the usual schedule risk; we run a dry-run migration during discovery.");
  if (f.has("realtime")) r.push("Real-time features need load testing at expected peak concurrency before launch.");
  if (f.has("marketplace")) r.push("Marketplaces need vendor KYC and payout reconciliation — often underestimated.");
  if (scope.platforms.some((p) => p !== "web")) r.push("App Store / Play Store review adds 1–2 weeks to the first release.");
  if (scope.stage === "idea") r.push("Scope will move once real users touch the prototype — the range above reflects that.");
  return r.slice(0, 4);
}

function matchCaseStudies(scope: Scope) {
  const scored = CASE_STUDIES.map((c) => {
    let score = 0;
    if (c.industries.includes(scope.industry)) score += 3;
    if (c.services.includes(scope.service)) score += 2;
    score += c.features.filter((f) => scope.features.includes(f)).length;
    return { c, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map(({ c }) => ({
    slug: c.slug,
    client: c.client,
    title: c.title,
    category: c.category,
  }));
}

/**
 * Features to move to phase two, lowest priority and most expensive first,
 * until the midpoint of the cost range fits the budget. Priority-1 features
 * (accounts, admin) are never deferred: an MVP without them isn't shippable.
 */
function mvpFor(scope: Scope, budgetMax: number): Blueprint["mvp"] {
  const core = scope.features.filter((f) => FEATURE[f].priority === 1);
  const remaining = scope.features.filter((f) => FEATURE[f].priority > 1).sort(
    (a, b) => FEATURE[b].priority - FEATURE[a].priority || FEATURE[b].pw - FEATURE[a].pw,
  );
  const deferred: FeatureId[] = [];
  while (remaining.length) {
    deferred.push(remaining.shift()!);
    const s = size({ ...scope, features: [...core, ...remaining] });
    if ((s.costInr.low + s.costInr.high) / 2 <= budgetMax) {
      return { deferred, costInr: s.costInr, weeks: s.weeks };
    }
  }
  return null; // Even the bare core exceeds the budget band.
}

export function estimate(scope: Scope): Blueprint {
  const s = size(scope);
  const budget = BUDGET[scope.budget];
  const timeline = TIMELINE[scope.timeline];

  let budgetFit: Fit = "unknown";
  if (budget.max !== null) {
    budgetFit = s.costInr.low > budget.max ? "over" : s.costInr.high > budget.max ? "tight" : "fits";
  } else if (budget.min !== null) {
    budgetFit = "fits";
  }

  const timelineFit: TimeFit =
    s.weeks.low > timeline.maxWeeks ? "compressed" : s.weeks.high > timeline.maxWeeks ? "tight" : "fits";

  const mvp =
    (budgetFit === "over" || budgetFit === "tight") && budget.max !== null && scope.features.length
      ? mvpFor(scope, budget.max)
      : null;

  return {
    tier: tierFor(s.effortPw),
    effortPw: s.effortPw,
    teamSize: s.teamSize,
    weeks: s.weeks,
    costInr: s.costInr,
    phases: phasesFor((s.weeks.low + s.weeks.high) / 2),
    team: teamFor(scope, s.teamSize),
    stack: stackFor(scope),
    budgetFit,
    timelineFit,
    mvp,
    risks: risksFor(scope),
    caseStudies: matchCaseStudies(scope),
    assumptions: [
      "Indicative range for planning, not a quote. A fixed proposal follows the discovery call.",
      `Based on a blended rate of ₹${(PRICING.ratePerPersonWeekInr / 1000).toFixed(0)}k per person-week, including design, QA and project management.`,
      "Excludes third-party costs such as cloud hosting, LLM API usage, app store fees and paid licences.",
    ],
  };
}

export const formatInr = (n: number) =>
  n >= 100_000 ? `₹${(n / 100_000).toFixed(n >= 1_000_000 ? 0 : 1).replace(/\.0$/, "")}L` : `₹${Math.round(n / 1000)}k`;

export const formatUsd = (inr: number) => {
  const usd = inr / PRICING.inrPerUsd;
  return usd >= 1000 ? `$${(usd / 1000).toFixed(usd >= 10_000 ? 0 : 1).replace(/\.0$/, "")}k` : `$${Math.round(usd)}`;
};
