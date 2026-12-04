import { useSupabaseQuery } from "@/hooks/cms/useSupabaseQuery";
import { fetchUnidadesMatricula } from "@/lib/cms/queries/unidadesMatricula";
import type { UnidadeMatricula } from "@/types/cms";

export function useUnidadesMatricula() {
  return useSupabaseQuery<UnidadeMatricula[]>(fetchUnidadesMatricula, [], []);
}
