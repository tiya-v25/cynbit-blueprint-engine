import "server-only";
import postgres from "postgres";
import type { Blueprint } from "./engine";
import type { LeadScore } from "./scoring";
import type { Scope, Submission } from "./schema";

export const LEAD_STATUSES = ["new", "contacted", "proposal", "won", "lost"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export interface LeadRecord {
  id: string;
  createdAt: string;
  status: LeadStatus;
  name: string;
  email: string;
  company: string;
  phone: string;
  message: string;
  scope: Scope;
  blueprint: Blueprint;
  summary: string;
  summarySource: "llm" | "template";
  score: LeadScore;
}

/** What the public, shareable blueprint page may see: no email, phone or notes. */
export type PublicBlueprint = Pick<LeadRecord, "id" | "createdAt" | "scope" | "blueprint" | "summary" | "company"> & {
  firstName: string;
};

export function newId(len = 12): string {
  const alphabet = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

const toPublic = (r: LeadRecord): PublicBlueprint => ({
  id: r.id,
  createdAt: r.createdAt,
  scope: r.scope,
  blueprint: r.blueprint,
  summary: r.summary,
  company: r.company,
  firstName: r.name.split(" ")[0],
});

interface Store {
  kind: "postgres" | "memory";
  insert(r: LeadRecord): Promise<void>;
  get(id: string): Promise<LeadRecord | null>;
  list(): Promise<LeadRecord[]>;
  setStatus(id: string, status: LeadStatus): Promise<void>;
}

// ---------------------------------------------------------------------------
// Postgres (Neon / Vercel Postgres / Supabase / any Postgres via DATABASE_URL)
// ---------------------------------------------------------------------------
function postgresStore(url: string): Store {
  const sql = postgres(url, { ssl: url.includes("localhost") ? false : "require", max: 3, idle_timeout: 20 });
  let ready: Promise<unknown> | null = null;
  const migrate = () =>
    (ready ??= sql`
      create table if not exists leads (
        id text primary key,
        created_at timestamptz not null default now(),
        status text not null default 'new',
        name text not null,
        email text not null,
        company text not null default '',
        phone text not null default '',
        message text not null default '',
        scope jsonb not null,
        blueprint jsonb not null,
        summary text not null,
        summary_source text not null,
        score jsonb not null,
        score_value int not null
      );
      create index if not exists leads_score_idx on leads (score_value desc, created_at desc);
    `.simple());

  type Row = {
    id: string; created_at: Date; status: LeadStatus; name: string; email: string; company: string;
    phone: string; message: string; scope: Scope; blueprint: Blueprint; summary: string;
    summary_source: "llm" | "template"; score: LeadScore;
  };
  const fromRow = (r: Row): LeadRecord => ({
    id: r.id, createdAt: new Date(r.created_at).toISOString(), status: r.status, name: r.name, email: r.email,
    company: r.company, phone: r.phone, message: r.message, scope: r.scope, blueprint: r.blueprint,
    summary: r.summary, summarySource: r.summary_source, score: r.score,
  });

  return {
    kind: "postgres",
    async insert(r) {
      await migrate();
      await sql`
        insert into leads (id, created_at, status, name, email, company, phone, message, scope, blueprint, summary, summary_source, score, score_value)
        values (${r.id}, ${r.createdAt}, ${r.status}, ${r.name}, ${r.email}, ${r.company}, ${r.phone}, ${r.message},
                ${sql.json(r.scope as never)}, ${sql.json(r.blueprint as never)}, ${r.summary}, ${r.summarySource},
                ${sql.json(r.score as never)}, ${r.score.score})`;
    },
    async get(id) {
      await migrate();
      const rows = await sql<Row[]>`select * from leads where id = ${id} limit 1`;
      return rows[0] ? fromRow(rows[0]) : null;
    },
    async list() {
      await migrate();
      const rows = await sql<Row[]>`select * from leads order by score_value desc, created_at desc limit 500`;
      return rows.map(fromRow);
    },
    async setStatus(id, status) {
      await migrate();
      await sql`update leads set status = ${status} where id = ${id}`;
    },
  };
}

// ---------------------------------------------------------------------------
// In-memory fallback for local development and zero-config demos.
// Data lives only as long as the server process.
// ---------------------------------------------------------------------------
function memoryStore(): Store {
  const g = globalThis as unknown as { __leads?: Map<string, LeadRecord> };
  const db = (g.__leads ??= new Map());
  return {
    kind: "memory",
    async insert(r) { db.set(r.id, r); },
    async get(id) { return db.get(id) ?? null; },
    async list() {
      return [...db.values()].sort((a, b) => b.score.score - a.score.score || b.createdAt.localeCompare(a.createdAt));
    },
    async setStatus(id, status) {
      const r = db.get(id);
      if (r) r.status = status;
    },
  };
}

let store: Store | null = null;
function getStore(): Store {
  if (!store) {
    const url = process.env.DATABASE_URL;
    store = url ? postgresStore(url) : memoryStore();
    if (!url) console.warn("[store] DATABASE_URL not set — using in-memory storage (data resets on restart).");
  }
  return store;
}

export const storageKind = () => getStore().kind;
export const saveLead = (r: LeadRecord) => getStore().insert(r);
export const listLeads = () => getStore().list();
export const setLeadStatus = (id: string, s: LeadStatus) => getStore().setStatus(id, s);
export async function getPublicBlueprint(id: string): Promise<PublicBlueprint | null> {
  if (!/^[A-Za-z0-9]{8,32}$/.test(id)) return null;
  const r = await getStore().get(id);
  return r ? toPublic(r) : null;
}
