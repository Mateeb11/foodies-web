import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Locale } from "../api/types";
import { ar } from "./ar";
import { en, type MessageKey } from "./en";

const dictionaries = { en, ar };
const STORAGE_KEY = "foodies.locale";

function storedLocale(): Locale | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "ar" || v === "en" ? v : null;
  } catch {
    return null;
  }
}

function browserLocale(): Locale {
  return typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("ar") ? "ar" : "en";
}

function translate(locale: Locale, key: MessageKey, vars?: Record<string, string | number>): string {
  let text = dictionaries[locale][key] ?? en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, String(v));
  return text;
}

/** Human label for an allergen id (e.g. `tree_nut` → "Tree nuts" / "مكسرات"); unknown ids are prettified. */
export function allergenLabel(locale: Locale, id: string): string {
  const key = `allergen.${id}`;
  if (key in en) return translate(locale, key as MessageKey);
  return prettifyId(id);
}

/** `tree_nut` → "Tree nut". */
export function prettifyId(id: string): string {
  const words = id.replace(/[_-]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Arabic name when the UI is Arabic and one exists, else the English name. */
export function localName(locale: Locale, x: { name: string; name_ar?: string | null }): string {
  return locale === "ar" && x.name_ar ? x.name_ar : x.name;
}

/** Accepts a number or a numeric string (pydantic serialises Decimal as a string unless told otherwise). */
export function formatMoney(locale: Locale, amount: number | string): string {
  return moneyFormat[locale].format(Number(amount));
}
// Formatters are built once per locale: they run for every price and timestamp on screen.
const moneyFormat: Record<Locale, Intl.NumberFormat> = {
  en: new Intl.NumberFormat("en-SA", { style: "currency", currency: "SAR" }),
  ar: new Intl.NumberFormat("ar-SA", { style: "currency", currency: "SAR" }),
};
const relativeFormat = new Map<Locale, Intl.RelativeTimeFormat>();

export function formatDate(locale: Locale, iso: string): string {
  return new Date(iso).toLocaleString(locale === "ar" ? "ar-SA" : "en-GB", { dateStyle: "medium", timeStyle: "short" });
}

export function formatRelative(locale: Locale, iso: string): string {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  let rtf = relativeFormat.get(locale);
  if (!rtf) relativeFormat.set(locale, (rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" })));
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ["second", 60],
    ["minute", 60],
    ["hour", 24],
    ["day", 7],
    ["week", 4.35],
    ["month", 12],
    ["year", Infinity],
  ];
  let value = diff;
  for (const [unit, size] of steps) {
    if (Math.abs(value) < size) return rtf.format(Math.round(value), unit);
    value /= size;
  }
  return "";
}

interface I18n {
  locale: Locale;
  dir: "ltr" | "rtl";
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  setLocale: (locale: Locale) => void;
  money: (amount: number | string) => string;
}

const fallback: I18n = {
  locale: "en",
  dir: "ltr",
  t: (key, vars) => translate("en", key, vars),
  setLocale: () => {},
  money: (n) => formatMoney("en", n),
};

const I18nContext = createContext<I18n>(fallback);

/** `onChange` lets the app persist the choice to the profile (PATCH /me) without this module importing the API. */
export function I18nProvider({ children, onChange }: { children: ReactNode; onChange?: (locale: Locale) => void }) {
  const [locale, setLocaleState] = useState<Locale>(() => storedLocale() ?? browserLocale());

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  const setLocale = useCallback(
    (next: Locale) => {
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* private mode: keep it in memory */
      }
      setLocaleState(next);
      onChange?.(next);
    },
    [onChange],
  );

  const value = useMemo<I18n>(
    () => ({
      locale,
      dir: locale === "ar" ? "rtl" : "ltr",
      t: (key, vars) => translate(locale, key, vars),
      setLocale,
      money: (n) => formatMoney(locale, n),
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Applies the profile locale once, unless the user already picked one on this device. */
export function useAdoptProfileLocale(profileLocale: Locale | undefined) {
  const { setLocale } = useI18n();
  useEffect(() => {
    if (profileLocale && !storedLocale()) setLocale(profileLocale);
  }, [profileLocale, setLocale]);
}

/** English, left-to-right subtree (the admin console), whatever the user's chat language is. */
export function EnglishOnly({ children }: { children: ReactNode }) {
  return (
    <I18nContext.Provider value={fallback}>
      <div dir="ltr" lang="en">
        {children}
      </div>
    </I18nContext.Provider>
  );
}

export function useI18n(): I18n {
  return useContext(I18nContext);
}
