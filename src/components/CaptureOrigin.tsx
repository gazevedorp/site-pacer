import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { captureOrigin } from "@/lib/attribution/origin";

/** A origem pode chegar em qualquer página e ser usada depois na Área do Aluno. */
export function CaptureOrigin() {
  const { search } = useLocation();

  useLayoutEffect(() => {
    captureOrigin(search);
  }, [search]);

  return null;
}
