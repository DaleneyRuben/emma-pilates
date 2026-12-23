// The Staff app opens the same chat (FIX-037).
export { whatsAppHref } from "@pilates/phone-number";

export const clientas = (count: number): string =>
  `${count} ${count === 1 ? "clienta" : "clientas"}`;
