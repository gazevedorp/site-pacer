import { useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { getConsent, publishConsent, subscribeConsent, writeConsent } from "@/lib/attribution/consent";
import { captureOrigin, discardOrigin } from "@/lib/attribution/origin";
import { clearVisitorCookies, syncVisitorCookies } from "@/lib/attribution/visitorCookies";
import { cn } from "@/lib/utils";

/**
 * Faixa fixa embaixo. A direita fica livre para o botão "Baixe nosso app!"
 * (ícone no celular; ícone e o texto no desktop). Em /app esse botão não existe.
 */
export function CookieNotice() {
  const choice = useSyncExternalStore(subscribeConsent, getConsent, () => null);
  const { pathname, search } = useLocation();

  if (choice) return null;

  function accept() {
    const now = Date.now();
    writeConsent("accepted");
    captureOrigin(search, now);
    syncVisitorCookies(search, now);
    publishConsent();
  }

  function reject() {
    discardOrigin();
    clearVisitorCookies();
    writeConsent("rejected");
    publishConsent();
  }

  return (
    <div
      data-cookie-notice
      role="dialog"
      aria-label="Aviso de cookies"
      className={cn(
        "fixed bottom-0 left-0 z-40 border-t border-primary/40 bg-[#010205] px-4 py-3 shadow-[0_-8px_30px_rgba(0,0,0,0.35)] sm:px-6 sm:py-4",
        "pb-[max(0.75rem,env(safe-area-inset-bottom))]",
        pathname === "/app" ? "right-0" : "right-[6.5rem] sm:right-[7rem] md:right-[15rem]",
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-display text-sm font-bold leading-snug text-white">
          Usamos cookies para medir a visita e a matrícula.
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            data-cookie-reject
            onClick={reject}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-primary/70 px-4 font-display text-sm font-bold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Recusar
          </button>
          <button
            type="button"
            data-cookie-accept
            onClick={accept}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 font-display text-sm font-bold text-black shadow-lg shadow-primary/25 transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Aceitar
          </button>
        </div>
      </div>
    </div>
  );
}
