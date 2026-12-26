import { isCompletePhone } from "./phone-number";

/**
 * The WhatsApp chat with a stored phone, its message written when given, for
 * the web and the Staff app. wa.me takes the digits alone, code first: a
 * stored «+<code> <digits>» carries its own country (FIX-037), an older number
 * without one is Bolivian. Null when the phone is missing or unusable (finding
 * 114): name it instead of offering the button.
 */
export const whatsAppHref = (
  stored: string | null | undefined,
  message?: string,
): string | null => {
  if (stored == null || !isCompletePhone(stored)) return null;
  const digits = stored.replace(/\D/g, "");
  const withCountry =
    stored.trim().startsWith("+") || digits.startsWith("591") ? digits : `591${digits}`;
  const chat = `https://wa.me/${withCountry}`;
  return message === undefined ? chat : `${chat}?text=${encodeURIComponent(message)}`;
};
