// Заставка: слова сменяются по центру, потом экран уезжает вверх. Один раз за визит.
import { gsap } from 'gsap';
import { introWords } from './content';
import { calm, letters } from './motion';
import { tr } from './state';

/** Возвращает момент, когда страница начинает открываться. */
export function intro(): Promise<void> {
  try {
    if (sessionStorage.getItem('intro') || calm()) return Promise.resolve();
    sessionStorage.setItem('intro', '1');
  } catch { return Promise.resolve(); }

  const el = document.createElement('div');
  el.className = 'intro';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = introWords.map((w) => `<div class="intro__word">${letters(tr(w))}</div>`).join('');
  document.body.append(el);

  return new Promise((open) => {
    const tl = gsap.timeline({ onComplete: () => el.remove() });
    gsap.set(el.querySelectorAll('.ch'), { yPercent: 105 });
    [...el.children].forEach((word) => {
      tl.to(word.children, { yPercent: 0, duration: 0.45, ease: 'power3.out', stagger: 0.012 })
        .to(word.children, { yPercent: -105, duration: 0.26, ease: 'power2.in', stagger: 0.012 }, '+=0.08');
    });
    tl.to(el, { yPercent: -100, duration: 0.9, ease: 'power3.inOut' }).add(() => open(), '<0.35');
    document.fonts.ready.then(() => tl.play());
    tl.pause();
  });
}
