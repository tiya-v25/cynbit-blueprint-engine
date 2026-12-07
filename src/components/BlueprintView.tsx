import Link from "next/link";
import { AlertTriangle, ArrowUpRight, CalendarRange, CheckCircle2, Layers, MessageCircle, Phone, Mail, Users, Wallet } from "lucide-react";
import { BUDGET, FEATURE, SERVICE, TIMELINE } from "@/lib/catalog";
import { CASE_STUDY_BASE_URL } from "@/lib/caseStudies";
import { formatInr, formatUsd, type Blueprint } from "@/lib/engine";
import type { Scope } from "@/lib/schema";
import { ShareBar } from "./ShareBar";

const CONTACT = {
  email: "opportunities@cynbit.in",
  phone: "+918947962667",
  phoneLabel: "+91 89479 62667",
  whatsapp: "918947962667",
};

const fitStyle = {
  fits: "bg-[#e5f4ec] text-ok",
  tight: "bg-[#fbefdc] text-warn",
  over: "bg-[#fbe6e3] text-bad",
  compressed: "bg-[#fbe6e3] text-bad",
  unknown: "bg-cloud text-muted",
} as const;

export interface BlueprintViewProps {
  id?: string;
  createdAt?: string;
  firstName: string;
  company?: string;
  scope: Scope;
  blueprint: Blueprint;
  summary: string;
  isSample?: boolean;
}

