import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { captureOrigin } from "@/lib/attribution/origin";
import { syncVisitorCookies } from "@/lib/attribution/visitorCookies";

/** A origem pode chegar em qualquer página e ser usada depois na Área do Aluno. */
export function CaptureOrigin() {
  const { search } = useLocation();

  useLayoutEffect(() => {
    const now = Date.now();
    syncVisitorCookies(search, now);
    captureOrigin(search, now);
  }, [search]);

  return null;
}
