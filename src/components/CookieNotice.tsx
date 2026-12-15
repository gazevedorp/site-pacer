import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { getConsent, publishConsent, subscribeConsent, writeConsent } from "@/lib/attribution/consent";
import { captureOrigin, discardOrigin } from "@/lib/attribution/origin";
import { clearVisitorCookies, syncVisitorCookies } from "@/lib/attribution/visitorCookies";

/** Faixa na largura toda. O botão do app fica oculto enquanto ela está aberta. */
export function CookieNotice() {
  const choice = useSyncExternalStore(subscribeConsent, getConsent, () => null);
  const { search } = useLocation();
  const barRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) {
      document.documentElement.style.removeProperty("--cookie-notice-height");
      return;
    }
    const apply = () => {
      document.documentElement.style.setProperty("--cookie-notice-height", `${el.offsetHeight}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--cookie-notice-height");
    };
  }, [choice]);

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
      ref={barRef}
      data-cookie-notice
      role="dialog"
      aria-label="Aviso de cookies"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-primary/40 bg-[#010205] px-3 py-3 shadow-[0_-8px_30px_rgba(0,0,0,0.35)] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-4"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-8">
        <p className="min-w-0 text-sm leading-relaxed text-white/90 md:flex-1">
          Usamos cookies para melhorar sua experiência de navegação. Você pode aceitar ou recusar o uso de cookies.
        </p>
        <div className="mx-auto grid w-full max-w-xs grid-cols-2 gap-2 md:mx-0 md:flex md:w-auto md:max-w-none md:shrink-0">
          <button
            type="button"
            data-cookie-reject
            onClick={reject}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-primary/70 px-3 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:w-auto md:min-w-32 md:px-5"
          >
            Recusar
          </button>
          <button
            type="button"
            data-cookie-accept
            onClick={accept}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-primary px-3 text-sm font-semibold text-black shadow-lg shadow-primary/25 transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:w-auto md:min-w-32 md:px-5"
          >
            Aceitar
          </button>
        </div>
      </div>
    </div>
  );
}
