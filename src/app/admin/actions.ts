"use server";

import { refresh } from "next/cache";
import { checkToken, clearAdminCookie, isAdmin, setAdminCookie } from "@/lib/auth";
import { rateLimit } from "@/lib/rateLimit";
import { LEAD_STATUSES, setLeadStatus, type LeadStatus } from "@/lib/store";
import { headers } from "next/headers";

export async function login(_prev: { error?: string } | undefined, form: FormData) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`admin-login:${ip}`).ok) return { error: "Too many attempts. Try again in a few minutes." };
  const token = String(form.get("token") ?? "");
  if (!(await checkToken(token))) return { error: "That token isn't right." };
  await setAdminCookie();
  refresh();
  return {};
}

export async function logout() {
  await clearAdminCookie();
  refresh();
}

export async function updateStatus(id: string, status: LeadStatus) {
  if (!(await isAdmin())) throw new Error("Unauthorized");
  if (!LEAD_STATUSES.includes(status)) throw new Error("Invalid status");
  await setLeadStatus(id, status);
  refresh();
}
