// Все тексты и проекты сайта. Чтобы что-то поменять, достаточно этого файла.

export type Lang = 'en' | 'ru';
export type Text = Record<Lang, string>;

/** Ключ с web3forms.com. Пока пусто, форма только показывает, как всё работает. */
export const formKey = '';

export const me = {
  name: { en: 'Alina Trifonova', ru: 'Алина Трифонова' },
  role: { en: 'Web Designer', ru: 'Веб-дизайнер' },
  about: {
    en: 'Web designer and art director. I create websites and apps for business and teach designers to work with AI.',
    ru: 'Веб-дизайнер и арт-директор. Делаю сайты и приложения для бизнеса и учу дизайнеров работать с ИИ.',
  },
  services: {
    en: ['Web design', 'Art direction', 'AI consultations'],
    ru: ['Веб-дизайн', 'Арт-дирекшн', 'ИИ-консультации'],
  },
  email: 'alina.trifonova1998@mail.ru',
  city: { en: 'Moscow, Russia', ru: 'Москва, Россия' },
  timeZone: 'Europe/Moscow',
  utc: 'GMT+3',
  // Пустой url: пункт виден в карточке, но никуда не ведёт.
  links: [
    { label: 'Telegram', url: '' },
    { label: 'Instagram', url: '' },
    { label: 'Behance', url: '' },
  ],
  // ЗАГЛУШКИ из макета: проверить перед публикацией.
  clients: ['Axiom Labs', 'Monolith', 'Pulse Records', 'Northwind', 'Halden Studio'],
  photo: 'avatar',
  year: 2026,
};

/** Слова заставки, по очереди. */
export const introWords: Text[] = [me.name, me.role, { en: 'Art Director', ru: 'Арт-директор' }];

export const form = {
  need: {
    en: ['Website', 'AI consultation', 'Other'],
    ru: ['Сайт', 'ИИ-консультация', 'Другое'],
  },
  budget: { en: ['< $2k', '$2–5k', '$5k +'], ru: ['< $2k', '$2–5k', '$5k +'] },
};

export interface Project {
  /** Адрес страницы: /work/slug. */
  slug: string;
  title: string;
  category: Text;
  year: number;
  /** Имя картинки из design-assets без расширения. */
  cover: string;
  /** Картинок может быть сколько угодно: узор страницы повторяется каждые 7 штук. */
  gallery: string[];
  /** false — проекта нет в ленте на главной, он виден только в «Все работы». */
  onHome?: boolean;
  // Всё ниже необязательно: пустое поле на странице не показывается, отступы остаются ровными.
  about?: Text;
  process?: Text;
  role?: Text[];
  client?: string;
  /** Адрес сайта. Есть адрес — на обложке появляется ссылка, нет — пункт скрыт. */
  url?: string;
  platform?: string;
  services?: Text;
  timeline?: Text;
  results?: Text[];
}

const sampleAbout: Text = {
  en: 'This is a sample project. A short description of the client and the task will appear here.',
  ru: 'Это пример проекта. Здесь будет короткое описание клиента и задачи.',
};
const sampleProcess: Text = {
  en: 'Here you will read what was done on the project and how the work went.',
  ru: 'Здесь будет рассказ о том, что сделано в проекте и как шла работа.',
};

const sampleResult: Text = {
  en: 'The result of the project will appear here.',
  ru: 'Здесь будет результат проекта.',
};

const web: Text = { en: 'Web design', ru: 'Веб-дизайн' };
const app: Text = { en: 'App design', ru: 'Дизайн приложения' };
const brand: Text = { en: 'Branding', ru: 'Брендинг' };

const c = ['cover-centre', 'cover-right-1', 'cover-right-2', 'cover-left-2', 'cover-left-1'];

function sample(slug: string, title: string, category: Text, year: number, cover: number): Project {
  const gallery = Array.from({ length: 7 }, (_, i) => c[(cover + i) % c.length]);
  return {
    slug, title, category, year, cover: c[cover], gallery, about: sampleAbout, process: sampleProcess,
    // Детали взяты из макета, чтобы страница была собрана целиком. Заменить на настоящие.
    role: [
      { en: 'Art direction', ru: 'Арт-дирекшн' },
      { en: 'Interaction design', ru: 'Дизайн взаимодействий' },
    ],
    client: title,
    url: '',
    platform: 'Webflow',
    services: category,
    timeline: { en: '6 weeks', ru: '6 недель' },
    results: [sampleResult],
  };
}

