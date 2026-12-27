import { form, formKey, me } from './content';
import { calm, roll } from './motion';
import { base, esc, html, lang, siteUrl, t } from './state';

// Введённое в форму хранится здесь и переживает закрытие карточки и смену страницы.
const draft = { name: '', contact: '', need: new Set<number>(), budget: -1 };
let status: '' | 'demo' | 'sending' | 'failed' = ''; // пусто — в форме стоит обычная подпись про срок ответа

/** Подпись под заголовком формы: срок ответа или то, что случилось с заявкой. */
const note = () => {
  if (!status) return `<span class="muted">${t().reply}</span>`;
  const mail = status === 'failed' ? ` <a href="mailto:${me.email}">${me.email}</a>` : '';
  return `<span>${t()[status]}${mail}</span>`;
};

/** Подпись слева, пункты через запятую справа: строка растёт сама, сколько бы пунктов ни было. */
const row = (label: string, items: string[]) =>
  `<div class="card__row"><dt class="muted">${label}</dt><dd>${items
    .map((item, i) => `<span class="card__item">${item}${i < items.length - 1 ? ',' : ''}</span>`)
    .join(' ')}</dd></div>`;

const field = (name: 'name' | 'contact', label: string, attrs: string) => `
  <label class="field">
    <input name="${name}" placeholder="${label}" aria-label="${label}" aria-describedby="error-${name}" value="${esc(draft[name])}" ${attrs}>
    <span class="field__error" id="error-${name}"></span>
  </label>`;

const canHover = () => matchMedia('(hover: hover) and (min-width: 768px)').matches;
// Действия карточки, которая сейчас на экране. Ответ на заявку может прийти, когда страница уже другая.
let close = () => {};
let say = (next: typeof status) => { status = next; };
let thank = () => {};

// Где сейчас курсор. Нужно, чтобы понять, не оказалась ли карточка под ним сама, после перехода на главную.
let mouse: { x: number; y: number } | null = null;
window.addEventListener('pointermove', (e) => { mouse = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null; }, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { mouse = null; });

export function cardHtml() {
  const u = t();
  const contacts = [
    `<a href="mailto:${me.email}">${roll('Email')}</a>`,
    ...me.links.map((l) =>
      l.url ? `<a href="${esc(siteUrl(l.url))}" target="_blank" rel="noopener">${roll(l.label)}</a>` : `<span>${esc(l.label)}</span>`,
    ),
  ];
  const chips = (kind: 'need' | 'budget', options: string[]) =>
    options
      .map((label, i) => {
        const on = kind === 'need' ? draft.need.has(i) : draft.budget === i;
        return `<button type="button" class="chip" data-${kind}="${i}" aria-pressed="${on}">${esc(label)}</button>`;
      })
      .join('');

  return `
    <div class="card" data-panel="about">
      <div class="card__plate"><div class="card__inner">
        <div class="card__info">
          <button type="button" class="card__head" aria-expanded="false">
            <img src="${base}/images/${me.photo}-800.webp" alt="" width="48" height="48">
            <span><span class="card__line">${html(me.name)}</span><span class="card__line muted">${html(me.role)}</span></span>
          </button>
          <div class="card__about">
            <p>${html(me.about)}</p>
            <dl class="card__rows">
              ${row(u.services, me.services[lang].map(esc))}
              ${row(u.contact, contacts)}
              ${row(u.clients, me.clients.map(esc))}
            </dl>
          </div>
        </div>
        <form class="card__form" id="brief" novalidate>
          <div>
            <div class="card__formtop"><span>${u.startProject}</span><button type="button" class="muted" data-back>${u.back}</button></div>
            <p class="card__note" role="status">${note()}</p>
          </div>
          <div class="card__fields">
            ${field('name', u.yourName, 'autocomplete="name"')}
            ${field('contact', u.contactField, 'autocapitalize="off" spellcheck="false"')}
            <div class="muted">${u.need}</div>
            <div class="chips">${chips('need', form.need[lang])}</div>
            <div class="muted">${u.budget}</div>
            <div class="chips">${chips('budget', form.budget[lang])}</div>
          </div>
        </form>
        <div class="card__sent" role="status"></div>
      </div></div>
      <button type="button" class="card__bar" aria-label="${u.startProject}">
        <span class="card__label" aria-hidden="true"><span>${u.startProject}</span><span>${u.send}</span><span>${u.sent}</span></span><i class="icon icon--arrow"></i>
      </button>
    </div>`;
}

