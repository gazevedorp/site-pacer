/**
 * Cookies de visita usados na matrícula.
 *
 * `_fbc` nasce quando a URL traz `fbclid`, no formato `fb.1.<ms>.<fbclid>`, por 90 dias.
 * Um fbclid novo substitui o cookie. O mesmo fbclid não reescreve o valor nem a validade.
 * `pacer_vid` é um id aleatório, gerado uma vez e mantido por 1 ano.
 *
 * Domain=.paceracademia.com.br só nesse host (igual ao `pacer_origem`):
 * localhost e o preview não aceitam esse Domain, e sem o atributo o cookie ainda grava no host.
 * Path=/. SameSite=Lax. Secure só em https.
 *
 * `_fbp` não é criado aqui. O pixel da Meta entra pelo GTM e grava esse cookie sozinho.
 * Estes cookies só são gravados depois do aceite.
 */

import { getConsent } from "@/lib/attribution/consent";
import {
  clickParamFromSearch,
  ORIGIN_MAX_AGE_SEC,
  originCookieAttributes,
  rememberedFbclid,
} from "@/lib/attribution/origin";
import { createId } from "@/lib/randomId";

export const FBC_COOKIE_NAME = "_fbc";
export const FBP_COOKIE_NAME = "_fbp";
export const VISITOR_COOKIE_NAME = "pacer_vid";

export const FBC_MAX_AGE_SEC = ORIGIN_MAX_AGE_SEC;
export const VISITOR_MAX_AGE_SEC = 365 * 24 * 60 * 60;

const MAX_ID_LENGTH = 128;

export function fbcValue(fbclid: string, now: number): string {
  return `fb.1.${Math.trunc(now)}.${fbclid}`;
}

export function fbclidFromFbc(value: string): string | null {
  const match = /^fb\.1\.\d+\.(.+)$/.exec(value);
  return match?.[1] ? match[1] : null;
}

/** true quando ainda não há `_fbc` utilizável ou o fbclid da URL é outro. */
export function shouldReplaceFbc(current: string | null, fbclid: string): boolean {
  if (!current) return true;
  return fbclidFromFbc(current) !== fbclid;
}

export function readCookie(name: string): string | null {
  const win = browserWindow();
  if (!win) return null;
  const prefix = `${name}=`;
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

export function readVisitorId(): string | null {
  const value = readCookie(VISITOR_COOKIE_NAME)?.trim() ?? "";
  if (!value || value.length > MAX_ID_LENGTH) return null;
  return value;
}

export function readFbc(): string | null {
  const value = readCookie(FBC_COOKIE_NAME)?.trim() ?? "";
  return value ? value : null;
}

/** Lê `_fbp` se o pixel já tiver gravado. Nunca cria o cookie. */
export function readFbp(): string | null {
  const value = readCookie(FBP_COOKIE_NAME)?.trim() ?? "";
  return value ? value : null;
}

export function ensureVisitorId(): string | null {
  if (getConsent() !== "accepted") return null;
  const existing = readVisitorId();
  if (existing) return existing;
  const id = createId();
  writeCookie(VISITOR_COOKIE_NAME, id, VISITOR_MAX_AGE_SEC);
  return id;
}

export function clearVisitorCookies(): void {
  writeCookie(FBC_COOKIE_NAME, "", 0);
  writeCookie(VISITOR_COOKIE_NAME, "", 0);
}

export function syncVisitorCookies(search: string, now = Date.now()): void {
  if (!browserWindow() || getConsent() !== "accepted") return;
  ensureVisitorId();

  const fbclid = clickParamFromSearch(search, "fbclid") ?? rememberedFbclid();
  if (!fbclid) return;
  const current = readFbc();
  if (!shouldReplaceFbc(current, fbclid)) return;
  writeCookie(FBC_COOKIE_NAME, fbcValue(fbclid, now), FBC_MAX_AGE_SEC);
}

function writeCookie(name: string, value: string, maxAgeSec: number): void {
  const win = browserWindow();
  if (!win) return;
  const attrs = originCookieAttributes({
    hostname: win.location.hostname,
    protocol: win.location.protocol,
    maxAgeSec,
  });
  win.document.cookie = `${name}=${encodeURIComponent(value)}; ${attrs}`;
}

function browserWindow(): Window | null {
  if (typeof globalThis.window === "undefined") return null;
  return globalThis.window;
}
