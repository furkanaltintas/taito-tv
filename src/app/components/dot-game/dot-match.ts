/** Size of the court across the paddles' direction of travel. Everything else follows from it. */
export const BREADTH = 100;
export const PADDLE = 24;
export const BALL = 3.4;
export const INSET = 7;
export const WIN_AT = 5;

export type Hit = 'wall' | 'player' | 'rival' | 'point' | 'lost' | null;

/**
 * The rules, without a screen: the player guards one end, the television the other.
 * `along` runs from the player to the rival, `across` along their paddles.
 */
export class DotMatch {
  along: number;
  across = BREADTH / 2;
  private vAlong = 0;
  private vAcross = 0;
  player = BREADTH / 2;
  rival = BREADTH / 2;
  score: [number, number] = [0, 0];
  private pause = 0;
  private serveTo: 1 | -1 = 1;
  private aim = 0;

  constructor(
    public length = 160,
    private readonly random: () => number = Math.random,
  ) {
    this.along = length / 2;
    this.serve(1);
  }

  get winner(): 'player' | 'rival' | null {
    return this.score[0] >= WIN_AT ? 'player' : this.score[1] >= WIN_AT ? 'rival' : null;
  }

  get speed(): number {
    return Math.hypot(this.vAlong, this.vAcross);
  }

  /** Moves the match on and says what the ball touched. */
  step(seconds: number, wanted: number): Hit {
    if (this.winner) return null;
    const half = PADDLE / 2;
    const clamp = (value: number) => Math.max(half, Math.min(BREADTH - half, value));
    this.player = clamp(wanted);

    // The television follows the ball, but it has a top speed and never aims quite right.
    const target = this.vAlong > 0 ? this.across + this.aim : BREADTH / 2;
    const reach = (this.vAlong > 0 ? 62 : 34) * seconds;
    this.rival = clamp(this.rival + Math.max(-reach, Math.min(reach, target - this.rival)));

    if (this.pause > 0) {
      this.pause -= seconds;
      if (this.pause <= 0) this.launch();
      return null;
    }

    const before = this.along;
    this.along += this.vAlong * seconds;
    this.across += this.vAcross * seconds;
    let hit: Hit = null;

    if (this.across < BALL || this.across > BREADTH - BALL) {
      this.across = this.across < BALL ? 2 * BALL - this.across : 2 * (BREADTH - BALL) - this.across;
      this.vAcross = -this.vAcross;
      hit = 'wall';
    }

    const near = INSET + BALL;
    const far = this.length - INSET - BALL;
    if (this.vAlong < 0 && before >= near && this.along < near && this.touches(this.player)) {
      this.bounce(this.player, 1);
      this.along = near;
      hit = 'player';
    } else if (this.vAlong > 0 && before <= far && this.along > far && this.touches(this.rival)) {
      this.bounce(this.rival, -1);
      this.along = far;
      hit = 'rival';
    }

    if (this.along < -BALL) return this.point(1);
    if (this.along > this.length + BALL) return this.point(0);
    return hit;
  }

  private touches(paddle: number): boolean {
    return Math.abs(this.across - paddle) <= PADDLE / 2 + BALL;
  }

  /** The further from the middle of the paddle, the steeper the ball leaves. */
  private bounce(paddle: number, direction: 1 | -1): void {
    const angle = ((this.across - paddle) / (PADDLE / 2 + BALL)) * 0.95;
    const speed = Math.min(190, this.speed * 1.06);
    this.vAlong = Math.cos(angle) * speed * direction;
    this.vAcross = Math.sin(angle) * speed;
    this.aim = (this.random() - 0.5) * PADDLE * 1.15;
  }

  private point(side: 0 | 1): Hit {
    this.score[side]++;
    this.serve(side === 0 ? 1 : -1);
    return side === 0 ? 'point' : 'lost';
  }

  private serve(direction: 1 | -1): void {
    this.along = this.length / 2;
    this.across = BREADTH / 2;
    this.vAlong = this.vAcross = 0;
    this.serveTo = direction;
    this.pause = 0.8;
  }

  private launch(): void {
    const angle = (this.random() - 0.5) * 0.9;
    this.vAlong = Math.cos(angle) * 78 * this.serveTo;
    this.vAcross = Math.sin(angle) * 78;
    this.aim = (this.random() - 0.5) * PADDLE;
  }
}
