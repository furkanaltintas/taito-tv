import {CanvasTexture, Color, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Texture} from 'three';

/** Draws a square tile whose edges meet, one grey value per pixel. */
function tile(size: number, value: (x: number, y: number) => number, repeat: number): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const v = Math.max(0, Math.min(255, value(i % size, Math.floor(i / size)) * 255));
    image.data.set([v, v, v, 255], i * 4);
  }
  ctx.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  // Most parts carry page pixels as texture coordinates.
  texture.repeat.set(1 / repeat, 1 / repeat);
  texture.anisotropy = 8;
  return texture;
}

/** Repeatable, so the set looks the same on every visit. */
function random(seed: number): () => number {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** The pebbled surface of moulded plastic. */
function grain(): Texture {
  const size = 256;
  const next = random(7);
  const raw = Float32Array.from({length: size * size}, next);
  const soft = (x: number, y: number) => {
    let sum = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += raw[((y + dy + size) % size) * size + ((x + dx + size) % size)];
    return sum / 9;
  };
  return tile(size, (x, y) => 0.5 + (soft(x, y) - 0.5) * 2.2, 150);
}

/** Long scratches in one direction, left by the brush. */
function brushed(): Texture {
  const size = 256;
  const next = random(41);
  const rows = Array.from({length: size}, () => ({base: next(), phase: next() * 6.28, turns: 1 + Math.floor(next() * 3)}));
  return tile(size, (x, y) => {
    const {base, phase, turns} = rows[y];
    return 0.5 + (base - 0.5) * 0.7 + Math.sin((x / size) * 6.2832 * turns + phase) * 0.09;
  }, 128);
}

/** Growth rings cut lengthways: long, slightly wandering lines. */
export function wood(across: boolean): Texture {
  const size = 512;
  const next = random(23);
  const rows = Array.from({length: size}, next);
  const streak = (v: number) => {
    const i = Math.floor(v);
    const f = v - i;
    const at = (k: number) => rows[((k % size) + size) % size];
    return at(i) * (1 - f) + at(i + 1) * f;
  };
  return tile(size, (x, y) => {
    const [u, v] = across ? [x, y] : [y, x];
    const bend = Math.sin((u / size) * 6.2832) * 5 + Math.sin((u / size) * 12.566 + 1.7) * 2;
    return 0.3 + 0.35 * streak(v * 0.25 + bend) + 0.35 * streak(v + bend);
  }, 420);
}

export interface Materials {
  body: MeshStandardMaterial;
  /** The same plastic where it is rounded: fingers and time have polished it. */
  edge: MeshStandardMaterial;
  surround: MeshStandardMaterial;
  aluminium: MeshPhysicalMaterial;
  faceplate: MeshPhysicalMaterial;
  key: MeshStandardMaterial;
  rubber: MeshStandardMaterial;
  recess: MeshStandardMaterial;
}

/** Physically based surfaces of the set. Roughness and metalness follow the real materials. */
export function makeMaterials(): Materials {
  const pebble = grain();
  const brush = brushed();
  return {
    /** Matt ABS: the grain moves its roughness between about 0.35 and 0.5. */
    body: new MeshStandardMaterial({color: new Color('#50514f'), metalness: 0, roughness: 0.85, roughnessMap: pebble, bumpMap: pebble, bumpScale: 0.22}),
    edge: new MeshStandardMaterial({color: new Color('#50514f'), metalness: 0, roughness: 0.4}),
    /** Smoother, so that the picture shows in it. */
    surround: new MeshStandardMaterial({color: new Color('#242625'), metalness: 0, roughness: 0.38, emissive: new Color(0, 0, 0)}),
    aluminium: new MeshPhysicalMaterial({color: new Color('#b9bdb9'), metalness: 0.8, roughness: 0.34, roughnessMap: null, bumpMap: brush, bumpScale: 0.35, anisotropy: 0.6}),
    /** The same metal, anodised dark so that the lettering stays readable on it. */
    faceplate: new MeshPhysicalMaterial({color: new Color('#777977'), metalness: 0.8, roughness: 0.42, bumpMap: brush, bumpScale: 0.6, anisotropy: 0.75}),
    key: new MeshStandardMaterial({color: new Color('#4a4c4a'), metalness: 0, roughness: 0.45, bumpMap: pebble, bumpScale: 0.12}),
    rubber: new MeshStandardMaterial({color: new Color('#121312'), metalness: 0, roughness: 0.8}),
    recess: new MeshStandardMaterial({color: new Color('#060707'), metalness: 0, roughness: 0.9}),
  };
}

/** Colour texture from a drawing. */
export function drawn(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
