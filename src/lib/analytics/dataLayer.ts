type DataLayerPayload = { event: string } & Record<string, unknown>;

function pushDataLayer(payload: DataLayerPayload): void {
  const win = window as Window & { dataLayer?: unknown[] };
  if (!Array.isArray(win.dataLayer)) win.dataLayer = [];
  win.dataLayer.push(payload);
}

export function trackViewAreaAluno(): void {
  pushDataLayer({ event: "view_area_aluno" });
}

export function trackSelectUnidade(input: {
  origem: "select" | "url";
  unidade_nome: string;
  unidade_id: number | null;
}): void {
  pushDataLayer({
    event: "select_unidade",
    origem: input.origem,
    unidade_nome: input.unidade_nome,
    ...(input.unidade_id != null ? { unidade_id: input.unidade_id } : {}),
  });
}

export function trackMatriculaClick(input: {
  unidade_nome: string;
  unidade_id: number | null;
}): void {
  pushDataLayer({
    event: "matricula_click",
    unidade_nome: input.unidade_nome,
    ...(input.unidade_id != null ? { unidade_id: input.unidade_id } : {}),
  });
}
