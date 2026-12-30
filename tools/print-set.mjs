/**
 * Photographs the 3D television for browsers that cannot render it, and writes public/images/set/.
 *
 *   npm run build && PORT=4000 npm run serve:ssr:app
 *   node tools/print-set.mjs http://localhost:4000
 *
 * Needs Playwright with Chromium (npm i --no-save playwright). Run it again after changing the 3D model.
 */
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {mkdir, writeFile} from 'node:fs/promises';

const {chromium} = createRequire(import.meta.url)('playwright');
const url = process.argv[2] ?? 'http://localhost:4000';
const RATIO = 1.5;
const OUT = 'public/images/set';

const {outputFiles} = await build({entryPoints: ['tools/print-set.entry.ts'], bundle: true, write: false, format: 'iife', globalName: 'printSet', target: 'es2022'});
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 2700, height: 1000}, reducedMotion: 'reduce'});
page.on('pageerror', (error) => console.error(error));
await page.addInitScript(() => {
  // The photographer may work without a graphics card.
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, options) {
    return get.call(this, type, options && {...options, failIfMajorPerformanceCaveat: false, preserveDrawingBuffer: true});
  };
});
await page.goto(url);
await page.waitForSelector('.key.load');
await page.waitForTimeout(1500);
await page.addScriptTag({content: outputFiles[0].text});

const sheet = await page.evaluate(async (ratio) => {
  const {layout, parts, shots} = await window.printSet.photograph(ratio);
  const load = async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
  };
  // Small parts lie in a row under the room, each at a whole pixel.
  const places = {};
  let x = 0;
  const tall = Math.ceil(Math.max(...Object.values(parts).map((p) => p.h)));
  for (const [name, p] of Object.entries(parts)) {
    places[name] = {x: Math.round(x * ratio) / ratio, y: layout.height, w: p.w, h: p.h};
    x += Math.ceil(p.w) + 4;
  }
  const lay = async (name) => {
    const canvas = document.createElement('canvas');
    canvas.width = layout.width * ratio;
    canvas.height = (layout.height + tall + 2) * ratio;
    const ctx = canvas.getContext('2d');
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(await load(shots[name]), 0, 0);
    const all = await load(shots[name + '-parts']);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    for (const [key, p] of Object.entries(parts)) {
      const to = places[key];
      ctx.drawImage(all, p.x * ratio, p.y * ratio, p.w * ratio, p.h * ratio, to.x, to.y, to.w, to.h);
    }
    return canvas;
  };
  const off = await lay('off');
  const lit = await lay('lit');
  const glow = await lay('glow');
  // Only what is added to the photograph before it: the page tints it and lays it over the dark set.
  const linear = Array.from({length: 256}, (_, i) => (i <= 10 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
  const shown = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  const take = (canvas, from) => {
    const [ctx, under] = [canvas.getContext('2d'), from.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)];
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < image.data.length; i++) if (i % 4 < 3) image.data[i] = shown(Math.max(0, linear[image.data[i]] - linear[under.data[i]]));
    ctx.putImageData(image, 0, 0);
  };
  take(glow, lit);
  take(lit, off);
  const encode = (source, quality) => {
    if (source instanceof HTMLCanvasElement) return write(source, quality);
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [source.width, source.height];
    canvas.getContext('2d').drawImage(source, 0, 0);
    return write(canvas, quality);
  };
  const write = (canvas, quality) => canvas.toDataURL('image/webp', quality).split(',')[1];
  return {files: {off: encode(off, 0.86), light: encode(lit, 0.8), glow: encode(glow, 0.7), lamp: encode(await lay('lamp'), 0.86), glass: encode(await load(window.printSet.glass(1)), 0.85), 'glass-off': encode(await load(window.printSet.glass(0)), 0.85)}, layout, places};
}, RATIO);
await browser.close();

await mkdir(OUT, {recursive: true});
for (const [name, data] of Object.entries(sheet.files)) await writeFile(`${OUT}/${name}.webp`, Buffer.from(data, 'base64'));
const plan = JSON.stringify({ratio: RATIO, layout: sheet.layout, parts: sheet.places}, null, 2).replace(/"(\w+)":/g, '$1:').replace(/(\d+\.\d{3})\d+/g, '$1');
await writeFile('src/app/components/set-print/sheet.ts', `/** Written by tools/print-set.mjs: where everything lies on the photographs. */\nexport const sheet = ${plan};\n`);
