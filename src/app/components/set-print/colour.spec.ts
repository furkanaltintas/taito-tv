import {Color, bloomOf, develop, roomLight} from './colour';

const px = (r: number, g: number, b: number) => new Uint8ClampedArray([r, g, b, 255]);

describe('light on the photographed set', () => {
  it('throws no light while the set is off', () => {
    expect(roomLight([1, 0.4, 0.1], 0)).toEqual([0, 0, 0]);
    expect(bloomOf([1, 1, 1], 0)).toBe(0);
  });

  it('tints the set in the colour of the picture and never overflows', () => {
    const out = px(0, 0, 0);
    develop(out, px(60, 60, 60), px(120, 120, 120), px(0, 0, 0), [1, 0.2, 0.05], 0);
    expect(out[0]).toBeGreaterThan(out[1]);
    expect(out[1]).toBeGreaterThan(out[2]);
    const white: Color = [2, 2, 2];
    develop(out, px(255, 255, 255), px(255, 255, 255), px(255, 255, 255), white, 1);
    expect(out[0]).toBeGreaterThan(240);
  });
});
