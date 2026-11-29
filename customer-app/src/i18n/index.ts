import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import { getLanguageOption, type LanguageOption } from './languages';
import en from './locales/en.json';

const localeModules = import.meta.glob<{ default: Record<string, unknown> }>('./locales/*.json');

function ensureScriptFont(lang: LanguageOption) {
  if (!lang.googleFont || typeof document === 'undefined') return;
  const linkId = `bacride-font-${lang.googleFont}`;
  if (document.getElementById(linkId)) return;

  const link = document.createElement('link');
  link.id = linkId;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${lang.googleFont}:wght@400;500;600;700;800&display=swap`;
  document.head.appendChild(link);
}

function applyDocumentDirection(code: string) {
  if (typeof document === 'undefined') return;
  const lang = getLanguageOption(code);
  document.documentElement.lang = lang.code;
  document.documentElement.dir = lang.dir;
  ensureScriptFont(lang);
}

export async function loadLanguageBundle(code: string) {
  const normalized = getLanguageOption(code).code;
  if (normalized === 'en' || i18n.hasResourceBundle(normalized, 'translation')) {
    return;
  }
  const loader = localeModules[`./locales/${normalized}.json`];
  if (loader) {
    const mod = await loader();
    i18n.addResourceBundle(normalized, 'translation', mod.default, true, true);
  }
}

export async function changeAppLanguage(code: string) {
  const normalized = getLanguageOption(code).code;
  await loadLanguageBundle(normalized);
  await i18n.changeLanguage(normalized);
  applyDocumentDirection(normalized);
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
    },
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'bacride_language',
    },
  });

// Load saved non-English language bundle on startup if detected
const initialCode = getLanguageOption(i18n.resolvedLanguage || i18n.language).code;
if (initialCode !== 'en') {
  void loadLanguageBundle(initialCode).then(() => {
    i18n.changeLanguage(initialCode);
    applyDocumentDirection(initialCode);
  });
} else {
  applyDocumentDirection('en');
}

export default i18n;
