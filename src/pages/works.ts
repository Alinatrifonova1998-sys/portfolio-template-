import { gsap } from 'gsap';
import { projects } from '../content';
import { footer, header } from '../layout';
import { calm } from '../motion';
import { base, esc, html, image, t } from '../state';
import { flipText } from '../title';

const num = (i: number) => String(i + 1).padStart(2, '0');

export function works() {
  const rows = projects
    .map(
      (p, i) => `
      <li data-rise><a class="row" href="${base}/work/${p.slug}" data-link data-i="${i}">
        <span class="row__num">${num(i)}</span>
        <span class="row__name"><i class="icon icon--right"></i><span>${esc(p.title)}</span></span>
        <span class="row__cat">${html(p.category)}</span>
        <span class="row__year">${p.year}</span>
      </a></li>`,
    )
    .join('');
  return `
    <main class="works">
      ${header(false)}
      <div class="works__title big" data-group><h1 data-rise>${t().work}</h1><span data-rise>${projects.length}</span></div>
      <div class="works__pinned">
        <a class="works__preview" data-link tabindex="-1" aria-hidden="true">
          ${projects.map((p) => image(p.cover, '(max-width: 1199px) 70vw, 402px')).join('')}
        </a>
        <a class="works__current" data-link><span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span></a>
      </div>
      <ul class="works__list" data-group>${rows}</ul>
      ${footer()}
    </main>`;
}

/** from — проект, из которого вернулись: его обложка и строка сразу активны. */
export function bindWorks(root: HTMLElement, signal: AbortSignal, glideTo: (y: number) => void, from?: number) {
  const preview = root.querySelector<HTMLAnchorElement>('.works__preview')!;
  const covers = [...preview.querySelectorAll('img')];
  const current = root.querySelector<HTMLAnchorElement>('.works__current')!;
  const flips = [...current.querySelectorAll('span')].map(flipText);
  const list = root.querySelector<HTMLElement>('.works__list')!;
  const rows = [...root.querySelectorAll<HTMLElement>('.row')];
  const phone = matchMedia('(max-width: 1199px)');
  let shown = -1;
  let layer = 1;

  /** Новая обложка проявляется поверх прежней за 0,4 с; i = -1 прячет все. */
  const show = (i: number, time = calm() ? 0 : 0.4) => {
    if (i === shown) return;
    const before = shown;
    shown = i;
    rows.forEach((row, k) => row.classList.toggle('is-current', k === i));
    if (i < 0) {
      gsap.to(covers, { opacity: 0, duration: time, ease: 'power2.out', overwrite: true });
      return;
    }
    const p = projects[i];
    preview.href = current.href = `${base}/work/${p.slug}`;
    if (before < 0) gsap.to(covers.filter((_, k) => k !== i), { opacity: 0, duration: time, overwrite: true });
    covers[i].style.zIndex = String(++layer);
    if (before >= 0) gsap.set(covers[i], { opacity: 0 });
    gsap.to(covers[i], {
      opacity: 1, duration: time, ease: 'power2.out', overwrite: true,
      onComplete: () => { if (shown === i) gsap.set(covers.filter((_, k) => k !== i), { opacity: 0 }); },
    });
    current.setAttribute('aria-label', p.title);
    // Номер, название и год прокручиваются по буквам в сторону движения списка
    [`${num(i)}/${num(projects.length - 1)}`, p.title, String(p.year)]
      .forEach((text, k) => flips[k](text, i > before ? 1 : -1, before < 0 || !time));
  };

  // Компьютер: обложка проявляется при наведении.
  rows.forEach((row, i) => {
    row.addEventListener('pointerenter', (e) => { if (!phone.matches && e.pointerType === 'mouse') show(i); });
    row.addEventListener('focus', () => { if (!phone.matches && row.matches(':focus-visible')) show(i); });
    row.addEventListener('blur', () => { if (!phone.matches && !list.matches(':hover')) show(-1); });
  });
  list.addEventListener('pointerleave', () => { if (!phone.matches) show(-1); });

  // Телефон и планшет: активна строка, которая проезжает под закреплённой обложкой.
  let settle = 0;
  let touching = false;
  /** Список остановился: ближайший проект встаёт точно под обложку. Пока палец на экране, не вмешиваемся. */
  const snap = () => {
    clearTimeout(settle);
    if (touching || !phone.matches) return;
    settle = window.setTimeout(() => {
      const step = rows[0].offsetHeight;
      const y = Math.min(rows.length - 1, Math.round(scrollY / step)) * step;
      if (Math.abs(y - scrollY) > 1) glideTo(y);
    }, 140);
  };
  window.addEventListener('touchstart', () => { touching = true; clearTimeout(settle); }, { signal, passive: true });
  const release = () => { touching = false; snap(); };
  window.addEventListener('touchend', release, { signal });
  window.addEventListener('touchcancel', release, { signal });
  signal.addEventListener('abort', () => clearTimeout(settle));

  const onScroll = () => {
    if (!phone.matches) return;
    snap();
    // Все строки одной высоты, поэтому номер активной считается прямо из прокрутки
    const i = Math.round(scrollY / rows[0].offsetHeight);
    show(Math.max(0, Math.min(rows.length - 1, i)));
  };
  window.addEventListener('scroll', onScroll, { signal, passive: true });
  phone.addEventListener('change', () => { show(-1, 0); onScroll(); }, { signal });
  if (from !== undefined) show(from, 0);
  else if (phone.matches) { show(0, 0); onScroll(); }
}
