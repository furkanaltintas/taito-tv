/** Runs inside the page: photographs the rendered television in layers. See print-set.mjs. */
import {Color, Mesh, NoToneMapping} from 'three';
import {FRAGMENT, VERTEX} from '../src/app/components/crt-glass/glass-shader';
import {Box, boxOf, measure} from '../src/app/components/set-stage/layout';
import {World} from '../src/app/components/set-stage/world';

export async function photograph(ratio: number) {
  await document.fonts.load('850 74px "Anybody Variable"');
  const room = document.querySelector<HTMLElement>('.room')!;
  const layout = measure(room)!;
  const map = document.createElement('canvas');
  [map.width, map.height] = [48, 32];
  const ctx = map.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 48, 32);
  const canvas = document.createElement('canvas');
  const world = new World(canvas, map);
  world.layout(layout, ratio, room);
  // Private parts are taken apart for the photograph: small parts lie on the sheet by themselves.
  const {details, shell, renderer, bloom} = world as unknown as {
    bloom: {strength: number};
    details: {group: Mesh; knobs: {mesh: Mesh}[]; keys: {mesh: Mesh}[]};
    shell: Mesh;
    renderer: World['renderer'];
  };
  // Plain amounts of light, so that they can be added up. The page develops the sum like the renderer does.
  renderer.toneMapping = NoToneMapping;
  for (const {mesh} of details.knobs) {
    mesh.rotation.z = 0;
    mesh.children[3].visible = false;
  }
  for (const {mesh} of details.keys) mesh.position.z = 5;
  const shot = (parts: boolean, light: number, lamp: number) => {
    details.group.visible = parts;
    shell.children.slice(4).forEach((frame) => (frame.visible = parts));
    renderer.shadowMap.needsUpdate = true;
    world.render({light: new Color(light, light, light), power: light ? 1 : 0, lamp, eye: [0, 0]});
    return canvas.toDataURL('image/png');
  };
  const shots: Record<string, string> = {};
  const strength = bloom.strength;
  for (const [name, light, lamp, glow] of [['off', 0, 0, 0], ['lit', 0.4, 0, 0], ['glow', 0.4, 0, strength], ['lamp', 0, 1, 0]] as const) {
    bloom.strength = glow;
    shots[name] = shot(false, light, lamp);
    shots[name + '-parts'] = shot(true, light, lamp);
  }
  const grown = ({x, y, w, h}: Box, by: number): Box => ({x: x - by, y: y - by, w: w + by * 2, h: h + by * 2});
  const pick = (selector: string, by: number) => grown(boxOf(room.querySelector<HTMLElement>(selector)!), by);
  const {cabinet, well} = layout;
  const strip = cabinet.y + cabinet.h - well.y - well.h;
  const badge = Math.min(strip - 6, 12);
  const wide = (badge * 640) / 96;
  const plateX = well.x + well.w + 9;
  const parts: Record<string, Box> = {
    knob: pick('.cabinet .dial-large', 18),
    plateKey: pick('.panel > .key', 7),
    deckKey: pick('.key.load', 6),
    grille: pick('.louvres', 0),
    slot: pick('.tape-slot', 7),
    badge: {x: well.x + well.w / 2 - wide / 2 - 6, y: well.y + well.h + strip / 2 + 1 - badge / 2 - 3, w: wide + 12, h: badge + 6},
    screw: {x: plateX, y: layout.panel.y - 5, w: 20, h: 20},
  };
  return {layout, parts, shots};
}

/** The faceplate alone, without scanlines: those must fall on whole pixels of the page. */
export function glass(power: number): string {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [1014, 752];
  const gl = canvas.getContext('webgl2', {alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true})!;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.uniform2f(gl.getUniformLocation(program, 'size'), canvas.width, canvas.height);
  gl.uniform1f(gl.getUniformLocation(program, 'ratio'), 1);
  gl.uniform1f(gl.getUniformLocation(program, 'power'), power);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return canvas.toDataURL('image/png');
}
