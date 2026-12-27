// Линза на ленте: обложки рисует шейдер. Все картинки один раз собраны в одну текстуру,
// при движении меняется только положение ленты.
import { Mesh, Program, Renderer, Texture, Triangle } from 'ogl';
import { featured } from './content';
import { base } from './state';

const CELL_W = 804;
const CELL_H = 600;
/** Пропорции обложки и зазор в ленте. Те же числа стоят в style.css у .strip. */
export const RATIO = 1.34;
export const GAP = 14;
const PAD = 2; // холст чуть шире страницы, его край спрятан
const STRETCH = 0.55; // у края высота ×1,55
const SQUEEZE = 0.7; // насколько сильнее сжимается ширина у края

const desktop = { start: 0.42, blur: 7, shift: 14 };
const phone = { start: 0.62, blur: 4, shift: 8 };
const settings = () => (matchMedia('(max-width: 1199px)').matches ? phone : desktop);

const vertex = /* glsl */ `#version 300 es
  in vec2 position;
  void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

const fragment = /* glsl */ `#version 300 es
  precision highp float;
  uniform sampler2D uAtlas; // все обложки и их уменьшенные копии
  uniform float uMiddle;    // высота центра ленты от низа холста, px
  uniform vec2 uSize;       // холст, px
  uniform vec2 uCard;       // обложка, px
  uniform vec2 uGrid;       // колонки и строки текстуры
  uniform float uCount, uPos, uDpr, uStart, uBlur, uShift;
  uniform vec3 uBg;
  out vec4 result;

  // Сила эффекта: 0 в центре, 1 у края экрана.
  float power(float x) {
    float d = abs(x) / (uSize.x * 0.5);
    return clamp((d - uStart) / (1.0 - uStart), 0.0, 1.0);
  }

  // Точка (x, y) от центра ленты -> цвет обложки (с прозрачностью).
  // radius — сила размытия: на столько же смягчаются края обложки.
  vec4 strip(vec2 point, float radius) {
    float p = power(point.x);
    // У краёв лента проходит быстрее, поэтому обложки выглядят сжатыми.
    float u = point.x + sign(point.x) * uSize.x * 0.5 * (1.0 - uStart) * ${SQUEEZE.toFixed(2)} * p * p * p / 3.0;
    float h = uCard.y * (1.0 + ${STRETCH.toFixed(2)} * p * p);

    // Граница между обложками проходит посередине зазора, поэтому оба края сглажены одинаково.
    float pitch = uCard.x + ${GAP.toFixed(1)};
    float along = u + uPos * pitch + pitch * 0.5;
    float cell = floor(along / pitch);
    float local = along - cell * pitch - ${(GAP / 2).toFixed(1)};
    float index = mod(cell, uCount);

    float edgeX = min(local, uCard.x - local);
    float edgeY = h * 0.5 - abs(point.y);
    float feather = max(0.75 / uDpr, radius);
    float alpha = smoothstep(-feather, feather, edgeX) * smoothstep(-feather, feather, edgeY);
    if (alpha <= 0.0) return vec4(0.0);

    vec2 uv = clamp(vec2(local / uCard.x, 0.5 - point.y / h), vec2(0.006), vec2(0.994));
    vec2 atlas = (vec2(mod(index, uGrid.x), floor(index / uGrid.x)) + uv) / uGrid;

    // Берём копию картинки подходящего размера: мелкие детали не мерцают при медленном движении.
    float texel = ${CELL_W.toFixed(1)} / uCard.x;
    float crisp = log2(texel / uDpr * (1.0 + ${SQUEEZE.toFixed(2)} * p * p)) - 0.2;
    float blurred = log2(1.0 + radius * texel * 0.6);
    vec3 rgb = textureLod(uAtlas, vec2(atlas.x, 1.0 - atlas.y), max(0.0, max(crisp, blurred))).rgb;
    return vec4(rgb * alpha, alpha);
  }

  // Размытие: несколько выборок по спирали из уже смягчённой картинки, без «лесенки».
  vec4 soft(vec2 point, float radius) {
    if (radius < 0.3) return strip(point, radius);
    vec4 sum = vec4(0.0);
    for (int i = 0; i < 5; i++) {
      float f = float(i);
      float r = sqrt((f + 0.5) / 5.0) * radius;
      sum += strip(point + r * vec2(cos(f * 2.39996), sin(f * 2.39996)), radius);
    }
    return sum / 5.0;
  }

  void main() {
    vec2 point = gl_FragCoord.xy / uDpr - vec2(uSize.x * 0.5, uMiddle);
    vec3 color = vec3(0.0);
    vec3 cover = vec3(0.0);
    // Выше и ниже ленты пусто: там только фон.
    if (abs(point.y) < uCard.y * ${((1 + STRETCH) / 2).toFixed(3)} + uBlur * 2.0) {
      float p = power(point.x);
      float k = p * p;
      float radius = uBlur * k;
      vec4 g = soft(point, radius);
      vec4 r = g;
      vec4 b = g;
      if (k > 0.001) {
        vec2 split = vec2(sign(point.x) * uShift * k, 0.0);
        r = soft(point - split, radius);
        b = soft(point + split, radius);
      }
      color = vec3(r.r, g.g, b.b);
      cover = vec3(r.a, g.a, b.a);
    }
    result = vec4(color + uBg * (1.0 - cover), 1.0);
  }
