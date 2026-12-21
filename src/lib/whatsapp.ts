export const CENTRAL_WHATSAPP = "5516957820040";

/** Texto dos links de WhatsApp que hoje abrem sem mensagem pré-preenchida. */
export const WHATSAPP_SITE_TEXT = "Olá! Vim pelo site.";

const CODIGO_ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Converts formatted BR numbers like (16) 99191-9191 to wa.me format (5516991919191). */
export function normalizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return CENTRAL_WHATSAPP;

  if (digits.startsWith("55") && digits.length >= 12) {
    return digits;
  }

  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }

  return digits;
}

export function buildWhatsAppLink(
  text: string,
  number = CENTRAL_WHATSAPP
): string {
  return `https://wa.me/${normalizeWhatsAppNumber(number)}?text=${encodeURIComponent(text)}`;
}

export function codigoAtendimento(): string {
  const abc = CODIGO_ALFABETO;
  const r = crypto.getRandomValues(new Uint8Array(5));
  return Array.from(r, (n) => abc[n % abc.length]).join("");
}

export function linkWhatsApp(textoBase: string, phone = CENTRAL_WHATSAPP): string {
  const base = textoBase.trim();
  const texto = base
    ? `${base}\n\nCódigo: ${codigoAtendimento()}`
    : `Código: ${codigoAtendimento()}`;
  return buildWhatsAppLink(texto, phone);
}

type WhatsAppGesture = { href: string; textoBase: string; phone: string };

const gestures = new WeakMap<HTMLAnchorElement, WhatsAppGesture>();

function pendingGesture(
  anchor: HTMLAnchorElement,
  textoBase: string,
  phone: string
): WhatsAppGesture | undefined {
  const current = gestures.get(anchor);
  if (!current || current.textoBase !== textoBase || current.phone !== phone) return undefined;
  return current;
}

/** Grava o href no pointerdown, antes do click que o GTM lê. Reusa o código do gesto ainda não consumido. */
export function prepareWhatsAppLink(
  anchor: HTMLAnchorElement,
  textoBase: string,
  phone = CENTRAL_WHATSAPP
): string {
  const current = pendingGesture(anchor, textoBase, phone);
  if (current) {
    anchor.href = current.href;
    return current.href;
  }
  const href = linkWhatsApp(textoBase, phone);
  gestures.set(anchor, { href, textoBase, phone });
  anchor.href = href;
  return href;
}

/** Consome o código do gesto. O clique seguinte, mesmo sem pointerdown, gera outro. */
export function commitWhatsAppLink(
  anchor: HTMLAnchorElement,
  textoBase: string,
  phone = CENTRAL_WHATSAPP
): string {
  const current = pendingGesture(anchor, textoBase, phone);
  const href = current ? current.href : linkWhatsApp(textoBase, phone);
  gestures.delete(anchor);
  anchor.href = href;
  return href;
}

export function buildTelLink(raw: string): string {
  return `tel:+${normalizeWhatsAppNumber(raw)}`;
}