// ПРИМЕРЫ из макета. Порядок здесь = порядок на ленте и в «Все работы».
export const projects: Project[] = [
  {
    ...sample('axiom-labs', 'Axiom Labs', web, 2024, 0),
    about: {
      en: 'Axiom Labs builds products for people who value calm and precision. We made a fast, very technical system that explains complex things in plain words.',
      ru: 'Axiom Labs делает продукты для тех, кто ценит спокойствие и точность. Мы сделали быструю техничную систему, которая объясняет сложное простыми словами.',
    },
    process: {
      en: 'We started from a single grid and one typeface, then built every page from 14 reusable blocks. Motion is driven only by scroll and cursor.',
      ru: 'Начали с одной сетки и одного шрифта, затем собрали все страницы из 14 повторяющихся блоков. Движение идёт только от прокрутки и курсора.',
    },
    services: { en: 'Web design, Brand', ru: 'Веб-дизайн, бренд' },
    // Цифры из макета: проверить перед публикацией.
    results: [
      { en: '+38% demo requests', ru: '+38% заявок на демо' },
      { en: '2.1s → 0.9s load time', ru: 'Загрузка 2,1 с → 0,9 с' },
    ],
  },
  sample('monolith-mobile', 'Monolith Mobile', app, 2024, 1),
  sample('pulse-records', 'Pulse Records', brand, 2024, 2),
  sample('northwind-coffee', 'Northwind Coffee', brand, 2023, 3),
  sample('fieldnote', 'Fieldnote', web, 2023, 4),
  sample('halden-studio', 'Halden Studio', brand, 2023, 0),
  sample('orbit-health', 'Orbit Health', app, 2022, 3),
  sample('kiln', 'Kiln', web, 2022, 4),
];

/** Сколько разных проектов помещается в ленту на главной. Остальные видны во «Все работы». */
const maxOnHome = 11;

/**
 * Проекты в ленте на главной, первые 11. Если не отмечен ни один, берём все.
 * Нужно минимум 6: если их меньше, лента повторяет те, что есть, и повторы видны на экране.
 */
const picked = projects.filter((p) => p.onHome !== false);
export const featured = (picked.length ? picked : projects).slice(0, maxOnHome);

export const ui = {
  en: {
    allWorks: 'All works', work: 'Work', startProject: 'Start a project', send: 'Send request', back: 'Back',
    services: 'Services', contact: 'Contact', clients: 'Clients', yourName: 'Your name',
    contactField: 'Email or Telegram', need: 'I need', budget: 'Budget', role: 'Role', client: 'Client',
    live: 'Live', website: 'website', about: 'About', details: 'Details', platform: 'Platform',
    timeline: 'Timeline', process: 'Process', results: 'Results', next: 'Next project', top: 'Back to top',
    reply: 'Reply within 24 hours', sending: 'Sending…', thanks: 'Thank you', willReply: 'I will reply within 24 hours', sent: 'Request sent',
    demo: 'Demo mode: nothing was sent', failed: 'Not sent. Try again or email me:',
    required: 'Required field',
    notFound: 'Page not found',
  },
  ru: {
    allWorks: 'Все работы', work: 'Работы', startProject: 'Начать проект', send: 'Отправить', back: 'Назад',
    services: 'Услуги', contact: 'Контакты', clients: 'Клиенты', yourName: 'Ваше имя',
    contactField: 'Почта или Telegram', need: 'Мне нужно', budget: 'Бюджет', role: 'Роль', client: 'Клиент',
    live: 'Сайт', website: 'открыть', about: 'О проекте', details: 'Детали', platform: 'Платформа',
    timeline: 'Срок', process: 'Процесс', results: 'Результат', next: 'Следующий проект', top: 'Наверх',
    reply: 'Отвечу в течение 24 часов', sending: 'Отправляю…', thanks: 'Спасибо', willReply: 'Отвечу в течение 24 часов', sent: 'Заявка отправлена',
    demo: 'Демо: заявка не отправлена', failed: 'Не отправилось. Попробуйте ещё раз или напишите:',
    required: 'Обязательное поле',
    notFound: 'Страница не найдена',
  },
} satisfies Record<Lang, Record<string, string>>;
