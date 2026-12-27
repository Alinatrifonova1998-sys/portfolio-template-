// Смена названия активного проекта: старое уходит по буквам, и только потом въезжает новое.
import { gsap } from 'gsap';
import { featured } from './content';
import { calm, letters } from './motion';
import { base, tr } from './state';

const EDGE = 8; // от названия до треугольника

/** Лента идёт по кругу: номер обложки -> номер проекта. */
export const wrap = (i: number) => ((i % featured.length) + featured.length) % featured.length;

export const titleHtml = () => `
  <div class="active">
    <a class="active__title" data-link>
      <i class="icon icon--right"></i><span class="active__name" aria-hidden="true"></span><i class="icon icon--left"></i>
    </a>
    <div class="active__sub muted"><span></span></div>
  </div>`;

/** fast() — лента сейчас едет быстро: новое название ждёт, промежуточные пропускаются. */
export function titleSwap(root: HTMLElement, fast: () => boolean) {
  const link = root.querySelector<HTMLAnchorElement>('.active__title')!;
  const name = root.querySelector<HTMLElement>('.active__name')!;
  const sub = root.querySelector<HTMLElement>('.active__sub span')!;
  const [left, right] = [...root.querySelectorAll<HTMLElement>('.active .icon')];
  let phase: 'empty' | 'leaving' | 'entering' | 'shown' = 'empty';
  let shown = 0;
  let wanted = 0;
  let direction = 1;
  let paused = true;
  let tween: gsap.core.Timeline | null = null;


  const enter = () => {
    phase = 'entering';
    shown = wanted;
    const p = featured[wrap(shown)];
    name.innerHTML = letters(p.title);
    sub.textContent = `${tr(p.category)} · ${p.year}`;
    const half = name.offsetWidth / 2 + EDGE;
    const time = calm() ? 0 : 0.45;
    tween = gsap.timeline({ onComplete: () => { phase = 'shown'; } })
      .fromTo(name.children, { yPercent: 105 * direction }, { yPercent: 0, duration: time, ease: 'power3.out', stagger: calm() ? 0 : 0.012 }, 0)
      .fromTo(sub, { yPercent: 105 * direction }, { yPercent: 0, duration: time, ease: 'power3.out' }, 0)
      .to(left, { x: -half - 8, opacity: 1, duration: time, ease: 'power3.out' }, 0)
      .to(right, { x: half, opacity: 1, duration: time, ease: 'power3.out' }, 0);
  };
  const leave = () => {
    tween?.kill();
    phase = 'leaving';
    const time = calm() ? 0 : 0.26;
    tween = gsap.timeline({ onComplete: () => { name.textContent = ''; phase = 'empty'; tick(); } })
      .to(name.children, { yPercent: -105 * direction, duration: time, ease: 'power2.in', stagger: calm() ? 0 : 0.012 }, 0)
      .to(sub, { yPercent: -105 * direction, duration: time, ease: 'power2.in' }, 0);
  };
  const tick = () => {
    if (phase === 'empty' && !paused && !fast()) enter();
  };

  return {
    show(index: number) {
      const p = featured[wrap(index)];
      link.href = `${base}/work/${p.slug}`;
      link.setAttribute('aria-label', p.title);
      if (index !== wanted) direction = Math.sign(index - wanted);
      wanted = index;
      if ((phase === 'shown' || phase === 'entering') && wanted !== shown) leave();
    },
    /** Вызывать каждый кадр: новое название появится, когда лента замедлится. */
    tick,
    start() { paused = false; tick(); },
    kill() { tween?.kill(); },
  };
}

/**
 * Та же смена текста для одной строки: старый уходит по буквам, потом въезжает новый.
 * Пока старый уходит, следующие тексты только заменяют тот, что ждёт. Одинаковый текст стоит на месте.
 */
export function flipText(el: HTMLElement) {
  let shown = '';
  let wanted = '';
  let way = 1;
  let leaving = false;
  let tween: gsap.core.Tween | null = null;
  const enter = () => {
    leaving = false;
    shown = wanted;
    el.innerHTML = letters(shown);
    tween = gsap.fromTo(el.children, { yPercent: 105 * way }, { yPercent: 0, duration: 0.45, ease: 'power3.out', stagger: 0.012 });
  };
  return (text: string, direction: number, instant = false) => {
    wanted = text;
    way = direction;
    if (instant || calm()) {
      tween?.kill();
      leaving = false;
      shown = text;
      el.innerHTML = letters(text);
      return;
    }
    if (leaving || text === shown) return;
    tween?.kill();
    leaving = true;
    tween = gsap.to(el.children, { yPercent: -105 * way, duration: 0.26, ease: 'power2.in', stagger: 0.012, onComplete: enter });
  };
}
