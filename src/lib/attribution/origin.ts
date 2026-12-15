/**
 * Origem do visitante (Área do Aluno e o restante do site).
 *
 * utm_* formam um bloco: se qualquer um chega, o bloco inteiro é trocado.
 * gclid, gbraid, wbraid, fbclid e ref ficam cada um no seu campo e só mudam quando essa chave chega de novo.
 * gbraid e wbraid seguem o mesmo caminho do gclid: no iPhone o clique do Google chega sem gclid.
 * Visita direta não apaga o que ainda está dentro de 90 dias.
 * Cookie first-party `pacer_origem`, com o mesmo JSON no localStorage.
 * Domain=.paceracademia.com.br só nesse host, para preview e localhost continuarem com cookie do host.
 *
 * Antes do aceite, a origem desta visita fica só em memória. Cookie e localStorage
 * só são gravados depois. Assim a pessoa pode mudar de página e aceitar em seguida
 * sem perder o que chegou na URL. Um reload completo, fora da URL original, esquece
 * essa memória — não há outro lugar permitido para guardá-la antes do aceite.
 */

export const ORIGIN_COOKIE_NAME = "pacer_origem";
export const ORIGIN_STORAGE_KEY = "pacer_origem";
export const ORIGIN_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;
export const ORIGIN_MAX_AGE_SEC = 90 * 24 * 60 * 60;
const MAX_VALUE_LENGTH = 512;
const CLOCK_SKEW_MS = 60_000;

export const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;

export const CLICK_KEYS = ["gclid", "gbraid", "wbraid", "fbclid", "ref"] as const;

export const ORIGIN_KEYS = [...UTM_KEYS, ...CLICK_KEYS] as const;

export type UtmKey = (typeof UTM_KEYS)[number];
export type ClickKey = (typeof CLICK_KEYS)[number];
export type OriginKey = (typeof ORIGIN_KEYS)[number];

export type UtmEntry = {
  t: number;
  values: Partial<Record<UtmKey, string>>;
};

export type ClickEntry = {
  t: number;
  value: string;
};

export type OriginRecord = {
  utm?: UtmEntry;
} & Partial<Record<ClickKey, ClickEntry>>;

export type FlatOrigin = Partial<Record<OriginKey, string>>;

export function cookieDomainForHost(hostname: string): string | undefined {
  const host = hostname.trim().toLowerCase().replace(/\.+$/, "");
  if (host === "paceracademia.com.br" || host.endsWith(".paceracademia.com.br")) {
    return ".paceracademia.com.br";
  }
  return undefined;
}

export function originCookieAttributes(options: {
  hostname: string;
  protocol: string;
  maxAgeSec: number;
}): string {
  const parts = ["Path=/", `Max-Age=${options.maxAgeSec}`, "SameSite=Lax"];
  const domain = cookieDomainForHost(options.hostname);
  if (domain) parts.push(`Domain=${domain}`);
  if (options.protocol === "https:") parts.push("Secure");
  return parts.join("; ");
}

export function isEmptyOrigin(record: OriginRecord): boolean {
  if (record.utm && Object.keys(pickUtm(record.utm.values)).length > 0) return false;
  return CLICK_KEYS.every((key) => !record[key]?.value);
}

export function mergeRecords(primary: OriginRecord, reserve: OriginRecord): OriginRecord {
  const utm = newerEntry(primary.utm, reserve.utm);
  const next: OriginRecord = {
    ...(utm ? { utm } : {}),
  };
  for (const key of CLICK_KEYS) {
    const entry = newerEntry(primary[key], reserve[key]);
    if (entry) next[key] = entry;
  }
  return next;
}

export function pruneOrigin(record: OriginRecord, now: number): OriginRecord {
  const next: OriginRecord = {};
  if (record.utm && isFresh(record.utm.t, now)) {
    const values = pickUtm(record.utm.values);
    if (Object.keys(values).length > 0) next.utm = { t: record.utm.t, values };
  }
  for (const key of CLICK_KEYS) {
    const entry = record[key];
    if (entry?.value && isFresh(entry.t, now)) {
      next[key] = { t: entry.t, value: entry.value };
    }
  }
  return next;
}

export function nextOrigin(stored: OriginRecord, search: string, now: number): OriginRecord {
  const next = pruneOrigin(stored, now);
  const incoming = readIncoming(search);
  if (incoming.utm) next.utm = { t: now, values: incoming.utm };
  for (const key of CLICK_KEYS) {
    const value = incoming.clicks[key];
    if (value) next[key] = { t: now, value };
  }
  return next;
}

