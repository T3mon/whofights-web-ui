import { enUS } from "date-fns/locale/en-US";
import { format } from "date-fns";
import type { Locale } from "date-fns";

// Subpath imports avoid pulling all 90+ date-fns locales via the barrel index.
// Non-English locales are loaded on demand when selected or detected.
const DATE_LOCALE_LOADERS: Record<string, () => Promise<Locale>> = {
  es: () => import("date-fns/locale/es").then((m) => m.es),
  fr: () => import("date-fns/locale/fr").then((m) => m.fr),
  pt: () => import("date-fns/locale/pt-BR").then((m) => m.ptBR),
  ru: () => import("date-fns/locale/ru").then((m) => m.ru),
  uk: () => import("date-fns/locale/uk").then((m) => m.uk),
  zh: () => import("date-fns/locale/zh-CN").then((m) => m.zhCN),
  ar: () => import("date-fns/locale/ar").then((m) => m.ar),
};

const loadedLocales: Record<string, Locale> = { en: enUS };
const weekdayCache = new WeakMap<Locale, string[]>();

function baseLanguage(language: string): string {
  return language.split("-")[0] ?? "en";
}

export function hasDateLocale(language: string): boolean {
  return Boolean(loadedLocales[baseLanguage(language)]);
}

export async function loadDateLocale(language: string): Promise<Locale> {
  const code = baseLanguage(language);
  if (loadedLocales[code]) return loadedLocales[code];
  const loader = DATE_LOCALE_LOADERS[code];
  if (!loader) return enUS;
  const locale = await loader();
  loadedLocales[code] = locale;
  return locale;
}

export function getDateLocale(language: string): Locale {
  return loadedLocales[language] ?? loadedLocales[baseLanguage(language)] ?? enUS;
}

export function getWeekdayLabels(locale: Locale): string[] {
  const cached = weekdayCache.get(locale);
  if (cached) return cached;

  const short = Array.from({ length: 7 }, (_, d) => format(new Date(2000, 0, 2 + d), "EEEEEE", { locale }));
  const labels = short.some((label) => label.length > 3)
    ? Array.from({ length: 7 }, (_, d) => format(new Date(2000, 0, 2 + d), "EEEEE", { locale }))
    : short;
  weekdayCache.set(locale, labels);
  return labels;
}
