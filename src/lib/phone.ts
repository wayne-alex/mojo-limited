/** Normalises Kenyan numbers to +254XXXXXXXXX. Leaves anything unrecognised untouched. */
export function normalizePhone(input: string): string {
  const raw = input.replace(/[\s\-()]/g, "");
  if (raw.startsWith("+")) return raw;
  if (/^254\d{9}$/.test(raw)) return `+${raw}`;
  if (/^0\d{9}$/.test(raw)) return `+254${raw.slice(1)}`;
  if (/^[17]\d{8}$/.test(raw)) return `+254${raw}`;
  return raw;
}

export function maskPhone(phone: string | undefined | null): string {
  if (!phone) return "your phone";
  if (phone.length < 8) return phone;
  return `${phone.slice(0, 4)} ••• ••• ${phone.slice(-3)}`;
}