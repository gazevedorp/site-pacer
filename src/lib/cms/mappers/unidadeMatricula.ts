import type { UnidadeMatriculaRow } from "@/lib/supabase/types";
import type { UnidadeMatricula } from "@/types/cms";

type UnidadeMatriculaPublicRow = Pick<
  UnidadeMatriculaRow,
  "id" | "nome" | "url_evo" | "ordem" | "ativo" | "excluido_em"
>;

/**
 * Lista pública da Área do aluno: ativa, não excluída e com link https.
 * `urlEvo` copia `url_evo` sem decode nem re-encode (%5BBAR%5D, %5BEQUAL%5D, %5BPLUS%5D).
 */
export function mapUnidadesMatriculaPublicas(
  rows: UnidadeMatriculaPublicRow[]
): UnidadeMatricula[] {
  return rows
    .filter(isUnidadeMatriculaPublica)
    .map((row) => ({
      id: row.id,
      nome: row.nome,
      urlEvo: row.url_evo,
      ordem: row.ordem,
    }))
    .sort(
      (a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, "pt-BR")
    );
}

function isUnidadeMatriculaPublica(row: UnidadeMatriculaPublicRow): boolean {
  return (
    row.ativo === true &&
    row.excluido_em == null &&
    row.url_evo.startsWith("https://")
  );
}
