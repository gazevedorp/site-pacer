import { createId } from "@/lib/randomId";

type DataLayerPayload = { event: string; event_id: string } & Record<string, unknown>;

function ensureDataLayer(): unknown[] {
  const win = window as Window & { dataLayer?: unknown[] };
  if (!Array.isArray(win.dataLayer)) win.dataLayer = [];
  return win.dataLayer;
}

function pushDataLayer(payload: DataLayerPayload): void {
  ensureDataLayer().push(payload);
}

/** Código de atendimento gravado no href do clique no WhatsApp. */
export function trackWhatsAppCodigo(codigoAtendimento: string): void {
  ensureDataLayer().push({
    event: "whatsapp_codigo",
    codigo_atendimento: codigoAtendimento,
  });
}

export function trackViewAreaAluno(): void {
  pushDataLayer({ event: "view_area_aluno", event_id: createId() });
}

export function trackSelectUnidade(input: {
  origem: "select" | "url";
  unidade_nome: string;
  unidade_id: number | null;
}): void {
  pushDataLayer({
    event: "select_unidade",
    event_id: createId(),
    origem: input.origem,
    unidade_nome: input.unidade_nome,
    ...(input.unidade_id != null ? { unidade_id: input.unidade_id } : {}),
  });
}

export function trackMatriculaClick(input: {
  unidade_nome: string;
  unidade_id: number | null;
  event_id: string;
}): void {
  pushDataLayer({
    event: "matricula_click",
    event_id: input.event_id,
    unidade_nome: input.unidade_nome,
    ...(input.unidade_id != null ? { unidade_id: input.unidade_id } : {}),
  });
}
