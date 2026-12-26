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

  combatGong(): void {
    this.playTone(98, 0.9, 'sawtooth', 0.08, 72);
    this.playTone(196, 0.65, 'triangle', 0.07, 140, 0.02);
    this.playTone(293, 0.45, 'sine', 0.05, 220, 0.04);
  }

  combatPunch(heavy = false): void {
    this.playTone(heavy ? 165 : 220, heavy ? 0.14 : 0.09, 'sawtooth', heavy ? 0.1 : 0.075, 58);
    this.playTone(heavy ? 95 : 130, 0.08, 'square', 0.05, 42, 0.01);
  }

  combatKick(): void {
    this.playTone(145, 0.16, 'sawtooth', 0.09, 48);
    this.playTone(280, 0.08, 'triangle', 0.05, 90);
  }

  combatUppercut(): void {
    this.playTone(110, 0.24, 'sawtooth', 0.11, 44);
    this.playTone(240, 0.22, 'square', 0.07, 560, 0.02);
    this.playTone(62, 0.34, 'sine', 0.11, 38, 0.04);
  }

  combatBlock(): void {
    this.playTone(520, 0.07, 'square', 0.06, 260);
    this.playTone(880, 0.05, 'triangle', 0.05, 440, 0.01);
  }

  combatProjectile(): void {
    this.playTone(460, 0.16, 'sawtooth', 0.06, 180);
    this.playTone(680, 0.12, 'triangle', 0.04, 300, 0.03);
  }

  combatChain(): void {
    this.playTone(980, 0.05, 'square', 0.05, 720);
    this.playTone(1120, 0.05, 'square', 0.045, 840, 0.045);
    this.playTone(960, 0.06, 'square', 0.04, 620, 0.09);
  }

  combatFreeze(): void {
    this.playTone(1320, 0.18, 'sine', 0.065, 1760);
    this.playTone(1980, 0.22, 'triangle', 0.05, 1480, 0.05);
  }

  combatXray(): void {
    this.playTone(92, 0.45, 'sawtooth', 0.11, 36);
    this.playTone(720, 0.1, 'square', 0.08, 120, 0.06);
    this.playTone(540, 0.14, 'sawtooth', 0.08, 70, 0.18);
  }

  combatFinishHim(): void {
    this.playTone(110, 0.85, 'sawtooth', 0.08, 92);
    this.playTone(130.8, 0.85, 'sawtooth', 0.065, 110, 0.05);
  }

  combatFatality(): void {
    this.playTone(82, 0.95, 'sawtooth', 0.12, 34);
    this.playTone(123.5, 0.85, 'square', 0.08, 65, 0.04);
    this.playTone(164.8, 0.7, 'sawtooth', 0.06, 98, 0.15);
  }

  combatToasty(): void {
    this.playTone(660, 0.12, 'triangle', 0.075, 880);
    this.playTone(990, 0.18, 'sine', 0.075, 1175, 0.09);
  }

  combatCursor(): void {
    this.playTone(780, 0.04, 'triangle', 0.04, 960);
  }

  combatConfirm(): void {
    this.playTone(660, 0.07, 'triangle', 0.055, 880);
    this.playTone(990, 0.09, 'sine', 0.05, 1080, 0.05);
  }

  combatSlash(): void {
    this.playTone(420, 0.09, 'sawtooth', 0.075, 110);
    this.playTone(180, 0.12, 'square', 0.045, 70, 0.03);
  }

  combatFire(): void {
    this.playTone(210, 0.22, 'sawtooth', 0.075, 78);
    this.playTone(340, 0.18, 'triangle', 0.05, 120, 0.05);
  }

  combatShock(): void {
    this.playTone(920, 0.06, 'square', 0.05, 420);
    this.playTone(1240, 0.06, 'sawtooth', 0.05, 580, 0.05);
    this.playTone(760, 0.09, 'square', 0.05, 290, 0.1);
  }

  combatHeal(): void {
    this.playTone(523.25, 0.14, 'sine', 0.06);
    this.playTone(659.25, 0.14, 'sine', 0.06, undefined, 0.07);
    this.playTone(783.99, 0.14, 'sine', 0.06, undefined, 0.14);
    this.playTone(1046.5, 0.24, 'triangle', 0.065, undefined, 0.21);
  }

  combatScan(): void {
    this.playTone(640, 0.12, 'sine', 0.055, 1280);
    this.playTone(960, 0.16, 'triangle', 0.05, 1520, 0.1);
  }

  combatLimitBreak(): void {
    this.playTone(261.6, 0.28, 'sawtooth', 0.08, 523.25);
    this.playTone(329.6, 0.28, 'sawtooth', 0.07, 659.25, 0.04);
    this.playTone(392.0, 0.34, 'triangle', 0.08, 783.99, 0.08);
  }

  combatVictoryFanfare(): void {
    this.playTone(523.25, 0.1, 'triangle', 0.075);
    this.playTone(523.25, 0.1, 'triangle', 0.075, undefined, 0.12);
    this.playTone(523.25, 0.1, 'triangle', 0.075, undefined, 0.24);
    this.playTone(523.25, 0.26, 'triangle', 0.085, undefined, 0.36);
    this.playTone(415.3, 0.26, 'triangle', 0.08, undefined, 0.64);
    this.playTone(466.16, 0.26, 'triangle', 0.08, undefined, 0.92);
    this.playTone(523.25, 0.16, 'triangle', 0.085, undefined, 1.2);
    this.playTone(466.16, 0.12, 'triangle', 0.075, undefined, 1.38);
    this.playTone(523.25, 0.55, 'triangle', 0.095, undefined, 1.52);
  }
}

export const SoundManager = new SoundManagerClass();
