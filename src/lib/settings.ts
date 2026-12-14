export type ThemePref = "system" | "light" | "dark";
export type TextSize = "default" | "large";
export type Environment = "personal" | "business";
export type DateFormat = "MDY" | "DMY" | "YMD";

export interface Settings {
  businessName: string;
  currency: string;
  defaultEnvironment: Environment;
  dateFormat: DateFormat;
  theme: ThemePref;
  textSize: TextSize;
  notifyBudget: boolean;
  notifyDue: boolean;
  notifyWeekly: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  businessName: "",
  currency: "GHS",
  defaultEnvironment: "personal",
  dateFormat: "DMY",
  theme: "system",
  textSize: "default",
  notifyBudget: true,
  notifyDue: true,
  notifyWeekly: false,
};

export const CURRENCIES: { code: string; label: string }[] = [
  { code: "GHS", label: "Ghanaian Cedi (GHS)" },
  { code: "USD", label: "US Dollar (USD)" },
  { code: "EUR", label: "Euro (EUR)" },
  { code: "GBP", label: "British Pound (GBP)" },
  { code: "NGN", label: "Nigerian Naira (NGN)" },
  { code: "KES", label: "Kenyan Shilling (KES)" },
  { code: "ZAR", label: "South African Rand (ZAR)" },
  { code: "CAD", label: "Canadian Dollar (CAD)" },
  { code: "AUD", label: "Australian Dollar (AUD)" },
  { code: "JPY", label: "Japanese Yen (JPY)" },
  { code: "INR", label: "Indian Rupee (INR)" },
  { code: "BRL", label: "Brazilian Real (BRL)" },
  { code: "MXN", label: "Mexican Peso (MXN)" },
  { code: "ISK", label: "Icelandic KrÃ³na (ISK)" },
];

export const STORAGE_KEY = "biztrack:settings";

export function parseSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
    typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
  const bool = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);

  return {
    businessName:
      typeof r.businessName === "string" ? r.businessName.slice(0, 80) : DEFAULT_SETTINGS.businessName,
    currency: pick(
      r.currency,
      CURRENCIES.map((c) => c.code),
      DEFAULT_SETTINGS.currency,
    ),
    defaultEnvironment: pick(r.defaultEnvironment, ["personal", "business"] as const, DEFAULT_SETTINGS.defaultEnvironment),
    dateFormat: pick(r.dateFormat, ["MDY", "DMY", "YMD"] as const, DEFAULT_SETTINGS.dateFormat),
    theme: pick(r.theme, ["system", "light", "dark"] as const, DEFAULT_SETTINGS.theme),
    textSize: pick(r.textSize, ["default", "large"] as const, DEFAULT_SETTINGS.textSize),
    notifyBudget: bool(r.notifyBudget, DEFAULT_SETTINGS.notifyBudget),
    notifyDue: bool(r.notifyDue, DEFAULT_SETTINGS.notifyDue),
    notifyWeekly: bool(r.notifyWeekly, DEFAULT_SETTINGS.notifyWeekly),
  };
}

export function readCachedSettings(): Settings {
  try {
    return parseSettings(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}"));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function cacheSettings(s: Settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
  }
}

export function applyAppearance(s: Pick<Settings, "theme" | "textSize">) {
  const root = document.documentElement;
  const dark =
    s.theme === "dark" ||
    (s.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
  root.style.fontSize = s.textSize === "large" ? "112.5%" : "";
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
  } catch {
    return currency + " " + amount.toFixed(2);
  }
}

export function formatDate(iso: string, format: DateFormat): string {
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  if (format === "DMY") return d + "/" + m + "/" + y;
  if (format === "YMD") return y + "-" + m + "-" + d;
  return m + "/" + d + "/" + y;
}

export const THEME_INIT_SCRIPT =
  "(function(){try{var s=JSON.parse(localStorage.getItem(" +
  JSON.stringify(STORAGE_KEY) +
  ')||"{}");var t=s.theme||"system";var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;if(d){r.classList.add("dark");r.style.colorScheme="dark";}if(s.textSize==="large"){r.style.fontSize="112.5%";}}catch(e){}})();';
