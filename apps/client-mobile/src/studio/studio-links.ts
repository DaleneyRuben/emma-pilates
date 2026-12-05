import { Linking } from "react-native";

/** A WhatsApp chat with the studio: wa.me takes the E.164 digits without the plus. */
export function whatsappUrl(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}`;
}

export function openLink(url: string): void {
  void Linking.openURL(url).catch(() => undefined);
}
