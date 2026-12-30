/** Everything is measured from the live page: one unit in the scene is one CSS pixel on the plane of the cabinet front. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Layout {
  width: number;
  height: number;
  cabinet: Box;
  well: Box;
  tube: Box;
  panel: Box;
  louvres: Box;
  deck: Box;
  slot: Box;
  counter: Box | null;
}

/** Offsets add up without the transform of a knocked cabinet, which client rectangles would include. */
export function boxOf(el: HTMLElement): Box {
  let x = 0;
  let y = 0;
  for (let at: HTMLElement | null = el; at; at = at.offsetParent as HTMLElement | null) {
    x += at.offsetLeft + (at === el ? 0 : at.clientLeft);
    y += at.offsetTop + (at === el ? 0 : at.clientTop);
  }
  return {x, y, w: el.offsetWidth, h: el.offsetHeight};
}

export function measure(room: HTMLElement): Layout | null {
  const box = (selector: string): Box | null => {
    const el = room.querySelector<HTMLElement>(selector);
    return el?.offsetWidth ? boxOf(el) : null;
  };
  const cabinet = box('.cabinet');
  const well = box('.well');
  const tube = box('.tube');
  const panel = box('.panel');
  const louvres = box('.louvres');
  const deck = box('section.deck');
  const slot = box('.tape-slot');
  if (!cabinet || !well || !tube || !panel || !louvres || !deck || !slot) return null;
  return {width: room.clientWidth, height: room.clientHeight, cabinet, well, tube, panel, louvres, deck, slot, counter: box('.counter')};
}
