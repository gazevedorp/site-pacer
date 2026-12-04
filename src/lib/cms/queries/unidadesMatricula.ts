import { mapUnidadesMatriculaPublicas } from "@/lib/cms/mappers/unidadeMatricula";
import { supabase } from "@/lib/supabase/client";
import type { UnidadeMatricula } from "@/types/cms";

export async function fetchUnidadesMatricula(): Promise<UnidadeMatricula[]> {
  const { data, error } = await supabase
    .from("unidades_matricula")
    .select("id, nome, url_evo, ordem, ativo, excluido_em")
    .eq("ativo", true)
    .is("excluido_em", null)
    .neq("url_evo", "")
    .order("ordem", { ascending: true })
    .order("nome", { ascending: true });

  if (error) throw new Error(error.message);

  return mapUnidadesMatriculaPublicas(data ?? []);
}
