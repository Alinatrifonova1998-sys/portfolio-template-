import { me, projects, type Project } from '../content';
import { header, switches } from '../layout';
import { roll } from '../motion';
import { base, esc, html, image, siteUrl, t, tr } from '../state';

const num = (n: number) => String(n).padStart(2, '0');
const counter = (i: number) =>
  `<div class="counter big"><span data-rise>${num(i + 1)}</span><span class="counter__slash" data-rise>/</span><span data-rise>${num(projects.length)}</span></div>`;

/** Подписи со значениями. Пустые пропускаем, остальные встают подряд, без дыр между колонками. */
type Fact = [label: string, value: string | undefined | false, only?: 'phone' | 'wide'];
const facts = (list: Fact[]) =>
  list
    .filter(([, value]) => value)
    .map(([label, value, only], i) =>
      `<div class="fact${only ? ` only-${only}` : ''}" style="--i:${i};--cols:${i < 2 ? 3 : 2}"><div class="muted" data-rise>${label}</div><div data-rise>${value}</div></div>`)
    .join('');

/** Короткая подпись в одну строку: не поместилась — три точки, целиком видна во всплывающей подсказке. */
const line = (text: string) => `<span class="line" title="${esc(text)}">${esc(text)}</span>`;

const title = (p: Project) => `
  <div class="ptitle" data-rise><i class="icon icon--right"></i>${line(p.title)}</div>
  <div class="muted" data-rise>${line(`${tr(p.category)} · ${p.year}`)}</div>`;

export function project(p: Project) {
  const u = t();
  const i = projects.indexOf(p);
  const nextIndex = (i + 1) % projects.length;
  const next = projects[nextIndex];
  const full = (n: string) => `<figure class="shot shot--full">${image(n, '100vw', p.title, true)}</figure>`;
  const half = (n: string) => `<figure class="shot shot--half">${image(n, '(max-width: 767px) 100vw, 50vw', p.title, true)}</figure>`;

  // Узор из 7 картинок: широкая, две в ряд, широкая, две в ряд, широкая. Дальше он повторяется,
  // а если картинок меньше, видно только его начало.
  const shots = p.gallery.map((name, k) => ([0, 3, 6].includes(k % 7) ? full : half)(name));
  const gallery = (part: string[]) => (part.length ? `<div class="gallery">${part.join('')}</div>` : '');

  const site = p.url?.trim();
  const role = p.role?.map((r) => line(tr(r))).join('');
  const live = site && `<a class="fact__link" href="${esc(siteUrl(site))}" target="_blank" rel="noopener">${roll(u.website)}</a>`;
  const main: Fact[] = [
    [u.platform, p.platform && line(p.platform)],
    [u.services, p.services && line(tr(p.services))],
    [u.timeline, p.timeline && line(tr(p.timeline))],
  ];
  // На телефоне обложка свободнее: роль и ссылка стоят не на ней, а первыми среди деталей.
  const wide = facts(main);
  const details = wide + facts([[u.role, role, 'phone'], [u.live, live, 'phone']]);
  const story = [
    p.process && `<h2 class="muted" data-rise>${u.process}</h2><p data-rise="lines">${html(p.process)}</p>`,
    p.results?.length && `<h2 class="muted" data-rise>${u.results}</h2><p data-rise="lines">${p.results.map(html).join('<br>')}</p>`,
  ].filter(Boolean).join('');

  return `
    <main class="case">
      <section class="hero" data-group>
        ${header(false)}
        <div class="hero__cover">${image(p.cover, '100vw', p.title)}<div class="shade"></div></div>
        <div class="hero__meta grid">
          <h1>${title(p)}</h1>
          ${facts([
            [u.role, role, 'wide'],
            [u.client, p.client && line(p.client)],
            [u.live, live, 'wide'],
          ])}
        </div>
        <div class="grid hero__counter">${counter(i)}</div>
      </section>

      ${p.about ? `<section data-group class="grid case__about">
        <h2 class="muted" data-rise>${u.about}</h2>
        <p class="lead" data-rise="lines">${html(p.about)}</p>
      </section>` : ''}
      ${details ? `<section data-group class="grid case__details${wide ? '' : ' only-phone'}"><h2 class="muted" data-rise>${u.details}</h2>${details}</section>` : ''}

      ${gallery(shots.slice(0, 3))}

      ${story && `<section data-group class="grid case__process">${story}</section>`}

      ${gallery(shots.slice(3))}

      <section class="next">
        <div class="grid" data-group>
          <span class="muted next__label" data-rise>${u.next}</span>
          <div class="next__title"><a href="${base}/work/${next.slug}" data-link>${title(next)}</a></div>
          ${counter(nextIndex)}
        </div>
        <a class="next__cover" href="${base}/work/${next.slug}" data-link tabindex="-1" aria-hidden="true">${image(next.cover, '100vw', next.title, true)}</a>
      </section>

      <footer class="case__footer grid" data-group>
        <span class="muted" data-rise>© ${html(me.name)} ${me.year}</span>
        <button type="button" data-top data-rise>${roll(u.top)}</button>
        <div class="footer__switches">${switches()}</div>
      </footer>
    </main>`;
}

/**
 * Закреплённая шапка (телефон и планшет): на обложке просто белая, ниже — в режиме наложения.
 * Переключается над тёмным низом обложки: там оба вида одинаковые, и смены не видно.
 */
export function bindProject(root: HTMLElement, signal: AbortSignal) {
  const hero = root.querySelector<HTMLElement>('.hero')!;
  const header = hero.querySelector('.header')!;
  const check = () => header.classList.toggle('is-blend', scrollY > hero.offsetHeight * 0.85);
  window.addEventListener('scroll', check, { signal, passive: true });
  check();
}
