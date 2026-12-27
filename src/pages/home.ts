import { gsap } from 'gsap';
import { featured } from '../content';
import { bindCard, cardHtml } from '../card';
import { GAP, mountLens, RATIO } from '../lens';
import { allWorksLink, footer, header } from '../layout';
import { calm } from '../motion';
import { base, esc, image } from '../state';
import { titleHtml, titleSwap, wrap } from '../title';

const SNAP_AFTER = 0.14; // секунды после остановки, потом ближайшая обложка встаёт по центру
const SPRING = 10; // упругость, с которой лента догоняет движение
const SPRING_DRAG = 24; // под пальцем лента идёт плотнее

// Положение ленты в обложках. Живёт вне страницы: после возврата на главную лента там же.
let position = 0;
let target = 0;
let speed = 0; // обложек в секунду
const SLOTS = [-3, -2, -1, 0, 1, 2, 3];

/** Поставить проект в центр ленты, пока главная закрыта. */
export function centerOn(index: number) {
  if (index < 0) return; // этого проекта в ленте нет
  if (wrap(Math.round(position)) !== index) position = index;
  position = target = Math.round(position);
  speed = 0;
}

export function home() {
  return `
    <main class="home">
      ${header(true)}
      ${cardHtml()}
      <div class="home__works"><span data-rise>${allWorksLink()}</span></div>
      <div class="strip"></div>
      ${titleHtml()}
      ${footer()}
    </main>`;
}

