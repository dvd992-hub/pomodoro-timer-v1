/* =====================================================
   Pomodoro Timer — i18n.js
   Hybrid language system: navigator.language as default,
   manual toggle overrides it, persisted to localStorage.
   ===================================================== */

const SUPPORTED_LANGS = ['en', 'it'];
const STORAGE_KEY = 'pomodoro-lang';

/** Currently active translations object. */
let translations = {};

/** Currently active language code ('en' | 'it'). */
let currentLang = 'en';

/**
 * Resolves which language to use on first load:
 * 1. A previously saved manual choice in localStorage, if present.
 * 2. Otherwise, the browser's language (navigator.language), if supported.
 * 3. Otherwise, falls back to English.
 * @returns {string}
 */
function resolveInitialLang() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved && SUPPORTED_LANGS.includes(saved)) return saved;

  const browserLang = (navigator.language || 'en').slice(0, 2).toLowerCase();
  if (SUPPORTED_LANGS.includes(browserLang)) return browserLang;

  return 'en';
}

/**
 * Fetches a translation file and applies it.
 * @param {string} lang
 * @returns {Promise<void>}
 */
async function loadLang(lang) {
  const res = await fetch(`i18n/${lang}.json`);
  if (!res.ok) throw new Error(`Could not load translations for "${lang}"`);
  translations = await res.json();
  currentLang = lang;
  applyTranslations();
}

/**
 * Returns a nested translation value by dot path (e.g. "toast.workDone").
 * @param {string} path
 * @returns {string}
 */
function t(path) {
  return path.split('.').reduce((obj, key) => (obj && obj[key] !== undefined ? obj[key] : null), translations) || path;
}

/** Applies the current translations to all elements with data-i18n attributes. */
function applyTranslations() {
  document.documentElement.lang = currentLang;
  document.title = t('pageTitle');

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });

  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria');
    el.setAttribute('aria-label', t(key));
  });

  document.querySelectorAll('.lang-option').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === currentLang);
  });

  // Notify the rest of the app (timer.js) that strings changed,
  // so dynamic labels (phase, mode-dependent toggles) can refresh.
  document.dispatchEvent(new CustomEvent('i18n:changed'));
}

/**
 * Switches language manually and persists the choice.
 * @param {string} lang
 */
async function setLang(lang) {
  if (!SUPPORTED_LANGS.includes(lang) || lang === currentLang) return;
  localStorage.setItem(STORAGE_KEY, lang);
  await loadLang(lang);
}

/** Initializes the i18n system on page load. */
async function initI18n() {
  const lang = resolveInitialLang();
  await loadLang(lang);
}
