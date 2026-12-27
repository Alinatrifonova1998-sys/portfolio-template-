// Страница «не найдено»: для битых ссылок и неизвестных адресов. Уйти с неё можно через шапку.
import { footer, header } from '../layout';
import { t } from '../state';

export function lost() {
  return `
    <main class="works lost">
      ${header(false)}
      <div class="lost__center" data-group>
        <h1 class="big" data-rise>404</h1>
        <p data-rise>${t().notFound}</p>
      </div>
      ${footer()}
    </main>`;
}
