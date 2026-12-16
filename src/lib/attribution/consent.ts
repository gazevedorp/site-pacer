/**
 * Escolha do aviso de cookies. Não é rastreamento: pode ser gravada antes e depois.
 * Cookie `pacer_consent` e o mesmo valor no localStorage.
 * Domain=.paceracademia.com.br só nesse host, Path=/, 1 ano. Secure só em https.
 */

import { originCookieAttributes } from "@/lib/attribution/origin";

export const CONSENT_COOKIE_NAME = "pacer_consent";
export const CONSENT_STORAGE_KEY = "pacer_consent";
export const CONSENT_MAX_AGE_SEC = 365 * 24 * 60 * 60;

export type ConsentChoice = "accepted" | "rejected";

const listeners = new Set<() => void>();

export function subscribeConsent(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getConsent(): ConsentChoice | null {
  const fromCookie = parseChoice(readCookie());
  if (fromCookie) return fromCookie;
  return parseChoice(readLocal());
}

export function writeConsent(choice: ConsentChoice): void {
  writeCookie(choice);
  writeLocal(choice);
}

export function publishConsent(): void {
  for (const listener of listeners) listener();
}

function parseChoice(value: string | null): ConsentChoice | null {
  if (value === "accepted" || value === "rejected") return value;
  return null;
}

function browserWindow(): Window | null {
  if (typeof globalThis.window === "undefined") return null;
  return globalThis.window;
}

function readCookie(): string | null {
  const win = browserWindow();
  if (!win) return null;
  const prefix = `${CONSENT_COOKIE_NAME}=`;
  for (const part of win.document.cookie.split(";")) {
    const item = part.trim();
    if (!item.startsWith(prefix)) continue;
    const raw = item.slice(prefix.length);
    if (!raw) return null;
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return null;
}

function readLocal(): string | null {
  const win = browserWindow();
  if (!win) return null;
  try {
    return win.localStorage.getItem(CONSENT_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeCookie(choice: ConsentChoice): void {
  const win = browserWindow();
  if (!win) return;
  const attrs = originCookieAttributes({
    hostname: win.location.hostname,
    protocol: win.location.protocol,
    maxAgeSec: CONSENT_MAX_AGE_SEC,
  });
  win.document.cookie = `${CONSENT_COOKIE_NAME}=${encodeURIComponent(choice)}; ${attrs}`;
}

function writeLocal(choice: ConsentChoice): void {
  const win = browserWindow();
  if (!win) return;
  try {
    win.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // o cookie da escolha continua valendo
  }
}
