import {BREADTH, DotMatch, WIN_AT} from './dot-match';

const FRAME = 1 / 60;

/** Plays with a paddle that is always, or never, where the ball is. */
function play(match: DotMatch, follow: boolean, seconds: number): Set<string | null> {
  const seen = new Set<string | null>();
  for (let t = 0; t < seconds && !match.winner; t += FRAME) {
    seen.add(match.step(FRAME, follow ? match.across : match.across < BREADTH / 2 ? BREADTH : 0));
  }
  return seen;
}

describe('DotMatch', () => {
  it('returns the ball and speeds up with every hit', () => {
    const match = new DotMatch(160, () => 0.7);
    play(match, true, 1);
    const served = match.speed;
    expect(play(match, true, 6)).toContain('player');
    expect(match.speed).toBeGreaterThan(served);
    expect(match.score[1]).toBe(0);
  });

  it('ends when the television reaches the winning score', () => {
    const match = new DotMatch(160, () => 0.7);
    play(match, false, 300);
    expect(match.winner).toBe('rival');
    expect(match.score[1]).toBe(WIN_AT);
    expect(match.step(FRAME, 50)).toBeNull();
  });

  it('can be won, and keeps the ball on the court', () => {
    let seed = 7;
    const match = new DotMatch(160, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
    let swing = 0;
    for (let i = 0; i < 60 * 600 && !match.winner; i++) {
      // Catching the ball near the end of the paddle sends it off at an angle.
      if (match.step(FRAME, match.across + Math.sin(swing) * 11) === 'player') swing += 1.3;
      expect(match.across).toBeGreaterThanOrEqual(0);
      expect(match.across).toBeLessThanOrEqual(BREADTH);
    }
    expect(match.winner).toBe('player');
  });
});
