import Link from "next/link";
import { formatInr } from "@/lib/engine";
import { SAMPLE_BLUEPRINT as SB } from "@/lib/sample";
import { ArrowRight, Check, Clock3, Gauge, LayoutDashboard, Share2, Sparkles, X } from "lucide-react";

const before = [
  "A 5-field form: name, email, company, industry, free-text message",
  "Visitor gets no answer until someone replies, typically within 24 hours",
  "No sense of cost or timeline, so visitors who can't picture the price leave",
  "Sales reads every message by hand to work out what's real and how big it is",
];

const after = [
  "Guided 4-step scoping: service, features, platforms, stage, budget and timeline",
  "Instant blueprint mapped to Cynbit's 6-phase lifecycle, with stack, team and risks",
  "Indicative cost and timeline range, a budget-fit check and a phased-MVP suggestion",
  "Every lead is stored with an explainable fit score, ranked in a dashboard and exportable to CSV",
];

export default function Home() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-14 lg:grid-cols-[1.1fr_0.9fr] lg:pt-20">
        <div>
          <span className="chip">
            <span className="size-1.5 rounded-full bg-peach-ink/60" /> Project intelligence
          </span>
          <h1 className="mt-6 text-[44px] font-extrabold leading-[1.02] sm:text-6xl">
            Your project blueprint in <span className="italic text-brand">two minutes</span>, not 24 hours.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            Cynbit&apos;s contact page promises a &ldquo;tailored strategic overview before we connect.&rdquo; Blueprint Engine delivers it on the spot:
            answer a few questions and get phases, team, stack, timeline and an indicative budget, plus case studies like yours.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/blueprint" className="btn-primary">
              Start my blueprint <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/sample" className="btn-ghost">
              See a sample blueprint
            </Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
            <li className="flex items-center gap-2"><Clock3 className="size-4 text-brand" aria-hidden /> About 2 minutes</li>
            <li className="flex items-center gap-2"><Share2 className="size-4 text-brand" aria-hidden /> Shareable link and PDF</li>
            <li className="flex items-center gap-2"><Gauge className="size-4 text-brand" aria-hidden /> Live estimate as you go</li>
          </ul>
        </div>

        <div className="card relative p-6" aria-hidden>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Sample blueprint</span>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand">{SB.tier.label}</span>
          </div>
          <p className="mt-3 font-display text-xl font-bold">Online ordering for a 12-store retail chain</p>
          <div className="mt-5 grid grid-cols-3 gap-3 text-center">
            {[[`${SB.weeks.low}–${SB.weeks.high}`, "weeks"], [`${formatInr(SB.costInr.low)}–${formatInr(SB.costInr.high)}`, "budget"], [`~${Math.ceil(SB.teamSize)}`, "people"]].map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-mist p-3">
                <div className="font-display text-lg font-extrabold">{v}</div>
                <div className="text-xs text-muted">{l}</div>
              </div>
            ))}
          </div>
          <div className="mt-5 space-y-2">
            {SB.phases.map((p) => {
              const total = SB.phases.at(-1)!.endWeek;
              return (
                <div key={p.key} className="flex items-center gap-3 text-xs">
                  <span className="w-40 shrink-0 truncate text-muted">{p.title}</span>
                  <span className="relative h-2 flex-1 rounded-full bg-cloud">
                    <span className="absolute h-2 rounded-full bg-brand" style={{ left: `${(p.startWeek / total) * 100}%`, width: `${((p.endWeek - p.startWeek) / total) * 100}%` }} />
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex flex-wrap gap-1.5">
            {SB.stack.flatMap((l) => l.items).slice(0, 6).map((s) => (
              <span key={s} className="rounded-full border border-line px-2.5 py-1 text-xs font-medium">{s}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <h2 className="text-3xl font-extrabold sm:text-4xl">What changes on the contact page</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="card p-7">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Today · cynbit.in/contact</p>
            <ul className="mt-5 space-y-4">
              {before.map((t) => (
                <li key={t} className="flex gap-3 text-[15px] leading-relaxed">
                  <X className="mt-0.5 size-5 shrink-0 text-bad" aria-hidden /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="card border-brand/30 p-7 ring-4 ring-brand-50">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">With Blueprint Engine</p>
            <ul className="mt-5 space-y-4">
              {after.map((t) => (
                <li key={t} className="flex gap-3 text-[15px] leading-relaxed">
                  <Check className="mt-0.5 size-5 shrink-0 text-ok" aria-hidden /> {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { icon: Sparkles, title: "For the visitor", body: "Gets an answer and a price range on the spot, while their intent is highest, instead of waiting to hear back." },
            { icon: Gauge, title: "For sales", body: "Every enquiry arrives pre-scoped and scored on budget fit, timeline realism and detail, so the best leads get called first." },
            { icon: LayoutDashboard, title: "For delivery", body: "Rates, effort and phase shares live in one config file. Tune them as real projects close and the estimates get sharper." },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="card p-7">
              <span className="grid size-11 place-items-center rounded-2xl bg-brand-50 text-brand">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-5 text-lg font-bold">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 rounded-[2rem] bg-brand px-8 py-12 text-center text-white">
          <h2 className="text-3xl font-extrabold sm:text-4xl">Ready to see yours?</h2>
          <p className="mx-auto mt-3 max-w-lg text-white/80">Four short steps. No sign-up. You can share the result with your team.</p>
          <Link href="/blueprint" className="btn mt-7 bg-white text-brand hover:bg-brand-50">
            Start my blueprint <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </section>
    </>
  );
}
