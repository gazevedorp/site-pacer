import { linkWhatsApp } from "@/lib/whatsapp";
import type { Personal } from "@/types/cms";

export const TRAINER_WHATSAPP_TEXT =
  "Olá! Gostaria de saber mais sobre seus serviços como personal na Pacer Academia.";

export function getTrainerWhatsAppLink(trainer: Personal): string {
  return linkWhatsApp(TRAINER_WHATSAPP_TEXT, trainer.contact.whatsapp);
}
