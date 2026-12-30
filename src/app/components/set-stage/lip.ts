import {Box} from './layout';
import {barrelPath} from './barrel-path';

/** Lays the surround over the page's picture, whose straight edges it hides. */
export function overlay(canvas: HTMLCanvasElement, scene: HTMLCanvasElement, tube: Box, ratio: number): void {
  const [w, h] = [Math.round(tube.w * ratio), Math.round(tube.h * ratio)];
  if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const rim = barrelPath(tube.w, tube.h);
  const lip = new Path2D();
  lip.rect(0, 0, tube.w, tube.h);
  lip.addPath(rim);
  ctx.save();
  ctx.scale(w / tube.w, h / tube.h);
  ctx.clearRect(0, 0, tube.w, tube.h);
  ctx.save();
  ctx.clip(lip, 'evenodd');
  ctx.drawImage(scene, tube.x * ratio, tube.y * ratio, tube.w * ratio, tube.h * ratio, 0, 0, tube.w, tube.h);
  // The rubber gasket between plastic and glass.
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgb(5 5 6 / 0.82)';
  ctx.stroke(rim);
  ctx.restore();
  ctx.restore();
}
