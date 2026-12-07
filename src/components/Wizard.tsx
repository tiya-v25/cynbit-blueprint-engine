"use client";

import { ArrowLeft, ArrowRight, Bot, Cloud, Globe, Layers, Loader2, Smartphone, TrendingUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BUDGETS,
  FEATURES,
  INDUSTRIES,
  PLATFORMS,
  SERVICES,
  STAGES,
  TIMELINES,
  type BudgetId,
  type FeatureId,
  type Industry,
  type PlatformId,
  type ServiceId,
  type StageId,
  type TimelineId,
} from "@/lib/catalog";
import { estimate, formatInr } from "@/lib/engine";
import { submissionSchema } from "@/lib/schema";

const DRAFT_KEY = "cynbit-blueprint-draft-v1";

const SERVICE_ICON: Record<ServiceId, typeof Bot> = {
  "ai-automation": Bot,
  "web-app": Globe,
  "mobile-app": Smartphone,
  saas: Layers,
  cloud: Cloud,
  growth: TrendingUp,
};

interface Draft {
  service?: ServiceId;
  industry?: Industry;
  features: FeatureId[];
  platforms: PlatformId[];
  stage?: StageId;
  timeline?: TimelineId;
  budget?: BudgetId;
  name: string;
  email: string;
  company: string;
  phone: string;
  message: string;
}

const EMPTY: Draft = { features: [], platforms: ["web"], name: "", email: "", company: "", phone: "", message: "" };

const STEPS = [
  { title: "What are you building?", hint: "Pick the closest match. You can explain the details later." },
  { title: "What should it do?", hint: "Select everything you'd want in a first full version." },
  { title: "Where are you starting from?", hint: "This helps us size the range honestly." },
  { title: "Where should we send it?", hint: "Your blueprint opens instantly. We'll follow up to talk it through." },
] as const;

type Errors = Partial<Record<keyof Draft | "form", string>>;

