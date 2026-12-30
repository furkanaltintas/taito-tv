import {Color, develop} from './colour';
import {Box, Layout, boxOf} from '../set-stage/layout';
import {sheet} from './sheet';

const {ratio: SCALE, layout: from, parts} = sheet;
/** Strength of the white light the photograph was taken in. */
const TAKEN_AT = 0.4;
/** Soft edge of a small part, so it melts into the plate it is laid on. */
const FEATHER = 3;

export interface Photos {
  /** Without the picture, by night or by the lamp. */
  dark: HTMLImageElement;
  /** What a white picture adds, and its bloom. */
  light: HTMLImageElement;
  glow: HTMLImageElement;
}

type Part = keyof typeof parts;
/** Where stretches of the photograph begin on it and on the page. */
type Marks = readonly (readonly [number, number])[];

function sheetOf(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')!];
}

/**
 * Lays photographs of the rendered television out to the size of the page. Edges, corners and small
 * parts keep their size; only the plain stretches between them give way.
 */
export class Print {
  private readonly laid = new Map<HTMLImageElement, Uint8ClampedArray>();
  private layoutNow: Layout | null = null;
  private keys: {box: Box; part: Part; el: HTMLElement}[] = [];
  private knobs: Box[] = [];
  private down = '';
  private ratio = 1;

  layout(layout: Layout, ratio: number, room: HTMLElement): void {
    this.layoutNow = layout;
    this.ratio = ratio;
    this.laid.clear();
    this.knobs = [...room.querySelectorAll<HTMLElement>('.cabinet .dial')].map(boxOf);
    this.keys = [...room.querySelectorAll<HTMLElement>('.cabinet .key, section.deck .key')]
      .filter((el) => el.offsetWidth)
      .map((el) => ({el, box: boxOf(el), part: el.closest('.cabinet') ? 'plateKey' : 'deckKey'}));
  }

