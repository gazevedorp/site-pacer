import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { getConsent } from "@/lib/attribution/consent";
import { captureOrigin, notePendingOrigin } from "@/lib/attribution/origin";
import { syncVisitorCookies } from "@/lib/attribution/visitorCookies";

/** A origem pode chegar em qualquer página e ser usada depois na Área do Aluno. */
export function CaptureOrigin() {
  const { search } = useLocation();

  useLayoutEffect(() => {
    const now = Date.now();
    notePendingOrigin(search, now);
    if (getConsent() !== "accepted") return;
    captureOrigin(search, now);
    syncVisitorCookies(search, now);
  }, [search]);

  return null;
}
