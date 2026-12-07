import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Download, LogOut } from "lucide-react";
import { BUDGET, SERVICE } from "@/lib/catalog";
import { formatInr } from "@/lib/engine";
import { adminConfigured, isAdmin } from "@/lib/auth";
import { listLeads, storageKind, LEAD_STATUSES } from "@/lib/store";
import { LoginForm, StatusSelect } from "./AdminClient";
import { logout } from "./actions";

export const metadata: Metadata = { title: "Lead dashboard", robots: { index: false, follow: false } };

const tierStyle = {
  hot: "bg-[#fbe6e3] text-bad",
  warm: "bg-[#fbefdc] text-warn",
  nurture: "bg-cloud text-muted",
} as const;

async function Dashboard() {
  // Env and cookies are request-time inputs: never prerender this view at build time.
  await connection();
  if (!adminConfigured()) {
    return (
      <div className="card mx-auto mt-16 max-w-lg p-7">
        <h1 className="text-2xl font-extrabold">Admin not configured</h1>
        <p className="mt-2 text-muted">Set the <code className="rounded bg-cloud px-1.5">ADMIN_TOKEN</code> environment variable and restart to enable the lead dashboard.</p>
      </div>
    );
  }
  if (!(await isAdmin())) return <LoginForm />;

  const leads = await listLeads();
  const open = leads.filter((l) => l.status !== "lost" && l.status !== "won");
  const pipeline = open
    .filter((l) => l.score.tier !== "nurture")
    .reduce((sum, l) => sum + (l.blueprint.costInr.low + l.blueprint.costInr.high) / 2, 0);
  const avg = leads.length ? Math.round(leads.reduce((s, l) => s + l.score.score, 0) / leads.length) : 0;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="chip">Sales view</span>
          <h1 className="mt-4 text-4xl font-extrabold">Blueprint leads</h1>
          <p className="mt-1 text-muted">Ranked by fit score. Open a row to see why it scored that way.</p>
        </div>
        <div className="flex gap-2">
          <a href="/api/admin/export" className="btn-ghost !px-4 !py-2.5 !text-sm">
            <Download className="size-4" aria-hidden /> Export CSV
          </a>
          <form action={logout}>
            <button className="btn-ghost !px-4 !py-2.5 !text-sm">
              <LogOut className="size-4" aria-hidden /> Sign out
            </button>
          </form>
        </div>
      </div>

      {storageKind() === "memory" && (
        <p className="mt-6 rounded-2xl border border-[#f6cf9b] bg-peach/60 px-4 py-3 text-sm text-peach-ink">
          Demo mode: leads are held in memory and reset when the server restarts. Set <code>DATABASE_URL</code> to persist them in Postgres.
        </p>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-4">
        {[
          ["Total leads", String(leads.length)],
          ["Hot leads", String(leads.filter((l) => l.score.tier === "hot").length)],
          ["Open pipeline (hot + warm)", formatInr(pipeline)],
          ["Average fit score", `${avg}/100`],
        ].map(([label, value]) => (
          <div key={label} className="card p-5">
            <div className="text-xs font-bold uppercase tracking-[0.12em] text-muted">{label}</div>
            <div className="mt-2 font-display text-2xl font-extrabold">{value}</div>
          </div>
        ))}
      </div>

      <div className="card mt-6 overflow-hidden">
        {leads.length === 0 ? (
          <p className="p-10 text-center text-muted">
            No leads yet. <Link className="font-semibold text-brand underline" href="/blueprint">Create a test blueprint</Link>.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {leads.map((l) => (
              <li key={l.id}>
                <details className="group">
                  <summary className="grid cursor-pointer list-none grid-cols-[6.5rem_1fr] items-center gap-4 px-5 py-4 hover:bg-mist sm:grid-cols-[6.5rem_1.3fr_1fr_1fr_7rem]">
                    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-center text-xs font-bold ${tierStyle[l.score.tier]}`}>
                      {l.score.score} · {l.score.tier}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{l.name}{l.company && <span className="font-normal text-muted"> · {l.company}</span>}</span>
                      <span className="block truncate text-xs text-muted">{l.email}{l.phone && ` · ${l.phone}`}</span>
                    </span>
                    <span className="hidden text-sm sm:block">
                      {SERVICE[l.scope.service].label}
                      <span className="block text-xs text-muted">{l.scope.industry}</span>
                    </span>
                    <span className="hidden text-sm sm:block">
                      {formatInr(l.blueprint.costInr.low)}–{formatInr(l.blueprint.costInr.high)}
                      <span className="block text-xs text-muted">Budget: {BUDGET[l.scope.budget].label} ({l.blueprint.budgetFit})</span>
                    </span>
                    <span className="hidden justify-self-end rounded-full border border-line px-3 py-1 text-xs font-semibold capitalize sm:block">
                      {l.status}
                    </span>
                  </summary>
                  <div className="grid gap-6 bg-mist/60 px-5 py-5 text-sm md:grid-cols-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Why this score</p>
                      <ul className="mt-2 space-y-1">
                        {l.score.reasons.map((r) => (
                          <li key={r.label} className="flex justify-between gap-4">
                            <span>{r.label}</span>
                            <span className="tabular-nums text-muted">{r.points}/{r.max}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-4 flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Status</span>
                        <StatusSelect id={l.id} value={l.status} />
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">Their notes</p>
                      <p className="mt-2 whitespace-pre-wrap">{l.message || <span className="text-muted">None</span>}</p>
                      <p className="mt-4 text-xs text-muted">
                        {new Date(l.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })} · summary by {l.summarySource} ·{" "}
                        <Link href={`/blueprint/${l.id}`} className="font-semibold text-brand underline" target="_blank">Open blueprint</Link>
                      </p>
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="mt-3 text-xs text-muted">Statuses: {LEAD_STATUSES.join(" → ")}</p>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-16 max-w-sm animate-pulse"><div className="h-64 rounded-3xl bg-cloud" /></div>}>
      <Dashboard />
    </Suspense>
  );
}