  /** Paints the set in the light of its own picture. */
  paint(canvas: HTMLCanvasElement, {dark, light, glow}: Photos, colour: Color, bloom: number): void {
    const {layoutNow: l} = this;
    if (!l) return;
    const down = this.keys.map(({el}) => (pressed(el) ? 1 : 0)).join('');
    if (down !== this.down) this.laid.clear();
    this.down = down;
    const [w, h] = [Math.round(l.width * this.ratio), Math.round(l.height * this.ratio)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    const ctx = canvas.getContext('2d', {alpha: false})!;
    const image = ctx.createImageData(w, h);
    develop(image.data, this.lay(dark, w, h), this.lay(light, w, h), this.lay(glow, w, h), colour.map((c) => c / TAKEN_AT) as Color, bloom);
    ctx.putImageData(image, 0, 0);
  }

  private lay(image: HTMLImageElement, w: number, h: number): Uint8ClampedArray {
    const known = this.laid.get(image);
    if (known) return known;
    const [, ctx] = sheetOf(w, h);
    ctx.imageSmoothingQuality = 'high';
    ctx.scale(this.ratio, this.ratio);
    this.shell(ctx, image);
    this.small(ctx, image);
    const {data} = ctx.getImageData(0, 0, w, h);
    this.laid.set(image, data);
    return data;
  }

  /** Room, cabinet and deck. */
  private shell(ctx: CanvasRenderingContext2D, image: HTMLImageElement): void {
    const l = this.layoutNow!;
    const across: Marks = [
      ...margin(from.cabinet.x, l.cabinet.x),
      [from.tube.x, l.tube.x],
      [from.tube.x + from.tube.w, l.tube.x + l.tube.w],
      [from.cabinet.x + from.cabinet.w, l.cabinet.x + l.cabinet.w],
      ...rest(from.cabinet.x + from.cabinet.w, l.cabinet.x + l.cabinet.w, from.width, l.width),
    ];
    const along: Marks = [
      ...margin(from.cabinet.y, l.cabinet.y),
      [from.tube.y, l.tube.y],
      [from.tube.y + from.tube.h, l.tube.y + l.tube.h],
      [from.cabinet.y + from.cabinet.h, l.cabinet.y + l.cabinet.h],
      [from.deck.y + from.deck.h, l.deck.y + l.deck.h],
      ...rest(from.deck.y + from.deck.h, l.deck.y + l.deck.h, from.height, l.height),
    ];
    stretch(ctx, image, across, along, this.ratio);
  }

  private small(ctx: CanvasRenderingContext2D, image: HTMLImageElement): void {
    const l = this.layoutNow!;
    const put = (part: Part, box: Box, edge: number, fade = FEATHER) => {
      const p = parts[part];
      const cut = (at: number, size: number, to: number, long: number): Marks => {
        const e = Math.min(edge, size / 2, long / 2);
        return [[at, to], [at + e, to + e], [at + size - e, to + long - e], [at + size, to + long]];
      };
      const [patch, soft] = sheetOf(Math.ceil(box.w * this.ratio) + 1, Math.ceil(box.h * this.ratio) + 1);
      soft.imageSmoothingQuality = 'high';
      soft.scale(this.ratio, this.ratio);
      stretch(soft, image, cut(p.x, p.w, 0, box.w), cut(p.y, p.h, 0, box.h), this.ratio);
      feather(soft, box.w, box.h, fade);
      ctx.drawImage(patch, box.x, box.y, patch.width / this.ratio, patch.height / this.ratio);
    };
    const around = (part: Part, box: Box, width: number): Box => {
      const by = (parts[part].w - width) / 2;
      return {x: box.x - by, y: box.y - by, w: box.w + by * 2, h: box.h + by * 2};
    };
    if (l.louvres.h >= 40) this.grille(ctx, image, l.louvres);
    for (const box of this.knobs) {
      const by = (18 * box.w) / 88;
      put('knob', {x: box.x - by, y: box.y - by, w: box.w + by * 2, h: box.h + by * 2}, 0, by * 0.8);
    }
    put('slot', around('slot', l.slot, from.slot.w), 16);
    if (l.counter) put('slot', around('slot', l.counter, from.slot.w), 16);
    this.keys.forEach(({box, part, el}) => {
      const by = part === 'plateKey' ? 7 : 6;
      const sunk = pressed(el) ? 1.5 : 0;
      put(part, {x: box.x - by, y: box.y - by + sunk, w: box.w + by * 2, h: box.h + by * 2 - sunk}, 14);
    });
    const {w, h} = parts.badge;
    const bottom = l.well.y + l.well.h;
    put('badge', {x: l.well.x + l.well.w / 2 - w / 2, y: (bottom + l.cabinet.y + l.cabinet.h) / 2 + 1 - h / 2, w, h}, 0);
    const right = l.cabinet.x + l.cabinet.w - 9;
    const left = l.well.x + l.well.w + 9;
    const middle = l.panel.y + l.panel.h / 2;
    const screws = [
      [left + 10, l.panel.y + 5], [right - 10, l.panel.y + 5], [left + 6, middle], [right - 6, middle],
      [l.deck.x + 8, l.deck.y + l.deck.h / 2], [l.deck.x + l.deck.w - 8, l.deck.y + l.deck.h / 2],
    ];
    for (const [x, y] of screws) ctx.drawImage(image, (parts.screw.x + 6) * SCALE, (parts.screw.y + 6) * SCALE, 8 * SCALE, 8 * SCALE, x - 4, y - 4, 8, 8);
  }

  /** Its bars keep their distance: the opening shows as many of them as it has room for. */
  private grille(ctx: CanvasRenderingContext2D, image: HTMLImageElement, box: Box): void {
    const p = parts.grille;
    const cap = 24;
    const inner = box.h - cap * 2;
    const pitch = 9;
    const piece = Math.floor((p.h - cap * 2) / pitch) * pitch;
    const draw = (sy: number, h: number, y: number) => ctx.drawImage(image, p.x * SCALE, (p.y + sy) * SCALE, p.w * SCALE, h * SCALE, box.x, y, box.w, h);
    draw(p.h - cap, cap, box.y + box.h - cap);
    // Whole bars from the top; a remainder too small for a bar is dark, as the gap is.
    for (let y = 0; y < inner; y += piece) draw(cap, Math.min(piece, inner - y), box.y + cap + y);
    draw(0, cap, box.y);
  }
}

function pressed(el: HTMLElement): boolean {
  return el.matches(':active, .down') || el.getAttribute('aria-pressed') === 'true';
}

/** The room before the set: cut off if the window has less of it, drawn out if it has more. */
function margin(photo: number, page: number): Marks {
  return page <= photo ? [[photo - page, 0], [photo, page]] : [[0, 0], [photo, page]];
}

function rest(photo: number, page: number, photoEnd: number, pageEnd: number): Marks {
  return [[Math.min(photoEnd, photo + pageEnd - page), pageEnd]];
}

function stretch(ctx: CanvasRenderingContext2D, image: HTMLImageElement, across: Marks, along: Marks, ratio: number): void {
  // Pieces meet on whole pixels, or a hairline would show between them.
  const snap = (value: number) => Math.round(value * ratio) / ratio;
  for (let j = 1; j < along.length; j++) {
    for (let i = 1; i < across.length; i++) {
      const [[sx, x], [sx2, x2]] = [across[i - 1], across[i]];
      const [[sy, y], [sy2, y2]] = [along[j - 1], along[j]];
      const [left, top, w, h] = [snap(x), snap(y), snap(x2) - snap(x), snap(y2) - snap(y)];
      if (w > 0 && h > 0 && sx2 > sx && sy2 > sy) ctx.drawImage(image, sx * SCALE, sy * SCALE, (sx2 - sx) * SCALE, (sy2 - sy) * SCALE, left, top, w, h);
    }
  }
}

function feather(ctx: CanvasRenderingContext2D, w: number, h: number, reach: number): void {
  ctx.globalCompositeOperation = 'destination-in';
  for (const [x, y, size] of [[1, 0, w], [0, 1, h]] as const) {
    const fade = ctx.createLinearGradient(0, 0, x * size, y * size);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(reach / size, '#000');
    fade.addColorStop(1 - reach / size, '#000');
    fade.addColorStop(1, 'transparent');
    ctx.fillStyle = fade;
    ctx.fillRect(-1, -1, w + 2, h + 2);
  }
}
