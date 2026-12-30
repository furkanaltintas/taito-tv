export type Color = [number, number, number];

const toLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** What a picture of this average colour throws into the room, for eyes that have adapted to it. */
export function roomLight(mean: readonly [number, number, number], power: number): Color {
  const linear = mean.map(toLinear);
  const white = Math.max(...linear) * 0.16;
  const [r, g, b] = linear.map((c) => c * 0.84 + white);
  const luminance = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const scale = (power * 0.4) / (0.26 + luminance * 1.25);
  return [r * scale, g * scale, b * scale];
}

/** Only bright pictures bloom: white pages do, orange ones hardly. */
export function bloomOf(mean: readonly [number, number, number], power: number): number {
  const [r, g, b] = mean.map(toLinear);
  const luminance = (r * 0.2126 + g * 0.7152 + b * 0.0722) * power;
  return Math.min(1, Math.max(0, (luminance - 0.25) / 0.3));
}

const LINEAR = Float32Array.from({length: 256}, (_, i) => toLinear(i / 255));
const STEPS = 8191;
const SHOWN = Uint8Array.from({length: STEPS + 1}, (_, i) => {
  const v = i / STEPS;
  return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
});
const KNEE = 0.76;

/**
 * Adds the light of the picture to the dark set, pixel by pixel, with the bloom
 * around a bright one, and tones the sum exactly as the 3D
 * renderer does (Khronos PBR Neutral). The photographs hold plain amounts of light.
 */
export function develop(out: Uint8ClampedArray, dark: Uint8ClampedArray, light: Uint8ClampedArray, glow: Uint8ClampedArray, [tr, tg, tb]: Color, bloom: number): void {
  for (let i = 0; i < out.length; i += 4) {
    let r = LINEAR[dark[i]] + (LINEAR[light[i]] + LINEAR[glow[i]] * bloom) * tr;
    let g = LINEAR[dark[i + 1]] + (LINEAR[light[i + 1]] + LINEAR[glow[i + 1]] * bloom) * tg;
    let b = LINEAR[dark[i + 2]] + (LINEAR[light[i + 2]] + LINEAR[glow[i + 2]] * bloom) * tb;
    const low = r < g ? (r < b ? r : b) : g < b ? g : b;
    const offset = low < 0.08 ? low - 6.25 * low * low : 0.04;
    r -= offset;
    g -= offset;
    b -= offset;
    const peak = r > g ? (r > b ? r : b) : g > b ? g : b;
    if (peak > KNEE) {
      const room = 1 - KNEE;
      const top = 1 - (room * room) / (peak + room - KNEE);
      const pale = 1 - 1 / (0.15 * (peak - top) + 1);
      const scale = (top / peak) * (1 - pale);
      r = r * scale + top * pale;
      g = g * scale + top * pale;
      b = b * scale + top * pale;
    }
    out[i] = SHOWN[(r * STEPS) | 0];
    out[i + 1] = SHOWN[(g * STEPS) | 0];
    out[i + 2] = SHOWN[(b * STEPS) | 0];
    out[i + 3] = 255;
  }
}
