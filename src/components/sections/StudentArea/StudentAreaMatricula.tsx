import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { ChevronDown, ExternalLink } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { CmsEmpty, CmsLoading } from "@/components/shared/CmsStates";
import { useUnidadesMatricula } from "@/hooks/cms/useUnidadesMatricula";
import { trackMatriculaClick, trackSelectUnidade } from "@/lib/analytics/dataLayer";
import { getConsent, subscribeConsent } from "@/lib/attribution/consent";
import { appendMatriculaQuery, resolveOrigin } from "@/lib/attribution/origin";
import { ensureVisitorId, readFbc, readFbp, readVisitorId } from "@/lib/attribution/visitorCookies";
import { filialNumeroFromUrlEvo, parseUnidadeParam } from "@/lib/evo/filialNumero";
import { createId } from "@/lib/randomId";
import { cn } from "@/lib/utils";

const selectClass =
  "min-h-11 w-full cursor-pointer appearance-none rounded-xl border border-border bg-white py-3 pl-4 pr-11 text-base text-foreground transition-all duration-200 hover:border-primary/40 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-50";

export function StudentAreaMatricula() {
  const { search } = useLocation();
  const consent = useSyncExternalStore(subscribeConsent, getConsent, () => null);
  const { data: unidades, isLoading, error, refetch } = useUnidadesMatricula();
  const unidadeParam = parseUnidadeParam(new URLSearchParams(search).get("unidade"));
  const [trackedParam, setTrackedParam] = useState(unidadeParam);
  const [manualId, setManualId] = useState<string | null>(null);
  const reportedUrlKey = useRef<string | null>(null);
  const gesture = useRef<{ id: string; fired: boolean } | null>(null);
  const gestureUnitId = useRef<string | null>(null);

  if (trackedParam !== unidadeParam) {
    setTrackedParam(unidadeParam);
    setManualId(null);
  }

  const selectedFromUrl =
    unidadeParam == null
      ? null
      : (unidades.find((unidade) => filialNumeroFromUrlEvo(unidade.urlEvo) === unidadeParam) ??
        null);

  const selected =
    manualId === null
      ? selectedFromUrl
      : (unidades.find((unidade) => unidade.id === manualId) ?? null);

  const selectedUnitId = selected?.id ?? null;
  if (gestureUnitId.current !== selectedUnitId) {
    gestureUnitId.current = selectedUnitId;
    gesture.current = null;
  }

  function hrefFor(mid: string | undefined, ensureVisitor: boolean): string {
    if (!selected) return "";
    const allowed = consent === "accepted";
    return appendMatriculaQuery(selected.urlEvo, allowed ? resolveOrigin(search) : {}, {
      pvid: allowed ? (ensureVisitor ? ensureVisitorId() : readVisitorId()) : null,
      mid,
      fbc: allowed ? readFbc() : null,
      fbp: allowed ? readFbp() : null,
    });
  }

  function prepareMatricula(anchor: HTMLAnchorElement): void {
    const current = gesture.current;
    if (current && !current.fired) {
      anchor.href = hrefFor(current.id, true);
      return;
    }
    const id = createId();
    gesture.current = { id, fired: false };
    anchor.href = hrefFor(id, true);
  }

  function commitMatricula(anchor: HTMLAnchorElement): void {
    if (!selected) return;
    const current = gesture.current;
    if (current?.fired && anchor.href.includes(`mid=${encodeURIComponent(current.id)}`)) return;
    const id = current && !current.fired ? current.id : createId();
    gesture.current = { id, fired: true };
    anchor.href = hrefFor(id, true);
    trackMatriculaClick({
      unidade_nome: selected.nome,
      unidade_id: filialNumeroFromUrlEvo(selected.urlEvo),
      event_id: id,
    });
  }

  const urlUnidadeId = selectedFromUrl?.id ?? null;
  const urlUnidadeNome = selectedFromUrl?.nome ?? null;
  const urlFilial = selectedFromUrl ? filialNumeroFromUrlEvo(selectedFromUrl.urlEvo) : null;

  useEffect(() => {
    if (isLoading || error) return;
    if (unidadeParam == null || urlUnidadeId == null || urlUnidadeNome == null) return;
    const key = `${unidadeParam}:${urlUnidadeId}`;
    if (reportedUrlKey.current === key) return;
    reportedUrlKey.current = key;
    trackSelectUnidade({
      origem: "url",
      unidade_id: urlFilial,
      unidade_nome: urlUnidadeNome,
    });
  }, [error, isLoading, unidadeParam, urlFilial, urlUnidadeId, urlUnidadeNome]);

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
                onChange={(event) => {
                  const id = event.target.value;
                  setManualId(id);
                  if (!id) return;
                  const unidade = unidades.find((item) => item.id === id);
                  if (!unidade) return;
                  trackSelectUnidade({
                    origem: "select",
                    unidade_id: filialNumeroFromUrlEvo(unidade.urlEvo),
                    unidade_nome: unidade.nome,
                  });
                }}
                className={selectClass}
                aria-required="true"
                aria-describedby={selected ? "unidade-matricula-ajuda" : undefined}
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

            {selected ? (
              <p
                id="unidade-matricula-ajuda"
                className="text-center text-sm text-muted-foreground"
              >
                A matrícula de {selected.nome} abre em uma nova aba.
              </p>
            ) : null}

            {selected ? (
              <a
                href={hrefFor(undefined, false)}
                target="_blank"
                rel="noopener noreferrer"
                aria-describedby="unidade-matricula-ajuda"
                className={cn(buttonVariants({ size: "lg" }), "min-h-11 w-full")}
                onPointerDown={(event) => {
                  if (event.button > 2) return;
                  prepareMatricula(event.currentTarget);
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" || event.repeat) return;
                  if (gesture.current?.fired) gesture.current = null;
                  commitMatricula(event.currentTarget);
                }}
                onClick={(event) => {
                  if (event.button !== 0) return;
                  commitMatricula(event.currentTarget);
                }}
                onAuxClick={(event) => {
                  if (event.button !== 1) return;
                  commitMatricula(event.currentTarget);
                }}
                onContextMenu={(event) => {
                  commitMatricula(event.currentTarget);
                }}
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
