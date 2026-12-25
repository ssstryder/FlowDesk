import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import ptPT from "./locales/pt-PT.json";

export type AppLanguage = "pt-PT" | "en";

export const resolveLanguage = (setting: "auto" | AppLanguage, systemLocale: string): AppLanguage =>
  setting === "auto" ? (systemLocale.toLowerCase().startsWith("pt") ? "pt-PT" : "en") : setting;

void i18n.use(initReactI18next).init({
  resources: { "pt-PT": { translation: ptPT }, en: { translation: en } },
  lng: resolveLanguage("auto", typeof navigator === "undefined" ? "en" : navigator.language),
  fallbackLng: "en",
  supportedLngs: ["pt-PT", "en"],
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