export function flatOrigin(record: OriginRecord): FlatOrigin {
  const flat: FlatOrigin = {};
  if (record.utm) {
    for (const key of UTM_KEYS) {
      const value = record.utm.values[key];
      if (value) flat[key] = value;
    }
  }
  for (const key of CLICK_KEYS) {
    const value = record[key]?.value;
    if (value) flat[key] = value;
  }
  return flat;
}

export function serializeOrigin(record: OriginRecord): string {
  const payload: {
    v: 1;
    utm?: UtmEntry;
  } & Partial<Record<ClickKey, ClickEntry>> = { v: 1 };

  if (record.utm) {
    const values = pickUtm(record.utm.values);
    if (Object.keys(values).length > 0) payload.utm = { t: record.utm.t, values };
  }
  for (const key of CLICK_KEYS) {
    const entry = record[key];
    if (entry?.value) payload[key] = { t: entry.t, value: entry.value };
  }
  return JSON.stringify(payload);
}

export function parseOriginJson(raw: string): OriginRecord | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data)) return null;
  if ("v" in data && data.v !== 1) return {};

  const record: OriginRecord = {};
  if (isRecord(data.utm) && typeof data.utm.t === "number" && isRecord(data.utm.values)) {
    const values = pickUtm(data.utm.values);
    if (Object.keys(values).length > 0) record.utm = { t: data.utm.t, values };
  }
  for (const key of CLICK_KEYS) {
    const entry = data[key];
    if (!isRecord(entry) || typeof entry.t !== "number") continue;
    if (typeof entry.value !== "string") continue;
    const value = cleanStored(entry.value);
    if (!value) continue;
    record[key] = { t: entry.t, value };
  }
  return record;
}

const MATRICULA_EXTRA_KEYS = ["pvid", "mid", "fbc", "fbp"] as const;

export type MatriculaExtraKey = (typeof MATRICULA_EXTRA_KEYS)[number];
export type MatriculaExtra = Partial<Record<MatriculaExtraKey, string | null | undefined>>;

/**
 * Acrescenta a query da origem sem decodificar nem re-encodar `url`.
 * O caminho gravado (%5BBAR%5D, %5BEQUAL%5D, %5BPLUS%5D) permanece igual.
 */
export function appendOriginQuery(url: string, origin: FlatOrigin): string {
  const parts: string[] = [];
  for (const key of ORIGIN_KEYS) {
    const value = origin[key];
    if (!value) continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
  }
  return appendRawQuery(url, parts.join("&"));
}

/**
 * Origem (gclid, gbraid, wbraid, fbclid, ref, utm) e, quando houver valor,
 * pvid, mid, fbc e fbp. Valor vazio não entra na query — fbp ausente fica de fora.
 */
export function appendMatriculaQuery(url: string, origin: FlatOrigin, extra: MatriculaExtra): string {
  const parts: string[] = [];
  for (const key of MATRICULA_EXTRA_KEYS) {
    const value = extra[key];
    if (typeof value !== "string" || value.length === 0) continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
  }
  return appendRawQuery(appendOriginQuery(url, origin), parts.join("&"));
}

function appendRawQuery(url: string, query: string): string {
  if (!query) return url;
  const hashIndex = url.indexOf("#");
  const before = hashIndex === -1 ? url : url.slice(0, hashIndex);
  const hash = hashIndex === -1 ? "" : url.slice(hashIndex);
  let joiner = "?";
  if (before.includes("?")) {
    joiner = before.endsWith("?") || before.endsWith("&") ? "" : "&";
  }
  return `${before}${joiner}${query}${hash}`;
}

/** Origem vista nesta aba, ainda sem cookie. Sobrevive à navegação do SPA. */
let pendingOrigin: OriginRecord = {};

export function notePendingOrigin(search: string, now = Date.now()): void {
  pendingOrigin = nextOrigin(pendingOrigin, search, now);
}

export function rememberedFbclid(): string | null {
  return pendingOrigin.fbclid?.value ?? readMerged().fbclid?.value ?? null;
}

export function discardOrigin(): void {
  pendingOrigin = {};
  writeCookie(null);
  writeLocal(null);
}

export function resolveOrigin(search: string, now = Date.now()): FlatOrigin {
  return flatOrigin(nextOrigin(mergeRecords(readMerged(), pendingOrigin), search, now));
}

export function clickParamFromSearch(search: string, key: ClickKey): string | null {
  const params = new URLSearchParams(stripSearch(search));
  return cleanParam(params.get(key));
}

