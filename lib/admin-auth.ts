import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";

/**
 * The admin panel's password session. The password lives in the ADMIN_PASSWORD environment
 * variable (Vercel); nothing is stored in a database. The cookie holds an expiry signed with a
 * key derived from the password, so changing the password signs everyone out.
 */

export const SESSION_COOKIE = "admin_session";
const SESSION_DAYS = 14;

function password() {
  const value = process.env.ADMIN_PASSWORD;
  // Too short a password would be guessable: the panel stays closed until a real one is set.
  return value && value.length >= 12 ? value : null;
}

export function adminConfigured() {
  return password() !== null;
}

function signingKey(secret: string) {
  return createHash("sha256").update(`portfolio-admin-session:${secret}`).digest();
}

function sign(payload: string, secret: string) {
  return createHmac("sha256", signingKey(secret)).update(payload).digest("base64url");
}

function same(a: string, b: string) {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}

export function checkPassword(attempt: string) {
  const secret = password();
  return secret !== null && same(attempt, secret);
}

export function newSessionValue() {
  const secret = password();
  if (!secret) throw new Error("ADMIN_PASSWORD is not set.");
  const expires = String(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  return { value: `${expires}.${sign(expires, secret)}`, maxAge: SESSION_DAYS * 24 * 60 * 60 };
}

export function validSession(value: string | undefined) {
  const secret = password();
  if (!secret || !value) return false;
  const [expires, signature] = value.split(".");
  if (!expires || !signature || !/^\d+$/.test(expires) || Number(expires) < Date.now()) return false;
  return same(signature, sign(expires, secret));
}

export async function isAdmin() {
  // Request-time only: the session's expiry is checked against the clock.
  await connection();
  return validSession((await cookies()).get(SESSION_COOKIE)?.value);
}
