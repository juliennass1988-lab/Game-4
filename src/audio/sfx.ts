export class Sfx {
  muted = false;
  private ctx: AudioContext | null = null;
  setMuted(muted: boolean): void { this.muted = muted; }
  private context(): AudioContext | null {
    if (this.muted) return null;
    try { this.ctx ??= new AudioContext(); return this.ctx; } catch { return null; }
  }
  private beep(freq: number, dur: number, type: OscillatorType, gain = 0.04, delay = 0): void {
    const ctx = this.context(); if (!ctx) return;
    const osc = ctx.createOscillator(); const g = ctx.createGain(); const t = ctx.currentTime + delay;
    osc.type = type; osc.frequency.setValueAtTime(freq, t); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination); osc.start(t); osc.stop(t + dur);
  }
  echo(): void { this.beep(660, 0.13, 'sine'); this.beep(440, 0.18, 'sine', 0.025, 0.16); }
  crystal(): void { this.beep(920, 0.09, 'triangle'); this.beep(1240, 0.08, 'triangle', 0.03, 0.07); }
  damage(): void { this.beep(90, 0.22, 'sawtooth', 0.08); }
  alert(): void { this.beep(150, 0.14, 'square', 0.05); }
  exit(): void { [523, 659, 784].forEach((f, i) => this.beep(f, 0.16, 'sine', 0.04, i * 0.12)); }
}
