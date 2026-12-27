// Открытие проекта: обложка вырастает со своего места на весь экран и становится первым экраном.
// Закрытие: обложка возвращается на своё место в ленте или в списке.
import { gsap } from 'gsap';
import type { Project } from './content';
import { image } from './state';

let running: { tl: gsap.core.Timeline; el: HTMLElement } | null = null;

/** Обложка, из которой открывается проект на текущей странице. */
export function coverOnPage(link: HTMLElement) {
  return (link.closest('.next')?.querySelector<HTMLElement>('.next__cover')
    ?? document.querySelector<HTMLElement>('.works__preview')
    ?? document.querySelector<HTMLElement>('.strip a'));
}

/** Летящая копия обложки поверх страницы. */
function makeFlight(project: Project) {
  const el = document.createElement('div');
  el.className = 'flight';
  el.innerHTML = `${image(project.cover, '100vw')}<div class="shade"></div>`;
  document.body.append(el);
  return { el, img: el.querySelector('img')!, shade: el.querySelector('.shade')! };
}
const fullScreen = () => ({ x: 0, y: 0, width: document.documentElement.clientWidth, height: Math.max(innerHeight, 560) });

export function fly(app: HTMLElement, cover: HTMLElement, project: Project, land: () => void) {
  stopFlight(app);
  const box = cover.getBoundingClientRect();
  const { el, img, shade } = makeFlight(project);

  const tl = gsap.timeline()
    .fromTo(el,
      { x: box.left, y: box.top, width: box.width, height: box.height },
      { ...fullScreen(), duration: 1, ease: 'power3.inOut' }, 0)
    .fromTo(img, { opacity: 1 }, { opacity: 0.45, duration: 1, ease: 'power2.inOut' }, 0)
    .fromTo(shade, { opacity: 0 }, { opacity: 1, duration: 1, ease: 'power2.inOut' }, 0)
    .to(app, { opacity: 0, duration: 0.5, ease: 'power2.out' }, 0);
  running = { tl, el };
  tl.eventCallback('onComplete', async () => {
    land();
    gsap.set(app, { clearProps: 'opacity' });
    // Убираем летящую копию, только когда настоящая обложка готова к показу.
    const hero = app.querySelector<HTMLImageElement>('.hero__cover img');
    await hero?.decode().catch(() => {});
    requestAnimationFrame(() => {
      el.remove();
      if (running?.el === el) running = null;
    });
  });
}

/**
 * Закрытие проекта. Сначала страница мягко сменяется своей обложкой, откуда бы её ни закрыли,
 * потом обложка уменьшается до места slot(), а вокруг проявляется новая страница.
 * land(ready) рисует новую страницу; её тексты ждут ready.
 */
export function fold(app: HTMLElement, project: Project, land: (ready: Promise<void>) => void, slot: () => HTMLElement | null) {
  stopFlight(app);
  const { el, img, shade } = makeFlight(project);
  gsap.set(el, { ...fullScreen(), opacity: 0 });
  gsap.set(img, { opacity: 0.45 });

  const shrink = () => {
    let open = () => {};
    land(new Promise((resolve) => { open = resolve; }));
    const box = slot()?.getBoundingClientRect();
    const tl = gsap.timeline({ onComplete: () => stopFlight(app) });
    running = { tl, el };
    gsap.set(app, { opacity: 0 });
    if (box) {
      tl.to(el, { x: box.left, y: box.top, width: box.width, height: box.height, duration: 1, ease: 'power3.inOut' }, 0)
        .to(img, { opacity: 1, duration: 1, ease: 'power2.inOut' }, 0)
        .to(shade, { opacity: 0, duration: 0.8, ease: 'power2.inOut' }, 0);
    }
    tl.to(app, { opacity: 1, duration: 0.6, ease: 'power2.out' }, 0.35)
      .add(() => open(), 0.5)
      .to(el, { opacity: 0, duration: 0.2, ease: 'none' }, 1);
  };
  const tl = gsap.timeline({ paused: true }).to(el, { opacity: 1, duration: 0.35, ease: 'power2.inOut', onComplete: shrink });
  running = { tl, el };
  img.decode().catch(() => {}).then(() => tl.play());
}

/** Прервать полёт, например если нажали «Назад». */
export function stopFlight(app: HTMLElement) {
  if (!running) return;
  running.tl.kill();
  running.el.remove();
  running = null;
  gsap.set(app, { clearProps: 'opacity' });
}
