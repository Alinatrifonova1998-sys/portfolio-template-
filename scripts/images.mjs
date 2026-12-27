// Делает из каждой картинки в design-assets две копии WebP: 800 и 1600 px по ширине.
import { readdir, mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { projects } from '../src/content.ts';

await mkdir('public/images', { recursive: true });
for (const file of await readdir('design-assets')) {
  if (!/\.(jpe?g|png)$/i.test(file)) continue;
  const name = file.replace(/\.\w+$/, '');
  for (const width of [800, 1600]) {
    await sharp(`design-assets/${file}`)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 66, effort: 6 })
      .toFile(`public/images/${name}-${width}.webp`);
  }
  console.log(name);
}

// Картинка для превью ссылки в Telegram и соцсетях: обложка первого проекта.
await sharp(`public/images/${projects[0].cover}-1600.webp`).resize(1200, 630).jpeg({ quality: 85 }).toFile('public/og.jpg');
console.log('og.jpg');
