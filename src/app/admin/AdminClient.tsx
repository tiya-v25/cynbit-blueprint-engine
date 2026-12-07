"use client";

import { useActionState, useTransition } from "react";
import { LEAD_STATUSES_CLIENT, type LeadStatusClient } from "./statuses";
import { login, updateStatus } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="card mx-auto mt-16 max-w-sm p-7">
      <h1 className="text-2xl font-extrabold">Lead dashboard</h1>
      <p className="mt-1 text-sm text-muted">Enter the admin token to view blueprint leads.</p>
      <label htmlFor="token" className="label mt-6">Admin token</label>
      <input id="token" name="token" type="password" autoComplete="current-password" required className="input" />
      {state?.error && <p role="alert" className="mt-2 text-sm font-medium text-bad">{state.error}</p>}
      <button className="btn-primary mt-5 w-full" disabled={pending}>
        {pending ? "Checking…" : "Sign in"}
      </button>
    </form>
  );
}

export function StatusSelect({ id, value }: { id: string; value: LeadStatusClient }) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="Lead status"
      defaultValue={value}
      disabled={pending}
      onChange={(e) => start(() => updateStatus(id, e.target.value as LeadStatusClient))}
      className="rounded-full border border-line bg-mist px-3 py-1.5 text-xs font-semibold capitalize disabled:opacity-50"
    >
      {LEAD_STATUSES_CLIENT.map((s) => (
        <option key={s} value={s}>{s}</option>
      ))}
    </select>
  );
}
