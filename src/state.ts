import { ui, type Lang, type Text } from './content';

function read(key: string, fallback: string): string {
  try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
}
function write(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* приватный режим */ }
}

/** Папка сайта в адресе: пусто или, например, /portfolio-template. Берётся из SITE_URL при сборке. */
export const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export let lang: Lang = read('lang', 'en') === 'ru' ? 'ru' : 'en';

export function setLang(next: Lang) {
  lang = next;
  write('lang', next);
}

export function setTheme(theme: 'dark' | 'light') {
  document.documentElement.dataset.theme = theme;
  write('theme', theme);
}

export const tr = (text: Text) => text[lang];
export const t = () => ui[lang];

export const esc = (s: string) =>
  s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);

/** Текст на текущем языке, готовый для вставки в разметку. */
export const html = (text: Text) => esc(tr(text));

/** Адрес могут вписать без https:// — тогда браузер искал бы его внутри нашего сайта. */
export const siteUrl = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);

/** lazy — картинка ниже первого экрана: грузится, когда до неё почти докрутили. */
export function image(name: string, sizes: string, alt = '', lazy = false) {
  return `<img src="${base}/images/${name}-1600.webp" srcset="${base}/images/${name}-800.webp 800w, ${base}/images/${name}-1600.webp 1600w" sizes="${sizes}" alt="${esc(alt)}" draggable="false"${lazy ? ' loading="lazy" decoding="async"' : ''}>`;
}
