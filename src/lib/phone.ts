/**
 * How phone numbers are sent to the backend.
 *   "e164"  -> +254712345678
 *   "intl"  -> 254712345678   (what WhatsApp senders such as whatsapp-web.js usually want)
 *   "local" -> 0712345678
 * Set this to whatever format your Django OTP / WhatsApp sender accepted when it worked.
 */
export const PHONE_FORMAT: "e164" | "intl" | "local" = "e164";

/** Returns 254XXXXXXXXX for any common Kenyan way of writing a number, or null if unrecognised. */
function toIntlDigits(input: string): string | null {
  const raw = input.replace(/[\s\-()+]/g, "");
  if (/^254\d{9}$/.test(raw)) return raw;
  if (/^0\d{9}$/.test(raw)) return `254${raw.slice(1)}`;
  if (/^[17]\d{8}$/.test(raw)) return `254${raw}`;
  return null;
}

export function normalizePhone(input: string): string {
  const intl = toIntlDigits(input);
  if (!intl) return input.replace(/[\s\-()]/g, "");
  if (PHONE_FORMAT === "intl") return intl;
  if (PHONE_FORMAT === "local") return `0${intl.slice(3)}`;
  return `+${intl}`;
}

export function maskPhone(phone: string | undefined | null): string {
  if (!phone) return "your phone";
  if (phone.length < 8) return phone;
  return `${phone.slice(0, 4)} ••• ••• ${phone.slice(-3)}`;
}