export function BlueprintView({ id, createdAt, firstName, company, scope, blueprint: b, summary, isSample }: BlueprintViewProps) {
  const owner = company || firstName;
  const service = SERVICE[scope.service].label;
  const totalWeeks = b.phases.at(-1)!.endWeek;
  const ref = id ? `#${id.slice(0, 6).toUpperCase()}` : "SAMPLE";
  const mailBody = encodeURIComponent(
    `Hi Cynbit team,\n\nI'd like to book a discovery call about my blueprint (${ref}).\n${id ? `Link: ${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/blueprint/${id}` : ""}\n\nThanks,\n${firstName}`,
  );
  const waText = encodeURIComponent(`Hi Cynbit, I'd like to discuss my project blueprint ${ref} (${service}).`);

  const budgetLabel = {
    fits: "Your budget covers this range",
    tight: "Your budget is at the low end of this range",
    over: "This scope is above your budget band",
    unknown: "Budget not shared yet",
  }[b.budgetFit];
  const timeLabel = {
    fits: "Fits your timeline",
    tight: "Tight against your timeline",
    compressed: "Faster than this scope normally allows",
  }[b.timelineFit];

  return (
    <article className="mx-auto max-w-6xl px-5 pb-10 pt-10">
      {isSample && (
        <p className="no-print mb-6 rounded-2xl border border-[#f6cf9b] bg-peach/60 px-4 py-3 text-sm text-peach-ink">
          This is a sample blueprint for a fictional retailer. <Link href="/blueprint" className="font-semibold underline">Create your own</Link> in about two minutes.
        </p>
      )}

      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <span className="chip">Project blueprint · {ref}</span>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl">
            {owner}&apos;s <span className="italic text-brand">{service.toLowerCase()}</span> blueprint
          </h1>
          <p className="mt-5 text-[17px] leading-relaxed text-muted">{summary}</p>
          {createdAt && (
            <p className="mt-3 text-xs text-muted">
              Generated {new Date(createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} · {scope.industry}
            </p>
          )}
        </div>
        <ShareBar />
      </header>

      {/* Key numbers */}
      <section aria-label="Key numbers" className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: CalendarRange, label: "Timeline", value: `${b.weeks.low}–${b.weeks.high} weeks`, sub: TIMELINE[scope.timeline].label + " requested" },
          { icon: Wallet, label: "Indicative budget", value: `${formatInr(b.costInr.low)}–${formatInr(b.costInr.high)}`, sub: `≈ ${formatUsd(b.costInr.low)}–${formatUsd(b.costInr.high)}` },
          { icon: Users, label: "Team", value: `~${Math.ceil(b.teamSize)} people`, sub: `${b.effortPw} person-weeks of effort` },
          { icon: Layers, label: "Size", value: b.tier.label, sub: `${scope.features.length} feature${scope.features.length === 1 ? "" : "s"} · ${scope.platforms.join(", ")}` },
        ].map(({ icon: Icon, label, value, sub }) => (
          <div key={label} className="card p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-muted">
              <Icon className="size-4 text-brand" aria-hidden /> {label}
            </div>
            <div className="mt-3 font-display text-2xl font-extrabold">{value}</div>
            <div className="mt-1 text-sm text-muted">{sub}</div>
          </div>
        ))}
      </section>

      {/* Fit */}
      <section aria-label="Budget and timeline fit" className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card flex flex-col gap-3 p-5">
          <div className="flex flex-wrap gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${fitStyle[b.budgetFit]}`}>{budgetLabel}</span>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${fitStyle[b.timelineFit]}`}>{timeLabel}</span>
          </div>
          <p className="text-sm text-muted">
            You told us: {BUDGET[scope.budget].label} and {TIMELINE[scope.timeline].label.toLowerCase()}.
            {b.timelineFit === "compressed" && " To go faster we'd run design and build in parallel with a larger squad, or ship a narrower first release."}
          </p>
        </div>
        {b.mvp ? (
          <div className="card border-brand/30 p-5 ring-4 ring-brand-50">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand">Suggested phase-one MVP</p>
            <p className="mt-2 text-[15px]">
              Launch in <strong>{b.mvp.weeks.low}–{b.mvp.weeks.high} weeks</strong> for <strong>{formatInr(b.mvp.costInr.low)}–{formatInr(b.mvp.costInr.high)}</strong> by moving these to phase two:
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {b.mvp.deferred.map((f) => (
                <span key={f} className="rounded-full border border-line bg-mist px-2.5 py-1 text-xs font-medium">{FEATURE[f].label}</span>
              ))}
            </div>
          </div>
        ) : (
          <div className="card p-5">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Features in scope</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {scope.features.length ? (
                scope.features.map((f) => (
                  <span key={f} className="rounded-full border border-line bg-mist px-2.5 py-1 text-xs font-medium">{FEATURE[f].label}</span>
                ))
              ) : (
                <span className="text-sm text-muted">Core build only, with no add-on features selected.</span>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Phases */}
      <section aria-labelledby="phases" className="card mt-4 p-6">
        <div className="flex items-baseline justify-between">
          <h2 id="phases" className="text-xl font-bold">Delivery plan</h2>
          <span className="text-xs text-muted">Cynbit&apos;s 6-phase lifecycle · weeks</span>
        </div>
        <ol className="mt-6 space-y-3">
          {b.phases.map((p, i) => (
            <li key={p.key} className="grid grid-cols-[1.5rem_minmax(0,11rem)_1fr_4.5rem] items-center gap-3 text-sm sm:grid-cols-[1.5rem_14rem_1fr_5rem]">
              <span className="font-display text-xs font-bold text-muted">0{i + 1}</span>
              <span className="truncate font-semibold">{p.title}</span>
              <span className="relative h-3 rounded-full bg-cloud" aria-hidden>
                <span
                  className="absolute h-3 rounded-full bg-brand"
                  style={{ left: `${(p.startWeek / totalWeeks) * 100}%`, width: `${Math.max(2, ((p.endWeek - p.startWeek) / totalWeeks) * 100)}%` }}
                />
              </span>
              <span className="text-right tabular-nums text-muted">
                wk {p.startWeek}–{p.endWeek}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <section aria-labelledby="stack" className="card p-6">
          <h2 id="stack" className="text-xl font-bold">Recommended stack</h2>
          <dl className="mt-5 space-y-4">
            {b.stack.map((l) => (
              <div key={l.layer} className="grid gap-2 sm:grid-cols-[7.5rem_1fr]">
                <dt className="text-xs font-bold uppercase tracking-[0.12em] text-muted sm:pt-1.5">{l.layer}</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {l.items.map((s) => (
                    <span key={s} className="rounded-full border border-line px-2.5 py-1 text-[13px] font-medium">{s}</span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <section aria-labelledby="team" className="card p-6">
          <h2 id="team" className="text-xl font-bold">Your team</h2>
          <ul className="mt-5 space-y-2.5">
            {b.team.map((t) => (
              <li key={t} className="flex items-center gap-2.5 text-[15px]">
                <CheckCircle2 className="size-4 text-brand" aria-hidden /> {t}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {b.risks.length > 0 && (
        <section aria-labelledby="risks" className="card mt-4 p-6">
          <h2 id="risks" className="text-xl font-bold">Things we&apos;d plan for early</h2>
          <ul className="mt-5 grid gap-3 md:grid-cols-2">
            {b.risks.map((r) => (
              <li key={r} className="flex gap-3 rounded-2xl bg-mist p-4 text-sm leading-relaxed">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden /> {r}
              </li>
            ))}
          </ul>
        </section>
      )}

      {b.caseStudies.length > 0 && (
        <section aria-labelledby="proof" className="mt-10">
          <h2 id="proof" className="text-2xl font-extrabold">Similar work by Cynbit</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {b.caseStudies.map((c) => (
              <a key={c.slug} href={CASE_STUDY_BASE_URL + c.slug} target="_blank" rel="noopener noreferrer" className="card group p-5 transition hover:-translate-y-0.5 hover:border-brand/40">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.12em] text-brand">
                  {c.client}
                  <ArrowUpRight className="size-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
                </div>
                <p className="mt-3 font-display font-bold leading-snug">{c.title}</p>
                <p className="mt-2 text-xs text-muted">{c.category}</p>
              </a>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="next" className="no-print mt-10 rounded-[2rem] bg-brand p-8 text-white sm:p-10">
        <h2 id="next" className="text-3xl font-extrabold">Turn this into a fixed proposal</h2>
        <p className="mt-2 max-w-2xl text-white/80">
          Book a 30-minute discovery call. Quote reference <strong className="text-white">{ref}</strong> and we&apos;ll come prepared with this blueprint.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a className="btn bg-white text-brand hover:bg-brand-50" href={`mailto:${CONTACT.email}?subject=${encodeURIComponent(`Discovery call · Blueprint ${ref}`)}&body=${mailBody}`}>
            <Mail className="size-4" aria-hidden /> Email the team
          </a>
          <a className="btn bg-white/10 text-white hover:bg-white/20" href={`https://wa.me/${CONTACT.whatsapp}?text=${waText}`} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="size-4" aria-hidden /> WhatsApp
          </a>
          <a className="btn bg-white/10 text-white hover:bg-white/20" href={`tel:${CONTACT.phone}`}>
            <Phone className="size-4" aria-hidden /> {CONTACT.phoneLabel}
          </a>
        </div>
      </section>

      <footer className="mt-8 space-y-1 text-xs leading-relaxed text-muted">
        {b.assumptions.map((a) => (
          <p key={a}>· {a}</p>
        ))}
      </footer>
    </article>
  );
}
