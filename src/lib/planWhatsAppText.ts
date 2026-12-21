/**
 * Texto base dos botões de plano no WhatsApp, antes do código invisível.
 * O CMS grava `whatsapp_text` vazio; `??` não troca `""`. O texto preenchido
 * no CMS continua valendo. Os quatro planos terrestres são reconhecidos pelo
 * slug ou pelo nome, sem acento e com espaços colapsados. "terrestre" no fim
 * entra no mesmo plano. Aquático, pilates, kids e os demais caem no fallback.
 */

const DIARIA = "Olá! Quero fazer a diária.";
const RECORRENTE = "Olá! Quero o plano Recorrente.";
const MES_AVULSO = "Olá! Quero o plano Mês Avulso.";
const SEMESTRAL = "Olá! Quero o plano Semestral.";

const PRESET_BY_IDENTITY: Record<string, string> = {
  diaria: DIARIA,
  "diaria terrestre": DIARIA,
  recorrente: RECORRENTE,
  "recorrente terrestre": RECORRENTE,
  "mes avulso": MES_AVULSO,
  "mes avulso terrestre": MES_AVULSO,
  semestral: SEMESTRAL,
  "semestral terrestre": SEMESTRAL,
};

export interface PlanWhatsAppSource {
  name: string;
  slug?: string | null;
  whatsappText?: string | null;
}

/** Minúsculas, sem acento, só letras e números, espaços únicos. */
function planIdentity(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function presetFor(value: string | null | undefined): string | undefined {
  if (!value?.trim()) return undefined;
  return PRESET_BY_IDENTITY[planIdentity(value)];
}

export function planWhatsAppText(plan: PlanWhatsAppSource): string {
  const custom = plan.whatsappText?.trim();
  if (custom) return custom;

  const preset = presetFor(plan.slug) ?? presetFor(plan.name);
  if (preset) return preset;

  const name = plan.name.trim();
  return name ? `Olá! Quero o plano ${name}.` : "Olá! Quero este plano.";
}
