import { me, projects } from './content';
import { roll } from './motion';
import { base, html, lang, t, tr } from './state';

export function clockText() {
  const time = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit', minute: '2-digit', timeZone: me.timeZone,
  }).format(new Date());
  return `${tr(me.city)}, ${time} ${me.utc}`;
}

export const allWorksLink = () =>
  `<a href="${base}/works" data-link>${roll(`${t().allWorks} [${projects.length}]`)}</a>`;

export function switches() {
  const langButton = (code: 'en' | 'ru') =>
    `<button type="button" data-lang="${code}" aria-pressed="${lang === code}">${code.toUpperCase()}</button>`;
  return `
    <div class="lang">${langButton('en')}<span>&nbsp;/&nbsp;</span>${langButton('ru')}</div>
    <div class="theme">
      <button type="button" data-set-theme="dark" aria-label="Dark theme"></button>
      <button type="button" data-set-theme="light" aria-label="Light theme"></button>
    </div>`;
}

export function header(home: boolean) {
  return `
    <header class="header" data-group>
      ${home ? '' : `<a class="header__name" href="${base}/" data-link data-rise>${roll(tr(me.name))}</a>`}
      <div class="header__works" data-rise>${allWorksLink()}</div>
      <div class="header__contacts">
        <a href="mailto:${me.email}" data-rise>${roll(me.email)}</a>
        <div class="muted" data-clock data-rise>${clockText()}</div>
      </div>
      <div class="header__switches">${switches()}</div>
    </header>`;
}

/** Подвал для главной и «Все работы»: © слева, на телефоне справа язык и тема. */
export function footer() {
  return `
    <footer class="footer" data-group>
      <span class="muted" data-rise>© ${html(me.name)} ${me.year}</span>
      <div class="footer__switches">${switches()}</div>
    </footer>`;
}