export function captureOrigin(search: string, now = Date.now()): void {
  if (!browserWindow()) return;

  const cookieSide = loadSide(readCookieRaw());
  const localSide = loadSide(readLocalRaw());
  const next = nextOrigin(mergeRecords(mergeRecords(cookieSide.record, localSide.record), pendingOrigin), search, now);
  pendingOrigin = next;
  const nextSer = isEmptyOrigin(next) ? null : serializeOrigin(next);
  if (cookieSide.ser === nextSer && localSide.ser === nextSer) return;
  writeCookie(nextSer);
  writeLocal(nextSer);
}

function readMerged(): OriginRecord {
  const cookieSide = loadSide(readCookieRaw());
  const localSide = loadSide(readLocalRaw());
  return mergeRecords(cookieSide.record, localSide.record);
}

function loadSide(raw: string | null): { ser: string | null; record: OriginRecord } {
  if (!raw) return { ser: null, record: {} };
  const parsed = parseOriginJson(raw);
  if (!parsed) return { ser: raw, record: {} };
  if (isEmptyOrigin(parsed)) return { ser: null, record: {} };
  return { ser: serializeOrigin(parsed), record: parsed };
}

function readIncoming(search: string): {
  utm: Partial<Record<UtmKey, string>> | null;
  clicks: Partial<Record<ClickKey, string>>;
} {
  const params = new URLSearchParams(stripSearch(search));
  const utm: Partial<Record<UtmKey, string>> = {};
  let anyUtm = false;
  for (const key of UTM_KEYS) {
    const value = cleanParam(params.get(key));
    if (!value) continue;
    utm[key] = value;
    anyUtm = true;
  }
  const clicks: Partial<Record<ClickKey, string>> = {};
  for (const key of CLICK_KEYS) {
    const value = cleanParam(params.get(key));
    if (value) clicks[key] = value;
  }
  return { utm: anyUtm ? utm : null, clicks };
}

function stripSearch(search: string): string {
  const noHash = search.split("#")[0] ?? "";
  return noHash.startsWith("?") ? noHash.slice(1) : noHash;
}

function cleanParam(raw: string | null): string | null {
  if (raw == null) return null;
  return cleanStored(raw.trim());
}

function cleanStored(value: string): string | null {
  if (!value || value.length > MAX_VALUE_LENGTH) return null;
  if (value.includes("\u0000")) return null;
  return value;
}

function pickUtm(values: Partial<Record<UtmKey, string>> | Record<string, unknown>): Partial<Record<UtmKey, string>> {
  const picked: Partial<Record<UtmKey, string>> = {};
  for (const key of UTM_KEYS) {
    const value = values[key];
    if (typeof value !== "string") continue;
    const clean = cleanStored(value);
    if (clean) picked[key] = clean;
  }
  return picked;
}

function isFresh(timestamp: number, now: number): boolean {
  if (!Number.isFinite(timestamp)) return false;
  const age = now - timestamp;
  return age >= -CLOCK_SKEW_MS && age <= ORIGIN_MAX_AGE_MS;
}

function newerEntry<T extends { t: number }>(primary?: T, reserve?: T): T | undefined {
  if (!primary) return reserve;
  if (!reserve) return primary;
  return primary.t >= reserve.t ? primary : reserve;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function browserWindow(): Window | null {
  if (typeof globalThis.window === "undefined") return null;
  return globalThis.window;
}

function readCookieRaw(): string | null {
  const win = browserWindow();
  if (!win) return null;
  const prefix = `${ORIGIN_COOKIE_NAME}=`;
  for (const part of win.document.cookie.split(";")) {
    const item = part.trim();
    if (!item.startsWith(prefix)) continue;
    const raw = item.slice(prefix.length);
    if (!raw) return null;
    if (raw.startsWith("{")) return raw;
    try {
      return decodeURIComponent(raw);
    } catch {
      return null;
    }
  }
  return null;
}

function readLocalRaw(): string | null {
  const win = browserWindow();
  if (!win) return null;
  try {
    return win.localStorage.getItem(ORIGIN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeCookie(serialized: string | null): void {
  const win = browserWindow();
  if (!win) return;
  const attrs = originCookieAttributes({
    hostname: win.location.hostname,
    protocol: win.location.protocol,
    maxAgeSec: serialized == null ? 0 : ORIGIN_MAX_AGE_SEC,
  });
  const value = serialized == null ? "" : encodeURIComponent(serialized);
  win.document.cookie = `${ORIGIN_COOKIE_NAME}=${value}; ${attrs}`;
}

function writeLocal(serialized: string | null): void {
  const win = browserWindow();
  if (!win) return;
  try {
    if (serialized == null) win.localStorage.removeItem(ORIGIN_STORAGE_KEY);
    else win.localStorage.setItem(ORIGIN_STORAGE_KEY, serialized);
  } catch {
    // localStorage é só a reserva; o cookie segue valendo quando o browser aceita.
  }
}
