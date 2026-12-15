/** Número da filial em `url_evo`, no trecho `/PACER/<n>/`. Não usa ordem, id nem slug. */
const PACER_FILIAL = /\/PACER\/(\d+)\//;

export function filialNumeroFromUrlEvo(urlEvo: string): number | null {
  const match = PACER_FILIAL.exec(urlEvo);
  if (!match?.[1]) return null;
  const numero = Number(match[1]);
  return Number.isSafeInteger(numero) ? numero : null;
}

/** `?unidade=<n>` só quando o valor inteiro é o número da filial. */
export function parseUnidadeParam(value: string | null | undefined): number | null {
  if (value == null) return null;
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const numero = Number(trimmed);
  return Number.isSafeInteger(numero) ? numero : null;
}
