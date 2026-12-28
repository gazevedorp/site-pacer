import { trackWhatsAppCodigo } from "@/lib/analytics/dataLayer";

export const CENTRAL_WHATSAPP = "5516957820040";

/** Texto dos links de WhatsApp que hoje abrem sem mensagem pré-preenchida. */
export const WHATSAPP_SITE_TEXT = "Olá! Vim pelo site.";

const CODIGO_ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODIGO_INVISIVEL = ["\u200B", "\u200C", "\u200D", "\u2060"] as const;
const CODIGO_SEPARADOR = "\u2063";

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

/**
 * Código de 5 caracteres. No iPhone/iPad/Mac o WhatsApp apaga as marcas
 * invisíveis, então o código vai visível no fim (`\n\nCódigo: XXXXX`).
 * Nos demais dispositivos (e sem `navigator`) permanece `\u2063`…`\u2063`.
 */
export function codigoInvisivel(): { cod: string; texto: string } {
  const r = crypto.getRandomValues(new Uint8Array(5));
  const cod = Array.from(r, (n) => CODIGO_ALFABETO[n % CODIGO_ALFABETO.length]);
  if (
    typeof navigator !== "undefined" &&
    /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)
  ) {
    return { cod: cod.join(""), texto: "\n\nCódigo: " + cod.join("") };
  }
  const marcas = cod
    .map((c) => {
      const i = CODIGO_ALFABETO.indexOf(c);
      return (
        CODIGO_INVISIVEL[(i >> 4) & 3] +
        CODIGO_INVISIVEL[(i >> 2) & 3] +
        CODIGO_INVISIVEL[i & 3]
      );
    })
    .join("");
  return { cod: cod.join(""), texto: CODIGO_SEPARADOR + marcas + CODIGO_SEPARADOR };
}

type WhatsAppGesture = { href: string; cod: string; textoBase: string; phone: string };

function createWhatsAppGesture(textoBase: string, phone: string): WhatsAppGesture {
  const { cod, texto } = codigoInvisivel();
  const base = textoBase.trim();
  const sufixo = base === "" && texto.startsWith("\n\n") ? texto.slice(2) : texto;
  return {
    href: buildWhatsAppLink(base + sufixo, phone),
    cod,
    textoBase,
    phone,
  };
}

/** Href válido com o código de atendimento no fim do texto. Não envia nada ao dataLayer. */
export function linkWhatsApp(textoBase: string, phone = CENTRAL_WHATSAPP): string {
  return createWhatsAppGesture(textoBase, phone).href;
}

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

/**
 * Grava `{ href, cod }` no pointerdown, antes do click que o GTM lê.
 * Não envia o dataLayer. Reusa o código do gesto ainda não consumido.
 */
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
  const next = createWhatsAppGesture(textoBase, phone);
  gestures.set(anchor, next);
  anchor.href = next.href;
  return next.href;
}

/**
 * Confirma o href do gesto e dispara `whatsapp_codigo` uma vez, com o mesmo `cod`,
 * antes do GTM ler o clique. O clique seguinte gera outro código.
 */
export function commitWhatsAppLink(
  anchor: HTMLAnchorElement,
  textoBase: string,
  phone = CENTRAL_WHATSAPP
): string {
  const current = pendingGesture(anchor, textoBase, phone);
  const next = current ?? createWhatsAppGesture(textoBase, phone);
  anchor.href = next.href;
  trackWhatsAppCodigo(next.cod);
  gestures.delete(anchor);
  return next.href;
}

export function buildTelLink(raw: string): string {
  return `tel:+${normalizeWhatsAppNumber(raw)}`;
}
