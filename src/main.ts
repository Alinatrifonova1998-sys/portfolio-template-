import '@fontsource/arimo/400.css';
import '@fontsource/arimo/700.css';
import './style.css';
import { gsap } from 'gsap';
import Lenis from 'lenis';
import { featured, me, projects } from './content';
import { closeCardOutside } from './card';
import { intro } from './intro';
import { clockText } from './layout';
import { calm, rise } from './motion';
import { bindHome, centerOn, home } from './pages/home';
import { lost } from './pages/lost';
import { bindWorks, works } from './pages/works';
import { bindProject, project } from './pages/project';
import { base, lang, setLang, setTheme, t, tr } from './state';
import { coverOnPage, fly, fold, stopFlight } from './transition';

const app = document.querySelector<HTMLElement>('#app')!;
let page = new AbortController();
let lenis: Lenis | null = null;

// Браузер кодирует русские буквы в адресе, поэтому сравниваем закодированное
const projectAt = (path: string) => projects.find((p) => path === encodeURI(`/work/${p.slug}`));
const trim = (path: string) => path.replace(/\/+$/, '') || '/';
const here = () => trim(location.pathname.slice(base.length));

/** Плавная прокрутка есть только на длинных страницах: на главной колесо двигает ленту. */
function smoothScroll(signal: AbortSignal) {
  if (calm()) return;
  const instance = new Lenis({ lerp: 0.12 });
  const raf = (time: number) => instance.raf(time * 1000);
  gsap.ticker.add(raf);
  lenis = instance;
  signal.addEventListener('abort', () => {
    gsap.ticker.remove(raf);
    instance.destroy();
    lenis = null;
  });
}

/** Плавно прокрутить страницу до места. */
function glideTo(y: number) {
  if (lenis) lenis.scrollTo(y, { duration: 0.6 });
  else scrollTo(0, y);
}

/** ready — когда можно начинать появление; без него страница показывается сразу. */
function render(ready?: Promise<void>, from?: number) {
  page.abort();
  page = new AbortController();
  const { signal } = page;
  const path = here();
  const found = projectAt(path);
  document.documentElement.lang = lang;
  let name = `${tr(me.name)} — ${tr(me.role)}`;

  if (path === '/') {
    app.innerHTML = home();
    bindHome(app, ready ?? Promise.resolve(), signal);
  } else {
    if (path === '/works') {
      app.innerHTML = works();
      bindWorks(app, signal, glideTo, from);
      name = `${t().work} — ${tr(me.name)}`;
    } else if (found) {
      app.innerHTML = project(found);
      bindProject(app, signal);
      centerOn(featured.indexOf(found));
      name = `${found.title} — ${tr(me.name)}`;
    } else {
      app.innerHTML = lost();
      name = `${t().notFound} — ${tr(me.name)}`;
    }
    smoothScroll(signal);
  }
  document.title = name;
  if (ready) rise(app, ready, signal);
}

let shown = here(); // какая страница сейчас нарисована: при «Назад» адрес меняется раньше неё
let leaving = false;
const places = new Map<string, number>(); // где была прокрутка на каждой странице

/** Переход на другую страницу. href есть у ссылки, а при «Назад» и «Вперёд» адрес уже сменил браузер. */
function travel(link?: HTMLAnchorElement) {
  const path = link ? trim(new URL(link.href).pathname.slice(base.length)) : here();
  const from = projectAt(shown);
  const next = projectAt(path);
  const list = from && path === '/works';
  places.set(shown, scrollY);
  gsap.killTweensOf(app);
  stopFlight(app);

  const land = (ready: Promise<void> = Promise.resolve()) => {
    leaving = false;
    if (link) history.pushState(null, '', link.href);
    shown = path;
    render(ready, list ? projects.indexOf(from) : undefined);
    let y = link ? 0 : places.get(path) ?? 0;
    // На телефоне и планшете список открывается на том проекте, из которого вышли
    if (list && matchMedia('(max-width: 1199px)').matches) y = projects.indexOf(from) * app.querySelector<HTMLElement>('.row')!.offsetHeight;
    scrollTo(0, y);
  };
  if (calm()) { gsap.set(app, { clearProps: 'opacity' }); return land(); }

  leaving = true;
  lenis?.stop();
  const cover = link && next && coverOnPage(link);
  if (next && cover) return fly(app, cover, next, land);
  if (from && (list || (path === '/' && featured.includes(from)))) {
    return fold(app, from, land, () => app.querySelector<HTMLElement>(list ? '.works__preview' : '.strip a'));
  }
  gsap.to(app, { opacity: 0, duration: 0.3, ease: 'power2.out', onComplete: () => {
    land();
    gsap.fromTo(app, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out', clearProps: 'opacity' });
  } });
}

document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;
  closeCardOutside(target);

  const langButton = target.closest<HTMLElement>('[data-lang]');
  if (langButton) {
    setLang(langButton.dataset.lang as 'en' | 'ru');
    const y = scrollY;
    render();
    scrollTo(0, y);
    return;
  }
  const themeButton = target.closest<HTMLElement>('[data-set-theme]');
  if (themeButton) return setTheme(themeButton.dataset.setTheme as 'dark' | 'light');
  if (target.closest('[data-top]')) {
    if (lenis) lenis.scrollTo(0, { duration: 1.4 });
    else scrollTo(0, 0);
    return;
  }

  const link = target.closest<HTMLAnchorElement>('a[data-link]');
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  if (!leaving && link.href !== location.href) travel(link);
});

window.addEventListener('popstate', () => travel());
// Место прокрутки при «Назад» возвращаем сами, вместе с переходом. При перезагрузке это делает браузер.
history.scrollRestoration = 'manual';
window.addEventListener('pagehide', () => { history.scrollRestoration = 'auto'; });
setInterval(() => {
  document.querySelectorAll('[data-clock]').forEach((el) => { el.textContent = clockText(); });
}, 10_000);
render(intro());
