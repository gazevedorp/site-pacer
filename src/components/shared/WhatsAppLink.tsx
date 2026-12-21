import {
  forwardRef,
  useMemo,
  type AnchorHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import {
  CENTRAL_WHATSAPP,
  clearFiredWhatsAppGesture,
  commitWhatsAppLink,
  linkWhatsApp,
  prepareWhatsAppLink,
} from "@/lib/whatsapp";

export interface WhatsAppLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  textoBase: string;
  phone?: string;
}

export interface WhatsAppAnchorProps {
  href: string;
  target: "_blank";
  rel: "noopener noreferrer";
  onPointerDown: (event: PointerEvent<HTMLAnchorElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLAnchorElement>) => void;
  onClick: (event: MouseEvent<HTMLAnchorElement>) => void;
  onAuxClick: (event: MouseEvent<HTMLAnchorElement>) => void;
  onContextMenu: (event: MouseEvent<HTMLAnchorElement>) => void;
}

/**
 * Href inicial válido (com um código) e, a cada gesto, um código novo no href
 * antes do GTM ler o click — o mesmo momento em que a matrícula grava o `mid`.
 */
export function useWhatsAppAnchor(
  textoBase: string,
  phone = CENTRAL_WHATSAPP
): WhatsAppAnchorProps {
  const href = useMemo(() => linkWhatsApp(textoBase, phone), [textoBase, phone]);

  return {
    href,
    target: "_blank",
    rel: "noopener noreferrer",
    onPointerDown: (event) => {
      if (event.button > 2) return;
      event.currentTarget.href = prepareWhatsAppLink(event.currentTarget, textoBase, phone);
    },
    onKeyDown: (event) => {
      if (event.key !== "Enter" || event.repeat) return;
      clearFiredWhatsAppGesture(event.currentTarget);
      event.currentTarget.href = commitWhatsAppLink(event.currentTarget, textoBase, phone);
    },
    onClick: (event) => {
      if (event.button !== 0) return;
      event.currentTarget.href = commitWhatsAppLink(event.currentTarget, textoBase, phone);
    },
    onAuxClick: (event) => {
      if (event.button !== 1) return;
      event.currentTarget.href = commitWhatsAppLink(event.currentTarget, textoBase, phone);
    },
    onContextMenu: (event) => {
      event.currentTarget.href = commitWhatsAppLink(event.currentTarget, textoBase, phone);
    },
  };
}

export const WhatsAppLink = forwardRef<HTMLAnchorElement, WhatsAppLinkProps>(
  function WhatsAppLink(
    {
      textoBase,
      phone = CENTRAL_WHATSAPP,
      onClick,
      onPointerDown,
      onKeyDown,
      onAuxClick,
      onContextMenu,
      target = "_blank",
      rel = "noopener noreferrer",
      ...rest
    },
    ref
  ) {
    const wa = useWhatsAppAnchor(textoBase, phone);

    return (
      <a
        {...rest}
        ref={ref}
        href={wa.href}
        target={target}
        rel={rel}
        onPointerDown={(event) => {
          wa.onPointerDown(event);
          onPointerDown?.(event);
        }}
        onKeyDown={(event) => {
          wa.onKeyDown(event);
          onKeyDown?.(event);
        }}
        onClick={(event) => {
          wa.onClick(event);
          onClick?.(event);
        }}
        onAuxClick={(event) => {
          wa.onAuxClick(event);
          onAuxClick?.(event);
        }}
        onContextMenu={(event) => {
          wa.onContextMenu(event);
          onContextMenu?.(event);
        }}
      />
    );
  }
);
