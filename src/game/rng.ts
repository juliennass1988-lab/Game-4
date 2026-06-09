export class Rng {
  private seed: number;
  constructor(seed = Date.now()) { this.seed = seed >>> 0; }
  next(): number { this.seed = (1664525 * this.seed + 1013904223) >>> 0; return this.seed / 0x100000000; }
  int(min: number, max: number): number { return Math.floor(this.next() * (max - min + 1)) + min; }
  chance(p: number): boolean { return this.next() < p; }
  pick<T>(items: T[]): T { return items[Math.floor(this.next() * items.length)]; }
  shuffle<T>(items: T[]): T[] { const copy = [...items]; for (let i = copy.length - 1; i > 0; i--) { const j = this.int(0, i); [copy[i], copy[j]] = [copy[j], copy[i]]; } return copy; }
}
