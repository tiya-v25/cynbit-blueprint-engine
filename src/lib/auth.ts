import "server-only";
import { cookies } from "next/headers";

/**
 * Minimal admin auth for the prototype: a single shared token (ADMIN_TOKEN).
 * The cookie stores a SHA-256 digest of the token, never the token itself,
 * and is httpOnly + sameSite=strict + secure in production.
 * A real deployment would put the dashboard behind Cloudflare Access (which
 * Cynbit already uses on cynbit.com) or proper SSO.
 */
export const ADMIN_COOKIE = "cb_admin";

async function digest(value: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`blueprint-admin:${value}`));
  return Buffer.from(buf).toString("hex");
}

function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export const adminConfigured = () => Boolean(process.env.ADMIN_TOKEN);

export async function checkToken(token: string) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return false;
  return timingSafeEqual(await digest(token), await digest(expected));
}

export async function isAdmin(): Promise<boolean> {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return false;
  const jar = await cookies();
  const got = jar.get(ADMIN_COOKIE)?.value ?? "";
  return timingSafeEqual(got, await digest(expected));
}

export async function setAdminCookie() {
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, await digest(process.env.ADMIN_TOKEN!), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
}

export async function clearAdminCookie() {
  (await cookies()).delete(ADMIN_COOKIE);
}
