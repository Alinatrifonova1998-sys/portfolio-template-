// Общие приёмы движения: прокрутка букв в ссылках и появление строк из-под маски.
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { esc } from './state';

gsap.registerPlugin(SplitText);

/** Человек просил систему уменьшить движение. */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Ссылка, буквы которой при наведении прокручиваются вверх (само движение — в CSS). */
export function roll(text: string) {
  const letters = [...text]
    .map((ch, i) => `<span class="roll__c" data-c="${esc(ch)}" style="--n:${i}">${esc(ch)}</span>`)
    .join('');
  return `<span class="sr">${esc(text)}</span><span class="roll" aria-hidden="true">${letters}</span>`;
}

/** Буквы названия для посимвольной анимации. */
export const letters = (text: string) =>
  [...text].map((ch) => `<span class="ch">${esc(ch)}</span>`).join('');

/**
 * Появление страницы. Строки с data-rise выезжают снизу из-под маски,
 * когда их блок (data-group) попадает на экран.
 * data-rise="lines" — абзац, его нужно разбить на строки.
 */
export function rise(root: HTMLElement, ready: Promise<void>, signal: AbortSignal) {
  if (calm()) return;
  const groups = new Map<Element, HTMLElement[]>();
  root.querySelectorAll<HTMLElement>('[data-rise]').forEach((el) => {
    const group = el.closest('[data-group]') ?? root;
    groups.set(group, [...(groups.get(group) ?? []), el]);
    el.style.visibility = 'hidden';
  });

  const play = (items: HTMLElement[]) => {
    const splits: SplitText[] = [];
    const tl = gsap.timeline({ onComplete: () => splits.forEach((s) => s.revert()) });
    let step = 0;
    for (const el of items) {
      el.style.visibility = '';
      if (el.dataset.rise === 'lines') {
        const split = SplitText.create(el, { type: 'lines', mask: 'lines' });
        splits.push(split);
        tl.from(split.lines, { yPercent: 105, duration: 1, ease: 'power4.out', stagger: 0.04 }, step * 0.04);
        step += split.lines.length;
      } else {
        // Маска едет навстречу строке, поэтому строка видна только на своём месте.
        tl.fromTo(el,
          { yPercent: 100, clipPath: 'inset(0% 0% 100% 0%)' },
          { yPercent: 0, clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power4.out', clearProps: 'transform,clipPath' },
          step * 0.04);
        step++;
      }
    }
  };

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      play(groups.get(entry.target)!);
    }
  });
  signal.addEventListener('abort', () => observer.disconnect());
  Promise.all([ready, document.fonts.ready]).then(() => {
    if (!signal.aborted) groups.forEach((_, group) => observer.observe(group));
  });
}
