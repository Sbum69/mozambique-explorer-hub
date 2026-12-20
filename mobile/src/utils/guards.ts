import { z } from "zod";
export const email = z.email().max(254);
export const uuid = z.uuid();
export const slug = z.string().regex(/^[a-z0-9-]{1,90}$/i);
export function origin(value?: string) {
  if (!value) return null;
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password && u.href === u.origin + "/"
      ? u.origin
      : null;
  } catch {
    return null;
  }
}
export function publicKey(key?: string) {
  if (!key) return false;
  if (/^sb_publishable_[a-zA-Z0-9_-]{16,}$/.test(key)) return true;
  try {
    const parts = key.split(".");
    return (
      parts.length === 3 &&
      JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "anon"
    );
  } catch {
    return false;
  }
}
export function validBooking(name: string, phone: string, count: string, remaining: number) {
  return (
    name.trim().length >= 2 &&
    name.length <= 100 &&
    /^\+?[\d ()-]{6,24}$/.test(phone.trim()) &&
    phone.replace(/\D/g, "").length >= 6 &&
    /^[1-9]\d{0,2}$/.test(count) &&
    Number(count) <= remaining
  );
}
export function registration(
  name: string,
  username: string,
  password: string,
  accepted: boolean,
  age: boolean,
) {
  return (
    name.trim().length >= 2 &&
    name.length <= 80 &&
    /^[\p{L}\p{N}_.-]{3,30}$/u.test(username.trim()) &&
    password.length >= 8 &&
    password.length <= 128 &&
    age &&
    accepted
  );
}
export function nextDay(today: string, days: number) {
  const d = new Date(today + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
export function safePhoto(url: unknown, base: string | null) {
  if (typeof url === "number") return url;
  if (!base || typeof url !== "string") return undefined;
  try {
    const u = new URL(url);
    if (
      u.origin === base &&
      !u.username &&
      !u.password &&
      /^\/storage\/v1\/object\/(sign|public)\//.test(u.pathname)
    )
      return url;
  } catch {
    return undefined;
  }
  return undefined;
}
