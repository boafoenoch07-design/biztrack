import { DateFormat, DEFAULT_SETTINGS, formatDate, readCachedSettings } from "./settings";

export function formatCurrency(amount: number, currencyOverride?: string): string {
  const currency =
    currencyOverride ??
    (typeof window !== "undefined" ? readCachedSettings().currency : DEFAULT_SETTINGS.currency);

  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);

  if (currency === "GHS") {
    const formatted = abs.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return sign + "GH\u20B5" + formatted;
  }

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    const formatted = abs.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return sign + currency + " " + formatted;
  }
}

export function formatDisplayDate(isoDate: string, formatOverride?: DateFormat): string {
  const fmt =
    formatOverride ??
    (typeof window !== "undefined" ? readCachedSettings().dateFormat : DEFAULT_SETTINGS.dateFormat);
  return formatDate(isoDate, fmt);
}
