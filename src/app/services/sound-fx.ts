import {isPlatformBrowser} from '@angular/common';
import {Injectable, PLATFORM_ID, inject} from '@angular/core';

@Injectable({providedIn: 'root'})
export class SoundFx {
  private readonly platformId = inject(PLATFORM_ID);
  private ctx: AudioContext | null = null;
  private activeOsc: OscillatorNode | null = null;
  private activeGain: GainNode | null = null;
  private hiss: GainNode | null = null;
  private tube: GainNode | null = null;
  private whirr: {gain: GainNode; sources: OscillatorNode[]} | null = null;

  private ensureContext(): AudioContext | null {
    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtor) {
        return null;
      }
      this.ctx = new AudioCtor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  playDialClick(muted: boolean): void {
    if (muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.045);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playChannelStatic(muted: boolean): void {
    if (muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const duration = 0.14;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, ctx.currentTime);
    filter.Q.setValueAtTime(0.85, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.045, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  playPowerToggle(turnOn: boolean, muted: boolean): void {
    if (muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';

    if (turnOn) {
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.16);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.07, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    } else {
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.24);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playDegauss(muted: boolean): void {
    if (muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.42);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + 0.42);

    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  /** Tape at speed: a rising whine with a flutter on top. */
  setWhirr(on: boolean): void {
    if (this.whirr && this.ctx) {
      const {gain, sources} = this.whirr;
      gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
      sources.forEach((source) => source.stop(this.ctx!.currentTime + 0.2));
      this.whirr = null;
    }
    const ctx = on ? this.ensureContext() : null;
    if (!ctx) return;
    const now = ctx.currentTime;
    const motor = ctx.createOscillator();
    motor.type = 'sawtooth';
    motor.frequency.setValueAtTime(180, now);
    motor.frequency.exponentialRampToValueAtTime(620, now + 0.9);
    const flutter = ctx.createOscillator();
    flutter.frequency.value = 23;
    const depth = ctx.createGain();
    depth.gain.value = 38;
    flutter.connect(depth).connect(motor.frequency);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.035, now + 0.12);
    motor.connect(filter).connect(gain).connect(ctx.destination);
    motor.start();
    flutter.start();
    this.whirr = {gain, sources: [motor, flutter]};
  }

  /** What an old set sounds like when nothing is wrong: mains hum, a thin hiss and dust crackling on the glass. */
  setTube(on: boolean): void {
    if (!on) {
      if (this.tube && this.ctx) this.tube.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.tube) {
      const source = ctx.createBufferSource();
      source.buffer = this.crackle(ctx);
      source.loop = true;
      this.tube = ctx.createGain();
      this.tube.gain.value = 0;
      source.connect(this.tube).connect(ctx.destination);
      source.start();
    }
    // The charge builds up on the glass as the picture comes on.
    this.tube.gain.setTargetAtTime(1.7, ctx.currentTime, 0.35);
  }

  /** Eleven seconds, so the ear does not catch the loop. */
  private crackle(ctx: AudioContext): AudioBuffer {
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, rate * 11, rate);
    const data = buffer.getChannelData(0);
    let before = 0;
    for (let i = 0; i < data.length; i++) {
      const noise = Math.random() * 2 - 1;
      // The difference between neighbours leaves only the high, thin part of the noise.
      const hum = Math.sin((2 * Math.PI * 100 * i) / rate) * 0.006 + Math.sin((2 * Math.PI * 200 * i) / rate) * 0.003;
      data[i] = (noise - before) * 0.0045 + hum;
      before = noise;
    }
    // Sparks come in small flurries, most of them faint.
    for (let at = 0.1; at < 10.8; at += 0.12 + Math.random() ** 2 * 1.3) {
      const sparks = 1 + Math.floor(Math.random() * 6);
      for (let n = 0; n < sparks; n++) {
        const start = Math.floor((at + Math.random() * 0.09) * rate);
        const level = 0.02 + Math.random() ** 3 * 0.11;
        const length = rate * (0.0008 + Math.random() * 0.003);
        for (let i = 0; i < length * 4 && start + i < data.length; i++) data[start + i] += (Math.random() * 2 - 1) * level * Math.exp(-i / length);
      }
    }
    return buffer;
  }

  /** Snow you can hear. Runs until the level goes back to zero. */
  setHiss(level: number): void {
    if (level <= 0) {
      if (this.hiss && this.ctx) this.hiss.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.hiss) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2600;
      filter.Q.value = 0.5;
      this.hiss = ctx.createGain();
      this.hiss.gain.value = 0;
      noise.connect(filter).connect(this.hiss).connect(ctx.destination);
      noise.start();
    }
    this.hiss.gain.setTargetAtTime(level * 0.05, ctx.currentTime, 0.05);
  }

  /** The loading motor: a low hum that speeds up, then lets go. */
  playTapeMotor(muted: boolean, seconds: number): void {
    const ctx = muted ? null : this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(58, now);
    osc.frequency.linearRampToValueAtTime(92, now + seconds * 0.8);
    osc.frequency.linearRampToValueAtTime(60, now + seconds);
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.028, now + 0.12);
    gain.gain.setValueAtTime(0.028, now + seconds * 0.85);
    gain.gain.linearRampToValueAtTime(0.0001, now + seconds);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  /** The square beep of an early video game. */
  playBlip(pitch: number, muted: boolean, seconds = 0.07): void {
    const ctx = muted ? null : this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = pitch;
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.setValueAtTime(0.035, now + seconds * 0.7);
    gain.gain.linearRampToValueAtTime(0, now + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.01);
  }

  /** A flat hand on a hollow cabinet. */
  playKnock(muted: boolean): void {
    const ctx = muted ? null : this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const [pitch, level, length] of [[96, 0.3, 0.22], [210, 0.1, 0.09]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.5, now + length);
      gain.gain.setValueAtTime(level, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + length + 0.02);
    }
  }

  /** Plastic meeting metal: two short knocks. */
  playTapeClunk(muted: boolean): void {
    const ctx = muted ? null : this.ensureContext();
    if (!ctx) return;
    for (const [delay, pitch, level] of [[0, 150, 0.16], [0.07, 90, 0.12]]) {
      const at = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, at);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.4, at + 0.08);
      gain.gain.setValueAtTime(level, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.1);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.12);
    }
  }

  playSynthNote(freqHz: number, waveMode: 'sine' | 'lissajous' | 'harmonic' | 'scanwave', durationMs = 420): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopSynth();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const oscType: OscillatorType =
      waveMode === 'sine'
        ? 'sine'
        : waveMode === 'lissajous'
          ? 'triangle'
          : waveMode === 'harmonic'
            ? 'sawtooth'
            : 'square';

    osc.type = oscType;
    osc.frequency.setValueAtTime(freqHz, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(oscType === 'sine' ? 2400 : 1200, now);
    filter.Q.setValueAtTime(2.2, now);

    const dur = durationMs / 1000;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    this.activeOsc = osc;
    this.activeGain = gain;
  }

  stopSynth(): void {
    if (this.activeOsc && this.activeGain && this.ctx) {
      try {
        this.activeGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.activeGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.015);
        this.activeOsc.stop(this.ctx.currentTime + 0.06);
      } catch {
        // Ignore already-stopped oscillator
      }
    }
    this.activeOsc = null;
    this.activeGain = null;
  }
}