function Option({ name, checked, onChange, type = "radio", children, className = "" }: {
  name: string;
  checked: boolean;
  onChange: () => void;
  type?: "radio" | "checkbox";
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label
      className={`relative flex cursor-pointer rounded-2xl border bg-white p-4 transition hover:border-brand/50 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-50 ${
        checked ? "border-brand bg-brand-50/60 shadow-[inset_0_0_0_1px_var(--color-brand)]" : "border-line"
      } ${className}`}
    >
      <input type={type} name={name} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}

export function Wizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const loaded = useRef(false);

  // Restore an unfinished draft so a visitor who leaves mid-way doesn't start over.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from storage
      if (raw) setD({ ...EMPTY, ...JSON.parse(raw) });
    } catch {}
    loaded.current = true;
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    } catch {}
  }, [d]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((prev) => ({ ...prev, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined, form: undefined }));
  };
  const toggle = <K extends "features" | "platforms">(k: K, v: Draft[K][number]) => {
    const list = d[k] as string[];
    set(k, (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]) as Draft[K]);
  };

  // Live preview: the same engine the server runs, so the final number never surprises.
  const preview = useMemo(() => {
    if (!d.service || !d.platforms.length) return null;
    return estimate({
      service: d.service,
      features: d.features,
      platforms: d.platforms,
      stage: d.stage ?? "mvp",
      timeline: d.timeline ?? "flexible",
      budget: d.budget ?? "unknown",
      industry: d.industry ?? "Other",
    });
  }, [d]);

  function validateStep(i: number): boolean {
    const e: Errors = {};
    if (i === 0) {
      if (!d.service) e.service = "Choose what you're building";
      if (!d.industry) e.industry = "Choose your industry";
    }
    if (i === 1 && !d.platforms.length) e.platforms = "Pick at least one platform";
    if (i === 2) {
      if (!d.stage) e.stage = "Choose a starting point";
      if (!d.timeline) e.timeline = "Choose a timeline";
      if (!d.budget) e.budget = "Choose a budget band, or “Not sure yet”";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function next() {
    if (validateStep(step)) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (step < STEPS.length - 1) return next();
    const payload = { ...d, website: honeypot };
    const parsed = submissionSchema.safeParse(payload);
    if (!parsed.success) {
      const f = parsed.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      setErrors(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v?.[0]])) as Errors);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/blueprints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        const f = (data.fields ?? {}) as Record<string, string[] | undefined>;
        setErrors({ form: data.error ?? "Something went wrong", ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v?.[0]])) });
        setSubmitting(false);
        return;
      }
      localStorage.removeItem(DRAFT_KEY);
      router.push(`/blueprint/${data.id}`);
    } catch {
      setErrors({ form: "Network error. Check your connection and try again." });
      setSubmitting(false);
    }
  }

  const err = (k: keyof Errors) =>
    errors[k] ? (
      <p role="alert" className="mt-2 text-sm font-medium text-bad">
        {errors[k]}
      </p>
    ) : null;

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-5 pb-24 pt-10 lg:grid-cols-[1fr_340px] lg:pb-10">
      <form onSubmit={submit} noValidate className="min-w-0">
        {/* Progress */}
        <ol className="mb-8 grid grid-cols-4 gap-2" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s.title} aria-current={i === step ? "step" : undefined}>
              <button
                type="button"
                disabled={i > step}
                onClick={() => setStep(i)}
                className="group w-full text-left disabled:cursor-default"
                aria-label={`Step ${i + 1}: ${s.title}`}
              >
                <span className={`block h-1.5 rounded-full transition ${i <= step ? "bg-brand" : "bg-line"}`} />
                <span className={`mt-2 hidden text-xs font-semibold sm:block ${i === step ? "text-ink" : "text-muted"}`}>
                  {i + 1}. {s.title.replace("?", "")}
                </span>
              </button>
            </li>
          ))}
        </ol>

        <h1 ref={headingRef} tabIndex={-1} className="text-3xl font-extrabold outline-none sm:text-4xl">
          {STEPS[step].title}
        </h1>
        <p className="mt-2 text-muted">{STEPS[step].hint}</p>

        <div className="mt-8 space-y-8">
          {step === 0 && (
            <>
              <fieldset>
                <legend className="label">Service</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {SERVICES.map((s) => {
                    const Icon = SERVICE_ICON[s.id];
                    return (
                      <Option
                        key={s.id}
                        name="service"
                        checked={d.service === s.id}
                        onChange={() => {
                          set("service", s.id);
                          if (s.id === "mobile-app" && d.platforms.length === 1 && d.platforms[0] === "web") set("platforms", ["ios", "android"]);
                        }}
                      >
                        <span className="flex gap-3">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
                            <Icon className="size-5" aria-hidden />
                          </span>
                          <span>
                            <span className="block font-semibold">{s.label}</span>
                            <span className="mt-0.5 block text-sm leading-snug text-muted">{s.blurb}</span>
                          </span>
                        </span>
                      </Option>
                    );
                  })}
                </div>
                {err("service")}
              </fieldset>
              <div>
                <label htmlFor="industry" className="label">Industry</label>
                <select id="industry" className="input" value={d.industry ?? ""} onChange={(e) => set("industry", e.target.value as Industry)}>
                  <option value="" disabled>Select your industry</option>
                  {INDUSTRIES.map((i) => (
                    <option key={i}>{i}</option>
                  ))}
                </select>
                {err("industry")}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <fieldset>
                <legend className="label">Features</legend>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {FEATURES.map((f) => (
                    <Option key={f.id} type="checkbox" name="features" checked={d.features.includes(f.id)} onChange={() => toggle("features", f.id)} className="!py-3">
                      <span className="flex w-full items-center justify-between gap-3 text-[15px] font-medium">
                        {f.label}
                        <span className={`grid size-5 shrink-0 place-items-center rounded-md border text-[11px] text-white ${d.features.includes(f.id) ? "border-brand bg-brand" : "border-line"}`} aria-hidden>
                          {d.features.includes(f.id) ? "✓" : ""}
                        </span>
                      </span>
                    </Option>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted">Not sure? Leave it out. Features can be added after the discovery call.</p>
              </fieldset>
              <fieldset>
                <legend className="label">Platforms</legend>
                <div className="flex flex-wrap gap-2.5">
                  {PLATFORMS.map((p) => (
                    <Option key={p.id} type="checkbox" name="platforms" checked={d.platforms.includes(p.id)} onChange={() => toggle("platforms", p.id)} className="!px-5 !py-2.5">
                      <span className="font-semibold">{p.label}</span>
                    </Option>
                  ))}
                </div>
                {err("platforms")}
              </fieldset>
            </>
          )}

          {step === 2 && (
            <>
              <fieldset>
                <legend className="label">Starting point</legend>
                <div className="grid gap-3 sm:grid-cols-3">
                  {STAGES.map((s) => (
                    <Option key={s.id} name="stage" checked={d.stage === s.id} onChange={() => set("stage", s.id)}>
                      <span>
                        <span className="block font-semibold">{s.label}</span>
                        <span className="mt-1 block text-sm leading-snug text-muted">{s.hint}</span>
                      </span>
                    </Option>
                  ))}
                </div>
                {err("stage")}
              </fieldset>
              <fieldset>
                <legend className="label">When do you need it?</legend>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {TIMELINES.map((t) => (
                    <Option key={t.id} name="timeline" checked={d.timeline === t.id} onChange={() => set("timeline", t.id)} className="!py-3">
                      <span className="text-[15px] font-semibold">{t.label}</span>
                    </Option>
                  ))}
                </div>
                {err("timeline")}
              </fieldset>
              <fieldset>
                <legend className="label">Budget band</legend>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {BUDGETS.map((b) => (
                    <Option key={b.id} name="budget" checked={d.budget === b.id} onChange={() => set("budget", b.id)} className="!py-3">
                      <span className="text-[15px] font-semibold">{b.label}</span>
                    </Option>
                  ))}
                </div>
                {err("budget")}
              </fieldset>
            </>
          )}

          {step === 3 && (
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="label">Full name</label>
                <input id="name" className="input" autoComplete="name" placeholder="e.g. Asha Mehta" value={d.name} onChange={(e) => set("name", e.target.value)} aria-invalid={!!errors.name} />
                {err("name")}
              </div>
              <div>
                <label htmlFor="email" className="label">Work email</label>
                <input id="email" type="email" className="input" autoComplete="email" placeholder="asha@company.com" value={d.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!errors.email} />
                {err("email")}
              </div>
              <div>
                <label htmlFor="company" className="label">Company <span className="font-normal text-muted">(optional)</span></label>
                <input id="company" className="input" autoComplete="organization" value={d.company} onChange={(e) => set("company", e.target.value)} />
              </div>
              <div>
                <label htmlFor="phone" className="label">Phone / WhatsApp <span className="font-normal text-muted">(optional)</span></label>
                <input id="phone" type="tel" className="input" autoComplete="tel" placeholder="+91" value={d.phone} onChange={(e) => set("phone", e.target.value)} aria-invalid={!!errors.phone} />
                {err("phone")}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="message" className="label">Anything else we should know? <span className="font-normal text-muted">(optional)</span></label>
                <textarea id="message" rows={4} className="input resize-y" placeholder="Who are the users, what problem does it solve, any existing systems?" value={d.message} onChange={(e) => set("message", e.target.value)} maxLength={2000} />
              </div>
              {/* Honeypot: hidden from people and assistive tech, attractive to bots. */}
              <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <label htmlFor="website">Website</label>
                <input id="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
              </div>
              <p className="text-xs text-muted sm:col-span-2">
                We use these details only to follow up on this enquiry. The shareable blueprint never shows your email, phone or notes.
              </p>
            </div>
          )}
        </div>

        {errors.form && (
          <p role="alert" className="mt-6 rounded-2xl bg-[#fbe6e3] px-4 py-3 text-sm font-medium text-bad">
            {errors.form}
          </p>
        )}

        <div className="mt-10 flex items-center justify-between gap-3">
          <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} className={`btn-ghost ${step === 0 ? "invisible" : ""}`}>
            <ArrowLeft className="size-4" aria-hidden /> Back
          </button>
          {step < STEPS.length - 1 ? (
            <button type="submit" className="btn-primary">
              Continue <ArrowRight className="size-4" aria-hidden />
            </button>
          ) : (
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {submitting ? "Building your blueprint…" : "Get my blueprint"}
            </button>
          )}
        </div>
      </form>

      {/* Mobile: compact live estimate pinned to the bottom so it stays visible while answering. */}
      {preview && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 px-5 py-3 backdrop-blur lg:hidden" aria-hidden>
          <div className="mx-auto flex max-w-6xl items-center justify-between text-sm">
            <span className="text-xs font-bold uppercase tracking-[0.12em] text-brand">Live estimate</span>
            <span className="font-display font-extrabold tabular-nums">
              {preview.weeks.low}–{preview.weeks.high} wks · {formatInr(preview.costInr.low)}–{formatInr(preview.costInr.high)}
            </span>
          </div>
        </div>
      )}

      {/* Live estimate */}
      <aside className="lg:sticky lg:top-24 lg:self-start" aria-live="polite" aria-label="Live estimate">
        <div className="card p-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Live estimate</p>
          {preview ? (
            <>
              <p className="mt-2 text-sm text-muted">{preview.tier.label}</p>
              <dl className="mt-5 space-y-4">
                <div>
                  <dt className="text-xs text-muted">Timeline</dt>
                  <dd className="font-display text-2xl font-extrabold tabular-nums">{preview.weeks.low}–{preview.weeks.high} weeks</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Indicative budget</dt>
                  <dd className="font-display text-2xl font-extrabold tabular-nums">
                    {formatInr(preview.costInr.low)}–{formatInr(preview.costInr.high)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Team</dt>
                  <dd className="font-semibold">~{Math.ceil(preview.teamSize)} people · {preview.effortPw} person-weeks</dd>
                </div>
              </dl>
              {d.budget && preview.budgetFit !== "unknown" && (
                <p className={`mt-5 rounded-xl px-3 py-2 text-xs font-semibold ${preview.budgetFit === "fits" ? "bg-[#e5f4ec] text-ok" : preview.budgetFit === "tight" ? "bg-[#fbefdc] text-warn" : "bg-[#fbe6e3] text-bad"}`}>
                  {preview.budgetFit === "fits" ? "Within your budget band" : preview.budgetFit === "tight" ? "Tight for your budget band" : "Above your budget band"}
                  {preview.mvp && ` · an MVP fits at ${formatInr(preview.mvp.costInr.low)}–${formatInr(preview.mvp.costInr.high)}`}
                </p>
              )}
            </>
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-muted">Pick a service to see a live range. It updates as you answer.</p>
          )}
        </div>
        <p className="mt-3 px-2 text-xs leading-relaxed text-muted">
          Indicative only, from Cynbit&apos;s delivery assumptions. Your full blueprint adds phases, stack, team, risks and similar case studies.
        </p>
      </aside>
    </div>
  );
}
