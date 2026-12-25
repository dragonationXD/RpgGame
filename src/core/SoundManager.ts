class SoundManagerClass {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    endFreq?: number,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  pickup(): void {
    this.playTone(540, 0.09, 'triangle', 0.08, 760);
    this.playTone(760, 0.11, 'triangle', 0.06, 980, 0.07);
  }

  rubbleBreak(): void {
    this.playTone(130, 0.22, 'sawtooth', 0.08, 52);
    this.playTone(95, 0.18, 'square', 0.05, 45, 0.06);
  }

  injury(): void {
    this.playTone(220, 0.24, 'sawtooth', 0.09, 95);
  }

  uiClick(): void {
    this.playTone(480, 0.05, 'sine', 0.04, 520);
  }

  trade(): void {
    this.playTone(620, 0.08, 'triangle', 0.07, 660);
    this.playTone(880, 0.14, 'triangle', 0.07, 940, 0.07);
  }

  rescue(): void {
    this.playTone(440, 0.16, 'triangle', 0.07);
    this.playTone(554, 0.16, 'triangle', 0.07, undefined, 0.12);
    this.playTone(659, 0.28, 'triangle', 0.08, undefined, 0.24);
  }

  recovered(): void {
    this.playTone(392, 0.22, 'sine', 0.06);
    this.playTone(330, 0.34, 'sine', 0.06, undefined, 0.18);
  }

  medicalSuccess(): void {
    this.playTone(660, 0.11, 'sine', 0.07, 880);
  }

  medicalError(): void {
    this.playTone(185, 0.22, 'square', 0.07, 140);
  }

  ecgBeep(critical = false): void {
    this.playTone(critical ? 960 : 780, 0.06, 'sine', 0.025);
  }

  allergyAlert(): void {
    this.playTone(520, 0.14, 'sawtooth', 0.075, 420);
    this.playTone(620, 0.18, 'sawtooth', 0.075, 360, 0.16);
  }

  flatline(): void {
    this.playTone(880, 1.35, 'sine', 0.09, 880);
  }
}

export const SoundManager = new SoundManagerClass();