`;

function load(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Собирает все обложки в одну картинку сеткой, с обрезкой как object-fit: cover. */
async function buildAtlas() {
  // Телефону хватает маленьких копий: они уже загружены для обычной ленты
  const width = matchMedia('(max-width: 767px)').matches ? 800 : 1600;
  const images = await Promise.all(featured.map((p) => load(`${base}/images/${p.cover}-${width}.webp`)));
  const columns = Math.ceil(Math.sqrt(images.length));
  const rows = Math.ceil(images.length / columns);
  const canvas = document.createElement('canvas');
  canvas.width = columns * CELL_W;
  canvas.height = rows * CELL_H;
  const ctx = canvas.getContext('2d')!;
  images.forEach((img, i) => {
    const scale = Math.max(CELL_W / img.width, CELL_H / img.height);
    const w = CELL_W / scale;
    const h = CELL_H / scale;
    ctx.drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h,
      (i % columns) * CELL_W, Math.floor(i / columns) * CELL_H, CELL_W, CELL_H);
  });
  return { canvas, columns, rows };
}

async function create() {
  const atlas = await buildAtlas();
  const renderer = new Renderer({
    // Холст непрозрачный и сам рисует фон: браузеру нечего смешивать, фон не мигает.
    alpha: false, depth: false, dpr: Math.min(devicePixelRatio, 2),
  });
  const { gl } = renderer;
  if (!renderer.isWebgl2) throw new Error('lens needs WebGL2');
  const texture = new Texture(gl, {
    image: atlas.canvas, generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR, magFilter: gl.LINEAR,
  });
  const uniforms = {
    uAtlas: { value: texture },
    uMiddle: { value: 0 },
    uSize: { value: [1, 1] },
    uCard: { value: [1, 1] },
    uGrid: { value: [atlas.columns, atlas.rows] },
    uCount: { value: featured.length },
    uPos: { value: 0 },
    uDpr: { value: renderer.dpr },
    uStart: { value: 0 },
    uBlur: { value: 0 },
    uShift: { value: 0 },
    uBg: { value: [0, 0, 0] },
  };
  const program = new Program(gl, { vertex, fragment, uniforms, depthTest: false });
  if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) throw new Error('lens shader');
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
  gl.canvas.classList.add('lens');
  gl.canvas.setAttribute('aria-hidden', 'true');
  // Браузер отобрал видеокарту (бывает в фоновой вкладке): на следующей главной линза соберётся заново
  gl.canvas.addEventListener('webglcontextlost', () => { shared = null; });
  return { renderer, uniforms, mesh, canvas: gl.canvas as HTMLCanvasElement };
}

let shared: ReturnType<typeof create> | null = null;

/**
 * Вешает линзу поверх обычной ленты. Если WebGL недоступен, остаётся ровная лента.
 * position() — номер обложки в центре.
 */
export async function mountLens(root: HTMLElement, position: () => number, signal: AbortSignal) {
  let lens: Awaited<ReturnType<typeof create>>;
  try {
    lens = await (shared ??= create());
  } catch {
    shared = null;
    return null;
  }
  if (signal.aborted || lens.renderer.gl.isContextLost()) return null;
  const { renderer, uniforms, mesh, canvas } = lens;
  const strip = root.querySelector<HTMLElement>('.strip')!;

  let last = 0;
  let late = 0;
  let frames = 0;
  let slow = false;
  const draw = () => {
    const now = performance.now();
    const gap = now - last;
    last = now;
    if (gap < 120) {
      frames++;
      if (gap > 22) late++;
    } else if (slow && renderer.dpr > 1.5) {
      // Чёткость меняем только в начале нового движения: на стоящей ленте это выглядело бы как моргание.
      renderer.dpr = 1.5;
      resize();
    }
    uniforms.uPos.value = position();
    renderer.render({ scene: mesh });
  };
  /** Лента остановилась: запоминаем, успевало ли устройство рисовать. */
  const rest = () => {
    if (frames > 40) slow = late / frames > 0.3;
    late = frames = 0;
  };
  const resize = () => {
    // Холст во весь экран: у него нет видимой границы внутри страницы.
    const width = root.clientWidth + PAD * 2;
    const height = root.clientHeight + PAD * 2;
    const cardHeight = strip.clientHeight;
    // Лента сдвинута на половину высоты вверх, поэтому offsetTop — это её центр.
    uniforms.uMiddle.value = height - strip.offsetTop - PAD;
    renderer.setSize(width, height);
    uniforms.uDpr.value = renderer.dpr;
    const s = settings();
    uniforms.uSize.value = [width, height];
    uniforms.uCard.value = [cardHeight * RATIO, cardHeight];
    uniforms.uStart.value = s.start;
    uniforms.uBlur.value = s.blur;
    uniforms.uShift.value = s.shift;
    draw();
  };
  const paint = () => {
    const rgb = getComputedStyle(document.documentElement).backgroundColor.match(/\d+/g)!;
    uniforms.uBg.value = rgb.slice(0, 3).map((v) => Number(v) / 255);
    draw();
  };

  strip.after(canvas);
  root.classList.add('has-lens');
  paint();
  resize();
  window.addEventListener('resize', resize, { signal });
  const theme = new MutationObserver(paint);
  theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  canvas.addEventListener('webglcontextlost', () => root.classList.remove('has-lens'), { signal });
  signal.addEventListener('abort', () => theme.disconnect());

  /** Номер обложки под курсором (как у position) или null, если мимо. */
  const hit = (clientX: number, clientY: number) => {
    const box = canvas.getBoundingClientRect();
    const [width] = uniforms.uSize.value;
    const [cardW, cardH] = uniforms.uCard.value;
    const x = clientX - box.left - width / 2;
    const y = clientY - box.top - PAD - strip.offsetTop;
    const start = uniforms.uStart.value;
    const p = Math.min(1, Math.max(0, (Math.abs(x) / (width / 2) - start) / (1 - start)));
    if (Math.abs(y) > (cardH * (1 + STRETCH * p * p)) / 2) return null;
    const u = x + Math.sign(x) * (width / 2) * (1 - start) * SQUEEZE * (p ** 3 / 3);
    const pitch = cardW + GAP;
    const place = u / pitch + position();
    const index = Math.round(place);
    return Math.abs(place - index) * pitch > cardW / 2 ? null : index;
  };

  return { canvas, draw, hit, rest };
}