export function bindCard(card: HTMLElement, signal: AbortSignal) {
  const formEl = card.querySelector<HTMLFormElement>('#brief')!;
  const plate = card.querySelector<HTMLElement>('.card__plate')!;
  const inner = card.querySelector<HTMLElement>('.card__inner')!;
  const head = card.querySelector<HTMLElement>('.card__head')!;
  const bar = card.querySelector<HTMLButtonElement>('.card__bar')!;
  const noteEl = card.querySelector('.card__note')!;
  const input = (name: 'name' | 'contact') => formEl.elements.namedItem(name) as HTMLInputElement;
  let timer = 0;

  // Полная высота нужна, чтобы карточка раскрывалась плавно до точного размера.
  const size = new ResizeObserver(() => card.style.setProperty('--full', `${inner.offsetHeight}px`));
  size.observe(inner);
  signal.addEventListener('abort', () => { size.disconnect(); clearTimeout(timer); });

  const sentEl = card.querySelector('.card__sent')!;
  const isSent = () => card.dataset.panel === 'sent';
  const isOpen = () => card.hasAttribute('data-open');
  const panel = (name: 'about' | 'form') => {
    card.dataset.panel = name;
    bar.setAttribute('aria-label', name === 'form' ? t().send : t().startProject);
  };
  const open = (name: 'about' | 'form') => {
    clearTimeout(timer);
    panel(name);
    card.setAttribute('data-open', '');
    head.setAttribute('aria-expanded', 'true');
  };
  // После закрытия карточка всегда начинается с рассказа о дизайнере. Введённый текст ждёт в форме.
  close = () => {
    clearTimeout(timer);
    panel('about');
    card.removeAttribute('data-open');
    head.setAttribute('aria-expanded', 'false');
    plate.scrollTop = 0;
    if (card.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
  };
  /** Заявка ушла: карточка сворачивается, благодарит и через 4 секунды снова показывает имя. */
  thank = () => {
    say('');
    formEl.querySelectorAll('input').forEach((el) => { el.value = ''; });
    formEl.querySelectorAll('.chip').forEach((el) => el.setAttribute('aria-pressed', 'false'));
    if (!card.isConnected) return;
    close();
    card.dataset.panel = 'sent';
    bar.setAttribute('aria-label', t().sent);
    sentEl.innerHTML = `<span class="card__line">${t().thanks}</span><span class="card__line muted">${t().willReply}</span>`;
    timer = window.setTimeout(close, 4000);
  };
  say = (next) => { status = next; noteEl.innerHTML = note(); };

  // Ошибки рисуем сами: подсказки браузера не похожи на сайт и говорят на языке системы.
  const setError = (name: 'name' | 'contact', text: string) => {
    input(name).closest('.field')!.querySelector('.field__error')!.textContent = text;
    if (text) input(name).setAttribute('aria-invalid', 'true');
    else input(name).removeAttribute('aria-invalid');
  };
  // Ошибка занимает место в форме, и поля над ней сдвигаются. Ведём их плавно от старого места к новому.
  const glide = (change: () => void) => {
    const parts = [...formEl.querySelectorAll<HTMLElement>('.card__fields > *')];
    const before = parts.map((el) => el.getBoundingClientRect().top);
    change();
    if (calm()) return;
    parts.forEach((el, i) => {
      el.getAnimations().forEach((a) => a.id === 'glide' && a.cancel());
      const shift = before[i] - el.getBoundingClientRect().top;
      if (Math.abs(shift) < 0.5) return;
      el.animate([{ transform: `translateY(${shift}px)` }, { transform: 'none' }], {
        id: 'glide', duration: 350, easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      });
    });
  };
  const valid = () => {
    glide(() =>
      (['name', 'contact'] as const).forEach((name) => setError(name, draft[name].trim() ? '' : t().required)),
    );
    formEl.querySelector<HTMLInputElement>('[aria-invalid]')?.focus({ preventScroll: true });
    return !formEl.querySelector('[aria-invalid]');
  };

  // Имя в шапке стоит там же, где карточка: после клика по нему курсор уже над ней. Это не наведение,
  // поэтому карточка ждёт, пока курсор уйдёт и вернётся. Клик по ней работает сразу.
  const born = performance.now();
  const known = mouse;
  const box = card.getBoundingClientRect();
  let held = !!known && known.x >= box.left && known.x <= box.right && known.y >= box.top && known.y <= box.bottom;

  card.addEventListener('pointerenter', (e) => {
    if (!canHover() || e.pointerType !== 'mouse' || isSent()) return;
    if (known && performance.now() - born < 900) held = true;
    if (held) return;
    clearTimeout(timer);
    if (!isOpen()) open('about');
  });
  card.addEventListener('pointerleave', (e) => {
    held = false;
    if (canHover() && e.pointerType === 'mouse' && !isSent()) timer = window.setTimeout(close, 300);
  });
  card.addEventListener('focusin', () => {
    if (!isOpen() && !isSent() && card.querySelector(':focus-visible')) open('about');
  });
  card.addEventListener('focusout', (e) => {
    const next = e.relatedTarget as Node | null;
    if (next && !card.contains(next) && !card.matches(':hover')) close();
  });
  head.addEventListener('click', () => {
    if (!isOpen()) open('about');
    else if (!canHover()) close();
  });
  bar.addEventListener('click', () => {
    if (isOpen() && card.dataset.panel === 'form') formEl.requestSubmit();
    else open('form');
  });
  card.querySelector('[data-back]')!.addEventListener('click', () => open('about'));

  formEl.addEventListener('input', (e) => {
    draft.name = input('name').value;
    draft.contact = input('contact').value;
    const el = e.target as HTMLInputElement;
    if (el.hasAttribute('aria-invalid')) glide(() => setError(el.name as 'name' | 'contact', ''));
    if (status && status !== 'sending') say('');
  });
  // Кнопка отправки стоит вне формы, поэтому сам браузер по Enter форму не отправляет
  formEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing && (e.target as HTMLElement).matches('input')) formEl.requestSubmit();
  });
  formEl.addEventListener('click', (e) => {
    const chip = (e.target as HTMLElement).closest<HTMLButtonElement>('.chip');
    if (!chip) return;
    if (chip.dataset.need !== undefined) {
      const i = Number(chip.dataset.need);
      if (draft.need.has(i)) draft.need.delete(i);
      else draft.need.add(i);
      chip.setAttribute('aria-pressed', String(draft.need.has(i)));
    } else {
      draft.budget = Number(chip.dataset.budget);
      formEl.querySelectorAll('[data-budget]').forEach((b) => b.setAttribute('aria-pressed', String(b === chip)));
    }
  });

  formEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (status === 'sending' || !valid()) return;
    if (!formKey) return say('demo');
    say('sending');
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_key: formKey,
          subject: 'Portfolio request',
          name: draft.name,
          contact: draft.contact,
          need: [...draft.need].map((i) => form.need.en[i]).join(', '),
          budget: form.budget[lang][draft.budget] ?? '',
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      Object.assign(draft, { name: '', contact: '', budget: -1 });
      draft.need.clear();
      thank();
    } catch {
      say('failed');
    }
  });
}

/** Закрыть карточку тапом мимо неё (телефон). */
export function closeCardOutside(target: Node) {
  const card = document.querySelector('.card[data-open]');
  if (card && !card.contains(target) && !canHover()) close();
}
