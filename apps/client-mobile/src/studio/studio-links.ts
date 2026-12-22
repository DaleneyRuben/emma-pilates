import { Linking } from "react-native";

/**
 * A WhatsApp chat with the studio: wa.me takes the E.164 digits without the
 * plus, and `text` is already written for her to send or change.
 */
export function whatsappUrl(phone: string, text?: string): string {
  const chat = `https://wa.me/${phone.replace(/\D/g, "")}`;
  return text === undefined ? chat : `${chat}?text=${encodeURIComponent(text)}`;
}

export function openLink(url: string): void {
  void Linking.openURL(url).catch(() => undefined);
}
