/**
 * Lead qualification score (0–100) with a human-readable breakdown, so the
 * sales team can see *why* a lead is ranked where it is instead of trusting
 * a black-box number.
 */
import type { Blueprint } from "./engine";
import type { Submission } from "./schema";

export interface LeadScore {
  score: number;
  tier: "hot" | "warm" | "nurture";
  reasons: { label: string; points: number; max: number }[];
}

const FREE_MAIL = /@(gmail|yahoo|hotmail|outlook|icloud|proton|rediffmail)\./i;

export function scoreLead(s: Submission, b: Blueprint): LeadScore {
  const reasons: LeadScore["reasons"] = [];

  const budgetPts = { fits: 35, tight: 25, unknown: 15, over: 5 }[b.budgetFit];
  reasons.push({ label: `Budget ${b.budgetFit === "unknown" ? "not shared" : b.budgetFit === "fits" ? "covers the estimate" : b.budgetFit === "tight" ? "is tight for the estimate" : "is below the estimate"}`, points: budgetPts, max: 35 });

  const timePts = { fits: 20, tight: 14, compressed: 6 }[b.timelineFit];
  reasons.push({ label: `Timeline ${b.timelineFit === "fits" ? "is realistic" : b.timelineFit === "tight" ? "is tight" : "is compressed"}`, points: timePts, max: 20 });

  const core = ["ai-automation", "web-app", "saas", "mobile-app"].includes(s.service);
  reasons.push({ label: core ? "Core Cynbit service" : "Adjacent service", points: core ? 15 : 10, max: 15 });

  const stagePts = { mvp: 15, legacy: 13, idea: 8 }[s.stage];
  reasons.push({ label: s.stage === "idea" ? "Early-stage idea" : "Existing product or system", points: stagePts, max: 15 });

  let detail = 0;
  if (s.company) detail += 4;
  if (s.email && !FREE_MAIL.test(s.email)) detail += 4;
  if (s.phone) detail += 3;
  if (s.message.length >= 60) detail += 4;
  reasons.push({ label: "Contact detail and context provided", points: detail, max: 15 });

  const score = reasons.reduce((sum, r) => sum + r.points, 0);
  return { score, tier: score >= 75 ? "hot" : score >= 55 ? "warm" : "nurture", reasons };
}
