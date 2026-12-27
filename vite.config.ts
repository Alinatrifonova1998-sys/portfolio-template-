// Подставляет в index.html имя, роль и рассказ о себе из src/content.ts.
import { copyFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { me } from './src/content.ts';

// Для картинки в превью ссылки нужен полный адрес сайта. Vercel сообщает его сам,
// на другом хостинге: SITE_URL=https://мой-сайт.ru npm run build
// Папка в адресе тоже учитывается: SITE_URL=https://логин.github.io/portfolio-template
// NOINDEX=1 закрывает сайт от поисковиков.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const url = (process.env.SITE_URL || (vercel ? `https://${vercel}` : '')).replace(/\/$/, '');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export default defineConfig({
  base: url ? `${new URL(url).pathname.replace(/\/$/, '')}/` : '/',
  plugins: [{
    name: 'site-head',
    transformIndexHtml: (html) => html
      .replaceAll('%SITE_TITLE%', esc(`${me.name.en} — ${me.role.en}`))
      .replaceAll('%SITE_DESCRIPTION%', esc(me.about.en))
      .replaceAll('%SITE_URL%', url)
      .replace('</title>', `</title>${process.env.NOINDEX ? '\n    <meta name="robots" content="noindex, nofollow" />' : ''}`),
    // GitHub Pages открывает 404.html для адресов вроде /works: внутри тот же сайт, он сам покажет нужную страницу
    writeBundle: ({ dir }) => copyFileSync(`${dir}/index.html`, `${dir}/404.html`),
  }],
});