export function bindHome(root: HTMLElement, ready: Promise<void>, signal: AbortSignal) {
  const page = root.querySelector<HTMLElement>('.home')!;
  const strip = root.querySelector<HTMLElement>('.strip')!;
  let lens: Awaited<ReturnType<typeof mountLens>> = null;
  let active = NaN;
  let idle = SNAP_AFTER;
  let dragging = false;
  let opening = NaN; // какую обложку открыть, когда она встанет по центру
  let from = Math.round(target); // откуда началось текущее движение

  const title = titleSwap(page, () => Math.abs(speed) > 2.2);
  const pitch = () => strip.clientHeight * RATIO + GAP;

  // Название и ссылки меняются, только когда в центре оказалась другая обложка.
  const select = (index: number) => {
    active = index;
    const p = featured[wrap(index)];
    // Под линзой обычную ленту не видно: пересоздавать картинки незачем, это тормозит.
    if (lens) {
      strip.querySelector('a')!.href = `${base}/work/${p.slug}`;
      strip.querySelector<HTMLImageElement>('a img')!.alt = p.title;
      strip.querySelectorAll<HTMLElement>('[data-offset]').forEach((el) =>
        el.setAttribute('aria-label', featured[wrap(index + Number(el.dataset.offset))].title));
    } else strip.innerHTML = SLOTS.map((offset) => {
      const q = featured[wrap(index + offset)];
      const inner = image(q.cover, '(max-width: 1199px) 69vw, 45vh', q.title);
      return offset === 0
        ? `<a class="strip__item" style="--i:0" href="${base}/work/${q.slug}" data-link draggable="false">${inner}</a>`
        : `<button type="button" class="strip__item" style="--i:${offset}" data-offset="${offset}" aria-label="${esc(q.title)}">${inner}</button>`;
    }).join('');
    title.show(index);
  };

  const align = () => strip.style.setProperty('--shift', String(position - active));
  const paint = () => {
    const nearest = Math.round(position);
    if (nearest !== active) select(nearest);
    if (lens) lens.draw();
    else align();
  };

  /** Куда встать после остановки: ближайшая обложка, но заметный жест всегда листает дальше. */
  const landing = () => {
    const way = target - from;
    if (Math.abs(way) > 0.15 && Math.abs(way) < 0.5) return from + Math.sign(way);
    return Math.round(target);
  };

  const tick = (_time: number, delta: number) => {
    const dt = Math.min(delta, 50) / 1000;
    idle += dt;
    if (!dragging && idle > SNAP_AFTER && target !== Math.round(target)) {
      target = landing();
      from = target;
    }
    if (position !== target) {
      // Пружина без колебаний: скорость не обрывается, когда меняется цель, поэтому доводка
      // до центра — продолжение того же движения, а не новый рывок.
      const w = dragging ? SPRING_DRAG : SPRING;
      const gap = position - target;
      const pull = speed + w * gap;
      const fade = Math.exp(-w * dt);
      position = target + (gap + pull * dt) * fade;
      speed = (speed - w * pull * dt) * fade;
      if (calm() || (Math.abs(position - target) < 0.0003 && Math.abs(speed) < 0.01)) {
        position = target;
        speed = 0;
        lens?.rest();
      }
      paint();
    }
    // Нажатая боковая обложка доехала до центра: открываем её проект без второго клика
    if (opening === active && Math.abs(position - opening) < 0.02) {
      opening = NaN;
      strip.querySelector<HTMLAnchorElement>('a')!.click();
    }
    title.tick();
  };
  gsap.ticker.add(tick);
  signal.addEventListener('abort', () => { gsap.ticker.remove(tick); title.kill(); });

  // Любое новое движение отменяет открытие, которое ещё не началось
  const aim = (next: number) => { target = next; idle = 0; opening = NaN; };
  const goTo = (index: number) => { target = from = index; idle = SNAP_AFTER; opening = NaN; };
  const openAt = (index: number) => { goTo(index); opening = index; };

  // Колесо и тачпад. После отрыва пальцев тачпад ещё около секунды шлёт затухающий хвост:
  // его пропускаем, иначе лента ползёт, замирает и только потом доводится.
  let peak = 0;
  let lastWheel = 0;
  page.addEventListener('wheel', (e) => {
    if ((e.target as HTMLElement).closest('.card') || e.ctrlKey) return; // с Ctrl это масштаб страницы
    e.preventDefault();
    const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const delta = raw * (e.deltaMode === 1 ? 16 : 1);
    if (e.timeStamp - lastWheel > 200) peak = 0;
    lastWheel = e.timeStamp;
    const size = Math.abs(delta);
    peak = Math.max(size, peak * 0.985);
    if (size < 12 && size < peak * 0.25) return;
    aim(target + delta / pitch());
  }, { passive: false, signal });

  // Стрелки
  window.addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement).closest('input') || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowRight') goTo(Math.round(target) + 1);
    if (e.key === 'ArrowLeft') goTo(Math.round(target) - 1);
    // Enter открывает проект в центре. Если выбрана ссылка или кнопка, Enter нажимает её
    if (e.key === 'Enter' && !(e.target as HTMLElement).closest('a, button')) strip.querySelector<HTMLAnchorElement>('a')!.click();
  }, { signal });

  // Перетаскивание мышью и пальцем
  let startX = 0;
  let startTarget = 0;
  let moved = 0;
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    dragging = true;
    moved = 0;
    startX = e.clientX;
    startTarget = position;
    from = Math.round(position);
  };
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    moved = Math.max(moved, Math.abs(dx));
    if (moved > 6) aim(startTarget - dx / pitch());
  }, { signal });
  const up = () => {
    dragging = false;
  };
  window.addEventListener('pointerup', up, { signal });
  window.addEventListener('pointercancel', up, { signal });
  strip.addEventListener('pointerdown', down);

  // Клик по обложке (без линзы)
  strip.addEventListener('click', (e) => {
    // detail = 0 у нажатия с клавиатуры: оно не может быть концом перетаскивания
    if (e.isTrusted && e.detail > 0 && moved > 6) { e.preventDefault(); e.stopPropagation(); return; }
    const item = (e.target as HTMLElement).closest<HTMLElement>('[data-offset]');
    if (item) openAt(active + Number(item.dataset.offset));
  });
  page.addEventListener('click', align, { capture: true, signal });

  bindCard(root.querySelector('.card')!, signal);
  paint();
  ready.then(() => { if (!signal.aborted) title.start(); });

  mountLens(page, () => position, signal).then((mounted) => {
    lens = mounted;
    if (!lens) return;
    const { canvas, hit } = lens;
    canvas.addEventListener('webglcontextlost', () => { lens = null; select(active); align(); }, { signal });
    // С линзой клики ловит холст: у краёв обложки нарисованы не там, где лежат в разметке.
    canvas.onpointerdown = down;
    canvas.onclick = (e) => {
      if (moved > 6) return;
      const index = hit(e.clientX, e.clientY);
      if (index === null) return;
      if (index === active) strip.querySelector<HTMLAnchorElement>('a')!.click();
      else openAt(index);
    };
    canvas.onpointermove = (e) => {
      canvas.style.cursor = dragging ? 'grabbing' : hit(e.clientX, e.clientY) === null ? '' : 'pointer';
    };
  });
}
