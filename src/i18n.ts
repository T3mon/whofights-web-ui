import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import en from "./locales/en/translation.json";
import { hasDateLocale, loadDateLocale } from "./dateLocale";

// English is bundled eagerly as the instant fallback; other languages are
// code-split into separate JSON chunks and loaded only when active.
const LOCALE_LOADERS: Record<string, () => Promise<{ default: Record<string, unknown> }>> = {
  es: () => import("./locales/es/translation.json"),
  pt: () => import("./locales/pt/translation.json"),
  fr: () => import("./locales/fr/translation.json"),
  ru: () => import("./locales/ru/translation.json"),
  uk: () => import("./locales/uk/translation.json"),
  zh: () => import("./locales/zh/translation.json"),
  ar: () => import("./locales/ar/translation.json"),
};

async function ensureLanguageLoaded(language: string) {
  const code = language.split("-")[0] ?? "en";
  const loader = LOCALE_LOADERS[code];
  if (!loader) return;

  const needsBundle = !i18n.hasResourceBundle(code, "translation");
  const needsDateLocale = !hasDateLocale(code);
  if (!needsBundle && !needsDateLocale) return;

  const [bundle] = await Promise.all([
    needsBundle ? loader() : Promise.resolve(null),
    needsDateLocale ? loadDateLocale(code) : Promise.resolve(null),
  ]);

  if (bundle) {
    i18n.addResourceBundle(code, "translation", bundle.default, true, true);
  }
  // Notify react-i18next consumers once both translations and date-fns locale are ready.
  i18n.emit("languageChanged", i18n.language);
}

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
    },
    partialBundledLanguages: true,
    fallbackLng: "en",
    supportedLngs: ["en", "es", "pt", "fr", "ru", "uk", "zh", "ar"],
    nonExplicitSupportedLngs: true,
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: "whofights.language",
      caches: ["localStorage"],
    },
  })
  .then(() => ensureLanguageLoaded(i18n.language));

i18n.on("languageChanged", (lng) => {
  void ensureLanguageLoaded(lng);
});

export default i18n;
