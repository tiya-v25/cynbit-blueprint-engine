import { describe, expect, it } from "vitest";
import { estimate, formatInr, size } from "@/lib/engine";
import { scopeSchema, submissionSchema, type Scope } from "@/lib/schema";
import { scoreLead } from "@/lib/scoring";
import { templateSummary } from "@/lib/summary";
import { rateLimit } from "@/lib/rateLimit";

const base: Scope = {
  service: "web-app",
  features: ["auth", "admin"],
  platforms: ["web"],
  stage: "mvp",
  timeline: "half",
  budget: "5to10",
  industry: "Retail & e-commerce",
};

describe("size()", () => {
  it("is deterministic", () => {
    expect(size(base)).toEqual(size(base));
  });

  it("grows with every added feature", () => {
    const more = size({ ...base, features: [...base.features, "payments"] });
    expect(more.effortPw).toBeGreaterThan(size(base).effortPw);
  });

  it("charges more for both mobile platforms than one, and more again with web", () => {
    const one = size({ ...base, service: "mobile-app", platforms: ["ios"] });
    const two = size({ ...base, service: "mobile-app", platforms: ["ios", "android"] });
    const three = size({ ...base, service: "mobile-app", platforms: ["web", "ios", "android"] });
    expect(two.effortPw).toBeGreaterThan(one.effortPw);
    expect(three.effortPw).toBeGreaterThan(two.effortPw);
  });

  it("treats legacy modernisation as heavier than extending an MVP", () => {
    expect(size({ ...base, stage: "legacy" }).effortPw).toBeGreaterThan(size(base).effortPw);
  });

  it("always returns an ordered range", () => {
    const s = size(base);
    expect(s.weeks.low).toBeLessThan(s.weeks.high);
    expect(s.costInr.low).toBeLessThan(s.costInr.high);
  });
});

describe("estimate()", () => {
  it("maps the timeline onto all six Cynbit lifecycle phases, back to back", () => {
    const b = estimate(base);
    expect(b.phases.map((p) => p.key)).toEqual(["discovery", "strategy", "design", "build", "qa", "launch"]);
    for (let i = 1; i < b.phases.length; i++) expect(b.phases[i].startWeek).toBe(b.phases[i - 1].endWeek);
  });

  it("flags an under-sized budget and proposes an MVP that fits it", () => {
    const b = estimate({
      ...base,
      service: "saas",
      features: ["auth", "admin", "payments", "analytics", "i18n", "notifications"],
      budget: "5to10",
    });
    expect(["over", "tight"]).toContain(b.budgetFit);
    expect(b.mvp).not.toBeNull();
    expect((b.mvp!.costInr.low + b.mvp!.costInr.high) / 2).toBeLessThanOrEqual(1_000_000);
    // Lowest-priority features are deferred first; core features never are.
    expect(b.mvp!.deferred[0]).toMatch(/i18n|notifications/);
    expect(b.mvp!.deferred).not.toContain("auth");
    expect(b.mvp!.deferred).not.toContain("admin");
  });

  it("returns 'unknown' budget fit when the visitor is not sure", () => {
    expect(estimate({ ...base, budget: "unknown" }).budgetFit).toBe("unknown");
  });

  it("flags a compressed timeline", () => {
    const b = estimate({ ...base, service: "saas", features: ["auth", "payments", "marketplace"], timeline: "asap" });
    expect(b.timelineFit).toBe("compressed");
  });

  it("matches industry-relevant case studies first", () => {
    const b = estimate({ ...base, service: "ai-automation", industry: "Healthcare", features: ["ai-assistant"] });
    expect(b.caseStudies[0].slug).toBe("wizhealth-ai-diagnostic");
  });

  it("adds AI stack and risks when an AI feature is chosen", () => {
    const b = estimate({ ...base, features: ["ai-assistant"] });
    expect(b.stack.find((l) => l.layer === "AI")).toBeDefined();
    expect(b.risks.some((r) => r.includes("LLM"))).toBe(true);
  });
});

describe("validation", () => {
  it("rejects unknown option ids", () => {
    expect(scopeSchema.safeParse({ ...base, service: "crypto" }).success).toBe(false);
  });

  it("rejects a filled honeypot", () => {
    const r = submissionSchema.safeParse({ ...base, name: "Bot", email: "bot@example.com", website: "spam.biz" });
    expect(r.success).toBe(false);
  });

  it("requires at least one platform", () => {
    expect(scopeSchema.safeParse({ ...base, platforms: [] }).success).toBe(false);
  });
});

describe("lead scoring & summary", () => {
  const sub = submissionSchema.parse({
    ...base,
    name: "Asha Mehta",
    email: "asha@acme.in",
    company: "Acme Retail",
    phone: "+91 98765 43210",
    message: "We run 12 stores and want customers to order online with store pickup and loyalty points.",
  });

  it("scores a well-qualified lead as hot and explains why", () => {
    const s = scoreLead(sub, estimate(sub));
    expect(s.tier).toBe("hot");
    expect(s.reasons.reduce((a, r) => a + r.points, 0)).toBe(s.score);
    expect(s.score).toBeLessThanOrEqual(100);
  });

  it("scores a vague, over-budget lead lower", () => {
    const vague = submissionSchema.parse({ ...base, service: "saas", features: ["marketplace", "payments", "realtime"], budget: "lt2", stage: "idea", name: "Sam", email: "sam@gmail.com" });
    expect(scoreLead(vague, estimate(vague)).score).toBeLessThan(scoreLead(sub, estimate(sub)).score);
  });

  it("never rates an anonymous lead with no context as hot, even if budget fits", () => {
    const anon = submissionSchema.parse({ ...base, service: "growth", features: [], budget: "lt2", timeline: "flexible", name: "Sam", email: "sam@gmail.com" });
    expect(scoreLead(anon, estimate(anon)).tier).not.toBe("hot");
  });

  it("writes a template summary with the first name and range", () => {
    const b = estimate(sub);
    const text = templateSummary(sub, b);
    expect(text.startsWith("Asha,")).toBe(true);
    expect(text).toContain(formatInr(b.costInr.low));
  });
});

describe("rateLimit()", () => {
  it("blocks the sixth request in a window and resets afterwards", () => {
    const key = `test-${Math.random()}`;
    for (let i = 0; i < 5; i++) expect(rateLimit(key, 0).ok).toBe(true);
    expect(rateLimit(key, 0).ok).toBe(false);
    expect(rateLimit(key, 11 * 60 * 1000).ok).toBe(true);
  });
});

describe("formatInr()", () => {
  it("formats lakhs and thousands", () => {
    expect(formatInr(450_000)).toBe("₹4.5L");
    expect(formatInr(1_200_000)).toBe("₹12L");
    expect(formatInr(90_000)).toBe("₹90k");
  });
});
