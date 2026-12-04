import { useState } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { CmsEmpty, CmsLoading } from "@/components/shared/CmsStates";
import { useUnidadesMatricula } from "@/hooks/cms/useUnidadesMatricula";
import { cn } from "@/lib/utils";

const selectClass =
  "min-h-11 w-full cursor-pointer appearance-none rounded-xl border border-border bg-white py-3 pl-4 pr-11 text-base text-foreground transition-all duration-200 hover:border-primary/40 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-50";

export function StudentAreaMatricula() {
  const { data: unidades, isLoading, error, refetch } = useUnidadesMatricula();
  const [selectedId, setSelectedId] = useState("");

  const selected = unidades.find((unidade) => unidade.id === selectedId) ?? null;

  return (
    <section
      aria-labelledby="matricula-heading"
      className="container mx-auto px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8"
    >
      <div className="mx-auto max-w-xl rounded-2xl border border-border bg-white px-5 py-8 shadow-sm sm:px-8 sm:py-10">
        <h2
          id="matricula-heading"
          className="text-display text-fluid-lg text-balance text-center leading-tight text-foreground"
        >
          {isLoading || error || unidades.length === 0 ? (
            "Em qual unidade você quer treinar?"
          ) : (
            <label htmlFor="unidade-matricula">
              Em qual unidade você quer treinar?
            </label>
          )}
        </h2>

        {isLoading ? (
          <CmsLoading className="py-10" />
        ) : error ? (
          <div className="mt-8 flex flex-col items-center gap-4 text-center" role="alert">
            <p className="max-w-sm text-sm text-muted-foreground">
              Não foi possível carregar as unidades. Tente novamente em instantes.
            </p>
            <Button type="button" variant="outline" size="sm" onClick={refetch}>
              Tentar novamente
            </Button>
          </div>
        ) : unidades.length === 0 ? (
          <CmsEmpty
            className="py-8"
            message="Nenhuma unidade disponível para matrícula no momento."
          />
        ) : (
          <form
            className="mt-8 flex flex-col gap-5"
            onSubmit={(event) => event.preventDefault()}
          >
            <div className="relative">
              <select
                id="unidade-matricula"
                name="unidade"
                value={selected ? selected.id : ""}
                onChange={(event) => setSelectedId(event.target.value)}
                className={selectClass}
                aria-required="true"
                aria-describedby="unidade-matricula-ajuda"
              >
                <option value="">Selecione a unidade</option>
                {unidades.map((unidade) => (
                  <option key={unidade.id} value={unidade.id}>
                    {unidade.nome}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
            </div>

            <p
              id="unidade-matricula-ajuda"
              className="text-center text-sm text-muted-foreground"
            >
              {selected
                ? `A matrícula de ${selected.nome} abre em uma nova aba.`
                : "Escolha a unidade para liberar o botão de matrícula."}
            </p>

            {selected ? (
              <a
                href={selected.urlEvo}
                target="_blank"
                rel="noopener noreferrer"
                aria-describedby="unidade-matricula-ajuda"
                className={cn(buttonVariants({ size: "lg" }), "min-h-11 w-full")}
              >
                Faça sua matrícula
                <ExternalLink className="h-4 w-4" aria-hidden />
                <span className="sr-only"> (abre em uma nova aba)</span>
              </a>
            ) : (
              <button
                type="button"
                disabled
                aria-disabled="true"
                aria-describedby="unidade-matricula-ajuda"
                className={cn(buttonVariants({ size: "lg" }), "min-h-11 w-full")}
              >
                Faça sua matrícula
              </button>
            )}
          </form>
        )}
      </div>
    </section>
  );
}
