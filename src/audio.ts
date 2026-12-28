import type { LevelData } from './types';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Procedural Web Audio API synthesizer & BPM-locked sequencer.
 * Zero external audio assets required.
 */
export class SynthAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  // Sequencer state
  private nextStepTime = 0;
  private currentStep = 0;
  private lastBeatTime = 0;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public init(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.ratio.value = 6;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.42;

      compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.masterGain = this.masterGain;
      this.compressorNode = compressor;
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private compressorNode: DynamicsCompressorNode | null = null;

  private get outNode(): AudioNode | null {
    return this.compressorNode ?? this.masterGain;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 0.5;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /**
   * Resets sequencer phase on respawn so beat 1 aligns cleanly with level start.
   */
  public resetMusic(): void {
    if (!this.ctx) return;
    this.currentStep = 0;
    this.nextStepTime = this.ctx.currentTime + 0.02;
    this.lastBeatTime = this.ctx.currentTime;
  }

  /**
   * Returns a 0..1 pulse intensity that peaks on every quarter-note beat.
   */
  public getBeatPulse(bpm: number): number {
    if (!this.ctx) return 0;
    const beatDur = 60 / bpm;
    const elapsed = Math.max(0, this.ctx.currentTime - this.lastBeatTime);
    const phase = (elapsed % beatDur) / beatDur;
    return Math.pow(1 - phase, 3);
  }

  /**
   * Schedules upcoming 16th-note steps using Web Audio lookahead.
   */
  public updateMusic(level: LevelData, active: boolean): void {
    if (!active || !this.ctx || !this.outNode || this.ctx.state !== 'running') {
      return;
    }

    const stepDur = 60 / level.bpm / 4; // 16th note
    const lookahead = 0.12;

    if (this.nextStepTime < this.ctx.currentTime - 0.1) {
      this.nextStepTime = this.ctx.currentTime + 0.02;
    }

    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      this.scheduleStep(this.currentStep, this.nextStepTime, level, stepDur);
      this.nextStepTime += stepDur;
      this.currentStep = (this.currentStep + 1) % 64;
    }
  }

  private scheduleStep(step: number, time: number, level: LevelData, stepDur: number): void {
    if (!this.ctx || !this.outNode) return;

    const patternIdx = step % 16;

    // 4-on-the-floor kick
    if (step % 4 === 0) {
      this.playKick(time);
      this.lastBeatTime = time;
    }

    // Snare on beats 2 & 4
    if (step % 8 === 4) {
      this.playSnare(time);
    }

    // Crisp off-beat hi-hat
    if (step % 2 === 1) {
      this.playHat(time);
    }

    // Bass synth
    const bassNote = level.bassPattern[patternIdx];
    if (bassNote > 0) {
      this.playBass(time, midiToFreq(bassNote), stepDur * 0.85);
    }

    // Lead arp synth
    const leadNote = level.leadPattern[patternIdx];
    if (leadNote > 0) {
      this.playLead(time, midiToFreq(leadNote), stepDur * 1.4);
    }
  }

  private playKick(time: number): void {
    if (!this.ctx || !this.outNode) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);

    gain.gain.setValueAtTime(0.65, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);

    osc.connect(gain);
    gain.connect(this.outNode);
    osc.start(time);
    osc.stop(time + 0.17);
  }

  private playSnare(time: number): void {
    if (!this.ctx || !this.outNode || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, time);
    filter.Q.value = 0.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.outNode);
    noise.start(time);
    noise.stop(time + 0.15);
  }

  private playHat(time: number): void {
    if (!this.ctx || !this.outNode || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(7500, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.outNode);
    noise.start(time);
    noise.stop(time + 0.05);
  }

  private playBass(time: number, freq: number, dur: number): void {
    if (!this.ctx || !this.outNode) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, time);
    filter.frequency.exponentialRampToValueAtTime(220, time + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.outNode);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  private playLead(time: number, freq: number, dur: number): void {
    if (!this.ctx || !this.outNode) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(gain);
    gain.connect(this.outNode);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  // --- Sound Effects ---

  public playJump(): void {
    if (!this.ctx || !this.outNode || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.07);
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(gain);
    gain.connect(this.outNode);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  public playPad(): void {
    if (!this.ctx || !this.outNode || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(380, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.14);
    gain.gain.setValueAtTime(0.24, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain);
    gain.connect(this.outNode);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  public playOrb(): void {
    if (!this.ctx || !this.outNode || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(1040, t + 0.1);
    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain);
    gain.connect(this.outNode);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  public playPortal(): void {
    if (!this.ctx || !this.outNode || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.18);
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gain);
    gain.connect(this.outNode);
    osc.start(t);
    osc.stop(t + 0.21);
  }

  public playCheckpoint(): void {
    if (!this.ctx || !this.outNode || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, t);
    osc.frequency.setValueAtTime(880, t + 0.06);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain);
    gain.connect(this.outNode);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  public playDeath(): void {
    if (!this.ctx || !this.outNode || this.muted) return;
    const t = this.ctx.currentTime;

    // Low impact thud
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.22);
    oscGain.gain.setValueAtTime(0.38, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(oscGain);
    oscGain.connect(this.outNode);
    osc.start(t);
    osc.stop(t + 0.25);

    // Shatter noise burst
    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      noise.connect(gain);
      gain.connect(this.outNode);
      noise.start(t);
      noise.stop(t + 0.23);
    }
  }

  public playWin(): void {
    if (!this.ctx || !this.outNode || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.outNode) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + idx * 0.08);
      gain.gain.setValueAtTime(0.22, t + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.08 + 0.35);
      osc.connect(gain);
      gain.connect(this.outNode);
      osc.start(t + idx * 0.08);
      osc.stop(t + idx * 0.08 + 0.36);
    });
  }
}
